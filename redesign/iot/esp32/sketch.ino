// Matrikontho risk light: blinks the green, yellow and red LEDs each time someone presses
// "ঝুঁকি মূল্যায়ন করুন" in the app, then lights the colour of the result.
//
// The ESP32 polls GET /iot/latest every few seconds (backend app/iot.py). The answer has
// only a counter and the risk level: {"seq": 7, "risk_level": "HIGH", "at": "..."}.
// When the counter goes up, a new assessment happened.

#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>

#include "secrets.h"  // WIFI_SSID, WIFI_PASSWORD, API_URL, DEVICE_KEY (copy secrets.example.h)

const int RED = 25;
const int YELLOW = 26;
const int GREEN = 27;
const unsigned long POLL_MS = 3000;

long lastSeq = -1;  // -1: not read yet, so an old result does not blink at power-on

void allOff() {
  digitalWrite(RED, LOW);
  digitalWrite(YELLOW, LOW);
  digitalWrite(GREEN, LOW);
}

int pinFor(const char *risk) {
  if (strcmp(risk, "HIGH") == 0) return RED;
  if (strcmp(risk, "LOW") == 0) return GREEN;
  return YELLOW;  // MODERATE, and UNKNOWN: missing information is never shown as low risk
}

// All three in turn (green, yellow, red) three times, then the result's colour blinks and stays on.
void show(const char *risk) {
  const int order[] = {GREEN, YELLOW, RED};
  for (int round = 0; round < 3; round++) {
    for (int pin : order) {
      allOff();
      digitalWrite(pin, HIGH);
      delay(150);
    }
  }
  allOff();
  int pin = pinFor(risk);
  for (int i = 0; i < 5; i++) {
    digitalWrite(pin, HIGH);
    delay(250);
    digitalWrite(pin, LOW);
    delay(250);
  }
  digitalWrite(pin, HIGH);
}

void connectWifi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    digitalWrite(YELLOW, !digitalRead(YELLOW));  // yellow flickers while connecting
    delay(250);
    Serial.print(".");
  }
  digitalWrite(YELLOW, LOW);
  Serial.println(" connected");
}

void poll() {
  WiFiClientSecure tls;
  // shortcut: no certificate check; pin the API's root CA before using real patient data.
  tls.setInsecure();
  HTTPClient http;
  http.setTimeout(8000);
  if (!http.begin(tls, String(API_URL) + "/iot/latest")) return;
  http.addHeader("X-Device-Key", DEVICE_KEY);
  int code = http.GET();
  if (code != 200) {
    Serial.printf("poll failed: HTTP %d\n", code);  // 401: wrong DEVICE_KEY, 503: key not set on the API
    http.end();
    return;
  }
  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, http.getString());
  http.end();
  if (err) {
    Serial.printf("bad JSON: %s\n", err.c_str());
    return;
  }
  long seq = doc["seq"] | 0L;
  const char *risk = doc["risk_level"] | "UNKNOWN";
  if (lastSeq >= 0 && seq != lastSeq) {  // != also catches a restart of the API (counter back to 0)
    Serial.printf("new assessment #%ld: %s\n", seq, risk);
    show(risk);
  }
  lastSeq = seq;
}

void setup() {
  Serial.begin(115200);
  pinMode(RED, OUTPUT);
  pinMode(YELLOW, OUTPUT);
  pinMode(GREEN, OUTPUT);
  allOff();
  connectWifi();
  show("LOW");  // self-test: shows the wiring works
  allOff();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWifi();
  poll();
  delay(POLL_MS);
}
