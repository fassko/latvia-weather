# Data series — a year of weather facts from data.gov.lv

One short video each **Thursday at 12:00** from 10 Dec 2026 to 30 Dec 2027, plus extra posts in Jāņi week. Each one answers a question people search for or argue about. It ends on the matching app feature and the get-app link. About 60 videos in all.

The feature series (Tue/Sat until 16 Jan) shows what the app does. This series gives people a reason to watch, share and comment. Almost everything here can be reposted next year after a data refresh.

## Data on data.gov.lv (checked 2 Dec 2026)

| Dataset (resource id) | Covers | Used for |
| --- | --- | --- |
| Monthly statistics `fa97540f` | 2002–2026, 25 stations; avg/min/max temperature, precipitation, snow depth (from 2012), sunshine (14 stations), gusts. **Lags 1–2 months and has gaps** (November 2026 isn't in yet, and July 2026 temperatures are missing) | Records, "every June since 2006" charts |
| Climate normals `37abd3df` | 1991–2020 per station, per month and per 10-day period (`DECADE` 1–3); month 13 = year | "A typical June", city vs city |
| Hourly archive `ecc62e27` | Rolling last 12 months only | "Last Jāņu night hour by hour", monthly recaps (the averages are worked out from the hourly rows) |
| Climate scenarios `9b4d1fa7` | Per municipality, 30-year windows to 2100, SSP1-2.6 / 2-4.5 / 3-7.0. Annual rows start on 1 Jan; the other rows are seasons. `Rīgas pilsēta` and `Rīgas reģions` are separate rows | "Your town in 2080" |
| Forecast `4b8172da` / `4e9b37dc` | Next days (what the app already uses) | The live Jāņi forecast |

**Rules for what goes on screen**
- Records are from 2002 on. On screen, say **"kopš 2002. gada"**, never "visu laiku". The one exception is 37.8 °C in Ventspils, which is also the official national record.
- A ranking counts only station-years with all 12 months.
- Rīga is station `RIGASLU`. `RIAI99PA` is Ainaži.
- Every video shows the source line "Dati: LVĢMC, data.gov.lv".
- **Start archiving now:** run a daily n8n job on the Pi that saves yesterday's hourly rows. Without it, each holiday video can only look back one year.

Numbers marked ✓ were queried from the API on 2 Dec 2026. Numbers marked ⚠ have to be checked before they go on screen.

## Five templates cover the whole year

Each one is built once as a HyperFrames composition and filled from `facts.json`. They use the same look as the feature series.

| | Template | Used for |
| --- | --- | --- |
| **T1** | Big number: count-up, place and date on a Latvia map, one line of context | Records |
| **T2** | Bars by year, with this year highlighted | "Every June since 2006" |
| **T3** | Latvia map with values at the stations | City comparisons, "Jāņu nakts across Latvia" |
| **T4** | Month dashboard: 4 cities, temperature and precipitation vs normal, plus the month's extreme | Monthly recap "Mēnesis skaitļos" |
| **T5** | Then vs future: 1991–2020 → 2050 → 2080 | Scenarios |

Every video: hook at 0–2 s, the data at 2–12 s, then 3–4 s of the matching app feature and the end card. Latvian 9:16 for Instagram, Facebook, TikTok and X. English 16:9 for LinkedIn and YouTube. Link: `latvia-weather.com/get-app`.

## Jāņi (23–24 Jun 2027, Wed–Thu)

Jāņi is the biggest weather question of the year, so it gets its own block of 7 posts. The forecast post is the strongest download moment of the year: people check the weather for Līgo night, and the app is the answer.

| Date | # | Title (LV) | Data | Template / app |
| --- | --- | --- | --- | --- |
| Thu 10 Jun | J1 | **Vai Jāņos līs?** | Rīga normal for 21–30 June: 24 mm of rain in 10 days and about 87 hours of sun, roughly 8.7 h a day ✓. June rain in Rīga varies a lot: 17.5 mm (2023) to 109.5 mm (2020) ✓ | T2 → radar |
| Sat 12 Jun | J2 | **Jūniji kļūst siltāki** | Rīga June average 2006–2015: 16.5 °C; 2016–2025: 18.2 °C ✓. Warmest Junes: 2021 at 20.5 °C, 2019 at 20.2 °C ✓. June also ranges from frost to heat: −2.4 °C in Stende (2023) to 33.2 °C in Mērsrags (2026) ✓ | T2 → 10-day forecast |
| Thu 17 Jun | J3 | **Pērnā Jāņu nakts stundu pa stundai** | Rīga, 23–24 Jun 2026: not one drop of rain all night. 18.1 °C at 18:00, low of 14.4 °C at 03:00, 16.9 °C at 07:00 ✓. Across Latvia those two days ran from 8.5 to 22.7 °C ✓. The most rain fell in Dagda, 3.6 mm ✓; Rīga, Liepāja and Daugavpils stayed dry ✓ | T3 → hourly |
| Mon 21 Jun | J4 | **Īsākā nakts** (solstice) | Sunrise and sunset in Rīga, Liepāja and Daugavpils, taken from the app ⚠; how many hours of daylight | App footage → hourly (sunrise/sunset) |
| Tue 22 Jun | J5 | **Līgo nakts prognoze** | Live forecast for 23 Jun evening and night (rain, temperature, wind) in the big cities. Record and post the same morning; a Story follows on 23 Jun at 9:00 | App footage (hourly + map) |
| Thu 24 Jun | J6 | **Jāņi 2080. gadā** | Rīga (SSP2-4.5): tropical nights go from 1 a year to 8 a year by 2071–2100; summer days from 25 to 53 ✓ | T5 → header |
| Thu 1 Jul | J7 | **Kā gāja Jāņos?** | The 2027 night vs the 2026 night from the hourly archive. This gives next year's Jāņi videos two years to compare | T3 → June recap |

## The calendar

"Recap" means the monthly "Mēnesis skaitļos" video (T4): last month vs normal in Rīga, Liepāja, Daugavpils and Zosēni, plus the extreme of the month. It goes out on the first Thursday of each month.

### December 2026 — winter and holidays
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 10 Dec | Visvairāk sniega | **62 cm in Dagda, Feb 2026** ✓ | T1 |
| 17 Dec | Baltie Ziemassvētki — mīts? | Rīga in December: −0.3 °C average and only **24 hours of sun in the whole month** ✓. Last Christmas Eve: 0.0 °C and no snow ✓ | T2 |
| **Mon 21 Dec** (extra) | Garākā nakts | Winter solstice: sunrise and sunset in Rīga, Liepāja and Daugavpils, from the app ⚠. About 17 hours of darkness against about 6 at Jāņi, with a split screen next to J4 "Īsākā nakts". "No rīta dienas kļūs garākas." | App footage → hourly (sunrise/sunset) |
| 24 Dec | Decembri Rīgā 2006–2025 | Every December on one chart: coldest and warmest ⚠ | T2 |
| 31 Dec | Jaungada nakts | Last year's midnight in Rīga: **−7.5 °C, 7 cm of snow** ✓ | T3 |

### January 2027
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 7 Jan | 2026. gads skaitļos | Year in review: hottest, coldest, wettest and snowiest of 2026 ⚠ | T4 |
| 14 Jan | Aukstākais kopš 2002 | **−33.5 °C, Daugavpils, Jan 2010** ✓ | T1 |
| 21 Jan | Rīga vs Liepāja vs Daugavpils vs Zosēni | January average: Liepāja −0.9 °C, Rīga −2.1 °C, Daugavpils −4.1 °C, Zosēni −4.5 °C ✓ | T3 |
| 28 Jan | +11.6 °C janvārī | January record warmth: Skrīveri, 2004 ✓ | T1 |

### February
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 4 Feb | January recap | | T4 |
| 11 Feb | Februāris: no −33 līdz +14 | −33.0 °C in Madona (2012) and +14.3 °C in Kolka (2021) ✓ | T1 |
| 18 Feb | Kur Latvijā ir visvairāk sniega? | Snow depth by station ⚠ | T3 |
| 25 Feb | Sala dienas: tagad un 2080 | Rīga: **111 → 72 frost days a year** (SSP2-4.5) ✓ | T5 |

### March — spring and Easter (28 Mar)
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 4 Mar | February recap | | T4 |
| 11 Mar | Saule atgriežas | Sunshine in Rīga: February 64 h → March 141 h → April 204 h ✓ | T2 |
| 18 Mar | Vai Lieldienās būs sniegs? | **59 cm of snow in Priekuļi, March 2023** ✓; March ranges from −27.8 °C to +22.8 °C ✓ | T1 |
| 25 Mar | Lieldienas pērn | Easter Sunday 2026 at noon in Rīga: 11.5 °C ✓; clocks go forward on 28 Mar | T3 |

### April
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 1 Apr | March recap | Joke opener for 1 April: "+28 °C aprīlī — nav joks" | T4 |
| 8 Apr | Aprīlis: no −14 līdz +28 | −14.4 °C in Zosēni (2013), +28.4 °C in Skrīveri (2025) ✓ | T1 |
| 15 Apr | Lietainākais aprīlis | 142.9 mm in Daugavpils, 2024 ✓ | T1 |
| 22 Apr | Zemes diena: Rīga 2080 | Summer days 25 → 53 a year ✓ | T5 |
| 29 Apr | Salnas maijā | May frost: −6.8 °C in Zosēni, 2023 ✓. "Stādīt pirms 15. maija?" | T1 |

### May
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 6 May | April recap | | T4 |
| 13 May | Saulainākais mēnesis | May (287 h) almost matches July (291 h) in Rīga ✓; Dobele record ⚠ | T2 |
| 20 May | Maijs: karstums un lietus | 31.7 °C in Ventspils (2014) and 194.3 mm in Madona (2025) ✓ | T1 |
| 27 May | Kad sākas pludmales laiks? | How many Mays since 2002 reached 25 °C ⚠ | T2 |

### June — Jāņi
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 3 Jun | May recap | | T4 |
| 10–24 Jun | **J1–J6** (see the Jāņi section) | | |

### July
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 1 Jul | **J7** Kā gāja Jāņos? + June recap | | T3/T4 |
| 8 Jul | Karstākais jūlijs | Rīga July 2010: 23.2 °C **average** ✓; 35.3 °C in Skrīveri (2006) ✓ | T1 |
| 15 Jul | Tropiskās naktis | Rīga: 1 → 8 a year by 2071–2100 ✓ | T5 |
| 22 Jul | Jūlijs — lietainākais mēnesis | Rīga normal 79.5 mm, the wettest month ✓; record 222.3 mm in Ventspils, July 2026 ✓ | T2 |
| 29 Jul | Salna jūlijā? | Coldest July night: 1.8 °C in Zosēni, 2009 ✓ | T1 |

### August
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 5 Aug | July recap | | T4 |
| 12 Aug | Karstākā diena Latvijā | **37.8 °C, Ventspils, August 2014** ✓ (national record) | T1 |
| 19 Aug | Slapjākais mēnesis | **250.7 mm in Skulte, August 2016** ✓ | T1 |
| 26 Aug | Vasara 2027 vs normāli | June to August compared with the normals | T4 |

### September
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 2 Sep | August recap + 1 September | | T4 |
| 9 Sep | Atvasara | 30.1 °C in Daugavpils, September 2008 ✓ | T1 |
| 16 Sep | Salna septembrī | −3.2 °C in Madona, 2019 ✓. For mushroom pickers and gardeners | T1 |
| 23 Sep | Ekvinokcija: tumšais pusgads | Sunshine in Rīga: September 167 h → October 96 h → November 36 h → December 24 h ✓ | T2 |
| 30 Sep | Vētru sezona | Strongest gust: **33.5 m/s (120 km/h), Ventspils** ✓ | T1 |

### October
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 7 Oct | September recap | | T4 |
| 14 Oct | Lietainākais oktobris | 211.3 mm in Rucava, 2017 ✓ | T1 |
| 21 Oct | Pirmā salna — laiks riepām | October low: −13.6 °C in Zosēni, 2003 ✓ | T1 |
| 28 Oct | +22 °C oktobrī | 22.1 °C in Liepāja, 2020 ✓; clocks go back on 31 Oct | T1 |

### November
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 4 Nov | October recap | | T4 |
| 11 Nov | Mārtiņi un Lāčplēša diena | November: −19.1 °C in Zosēni (2010) to +15.4 °C in Mērsrags (2025) ✓ | T1 |
| 18 Nov | Latvija 18. novembrī | Normals on a map of Latvia; last year at noon in Rīga: 4.0 °C ✓ | T3 |
| 25 Nov | Tumšākais laiks | 36 hours of sun in November and 24 in December, against 291 in July ✓ | T2 |

### December 2027
| Date | Title (LV) | Hook | T |
| --- | --- | --- | --- |
| 2 Dec | November recap | | T4 |
| 9 Dec | Decembris: no −27 līdz +12 | −27.1 °C in Zosēni (2021), +12.2 °C in Kolka (2006) ✓ | T1 |
| 16 Dec | Baltie Ziemassvētki — 2027 |
| **Wed 22 Dec** (extra) | Garākā nakts | Refresh of the 2026 video (the solstice falls on 22 Dec in 2027) | App footage | The 2026 video refreshed, with two years of archive data | T2 |
| 23 Dec | Ziemassvētku vakars pērn | 24 Dec 2026 from the hourly archive | T3 |
| 30 Dec | Jaungada nakts | Refresh | T3 |

## Pipeline

1. **`facts.mjs <episode>`** runs the episode's SQL against CKAN and saves `facts.json` (values, query, fetch date). Recaps calculate from the hourly archive, because the monthly table is late.
2. **`build.mjs`** picks the template (T1–T5), fills it, and renders the LV 9:16 and EN 16:9 cuts.
3. **`posts.json` and the n8n feature-series workflow** with `series: "data"`. Posts go out on Thursdays at 12:00, plus the Jāņi extras. Same Zernio accounts, same caption rules (Instagram without `https://`, LinkedIn link in the first comment, YouTube in English).
4. **Batches by quarter:** build Dec–Mar now, Apr–Jun in February, Jul–Sep in May, Oct–Dec in August. Recaps and the live Jāņi forecast are made in the week they post.
5. **Archive job:** a daily n8n job on the Pi appends yesterday's hourly rows to a file. Set it up together with the first batch.

## Before building

- Confirm the ⚠ numbers (Dobele sunshine, the December and snow rankings, the beach-season count).
- Sunrise and sunset for J4 "Īsākā nakts" and "Garākā nakts" come from the app, not data.gov.lv. Record both in the same layout so they can be shown side by side.
- Build T1 and T2 first, with "Visvairāk sniega" (10 Dec) and "Baltie Ziemassvētki" (17 Dec).
