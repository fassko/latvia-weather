# Feature series — mobile apps

Short videos that each explain one feature of the Latvia Weather app. They go out one at a time on social, then all of them go on the website's mobile apps section.

## Format (shared by every episode)

- HyperFrames, same look as `videos/app-launch`: dark ground `#050b18`, Inter, the real app icon, the same music bed.
- 1080×1920 for Reels, TikTok and Shorts. A 1920×1080 cut of each for the website (like `videos/app-launch-wide`).
- 15–25 s. No voiceover. Burned-in captions carry the explanation, so each video works with the sound off.
- English and Latvian. Copy for each episode goes in a `copy` block in its folder.
- Shape: a hook line (0–2 s), the feature in real app footage with 2–4 short captions, then an end card with the App Store / Google Play badges and latvia-weather.com.
- Footage: the iPhone app first, recorded from scripted tours on recorded data (`PreviewTour.swift`). Each episode gets its own tour variant, so re-recording is one command. Android footage goes in where the feature looks different, like widgets.

## Episodes

| # | Folder | Feature | What it shows |
| --- | --- | --- | --- |
| 1 | `01-header` | Weather header | Location, current temperature, feels like, conditions icon, high/low, warnings badge, switching location |
| 2 | `02-hourly` | Hourly forecast | Scrolling the hour cards: temperature, rain chance and amount, wind, sunrise/sunset, opening one hour's detail |
| 3 | `03-graph` | Graph | Temperature line + rain bars, scrubbing across hours |
| 4 | `04-ten-day` | 10-day forecast | Daily rows, highs/lows, expanding a day |
| 5 | `05-map-temperature` | Map: temperatures | Station temperatures across Latvia, colour scale, tapping a station |
| 6 | `06-map-wind` | Map: wind | Wind layer, direction and speed |
| 7 | `07-map-precipitation` | Map: precipitation | Forecast precipitation on the timeline |
| 8 | `08-map-radar` | Map: radar | Live radar loop, playing the timeline |
| 9 | `09-map-roads` | Map: roads | Road weather stations, road temperature, traffic camera photo |
| 10 | `10-assistant` | AI assistant | Asking “Will it rain in Rīga tomorrow?” and getting an answer from the forecast |
| 11 | `11-share-photo` | Share with your photo | Picking your own photo, the forecast drawn over it, sharing |
| 12 | `12-widgets` | Widgets | Home and lock screen widgets, Ask AI widget, on iPhone and Android |

Release order and post copy: [SOCIAL.md](SOCIAL.md). How episodes are built: [README.md](README.md).
