# Latvia Weather

Hourly weather forecast for locations across Latvia, powered by [LVĢMC](https://videscentrs.lvgmc.lv/) data.

Forecasts and map temperatures use `videscentrs.lvgmc.lv` first. If it is
unavailable, the app falls back to the [LVĢMC city forecast dataset on
data.gov.lv](https://data.gov.lv/dati/eng/dataset/meteorologiskas-prognozes-apdzivotam-vietam-jaunaka-datu-kopa).
That dataset provides about 24 hours of hourly forecasts. It does not publish
hourly rain probability, snow amount, or cloud cover, so those values appear as
unavailable during fallback. Weather warnings come from the
[data.gov.lv warnings dataset](https://data.gov.lv/dati/eng/dataset/hidrometeorologiskie-bridinajumi).

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the forecast.

### Weather assistant

The chat assistant uses Vercel AI Gateway. For local development, either add an
AI Gateway key to `.env.local`:

```bash
AI_GATEWAY_API_KEY=...
```

or refresh Vercel OIDC credentials and run through Vercel:

```bash
vercel env pull
vercel dev
```

OIDC tokens expire after 12 hours, so refresh them if the assistant reports an
expired local `VERCEL_OIDC_TOKEN`.

Assistant usage is rate limited to 10 messages per anonymous user per hour and
30 messages per IP per hour. In production, configure Upstash Redis or Vercel KV
REST variables so limits are shared across serverless instances:

```bash
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
```

The equivalent `KV_REST_API_URL` and `KV_REST_API_TOKEN` names are also
supported. Without Redis/KV, local development falls back to an in-memory limit.

### Weather warning pushes

The apps register at `POST /api/push/register` (`DELETE` to unregister) with a
push token and the places they watch. A Vercel cron (`vercel.json`) calls
`/api/cron/warning-push` every 15 minutes; it checks the LVĢMC warning list
uncached (one small request when nothing changed) and pushes each new warning, or raised level, once to the devices
watching a place inside its area. Devices, places and sent warnings live in the
same Redis. Required variables:

```bash
CRON_SECRET=...        # Vercel sends it as a bearer token to the cron route
APNS_KEY_ID=...        # Key ID of the APNs auth key (.p8)
APNS_TEAM_ID=...       # Apple Developer team ID
APNS_PRIVATE_KEY=...   # contents of the .p8 file (\n escapes are fine)
APNS_BUNDLE_ID=...     # optional, defaults to com.fassko.latviaweather.com
FCM_SERVICE_ACCOUNT=... # JSON key of a service account with the Firebase Cloud
                       # Messaging API Admin role (Firebase project latvia-weather-web)
```

iPhone devices get APNs alerts; Android devices get high-priority FCM data
messages that the app turns into its own warning notification.

### Weather map basemap

The map defaults to **OpenStreetMap France** tiles (classic OSM colors, no API
key, works at high zoom). Dark mode inverts the same light tiles via CSS.

Optional [CARTO Voyager](https://carto.com/basemaps/) when a free basemap key is
set — request one at [carto.com/basemaps/apikey](https://carto.com/basemaps/apikey/)
and add it for Preview + Production on Vercel (and in `.env.local` for local):

```bash
NEXT_PUBLIC_CARTO_API_KEY=your_carto_basemap_key
```

Optional full override of the Leaflet tile template:

```bash
NEXT_PUBLIC_MAP_TILE_URL=https://example/{z}/{x}/{y}.png
NEXT_PUBLIC_MAP_TILE_ATTRIBUTION='&copy; Example'
```

`NEXT_PUBLIC_*` values are embedded in the client bundle at build time, so
redeploy after changing them.

## Deploy

Deployed on [Vercel](https://vercel.com). Production URL: [latvia-weather.com](https://latvia-weather.com/)

## Public HTTP APIs

| Endpoint | Description |
| --- | --- |
| `GET /api/weather` | Hourly forecast for a `punkts` / `location` id |
| `GET /api/locations` | All forecast locations with current conditions |
| `GET /api/map-weather` | All forecast locations for one forecast hour (`offsetHours` 0–72) |
| `GET /api/historical` | Last complete month vs climate normals for a point |
| `GET /api/alarms` | Active LVĢMC weather alarms/warnings |
| `GET /api/road-weather` | Road weather stations and traffic cameras (Latvijas Valsts ceļi) |
| `GET /api/road-weather/image/{station\|camera}-{id}` | Latest photo from one station or camera (JPEG) |

### Snow depth

Snow depth is LVĢMC's `sniegs` value: centimetres of snow lying on the ground, not snowfall.

| Endpoint | Field | Meaning |
| --- | --- | --- |
| `GET /api/weather` | `forecasts[].snowCoverCm` | Snow depth on the ground (cm) for that hour |
| `GET /api/weather` | `forecasts[].snow` | Snowfall during that hour (cm): the rise in snow depth since the previous hour |
| `GET /api/locations` | `[].snowCoverCm` | Snow depth (cm) now at each place |
| `GET /api/map-weather` | `locations[].snowCoverCm` | Snow depth (cm) at each place for that forecast hour |

`snowCoverCm` is `null` when the source has no snow depth. That happens on the data.gov.lv fallback. The value
repeats every hour, so never add it up. To match LVĢMC, show one decimal under 1 cm (`0.4 cm`) and whole
centimetres from 1 cm (`12 cm`). The map's snow layer colour stops are in `src/lib/weather/snow-field.ts`.

### Road weather

`GET /api/road-weather` returns the road weather stations and traffic cameras that Latvijas Valsts ceļi publishes
on the [National Access Point map](https://map.transportdata.gov.lv/). Each station has air, road surface and dew
point temperatures, precipitation, visibility, grip and the time of the reading. Photo URLs are absolute. The
upstream vector tiles carry every photo (about 25 MB in all), so each server instance keeps the last result in
memory for five minutes.

### Weather alarms

`GET /api/alarms` returns currently active hydrometeorological warnings from the
[data.gov.lv LVĢMC open dataset](https://data.gov.lv/dati/dataset/hidrometeorologiskie-bridinajumi)
(the same source the map alarm polygons use). Each alarm includes Latvian and
English text.

| Query | Meaning |
| --- | --- |
| _(none)_ | All active alarms |
| `punkts` / `location` | Only alarms whose polygon covers that forecast point (e.g. `P269`) |
| `lat` + `lon` | Only alarms covering those coordinates |
| `geometry=0` | Omit polygon rings for a lighter payload |

Example: `/api/alarms?punkts=P269&geometry=0`

## MCP

This app exposes a public [Model Context Protocol](https://modelcontextprotocol.io/) server for AI clients.

**Endpoint:** `https://latvia-weather.com/api/mcp`

### Tools

| Tool | Description | Example input |
| --- | --- | --- |
| `list_locations` | All forecast locations with current temperature | _(none)_ |
| `search_location` | Find locations by city or region name | `{ "query": "Rīga" }` |
| `get_forecast` | Hourly forecast for a location (`punkts` ID) | `{ "punkts": "P269" }` |
| `get_historical_climate` | Last complete month vs climate normals | `{ "punkts": "P269" }` |
| `get_weather_alarms` | Active weather alarms (optional punkts filter) | `{ "punkts": "P269" }` |

Forecast responses use ISO 8601 date strings for `fetchedAt` and each hourly `time`.

### Cursor

Add to **Cursor Settings → MCP**:

```json
{
  "mcpServers": {
    "latvia-weather": {
      "url": "https://latvia-weather.com/api/mcp"
    }
  }
}
```

### Other MCP clients

Clients that only support stdio can bridge via [`mcp-remote`](https://www.npmjs.com/package/mcp-remote):

```json
{
  "mcpServers": {
    "latvia-weather": {
      "command": "npx",
      "args": ["mcp-remote", "https://latvia-weather.com/api/mcp"]
    }
  }
}
```

### Local testing

```bash
npm run dev
npx @modelcontextprotocol/inspector http://localhost:3000/api/mcp
```
