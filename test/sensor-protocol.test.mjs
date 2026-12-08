import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSensorReading, parseLegacyConfirmationLine, parseSensorLine } from "../sensor-protocol.mjs";

test("parses a valid Arduino Sensor Kit JSON-lines frame", () => {
  const frame = parseSensorLine(
    '{"type":"sensor-reading","timestampMs":1200,"temperatureC":22.5,"humidityPercent":41,"lightRaw":610,"buttonPressed":false}',
    "2026-12-01T12:00:00.000Z",
  );

  assert.deepEqual(frame, {
    type: "sensor-reading",
    timestampMs: 1200,
    receivedAt: "2026-12-01T12:00:00.000Z",
    sensors: {
      temperatureC: 22.5,
      humidityPercent: 41,
      lightRaw: 610,
      buttonPressed: false,
    },
  });
});

test("rejects malformed, wrong-type, empty, and out-of-range readings", () => {
  assert.throws(() => parseSensorLine("{"));
  assert.throws(() => normalizeSensorReading({ type: "other", timestampMs: 1, lightRaw: 10 }));
  assert.throws(() => normalizeSensorReading({ type: "sensor-reading", timestampMs: 1 }));
  assert.throws(() => normalizeSensorReading({ type: "sensor-reading", timestampMs: 1, humidityPercent: 101 }), /humidityPercent/);
  assert.throws(() => normalizeSensorReading({ type: "sensor-reading", timestampMs: 1, buttonPressed: "false" }), /buttonPressed/);
});

test("keeps the medication-box press counter and rejects invalid counts", () => {
  const frame = normalizeSensorReading({ type: "sensor-reading", timestampMs: 5, buttonPressed: true, buttonPressCount: 3 });
  assert.deepEqual(frame.sensors, { buttonPressed: true, buttonPressCount: 3 });
  assert.throws(() => normalizeSensorReading({ type: "sensor-reading", timestampMs: 5, buttonPressCount: -1 }), /buttonPressCount/);
  assert.throws(() => normalizeSensorReading({ type: "sensor-reading", timestampMs: 5, buttonPressCount: 1.5 }), /buttonPressCount/);
  assert.throws(() => normalizeSensorReading({ type: "sensor-reading", timestampMs: 5, buttonPressCount: "2" }), /buttonPressCount/);
});

test("accepts a medication-box confirmation frame from the reminder sketch", () => {
  const frame = parseSensorLine(
    '{"type":"sensor-reading","timestampMs":8000,"buttonPressed":true,"buttonPressCount":1}',
    "2026-12-01T12:00:00.000Z",
  );
  assert.deepEqual(frame.sensors, { buttonPressed: true, buttonPressCount: 1 });
});

test("converts the existing reminder sketch DONE state into one confirmation", () => {
  const frame = parseLegacyConfirmationLine("STATE -> DONE", 2, "2026-12-01T12:00:00.000Z");
  assert.deepEqual(frame.sensors, { buttonPressed: true, buttonPressCount: 3 });
  assert.equal(parseLegacyConfirmationLine("STATE -> WAIT_BUTTON", 2), null);
});
