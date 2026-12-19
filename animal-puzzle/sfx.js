/* Tactile wooden marimba & woodland chime Web Audio synthesizer for Animal Puzzle.
   Never autoplays: AudioContext is created/resumed only on explicit user interaction. */

const MUTE_KEY = "jw-animal-muted";

let ctx = null;
let muted = false;

try {
  muted = localStorage.getItem(MUTE_KEY) === "1";
} catch (_) {
  muted = false;
}

function ensureCtx() {
  if (muted) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) {
    try {
      ctx = new AudioCtx();
    } catch (_) {
      return null;
    }
  }
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch (_) {}
  return muted;
}

function playMarimbaNote(c, freq, startOffset, duration, vol = 0.1) {
  const t = c.currentTime + startOffset;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export function playTap() {
  const c = ensureCtx();
  if (!c) return;
  playMarimbaNote(c, 360, 0, 0.06, 0.07);
}

export function playTile(index = 0) {
  const c = ensureCtx();
  if (!c) return;
  const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  const f = pentatonic[Math.abs(index) % pentatonic.length];
  playMarimbaNote(c, f, 0, 0.14, 0.11);
  playMarimbaNote(c, f * 2, 0, 0.07, 0.035);
}

export function playErase() {
  const c = ensureCtx();
  if (!c) return;
  playMarimbaNote(c, 310, 0, 0.08, 0.07);
}

export function playClash() {
  const c = ensureCtx();
  if (!c) return;
  playMarimbaNote(c, 215, 0, 0.09, 0.09);
  playMarimbaNote(c, 175, 0.075, 0.11, 0.09);
}

export function playUnitDone() {
  const c = ensureCtx();
  if (!c) return;
  [523.25, 659.25, 783.99].forEach((f, i) => playMarimbaNote(c, f, i * 0.055, 0.22, 0.095));
}

export function playWordDone() {
  const c = ensureCtx();
  if (!c) return;
  [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => playMarimbaNote(c, f, i * 0.065, 0.28, 0.11));
}

export function playHint() {
  const c = ensureCtx();
  if (!c) return;
  [659.25, 987.77, 1318.51].forEach((f, i) => playMarimbaNote(c, f, i * 0.06, 0.25, 0.085));
}

export function playWin() {
  const c = ensureCtx();
  if (!c) return;
  const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
  fanfare.forEach((f, i) => playMarimbaNote(c, f, i * 0.075, 0.34, 0.11));
}
