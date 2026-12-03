# Smart Tomato Farm Dashboard

The current milestone is the responsive web dashboard based on the Figma frame. The mobile app is a later milestone.

## Run locally

```sh
npm install
npm run api
```

Use Node.js 22 or newer.

In a second terminal:

```sh
npm run dev
```

The dashboard polls the Node.js API every two seconds. If the API is not
running or no ESP8266 has posted yet, it keeps showing the bundled demo readings
and labels the connection state accordingly.

## ESP8266 sensor API

The API uses Node.js built-ins and stores the most recent 10,000 readings in
memory. Restarting the API clears its history. Start it with `npm run api`; by
default it listens on port `3001` and all network interfaces so a device on the
same trusted Wi-Fi can reach it.

- `GET /api/health` reports whether the API is running.
- `GET /api/readings?limit=500&rangeHours=24` returns the latest reading and up
  to 500 evenly spaced readings from the requested recent range. The API keeps
  at most 10,000 readings in memory.
- `POST /api/readings` accepts a sensor payload and adds a server timestamp.
- `GET /api/irrigation` returns the desired irrigation-test state.
- `POST /api/irrigation` accepts `{"running":true}` or `{"running":false}` from
  the configured dashboard origin in production. The ESP polls the
  authenticated `GET /api/irrigation?device=1` route.
- `npm run test:api` runs the API validation and endpoint tests.

The ESP8266 sketch is in `esp8266/TomatoFarmSensor/TomatoFarmSensor.ino`.
Before uploading it:

1. Install the ESP8266 board support package in Arduino IDE.
2. Copy `esp8266/TomatoFarmSensor/secrets.example.h` to
   `esp8266/TomatoFarmSensor/secrets.h`. Set `WIFI_SSID` and `WIFI_PASSWORD`
   there; `secrets.h` is ignored by Git so your Wi-Fi credentials are not
   committed.
3. Set `API_URL` in `secrets.h` to your computer's **private Wi-Fi IPv4
   address**, for example
   `http://192.168.1.10:3001/api/readings`. Do not use `localhost` there; that
   would refer to the ESP8266 itself. For Render, use the HTTPS URL described
   in the Render deployment steps below.
4. For local API testing, run `npm run api` and allow Node.js through Windows
   Firewall for **Private networks** if prompted. For the hosted API, use the
   Render URL in `API_URL` instead.
5. Upload the sketch and open Serial Monitor at `115200` baud.
6. Copy the `Sensor controls: http://...` address printed in Serial Monitor into
   a browser on the same Wi-Fi network. Readings start with fixed values.
   Slider changes update the ESP's current values; the ESP sends the complete
   set on its next 3-second reading cycle. Use the **Random readings** toggle
   to start or stop simulation; it is off by default. The ESP8266 continues
   hosting this control page on port `80`.

To send a test reading without the board, use PowerShell in another terminal:

```powershell
$reading = @{
  deviceId = "manual-test"
  soilMoisture = 68
  temperature = 21.5
  humidity = 74
  soilPH = 6.8
  nitrogen = 85
  phosphorus = 62
  potassium = 47
  rainProbability = 12
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3001/api/readings" `
  -Method Post -ContentType "application/json" -Body $reading
```

The sketch sends the complete sensor set on a 3-second schedule
(`READING_INTERVAL_MS`), using fixed values by default. Slider changes are held
by the ESP and included in the next scheduled reading; they do not create an
extra API post. The **Random readings** toggle enables or pauses the separate
random generator functions. Replace those functions with actual sensor reads
when the hardware is connected. The API validates each value and returns HTTP
`201` for accepted readings.

The dashboard's irrigation **Run Now** button sets a test-running state in the
API. The ESP polls that state once per second using its device bearer token and
blinks the ESP8266 onboard LED (`LED_BUILTIN`, active-low) on/off every 500 ms;
**Stop Run** turns the LED off. This is a connectivity/LED test only and does
not operate a pump or valve. The desired state is held in API memory and resets
to stopped if the API restarts. Deploy the API, rebuild the dashboard, and
upload the updated ESP sketch for this end-to-end feature.

Local development leaves the write token unset for convenience, so keep the
local API on a trusted network. The Render deployment requires a bearer token
for device writes; the readings endpoint remains publicly readable by design.
Do not expose an unauthenticated local API to the public internet.

## Deploy to GitHub Pages

The GitHub Actions workflow builds and deploys this site whenever you push to
the `main` branch. It also supports manual runs from the Actions tab. Vite
uses the Pages base path during the workflow build, so imported images and other
assets work from a project site's subpath.

1. Create a GitHub repository for this project.
2. In the repository, open **Settings → Pages** and set the build and deployment
   source to **GitHub Actions**.
3. Add the repository as a remote and push the `main` branch (replace the
   URL with your repository's URL):

   ```sh
   git remote add origin https://github.com/<OWNER>/<REPOSITORY>.git
   git add .
   git commit -m "Prepare GitHub Pages deployment"
   git push -u origin main
   ```

4. Open the repository's **Actions** tab and wait for **Deploy to GitHub Pages**
   to finish. The site URL is shown in the deployment job; project sites
   typically use `https://<OWNER>.github.io/<REPOSITORY>/`.

If your default branch is not `main`, update the branch in
`.github/workflows/deploy.yml` before pushing.

GitHub Pages serves only the static dashboard; it does not run this Node.js
API. Follow the next section to deploy the API to Render.

## Deploy the API to Render

The root `render.yaml` defines a Render web service. It binds to Render's
`PORT`, exposes the health check at `/api/health`, enables CORS for this
project's GitHub Pages origin, and requires a write token in production.

1. Push the project, including `render.yaml`, to the `main` branch on GitHub.
2. In Render, choose **New → Blueprint**, connect `satya-mehta/tomatoFarm`,
   select `main`, and apply the `render.yaml` Blueprint.
3. Generate a strong random token locally, for example:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Enter it when Render prompts for `API_WRITE_TOKEN`. Keep it private.
4. Wait for the service deployment. Copy its HTTPS service URL, such as
   `https://tomato-farm-api.onrender.com`, and check
   `https://<your-service>.onrender.com/api/health`. It should return
   `{"status":"ok","latestAt":null}` before the first device reading.
5. In GitHub, open **Settings → Secrets and variables → Actions → Variables**
   and add `VITE_API_BASE_URL` with
   `https://<your-service>.onrender.com/api`. Re-run the Pages workflow or push
   a commit so the frontend rebuilds with that URL.
6. Copy `secrets.example.h` to the ignored `secrets.h` if you have not already.
   Set `API_URL` to
   `https://<your-service>.onrender.com/api/readings` and set `API_TOKEN` to
   the same token configured in Render. Upload the sketch. Its TLS client uses
   the included GTS Root R4 certificate and obtains time via NTP to validate
   HTTPS. If Render changes its certificate chain, update this trust anchor.
7. Open the GitHub Pages site. After the ESP posts, the dashboard should show
   the device values and an **ESP8266 Connected** status.

If you change the GitHub Pages origin or add a custom domain, update
`CORS_ORIGIN` in `render.yaml` to the site's origin (scheme and host only, no
path), then redeploy the Render Blueprint. CORS controls browser access; the
write token protects device submissions.

The Render free web service can sleep after 15 minutes without requests and
may take about a minute to wake. Its in-memory reading history is cleared when
the service restarts or sleeps. The ESP8266's periodic posts keep it active
while the device is online (the default post interval is 3 seconds); if the
device stops posting, the service may sleep. Use persistent storage for
long-term history. The 10,000-reading memory limit holds about 8.3 hours at
the default 3-second interval, so it cannot retain a full day of readings.
The free service is intended for testing, not production.

## Project structure

- `src/components/` contains the dashboard panels, navigation, metric tiles, and charts.
- `src/data/mockData.ts` contains demo sensor readings, alerts, historical chart values, and insights.
- `src/api/` and `src/hooks/useSensorData.ts` fetch and poll the typed REST API.
- `server/` contains the Node.js API and its tests.
- `render.yaml` configures the Render web service.
- `esp8266/` contains the ESP8266 Arduino sketch.
- `src/styles/tokens.css` defines the color palette, typography, radii, shadows, and layout dimensions.
- `src/assets/` contains the locally stored Figma imagery used by the dashboard.

## Editing and API integration

Update theme values in `src/styles/tokens.css` and demo values in
`src/data/mockData.ts`. The dashboard uses API readings when available and
falls back to demo values otherwise.

The Figma design specifies Nimbus Sans. The stylesheet uses it when installed and falls back to Segoe UI or Arial.

## Scripts

- `npm run dev` starts the Vite development server.
- `npm run api` starts the Node.js sensor API.
- `npm run build` type-checks and creates the production build.
- `npm run lint` runs Oxlint.
- `npm run test:api` runs the API tests.
