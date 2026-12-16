# Feature series — social plan and calendar

Twelve short app videos, one feature each, posted over six weeks to teach followers what the app can do. Afterwards
the wide cuts go on the website's mobile apps section.

## Where and how

| Platform | Cut | Notes |
| --- | --- | --- |
| Instagram (Reels) | `renders/<id>-lv-vertical.mp4` | Cover: frame 0 (the hook line is on it). Also share to Stories. |
| TikTok | `renders/<id>-lv-vertical.mp4` | Use the caption's first line as the on-platform title. |
| Facebook (Reels) | `renders/<id>-lv-vertical.mp4` | Same copy as Instagram. |
| Instagram / Facebook Stories | `renders/<id>-lv-promo-vertical.mp4` | Same day as the episode, link sticker to the app. |
| X, paid boosts | `renders/<id>-lv-promo-feed.mp4` | 4:5 teaser instead of the full explainer. |
| Website, mobile apps section | `renders/<id>-<lang>-wide.mp4` | English on `/en`, Latvian on `/lv`. |

- **Promo teasers (~13 s):** every episode also has a teaser.
  - Post the 9:16 teaser to Instagram and Facebook **Stories** on the same day as the episode, with a link sticker to
    the App Store, and again two days later as a reminder.
  - Use the 4:5 teaser as the **feed post on X** (it plays better than 9:16 in the timeline) and for any paid boost.
  - Between series, the teasers are the pool for quick reposts on a quiet day.
- **Language:** Latvian on every platform, like the daily forecast reels. The English cuts are for the website and for
  any English-language channel later.
- **Time:** Tuesdays and Saturdays at **12:00 Rīga time**. The daily forecast reels go out Mon–Thu at 18:30 and on
  Friday evenings, so the two series never land in the same hour.
- **Posting:** automatic, through Zernio. In Latvian: the explainer as a Reel on Facebook and TikTok, stills of the vertical explainer as an Instagram post (1080×1350) and a Facebook feed post (1440×1800), the teaser on X and in Instagram and Facebook Stories; LinkedIn in English (stills of the English explainer, link in the first comment) and YouTube in English (the 16:9 explainer). Stills are frames at the hook and each caption, or the times in an episode's "stills". The n8n workflow
  **"Latvia Weather feature series"** on raspberry.local (separate from the daily reels workflow) runs every day at
  12:00 Rīga time and reads `posts.json`. On an episode's date it posts the Latvian explainer as a Reel (Instagram, also
  in the feed, Facebook, TikTok), the 4:5 teaser to X and the 9:16 teaser to Instagram and Facebook Stories. Two days
  later it posts the teaser to Stories again. Store links go under every caption. Zernio can't add a link sticker, so
  add one by hand if you want it on the Story.
  - `posts.json` is generated from this file. After changing the calendar or copy, or re-rendering a video, run
    `node schedule.mjs --deploy`, which regenerates it and copies it with the Latvian cuts, covers and
    `n8n/feature-series-publish.js` to the Pi (`~/n8n/tmp/feature-series/`).
  - Each posted step is logged in `~/n8n/tmp/feature-series/feature-series-published.json`, so running the workflow
    again only retries what failed. To pause the series, deactivate the workflow in n8n.
  - Radar (post 11) has no date and isn't posted automatically.
  - The Zernio key is in the n8n container's environment and in the macOS Keychain
    (`security find-generic-password -s zernio-api-key -w`); nothing in this repo holds it.
- **Captions link to the apps page** https://latvia-weather.com/get-app, which leads to both stores (all posts, LinkedIn too). The workflow
  swaps each post's store line below for it (written out without `https://` on Instagram, where links don't work).
- **Store links**, for reference: App Store https://apps.apple.com/lv/app/latvia-weather/id6820900202 · Google Play
  https://play.google.com/store/apps/details?id=com.fassko.latviaweather.lv · website https://latvia-weather.com
- **Every post** ends by naming the app so people can search for it: „Latvia Weather" App Store un Google Play.

## Calendar

| # | Date (12:00) | Episode | Why then |
| --- | --- | --- | --- |
| 1 | Tue 1 Dec 2026 | 01 Header — what's at the top | The basics first |
| 2 | Sat 5 Dec | 05 Map: temperature | The most visual feature, weekend scrolling |
| 3 | Tue 8 Dec | 02 Hourly forecast | |
| 4 | Sat 12 Dec | 09 Map: roads | Icy roads season, weekend drives |
| 5 | Tue 15 Dec | 10 AI assistant | |
| 6 | Sat 19 Dec | 03 Forecast chart | Christmas travel planning |
| 7 | Tue 22 Dec | 12 Widgets | Before Christmas: new phones get set up |
| — | Sat 26 Dec | *no post* | Christmas |
| 8 | Tue 29 Dec | 11 Share with your photo | Holiday photos; the demo photo is Rīga's Christmas market |
| 9 | Sat 2 Jan 2027 | 04 10-day forecast | Planning the new year's first week |
| 10 | Tue 5 Jan | 06 Map: wind | |
| 11 | Sat 9 Jan | 08 Map: radar | **Needs footage** recorded on a day with rain or snow; move this to the first wet day after the recording |
| 12 | Tue 12 Jan | 07 Map: precipitation | Pairs with the radar post |
| 13 | Sat 16 Jan | 14 Favourite places | Weekend trips: home, the summer house, the slopes |
| 14 | Tue 19 Jan | 13 Morning forecast notification | Back-to-routine mornings |

If an episode isn't ready on its date, swap in the next ready one and keep the slot.

## Copy

Latvian is what gets posted. English is there for the website and an English channel.

### 1 · 01 Header — Tue 1 Dec

**LV (IG / FB / TikTok)**
Kas redzams prognozes augšā? 🌤️
Temperatūra un laiks tagad, sajūtu temperatūra, dienas augstākā un zemākā, vējš, saullēkts un saulriets, un kad gaidāms lietus — viss vienā skatienā. Pieskaries, lai redzētu visus rādījumus, vai meklē starp 600+ vietām Latvijā.
Lejupielādē „Latvia Weather" App Store vai Google Play.
#laikapstākļi #laikaprognoze #Latvija #Rīga #LatviaWeather

**LV (X)**
Viss svarīgākais par laiku tagad — vienā skatienā 🌤️ Temperatūra, vējš, saullēkts, lietus un 600+ vietas. „Latvia Weather" App Store un Google Play.

**EN**
What's at the top of the forecast? 🌤️ Temperature and sky right now, feels like, today's high and low, wind, sunrise and sunset, and when rain is due — all at a glance. Tap for every reading, or search 600+ places in Latvia. Get "Latvia Weather" on the App Store or Google Play.

### 2 · 05 Map: temperature — Sat 5 Dec

**LV**
Cik silts ir visā Latvijā? 🗺️
Laikapstākļu kartē redzi temperatūru katrā Latvijas nostūrī. Pieskaries vietai — vējš, brāzmas un nokrišņi. Krāsas uzreiz parāda, kur siltāks un kur aukstāks.
„Latvia Weather" — App Store un Google Play.
#laikapstākļi #Latvija #laikaprognoze #karte #LatviaWeather

**LV (X)**
Temperatūra visā Latvijā vienā kartē 🗺️ Pieskaries vietai, lai redzētu vēju un brāzmas. „Latvia Weather" App Store un Google Play.

**EN**
How warm is it across Latvia? 🗺️ The weather map shows the temperature in every corner of the country. Tap a place for wind and gusts; colours show warm and cold at a glance.

### 3 · 02 Hourly forecast — Tue 8 Dec

**LV**
Kāds laiks būs pulksten 15? ⏱️
Stundu prognozē katrai stundai: temperatūra, laiks, lietus varbūtība, milimetri un vējš. Pavelc uz nakti un rītdienu — saullēkts un saulriets ir turpat laika joslā.
„Latvia Weather" — App Store un Google Play.
#laikaprognoze #laikapstākļi #Latvija #Rīga #LatviaWeather

**LV (X)**
Stunda pa stundai: temperatūra, lietus un vējš, ar saullēktu un saulrietu laika joslā ⏱️ „Latvia Weather" App Store un Google Play.

**EN**
What will the weather be at 3 pm? ⏱️ Every hour: temperature, sky, chance of rain, millimetres and wind. Swipe into the night and tomorrow — sunrise and sunset sit right in the timeline.

### 4 · 09 Map: roads — Sat 12 Dec

**LV**
Vai ceļi ir slideni? 🚗❄️
Kartē redzi ceļa seguma temperatūru reāllaikā no Latvijas Valsts ceļu stacijām. Pieskaries stacijai — kameras attēls un rādījumi. Pārbaudi pirms brauciena.
„Latvia Weather" — App Store un Google Play.
#ceļi #slideni #ziema #Latvija #laikapstākļi #LatviaWeather

**LV (X)**
Ceļa seguma temperatūra un ceļu kameras vienā kartē 🚗❄️ Pārbaudi pirms brauciena. „Latvia Weather" App Store un Google Play.

**EN**
Are the roads icy? 🚗❄️ Live road surface temperatures from Latvijas Valsts ceļi stations. Tap a station for the camera photo and readings. Check before you drive.

### 5 · 10 AI assistant — Tue 15 Dec

**LV**
Jautā par laiku jebko ✨
„Vai rīt Rīgā līs?" Laikapstākļu palīgs izmanto LVĢMC prognozi un atbild vienkāršiem vārdiem. Atbildi vari nokopēt vai ar to dalīties.
„Latvia Weather" — App Store un Google Play.
#laikapstākļi #mākslīgaisintelekts #Latvija #laikaprognoze #LatviaWeather

**LV (X)**
„Vai rīt Rīgā līs?" — vienkārši pajautā ✨ Atbildes no LVĢMC prognozes. „Latvia Weather" App Store un Google Play.

**EN**
Ask the weather anything ✨ "Will it rain in Rīga tomorrow?" The assistant reads the LVĢMC forecast and answers in plain words. Copy or share the answer.

### 6 · 03 Forecast chart — Sat 19 Dec

**LV**
Vai vakarā kļūs vēsāk? 📈
Grafikā vienuviet temperatūra, nokrišņi un vējš. Pieskaries jebkurai stundai, lai redzētu sīkāk, un pārslēdz uz 3 dienām vai visu nedēļu.
„Latvia Weather" — App Store un Google Play.
#laikaprognoze #laikapstākļi #Latvija #Ziemassvētki #LatviaWeather

**LV (X)**
Temperatūra, nokrišņi un vējš vienā grafikā — 24 stundas, 3 dienas vai nedēļa 📈 „Latvia Weather" App Store un Google Play.

**EN**
Will it get colder tonight? 📈 Temperature, rain and wind in one chart. Touch any hour for the details, then switch to 3 days or the whole week.

### 7 · 12 Widgets — Tue 22 Dec

**LV**
Laiks tavā sākuma ekrānā 📱
Logrīki rāda laiku tagad, tuvākās stundas un nedēļu. Izvēlies sev tīkamos — arī bloķēšanas ekrānā un vadības centrā.
„Latvia Weather" — App Store un Google Play.
#logrīki #iPhone #laikapstākļi #Latvija #LatviaWeather

**LV (X)**
Laiks sākuma ekrānā, bloķēšanas ekrānā un vadības centrā 📱 „Latvia Weather" logrīki iPhone un Android telefonos.

**EN**
Weather on your Home Screen 📱 Widgets for now, the next hours and the week. Pick the ones you like — on the Lock Screen and in Control Centre too.

### 8 · 11 Share with your photo — Tue 29 Dec

**LV**
Dalies ar laiku savā bildē 📸
Izvēlies savu foto, un „Latvia Weather" uzliek tam virsū pašreizējo laiku: vietu, temperatūru, vēju. Teksts augšā vai apakšā — un dalies Facebook, Instagram, X vai WhatsApp.
„Latvia Weather" — App Store un Google Play.
Foto: Daniels Joffe, Unsplash
#laikapstākļi #foto #Latvija #ziema #LatviaWeather

**LV (X)**
Tava bilde + šī brīža laiks vienā attēlā 📸 „Latvia Weather" App Store un Google Play.

**EN**
Share the weather on your own photo 📸 Pick a picture and the app puts the current weather on it — place, temperature, wind. Text at the top or bottom, then share. Photo: Daniels Joffe on Unsplash.

### 9 · 04 10-day forecast — Sat 2 Jan

**LV**
Plāno nedēļu? 🗓️
10 dienu prognozē temperatūra un nokrišņi katrai dienai. Atver dienu, lai redzētu katru stundu — ar saullēktu un saulrietu.
„Latvia Weather" — App Store un Google Play.
#laikaprognoze #laikapstākļi #Latvija #jaunsgads #LatviaWeather

**LV (X)**
10 dienas uz priekšu, katra diena stundu pa stundai 🗓️ „Latvia Weather" App Store un Google Play.

**EN**
Planning the week ahead? 🗓️ Ten days of highs, lows and rain. Open a day to see every hour, with sunrise and sunset.

### 10 · 06 Map: wind — Tue 5 Jan

**LV**
Kur šodien pūš visstiprāk? 💨
Vēja kartē redzi vēja ātrumu un virzienu visā Latvijā — šodien un rīt. Pieskaries vietai, lai redzētu brāzmas.
„Latvia Weather" — App Store un Google Play.
#vējš #laikapstākļi #Latvija #laikaprognoze #LatviaWeather

**LV (X)**
Vēja ātrums, virziens un brāzmas visā Latvijā 💨 „Latvia Weather" App Store un Google Play.

**EN**
Where is it windy today? 💨 Wind speed and direction everywhere in Latvia, today and tomorrow. Tap a place to see gusts.

### 11 · 08 Map: radar — first wet day from Sat 9 Jan

**LV**
Kur līst tieši tagad? 🌧️
Radars reāllaikā virs Latvijas — atskaņo pēdējās stundas un redzi, kurp virzās nokrišņi. Radari no Latvijas, Igaunijas un Lietuvas.
„Latvia Weather" — App Store un Google Play.
#radars #lietus #sniegs #Latvija #laikapstākļi #LatviaWeather

**LV (X)**
Nokrišņu radars reāllaikā virs Latvijas 🌧️ „Latvia Weather" App Store un Google Play.

**EN**
Where is it raining right now? 🌧️ Live radar over Latvia — play back the last hours and see where the showers are heading. Radar from Latvia, Estonia and Lithuania.

*(Check the copy against the radar footage once it's recorded.)*

### 12 · 07 Map: precipitation — Tue 12 Jan

**LV**
Vai rīt līs? ☔
Nokrišņu kartē redzi prognozi visā Latvijā un lietus varbūtību katrai vietai. Paskaties uz rītdienu vai pieskaries vietai, lai redzētu sīkāk.
„Latvia Weather" — App Store un Google Play.
#lietus #laikaprognoze #Latvija #laikapstākļi #LatviaWeather

**LV (X)**
Nokrišņu prognoze un lietus varbūtība katrai vietai Latvijā ☔ „Latvia Weather" App Store un Google Play.

**EN**
Will it rain tomorrow? ☔ The precipitation map shows the forecast across Latvia and the chance of rain for every place. Look ahead to tomorrow, or tap a place for the details.

### 13 · 14 Favourite places — Sat 16 Jan

**LV**
Mājas, darbs, vasarnīca? ⭐
Atzīmē sev svarīgās vietas ar zvaigznīti un pārslēdzies starp tām, pavelkot prognozi pa labi vai pa kreisi. Punktiņi rāda, kur tu esi, un izlase vienmēr ir vienā pieskārienā.
„Latvia Weather" — App Store un Google Play.
#laikapstākļi #Latvija #Liepāja #Daugavpils #Sigulda #LatviaWeather

**LV (X)**
Visas tavas vietas vienā pavilcienā ⭐ Rīga, Liepāja, Daugavpils, Sigulda — „Latvia Weather" App Store un Google Play.

**EN**
Home, work, the summer house? ⭐ Star the places you care about and swipe between them. The dots show where you are, and your favourites are one tap away.

### 14 · 13 Morning forecast notification — Tue 19 Jan

**LV**
Rīts sākas ar laika prognozi ☕
Katru rītu plkst. 8:00 — šodienas prognoze tavai vietai. Arī laika brīdinājumi un brīdinājumi par salu. Laiku un vietu izvēlies iestatījumos.
„Latvia Weather" — App Store un Google Play.
#laikapstākļi #rīts #Latvija #laikaprognoze #LatviaWeather

**LV (X)**
Šodienas prognoze katru rītu plkst. 8:00, plus brīdinājumi un sals ☕ „Latvia Weather" App Store un Google Play.

**EN**
Wake up to today's forecast ☕ Every morning at 8:00 for the place you choose, plus weather warnings and frost alerts. Pick the time in Settings.

## After the series

- Put the 12 wide cuts on the website's mobile apps section, English and Latvian.
- Pin the best performer on each profile.
- Re-run the series in spring with updated footage (snow → rain).
