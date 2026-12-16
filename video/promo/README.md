# latvia-weather.com promo video

A 27.5s Remotion promo showing the app on desktop and mobile, in two aspect
ratios, two languages and two themes.

Scenes: intro → desktop forecast (scrolling) → live map → mobile → weather
assistant → outro. Every scene uses real screenshots of the production site,
captured in the matching language and theme.

## Compositions

16:9 (1920×1080) — `Promo`, `PromoEn`, `PromoLight`, `PromoEnLight`
9:16 (1080×1920, Instagram reel) — `PromoReel`, `PromoReelEn`, `PromoReelLight`,
`PromoReelEnLight`

Every one takes `lang` (`lv` / `en`) and `variant` (`dark` / `light`) props, so
the four IDs per format are just preset combinations. Individual scenes are
registered under `Scenes` for quick editing.

```console
npm run dev                                    # Remotion Studio
npx remotion render Promo out/promo-lv-dark.mp4
npx remotion render PromoReel out/reel-lv-dark.mp4
```

Rendered files live in `out/`.

## Portfolio images

`Still` (16:9) and `StillReel` (9:16) render any single scene as a PNG. To
export the whole matrix — 6 scenes × 2 languages × 2 themes × 2 formats, 48
images into `out/stills/` — run:

```console
./scripts/stills.sh
```

Device-only mockups (laptop + phone, no copy) at 2400×1600 — 3 pages ×
2 languages × 2 themes, once on a gradient and once on transparency, into
`out/mockups/`:

```console
./scripts/mockups.sh
```

One scene on its own:

```console
npx remotion still Still out/hero.png --frame=120 \
  --props='{"scene":"chat","lang":"en","variant":"light","reel":false}'
```

`--frame=120` is past every entrance animation; earlier frames catch elements
mid-fade.

## Steady text

Text used to shiver in the encoded video. Three things keep it still, all of
them easy to undo by accident:

- `Config.setConcurrency(1)` in `remotion.config.ts` — parallel render tabs snap
  text to different subpixel offsets, so frames alternate between two
  rasterisations. This is the big one.
- Captions are positioned absolutely at **whole-pixel** `left` / `top`, and all
  `lineHeight` values are integer pixels rather than ratios.
- No 1px texture overlay in `Background.tsx`, and `--crf 16`, so the encoder
  doesn't chase noise around glyph edges.

To check after a change: render a PNG sequence and diff neighbouring frames over
a text area — the max luma difference should be ~1, not ~100.

```console
npx remotion render Promo /tmp/seq --sequence --image-format=png --frames=180-186
```

## Copy

All on-screen text is in `src/promo/copy.ts` (`copyLv` / `copyEn`).

## Screenshots

`public/<device>-<page>-<lang>-<theme>.png` are Playwright captures of
https://latvia-weather.com — home (full page, scrolled in the video), the map,
and the weather assistant with a real streamed answer. 24 files: 2 devices ×
3 pages × 2 languages × 2 themes.

Capture settings: desktop `1440×900 @2x`, mobile `393×852 @3x`, timezone
`Europe/Riga`, `colorScheme` matching the theme. Natural sizes are declared once
in `src/promo/theme.ts` (`shotSizes`) and assumed identical across languages and
themes — re-capture at other viewports and those numbers must change.

## Music

`public/music.wav` is generated — no third-party licence involved. Several
neutral styles are available; each uses suspended/quartal voicings (no thirds)
so the track reads as neither upbeat nor melancholy.

| Style     | Character                              |
| --------- | -------------------------------------- |
| `air`     | Sustained pads, no rhythm at all       |
| `pulse`   | Quiet eighth-note pulse with soft bass |
| `piano`   | Sparse felt piano, even and factual    |
| `marimba` | Mallet ostinato over a pad             |
| `glass`   | Bell tones over a low drone, no pulse  |

```console
node scripts/make-music.mjs --all     # audition all styles into out/music/
node scripts/make-music.mjs pulse     # write public/music.wav in that style
```

Set `CURRENT_STYLE` in the script to make a choice permanent, then re-render the
videos. Track length follows `DURATION`; keep it in sync with `PROMO_DURATION`
(825 frames) in `src/promo/Promo.tsx`. To use your own track instead, drop it in
`public/` and point the `<Audio>` tags in `Promo.tsx` and `reel/PromoReel.tsx`
at it.
