# Medi medication box

The Arduino's confirmation button marks the next untaken dose on the app's **Today** screen. No sensor readings or connection controls are shown in the app.

## Setup

1. Connect the medication box to the computer over USB.
2. In Arduino IDE, install **Arduino_SensorKit** from Library Manager and upload `SmartMedicationBox1.ino`.
   - Keep `DEBUG_SERIAL` set to `false`; the app expects JSON-only serial output.
   - Close Arduino IDE's Serial Monitor.
3. Start the app:

   ```sh
   npm install
   npm start
   ```

The backend automatically connects to one uniquely identified Arduino USB serial port at `9600` baud. It checks at startup and continues checking while the app runs. If multiple Arduino ports are connected, it logs a warning and waits rather than choosing one arbitrarily. No connection or sensor-reading controls appear in the app.

## Button behavior

The updated reminder sketch sends a JSON line once per second, including `buttonPressCount`. The count increases only after the reminder's light and movement steps, the two-second button delay, and a 400 ms button hold. Each new count marks the next untaken dose for today as taken on the **Today** screen. The backend also recognizes `STATE -> DONE` from an already-uploaded version of the sketch, so it can process successful confirmations before you re-upload the updated JSON version.

For testing, `TEST_REMINDER_AFTER_SECONDS` is currently set to 5 seconds. Run `npm test` for the serial protocol tests.
