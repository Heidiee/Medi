#include <Arduino_SensorKit.h>
#include <math.h>

// For the Sensor Kit variant with a black IIC temperature/humidity sensor,
// uncomment this line. Leave it commented for the blue DHT11 variant.
// #define Environment Environment_I2C

const uint8_t BUZZER_PIN = 5;
const uint8_t BUTTON_PIN = 4;
const uint8_t LED_PIN = 6;
const uint8_t KNOB_PIN = A0;
const uint8_t SOUND_PIN = A2;
const uint8_t LIGHT_PIN = A3;

// One JSON frame per second; the button is polled continuously in between so
// short presses on the medication box are never missed between frames.
const unsigned long FRAME_INTERVAL_MS = 1000;
const unsigned long BUTTON_DEBOUNCE_MS = 30;

uint32_t buttonPressCount = 0;      // presses since power-on; the app marks one dose per new press
bool buttonDown = false;            // debounced button state
bool lastRawButton = false;
bool pressedSinceLastFrame = false;
unsigned long lastButtonChangeMs = 0;
unsigned long lastFrameMs = 0;

void printNumberField(const char *name, float value, bool &firstField) {
  if (!isfinite(value)) {
    return;
  }
  if (!firstField) {
    Serial.print(',');
  }
  Serial.print('"');
  Serial.print(name);
  Serial.print("\":");
  Serial.print(value, 2);
  firstField = true;
}

void printIntegerField(const char *name, int value, bool &firstField) {
  if (!firstField) {
    Serial.print(',');
  }
  Serial.print('"');
  Serial.print(name);
  Serial.print("\":");
  Serial.print(value);
  firstField = true;
}

void setup() {
  Serial.begin(9600);
  pinMode(SOUND_PIN, INPUT);
  pinMode(LIGHT_PIN, INPUT);
  pinMode(BUTTON_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  Environment.begin();
  Accelerometer.begin();
  Pressure.begin();
}

void sendFrame();

void pollButton() {
  const bool raw = digitalRead(BUTTON_PIN) == HIGH;
  const unsigned long now = millis();
  if (raw != lastRawButton) {
    lastRawButton = raw;
    lastButtonChangeMs = now;
  }
  if (now - lastButtonChangeMs >= BUTTON_DEBOUNCE_MS && raw != buttonDown) {
    buttonDown = raw;
    if (buttonDown) {
      buttonPressCount++;
      pressedSinceLastFrame = true;
    }
  }
}

void loop() {
  pollButton();
  const unsigned long now = millis();
  if (lastFrameMs != 0 && now - lastFrameMs < FRAME_INTERVAL_MS) return;
  lastFrameMs = now == 0 ? 1 : now;
  sendFrame();
}

void sendFrame() {
  // Read motion before pressure, matching the official combined demo's order.
  const float accelerationX = Accelerometer.readX();
  const float accelerationY = Accelerometer.readY();
  const float accelerationZ = Accelerometer.readZ();
  const float temperatureC = Environment.readTemperature();
  const float humidityPercent = Environment.readHumidity();
  const float pressurePa = Pressure.readPressure();
  const float altitudeM = Pressure.readAltitude();
  const int lightRaw = analogRead(LIGHT_PIN);
  const int soundRaw = analogRead(SOUND_PIN);
  const int knobRaw = analogRead(KNOB_PIN);
  // True if the button is held now or was pressed at any point since the last frame.
  const bool buttonPressed = buttonDown || pressedSinceLastFrame;
  pressedSinceLastFrame = false;

  Serial.print("{\"type\":\"sensor-reading\",\"timestampMs\":");
  Serial.print((uint32_t)millis());

  bool firstField = false;
  printNumberField("temperatureC", temperatureC, firstField);
  printNumberField("humidityPercent", humidityPercent, firstField);
  printNumberField("pressurePa", pressurePa, firstField);
  printNumberField("altitudeM", altitudeM, firstField);
  printNumberField("accelerationX", accelerationX, firstField);
  printNumberField("accelerationY", accelerationY, firstField);
  printNumberField("accelerationZ", accelerationZ, firstField);
  printIntegerField("lightRaw", lightRaw, firstField);
  printIntegerField("soundRaw", soundRaw, firstField);
  printIntegerField("knobRaw", knobRaw, firstField);
  Serial.print(",\"buttonPressed\":");
  Serial.print(buttonPressed ? "true" : "false");
  Serial.print(",\"buttonPressCount\":");
  Serial.print(buttonPressCount);
  Serial.println('}');
}
