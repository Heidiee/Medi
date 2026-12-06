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

void loop() {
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
  const bool buttonPressed = digitalRead(BUTTON_PIN) == HIGH;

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
  Serial.println('}');

  delay(1000);
}
