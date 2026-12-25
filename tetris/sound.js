/* Web Audio synthesizer for Math Tetris.
   Zero external audio files; crisp tactile arcade sounds with mute toggle. */
(function (root) {
  "use strict";

  var MUTE_KEY = "joyce-math-tetris-muted";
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
      try { ctx.resume(); } catch (err) { /* ignore */ }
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
    gain.gain.linearRampToValueAtTime(vol == null ? 0.12 : vol, t0 + Math.min(0.01, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  }

  function seq(list, type, vol) {
    var t = 0;
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      tone(n.f, n.end || n.f, n.d, n.t || type || "triangle", n.v == null ? vol : n.v, t);
      t += n.gap != null ? n.gap : n.d;
    }
  }

  root.MathTetrisAudio = {
    unlock: function () { ensureContext(); },
    isMuted: function () { return !!muted; },
    toggleMute: function () {
      muted = !muted;
      try { if (root.localStorage) root.localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (err) { /* ignore */ }
      return muted;
    },
    move: function () { tone(240, 260, 0.04, "triangle", 0.05, 0); },
    rotate: function () { tone(420, 560, 0.06, "triangle", 0.07, 0); },
    softDrop: function () { tone(190, 160, 0.03, "sine", 0.04, 0); },
    hardDrop: function () {
      tone(170, 68, 0.11, "triangle", 0.14, 0);
      tone(90, 50, 0.08, "square", 0.05, 0.01);
    },
    lock: function () { tone(150, 105, 0.05, "triangle", 0.07, 0); },
    hold: function () {
      tone(392, 523, 0.06, "sine", 0.07, 0);
      tone(523, 659, 0.07, "sine", 0.06, 0.04);
    },
    lineClear: function (count) {
      if (count >= 4) {
        seq([
          { f: 523, d: 0.07 }, { f: 659, d: 0.07 }, { f: 784, d: 0.07 },
          { f: 1047, d: 0.11 }, { f: 1319, d: 0.24 }
        ], "triangle", 0.12);
      } else if (count === 3) {
        seq([{ f: 523, d: 0.07 }, { f: 659, d: 0.07 }, { f: 988, d: 0.16 }], "triangle", 0.11);
      } else if (count === 2) {
        seq([{ f: 494, d: 0.07 }, { f: 740, d: 0.14 }], "triangle", 0.1);
      } else {
        seq([{ f: 440, d: 0.06 }, { f: 659, d: 0.12 }], "triangle", 0.09);
      }
    },
    roundBreak: function () {
      seq([
        { f: 523, d: 0.08 }, { f: 659, d: 0.08 }, { f: 784, d: 0.08 }, { f: 1047, d: 0.2 }
      ], "triangle", 0.12);
    },
    correct: function () {
      seq([
        { f: 587, d: 0.07 }, { f: 784, d: 0.07 }, { f: 1047, d: 0.18 }
      ], "triangle", 0.12);
    },
    wrong: function () {
      seq([
        { f: 280, end: 220, d: 0.12 }, { f: 220, end: 170, d: 0.18 }
      ], "triangle", 0.1);
    },
    gameOver: function () {
      seq([
        { f: 440, d: 0.12 }, { f: 392, d: 0.12 }, { f: 349, d: 0.12 }, { f: 262, d: 0.28 }
      ], "triangle", 0.11);
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
