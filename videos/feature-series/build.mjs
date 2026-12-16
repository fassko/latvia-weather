#!/usr/bin/env node
// Builds one feature episode from episodes/<id>.json into two HyperFrames projects:
//   <id>/vertical (1080×1920, Reels/TikTok/Shorts) and <id>/wide (1920×1080, the website),
// each rendering English and Latvian from the same composition (rows.json).
//
//   node build.mjs 02-hourly            # build one episode
//   node build.mjs 02-hourly --render   # build and render all four cuts into renders/
//   node build.mjs --all [--render]
//
// Footage comes from the iOS repo: scripts/feature_video.sh <tour> writes build/features/<tour>/<lang>.mp4, starting
// on the tour's own clock, so footage time = tour time. See README.md for the config format.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const IOS_FEATURES = "/Users/fassko/Documents/ios/Latvia Weather/build/features";
// Play Store screenshots from the Android repo (scripts/screenshots.sh), for episodes that also show Android.
const ANDROID_SCREENSHOTS = "/Users/fassko/Documents/android/latvia-weather/build/screenshots";
const CLI = "/Users/fassko/.claude/skills/hyperframes/scripts/plugin-cli.mjs";
const LANGS = ["en", "lv"];
const END = 3.5; // end card length
const S = 600 / 1320; // footage px → screen px
const SOCIALS = [["facebook", "Facebook"], ["instagram", "Instagram"], ["x", "X"], ["whatsapp", "WhatsApp"]];

const FORMATS = {
  vertical: {
    w: 1080, h: 1920,
    phone: { left: 222, top: 520, base: 1 },
    target: { x: 540, y: 960 },
  },
  wide: {
    w: 1920, h: 1080,
    phone: { left: 1200, top: 58, base: 0.72 },
    target: { x: 1200 + 229, y: 540 },
  },
};

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")}\n${r.stderr}`);
  return r.stdout.toString();
};
const ffmpeg = (...args) => run("ffmpeg", ["-loglevel", "error", "-y", ...args]);
const fresh = (out, ...inputs) =>
  fs.existsSync(out) && inputs.every((i) => fs.statSync(i).mtimeMs <= fs.statSync(out).mtimeMs);

function prepareAssets(ep, dir) {
  const assets = path.join(dir, "assets");
  fs.mkdirSync(assets, { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, "shared"))) {
    if (f === "music.wav") continue;
    fs.copyFileSync(path.join(ROOT, "shared", f), path.join(assets, f));
  }
  const total = ep.duration + END;
  ffmpeg("-i", path.join(ROOT, "shared/music.wav"), "-af",
    `atrim=0:${total},afade=t=out:st=${(total - 1.2).toFixed(2)}:d=1.2`, path.join(assets, "music.wav"));
  for (const lang of LANGS) {
    const src = path.join(IOS_FEATURES, ep.tour, `${lang}.mp4`);
    if (!fs.existsSync(src)) throw new Error(`no footage: ${src} (run scripts/feature_video.sh ${ep.tour})`);
    const footage = path.join(assets, `footage-${lang}.mp4`);
    if (!fresh(footage, src)) fs.copyFileSync(src, footage);
    const blur = path.join(assets, `footage-${lang}-blur.mp4`);
    if (!fresh(blur, footage)) {
      ffmpeg("-i", footage, "-vf", "scale=660:-2,gblur=sigma=14,eq=brightness=-0.04", "-an", "-c:v", "libx264",
        "-crf", "20", "-preset", "slow", "-movflags", "+faststart", blur);
    }
    if (ep.android) {
      const shot = path.join(ANDROID_SCREENSHOTS, lang, "phone", ep.android.image);
      const out = path.join(assets, `android-${lang}.png`);
      if (!fresh(out, shot)) fs.copyFileSync(shot, out);
      const outBlur = path.join(assets, `android-${lang}-blur.png`);
      if (!fresh(outBlur, out)) ffmpeg("-i", out, "-vf", "scale=540:-2,gblur=sigma=14,eq=brightness=-0.04", outBlur);
    }
    for (const seg of ep.footage.filter((s) => s.still !== undefined)) {
      const still = path.join(assets, `still-${seg.still}-${lang}.png`);
      if (!fresh(still, footage)) ffmpeg("-ss", String(seg.still), "-i", footage, "-frames:v", "1", still);
      const stillBlur = path.join(assets, `still-${seg.still}-${lang}-blur.png`);
      if (!fresh(stillBlur, still)) ffmpeg("-i", still, "-vf", "scale=660:-2,gblur=sigma=14,eq=brightness=-0.04", stillBlur);
    }
  }
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r1 = (n) => Math.round(n * 100) / 100;

function variables(ep) {
  const v = [
    { id: "lang", type: "enum", label: "Language", default: "en", options: [{ value: "en", label: "English" }, { value: "lv", label: "Latviešu" }] },
    { id: "footage", type: "string", label: "App footage", default: "assets/footage-en.mp4" },
    { id: "footageBlur", type: "string", label: "App footage, blurred", default: "assets/footage-en-blur.mp4" },
    { id: "appStore", type: "string", label: "App Store badge", default: "assets/app-store-en.svg" },
    { id: "googlePlay", type: "string", label: "Google Play badge", default: "assets/google-play-en.png" },
  ];
  if (ep.android) {
    v.push({ id: "android", type: "string", label: "Android screen", default: "assets/android-en.png" });
    v.push({ id: "androidBlur", type: "string", label: "Android screen, blurred", default: "assets/android-en-blur.png" });
  }
  for (const seg of ep.footage.filter((s) => s.still !== undefined)) {
    const k = stillKey(seg);
    v.push({ id: k, type: "string", label: `Still at ${seg.still}s`, default: `assets/still-${seg.still}-en.png` });
    v.push({ id: `${k}Blur`, type: "string", label: `Still at ${seg.still}s, blurred`, default: `assets/still-${seg.still}-en-blur.png` });
  }
  return v;
}
const stillKey = (seg) => `still${String(seg.still).replace(".", "_")}`;

function rows(ep, format) {
  return {
    rows: LANGS.map((lang) => {
      const row = {
        name: `${ep.id}-${lang}-${format}`, lang,
        footage: `assets/footage-${lang}.mp4`, footageBlur: `assets/footage-${lang}-blur.mp4`,
        appStore: lang === "en" ? "assets/app-store-en.svg" : "assets/app-store-lv.png",
        googlePlay: `assets/google-play-${lang}.png`,
      };
      if (ep.android) {
        row.android = `assets/android-${lang}.png`;
        row.androidBlur = `assets/android-${lang}-blur.png`;
      }
      for (const seg of ep.footage.filter((s) => s.still !== undefined)) {
        row[stillKey(seg)] = `assets/still-${seg.still}-${lang}.png`;
        row[`${stillKey(seg)}Blur`] = `assets/still-${seg.still}-${lang}-blur.png`;
      }
      return row;
    }),
  };
}

// The media for one layer (sharp screen, blurred spotlight copy, backdrop), one element per footage segment.
function mediaLayer(ep, prefix, blur, track) {
  return ep.footage.map((seg, i) => {
    const id = `${prefix}-${i}`;
    const timing = `data-start="${seg.start}" data-duration="${seg.dur}" data-track-index="${track + i}"`;
    if (seg.still !== undefined) {
      const k = blur ? `${stillKey(seg)}Blur` : stillKey(seg);
      return `<img id="${id}" class="clip" ${timing} data-var-src="${k}" src="assets/still-${seg.still}-en${blur ? "-blur" : ""}.png" alt="" />`;
    }
    const k = blur ? "footageBlur" : "footage";
    return `<video id="${id}" class="clip" ${timing} data-media-start="${seg.from}" data-var-src="${k}" src="assets/footage-en${blur ? "-blur" : ""}.mp4" muted playsinline></video>`;
  }).join("\n            ");
}

function camera(fmt, cam) {
  const { left, top, base } = fmt.phone;
  const k = base * (cam.z ?? 1);
  if ((cam.z ?? 1) === 1 && cam.fy === undefined) return { scale: base, x: 0, y: 0 };
  const px = 18 + (cam.fx ?? 660) * S;
  const py = 18 + (cam.fy ?? 1434) * S;
  const tx = cam.tx ?? fmt.target.x;
  const ty = cam.ty ?? fmt.target.y;
  return { scale: r1(k), x: r1(tx - left - px * k), y: r1(ty - top - py * k) };
}

function html(ep, format) {
  const fmt = FORMATS[format];
  const vertical = format === "vertical";
  const total = r1(ep.duration + END);
  const caps = [{ id: "cap-hook", t: 0, d: ep.beats.length ? ep.beats[0].t : 2, cap: ep.hook }, ...ep.beats.map((b, i) => ({ id: `cap-${i}`, ...b }))];
  const ringBeats = ep.beats.map((b, i) => ({ ...b, i })).filter((b) => b.ring);
  const copy = Object.fromEntries(LANGS.map((lang) => [lang, {
    kicker: `Latvia Weather · ${ep.kicker[lang]}`,
    ...Object.fromEntries(caps.map((c) => [c.id, c.cap[lang]])),
    "end-title": lang === "lv" ? "Lejupielādē lietotni." : "Download the app.",
    "end-sub": lang === "lv" ? "Meklē lietotni App Store vai Google Play" : "Search App Store or Google Play for",
    "end-name": lang === "lv" ? "„Latvia Weather”" : "“Latvia Weather”",
  }]));
  const rings = Object.fromEntries(ringBeats.map((b) => [`ring-${b.i}`, { en: b.ring, lv: b.ringLv ?? b.ring }]));

  const captionCss = vertical
    ? `#kicker { left: 120px; top: 296px; width: 768px; text-align: center; }
      .cap { left: 120px; top: 340px; width: 768px; height: 150px; justify-content: center; text-align: center; }
      .cap > span { font-size: 58px; line-height: 70px; }
      /* Keeps the captions readable where a zoomed phone slides under them. */
      #capfade { left: 0; top: 0; width: 1080px; height: 640px;
        background: linear-gradient(180deg, rgba(5, 11, 24, 0.94) 0%, rgba(5, 11, 24, 0.9) 70%, rgba(5, 11, 24, 0) 100%); }`
    : `#kicker { left: 150px; top: 330px; width: 900px; text-align: left; }
      .cap { left: 150px; top: 390px; width: 900px; height: 300px; justify-content: flex-start; text-align: left; align-items: flex-start; }
      .cap > span { font-size: 80px; line-height: 92px; }
      #capfade { left: 0; top: 0; width: 1130px; height: 1080px;
        background: linear-gradient(90deg, rgba(5, 11, 24, 0.9) 0%, rgba(5, 11, 24, 0.85) 80%, rgba(5, 11, 24, 0) 100%); }`;

  const tl = [];
  tl.push(`tl.set("#phone", ${JSON.stringify({ transformOrigin: "0 0", ...camera(fmt, { z: 1 }) })}, 0);`);
  for (const cam of ep.cams ?? []) {
    tl.push(`tl.to("#phone", ${JSON.stringify({ ...camera(fmt, cam), duration: cam.d ?? 0.9, ease: "power3.inOut" })}, ${cam.t});`);
  }
  const firstBeat = ep.beats.length ? ep.beats[0].t : 2;
  tl.push(`tl.to("#cap-hook > span", { opacity: 0, y: -16, duration: 0.2, ease: "power2.in" }, ${r1(firstBeat - 0.2)});`);
  ep.beats.forEach((b, i) => {
    tl.push(`tl.fromTo("#cap-${i} > span", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, ${b.t});`);
    if (i < ep.beats.length - 1 || b.t + b.d < ep.duration - 0.05) {
      tl.push(`tl.to("#cap-${i} > span", { opacity: 0, y: -16, duration: 0.2, ease: "power2.in" }, ${r1(b.t + b.d - 0.25)});`);
    }
  });
  for (const b of ringBeats) {
    const id = `#ring-${b.i}`;
    tl.push(`tl.set("#spot", { clipPath: hole("ring-${b.i}") }, ${b.t});`);
    tl.push(`tl.fromTo("#spot", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" }, ${b.t});`);
    tl.push(`tl.to("#spot", { opacity: 0, duration: 0.2, ease: "power2.in" }, ${r1(b.t + b.d - 0.25)});`);
    tl.push(`tl.fromTo("${id} > i", { opacity: 0 }, { opacity: 1, duration: 0.01 }, ${b.t});`);
    tl.push(`tl.fromTo("${id}", { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }, ${b.t});`);
    tl.push(`tl.to("${id}", { opacity: 0, duration: 0.2, ease: "power2.in" }, ${r1(b.t + b.d - 0.25)});`);
  }
  const d = ep.duration;
  if (ep.android) {
    const a = ep.android;
    tl.push(`tl.set("#android", ${JSON.stringify({ transformOrigin: "0 0", scale: fmt.phone.base })}, 0);`);
    tl.push(`tl.to("#phone", { opacity: 0, x: "-=60", duration: 0.35, ease: "power2.in" }, ${r1(a.start - 0.45)});`);
    tl.push(`tl.fromTo("#android", { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.45, ease: "power3.out" }, ${r1(a.start - 0.15)});`);
  }
  tl.push(`tl.to(["#phone", "#captions"${ep.android ? ', "#android"' : ""}], { opacity: 0, y: "-=40", duration: 0.3, ease: "power2.in" }, ${r1(d - 0.35)});`);
  tl.push(`tl.fromTo("#end-ground", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, ${d});`);
  tl.push(`tl.fromTo("#end-icon", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.8, ease: "expo.out" }, ${r1(d + 0.05)});`);
  [["#end-title", 0.4, 24], ["#end-sub", 0.6, 20], ["#end-name", 0.8, 20], ["#badge-apple", 1.05, 16], ["#badge-google", 1.15, 16]].forEach(([sel, dt, y]) => {
    tl.push(`tl.fromTo("${sel}", { opacity: 0, y: ${y} }, { opacity: 1, y: 0, duration: ${sel.startsWith("#badge") ? 0.5 : 0.6}, ease: "expo.out" }, ${r1(d + dt)});`);
  });

  // Touch indicators: a fingertip that taps ("from" only) or swipes ("from" → "to"), in footage px.
  const touchEls = (ep.gestures ?? []).map((g, i) =>
    `<div id="touch-${i}" class="touch clip" data-start="${g.t}" data-duration="${r1((g.d ?? 0.5) + 0.35)}" data-track-index="12" style="left:${Math.round(g.from[0] * S) - 34}px;top:${Math.round(g.from[1] * S) - 34}px"></div>`).join("\n          ");
  (ep.gestures ?? []).forEach((g, i) => {
    const d = g.d ?? 0.5;
    tl.push(`tl.fromTo("#touch-${i}", { opacity: 0, scale: 1.4 }, { opacity: 1, scale: 1, duration: 0.15, ease: "power2.out" }, ${g.t});`);
    if (g.to) {
      tl.push(`tl.to("#touch-${i}", { x: ${Math.round((g.to[0] - g.from[0]) * S)}, y: ${Math.round((g.to[1] - g.from[1]) * S)}, duration: ${d}, ease: "power2.inOut" }, ${r1(g.t + 0.12)});`);
    } else {
      tl.push(`tl.to("#touch-${i}", { scale: 0.85, duration: 0.12, yoyo: true, repeat: 1 }, ${r1(g.t + 0.15)});`);
    }
    tl.push(`tl.to("#touch-${i}", { opacity: 0, duration: 0.2 }, ${r1(g.t + d + 0.12)});`);
  });
  // Facebook, Instagram and X instead of the system share sheet.
  const so = ep.socials;
  const socialsEl = so
    ? `<div id="socials" class="clip" data-start="${so.t}" data-duration="${r1(d - so.t)}" data-track-index="14">
            ${SOCIALS.map(([k, name]) => `<div class="social" id="social-${k}"><img src="assets/social-${k}.svg" alt="" /><b>${name}</b></div>`).join("\n            ")}
          </div>`
    : "";
  if (so) {
    tl.push(`tl.fromTo("#socials", { opacity: 0, y: 220 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, ${so.t});`);
    SOCIALS.forEach(([k], i) => {
      tl.push(`tl.fromTo("#social-${k}", { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2)" }, ${r1(so.t + 0.25 + i * 0.15)});`);
      tl.push(`tl.to("#social-${k} img", { scale: 1.14, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.inOut" }, ${r1(so.t + 1.4 + i * 0.7)});`);
    });
  }
  const ringEls = ringBeats.map((b) =>
    `<div id="ring-${b.i}" class="ring clip" data-start="${b.t}" data-duration="${b.d}" data-track-index="8"><i></i></div>`).join("\n          ");
  const capEls = caps.map((c) =>
    `<p id="${c.id}" class="cap clip" data-start="${c.t}" data-duration="${c.id === "cap-hook" ? c.d : c.d}" data-track-index="11" data-track-kind="captions"><span>${esc(c.cap.en)}</span></p>`).join("\n        ");
  const bgSize = vertical ? "left: -60px; top: -540px; width: 1200px; height: 2607px;" : "left: 0; top: -1546px; width: 1920px; height: 4172px;";

  return `<!doctype html>
<!-- Generated by ../../build.mjs from ../../episodes/${ep.id}.json. Edit the config and rebuild. -->
<html lang="en" data-composition-variables='${JSON.stringify(variables(ep))}'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${fmt.w}, height=${fmt.h}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root { --ground: #050b18; --ink: #f8fafc; --accent: #7fb0ff; --ring: #ffd36b; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${fmt.w}px; height: ${fmt.h}px; overflow: hidden; background: var(--ground); }
      #root { position: relative; width: ${fmt.w}px; height: ${fmt.h}px; overflow: hidden; background: var(--ground);
        font-family: Inter, sans-serif; color: var(--ink); }

      /* Behind everything: the same app screen, blurred and dimmed, so the frame reads as "an app". */
      #backdrop { position: absolute; inset: 0; overflow: hidden; }
      #backdrop img, #backdrop video { position: absolute; ${bgSize} }
      #bg-shade { position: absolute; inset: 0;
        background: linear-gradient(180deg, rgba(5, 11, 24, 0.82) 0%, rgba(5, 11, 24, 0.55) 30%, rgba(5, 11, 24, 0.62) 70%, rgba(5, 11, 24, 0.9) 100%),
          radial-gradient(60% 30% at 50% 26%, rgba(71, 125, 216, 0.3) 0%, rgba(71, 125, 216, 0) 70%); }

      /* The phone: a 600×1304 screen (the footage's 1320×2868 at 0.4545) in a titanium frame. */
      #phone { position: absolute; left: ${fmt.phone.left}px; top: ${fmt.phone.top}px; width: 636px; height: 1340px;
        border-radius: 92px; padding: 18px;
        background: linear-gradient(145deg, #59606d 0%, #23272f 22%, #14171d 50%, #2b3038 78%, #5d6470 100%);
        box-shadow: 0 60px 140px rgba(0, 0, 0, 0.7), 0 0 0 2px rgba(255, 255, 255, 0.14), inset 0 0 0 2px rgba(255, 255, 255, 0.1); }
      .button { position: absolute; width: 8px; border-radius: 4px; background: linear-gradient(90deg, #3a3f48, #6a717d); }
      #btn-action { left: -6px; top: 236px; height: 64px; }
      #btn-up { left: -6px; top: 340px; height: 110px; }
      #btn-down { left: -6px; top: 470px; height: 110px; }
      #btn-power { right: -6px; top: 380px; height: 170px; }
      #screen { position: relative; width: 600px; height: 1304px; border-radius: 74px; overflow: hidden; background: #fff; }
      .layer { position: absolute; inset: 0; }
      .layer img, .layer video { position: absolute; left: 0; top: 0; width: 600px; height: 1304px; }
      /* A blurred copy of the screen covers everything but the part being called out. */
      #spot { opacity: 0; }
      #spot-shade { position: absolute; inset: 0; background: rgba(5, 11, 24, 0.28); }
      .ring { position: absolute; border: 4px solid var(--ring); border-radius: 16px; box-shadow: 0 0 24px rgba(255, 211, 107, 0.45); }
      .ring > i { display: block; width: 100%; height: 100%; }
      .touch { position: absolute; width: 68px; height: 68px; border-radius: 50%; opacity: 0;
        background: radial-gradient(circle, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.45) 60%, rgba(255, 255, 255, 0.15) 100%);
        box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.6), 0 6px 18px rgba(0, 0, 0, 0.35); }

      /* Social networks to share to: a card over the bottom of the screen. */
      #socials { position: absolute; left: 18px; top: 1072px; width: 564px; height: 214px; border-radius: 40px 40px 58px 58px; opacity: 0;
        background: #10141e; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5), inset 0 0 0 2px rgba(255, 255, 255, 0.1);
        display: flex; align-items: center; justify-content: space-evenly; padding: 0 8px; }
      .social { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .social img { width: 100px; height: 100px; display: block; }
      .social b { font-size: 22px; line-height: 28px; font-weight: 600; color: #e6ebf3; }

      /* Android: a flat black frame with a punch-hole camera around the Play Store screenshot (1080×2160). */
      #android { position: absolute; left: ${fmt.phone.left}px; top: ${fmt.phone.top + 52}px; width: 636px; height: 1236px;
        border-radius: 64px; padding: 18px; background: #0b0c0f; opacity: 0;
        box-shadow: 0 60px 140px rgba(0, 0, 0, 0.7), 0 0 0 3px #2c2f36, inset 0 0 0 2px rgba(255, 255, 255, 0.08); }
      #android-screen { position: relative; width: 600px; height: 1200px; border-radius: 48px; overflow: hidden; background: #1b2140; }
      #android-screen img { position: absolute; inset: 0; width: 600px; height: 1200px; }
      #android-cam { position: absolute; left: 289px; top: 16px; width: 22px; height: 22px; border-radius: 50%; background: #050608; }
      #capfade { position: absolute; }
      #kicker { position: absolute; font-size: 30px; line-height: 36px; font-weight: 700; letter-spacing: 0.08em;
        color: var(--accent); text-transform: uppercase; }
      .cap { position: absolute; display: flex; align-items: center; }
      .cap > span { display: block; font-weight: 700; letter-spacing: -0.03em; text-shadow: 0 4px 24px rgba(0, 0, 0, 0.5); opacity: 0; }
      #cap-hook > span { opacity: 1; }
      ${captionCss}

      /* End card, centred: the same ending as the daily forecast reels, plus the store badges. */
      #end-ground { position: absolute; inset: 0; opacity: 0;
        background: radial-gradient(42% 26% at 18% 26%, rgba(71, 125, 216, 0.4) 0%, rgba(71, 125, 216, 0) 70%),
          radial-gradient(34% 22% at 86% 72%, rgba(255, 196, 84, 0.16) 0%, rgba(255, 196, 84, 0) 72%),
          linear-gradient(180deg, #0b1630 0%, #081124 55%, #0a1220 100%); }
      #end-col { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
        text-align: center; padding: 0 72px ${vertical ? 40 : 20}px; }
      #end-icon { width: ${vertical ? 300 : 220}px; height: ${vertical ? 300 : 220}px; border-radius: ${vertical ? 68 : 50}px; opacity: 0; }
      #end-title { margin-top: ${vertical ? 56 : 36}px; font-size: 56px; font-weight: 700; line-height: 66px; letter-spacing: -0.02em; opacity: 0; }
      #end-sub { margin-top: ${vertical ? 30 : 18}px; font-size: 36px; font-weight: 600; line-height: 44px; color: #9aa9c2; opacity: 0; }
      #end-name { margin-top: ${vertical ? 22 : 12}px; font-size: 72px; font-weight: 800; line-height: 82px; letter-spacing: -0.02em; color: #5b8fef; opacity: 0; }
      #end-badges { margin-top: ${vertical ? 56 : 36}px; display: flex; align-items: center; justify-content: center; gap: 24px; }
      #end-badges img { height: 100px; width: auto; opacity: 0; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${fmt.w}" data-height="${fmt.h}">
      <div id="backdrop" style="z-index: 0" data-layout-allow-overflow>
            ${mediaLayer(ep, "bg", true, 0)}
${ep.android ? `<img id="bg-android" class="clip" data-start="${ep.android.start}" data-duration="${r1(ep.duration - ep.android.start)}" data-track-index="7" data-var-src="androidBlur" src="assets/android-en-blur.png" alt="" style="left: -60px; top: -200px; width: 1200px; height: 2400px;" />` : ""}
        <div id="bg-shade"></div>
      </div>

      <div id="phone" style="z-index: 1">
        <i id="btn-action" class="button"></i><i id="btn-up" class="button"></i><i id="btn-down" class="button"></i><i id="btn-power" class="button" data-layout-ignore></i>
        <div id="screen">
          <div id="sharp" class="layer">
            ${mediaLayer(ep, "screen", false, 2)}
          </div>
          <div id="spot" class="layer">
            ${mediaLayer(ep, "spot", true, 5)}
            <div id="spot-shade"></div>
          </div>
          ${ringEls}
          ${touchEls}
          ${socialsEl}
        </div>
      </div>

${ep.android ? `<div id="android" style="z-index: 1">
        <div id="android-screen">
          <img id="android-img" class="clip" data-start="${r1(ep.android.start - 0.2)}" data-duration="${r1(ep.duration - ep.android.start + 0.2)}" data-track-index="9" data-var-src="android" src="assets/android-en.png" alt="" />
          <i id="android-cam"></i>
        </div>
      </div>` : ""}

      <div id="captions" style="position: absolute; inset: 0; z-index: 2" data-layout-allow-overlap>
        <div id="capfade"></div>
        <p id="kicker" class="clip" data-start="0" data-duration="${d}" data-track-index="10" data-track-kind="graphics">${esc(copy.en.kicker)}</p>
        ${capEls}
      </div>

      <div id="end" class="clip" data-start="${d}" data-duration="${END}" data-track-index="12" data-track-kind="graphics" style="position: absolute; inset: 0; z-index: 3">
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

      <audio id="music" class="clip" data-start="0" data-duration="${total}" data-track-index="13" data-volume="0.8" src="assets/music.wav"></audio>
    </div>

    <script>
      const COPY = ${JSON.stringify(copy, null, 2).replace(/\n/g, "\n      ")};
      const RINGS = ${JSON.stringify(rings)};
      const vars = (window.__hyperframes && window.__hyperframes.getVariables && window.__hyperframes.getVariables()) || {};
      const lang = vars.lang === "lv" ? "lv" : "en";
      document.documentElement.lang = lang;
      for (const [id, text] of Object.entries(COPY[lang])) {
        const el = document.getElementById(id);
        if (el) (el.querySelector(":scope > span") || el).textContent = text;
      }
      // Rings arrive in footage pixels; the screen shows the footage at 600/1320.
      const S = 600 / 1320;
      const box = (id) => RINGS[id][lang].map((v) => Math.round(v * S));
      for (const id of Object.keys(RINGS)) {
        const [l, t, w, h] = box(id);
        Object.assign(document.getElementById(id).style, { left: l + "px", top: t + "px", width: w + "px", height: h + "px" });
      }
      // The blurred layer with a hole where the ring is.
      const hole = (id) => {
        const [l, t, w, h] = box(id);
        return \`path(evenodd, "M0 0H600V1304H0Z M\${l} \${t}H\${l + w}V\${t + h}H\${l}Z")\`;
      };

      const tl = gsap.timeline({ paused: true });
      ${tl.join("\n      ")}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
}

function writeProject(ep, format) {
  const dir = path.join(ROOT, ep.id, format);
  fs.mkdirSync(dir, { recursive: true });
  prepareAssets(ep, dir);
  fs.writeFileSync(path.join(dir, "index.html"), html(ep, format));
  fs.writeFileSync(path.join(dir, "rows.json"), JSON.stringify(rows(ep, format), null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({
    $schema: "https://hyperframes.heygen.com/schema/hyperframes.json",
    registry: "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry",
    paths: { blocks: "compositions", components: "compositions/components", assets: "assets" },
  }, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ id: `${ep.id}-${format}`, name: `${ep.id}-${format}` }, null, 2) + "\n");
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({
    name: `${ep.id}-${format}`, private: true, type: "module",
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
  console.error("usage: node build.mjs <episode-id>... | --all [--render]");
  process.exit(1);
}
for (const id of ids) {
  const ep = { id, ...JSON.parse(fs.readFileSync(path.join(ROOT, "episodes", `${id}.json`), "utf8")) };
  for (const format of Object.keys(FORMATS)) {
    const dir = writeProject(ep, format);
    console.log(`built ${path.relative(ROOT, dir)}`);
    if (render) {
      run("node", [CLI, "render", "--batch", "rows.json", "--output", "../../renders/{name}.mp4"], { cwd: dir });
      console.log(`rendered ${ep.id} ${format} (en, lv)`);
    }
  }
}
