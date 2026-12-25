/* Gesture-only Web Audio effects for Bernie's Loader to Excavator.
   NEVER autoplays audio or voice prompts. Every sound runs strictly inside a user tap/gesture. */
(function (root) {
  "use strict";

  var ctx = null;
  var unlocked = false;

  function getCtx() {
    if (!unlocked) return null;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); } catch (err) { return null; }
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try { ctx.resume(); } catch (err) { /* ignore */ }
    }
    return ctx;
  }

  function unlock() {
    unlocked = true;
    getCtx();
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    var ac = getCtx();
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
    gain.gain.linearRampToValueAtTime(vol == null ? 0.14 : vol, t0 + Math.min(0.015, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t1 + 0.03);
  }

  function noiseBurst(dur, freq, vol, delay) {
    var ac = getCtx();
    if (!ac) return;
    var len = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = ac.createBufferSource();
    src.buffer = buf;
    var filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq || 700;
    var gain = ac.createGain();
    var t0 = ac.currentTime + (delay || 0);
    gain.gain.setValueAtTime(vol == null ? 0.1 : vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  root.BernieGrowAudio = {
    unlock: unlock,
    rumble: function () {
      tone(68, 82, 0.11, "sawtooth", 0.06, 0);
      tone(54, 62, 0.11, "triangle", 0.06, 0.01);
    },
    scoop: function () {
      // Hydraulic lift whir + gravel crunch
      tone(140, 290, 0.22, "sawtooth", 0.06, 0);
      noiseBurst(0.18, 650, 0.12, 0.06);
      tone(210, 320, 0.16, "triangle", 0.08, 0.14);
    },
    dump: function () {
      // Pouring rocks & sand tumble
      noiseBurst(0.28, 920, 0.14, 0);
      tone(240, 120, 0.14, "triangle", 0.09, 0.05);
      tone(180, 95, 0.14, "triangle", 0.08, 0.14);
      tone(523, 659, 0.12, "sine", 0.09, 0.26);
    },
    horn: function () {
      // Chunky twin-tone construction horn HONK HONK!
      tone(280, 275, 0.18, "sawtooth", 0.09, 0);
      tone(355, 348, 0.18, "sawtooth", 0.09, 0);
      tone(280, 275, 0.24, "sawtooth", 0.09, 0.24);
      tone(355, 348, 0.24, "sawtooth", 0.09, 0.24);
    },
    evolve: function () {
      var notes = [392, 523, 659, 784, 1047];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i] * 1.01, 0.16, "triangle", 0.12, i * 0.08);
      }
      tone(280, 280, 0.22, "sawtooth", 0.07, 0.36);
      tone(355, 355, 0.22, "sawtooth", 0.07, 0.36);
    },
    dropPile: function () {
      noiseBurst(0.2, 550, 0.08, 0);
      tone(150, 75, 0.15, "triangle", 0.08, 0.02);
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
