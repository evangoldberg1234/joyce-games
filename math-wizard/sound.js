/* Web Audio synthesizer for Math Wizard Bros.
   Zero external audio files; bright whimsical wizard sound effects with mute toggle. */
(function (root) {
  "use strict";

  var MUTE_KEY = "joyce-math-wizard-muted";
  var ctx = null;
  var muted = false;

  try {
    muted = root.localStorage && root.localStorage.getItem(MUTE_KEY) === "1";
  } catch (err) {
    muted = false;
  }

  function ensureContext() {
    if (muted) return null;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
      } catch (err) {
        return null;
      }
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try {
        ctx.resume();
      } catch (err) {
        /* Safari resumes on the next user gesture. */
      }
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    var ac = ensureContext();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var t1 = t0 + dur;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t1);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol == null ? 0.14 : vol, t0 + Math.min(0.012, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  }

  function notes(list, type, vol) {
    var t = 0;
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.f > 0) {
        tone(n.f, n.end || n.f, n.d, n.t || type || "triangle", n.v == null ? (vol || 0.12) : n.v, t);
      }
      t += n.gap != null ? n.gap : n.d;
    }
  }

  root.MathWizardAudio = {
    isMuted: function () { return !!muted; },
    setMuted: function (next) {
      muted = !!next;
      try { if (root.localStorage) root.localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (err) { /* ignore */ }
      return muted;
    },
    toggleMute: function () {
      return this.setMuted(!muted);
    },
    unlock: function () { ensureContext(); },
    jump: function (isBig) {
      if (isBig) {
        tone(250, 640, 0.16, "square", 0.055, 0);
        tone(340, 760, 0.12, "triangle", 0.08, 0.02);
      } else {
        tone(320, 740, 0.15, "square", 0.05, 0);
      }
    },
    bounce: function () {
      tone(240, 920, 0.24, "sine", 0.14, 0);
      tone(480, 1120, 0.2, "triangle", 0.09, 0.04);
    },
    rune: function () {
      tone(988, 1175, 0.06, "triangle", 0.08, 0);
      tone(1319, 1568, 0.16, "sine", 0.09, 0.05);
    },
    bump: function () { tone(160, 85, 0.09, "triangle", 0.14, 0); },
    breakBlock: function () {
      tone(280, 95, 0.08, "sawtooth", 0.075, 0);
      tone(190, 70, 0.1, "square", 0.055, 0.04);
      tone(360, 120, 0.07, "triangle", 0.07, 0.06);
    },
    powerupAppear: function () {
      notes([
        { f: 392, d: 0.06 }, { f: 494, d: 0.06 }, { f: 587, d: 0.06 },
        { f: 659, d: 0.06 }, { f: 784, d: 0.12 }
      ], "triangle", 0.09);
    },
    powerup: function () {
      notes([
        { f: 523, d: 0.07 }, { f: 659, d: 0.07 }, { f: 784, d: 0.07 },
        { f: 1047, d: 0.1 }, { f: 784, d: 0.06 }, { f: 1047, d: 0.18 }
      ], "triangle", 0.11);
    },
    oneUp: function () {
      notes([
        { f: 659, d: 0.07 }, { f: 784, d: 0.07 }, { f: 1319, d: 0.07 },
        { f: 1047, d: 0.07 }, { f: 1175, d: 0.07 }, { f: 1568, d: 0.18 }
      ], "triangle", 0.12);
    },
    stomp: function () {
      tone(280, 620, 0.08, "triangle", 0.14, 0);
      tone(420, 190, 0.09, "sine", 0.1, 0.04);
    },
    kick: function () { tone(180, 460, 0.09, "square", 0.065, 0); },
    spark: function () {
      tone(760, 1180, 0.08, "sine", 0.08, 0);
      tone(540, 880, 0.07, "triangle", 0.06, 0.02);
    },
    pipe: function () {
      notes([
        { f: 520, end: 360, d: 0.08 },
        { f: 420, end: 260, d: 0.08 },
        { f: 320, end: 180, d: 0.12 }
      ], "square", 0.05);
    },
    checkpoint: function () {
      notes([
        { f: 587, d: 0.08 }, { f: 880, d: 0.08 }, { f: 1175, d: 0.22 }
      ], "triangle", 0.11);
    },
    spriteRescue: function () {
      tone(660, 990, 0.1, "sine", 0.11, 0);
      tone(880, 1175, 0.09, "triangle", 0.09, 0.09);
      tone(1047, 1568, 0.18, "triangle", 0.11, 0.19);
    },
    hurt: function () {
      notes([
        { f: 520, end: 360, d: 0.1 },
        { f: 360, end: 210, d: 0.16 }
      ], "triangle", 0.12);
    },
    bossHit: function () {
      tone(190, 90, 0.16, "sawtooth", 0.09, 0);
      tone(330, 150, 0.12, "triangle", 0.09, 0.03);
    },
    bridgeDrop: function () {
      notes([
        { f: 220, end: 120, d: 0.12, t: "sawtooth", v: 0.07 },
        { f: 180, end: 95, d: 0.14, t: "sawtooth", v: 0.07 },
        { f: 140, end: 70, d: 0.22, t: "sawtooth", v: 0.07 }
      ]);
    },
    flagpole: function () {
      notes([
        { f: 392, d: 0.08 }, { f: 523, d: 0.08 }, { f: 659, d: 0.08 },
        { f: 784, d: 0.08 }, { f: 1047, d: 0.12 }, { f: 784, d: 0.08 },
        { f: 1047, d: 0.08 }, { f: 1319, d: 0.34 }
      ], "triangle", 0.11);
    },
    bossDefeat: function () {
      notes([
        { f: 523, d: 0.09 }, { f: 659, d: 0.09 }, { f: 784, d: 0.09 },
        { f: 1047, d: 0.12 }, { f: 988, d: 0.09 }, { f: 1047, d: 0.12 },
        { f: 1319, d: 0.14 }, { f: 1568, d: 0.42 }
      ], "triangle", 0.12);
    },
    levelFail: function () {
      notes([
        { f: 494, d: 0.12 }, { f: 440, d: 0.12 },
        { f: 392, d: 0.14 }, { f: 330, d: 0.26 }
      ], "triangle", 0.11);
    },
    correct: function () {
      notes([
        { f: 587, d: 0.07 }, { f: 784, d: 0.07 }, { f: 1047, d: 0.2 }
      ], "triangle", 0.12);
    },
    wrong: function () {
      notes([
        { f: 280, end: 220, d: 0.12 }, { f: 220, end: 170, d: 0.18 }
      ], "triangle", 0.1);
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
