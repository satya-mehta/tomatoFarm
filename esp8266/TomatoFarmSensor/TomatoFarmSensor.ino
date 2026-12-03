#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <ESP8266WebServer.h>
#include <WiFiClient.h>
#include <WiFiClientSecure.h>
#include <Ticker.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include "secrets.h"

const char* DEVICE_ID = "tomato-bed-01";
const unsigned long READING_INTERVAL_MS = 3000;
const unsigned long IRRIGATION_POLL_INTERVAL_MS = 1000;
const unsigned long IRRIGATION_BLINK_INTERVAL_MS = 500;

ESP8266WebServer webServer(80);
BearSSL::X509List renderRootCa(RENDER_ROOT_CA_CERT);
Ticker irrigationLedTicker;
unsigned long lastReadingAt = 0;
unsigned long lastIrrigationPollAt = 0;
bool manualMode = true;
bool irrigationRunning = false;
volatile bool irrigationLedOn = false;
int lastApiStatus = 0;

float soilMoistureValue = 68.0;
float temperatureValue = 21.5;
float humidityValue = 74.0;
float soilPHValue = 6.8;
float nitrogenValue = 85.0;
float phosphorusValue = 62.0;
float potassiumValue = 47.0;
float rainProbabilityValue = 12.0;

const char INDEX_HTML[] PROGMEM = R"rawliteral(
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#123c2d">
  <title>Tomato Farm · ESP8266 Controls</title>
  <style>
    :root {
      color-scheme: light;
      font-family: Inter, "Segoe UI", Arial, sans-serif;
      color: #17251e;
      background: #f3f7f4;
      font-synthesis: none;
    }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; }
    header {
      padding: 18px max(20px, calc((100% - 900px) / 2));
      background: #123c2d;
      color: white;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand-mark {
      display: grid;
      width: 40px;
      height: 40px;
      place-items: center;
      border: 1px solid #6f9e85;
      border-radius: 12px;
      color: #ff765f;
      font-size: 22px;
    }
    .brand strong { display: block; font-size: 15px; }
    .brand small { display: block; margin-top: 3px; color: #bbd2c4; font-size: 11px; }
    main { width: min(100% - 28px, 860px); margin: 30px auto; }
    .intro { margin-bottom: 18px; }
    h1 { margin: 0 0 7px; font-size: clamp(22px, 4vw, 29px); letter-spacing: -.5px; }
    .intro p { margin: 0; color: #607066; font-size: 14px; line-height: 1.5; }
    .device-status {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 18px 0;
      padding: 12px 15px;
      border: 1px solid #dfe9e2;
      border-radius: 12px;
      background: white;
      color: #526459;
      font-size: 12px;
    }
    .device-status span:first-child { display: flex; align-items: center; gap: 8px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: #f59e0b; }
    .dot.online { background: #10b981; }
    .mode { color: #16704f; font-weight: 700; }
    .controls {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 13px;
    }
    .control {
      min-width: 0;
      padding: 16px;
      border: 1px solid #e0e9e3;
      border-radius: 13px;
      background: white;
      box-shadow: 0 2px 6px rgb(24 52 38 / 4%);
    }
    .control-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .control label { color: #46564b; font-size: 13px; font-weight: 650; }
    output { color: #176f50; font-size: 13px; font-weight: 750; font-variant-numeric: tabular-nums; }
    input[type=range] {
      width: 100%;
      height: 22px;
      margin: 12px 0 3px;
      accent-color: #159267;
      cursor: pointer;
    }
    .bounds { display: flex; justify-content: space-between; color: #8a978e; font-size: 10px; }
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      margin-top: 18px;
      padding: 15px;
      border: 1px solid #e0e9e3;
      border-radius: 13px;
      background: white;
    }
    button {
      min-height: 40px;
      padding: 0 15px;
      border: 0;
      border-radius: 9px;
      background: #176f50;
      color: white;
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    button:hover { background: #105b40; }
    button:focus-visible, input:focus-visible { outline: 3px solid #9de5c7; outline-offset: 2px; }
    .random-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: flex-start;
      gap: 10px;
      border: 1px solid #dfe9e2;
      background: #f3f7f4;
      color: #34443a;
    }
    .random-toggle:hover { background: #e8f2ec; }
    .random-toggle:disabled { cursor: wait; opacity: .7; }
    .toggle-track {
      display: inline-flex;
      width: 38px;
      height: 22px;
      align-items: center;
      padding: 3px;
      border-radius: 999px;
      background: #aab8ad;
      transition: background .16s ease;
    }
    .toggle-thumb {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: white;
      transition: transform .16s ease;
    }
    .random-toggle[aria-checked="true"] .toggle-track { background: #159267; }
    .random-toggle[aria-checked="true"] .toggle-thumb { transform: translateX(16px); }
    .toggle-label { font-size: 12px; }
    .toggle-label strong { margin-left: 3px; }
    #message { color: #64746a; font-size: 12px; }
    footer { padding: 20px 0 4px; color: #89968d; font-size: 11px; line-height: 1.5; }
    @media (max-width: 560px) {
      header { padding: 15px 18px; }
      main { margin-top: 22px; }
      .controls { grid-template-columns: 1fr; gap: 10px; }
      .control { padding: 14px; }
      .actions { align-items: stretch; }
      button { width: 100%; }
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">✳</span>
      <span><strong>Smart Tomato Farm</strong><small>ESP8266 sensor controls</small></span>
    </div>
  </header>
  <main>
    <section class="intro">
      <h1>Sensor simulator</h1>
      <p>Sensor values stay fixed by default. Adjust a slider to send an updated value, or resume random readings when you want the simulator running.</p>
    </section>
    <div class="device-status" role="status">
      <span><i class="dot" id="wifi-dot"></i><span id="wifi-state">Checking Wi-Fi…</span></span>
      <span class="mode" id="mode">Loading values…</span>
    </div>
    <section class="controls" aria-label="Sensor values">
      <div class="control">
        <div class="control-head"><label for="soilMoisture">Soil moisture</label><output id="soilMoisture-out" for="soilMoisture">68%</output></div>
        <input id="soilMoisture" type="range" min="35" max="85" step="1" value="68">
        <div class="bounds"><span>35%</span><span>85%</span></div>
      </div>
      <div class="control">
        <div class="control-head"><label for="temperature">Temperature</label><output id="temperature-out" for="temperature">21.5°C</output></div>
        <input id="temperature" type="range" min="18" max="35" step="0.1" value="21.5">
        <div class="bounds"><span>18°C</span><span>35°C</span></div>
      </div>
      <div class="control">
        <div class="control-head"><label for="humidity">Humidity</label><output id="humidity-out" for="humidity">74%</output></div>
        <input id="humidity" type="range" min="35" max="90" step="1" value="74">
        <div class="bounds"><span>35%</span><span>90%</span></div>
      </div>
      <div class="control">
        <div class="control-head"><label for="soilPH">Soil pH</label><output id="soilPH-out" for="soilPH">6.8</output></div>
        <input id="soilPH" type="range" min="5.5" max="7.5" step="0.1" value="6.8">
        <div class="bounds"><span>5.5</span><span>7.5</span></div>
      </div>
      <div class="control">
        <div class="control-head"><label for="nitrogen">Nitrogen</label><output id="nitrogen-out" for="nitrogen">85 ppm</output></div>
        <input id="nitrogen" type="range" min="20" max="120" step="1" value="85">
        <div class="bounds"><span>20 ppm</span><span>120 ppm</span></div>
      </div>
      <div class="control">
        <div class="control-head"><label for="phosphorus">Phosphorus</label><output id="phosphorus-out" for="phosphorus">62 ppm</output></div>
        <input id="phosphorus" type="range" min="15" max="100" step="1" value="62">
        <div class="bounds"><span>15 ppm</span><span>100 ppm</span></div>
      </div>
      <div class="control">
        <div class="control-head"><label for="potassium">Potassium</label><output id="potassium-out" for="potassium">47 ppm</output></div>
        <input id="potassium" type="range" min="20" max="120" step="1" value="47">
        <div class="bounds"><span>20 ppm</span><span>120 ppm</span></div>
      </div>
      <div class="control">
        <div class="control-head"><label for="rainProbability">Rain probability</label><output id="rainProbability-out" for="rainProbability">12%</output></div>
        <input id="rainProbability" type="range" min="0" max="100" step="1" value="12">
        <div class="bounds"><span>0%</span><span>100%</span></div>
      </div>
    </section>
    <section class="actions">
      <button id="random-toggle" class="random-toggle" type="button" role="switch" aria-label="Random readings" aria-checked="false">
        <span class="toggle-track" aria-hidden="true"><span class="toggle-thumb"></span></span>
        <span class="toggle-label">Random readings <strong id="random-state">Off</strong></span>
      </button>
      <span id="message" aria-live="polite">Random readings are off. Values are fixed until you change a slider.</span>
    </section>
    <footer>
      Developed and designed by Satya Mehta
    </footer>
  </main>
  <script>
    const fields = ['soilMoisture', 'temperature', 'humidity', 'soilPH', 'nitrogen', 'phosphorus', 'potassium', 'rainProbability'];
    const percentFields = new Set(['soilMoisture', 'humidity', 'rainProbability']);
    const ppmFields = new Set(['nitrogen', 'phosphorus', 'potassium']);
    const message = document.getElementById('message');
    const randomToggle = document.getElementById('random-toggle');
    const dirtyFields = new Set();
    let currentManualMode = true;
    let updateTimer;
    let stateRevision = 0;
    let stateRequestController;
    let isSaving = false;
    let queuedManualMode = null;

    function formatValue(field, value) {
      const number = Number(value);
      if (percentFields.has(field)) return `${Math.round(number)}%`;
      if (ppmFields.has(field)) return `${Math.round(number)} ppm`;
      if (field === 'temperature') return `${number.toFixed(1)}°C`;
      return number.toFixed(1);
    }

    function updateControl(field, value) {
      const input = document.getElementById(field);
      if (document.activeElement !== input) input.value = value;
      document.getElementById(`${field}-out`).textContent = formatValue(field, value);
    }

    function syncState(state) {
      currentManualMode = state.manualMode;
      fields.forEach((field) => {
        if (!dirtyFields.has(field)) updateControl(field, state[field]);
      });
      document.getElementById('mode').textContent = currentManualMode ? 'Fixed values' : 'Random values';
      randomToggle.setAttribute('aria-checked', String(!currentManualMode));
      document.getElementById('random-state').textContent = currentManualMode ? 'Off' : 'On';
      document.getElementById('wifi-state').textContent = state.wifiConnected
        ? `Wi-Fi connected · API HTTP ${state.apiStatus || 'not sent yet'}`
        : 'Wi-Fi disconnected';
      document.getElementById('wifi-dot').classList.toggle('online', state.wifiConnected);
    }

    async function readState() {
      if (isSaving || dirtyFields.size > 0) return;

      const requestRevision = stateRevision;
      const controller = new AbortController();
      stateRequestController?.abort();
      stateRequestController = controller;
      try {
        const response = await fetch('/settings', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('ESP8266 did not return its current state.');
        const state = await response.json();
        if (requestRevision !== stateRevision || isSaving || dirtyFields.size > 0) return;
        syncState(state);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        message.textContent = error.message;
      } finally {
        if (stateRequestController === controller) stateRequestController = undefined;
      }
    }

    async function saveSettings(manualMode) {
      clearTimeout(updateTimer);
      if (isSaving) {
        queuedManualMode = manualMode;
        return;
      }

      stateRequestController?.abort();
      stateRevision += 1;
      const requestRevision = stateRevision;
      isSaving = true;
      randomToggle.disabled = true;
      const body = new URLSearchParams({ manual: manualMode ? '1' : '0' });
      if (manualMode) {
        fields.forEach((field) => body.set(field, document.getElementById(field).value));
      }
      message.textContent = manualMode ? 'Saving fixed values for the next reading…' : 'Updating random mode…';
      try {
        const response = await fetch('/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        });
        const state = await response.json();
        if (!response.ok) throw new Error(state.error || 'Could not save sensor values.');
        if (requestRevision === stateRevision) dirtyFields.clear();
        syncState(state);
        message.textContent = manualMode
          ? 'Fixed values saved. They will be sent with the next scheduled reading.'
          : 'Random readings are on and will be sent on the configured schedule.';
      } catch (error) {
        message.textContent = error.message;
      } finally {
        isSaving = false;
        randomToggle.disabled = false;
        if (queuedManualMode !== null) {
          const nextManualMode = queuedManualMode;
          queuedManualMode = null;
          void saveSettings(nextManualMode);
        }
      }
    }

    fields.forEach((field) => {
      const input = document.getElementById(field);
      input.addEventListener('input', () => {
        stateRevision += 1;
        dirtyFields.add(field);
        stateRequestController?.abort();
        updateControl(field, input.value);
        clearTimeout(updateTimer);
        updateTimer = setTimeout(() => void saveSettings(true), 250);
      });
      input.addEventListener('change', () => {
        clearTimeout(updateTimer);
        void saveSettings(true);
      });
    });

    randomToggle.addEventListener('click', () => void saveSettings(!currentManualMode));
    readState();
    setInterval(readState, 2000);
  </script>
</body>
</html>
)rawliteral";

float randomFloat(float minimum, float maximum) {
  const long minimumHundredths = (long)(minimum * 100);
  const long maximumHundredths = (long)(maximum * 100);
  return random(minimumHundredths, maximumHundredths + 1) / 100.0;
}

float readSoilMoisturePercent() {
  if (!manualMode) soilMoistureValue = randomFloat(45.0, 80.0);
  return soilMoistureValue;
}

float readAirTemperatureCelsius() {
  if (!manualMode) temperatureValue = randomFloat(20.0, 32.0);
  return temperatureValue;
}

float readAirHumidityPercent() {
  if (!manualMode) humidityValue = randomFloat(45.0, 85.0);
  return humidityValue;
}

float readSoilPH() {
  if (!manualMode) soilPHValue = randomFloat(5.8, 7.2);
  return soilPHValue;
}

float readNitrogenPpm() {
  if (!manualMode) nitrogenValue = random(40, 101);
  return nitrogenValue;
}

float readPhosphorusPpm() {
  if (!manualMode) phosphorusValue = random(30, 81);
  return phosphorusValue;
}

float readPotassiumPpm() {
  if (!manualMode) potassiumValue = random(35, 96);
  return potassiumValue;
}

float estimateRainProbabilityPercent() {
  if (!manualMode) rainProbabilityValue = randomFloat(0.0, 40.0);
  return rainProbabilityValue;
}

String settingsJson() {
  String json = "{\"manualMode\":";
  json += manualMode ? "true" : "false";
  json += ",\"wifiConnected\":";
  json += WiFi.status() == WL_CONNECTED ? "true" : "false";
  json += ",\"apiStatus\":";
  json += String(lastApiStatus);
  json += ",\"soilMoisture\":";
  json += String(soilMoistureValue, 2);
  json += ",\"temperature\":";
  json += String(temperatureValue, 2);
  json += ",\"humidity\":";
  json += String(humidityValue, 2);
  json += ",\"soilPH\":";
  json += String(soilPHValue, 2);
  json += ",\"nitrogen\":";
  json += String(nitrogenValue, 0);
  json += ",\"phosphorus\":";
  json += String(phosphorusValue, 0);
  json += ",\"potassium\":";
  json += String(potassiumValue, 0);
  json += ",\"rainProbability\":";
  json += String(rainProbabilityValue, 2);
  json += "}";
  return json;
}

bool readBoundedValue(const char* name, float minimum, float maximum, float& value) {
  if (!webServer.hasArg(name)) return false;

  const String rawValue = webServer.arg(name);
  char* end = nullptr;
  const float parsedValue = strtof(rawValue.c_str(), &end);
  if (end == rawValue.c_str() || *end != '\0' || !isfinite(parsedValue)) return false;
  if (parsedValue < minimum || parsedValue > maximum) return false;

  value = parsedValue;
  return true;
}

void handleRoot() {
  webServer.sendHeader("Cache-Control", "no-store");
  webServer.send_P(200, "text/html; charset=utf-8", INDEX_HTML);
}

void handleReadSettings() {
  webServer.sendHeader("Cache-Control", "no-store");
  webServer.send(200, "application/json", settingsJson());
}

void handleSaveSettings() {
  const String requestedMode = webServer.arg("manual");
  if (requestedMode == "0") {
    manualMode = false;
    webServer.send(200, "application/json", settingsJson());
    return;
  }
  if (requestedMode != "1") {
    webServer.send(400, "application/json", "{\"error\":\"manual must be 0 or 1.\"}");
    return;
  }

  float soilMoisture = soilMoistureValue;
  float temperature = temperatureValue;
  float humidity = humidityValue;
  float soilPH = soilPHValue;
  float nitrogen = nitrogenValue;
  float phosphorus = phosphorusValue;
  float potassium = potassiumValue;
  float rainProbability = rainProbabilityValue;

  const bool valid =
    readBoundedValue("soilMoisture", 35.0, 85.0, soilMoisture) &&
    readBoundedValue("temperature", 18.0, 35.0, temperature) &&
    readBoundedValue("humidity", 35.0, 90.0, humidity) &&
    readBoundedValue("soilPH", 5.5, 7.5, soilPH) &&
    readBoundedValue("nitrogen", 20.0, 120.0, nitrogen) &&
    readBoundedValue("phosphorus", 15.0, 100.0, phosphorus) &&
    readBoundedValue("potassium", 20.0, 120.0, potassium) &&
    readBoundedValue("rainProbability", 0.0, 100.0, rainProbability);

  if (!valid) {
    webServer.send(400, "application/json", "{\"error\":\"One or more sensor values are invalid.\"}");
    return;
  }

  soilMoistureValue = soilMoisture;
  temperatureValue = temperature;
  humidityValue = humidity;
  soilPHValue = soilPH;
  nitrogenValue = nitrogen;
  phosphorusValue = phosphorus;
  potassiumValue = potassium;
  rainProbabilityValue = rainProbability;
  manualMode = true;
  webServer.send(200, "application/json", settingsJson());
}

void connectToWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.print("Connected. Device IP: ");
  Serial.println(WiFi.localIP());
  Serial.print("Sensor controls: http://");
  Serial.println(WiFi.localIP());
}

bool usesHttpsApi() {
  return String(API_URL).startsWith("https://");
}

void synchronizeClock() {
  configTime(0, 0, "pool.ntp.org", "time.cloudflare.com");
  time_t now = time(nullptr);
  for (int attempt = 0; now < 1700000000 && attempt < 30; attempt++) {
    delay(500);
    now = time(nullptr);
  }
  if (now < 1700000000) {
    Serial.println("NTP time sync failed; HTTPS certificate validation may fail.");
  }
}

int sendPayload(WiFiClient& client, const String& payload) {
  HTTPClient http;
  if (!http.begin(client, API_URL)) {
    Serial.println("Could not initialize the sensor API request.");
    return -1;
  }

  http.addHeader("Content-Type", "application/json");
  if (strlen(API_TOKEN) > 0) {
    http.addHeader("Authorization", String("Bearer ") + API_TOKEN);
  }

  const int statusCode = http.POST(payload);
  if (statusCode < 0) {
    Serial.printf("Request failed: %s\n", http.errorToString(statusCode).c_str());
  }
  http.end();
  return statusCode;
}

String irrigationApiUrl() {
  String url = API_URL;
  const int readingsPath = url.lastIndexOf("/readings");
  if (readingsPath < 0) return "";
  url.remove(readingsPath);
  url += "/irrigation?device=1";
  return url;
}

bool readIrrigationState(WiFiClient& client, bool& running) {
  const String url = irrigationApiUrl();
  if (url.length() == 0) {
    Serial.println("API_URL must end in /readings to poll irrigation commands.");
    return false;
  }

  HTTPClient http;
  if (!http.begin(client, url)) {
    Serial.println("Could not initialize the irrigation state request.");
    return false;
  }

  http.setTimeout(1500);
  if (strlen(API_TOKEN) > 0) {
    http.addHeader("Authorization", String("Bearer ") + API_TOKEN);
  }
  const int statusCode = http.GET();
  if (statusCode != 200) {
    if (statusCode < 0) {
      Serial.printf("Irrigation state request failed: %s\n", http.errorToString(statusCode).c_str());
    } else {
      Serial.printf("Irrigation state request returned HTTP %d\n", statusCode);
    }
    http.end();
    return false;
  }

  const String response = http.getString();
  http.end();
  if (response.indexOf("\"running\":true") >= 0) {
    running = true;
    return true;
  }
  if (response.indexOf("\"running\":false") >= 0) {
    running = false;
    return true;
  }

  Serial.println("Irrigation API returned an invalid state.");
  return false;
}

void toggleIrrigationLed() {
  irrigationLedOn = !irrigationLedOn;
  digitalWrite(LED_BUILTIN, irrigationLedOn ? LOW : HIGH);
}

void applyIrrigationState(bool running) {
  if (irrigationRunning == running) return;

  irrigationRunning = running;
  if (irrigationRunning) {
    irrigationLedOn = true;
    digitalWrite(LED_BUILTIN, LOW);
    irrigationLedTicker.attach_ms(IRRIGATION_BLINK_INTERVAL_MS, toggleIrrigationLed);
    Serial.println("Irrigation LED test started.");
  } else {
    irrigationLedTicker.detach();
    irrigationLedOn = false;
    digitalWrite(LED_BUILTIN, HIGH);
    Serial.println("Irrigation LED test stopped.");
  }
}

void pollIrrigationState() {
  if (WiFi.status() != WL_CONNECTED) return;

  bool requestedState = irrigationRunning;
  bool receivedState = false;
  if (usesHttpsApi()) {
    BearSSL::WiFiClientSecure secureClient;
    secureClient.setTrustAnchors(&renderRootCa);
    receivedState = readIrrigationState(secureClient, requestedState);
  } else {
    WiFiClient client;
    receivedState = readIrrigationState(client, requestedState);
  }

  if (receivedState) applyIrrigationState(requestedState);
}

void postReading() {
  if (WiFi.status() != WL_CONNECTED) {
    connectToWiFi();
  }

  String payload = "{\"deviceId\":\"";
  payload += DEVICE_ID;
  payload += "\",\"soilMoisture\":";
  payload += String(readSoilMoisturePercent(), 2);
  payload += ",\"temperature\":";
  payload += String(readAirTemperatureCelsius(), 2);
  payload += ",\"humidity\":";
  payload += String(readAirHumidityPercent(), 2);
  payload += ",\"soilPH\":";
  payload += String(readSoilPH(), 2);
  payload += ",\"nitrogen\":";
  payload += String(readNitrogenPpm(), 0);
  payload += ",\"phosphorus\":";
  payload += String(readPhosphorusPpm(), 0);
  payload += ",\"potassium\":";
  payload += String(readPotassiumPpm(), 0);
  payload += ",\"rainProbability\":";
  payload += String(estimateRainProbabilityPercent(), 2);
  payload += "}";

  if (usesHttpsApi()) {
    BearSSL::WiFiClientSecure secureClient;
    secureClient.setTrustAnchors(&renderRootCa);
    lastApiStatus = sendPayload(secureClient, payload);
  } else {
    WiFiClient client;
    lastApiStatus = sendPayload(client, payload);
  }

  Serial.printf("POST %s -> HTTP %d\n", payload.c_str(), lastApiStatus);
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_BUILTIN, OUTPUT);
  digitalWrite(LED_BUILTIN, HIGH);
  randomSeed(ESP.getChipId() ^ micros());
  connectToWiFi();
  if (usesHttpsApi()) synchronizeClock();

  webServer.on("/", HTTP_GET, handleRoot);
  webServer.on("/settings", HTTP_GET, handleReadSettings);
  webServer.on("/settings", HTTP_POST, handleSaveSettings);
  webServer.onNotFound([]() {
    webServer.send(404, "application/json", "{\"error\":\"Page not found.\"}");
  });
  webServer.begin();
  Serial.println("ESP8266 control page is ready.");

  postReading();
  lastReadingAt = millis();
}

void loop() {
  webServer.handleClient();

  unsigned long now = millis();
  if (now - lastIrrigationPollAt >= IRRIGATION_POLL_INTERVAL_MS) {
    lastIrrigationPollAt = now;
    pollIrrigationState();
  }

  now = millis();
  if (now - lastReadingAt >= READING_INTERVAL_MS) {
    lastReadingAt = now;
    postReading();
  }

  delay(2);
}
