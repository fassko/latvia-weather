# Feature series

Short videos that each explain one feature of the Latvia Weather app, for social and for the website's mobile apps
section. Every episode comes in four cuts: vertical (1080×1920, Reels / TikTok / Shorts) and wide (1920×1080, website)
in English and Latvian. Renders land in `renders/<episode>-<lang>-<format>.mp4`.

Each episode also has a **~13-second promo teaser** (`promo.mjs`): the hook on screen from frame 0 (2.2 s), three
2.6 s cuts that push into the feature with a short yellow label each, then the store end card (3.2 s). The first
version used 1.4 s cuts, which was too fast to follow. `"shotLength"` in the promo block changes the cut length for one
episode (favourites uses 2.2 s so each cut lands between swipes). A shot can show a held frame with `"still": <s>`
instead of `"from"`, and `"socials": true` adds the share card (below). It comes in 9:16
(`<id>-<lang>-promo-vertical.mp4`: Stories, Reels, TikTok) and 4:5 (`<id>-<lang>-promo-feed.mp4`: the Instagram and
Facebook feed, X), English and Latvian. Its shots live in the episode config under `"promo"`:

```jsonc
"promo": {
  "hook": { "en": "Hour by hour.", "lv": "Stundu pa stundai." },
  "openFrom": 3,                                   // footage second shown under the hook
  "shots": [                                       // 1.4 s each
    { "from": 3.2, "ring": [40, 470, 1240, 495], "label": { "en": "Every hour", "lv": "Katra stunda" } }
  ]
}
```

The camera centres on each shot's ring and zooms it to fit. `node promo.mjs <id> --render` or `--all --render`.

The posting plan and calendar is in [SOCIAL.md](SOCIAL.md).

## How an episode is made

1. **Footage.** The iOS app plays a scripted tour of the feature on recorded data
   (`Latvia Weather/Utilities/FeatureTour.swift` in the iOS repo). Record it in both languages:

   ```sh
   cd "/Users/fassko/Documents/ios/Latvia Weather"
   scripts/feature_video.sh hourly graph          # one or more tours; add --skip-build after the first run
   ```

   Clips go to `build/features/<tour>/<lang>.mp4` and start on the tour's own clock: footage time = tour time. The
   first ~1 s can still show "Loading weather data", so episodes start their footage at 1 s or later, and map episodes
   open on a still of the loaded map.

2. **Config.** `episodes/<id>.json` holds everything that differs between episodes (format below).

3. **Build and render.**

   ```sh
   node build.mjs 02-hourly            # writes 02-hourly/vertical and 02-hourly/wide (HyperFrames projects)
   node build.mjs 02-hourly --render   # and renders en + lv of both into renders/
   node build.mjs --all --render
   ```

   Each generated project is an ordinary HyperFrames project: `npm run dev` there opens the preview. Edit the config,
   not the generated `index.html`, or the next build overwrites the change.

## Look

The whole app screen in a titanium phone frame over a blurred, dimmed copy of the same footage. While a part is called
out, a yellow ring marks it and a blurred copy of the screen covers everything else. Captions at the top (vertical,
inside the band TikTok, Reels and Shorts leave clear) or on the left (wide). The end card is the one from the daily
forecast reels — app icon, "Download the app." / "Lejupielādē lietotni.", the search line, „Latvia Weather" — plus the
App Store and Google Play badges in the video's language. Music: `shared/music.wav`, trimmed and faded per episode
(27.5 s at most, so an episode's `duration` stays at or under 24 s).

## Config format

```jsonc
{
  "tour": "hourly",                 // FeatureTourEpisode case = folder in build/features
  "duration": 15,                   // seconds before the 3.5 s end card
  "kicker": { "en": "Hourly forecast", "lv": "Stundu prognoze" },   // after "Latvia Weather · "
  "hook":   { "en": "What will the weather be at 3 pm?", "lv": "…" }, // on screen from frame 0
  "footage": [                      // video-time segments
    { "start": 0, "dur": 1.6, "still": 3.2 },   // a frame of the footage, held
    { "start": 1.5, "dur": 13.5, "from": 2.6 }  // the footage from that second on
  ],
  "cams": [                         // push-ins; z 1 with no fy = whole screen
    { "t": 1.6, "z": 1.35, "fy": 715 }          // fy/fx: the footage point to centre (footage px, 1320×2868)
  ],
  "beats": [                        // captions, each optionally with a ring + blur spotlight
    { "t": 1.8, "d": 2.4, "cap": { "en": "…", "lv": "…" }, "ring": [40, 470, 1240, 495], "ringLv": [/* optional */] }
  ]
}
```

Optional: `"android": { "start": 14.5, "image": "05-widgets.png" }` ends the episode on an Android Play Store screenshot
in an Android frame; `"socials": { "t": 8.3 }` slides a card with Facebook, Instagram, X and WhatsApp over the bottom
of the screen from that second to the end (used instead of filming the system share sheet; icons in `shared/social-*.svg`
from Simple Icons); `"gestures": [{ "t": 3.5, "d": 0.45, "from": [1050, 700], "to": [300, 700] }]` draws a fingertip
that swipes (or taps, without `to`). A promo shot with `"android": true` shows the same screenshot.

Rings are `[x, y, w, h]` in footage pixels (the native 1320×2868 recording), so they hold for both formats. To place
one, pull a frame (`ffmpeg -ss <t> -i build/features/<tour>/en.mp4 -frames:v 1 f.png`) and read the coordinates.

## Episodes

| # | Config | Status |
| --- | --- | --- |
| 01 | `01-header` | rendered |
| 02 | `02-hourly` | rendered |
| 03 | `03-graph` | rendered |
| 04 | `04-ten-day` | rendered |
| 05 | `05-map-temperature` | rendered (stops before the +24 h jump: the recorded +24 h data piles labels on top of each other) |
| 06 | `06-map-wind` | rendered |
| 07 | `07-map-precipitation` | rendered |
| 08 | `08-map-radar` | **waiting for rain**: radar is live, and on recording day (29 Nov 2026) Latvia was dry. Record `mapRadar` on a day with precipitation, then write the config |
| 09 | `09-map-roads` | rendered |
| 10 | `10-assistant` | rendered — the English answer calls 30 Nov "Sunday" (it was a Monday). Fixed in the chat API (`timing.days`); re-record `assistant` after it's deployed |
| 11 | `11-share-photo` | rendered — photo: `photos/riga-christmas.jpg` (Unsplash, credits in `photos/CREDITS.md`), passed with `FEATURE_PHOTO=… scripts/feature_video.sh sharePhoto` |
| 12 | `12-widgets` | rendered — iPhone, then Android (the Play Store widget screenshot, in an Android frame) |
| 13 | `13-morning-notification` | rendered |
| 14 | `14-favourites` | rendered — live data: the tour reinstalls the app and runs on today's real forecast, so re-recording changes the numbers |
