# Medi mobile app + Arduino Sensor Kit

The app's local backend reads JSON-lines from an Arduino Sensor Kit over USB serial and streams validated readings to the Symptoms tab. Sensor readings are held in memory only. They are environmental and motion measurements, not medical measurements or medical advice.

## Start the backend

1. Connect the Arduino Sensor Kit to the computer over USB.
2. In Arduino IDE, install **Arduino_SensorKit** from Library Manager and upload [`medi_sensor_bridge.ino`](./arduino/medi_sensor_bridge/medi_sensor_bridge.ino).
   - Leave `Environment` unchanged for the kit's blue DHT11 sensor.
   - Uncomment `#define Environment Environment_I2C` for the black DHT20/IIC variant.
   - Close Arduino IDE's Serial Monitor before connecting from the app.
3. Install dependencies and start the web app:

   ```sh
   npm install
   npm start
   ```

4. Open [http://127.0.0.1:4173](http://127.0.0.1:4173), go to **Symptoms**, expand **Sensor kit readings**, choose the Arduino USB serial port, then select **Connect USB**.

The backend binds to `127.0.0.1` by default. Set `PORT` to change the web port and `BAUD_RATE` to change the serial baud rate (default `9600`). The sketch and backend must use the same baud rate.

## Serial protocol

The sketch emits one JSON object per line:

```json
{"type":"sensor-reading","timestampMs":1200,"temperatureC":22.5,"humidityPercent":41.2,"pressurePa":101325,"altitudeM":12.3,"accelerationX":0.01,"accelerationY":0.02,"accelerationZ":0.99,"lightRaw":610,"soundRaw":154,"knobRaw":300,"buttonPressed":false,"buttonPressCount":0}
```

`buttonPressed` is true if the kit's button was held or pressed at any point since the previous frame. `buttonPressCount` counts presses since the board powered on; the sketch polls the button continuously between frames, so short taps are not missed.

## Medication box (prototype)

The kit's button stands in for the physical medication box. With the kit connected (see above), each press marks the partner's next untaken dose for today as taken on the **Today** screen, whatever the time of day, and shows a confirmation toast. Re-upload the sketch after updating it so frames include `buttonPressCount`; older sketches still work, but a press is only seen if it is held when a frame is sent.

The backend validates supported fields and their ranges before updating the latest reading. API endpoints:

- `GET /api/sensors/ports` — enumerate available serial ports
- `POST /api/sensors/connect` with `{"path":"/dev/cu.usbmodem..."}` — open the selected device
- `POST /api/sensors/disconnect` — close the serial connection
- `GET /api/sensors/status` — connection and validation status
- `GET /api/sensors/latest` — latest validated frame
- `GET /api/sensors/events` — server-sent events (`status`, `reading`, `error`)

Run the backend protocol tests with `npm test`.

## References

- [Arduino Sensor Kit library](https://github.com/arduino-libraries/Arduino_SensorKit)
- [Official combined Sensor Kit demo](https://github.com/arduino-libraries/Arduino_SensorKit/blob/main/examples/Combined_Demo/Combined_Demo.ino)
