const sensorRanges = {
  temperatureC: [-40, 85],
  humidityPercent: [0, 100],
  pressurePa: [30000, 120000],
  altitudeM: [-1000, 10000],
  accelerationX: [-16, 16],
  accelerationY: [-16, 16],
  accelerationZ: [-16, 16],
  lightRaw: [0, 1023],
  soundRaw: [0, 1023],
  knobRaw: [0, 1023],
};

export function normalizeSensorReading(payload, receivedAt = new Date().toISOString()) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new TypeError("Sensor frame must be a JSON object.");
  }
  if (payload.type !== "sensor-reading") {
    throw new TypeError('Sensor frame type must be "sensor-reading".');
  }
  if (!Number.isSafeInteger(payload.timestampMs) || payload.timestampMs < 0 || payload.timestampMs > 4294967295) {
    throw new TypeError("Sensor frame timestampMs must be a valid Arduino millis() value.");
  }

  const sensors = {};
  for (const [name, [minimum, maximum]] of Object.entries(sensorRanges)) {
    if (!(name in payload)) continue;
    const value = payload[name];
    if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum) {
      throw new RangeError(`${name} must be a finite number between ${minimum} and ${maximum}.`);
    }
    sensors[name] = value;
  }
  if ("buttonPressed" in payload) {
    if (typeof payload.buttonPressed !== "boolean") {
      throw new TypeError("buttonPressed must be a boolean.");
    }
    sensors.buttonPressed = payload.buttonPressed;
  }
  if ("buttonPressCount" in payload) {
    const count = payload.buttonPressCount;
    if (!Number.isSafeInteger(count) || count < 0 || count > 4294967295) {
      throw new RangeError("buttonPressCount must be a whole number between 0 and 4294967295.");
    }
    sensors.buttonPressCount = count;
  }
  if (Object.keys(sensors).length === 0) {
    throw new TypeError("Sensor frame contains no supported readings.");
  }

  return {
    type: "sensor-reading",
    timestampMs: payload.timestampMs,
    receivedAt,
    sensors,
  };
}

export function parseSensorLine(line, receivedAt) {
  let payload;
  try {
    payload = JSON.parse(line);
  } catch {
    throw new SyntaxError("Serial frame is not valid JSON.");
  }
  return normalizeSensorReading(payload, receivedAt);
}

export function parseLegacyConfirmationLine(line, buttonPressCount, receivedAt) {
  if (line.trim() !== "STATE -> DONE") return null;
  const nextCount = (buttonPressCount + 1) % 4294967296;
  return normalizeSensorReading({
    type: "sensor-reading",
    timestampMs: Date.now() >>> 0,
    buttonPressed: true,
    buttonPressCount: nextCount,
  }, receivedAt);
}
