# Mausam Mitra — India's Hyper-Local Weather Map

**Mausam Mitra** is a full-screen Google satellite weather map covering every village, town, city, coast, and Himalayan pass in India (lat 5–38, lng 66–99). Move your cursor (or tap on mobile) over any spot to see hyper-local weather, IMD-aligned severe weather intelligence (heatwave, loo, cold wave, monsoon status, snowfall, fog, Norwesters/Kalbaisakhi), India NAQI air quality, multi-model comparisons, and a 10-day forecast.

> **Accuracy Note:** Forecasts are computed on ~1–25 km atmospheric model grids ("forecast for this ~1 km area"). Official severe weather warnings are issued exclusively by the India Meteorological Department ([mausam.imd.gov.in](https://mausam.imd.gov.in/)).

---

## Features
- **Full-screen India Satellite Map:** `@vis.gl/react-google-maps` with `region: "IN"`, Hybrid / Satellite / Terrain / Dark map styles, and India-restricted search via Places API (New).
- **Hover-to-Inspect:** 350 ms debounced hover tooltip rounded to 2 decimals (~1 km grid cell), cached for 10 minutes, `AbortController` request cancellation, and capped at 2 req/s.
- **India Weather Intelligence (`src/lib/indiaWeather.ts`):**
  - IMD Seasons (Winter, Summer/Pre-monsoon, South-West Monsoon, Post-monsoon/NE Monsoon)
  - Heatwave & Severe Heatwave (plains/coastal/hills + 30-yr ERA5 departure + absolute thresholds)
  - Cold Wave & Cold Day
  - Loo (hot dry westerly winds in NW/Central India, Mar–Jun)
  - Pleasant Sea Breeze (coastal afternoon onshore wind)
  - Monsoon Status (7-day & season-to-date vs ERA5 30-year normal)
  - IMD 24-hour Rainfall Categories (Very Light through Extremely Heavy ≥204.5 mm)
  - Himalayan Snowfall & Snow Depth (with >10 cm/day road closure warning)
  - Thunderstorm / Lightning & Norwester (Kalbaisakhi)
  - Dense Fog (<200 m / <1000 m visibility)
  - Coastal Cyclone-risk Wind Gust Hint
  - Context-aware 1-line Farmer Advisory
- **Multi-Source Transparency:** Primary Google Weather API + Open-Meteo (`ecmwf_ifs025`, `gfs_seamless`, `icon_seamless`) + ERA5 normals + Google Air Quality (`ind_cpcb` India NAQI) + RainViewer radar tiles. Flags *"Models disagree — lower confidence"* if rain chance differs by >30 percentage points.
- **Languages & Units:** English, हिन्दी (`hi`), বাংলা (`bn`) via `i18next` with localized Geocoding; °C/°F, km/h/m/s, mm/in toggles; IST timestamps.
- **Share & Install:** 1200×630 PNG Share Card (`html-to-image`), shareable `?lat=&lng=&z=` URLs, and PWA installability (`vite-plugin-pwa`).

---

## Google Cloud API Setup

1. Create or select a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Enable billing and **set a billing budget alert** (e.g., ₹500 / \$5) so you are notified before any unexpected usage.
3. Enable all **5 required APIs** on the same API key:
   - **Maps JavaScript API**
   - **Geocoding API**
   - **Places API (New)**
   - **Weather API**
   - **Air Quality API**
4. Under **Credentials → API Key → Application restrictions**, choose **Websites (HTTP referrers)** and restrict the key to your local dev URL (`http://localhost:5173/*`) and production Firebase Hosting domain (`https://your-project.web.app/*`). Under **API restrictions**, restrict the key to only the 5 APIs listed above.

### Cost Note
Hover requests round coordinates to 2 decimal places (~1 km cells), wait 350 ms after cursor rest, cancel in-flight calls on cursor move, cap throughput at 2 req/s, and cache each cell for 10 minutes. For personal demos and portfolio traffic, this keeps Google Maps Platform usage comfortably within Google's free monthly credit tier.

---

## Local Development

```bash
cp .env.example .env
# Edit .env and set VITE_GOOGLE_MAPS_API_KEY=your_key

npm install
npm run dev
```

Run unit tests and production build:

```bash
npm test
npm run build
```

---

## Deploy to Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # Select existing project, public directory: dist, SPA rewrite: Yes
npm run build
firebase deploy
```

---

## Credits
- **Data:** Google Weather, Open-Meteo (ECMWF/GFS/ICON), ERA5, Google Air Quality, RainViewer. Official warnings: IMD.
- **Built by:** Debashis Dutta
