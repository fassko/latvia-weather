export type Copy = {
  intro: { title: string; subtitle: string };
  desktop: { kicker: string; title: string; body: string };
  map: { kicker: string; title: string; body: string };
  mobile: { kicker: string; title: string; body: string };
  chat: { kicker: string; title: string; body: string };
  outro: { title: string; body: string; url: string };
};

export const copyLv: Copy = {
  intro: {
    title: "Latvijas laika prognoze",
    subtitle: "Precīzi dati. Skaidra prognoze.",
  },
  desktop: {
    kicker: "Datorā",
    title: "Viss par laiku vienā skatā",
    body: "Pašreizējie apstākļi, LVĢMC brīdinājumi un stundu prognoze.",
  },
  map: {
    kicker: "Karte",
    title: "Temperatūra, vējš un nokrišņi",
    body: "Krāsu karte 636 vietām visā Latvijā — tagad un trīs dienas uz priekšu.",
  },
  mobile: {
    kicker: "Telefonā",
    title: "Tikpat ērti kabatā",
    body: "Ātrs, viegls un pielāgots jebkuram ekrānam.",
  },
  chat: {
    kicker: "Laika Palīgs",
    title: "Vienkārši pajautā",
    body: "Atbildes par rītdienu, apģērbu vai nedēļas tendenci — cilvēku valodā.",
  },
  outro: {
    title: "Laika prognoze",
    body: "Bez maksas · Latviski un angliski",
    url: "latvia-weather.com",
  },
};

export const copyEn: Copy = {
  intro: {
    title: "Latvia Weather",
    subtitle: "Accurate data. Clear forecast.",
  },
  desktop: {
    kicker: "On desktop",
    title: "Everything in one view",
    body: "Current conditions, official warnings and the hourly forecast.",
  },
  map: {
    kicker: "Map",
    title: "Temperature, wind and rain",
    body: "A colour map of 636 places across Latvia — now and three days ahead.",
  },
  mobile: {
    kicker: "On mobile",
    title: "Just as good in your pocket",
    body: "Fast, light and built for every screen size.",
  },
  chat: {
    kicker: "Weather Assistant",
    title: "Just ask",
    body: "Answers about tomorrow, what to wear or the week ahead — in plain words.",
  },
  outro: {
    title: "Latvia Weather",
    body: "Free · Latvian and English",
    url: "latvia-weather.com",
  },
};
