#!/usr/bin/env node
// Builds the ~13-second promo teaser of an episode from the "promo" block of episodes/<id>.json into two HyperFrames
// projects: <id>/promo-vertical (1080×1920: Reels, TikTok, Stories) and <id>/promo-feed (1080×1350: the Instagram and
// Facebook feed), each rendering English and Latvian. Renders land in renders/<id>-<lang>-promo-<format>.mp4.
//
//   node promo.mjs 02-hourly [--render]
//   node promo.mjs --all [--render]
//
// Shape: the hook on screen from frame 0 over the whole app, three fast cuts that push into one part of the feature
// each with a two-or-three-word label, then the store end card. Shots name a footage second ("from", tour time) and
// the part to show ("ring", footage px); the camera centres on it and zooms it to fit.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const IOS_FEATURES = "/Users/fassko/Documents/ios/Latvia Weather/build/features";
const ANDROID_SCREENSHOTS = "/Users/fassko/Documents/android/latvia-weather/build/screenshots";
const CLI = "/Users/fassko/.claude/skills/hyperframes/scripts/plugin-cli.mjs";
const LANGS = ["en", "lv"];
const S = 600 / 1320; // footage px → screen px
const SOCIALS = [["facebook", "Facebook"], ["instagram", "Instagram"], ["x", "X"], ["whatsapp", "WhatsApp"]];
// Long enough to read each label and see the app react; the first cut (1.4 s shots) felt rushed.
const HOOK = 2.2; // hook alone on the whole screen
let SHOT = 2.6; // each cut; an episode can set promo.shotLength
const END = 3.2; // end card

const FORMATS = {
  vertical: {
    w: 1080, h: 1920,
    phone: { left: 222, top: 620, base: 1 },
    target: { x: 540, y: 1180 }, fit: { w: 900, h: 820 },
    text: { left: 120, top: 300, width: 768, height: 290, size: 84, line: 94, labelSize: 96 },
    end: { icon: 260, title: 54, sub: 34, name: 68, badge: 96, pad: 60 },
  },
  feed: {
    w: 1080, h: 1350,
    phone: { left: 311, top: 360, base: 0.72 },
    target: { x: 540, y: 850 }, fit: { w: 900, h: 640 },
    text: { left: 160, top: 70, width: 760, height: 250, size: 76, line: 86, labelSize: 84 },
    end: { icon: 200, title: 48, sub: 30, name: 60, badge: 84, pad: 0 },
  },
};

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")}\n${r.stderr}`);
  return r.stdout.toString();
};
const ffmpeg = (...args) => run("ffmpeg", ["-loglevel", "error", "-y", ...args]);
const fresh = (out, src) => fs.existsSync(out) && fs.statSync(src).mtimeMs <= fs.statSync(out).mtimeMs;
const stillOf = (ep) => ep.promo.shots.find((s) => s.still !== undefined)?.still;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r2 = (n) => Math.round(n * 100) / 100;

function prepareAssets(ep, dir, total) {
  const assets = path.join(dir, "assets");
  fs.mkdirSync(assets, { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, "shared"))) {
    if (f !== "music.wav") fs.copyFileSync(path.join(ROOT, "shared", f), path.join(assets, f));
  }
  ffmpeg("-i", path.join(ROOT, "shared/music.wav"), "-af",
    `atrim=0:${total},afade=t=out:st=${r2(total - 0.9)}:d=0.9`, path.join(assets, "music.wav"));
  for (const lang of LANGS) {
    const src = path.join(IOS_FEATURES, ep.tour, `${lang}.mp4`);
    const footage = path.join(assets, `footage-${lang}.mp4`);
    if (!fresh(footage, src)) fs.copyFileSync(src, footage);
    if (ep.android) {
      const shot = path.join(ANDROID_SCREENSHOTS, lang, "phone", ep.android.image);
      const out = path.join(assets, `android-${lang}.png`);
      if (!fresh(out, shot)) fs.copyFileSync(shot, out);
      const outBlur = path.join(assets, `android-${lang}-blur.png`);
      if (!fresh(outBlur, out)) ffmpeg("-i", out, "-vf", "scale=540:-2,gblur=sigma=14,eq=brightness=-0.04", outBlur);
    }
    const still = stillOf(ep);
    if (still !== undefined) {
      ffmpeg("-ss", String(still), "-i", footage, "-frames:v", "1", path.join(assets, `still-${lang}.png`));
      ffmpeg("-i", path.join(assets, `still-${lang}.png`), "-vf", "scale=660:-2,gblur=sigma=14,eq=brightness=-0.04", path.join(assets, `still-${lang}-blur.png`));
    }
    const blur = path.join(assets, `footage-${lang}-blur.mp4`);
    if (!fresh(blur, footage)) {
      ffmpeg("-i", footage, "-vf", "scale=660:-2,gblur=sigma=14,eq=brightness=-0.04", "-an", "-c:v", "libx264",
        "-crf", "20", "-preset", "slow", "-movflags", "+faststart", blur);
    }
  }
}

// Centre the camera on a part of the footage and zoom it to fit the frame's focus box.
function camera(fmt, ring) {
  const { left, top, base } = fmt.phone;
  if (!ring) return { scale: base, x: 0, y: 0 };
  const [rx, ry, rw, rh] = ring;
  const z = Math.min(2.4, Math.max(1.05, Math.min(fmt.fit.w / (rw * S * base), fmt.fit.h / (rh * S * base))));
  const k = base * z;
  const px = 18 + (rx + rw / 2) * S;
  const py = 18 + (ry + rh / 2) * S;
  return { scale: r2(k), x: r2(fmt.target.x - left - px * k), y: r2(fmt.target.y - top - py * k) };
}

function html(ep, format) {
  const fmt = FORMATS[format];
  const p = ep.promo;
  SHOT = p.shotLength ?? 2.6;
  const shots = p.shots;
  const contentEnd = r2(HOOK + shots.length * SHOT);
  const total = r2(contentEnd + END);
  const opening = { start: 0, dur: HOOK, from: p.openFrom ?? shots[0].from };
  const segs = [opening, ...shots.map((s, i) => ({ start: r2(HOOK + i * SHOT), dur: SHOT, from: s.from, still: s.still, android: s.android }))]
    .filter((s) => !s.android);
  // A shot with "android": true shows the Android screenshot in its own frame instead of the iPhone footage.
  const androidShot = shots.findIndex((s) => s.android);
  const stillShot = shots.find((s) => s.still !== undefined);
  const androidStart = androidShot < 0 ? null : r2(HOOK + androidShot * SHOT);
  const media = (blur, track) => segs.map((s, i) => s.still !== undefined
    ? `<img id="${blur ? "bg" : "scr"}-${i}" class="clip" data-start="${s.start}" data-duration="${s.dur}" data-track-index="${track + (i % 2)}" data-var-src="${blur ? "stillBlur" : "still"}" src="assets/still-en${blur ? "-blur" : ""}.png" alt="" style="position: absolute; ${blur ? `left: -60px; top: ${format === "vertical" ? -540 : -880}px; width: 1200px; height: 2607px` : "left: 0; top: 0; width: 600px; height: 1304px"}" />`
    : `<video id="${blur ? "bg" : "scr"}-${i}" class="clip" data-start="${s.start}" data-duration="${s.dur}" data-media-start="${s.from}" data-track-index="${track + (i % 2)}" data-var-src="${blur ? "footageBlur" : "footage"}" src="assets/footage-en${blur ? "-blur" : ""}.mp4" muted playsinline></video>`
  ).join("\n        ");
  const copy = Object.fromEntries(LANGS.map((lang) => [lang, {
    hook: p.hook[lang],
    ...Object.fromEntries(shots.map((s, i) => [`label-${i}`, s.label[lang]])),
    "end-title": lang === "lv" ? "Lejupielādē lietotni." : "Download the app.",
    "end-sub": lang === "lv" ? "Meklē lietotni App Store vai Google Play" : "Search App Store or Google Play for",
    "end-name": lang === "lv" ? "„Latvia Weather”" : "“Latvia Weather”",
  }]));

  const tl = [];
  tl.push(`tl.set("#phone", ${JSON.stringify({ transformOrigin: "0 0", ...camera(fmt, null) })}, 0);`);
  // The hook is on screen at frame 0 (the thumbnail) and settles in place.
  tl.push(`tl.fromTo("#hook", { scale: 1.06 }, { scale: 1, duration: ${HOOK}, ease: "power2.out" }, 0);`);
  tl.push(`tl.fromTo("#phone", { y: 40 }, { y: 0, duration: ${HOOK}, ease: "power2.out" }, 0);`);
  tl.push(`tl.to("#hook", { opacity: 0, y: -30, duration: 0.15, ease: "power2.in" }, ${r2(HOOK - 0.15)});`);
  shots.forEach((s, i) => {
    const t = r2(HOOK + i * SHOT);
    if (s.android) {
      tl.push(`tl.set("#phone", { opacity: 0 }, ${t});`);
      tl.push(`tl.set("#android", ${JSON.stringify({ transformOrigin: "0 0", scale: fmt.phone.base, opacity: 1 })}, ${t});`);
      tl.push(`tl.fromTo("#android", { y: 30 }, { y: 0, duration: ${SHOT}, ease: "none" }, ${t});`);
      tl.push(`tl.set("#android", { opacity: 0 }, ${r2(t + SHOT)});`);
      tl.push(`tl.set("#phone", { opacity: 1 }, ${r2(t + SHOT)});`);
      tl.push(`tl.fromTo("#label-${i}", { opacity: 0, y: 70, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: "power4.out" }, ${t});`);
      tl.push(`tl.to("#label-${i}", { opacity: 0, y: -40, duration: 0.14, ease: "power2.in" }, ${r2(t + SHOT - 0.14)});`);
      return;
    }
    const cam = camera(fmt, s.ring);
    // Hard cut onto the part, then a slow push for the rest of the shot.
    tl.push(`tl.set("#phone", ${JSON.stringify(cam)}, ${t});`);
    tl.push(`tl.to("#phone", ${JSON.stringify({ scale: r2(cam.scale * 1.06), x: r2(cam.x - (cam.scale * 0.06) * (fmt.target.x - fmt.phone.left - cam.x) / cam.scale), y: r2(cam.y - (cam.scale * 0.06) * (fmt.target.y - fmt.phone.top - cam.y) / cam.scale), duration: SHOT, ease: "none" })}, ${t});`);
    tl.push(`tl.fromTo("#label-${i}", { opacity: 0, y: 70, scale: 0.92 }, { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: "power4.out" }, ${t});`);
    tl.push(`tl.to("#label-${i}", { opacity: 0, y: -40, duration: 0.14, ease: "power2.in" }, ${r2(t + SHOT - 0.14)});`);
    if (s.ring) {
      tl.push(`tl.fromTo("#ring-${i}", { opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }, ${r2(t + 0.08)});`);
    }
  });
  tl.push(`tl.to("#phone", { opacity: 0, duration: 0.2, ease: "power2.in" }, ${r2(contentEnd - 0.2)});`);
  tl.push(`tl.fromTo("#end-ground", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" }, ${contentEnd});`);
  tl.push(`tl.fromTo("#end-icon", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.6, ease: "expo.out" }, ${contentEnd});`);
  [["#end-title", 0.2, 24], ["#end-sub", 0.32, 20], ["#end-name", 0.44, 20], ["#badge-apple", 0.6, 16], ["#badge-google", 0.68, 16]].forEach(([sel, dt, y]) => {
    tl.push(`tl.fromTo("${sel}", { opacity: 0, y: ${y} }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out" }, ${r2(contentEnd + dt)});`);
  });

  // Facebook, Instagram and X over the bottom of the screen, instead of the system share sheet.
  const socialShot = shots.findIndex((s) => s.socials);
  const socialsEl = socialShot < 0 ? "" : `<div id="socials" class="clip" data-start="${r2(HOOK + socialShot * SHOT)}" data-duration="${SHOT}" data-track-index="10">
            ${SOCIALS.map(([k, name]) => `<div class="social" id="social-${k}"><img src="assets/social-${k}.svg" alt="" /><b>${name}</b></div>`).join("\n            ")}
          </div>`;
  if (socialShot >= 0) {
    const t0 = HOOK + socialShot * SHOT;
    tl.push(`tl.fromTo("#socials", { opacity: 0, y: 200 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, ${r2(t0 + 0.1)});`);
    SOCIALS.forEach(([k], i) => {
      tl.push(`tl.fromTo("#social-${k}", { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }, ${r2(t0 + 0.3 + i * 0.12)});`);
      tl.push(`tl.to("#social-${k} img", { scale: 1.14, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.inOut" }, ${r2(t0 + 1.1 + i * 0.45)});`);
    });
  }
  const rings = shots.map((s, i) => s.ring && !s.socials
    ? `<div id="ring-${i}" class="ring clip" data-start="${r2(HOOK + i * SHOT)}" data-duration="${SHOT}" data-track-index="4" style="left:${Math.round(s.ring[0] * S)}px;top:${Math.round(s.ring[1] * S)}px;width:${Math.round(s.ring[2] * S)}px;height:${Math.round(s.ring[3] * S)}px"></div>`
    : "").join("\n          ");
  const labels = shots.map((s, i) =>
    `<p id="label-${i}" class="label clip" data-start="${r2(HOOK + i * SHOT)}" data-duration="${SHOT}" data-track-index="6" data-track-kind="captions">${esc(s.label.en)}</p>`).join("\n        ");
  const vars = [
    { id: "lang", type: "enum", label: "Language", default: "en", options: [{ value: "en", label: "English" }, { value: "lv", label: "Latviešu" }] },
    { id: "footage", type: "string", label: "App footage", default: "assets/footage-en.mp4" },
    { id: "footageBlur", type: "string", label: "App footage, blurred", default: "assets/footage-en-blur.mp4" },
    { id: "appStore", type: "string", label: "App Store badge", default: "assets/app-store-en.svg" },
    { id: "googlePlay", type: "string", label: "Google Play badge", default: "assets/google-play-en.png" },
    ...(stillShot ? [
      { id: "still", type: "string", label: "Still frame", default: "assets/still-en.png" },
      { id: "stillBlur", type: "string", label: "Still frame, blurred", default: "assets/still-en-blur.png" },
    ] : []),
    ...(androidStart === null ? [] : [
      { id: "android", type: "string", label: "Android screen", default: "assets/android-en.png" },
      { id: "androidBlur", type: "string", label: "Android screen, blurred", default: "assets/android-en-blur.png" },
    ]),
  ];
  const t = fmt.text, e = fmt.end;

  return `<!doctype html>
<!-- Generated by ../../promo.mjs from ../../episodes/${ep.id}.json ("promo"). Edit the config and rebuild. -->
<html lang="en" data-composition-variables='${JSON.stringify(vars)}'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${fmt.w}, height=${fmt.h}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root { --ground: #050b18; --ink: #f8fafc; --ring: #ffd36b; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${fmt.w}px; height: ${fmt.h}px; overflow: hidden; background: var(--ground); }
      #root { position: relative; width: ${fmt.w}px; height: ${fmt.h}px; overflow: hidden; background: var(--ground);
        font-family: Inter, sans-serif; color: var(--ink); }
      #backdrop { position: absolute; inset: 0; overflow: hidden; }
      #backdrop video { position: absolute; left: -60px; top: ${format === "vertical" ? -540 : -880}px; width: 1200px; height: 2607px; }
      #bg-shade { position: absolute; inset: 0;
        background: linear-gradient(180deg, rgba(5, 11, 24, 0.9) 0%, rgba(5, 11, 24, 0.6) 35%, rgba(5, 11, 24, 0.7) 75%, rgba(5, 11, 24, 0.92) 100%),
          radial-gradient(60% 30% at 50% 22%, rgba(71, 125, 216, 0.35) 0%, rgba(71, 125, 216, 0) 70%); }
      #phone { position: absolute; left: ${fmt.phone.left}px; top: ${fmt.phone.top}px; width: 636px; height: 1340px;
        border-radius: 92px; padding: 18px;
        background: linear-gradient(145deg, #59606d 0%, #23272f 22%, #14171d 50%, #2b3038 78%, #5d6470 100%);
        box-shadow: 0 60px 140px rgba(0, 0, 0, 0.7), 0 0 0 2px rgba(255, 255, 255, 0.14), inset 0 0 0 2px rgba(255, 255, 255, 0.1); }
      #screen { position: relative; width: 600px; height: 1304px; border-radius: 74px; overflow: hidden; background: #fff; }
      #screen video { position: absolute; left: 0; top: 0; width: 600px; height: 1304px; }
      #android { position: absolute; left: ${fmt.phone.left}px; top: ${fmt.phone.top + 52}px; width: 636px; height: 1236px;
        border-radius: 64px; padding: 18px; background: #0b0c0f; opacity: 0;
        box-shadow: 0 60px 140px rgba(0, 0, 0, 0.7), 0 0 0 3px #2c2f36, inset 0 0 0 2px rgba(255, 255, 255, 0.08); }
      #android-screen { position: relative; width: 600px; height: 1200px; border-radius: 48px; overflow: hidden; background: #1b2140; }
      #android-screen img { position: absolute; inset: 0; width: 600px; height: 1200px; }
      #android-cam { position: absolute; left: 289px; top: 16px; width: 22px; height: 22px; border-radius: 50%; background: #050608; }
      .ring { position: absolute; border: 4px solid var(--ring); border-radius: 16px; box-shadow: 0 0 30px rgba(255, 211, 107, 0.55); }
      #socials { position: absolute; left: 18px; top: 1072px; width: 564px; height: 214px; border-radius: 40px 40px 58px 58px; opacity: 0;
        background: #10141e; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5), inset 0 0 0 2px rgba(255, 255, 255, 0.1);
        display: flex; align-items: center; justify-content: space-evenly; padding: 0 8px; }
      .social { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .social img { width: 100px; height: 100px; display: block; }
      .social b { font-size: 22px; line-height: 28px; font-weight: 600; color: #e6ebf3; }
      /* Keeps the words readable where a zoomed phone slides under them. */
      #textfade { position: absolute; left: 0; top: 0; width: ${fmt.w}px; height: ${t.top + t.height + 120}px;
        background: linear-gradient(180deg, rgba(5, 11, 24, 0.95) 0%, rgba(5, 11, 24, 0.9) 72%, rgba(5, 11, 24, 0) 100%); }
      #hook, .label { position: absolute; left: ${t.left}px; top: ${t.top}px; width: ${t.width}px; height: ${t.height}px;
        display: flex; align-items: center; justify-content: center; text-align: center;
        font-weight: 900; letter-spacing: -0.035em; text-shadow: 0 6px 30px rgba(0, 0, 0, 0.5); }
      #hook { font-size: ${t.size}px; line-height: ${t.line}px; }
      .label { font-size: ${t.labelSize}px; line-height: ${t.labelSize + 8}px; color: var(--ring); opacity: 0; }
      #end-ground { position: absolute; inset: 0; opacity: 0;
        background: radial-gradient(42% 26% at 18% 26%, rgba(71, 125, 216, 0.4) 0%, rgba(71, 125, 216, 0) 70%),
          radial-gradient(34% 22% at 86% 72%, rgba(255, 196, 84, 0.16) 0%, rgba(255, 196, 84, 0) 72%),
          linear-gradient(180deg, #0b1630 0%, #081124 55%, #0a1220 100%); }
      #end-col { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
        text-align: center; padding: 0 60px ${e.pad}px; }
      #end-icon { width: ${e.icon}px; height: ${e.icon}px; border-radius: ${Math.round(e.icon * 0.226)}px; opacity: 0; }
      #end-title { margin-top: 44px; font-size: ${e.title}px; font-weight: 700; line-height: ${e.title + 10}px; letter-spacing: -0.02em; opacity: 0; }
      #end-sub { margin-top: 24px; font-size: ${e.sub}px; font-weight: 600; line-height: ${e.sub + 8}px; color: #9aa9c2; opacity: 0; }
      #end-name { margin-top: 18px; font-size: ${e.name}px; font-weight: 800; line-height: ${e.name + 10}px; letter-spacing: -0.02em; color: #5b8fef; opacity: 0; }
      #end-badges { margin-top: 44px; display: flex; align-items: center; justify-content: center; gap: 22px; }
      #end-badges img { height: ${e.badge}px; width: auto; opacity: 0; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${fmt.w}" data-height="${fmt.h}">
      <div id="backdrop" style="z-index: 0" data-layout-allow-overflow>
        ${media(true, 0)}
${androidStart === null ? "" : `<img id="bg-android" class="clip" data-start="${androidStart}" data-duration="${SHOT}" data-track-index="3" data-var-src="androidBlur" src="assets/android-en-blur.png" alt="" style="position: absolute; left: -60px; top: -300px; width: 1200px; height: 2400px;" />`}
        <div id="bg-shade"></div>
      </div>
      <div id="phone" style="z-index: 1">
        <div id="screen">
        ${media(false, 2)}
          ${rings}
          ${socialsEl}
        </div>
      </div>
${androidStart === null ? "" : `<div id="android" style="z-index: 1">
        <div id="android-screen">
          <img id="android-img" class="clip" data-start="${androidStart}" data-duration="${SHOT}" data-track-index="7" data-var-src="android" src="assets/android-en.png" alt="" />
          <i id="android-cam"></i>
        </div>
      </div>`}
      <div id="words" style="position: absolute; inset: 0; z-index: 2" data-layout-allow-overlap>
        <div id="textfade"></div>
        <p id="hook" class="clip" data-start="0" data-duration="${HOOK}" data-track-index="5" data-track-kind="captions">${esc(p.hook.en)}</p>
        ${labels}
      </div>
      <div id="end" class="clip" data-start="${contentEnd}" data-duration="${END}" data-track-index="8" data-track-kind="graphics" style="position: absolute; inset: 0; z-index: 3">
        <div id="end-ground"></div>
        <div id="end-col">
          <img id="end-icon" src="assets/icon.png" alt="" />
          <p id="end-title">Download the app.</p>
          <p id="end-sub">Search App Store or Google Play for</p>
          <p id="end-name">“Latvia Weather”</p>
          <div id="end-badges">
            <img id="badge-apple" data-var-src="appStore" src="assets/app-store-en.svg" alt="App Store" />
            <img id="badge-google" data-var-src="googlePlay" src="assets/google-play-en.png" alt="Google Play" />
          </div>
        </div>
      </div>
      <audio id="music" class="clip" data-start="0" data-duration="${total}" data-track-index="9" data-volume="0.9" src="assets/music.wav"></audio>
    </div>
    <script>
      const COPY = ${JSON.stringify(copy, null, 2).replace(/\n/g, "\n      ")};
      const vars = (window.__hyperframes && window.__hyperframes.getVariables && window.__hyperframes.getVariables()) || {};
      const lang = vars.lang === "lv" ? "lv" : "en";
      document.documentElement.lang = lang;
      for (const [id, text] of Object.entries(COPY[lang])) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      }
      const tl = gsap.timeline({ paused: true });
      ${tl.join("\n      ")}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
}

function writeProject(ep, format) {
  const dir = path.join(ROOT, ep.id, `promo-${format}`);
  fs.mkdirSync(dir, { recursive: true });
  SHOT = ep.promo.shotLength ?? 2.6;
  const total = r2(HOOK + ep.promo.shots.length * SHOT + END);
  prepareAssets(ep, dir, total);
  fs.writeFileSync(path.join(dir, "index.html"), html(ep, format));
  fs.writeFileSync(path.join(dir, "rows.json"), JSON.stringify({
    rows: LANGS.map((lang) => ({
      name: `${ep.id}-${lang}-promo-${format}`, lang,
      footage: `assets/footage-${lang}.mp4`, footageBlur: `assets/footage-${lang}-blur.mp4`,
      appStore: lang === "en" ? "assets/app-store-en.svg" : "assets/app-store-lv.png",
      googlePlay: `assets/google-play-${lang}.png`,
      ...(stillOf(ep) !== undefined ? { still: `assets/still-${lang}.png`, stillBlur: `assets/still-${lang}-blur.png` } : {}),
      ...(ep.android ? { android: `assets/android-${lang}.png`, androidBlur: `assets/android-${lang}-blur.png` } : {}),
    })),
  }, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({
    $schema: "https://hyperframes.heygen.com/schema/hyperframes.json",
    registry: "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry",
    paths: { blocks: "compositions", components: "compositions/components", assets: "assets" },
  }, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ id: `${ep.id}-promo-${format}`, name: `${ep.id}-promo-${format}` }, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({
    name: `${ep.id}-promo-${format}`, private: true, type: "module",
    scripts: {
      dev: "npx --yes hyperframes@0.9.106 preview",
      check: "npx --yes hyperframes@0.9.106 check",
      render: "npx --yes hyperframes@0.9.106 render --batch rows.json --output \"../../renders/{name}.mp4\"",
    },
  }, null, 2) + "\n");
  return dir;
}

const args = process.argv.slice(2);
const render = args.includes("--render");
const ids = args.includes("--all")
  ? fs.readdirSync(path.join(ROOT, "episodes")).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, "")).sort()
  : args.filter((a) => !a.startsWith("--"));
if (!ids.length) {
  console.error("usage: node promo.mjs <episode-id>... | --all [--render]");
  process.exit(1);
}
for (const id of ids) {
  const ep = { id, ...JSON.parse(fs.readFileSync(path.join(ROOT, "episodes", `${id}.json`), "utf8")) };
  if (!ep.promo) { console.log(`skip ${id}: no promo block`); continue; }
  for (const format of Object.keys(FORMATS)) {
    const dir = writeProject(ep, format);
    console.log(`built ${path.relative(ROOT, dir)}`);
    if (render) {
      run("node", [CLI, "render", "--batch", "rows.json", "--output", "../../renders/{name}.mp4"], { cwd: dir });
      console.log(`rendered ${ep.id} promo-${format} (en, lv)`);
    }
  }
}
