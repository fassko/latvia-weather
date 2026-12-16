#!/usr/bin/env node
// Turns the calendar and copy in SOCIAL.md into posts.json, the schedule the n8n workflow
// "Latvia Weather feature series" publishes from, and stages everything it needs for the Raspberry Pi:
//
//   node schedule.mjs            # write posts.json and covers/<id>.jpg
//   node schedule.mjs --deploy   # also copy posts.json, the cuts, the covers and n8n/*.js to the Pi
//
// The Pi keeps them in ~/n8n/tmp/feature-series/ (/home/node/tmp/feature-series/ inside the n8n container).
// Edit SOCIAL.md, not posts.json; then run with --deploy again.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PI = "raspberry.local";
const PI_DIR = "n8n/tmp/feature-series";
const MONTHS = { Dec: 12, Jan: 1, Feb: 2 };

const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")}\n${r.stderr}`);
  return r.stdout.toString();
};

const md = fs.readFileSync(path.join(ROOT, "SOCIAL.md"), "utf8");
const episodes = fs.readdirSync(path.join(ROOT, "episodes")).map((f) => f.replace(/\.json$/, ""));

// Latvian cuts for Instagram, Facebook, TikTok and X; the English 16:9 explainer for LinkedIn.
const CUTS = ["lv-vertical", "lv-promo-vertical", "lv-promo-feed", "en-wide"];
const posts = [];
for (const block of md.split(/^### /m).slice(1)) {
  const head = block.split("\n")[0];
  const m = head.match(/^(\d+) · (\d\d) (.+?) — (.+)$/);
  if (!m) continue;
  const [, n, num, title, when] = m;
  // Radar has no config until its footage is recorded; its id is fixed by the numbering.
  const id = episodes.find((e) => e.startsWith(`${num}-`)) ?? `${num}-${title.toLowerCase().replace(/^map: /, "map-").replace(/[^a-z0-9]+/g, "-")}`;
  // "Tue 1 Dec" → 2026-12-01; "first wet day from Sat 9 Jan" has no fixed date and is posted by hand.
  const d = when.match(/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d+) (Dec|Jan|Feb)$/);
  const date = d
    ? `${MONTHS[d[2]] === 12 ? 2026 : 2027}-${String(MONTHS[d[2]]).padStart(2, "0")}-${d[1].padStart(2, "0")}`
    : null;
  const section = (label) => {
    const re = new RegExp(`^\\*\\*${label}\\*\\*\\n([\\s\\S]*?)(?=\\n\\n|\\n\\*\\*|(?![\\s\\S]))`, "m");
    return block.match(re)?.[1].trim() ?? null;
  };
  const caption = section("LV(?: \\(IG / FB / TikTok\\))?");
  const x = section("LV \\(X\\)");
  const en = section("EN");
  if (!caption || !x || !en) throw new Error(`post ${n}: missing LV, LV (X) or EN copy`);
  posts.push({ n: Number(n), id, title, date, manual: !date, caption, x, en });
}

for (const p of posts) {
  p.ready = CUTS.every((cut) => fs.existsSync(path.join(ROOT, "renders", `${p.id}-${cut}.mp4`)));
  if (p.x.length > 280) throw new Error(`post ${p.n}: X copy is ${p.x.length} characters`);
}
fs.writeFileSync(path.join(ROOT, "posts.json"), JSON.stringify({ timezone: "Europe/Riga", posts }, null, 2) + "\n");

// Cover: the first frame, where the hook line sits.
fs.mkdirSync(path.join(ROOT, "covers"), { recursive: true });
for (const p of posts.filter((p) => p.ready)) {
  const src = path.join(ROOT, "renders", `${p.id}-lv-vertical.mp4`);
  const out = path.join(ROOT, "covers", `${p.id}.jpg`);
  if (!fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(src).mtimeMs) {
    run("ffmpeg", ["-loglevel", "error", "-y", "-ss", "0.5", "-i", src, "-frames:v", "1", "-q:v", "3", out]);
  }
  // YouTube thumbnail: the same moment of the English 16:9 explainer.
  const wide = path.join(ROOT, "renders", `${p.id}-en-wide.mp4`);
  const wideOut = path.join(ROOT, "covers", `${p.id}-en-wide.jpg`);
  if (!fs.existsSync(wideOut) || fs.statSync(wideOut).mtimeMs < fs.statSync(wide).mtimeMs) {
    run("ffmpeg", ["-loglevel", "error", "-y", "-ss", "0.5", "-i", wide, "-frames:v", "1", "-q:v", "3", wideOut]);
  }
}
// Stills for the image posts, taken at the hook and one per caption beat, unless the episode config lists its own
// times in "stills":
//   en-<k>  LinkedIn: the English 16:9 explainer as it is (1920×1080);
//   ig-<k>  Instagram: the Latvian vertical explainer at 1080×1350 (4:5, Instagram's feed size);
//   fb-<k>  Facebook feed: the same at 1440×1800 (4:5, Meta's recommended feed size).
// For 4:5 the caption and phone part of the 9:16 frame fills the height, with a blurred copy behind the sides.
const portrait = (w, h) =>
  `[0]crop=1080:1650:0:250,split[a][b];[b]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},` +
  `boxblur=40:2,eq=brightness=-0.04[bg];[a]scale=-2:${h}[fg];[bg][fg]overlay=(W-w)/2:0`;
const STILLS = [
  { name: "en", src: "en-wide", filter: null },
  { name: "ig", src: "lv-vertical", filter: portrait(1080, 1350) },
  { name: "fb", src: "lv-vertical", filter: portrait(1440, 1800) },
];
fs.mkdirSync(path.join(ROOT, "stills"), { recursive: true });
for (const p of posts.filter((p) => p.ready)) {
  const ep = JSON.parse(fs.readFileSync(path.join(ROOT, "episodes", `${p.id}.json`), "utf8"));
  const times = ep.stills ?? [0.5, ...ep.beats.map((b) => +(b.t + b.d * 0.7).toFixed(2))];
  p.stills = times.length;
  for (const set of STILLS) {
    const src = path.join(ROOT, "renders", `${p.id}-${set.src}.mp4`);
    times.forEach((t, k) => {
      const out = path.join(ROOT, "stills", `${p.id}-${set.name}-${k + 1}.jpg`);
      const filter = set.filter ? ["-filter_complex", set.filter] : [];
      run("ffmpeg", ["-loglevel", "error", "-y", "-ss", String(t), "-i", src, "-frames:v", "1", ...filter, "-q:v", "2", out]);
    });
  }
}
fs.writeFileSync(path.join(ROOT, "posts.json"), JSON.stringify({ timezone: "Europe/Riga", posts }, null, 2) + "\n");
for (const p of posts) {
  console.log(`${String(p.n).padStart(2)} ${p.date ?? "manual    "} ${p.id} ${p.ready ? "" : "(not rendered)"}`);
}

if (process.argv.includes("--deploy")) {
  run("ssh", [PI, `mkdir -p ${PI_DIR}/renders ${PI_DIR}/covers ${PI_DIR}/stills`]);
  const files = posts.filter((p) => p.ready).flatMap((p) =>
    CUTS.map((cut) => `renders/${p.id}-${cut}.mp4`));
  run("rsync", ["-a", "--relative", ...files.map((f) => `./${f}`), `${PI}:${PI_DIR}/`], { cwd: ROOT });
  run("rsync", ["-a", path.join(ROOT, "covers") + "/", `${PI}:${PI_DIR}/covers/`]);
  run("rsync", ["-a", "--delete", path.join(ROOT, "stills") + "/", `${PI}:${PI_DIR}/stills/`]);
  run("rsync", ["-a", path.join(ROOT, "posts.json"), ...fs.readdirSync(path.join(ROOT, "n8n")).map((f) => path.join(ROOT, "n8n", f)), `${PI}:${PI_DIR}/`]);
  console.log(`deployed ${files.length} videos, covers and posts.json to ${PI}:~/${PI_DIR}`);
}
