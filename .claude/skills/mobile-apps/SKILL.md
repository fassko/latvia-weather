---
name: mobile-apps
description: Where the Latvia Weather iOS and Android app code lives on this Mac, and how to get screenshots and screen recordings out of each app. Use when a task touches the mobile apps, needs app footage or screenshots (feature videos, website mobile-apps section, store assets), or compares web features with the apps.
---

# Latvia Weather mobile apps

The website (this repo) is the API the apps read from. The apps live in their own git repos on this machine:

| App | Path | Stack |
| --- | --- | --- |
| iOS, iPadOS, watchOS, tvOS | `/Users/fassko/Documents/ios/Latvia Weather` | SwiftUI, Xcode project `Latvia Weather.xcodeproj` |
| Android, Wear OS, Android Auto | `/Users/fassko/Documents/android/latvia-weather` | Kotlin + Compose, Gradle (`app/`, `wear/`) |

Read each repo's `README.md` before changing anything there. Both repos are separate from this one: commit there, not here.

## iOS — where things are

- App screens: `Latvia Weather/Views/` — `WeatherHeaderView`, `HourlyForecastListView`, `ForecastChartView`, `DetailedForecastTableView` (10-day), `WeatherMapView` + `WeatherMapLayers` / `WeatherMapRadar` / `WeatherMapRoads` / `WeatherMapTimelineControls`, `WeatherAssistantView`, `PhotoShareComposer` (share with your own photo), `WidgetShowcaseView` / `WidgetGalleryView`.
- Widgets: `Latvia Weather Widget/` (home screen, lock screen, controls, warning Live Activity, Ask AI widget).
- Watch: `Latvia Weather Watch App/`, `Latvia Weather Watch Widgets/`. TV: `Latvia Weather TV/`. Shared code: `Shared/`.
- Recorded data for screenshots/tours: `Latvia Weather/ScreenshotFixtures/` (launch arg `-screenshots YES`).

### iOS footage and screenshots

- `scripts/screenshots.sh` — simulator screenshots per language/device into `build/screenshots/<lang>/<device>/`. Screens are chosen with `-screenshotTab <n>` plus extra launch args (see `IOS_SCREENS` in the script).
- `scripts/preview_video.sh` — records the scripted app tour (`-previewTour YES`) with `xcrun simctl io recordVideo` into `build/previews/<lang>/iPhone.mp4`. The tour itself is `Latvia Weather/Utilities/PreviewTour.swift` (timed steps: forecast scroll → map → roads layer + camera sheet → notifications → widgets → assistant). To film a single feature, add a tour variant there rather than recording by hand. Record on an idle Mac (20 s launch limit).
- `scripts/feature_video.sh <episode>` — records one feature tour (`-featureTour <episode>`, defined in `Latvia Weather/Utilities/FeatureTour.swift`) into `build/features/<episode>/<lang>.mp4` at native 1320×2868, starting when the forecast shows. Used for the feature video series in this repo's `videos/feature-series/`. A new episode = a new `FeatureTourEpisode` case with its timed steps and duration.
- `video/` — Remotion project for App Store previews, reels and wide cuts built from that footage (`public/footage/<lang>.mp4`, gitignored). See `video/README.md`.

## Android — where things are

- Package `com.fassko.latviaweather` (application id `com.fassko.latviaweather.lv`, activity `com.fassko.latviaweather.MainActivity`).
- Screens: `app/src/main/java/com/fassko/latviaweather/ui/` — `forecast/`, `map/`, `assistant/`, `settings/`, `components/`.
- Widgets: `app/src/main/java/com/fassko/latviaweather/widget/` (`WeatherWidgets.kt`, `WidgetShowcase.kt` draws them in-app for capture).
- Wear OS: `wear/`. Android Auto: `app/.../car/`.
- Screenshot mode (recorded data, frozen clock): `app/src/debug/` + `system/ScreenshotMode.kt`; needs the debug build.

### Android footage and screenshots

- `scripts/screenshots.sh` — emulator screenshots (AVDs `Screenshots_Phone`, `Screenshots_Tablet7`, `Screenshots_Tablet10`, `Screenshots_Wear`) for `SCREENS="forecast chart daily map widgets assistant settings"` into `build/screenshots/<lang>/<device>/`. Launches with `am start ... --ez screenshots true --es screen <name> --es language <lang>`.
- Screen recording: no script yet. Use `adb -s <serial> shell screenrecord /sdcard/x.mp4` (max 180 s) on a screenshot-mode launch, then `adb pull`.
- Store listing and assets: `fastlane/metadata/android/`, `scripts/play_assets.sh`, `PLAY_STORE.md`.

## Store links

- App Store: https://apps.apple.com/lv/app/latvia-weather/id6820900202
- Google Play: https://play.google.com/store/apps/details?id=com.fassko.latviaweather.lv (also `PLAY_STORE_URL` in `src/lib/mobile-app.ts`)

## Marketing videos in this repo

- `videos/` (HyperFrames) — app feature and launch videos built from app footage. Use this for new mobile app videos.
- `video/` (Remotion) — the website promo (`video/promo`) and the daily forecast reels (`video/social-unlock`).
