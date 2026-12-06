# WeatherNow: Weather Dashboard

A responsive weather dashboard built with React and the OpenWeatherMap API, for the InternCareerPath Full Stack Web Development internship (Project 6).

**Live demo:** _add your deployed URL here_

## Features
- **Current conditions:** temperature, feels-like, today's high and low, description, local time of the city
- **City search** with live suggestions (OpenWeatherMap Geocoding API)
- **Use my location:** browser Geolocation API, converted to a place name
- **Charts built from scratch with SVG:**
  - 24-hour temperature curve with rain-chance bars
  - 5-day forecast with a low-to-high range bar for each day
  - Sun arc showing where the sun is between sunrise and sunset
- **Details:** humidity, wind speed and direction, pressure, visibility, cloud cover, air quality
- **°C / °F switch** without a new request (values are converted on screen)
- Recent searches and your last place and unit are remembered (localStorage)
- Card colour changes with the weather (clear, clouds, rain, storm, snow, mist, night)
- Loading, error and "no key yet" screens with clear messages
- Responsive layout for phone, tablet and desktop; animations switch off for visitors who prefer reduced motion

## Tech stack
| Area | Choice |
|------|--------|
| UI | React 18 + Vite |
| Data | OpenWeatherMap: Current Weather, 5-day Forecast, Geocoding, Air Pollution (all free tier) |
| Location | Browser Geolocation API |
| Charts | Plain SVG and CSS, no chart library |
| Styling | Plain CSS |

## How to run

### Step 1: Get a free API key
1. Create a free account at https://openweathermap.org/api
2. Open **My API keys** in your profile and copy the key.
3. New keys can take up to a couple of hours to start working. Until then the app shows "API key is invalid or not active yet".

### Step 2: Set up the project
You need Node.js 18 or newer (check with `node -v`). In the unzipped folder:
```bash
npm install
```
Copy `.env.example` to `.env` and paste your key:
```
VITE_OWM_API_KEY=paste_your_key_here
```

### Step 3: Start
```bash
npm run dev
```
Open the address shown, usually `http://localhost:5173`.

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the app with live reload |
| `npm run build` | Creates the production site in `dist/` |
| `npm run preview` | Serves the production build locally |

After changing `.env`, stop the server (`Ctrl+C`) and run `npm run dev` again.

### Troubleshooting
- **"One quick setup step" screen:** the key is missing. Check the file is named exactly `.env` (not `.env.txt`) and sits next to `package.json`.
- **"API key is invalid or not active yet":** wait for activation, then check the key has no spaces or quotes.
- **"Use my location" says permission denied:** allow location for the site in your browser settings. Geolocation only works on `https://` sites or `localhost`.
- **Windows says "An Application Control policy has blocked this file" (rollup.win32-x64-msvc.node):** Windows Smart App Control blocks very new unsigned files. `package.json` already pins an older rollup (`overrides`) to avoid this. Delete the `node_modules` folder and `package-lock.json`, then run `npm install` again. If it is still blocked, change the override to `"rollup": "npm:@rollup/wasm-node@4.34.9"` (a version without native files), reinstall, and run again.
- **A city is not found:** try the city name only, or add the country, for example `Springfield, US`.
- **"Too many requests":** the free plan has a per-minute limit. Wait a minute.

## Project structure
```
weather-app/
├── index.html
├── package.json
├── vite.config.js
├── .env.example               Template for your API key
└── src/
    ├── main.jsx               Starts React
    ├── App.jsx                Page layout, search, location button, units
    ├── App.css                All styles
    ├── api/
    │   ├── weather.js         The API calls: search, reverse lookup, weather
    │   ├── normalize.js       Turns raw API data into one tidy object
    │   └── demoData.js        Sample data used only by the hosted demo
    ├── hooks/
    │   ├── useWeather.js      Loads weather when the place changes
    │   └── useLocalStorage.js Saves place, units and recent searches
    ├── utils/
    │   ├── units.js           °C/°F, km/h/mph, wind compass, air quality labels
    │   ├── time.js            City-local time formatting
    │   └── icons.js           Weather code to emoji and colour theme
    └── components/
        ├── SearchBar.jsx      Search box with suggestions
        ├── CurrentCard.jsx    Main card: temperature and conditions
        ├── DetailsGrid.jsx    Humidity, wind, pressure and other tiles
        ├── HourlyChart.jsx    24-hour SVG chart
        ├── DailyForecast.jsx  5-day list with range bars
        ├── SunArc.jsx         Sunrise and sunset arc
        └── SetupGuide.jsx     Shown when no API key is set
```

## How it works

### API calls
| Purpose | Endpoint |
|---------|----------|
| Find places by name | `GET /geo/1.0/direct?q=London&limit=5` |
| Name from coordinates | `GET /geo/1.0/reverse?lat=..&lon=..` |
| Current weather | `GET /data/2.5/weather?lat=..&lon=..&units=metric` |
| Forecast (every 3 hours, 5 days) | `GET /data/2.5/forecast?lat=..&lon=..&units=metric` |
| Air quality | `GET /data/2.5/air_pollution?lat=..&lon=..` |

The three weather calls run at the same time with `Promise.all`. Air quality is optional: if it fails, the rest still shows.

### Data flow
1. Choosing a place stores it and triggers `useWeather`, which calls `getWeather(place)`.
2. `normalize.js` converts the raw answers into one object: `current`, `hourly`, `daily`, `aqi`, `tz`.
3. Components only read that object, so they never depend on the API's field names.
4. Metric data is always requested. `units.js` converts for display, so switching °C and °F needs no new request.

### Things worth knowing
- **Daily forecast:** the API returns 3-hour steps, not days. `groupDaily` groups them by the city's local date, takes the lowest low and highest high, the highest rain chance, and the entry closest to 1 PM for the icon.
- **Time zones:** each answer includes the city's offset in seconds. Adding it to the UTC time and reading the UTC fields gives the city's own clock, whatever time zone you are in.
- **Search:** typing waits 350 ms before searching, and answers from older searches are ignored so suggestions never flicker back to old results.
- **Geolocation:** `navigator.geolocation.getCurrentPosition` can fail in three ways (denied, unavailable, timeout), and each has its own message.
- **Charts:** the temperature curve is an SVG path built from the data. Each segment leaves and arrives horizontally, so the curve never overshoots the real values.

## Security note
This is a browser-only app, so the API key is visible to anyone who opens the browser's developer tools. That is acceptable for a free key in a learning project. For a real product, call OpenWeatherMap from your own server (for example a small Express route) so the key stays secret.

## Deploy
- **Netlify or Vercel:** set the environment variable `VITE_OWM_API_KEY` in the site settings, build command `npm run build`, publish directory `dist`.
- **GitHub Pages:** the key is baked in at build time, so run `npm run build` on your computer with your `.env` in place, then publish the contents of `dist/`.
Add your live URL at the top of this file.

## Ideas to extend
- Saved favourite cities with a side-by-side comparison
- Weather map layers, severe weather alerts
- A small Express proxy to hide the API key
- Charts for wind and humidity
- Tests for `normalize.js` and `units.js`

## What I learned
_Add 3 to 4 lines in your own words: how you handled API errors, how time zones and day grouping work, what was hardest about the charts, and what you would improve._
