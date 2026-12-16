# Social unlock

Vertical reels for Instagram and TikTok. Same dark gradient, Inter type and
blue/gold light as `video/promo`.

Posted every evening for the next day, and on Friday for the weekend. Each cut
exists for Rīga and for Latvia (six cities), in English and Latvian.

The forecast numbers are the LVĢMC totals shown on
[latvia-weather.com](https://latvia-weather.com/en).

## Compositions

All of them are 1080×1920, 30 fps, 390 frames (13s). The forecast scene is the
site's Temperature & precipitation chart: the temperature line draws on, then
the rain bars.

| Composition | Post |
| --- | --- |
| `TomorrowRiga` / `TomorrowRigaLv` | Evening, Rīga |
| `TomorrowLatvia` / `TomorrowLatviaLv` | Evening, Latvia |
| `WeekendRiga` / `WeekendRigaLv` | Friday, Rīga |
| `WeekendLatvia` / `WeekendLatviaLv` | Friday, Latvia |

`variant` is `dark` by default. Pass `"light"` to match the promo's light theme.

## Feed the numbers

Each composition is a template. The props are the forecast: place, date, the
opening temperature and rain, and the chart samples in `hours`.

Edit a file in `data/` and pass it when you render. `lang` switches the reel
to English or Latvian. In the studio, the same fields are in the props sidebar.

Tomorrow uses one sample per hour. A weekend uses a sample every 3 hours, and
the first hour of Saturday and Sunday sets `dayEn` / `dayLv` (`Sat`/`Se`,
`Sun`/`Sv`). `rainMm` is the daily total on the opening card. For a Latvia cut
that is the highest total among the cities.

```console
npm install
npm run dev
npx remotion render TomorrowRiga out/tomorrow-riga.mp4 --props=data/tomorrow-riga.json
npx remotion render WeekendLatvia out/weekend-latvia.mp4 --props=data/weekend-latvia.json
```

The current snapshot is 30 September 2026, 17:17, covering Thursday 1 October
and the weekend of 2–4 October.
