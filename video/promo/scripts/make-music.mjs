/**
 * Generates the promo's background music as original, royalty-free WAVs.
 *
 *   node scripts/make-music.mjs                 # writes public/music.wav in the current style
 *   node scripts/make-music.mjs --all           # writes every style to out/music/ for auditioning
 *   node scripts/make-music.mjs pulse           # writes public/music.wav using that style
 *
 * Styles are deliberately neutral: suspended and quartal voicings (no thirds),
 * so nothing reads as either upbeat or melancholy — the picture carries the mood.
 */
import { mkdirSync, writeFileSync } from "node:fs";

const SAMPLE_RATE = 44100;
const DURATION = 27.5; // keep in sync with PROMO_DURATION (825 frames @30fps)

/** The style used for public/music.wav. */
const CURRENT_STYLE = "lift";

const note = (semitonesFromA4) => 440 * Math.pow(2, semitonesFromA4 / 12);

// ---------------------------------------------------------------- utilities

const makeBuffers = () => ({
  dry: new Float32Array(Math.floor(SAMPLE_RATE * DURATION)),
  wet: new Float32Array(Math.floor(SAMPLE_RATE * DURATION)),
});

const add = (buf, i, v) => {
  const idx = Math.floor(i);
  if (idx >= 0 && idx < buf.length) buf[idx] += v;
};

const makeNoise = (seed) => {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x3fffffff - 1;
  };
};

// ------------------------------------------------------------------- voices

/** Slow-swelling pad. Harmonics only — detuned copies would beat and unsettle. */
function pad(buf, startSec, freq, dur, level, attack = 1.2, release = 1.4) {
  const start = startSec * SAMPLE_RATE;
  for (let i = 0; i < dur * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    const env =
      Math.min(1, t / attack) * Math.max(0, Math.min(1, (dur - t) / release));
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.6 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.12 +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.05;
    add(buf, start + i, s * env * level);
  }
}

/** Short mallet/pluck: fast attack, exponential decay, a little inharmonicity. */
function mallet(dry, wet, startSec, freq, level, decay = 5, dur = 1.4) {
  const start = startSec * SAMPLE_RATE;
  for (let i = 0; i < dur * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * decay) * (1 - Math.exp(-t * 320));
    const s =
      Math.sin(2 * Math.PI * freq * t) +
      Math.sin(2 * Math.PI * freq * 4.02 * t) * 0.18 * Math.exp(-t * 12);
    const v = s * env * level;
    add(dry, start + i, v);
    add(wet, start + i, v);
  }
}

/** Felt piano: soft hammer, quick upper partials, long body. */
function piano(dry, wet, startSec, freq, level, dur = 3.4) {
  const start = startSec * SAMPLE_RATE;
  for (let i = 0; i < dur * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    const body = Math.exp(-t * 1.1) * (1 - Math.exp(-t * 140));
    const hammer = Math.exp(-t * 16) * (1 - Math.exp(-t * 500));
    const s =
      Math.sin(2 * Math.PI * freq * t) * body +
      Math.sin(2 * Math.PI * freq * 2 * t) * body * 0.2 +
      Math.sin(2 * Math.PI * freq * 3 * t) * hammer * 0.12;
    const v = s * level;
    add(dry, start + i, v);
    add(wet, start + i, v * 0.7);
  }
}

/** Glass/bell tone: struck, long ring, slight vibrato. */
function bell(dry, wet, startSec, freq, level, dur = 4) {
  const start = startSec * SAMPLE_RATE;
  for (let i = 0; i < dur * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 1.1) * (1 - Math.exp(-t * 200));
    const vib = 1 + 0.04 * Math.sin(2 * Math.PI * 4.8 * t);
    const s =
      Math.sin(2 * Math.PI * freq * t) +
      Math.sin(2 * Math.PI * freq * 2.76 * t) * 0.22 * Math.exp(-t * 3) +
      Math.sin(2 * Math.PI * freq * 5.4 * t) * 0.08 * Math.exp(-t * 6);
    const v = s * env * level * vib;
    add(dry, start + i, v);
    add(wet, start + i, v);
  }
}

function bass(buf, startSec, freq, level, dur = 1.8) {
  const start = startSec * SAMPLE_RATE;
  for (let i = 0; i < dur * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 1.9) * (1 - Math.exp(-t * 80));
    add(buf, start + i, Math.sin(2 * Math.PI * freq * t) * env * level);
  }
}

function shaker(buf, startSec, level, decay, rnd) {
  const start = startSec * SAMPLE_RATE;
  let hp = 0;
  let prev = 0;
  for (let i = 0; i < 0.12 * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    const n = rnd();
    hp = 0.88 * (hp + n - prev);
    prev = n;
    add(buf, start + i, hp * Math.exp(-t * decay) * level);
  }
}


/** Bright saw-ish pluck — the workhorse of an uplifting arpeggio. */
function pluck(dry, wet, startSec, freq, level, decay = 7, dur = 1.1) {
  const start = startSec * SAMPLE_RATE;
  for (let i = 0; i < dur * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * decay) * (1 - Math.exp(-t * 600));
    // Odd and even harmonics at 1/n keep it bright without being harsh.
    let s = 0;
    for (let h = 1; h <= 6; h++) {
      s += Math.sin(2 * Math.PI * freq * h * t) / h;
    }
    const v = s * env * level * 0.45;
    add(dry, start + i, v);
    add(wet, start + i, v * 0.8);
  }
}

/** Soft kick: a short pitch sweep, felt more than heard. */
function kick(buf, startSec, level) {
  const start = startSec * SAMPLE_RATE;
  let phase = 0;
  for (let i = 0; i < 0.35 * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 48 + 90 * Math.exp(-t * 26);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    add(buf, start + i, Math.sin(phase) * Math.exp(-t * 9) * level);
  }
}

/** Clap: three quick noise bursts, then a short tail. */
function clap(buf, startSec, level, rnd) {
  for (let n = 0; n < 3; n++) {
    const start = (startSec + n * 0.011) * SAMPLE_RATE;
    let hp = 0;
    let prev = 0;
    for (let i = 0; i < 0.18 * SAMPLE_RATE; i++) {
      const t = i / SAMPLE_RATE;
      const x = rnd();
      hp = 0.9 * (hp + x - prev);
      prev = x;
      add(buf, start + i, hp * Math.exp(-t * (n === 2 ? 22 : 90)) * level);
    }
  }
}

// ------------------------------------------------------------------- styles

/**
 * Every style writes into `dry` (and optionally `wet`, which gets echo taps),
 * and returns the echo tap length in seconds.
 */
const STYLES = {
  /** Sustained bed, no rhythm at all. The safest under voice or hard cuts. */
  air({ dry }) {
    // Csus2 → Fsus2 → Gsus4 → Csus2, thirds omitted throughout.
    const chords = [
      [-9, -4, 2, 7],
      [-16, -4, 0, 7],
      [-14, -2, 1, 5],
      [-9, -4, 2, 7],
    ];
    const span = DURATION / chords.length;
    chords.forEach((chord, i) => {
      chord.forEach((semi) => {
        pad(dry, i * span - (i ? 1.2 : 0), note(semi), span + 2.2, 0.085, 1.6, 1.8);
      });
    });
    return 0;
  },

  /** A quiet eighth-note pulse — motion without a beat you'd tap along to. */
  pulse({ dry, wet }) {
    const bpm = 96;
    const beat = 60 / bpm;
    const bar = beat * 4;
    const chords = [
      [-9, 2, 7],
      [-14, 1, 5],
      [-16, 0, 7],
      [-14, 2, 7],
    ];
    for (let b = 0; b * bar < DURATION; b++) {
      const chord = chords[b % chords.length];
      chord.forEach((semi) =>
        pad(dry, b * bar, note(semi), bar + 0.6, 0.05, 0.5, 0.8),
      );
      bass(dry, b * bar, note(chord[0] - 12), 0.11);
      for (let step = 0; step < 8; step++) {
        const t = b * bar + step * (beat / 2);
        if (t >= DURATION) break;
        const semi = chord[step % chord.length] + 12;
        mallet(dry, wet, t, note(semi), step % 2 ? 0.028 : 0.045, 9, 0.7);
      }
    }
    return beat / 2;
  },

  /** Felt piano, sparse and even — reads as calm and factual. */
  piano({ dry, wet }) {
    const step = 0.62;
    // A slowly rotating quartal figure; no resolution, so no emotional pull.
    const figure = [-9, -2, 3, 7, 3, -2];
    for (let i = 0; i * step < DURATION; i++) {
      const semi = figure[i % figure.length] + (i % 12 >= 6 ? -2 : 0);
      piano(dry, wet, i * step, note(semi), 0.075);
      if (i % 6 === 0) bass(dry, i * step, note(semi - 24), 0.09, 2.6);
    }
    return step * 1.5;
  },

  /** Mallet ostinato with a pad underneath — the product-demo default. */
  marimba({ dry, wet }) {
    const step = 0.3;
    const cells = [
      [-9, -2, 3, 7],
      [-11, -4, 1, 5],
    ];
    const rnd = makeNoise(4242);
    for (let i = 0; i * step < DURATION; i++) {
      const cell = cells[Math.floor(i / 16) % cells.length];
      const semi = cell[i % cell.length] + (i % 8 < 4 ? 12 : 0);
      mallet(dry, wet, i * step, note(semi), i % 4 === 0 ? 0.06 : 0.038, 7, 0.9);
      if (i % 4 === 2) shaker(dry, i * step, 0.02, 45, rnd);
      if (i % 16 === 0) {
        cell.forEach((s) => pad(dry, i * step, note(s - 12), 5.2, 0.045, 1, 1.4));
        bass(dry, i * step, note(cell[0] - 24), 0.1, 2.4);
      }
    }
    return step * 3;
  },


  // --- uplifting -------------------------------------------------------------
  // These use real major harmony (I–V–vi–IV and friends) and build in layers,
  // so the energy rises across the 27.5s instead of sitting flat.

  /** Bright plucked arpeggio over I–V–vi–IV, gains a beat as it goes. */
  lift({ dry, wet }) {
    const bpm = 116;
    const beat = 60 / bpm;
    const bar = beat * 4;
    const rnd = makeNoise(9001);
    // D – A – Bm – G, voiced high and open.
    const chords = [
      { root: -19, tones: [5, 9, 12, 17] },
      { root: -12, tones: [4, 7, 12, 16] },
      { root: -10, tones: [2, 5, 9, 14] },
      { root: -15, tones: [2, 7, 11, 14] },
    ];
    for (let b = 0; b * bar < DURATION; b++) {
      const chord = chords[b % chords.length];
      const t0 = b * bar;
      chord.tones.forEach((semi) =>
        pad(dry, t0, note(semi - 12), bar + 0.8, 0.045, 0.4, 0.9),
      );
      // 16th-note arpeggio from the first bar; it is the main hook.
      for (let step = 0; step < 16; step++) {
        const t = t0 + step * (beat / 4);
        if (t >= DURATION) break;
        const semi = chord.tones[step % chord.tones.length] + (step >= 8 ? 12 : 0);
        pluck(dry, wet, t, note(semi), step % 4 === 0 ? 0.05 : 0.032, 11, 0.6);
      }
      if (b >= 1) {
        for (let beatIndex = 0; beatIndex < 4; beatIndex++) {
          bass(dry, t0 + beatIndex * beat, note(chord.root), 0.1, beat * 1.1);
        }
      }
      if (b >= 2) {
        for (let beatIndex = 0; beatIndex < 4; beatIndex++) {
          kick(dry, t0 + beatIndex * beat, 0.16);
          if (beatIndex % 2 === 1) clap(dry, t0 + beatIndex * beat, 0.05, rnd);
          shaker(dry, t0 + beatIndex * beat + beat / 2, 0.022, 50, rnd);
        }
      }
      if (b >= 4) bell(dry, wet, t0, note(chord.tones[3] + 12), 0.038, 2.6);
    }
    return beat * 0.75;
  },

  /** Slow swell that opens up — bells climbing over widening pads. */
  sunrise({ dry, wet }) {
    const bpm = 100;
    const beat = 60 / bpm;
    const bar = beat * 4;
    const rnd = makeNoise(3117);
    // G – D – Em – C: same lift, gentler delivery.
    const chords = [
      { root: -14, tones: [2, 7, 11, 14] },
      { root: -19, tones: [2, 6, 9, 14] },
      { root: -17, tones: [4, 7, 11, 16] },
      { root: -21, tones: [4, 7, 12, 16] },
    ];
    for (let b = 0; b * bar < DURATION; b++) {
      const chord = chords[b % chords.length];
      const t0 = b * bar;
      chord.tones.forEach((semi, i) => {
        pad(dry, t0, note(semi - 12), bar + 1.6, 0.05 + b * 0.004, 0.9, 1.5);
        if (b >= 2) pad(dry, t0, note(semi), bar + 1.6, 0.022, 1.2, 1.5);
        void i;
      });
      bass(dry, t0, note(chord.root), 0.1, 2.4);
      // The bell line climbs a step each bar, which is what sells the lift.
      const climb = [0, 1, 2, 3][b % 4];
      bell(dry, wet, t0 + beat, note(chord.tones[climb] + 12), 0.045, 3.4);
      if (b >= 3) {
        bell(dry, wet, t0 + beat * 2.5, note(chord.tones[(climb + 2) % 4] + 12), 0.03, 2.6);
        for (let step = 0; step < 4; step++) {
          shaker(dry, t0 + step * beat + beat / 2, 0.018, 44, rnd);
        }
      }
    }
    return beat * 0.75;
  },

  /** Light and springy: off-beat bass, claps, plucks that skip along. */
  bounce({ dry, wet }) {
    const bpm = 120;
    const beat = 60 / bpm;
    const bar = beat * 4;
    const rnd = makeNoise(5150);
    // E – B – C#m – A.
    const chords = [
      { root: -17, tones: [4, 8, 11, 16] },
      { root: -10, tones: [3, 6, 11, 15] },
      { root: -21, tones: [4, 8, 13, 16] },
      { root: -12, tones: [4, 9, 13, 16] },
    ];
    for (let b = 0; b * bar < DURATION; b++) {
      const chord = chords[b % chords.length];
      const t0 = b * bar;
      chord.tones.forEach((semi) =>
        pad(dry, t0, note(semi - 12), bar + 0.5, 0.032, 0.3, 0.7),
      );
      for (let step = 0; step < 8; step++) {
        const t = t0 + step * (beat / 2);
        if (t >= DURATION) break;
        // Bass on the off-beats is what makes it bounce.
        if (step % 2 === 1) bass(dry, t, note(chord.root), 0.095, beat * 0.8);
        else if (b >= 1) kick(dry, t, 0.14);
        const semi = chord.tones[(step * 2) % chord.tones.length] + (step % 3 === 0 ? 12 : 0);
        pluck(dry, wet, t, note(semi), step % 2 ? 0.042 : 0.026, 13, 0.5);
        shaker(dry, t + beat / 4, 0.016, 55, rnd);
      }
      if (b >= 2) {
        clap(dry, t0 + beat, 0.055, rnd);
        clap(dry, t0 + beat * 3, 0.055, rnd);
      }
    }
    return beat * 0.75;
  },

  /** Broad and cinematic: octave chord stabs under a simple bell theme. */
  anthem({ dry, wet }) {
    const bpm = 104;
    const beat = 60 / bpm;
    const bar = beat * 4;
    const rnd = makeNoise(7777);
    // F – C – G – Am, the widescreen turnaround.
    const chords = [
      { root: -16, tones: [0, 5, 9, 12] },
      { root: -21, tones: [0, 4, 7, 12] },
      { root: -14, tones: [2, 7, 11, 14] },
      { root: -12, tones: [0, 4, 9, 12] },
    ];
    const theme = [0, 2, 3, 2, 1, 3, 2, 0];
    for (let b = 0; b * bar < DURATION; b++) {
      const chord = chords[b % chords.length];
      const t0 = b * bar;
      chord.tones.forEach((semi) => {
        pad(dry, t0, note(semi - 12), bar + 1.2, 0.05, 0.5, 1.2);
        if (b >= 2) pad(dry, t0, note(semi - 24), bar + 1.2, 0.03, 0.5, 1.2);
      });
      bass(dry, t0, note(chord.root), 0.12, 2.2);
      bass(dry, t0 + beat * 2.5, note(chord.root + 7), 0.07, 1.2);
      // Stabs on 1 and the "and of 2" give it the anthem push.
      for (const offset of [0, beat * 1.5]) {
        chord.tones.forEach((semi) =>
          pluck(dry, wet, t0 + offset, note(semi), 0.028, 5, 1.2),
        );
      }
      if (b >= 1) {
        kick(dry, t0, 0.18);
        kick(dry, t0 + beat * 2, 0.16);
        clap(dry, t0 + beat, 0.06, rnd);
        clap(dry, t0 + beat * 3, 0.06, rnd);
      }
      bell(dry, wet, t0 + beat, note(chord.tones[theme[b % theme.length]] + 12), 0.05, 3);
    }
    return beat * 0.75;
  },

  /** Glass tones over a low drone — airy, weightless, no pulse. */
  glass({ dry, wet }) {
    pad(dry, 0, note(-21), DURATION, 0.055, 2.5, 3);
    pad(dry, 0, note(-14), DURATION, 0.04, 3, 3);
    const hits = [
      [0.4, 7],
      [2.1, 12],
      [4.0, 14],
      [6.2, 9],
      [8.0, 16],
      [10.3, 12],
      [12.1, 19],
      [14.4, 14],
      [16.2, 9],
      [18.0, 16],
      [20.1, 12],
      [22.3, 7],
      [24.0, 14],
    ];
    for (const [t, semi] of hits) bell(dry, wet, t, note(semi), 0.05);
    return 0.75;
  },
};

// ------------------------------------------------------------------- render

function render(styleName) {
  const style = STYLES[styleName];
  if (!style) {
    throw new Error(
      `unknown style "${styleName}" — try ${Object.keys(STYLES).join(", ")}`,
    );
  }

  const buffers = makeBuffers();
  const tapSeconds = style(buffers);
  const { dry, wet } = buffers;
  const total = dry.length;

  if (tapSeconds > 0) {
    const tap = Math.floor(tapSeconds * SAMPLE_RATE);
    for (let i = 0; i < total; i++) {
      if (i - tap >= 0) dry[i] += wet[i - tap] * 0.24;
      if (i - tap * 2 >= 0) dry[i] += wet[i - tap * 2] * 0.1;
    }
  }

  // Warm lowpass, fades, soft clip, normalise.
  let lp = 0;
  const a = 1 - Math.exp((-2 * Math.PI * 5000) / SAMPLE_RATE);
  for (let i = 0; i < total; i++) {
    lp += a * (dry[i] - lp);
    dry[i] = lp;
  }

  let peak = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const fade = Math.min(1, t / 1.2) * Math.max(0, Math.min(1, (DURATION - t) / 2.4));
    dry[i] = Math.tanh(dry[i] * 1.3 * fade);
    peak = Math.max(peak, Math.abs(dry[i]));
  }
  const gain = peak > 0 ? 0.75 / peak : 1;

  const dataSize = total * 4;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < total; i++) {
    const l = Math.max(-1, Math.min(1, dry[i] * gain));
    // Small inter-channel delay widens the image without smearing the low end.
    const r = Math.max(-1, Math.min(1, (dry[Math.max(0, i - 170)] ?? 0) * gain));
    buffer.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buffer.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  return buffer;
}

const arg = process.argv[2];

if (arg === "--all") {
  mkdirSync(new URL("../out/music/", import.meta.url), { recursive: true });
  for (const name of Object.keys(STYLES)) {
    const out = new URL(`../out/music/${name}.wav`, import.meta.url);
    writeFileSync(out, render(name));
    console.log(`Wrote ${out.pathname}`);
  }
} else {
  const style = arg ?? CURRENT_STYLE;
  const out = new URL("../public/music.wav", import.meta.url);
  writeFileSync(out, render(style));
  console.log(`Wrote ${out.pathname} (${DURATION}s, style: ${style})`);
}
