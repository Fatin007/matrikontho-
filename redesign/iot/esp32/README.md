# ESP32 risk light

Three LEDs that react each time someone presses **ঝুঁকি মূল্যায়ন করুন** in the app: green, yellow and red flash in turn three times, then the result's colour blinks and stays on. Red is high risk, green is low, yellow is moderate or not enough information.

The ESP32 asks the API every 3 seconds: `GET /iot/latest` with the header `X-Device-Key`. The answer has a counter and the risk level only, never a name, phone or what the mother said:

```json
{"seq": 7, "risk_level": "HIGH", "at": "2026-12-20T10:15:02+00:00"}
```

When `seq` changes, a new assessment happened. The API keeps this in memory (`backend/app/iot.py`), so it resets when the API restarts; the device simply waits for the next one.

## Wiring

| LED | GPIO | Resistor |
|---|---|---|
| Red | 25 | 220 Ω to the LED's anode, cathode to GND |
| Yellow | 26 | 220 Ω |
| Green | 27 | 220 Ω |

`diagram.json` has the same circuit for Wokwi.

## Run it in Wokwi

1. On https://wokwi.com, start a new **ESP32** Arduino project.
2. Replace `sketch.ino` and `diagram.json` with the files here.
3. Add a file `libraries.txt` with the line `ArduinoJson` (or use the Library Manager tab).
4. Add a file `secrets.h`: copy `secrets.example.h` and put in the device key. The key is `IOT_DEVICE_KEY` in `backend/.env`, and is already set on Railway. Wokwi's `Wokwi-GUEST` Wi-Fi reaches the internet, so the sketch talks to the live API.
5. Press play. The serial monitor shows `WiFi... connected`, the LEDs do one self-test, then it waits.
6. Open https://matrikontho.vercel.app, run a screening and press **ঝুঁকি মূল্যায়ন করুন**. Within 3 seconds the LEDs flash and the serial monitor prints `new assessment #N: HIGH`.

Serial `HTTP 401` means the key is wrong; `HTTP 503` means `IOT_DEVICE_KEY` is not set on the API.

## On a real board

Same code. Put your Wi-Fi name and password in `secrets.h`, and flash with the Arduino IDE (board: ESP32 Dev Module, library: ArduinoJson 7).

## Limits

- One light for the whole app: every assessment by anyone triggers it. A light per hospital needs the hospital in the request.
- The sketch skips the TLS certificate check (`setInsecure`). Pin the API's root certificate before real patient use.
- Polling every 3 seconds keeps Railway's free plan from sleeping while the device is on.
