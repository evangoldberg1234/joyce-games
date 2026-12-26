/* Tactile Web Audio synthesizer for ColorKu.
   Never autoplays: AudioContext is created/resumed only inside user interaction. */

const MUTE_KEY = "jw-colorku-muted";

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

export function setMuted(next) {
  muted = !!next;
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch (_) {}
  return muted;
}

export function toggleMuted() {
  return setMuted(!muted);
}

/* Soft wooden tap when selecting a dimple */
export function playSelect() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(320, t);
  osc.frequency.exponentialRampToValueAtTime(190, t + 0.045);
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.06);
}

/* Glossy glass-marble clink into a wooden dimple */
export function playPlace(ballId = 1, isNote = false) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66];
  const base = scale[(Math.max(1, ballId) - 1) % scale.length];

  // Glass click harmonic
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(isNote ? base * 1.5 : base, t);
  osc.frequency.exponentialRampToValueAtTime((isNote ? base * 1.5 : base) * 1.04, t + 0.03);
  gain.gain.setValueAtTime(isNote ? 0.05 : 0.11, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + (isNote ? 0.08 : 0.17));
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.18);

  if (!isNote) {
    // Subtle warm wood knock underneath
    const wood = c.createOscillator();
    const wGain = c.createGain();
    wood.type = "triangle";
    wood.frequency.setValueAtTime(210, t);
    wood.frequency.exponentialRampToValueAtTime(95, t + 0.05);
    wGain.gain.setValueAtTime(0.09, t);
    wGain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    wood.connect(wGain);
    wGain.connect(c.destination);
    wood.start(t);
    wood.stop(t + 0.065);
  }
}

/* Soft double-thud for conflict warning */
export function playClash() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  [210, 172].forEach((freq, idx) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    const start = t + idx * 0.075;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.85, start + 0.07);
    gain.gain.setValueAtTime(0.09, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + 0.09);
  });
}

/* Soft pluck for erasing a marble */
export function playErase() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(420, t);
  osc.frequency.exponentialRampToValueAtTime(220, t + 0.08);
  gain.gain.setValueAtTime(0.07, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + 0.1);
}

/* Sparkly hint chime */
export function playHint() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  [659.25, 880, 1318.5].forEach((freq, idx) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    const start = t + idx * 0.065;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + 0.26);
  });
}

/* Joyful celebratory marble arpeggio on win */
export function playWin() {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
  notes.forEach((freq, idx) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    const start = t + idx * 0.075;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.1, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  });
}
