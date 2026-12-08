import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SerialPort } from "serialport";
import { normalizeSensorReading, parseLegacyConfirmationLine, parseSensorLine } from "./sensor-protocol.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const host = process.env.HOST || "127.0.0.1";
const portNumber = Number(process.env.PORT || 4173);
const baudRate = Number(process.env.BAUD_RATE || 9600);
const arduinoVendorIds = new Set(["2341", "2a03"]);
const maxSerialFrameLength = 4096;
const maxRequestBodyLength = 2048;
const publicRootFiles = new Set(["index.html", "app.js", "styles.css"]);
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

const status = {
  connected: false,
  state: "disconnected",
  port: null,
  baudRate,
  lastError: null,
  rejectedFrames: 0,
};
let serialPort = null;
let lastReading = null;
let serialBuffer = "";
let lastFrameWarningAt = 0;
let jsonProtocolSeen = false;
let legacyButtonPressCount = 0;
let autoConnectInProgress = false;
let lastArduinoCandidates = "";
let lastAutoConnectFailure = "";
let autoConnectTimer;
const eventClients = new Set();

function sendJson(response, statusCode, value) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(value));
}

function publish(eventName, data) {
  const message = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const response of eventClients) {
    if (!response.destroyed) response.write(message);
  }
}

function snapshot() {
  return {
    ...status,
    lastReceivedAt: lastReading?.receivedAt ?? null,
    latest: lastReading,
  };
}

function updateConnection(nextState, error = null) {
  status.state = nextState;
  status.connected = nextState === "connected";
  status.lastError = error ? String(error.message || error) : null;
  publish("status", snapshot());
}

function rejectSerialFrame(error) {
  status.rejectedFrames += 1;
  const now = Date.now();
  if (now - lastFrameWarningAt > 1000) {
    console.warn(`Rejected Arduino serial frame: ${error.message}`);
    lastFrameWarningAt = now;
  }
  status.lastError = error.message;
  publish("error", { message: error.message, rejectedFrames: status.rejectedFrames });
}

function consumeSerialData(chunk) {
  serialBuffer += chunk.toString("utf8");
  if (serialBuffer.length > maxSerialFrameLength && !serialBuffer.includes("\n")) {
    serialBuffer = "";
    rejectSerialFrame(new RangeError(`Serial frame exceeded ${maxSerialFrameLength} characters.`));
    return;
  }

  let separator;
  while ((separator = serialBuffer.indexOf("\n")) !== -1) {
    const line = serialBuffer.slice(0, separator).trim();
    serialBuffer = serialBuffer.slice(separator + 1);
    if (!line) continue;
    if (line.length > maxSerialFrameLength) {
      rejectSerialFrame(new RangeError(`Serial frame exceeded ${maxSerialFrameLength} characters.`));
      continue;
    }
    if (line === "STATE -> DONE" && !jsonProtocolSeen) {
      lastReading = parseLegacyConfirmationLine(line, legacyButtonPressCount);
      legacyButtonPressCount = lastReading.sensors.buttonPressCount;
      status.lastError = null;
      publish("reading", lastReading);
      publish("status", snapshot());
      continue;
    }
    if (!line.startsWith("{")) continue;
    try {
      lastReading = parseSensorLine(line);
      jsonProtocolSeen = true;
      if (Number.isSafeInteger(lastReading.sensors.buttonPressCount)) {
        legacyButtonPressCount = lastReading.sensors.buttonPressCount;
      }
      status.lastError = null;
      publish("reading", lastReading);
      publish("status", snapshot());
    } catch (error) {
      rejectSerialFrame(error);
    }
  }
}

async function listPorts() {
  const ports = await SerialPort.list();
  return ports.map(({ path: devicePath, manufacturer, vendorId, productId }) => ({
    path: devicePath,
    manufacturer: manufacturer || null,
    vendorId: vendorId || null,
    productId: productId || null,
  }));
}

async function connectSerial(devicePath) {
  const availablePorts = await listPorts();
  if (!availablePorts.some((item) => item.path === devicePath)) {
    throw Object.assign(new Error("That serial port is not currently available."), { statusCode: 404 });
  }
  if (serialPort?.isOpen && status.port === devicePath) return snapshot();
  if (serialPort?.isOpen) await disconnectSerial();

  serialBuffer = "";
  jsonProtocolSeen = false;
  legacyButtonPressCount = 0;
  lastReading = null;
  const nextPort = new SerialPort({ path: devicePath, baudRate, autoOpen: false });
  serialPort = nextPort;
  status.port = devicePath;
  updateConnection("connecting");

  nextPort.on("data", consumeSerialData);
  nextPort.on("error", (error) => {
    console.error(`Arduino serial port error (${devicePath}): ${error.message}`);
    updateConnection("error", error);
  });
  nextPort.on("close", () => {
    if (serialPort === nextPort) serialPort = null;
    status.port = null;
    if (status.state !== "error") updateConnection("disconnected");
    else publish("status", snapshot());
  });

  try {
    await new Promise((resolve, reject) => {
      nextPort.open((error) => error ? reject(error) : resolve());
    });
  } catch (error) {
    if (serialPort === nextPort) serialPort = null;
    status.port = null;
    updateConnection("error", error);
    throw Object.assign(new Error(`Unable to open ${devicePath}: ${error.message}`), { statusCode: 503 });
  }

  updateConnection("connected");
  lastReading = normalizeSensorReading({
    type: "sensor-reading",
    timestampMs: Date.now() >>> 0,
    buttonPressed: false,
    buttonPressCount: 0,
  });
  publish("reading", lastReading);
  publish("status", snapshot());
  console.info(`Connected to Arduino Sensor Kit on ${devicePath} at ${baudRate} baud.`);
  return snapshot();
}

async function disconnectSerial() {
  const currentPort = serialPort;
  if (!currentPort) {
    status.port = null;
    updateConnection("disconnected");
    return snapshot();
  }
  if (currentPort.isOpen) {
    await new Promise((resolve, reject) => {
      currentPort.close((error) => error ? reject(error) : resolve());
    });
  }
  if (serialPort === currentPort) serialPort = null;
  status.port = null;
  updateConnection("disconnected");
  console.info("Arduino serial connection closed.");
  return snapshot();
}

function isArduinoPort(portInfo) {
  return /arduino/i.test(portInfo.manufacturer || "") ||
    arduinoVendorIds.has((portInfo.vendorId || "").toLowerCase());
}

async function autoConnectArduino() {
  if (autoConnectInProgress || serialPort?.isOpen || status.state === "connecting") return;
  autoConnectInProgress = true;
  try {
    const candidates = (await listPorts()).filter(isArduinoPort);
    if (candidates.length > 1) {
      const signature = candidates.map(({ path: devicePath }) => devicePath).sort().join(", ");
      if (signature !== lastArduinoCandidates) {
        console.warn(`Multiple Arduino ports found; not connecting automatically: ${signature}`);
      }
      lastArduinoCandidates = signature;
      return;
    }

    lastArduinoCandidates = "";
    if (candidates.length === 0) return;

    try {
      await connectSerial(candidates[0].path);
      lastAutoConnectFailure = "";
    } catch (error) {
      const message = `Unable to auto-connect to Arduino on ${candidates[0].path}: ${error.message}`;
      if (message !== lastAutoConnectFailure) console.error(message);
      lastAutoConnectFailure = message;
    }
  } catch (error) {
    const message = `Unable to scan for Arduino serial ports: ${error.message}`;
    if (message !== lastAutoConnectFailure) console.error(message);
    lastAutoConnectFailure = message;
  } finally {
    autoConnectInProgress = false;
  }
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    let tooLarge = false;
    request.on("data", (chunk) => {
      if (tooLarge) return;
      body += chunk.toString("utf8");
      if (body.length > maxRequestBodyLength) {
        tooLarge = true;
        reject(Object.assign(new Error("Request body is too large."), { statusCode: 413 }));
      }
    });
    request.on("end", () => {
      if (tooLarge) return;
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error("Request body must be valid JSON."), { statusCode: 400 }));
      }
    });
    request.on("error", reject);
  });
}

function serveStatic(request, response, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendJson(response, 400, { error: "Invalid URL path." });
    return;
  }
  const relativePath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
  if (!publicRootFiles.has(relativePath) && !relativePath.startsWith("assets/")) {
    sendJson(response, 404, { error: "Not found." });
    return;
  }
  const filePath = path.resolve(root, relativePath);
  if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
    sendJson(response, 403, { error: "Forbidden." });
    return;
  }
  try {
    const fileStat = statSync(filePath);
    if (!fileStat.isFile()) {
      sendJson(response, 404, { error: "Not found." });
      return;
    }
    response.writeHead(200, {
      "content-type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
      "content-length": fileStat.size,
      "cache-control": "no-cache",
    });
    if (request.method === "HEAD") response.end();
    else createReadStream(filePath).pipe(response);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      sendJson(response, 404, { error: "Not found." });
      return;
    }
    console.error(`Static file error for ${filePath}:`, error);
    sendJson(response, 500, { error: "Unable to serve this file." });
  }
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  if (url.pathname === "/api/sensors/status" && request.method === "GET") {
    sendJson(response, 200, snapshot());
    return;
  }
  if (url.pathname === "/api/sensors/latest" && request.method === "GET") {
    sendJson(response, 200, { reading: lastReading, status: snapshot() });
    return;
  }
  if (url.pathname === "/api/sensors/ports" && request.method === "GET") {
    sendJson(response, 200, { ports: await listPorts(), baudRate });
    return;
  }
  if (url.pathname === "/api/sensors/connect" && request.method === "POST") {
    const body = await readJsonBody(request);
    if (typeof body.path !== "string" || body.path.length === 0 || body.path.length > 256) {
      sendJson(response, 400, { error: "A valid serial port path is required." });
      return;
    }
    sendJson(response, 200, await connectSerial(body.path));
    return;
  }
  if (url.pathname === "/api/sensors/disconnect" && request.method === "POST") {
    sendJson(response, 200, await disconnectSerial());
    return;
  }
  if (url.pathname === "/api/sensors/events" && request.method === "GET") {
    response.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    });
    response.write(`event: status\ndata: ${JSON.stringify(snapshot())}\n\n`);
    if (lastReading) response.write(`event: reading\ndata: ${JSON.stringify(lastReading)}\n\n`);
    eventClients.add(response);
    const heartbeat = setInterval(() => {
      if (!response.destroyed) response.write(": keep-alive\n\n");
    }, 15000);
    response.on("close", () => {
      clearInterval(heartbeat);
      eventClients.delete(response);
    });
    return;
  }
  if (url.pathname.startsWith("/api/")) {
    sendJson(response, 404, { error: "API endpoint not found." });
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    sendJson(response, 405, { error: "Method not allowed." });
    return;
  }
  serveStatic(request, response, url.pathname);
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    if (statusCode === 500) console.error("Request failed:", error);
    if (!response.headersSent) sendJson(response, statusCode, { error: error.message || "Request failed." });
    else response.destroy(error);
  });
});

server.listen(portNumber, host, () => {
  console.info(`Medi sensor backend listening at http://${host}:${portNumber}`);
  console.info(`Serial baud rate: ${baudRate}. Waiting for an Arduino USB connection.`);
  void autoConnectArduino();
  autoConnectTimer = setInterval(() => void autoConnectArduino(), 5000);
  autoConnectTimer.unref();
});

function shutdown(signal) {
  console.info(`${signal}: shutting down sensor backend.`);
  clearInterval(autoConnectTimer);
  if (serialPort?.isOpen) {
    serialPort.close((error) => {
      if (error) console.error(`Serial close failed during shutdown: ${error.message}`);
      server.close(() => process.exit(error ? 1 : 0));
    });
    return;
  }
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
