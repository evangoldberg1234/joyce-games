/* Rich Web Audio synthesizer for Bernie's games.
   Zero external files, zero autoplay: AudioContext is created and resumed
   strictly inside a direct user gesture (tap / press / hold / keydown).

   Provides:
   - Dual-tone heavy-equipment air horn (smooth press-and-hold sustain & release)
   - Multi-cylinder turbocharged combustion engine synth (firing-order pulses,
     sub-bass exhaust rumble, intake growl, dynamic filter sweep, turbo spool
     whistle, blow-off valve flutter on lift-off, redline rev-limiter bounce)
   - Cheerful brassy fanfare for unlocking a trophy/prize */
(function (root) {
  var ctx = null;
  var masterGain = null;
  var compressor = null;
  var noiseBuffer = null;

  var hornState = null;
  var hornBlastTimer = 0;
  var engineState = null;
  var blipTimer = 0;

  function getAudioCtor() {
    if (!root) return null;
    return root.AudioContext || root.webkitAudioContext || null;
  }

  function ensureContext(allowCreate) {
    if (!ctx) {
      if (!allowCreate) return null;
      var Ctx = getAudioCtor();
      if (!Ctx) return null;
      try {
        ctx = new Ctx();
      } catch (err) {
        return null;
      }
      try {
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.006, ctx.currentTime);
        compressor.release.setValueAtTime(0.14, ctx.currentTime);

        masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.88, ctx.currentTime);
        compressor.connect(masterGain);
        masterGain.connect(ctx.destination);
      } catch (err2) {
        masterGain = ctx.destination;
      }
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try {
        var res = ctx.resume();
        if (res && typeof res.catch === "function") res.catch(function () {});
      } catch (err3) { /* Safari gesture timing */ }
    }
    return ctx;
  }

  function isUnlocked() {
    return !!(ctx && ctx.state === "running");
  }

  function unlock() {
    return !!ensureContext(true);
  }

  function getNoiseBuffer(audio) {
    if (noiseBuffer && noiseBuffer.sampleRate === audio.sampleRate) return noiseBuffer;
    var len = Math.floor(audio.sampleRate * 2.0);
    var buf = audio.createBuffer(1, len, audio.sampleRate);
    var data = buf.getChannelData(0);
    /* Mild pink-ish noise for warmer pneumatic air hiss, intake roar & BOV */
    var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    var i;
    for (i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.14));
      b6 = white * 0.115926;
    }
    noiseBuffer = buf;
    return buf;
  }

  function makeBrassCurve(drive, size) {
    var n = size || 512;
    var curve = new Float32Array(n);
    var k = drive || 2.2;
    var norm = Math.tanh(k);
    var i;
    for (i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      /* Slight even-harmonic asymmetry for authentic vibrating brass reed warmth */
      curve[i] = (Math.tanh(k * (x + 0.08 * x * x)) - Math.tanh(k * 0.08)) / norm;
    }
    return curve;
  }

  function makeCombustionWave(audio) {
    /* Asymmetric exhaust pulse spectrum: rich low/mid punch, rolled-off ultra highs
       so it sounds muscular and mechanical instead of a buzzy raw sawtooth. */
    var real = new Float32Array(16);
    var imag = new Float32Array(16);
    var amps = [0, 1.0, 0.72, 0.54, 0.34, 0.25, 0.18, 0.13, 0.09, 0.065, 0.048, 0.036, 0.025, 0.018, 0.012, 0.008];
    var i;
    for (i = 1; i < amps.length; i++) {
      imag[i] = amps[i];
      real[i] = i % 2 === 0 ? amps[i] * 0.28 : 0;
    }
    return audio.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  function makeHornWave(audio) {
    /* Brass horn bell harmonic profile: strong fundamental + warm 2nd–5th partials */
    var real = new Float32Array(14);
    var imag = new Float32Array(14);
    var amps = [0, 1.0, 0.85, 0.68, 0.42, 0.28, 0.17, 0.11, 0.075, 0.048, 0.032, 0.02, 0.014, 0.009];
    var i;
    for (i = 1; i < amps.length; i++) {
      imag[i] = amps[i];
    }
    return audio.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  function safeStop(node, atTime) {
    if (!node) return;
    try { node.stop(atTime); } catch (err) {}
  }

  function safeDisconnect(node) {
    if (!node) return;
    try { node.disconnect(); } catch (err) {}
  }

  function destNode() {
    return compressor || masterGain || (ctx ? ctx.destination : null);
  }

  /* =========================================================================
     HEAVY-EQUIPMENT DUAL-TONE AIR HORN (Sustain & Release)
     ========================================================================= */
  function hornStop() {
    if (hornBlastTimer) {
      root.clearTimeout(hornBlastTimer);
      hornBlastTimer = 0;
    }
    if (!hornState || !ctx) return;
    var hs = hornState;
    hornState = null;
    if (hs.stopped) return;
    hs.stopped = true;
    var t = ctx.currentTime;
    var rel = 0.11;

    try {
      hs.env.gain.cancelScheduledValues(t);
      hs.env.gain.setValueAtTime(Math.max(0.0001, hs.env.gain.value), t);
      hs.env.gain.exponentialRampToValueAtTime(0.0001, t + rel);

      hs.hissEnv.gain.cancelScheduledValues(t);
      hs.hissEnv.gain.setValueAtTime(Math.max(0.0001, hs.hissEnv.gain.value), t);
      hs.hissEnv.gain.exponentialRampToValueAtTime(0.0001, t + rel + 0.08);

      /* Subtle pitch droop as air pressure bleeds off the diaphragms */
      hs.oscs.forEach(function (entry) {
        entry.osc.frequency.cancelScheduledValues(t);
        entry.osc.frequency.setValueAtTime(entry.osc.frequency.value, t);
        entry.osc.frequency.exponentialRampToValueAtTime(entry.target * 0.968, t + rel + 0.03);
        safeStop(entry.osc, t + rel + 0.06);
      });
      safeStop(hs.hissSrc, t + rel + 0.12);
    } catch (err) {}

    root.setTimeout(function () {
      hs.nodes.forEach(safeDisconnect);
    }, 320);
  }

  function hornStart(opts) {
    var audio = ensureContext(true);
    if (!audio) return false;
    var scale = (opts && opts.pitchScale) ? Number(opts.pitchScale) : 1.0;
    if (!isFinite(scale) || scale <= 0) scale = 1.0;

    if (hornState) {
      hornStop();
    }
    if (hornBlastTimer) {
      root.clearTimeout(hornBlastTimer);
      hornBlastTimer = 0;
    }

    var t = audio.currentTime;
    var out = destNode();
    var nodes = [];
    var oscs = [];

    var env = audio.createGain();
    env.gain.setValueAtTime(0.0001, t);
    /* Crisp pneumatic attack: pressure slams the reed in ~24ms */
    env.gain.linearRampToValueAtTime(0.36, t + 0.022);
    env.gain.setTargetAtTime(0.30, t + 0.035, 0.04);

    /* Brass saturation waveshaper */
    var shaper = audio.createWaveShaper();
    shaper.curve = makeBrassCurve(2.3, 512);
    shaper.oversample = "2x";

    /* Two parallel formant paths: main bell lowpass + nasal horn resonance */
    var lp = audio.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.setValueAtTime(1.8, t);
    lp.frequency.setValueAtTime(760 * scale, t);
    lp.frequency.exponentialRampToValueAtTime(2200 * scale, t + 0.038);
    lp.frequency.setTargetAtTime(1620 * scale, t + 0.06, 0.08);

    var bp = audio.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1060 * scale, t);
    bp.Q.setValueAtTime(1.9, t);

    var bpGain = audio.createGain();
    bpGain.gain.setValueAtTime(0.45, t);

    var hornMix = audio.createGain();
    hornMix.gain.setValueAtTime(0.55, t);

    hornMix.connect(shaper);
    shaper.connect(lp);
    shaper.connect(bp);
    lp.connect(env);
    bp.connect(bpGain);
    bpGain.connect(env);
    env.connect(out);
    nodes.push(env, shaper, lp, bp, bpGain, hornMix);

    /* Dual-chime heavy truck air horn: D#4 (311.1 Hz) + G4 (392.0 Hz)
       with chorus pair detuning and a warm D#3 (155.6 Hz) sub-body. */
    var hornWave = null;
    try { hornWave = makeHornWave(audio); } catch (err) {}

    var partials = [
      { f: 311.13 * scale, g: 0.40, detune: -5 },
      { f: 311.13 * scale, g: 0.34, detune: 6 },
      { f: 392.00 * scale, g: 0.36, detune: -6 },
      { f: 392.00 * scale, g: 0.30, detune: 5 },
      { f: 155.56 * scale, g: 0.36, detune: 0, type: "triangle" }
    ];

    partials.forEach(function (p) {
      var osc = audio.createOscillator();
      var g = audio.createGain();
      if (p.type) {
        osc.type = p.type;
      } else if (hornWave) {
        osc.setPeriodicWave(hornWave);
      } else {
        osc.type = "sawtooth";
      }
      /* Slight upward pressure scoop on attack */
      osc.frequency.setValueAtTime(p.f * 0.982, t);
      osc.frequency.exponentialRampToValueAtTime(p.f, t + 0.055);
      osc.detune.setValueAtTime(p.detune, t);
      g.gain.setValueAtTime(p.g, t);
      osc.connect(g);
      g.connect(hornMix);
      osc.start(t);
      oscs.push({ osc: osc, target: p.f });
      nodes.push(osc, g);
    });

    /* Subtle slow vibrato representing dual-horn reed beating / compressor pulse */
    var lfo = audio.createOscillator();
    var lfoGain = audio.createGain();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(6.2, t);
    lfoGain.gain.setValueAtTime(0.025, t);
    lfo.connect(lfoGain);
    lfoGain.connect(hornMix.gain);
    lfo.start(t);
    oscs.push({ osc: lfo, target: 6.2 });
    nodes.push(lfo, lfoGain);

    /* Air-blast transient + continuous subtle pneumatic hiss */
    var hissSrc = audio.createBufferSource();
    hissSrc.buffer = getNoiseBuffer(audio);
    hissSrc.loop = true;

    var hissFilter = audio.createBiquadFilter();
    hissFilter.type = "bandpass";
    hissFilter.frequency.setValueAtTime(2100 * scale, t);
    hissFilter.Q.setValueAtTime(0.85, t);

    var hissEnv = audio.createGain();
    hissEnv.gain.setValueAtTime(0.0001, t);
    hissEnv.gain.linearRampToValueAtTime(0.18, t + 0.012);
    hissEnv.gain.exponentialRampToValueAtTime(0.042, t + 0.065);

    hissSrc.connect(hissFilter);
    hissFilter.connect(hissEnv);
    hissEnv.connect(out);
    hissSrc.start(t);
    nodes.push(hissSrc, hissFilter, hissEnv);

    hornState = {
      oscs: oscs,
      env: env,
      hissSrc: hissSrc,
      hissEnv: hissEnv,
      nodes: nodes,
      stopped: false
    };
    return true;
  }

  function hornBlast(opts) {
    var dur = (opts && opts.durationMs) ? Number(opts.durationMs) : 440;
    if (!hornStart(opts)) return false;
    hornBlastTimer = root.setTimeout(function () {
      hornBlastTimer = 0;
      hornStop();
    }, Math.max(120, dur));
    return true;
  }

  function hornDouble(opts) {
    var scale = (opts && opts.pitchScale) ? Number(opts.pitchScale) : 1.0;
    if (!hornBlast({ durationMs: 210, pitchScale: scale })) return false;
    root.setTimeout(function () {
      hornBlast({ durationMs: 360, pitchScale: scale });
    }, 310);
    return true;
  }

  /* =========================================================================
     MULTI-CYLINDER TURBOCHARGED ENGINE SYNTHESIZER
     ========================================================================= */
  function engineTriggerBlowOff(intensity) {
    if (!ctx || ctx.state !== "running") return false;
    var level = Math.max(0.2, Math.min(1.0, Number(intensity) || 0.7));
    var t = ctx.currentTime;
    var out = destNode();

    var src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    src.loop = true;

    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.setValueAtTime(2.6, t);
    bp.frequency.setValueAtTime(3800 + level * 1400, t);
    bp.frequency.exponentialRampToValueAtTime(1150, t + 0.42 + level * 0.16);

    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(900, t);

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.24 * level, t + 0.014);
    /* Turbo wastegate flutter: "TSSSH-tu-tu-tu!" */
    env.gain.setValueAtTime(0.20 * level, t + 0.06);
    env.gain.linearRampToValueAtTime(0.07 * level, t + 0.11);
    env.gain.linearRampToValueAtTime(0.17 * level, t + 0.15);
    env.gain.linearRampToValueAtTime(0.05 * level, t + 0.21);
    env.gain.linearRampToValueAtTime(0.11 * level, t + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.46 + level * 0.16);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(env);
    env.connect(out);

    src.start(t);
    safeStop(src, t + 0.55 + level * 0.16);
    root.setTimeout(function () {
      safeDisconnect(src);
      safeDisconnect(hp);
      safeDisconnect(bp);
      safeDisconnect(env);
    }, 850);
    return true;
  }

  function engineStart() {
    var audio = ensureContext(true);
    if (!audio) return false;
    if (engineState) return true;

    var t = audio.currentTime;
    var out = destNode();
    var nodes = [];

    /* Master engine output bus */
    var bus = audio.createGain();
    bus.gain.setValueAtTime(0.0001, t);
    bus.gain.linearRampToValueAtTime(0.46, t + 0.14);
    bus.connect(out);

    /* Warm soft-clipping exhaust saturation */
    var shaper = audio.createWaveShaper();
    shaper.curve = makeBrassCurve(2.0, 512);
    shaper.oversample = "2x";

    /* Dynamic exhaust lowpass filter (opens smoothly with RPM + throttle load) */
    var exhFilter = audio.createBiquadFilter();
    exhFilter.type = "lowpass";
    exhFilter.frequency.setValueAtTime(320, t);
    exhFilter.Q.setValueAtTime(1.5, t);

    /* Exhaust resonance hump for rich throaty body on small iPad/phone speakers */
    var exhBody = audio.createBiquadFilter();
    exhBody.type = "peaking";
    exhBody.frequency.setValueAtTime(185, t);
    exhBody.Q.setValueAtTime(1.3, t);
    exhBody.gain.setValueAtTime(6.0, t);

    /* Amplitude-modulated exhaust gain for idle combustion chug & redline limiter cut */
    var exhGain = audio.createGain();
    exhGain.gain.setValueAtTime(0.55, t);

    var chugGate = audio.createGain();
    chugGate.gain.setValueAtTime(0.86, t);

    var limiterGate = audio.createGain();
    limiterGate.gain.setValueAtTime(1.0, t);

    shaper.connect(exhBody);
    exhBody.connect(exhFilter);
    exhFilter.connect(chugGate);
    chugGate.connect(limiterGate);
    limiterGate.connect(exhGain);
    exhGain.connect(bus);

    var combWave = null;
    try { combWave = makeCombustionWave(audio); } catch (err) {}

    /* 1. Main firing-order cylinder pulse (4-cyl: rpm / 30) */
    var oscMain = audio.createOscillator();
    if (combWave) oscMain.setPeriodicWave(combWave);
    else oscMain.type = "sawtooth";
    oscMain.frequency.setValueAtTime(30, t);
    var mainGain = audio.createGain();
    mainGain.gain.setValueAtTime(0.46, t);
    oscMain.connect(mainGain);
    mainGain.connect(shaper);
    oscMain.start(t);

    /* 2. Sub-bass crankshaft rumble (half firing rate) */
    var oscSub = audio.createOscillator();
    oscSub.type = "triangle";
    oscSub.frequency.setValueAtTime(58, t);
    var subGain = audio.createGain();
    subGain.gain.setValueAtTime(0.32, t);
    oscSub.connect(subGain);
    subGain.connect(shaper);
    oscSub.start(t);

    /* 3. Second-order harmonic rasp (gives crisp mid-range growl on phone/tablet speakers) */
    var oscHarm = audio.createOscillator();
    if (combWave) oscHarm.setPeriodicWave(combWave);
    else oscHarm.type = "triangle";
    oscHarm.frequency.setValueAtTime(60, t);
    var harmGain = audio.createGain();
    harmGain.gain.setValueAtTime(0.28, t);
    oscHarm.connect(harmGain);
    harmGain.connect(shaper);
    oscHarm.start(t);

    /* 4. Slightly detuned 3rd-order / intake snarl */
    var oscGrowl = audio.createOscillator();
    oscGrowl.type = "triangle";
    oscGrowl.frequency.setValueAtTime(45.2, t);
    var growlGain = audio.createGain();
    growlGain.gain.setValueAtTime(0.16, t);
    oscGrowl.connect(growlGain);
    growlGain.connect(shaper);
    oscGrowl.start(t);

    /* 5. Idle combustion chug LFO (runs at half firing freq for uneven cammy idle) */
    var chugLfo = audio.createOscillator();
    chugLfo.type = "sine";
    chugLfo.frequency.setValueAtTime(14.5, t);
    var chugDepth = audio.createGain();
    chugDepth.gain.setValueAtTime(0.18, t);
    chugLfo.connect(chugDepth);
    chugDepth.connect(chugGate.gain);
    chugLfo.start(t);

    /* 6. Intake induction noise + mechanical valvetrain texture */
    var intakeSrc = audio.createBufferSource();
    intakeSrc.buffer = getNoiseBuffer(audio);
    intakeSrc.loop = true;

    var intakeFilter = audio.createBiquadFilter();
    intakeFilter.type = "bandpass";
    intakeFilter.frequency.setValueAtTime(440, t);
    intakeFilter.Q.setValueAtTime(1.1, t);

    var intakeGain = audio.createGain();
    intakeGain.gain.setValueAtTime(0.05, t);

    intakeSrc.connect(intakeFilter);
    intakeFilter.connect(intakeGain);
    intakeGain.connect(bus);
    intakeSrc.start(t);

    /* Subtle mechanical valve/piston high-mid hiss */
    var mechFilter = audio.createBiquadFilter();
    mechFilter.type = "highpass";
    mechFilter.frequency.setValueAtTime(2200, t);
    var mechGain = audio.createGain();
    mechGain.gain.setValueAtTime(0.015, t);
    intakeSrc.connect(mechFilter);
    mechFilter.connect(mechGain);
    mechGain.connect(bus);

    /* 7. Turbocharger spool whistle (sings brightly as boost PSI builds!) */
    var turboOsc = audio.createOscillator();
    turboOsc.type = "sine";
    turboOsc.frequency.setValueAtTime(1600, t);
    var turboOsc2 = audio.createOscillator();
    turboOsc2.type = "sine";
    turboOsc2.frequency.setValueAtTime(2400, t);
    var turboGain = audio.createGain();
    turboGain.gain.setValueAtTime(0.0001, t);
    var turboSubGain = audio.createGain();
    turboSubGain.gain.setValueAtTime(0.30, t);
    turboOsc.connect(turboGain);
    turboOsc2.connect(turboSubGain);
    turboSubGain.connect(turboGain);
    turboGain.connect(bus);
    turboOsc.start(t);
    turboOsc2.start(t);

    nodes.push(
      bus, shaper, exhBody, exhFilter, exhGain, chugGate, limiterGate,
      oscMain, mainGain, oscSub, subGain, oscHarm, harmGain, oscGrowl, growlGain,
      chugLfo, chugDepth, intakeSrc, intakeFilter, intakeGain, mechFilter, mechGain,
      turboOsc, turboOsc2, turboSubGain, turboGain
    );

    engineState = {
      bus: bus,
      exhFilter: exhFilter,
      exhBody: exhBody,
      exhGain: exhGain,
      limiterGate: limiterGate,
      oscMain: oscMain,
      oscSub: oscSub,
      oscHarm: oscHarm,
      oscGrowl: oscGrowl,
      harmGain: harmGain,
      growlGain: growlGain,
      chugLfo: chugLfo,
      chugDepth: chugDepth,
      intakeFilter: intakeFilter,
      intakeGain: intakeGain,
      mechGain: mechGain,
      turboOsc: turboOsc,
      turboOsc2: turboOsc2,
      turboGain: turboGain,
      intakeSrc: intakeSrc,
      nodes: nodes,
      lastLimiterCut: false
    };
    return true;
  }

  function engineSetState(state) {
    if (!engineState || !ctx) return;
    var es = engineState;
    var t = ctx.currentTime;
    var rpm = Math.max(700, Math.min(8200, Number(state && state.rpm) || 860));
    var throttle = Math.max(0, Math.min(1, Number(state && state.throttle) || 0));
    var boost = Math.max(0, Math.min(22, Number(state && state.boostPsi) || 0));
    var limiterCut = !!(state && state.limiterCut);

    var rpmNorm = Math.max(0, Math.min(1, (rpm - 800) / 7000));
    /* Inline-4 4-stroke firing frequency: 2 firings per rev = rpm / 30 */
    var firingHz = rpm / 30;

    es.oscMain.frequency.setTargetAtTime(firingHz, t, 0.025);
    /* Keep sub audible even at idle on tablet/phone speakers */
    es.oscSub.frequency.setTargetAtTime(Math.max(46, firingHz * 0.5 + (1 - rpmNorm) * 24), t, 0.03);
    es.oscHarm.frequency.setTargetAtTime(firingHz * 2.0, t, 0.025);
    es.oscGrowl.frequency.setTargetAtTime(firingHz * 1.503, t, 0.028);

    /* Chug LFO pulses prominently at idle and smooths into a creamy roar at redline */
    es.chugLfo.frequency.setTargetAtTime(Math.max(7, firingHz * 0.5), t, 0.04);
    es.chugDepth.gain.setTargetAtTime(0.20 * (1 - rpmNorm * 0.78), t, 0.05);

    /* Harmonic growl & intake roar open strongly with throttle load */
    es.harmGain.gain.setTargetAtTime(0.20 + rpmNorm * 0.34 + throttle * 0.16, t, 0.035);
    es.growlGain.gain.setTargetAtTime(0.10 + throttle * 0.24 + rpmNorm * 0.12, t, 0.035);

    var cutoff = 280 + rpmNorm * 1850 + throttle * 720;
    es.exhFilter.frequency.setTargetAtTime(cutoff, t, 0.03);
    es.exhBody.frequency.setTargetAtTime(140 + rpmNorm * 220, t, 0.04);
    es.exhGain.gain.setTargetAtTime(0.42 + rpmNorm * 0.28 + throttle * 0.18, t, 0.035);

    /* Redline fuel-cut limiter bounce: crisp BAP-BAP-BAP! */
    es.limiterGate.gain.setTargetAtTime(limiterCut ? 0.16 : 1.0, t, limiterCut ? 0.008 : 0.015);
    es.lastLimiterCut = limiterCut;

    /* Intake induction growl + mechanical texture */
    es.intakeFilter.frequency.setTargetAtTime(380 + rpmNorm * 1450 + throttle * 450, t, 0.04);
    es.intakeGain.gain.setTargetAtTime(0.035 + throttle * 0.17 + rpmNorm * 0.10, t, 0.04);
    es.mechGain.gain.setTargetAtTime(0.012 + rpmNorm * 0.036, t, 0.05);

    /* Turbo spool whistle rises smoothly with boost PSI */
    var boostNorm = Math.max(0, Math.min(1, boost / 18));
    var spoolHz = 1450 + boostNorm * 3400 + rpmNorm * 650;
    es.turboOsc.frequency.setTargetAtTime(spoolHz, t, 0.04);
    es.turboOsc2.frequency.setTargetAtTime(spoolHz * 1.498, t, 0.04);
    var whistleLevel = boostNorm > 0.08 ? Math.pow(boostNorm, 1.35) * (0.042 + throttle * 0.035) : 0.0001;
    es.turboGain.gain.setTargetAtTime(whistleLevel, t, 0.045);
  }

  function engineStop() {
    if (blipTimer) {
      root.clearTimeout(blipTimer);
      blipTimer = 0;
    }
    if (!engineState || !ctx) return;
    var es = engineState;
    engineState = null;
    var t = ctx.currentTime;
    try {
      es.bus.gain.cancelScheduledValues(t);
      es.bus.gain.setValueAtTime(Math.max(0.0001, es.bus.gain.value), t);
      es.bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      safeStop(es.oscMain, t + 0.2);
      safeStop(es.oscSub, t + 0.2);
      safeStop(es.oscHarm, t + 0.2);
      safeStop(es.oscGrowl, t + 0.2);
      safeStop(es.chugLfo, t + 0.2);
      safeStop(es.turboOsc, t + 0.2);
      safeStop(es.turboOsc2, t + 0.2);
      safeStop(es.intakeSrc, t + 0.2);
    } catch (err) {}
    root.setTimeout(function () {
      es.nodes.forEach(safeDisconnect);
    }, 320);
  }

  function engineRevBlip() {
    if (!engineStart()) return false;
    var startAt = Date.now();
    var peakRpm = 6900;
    var idleRpm = 880;
    var bovFired = false;
    if (blipTimer) root.clearTimeout(blipTimer);

    function step() {
      if (!engineState) return;
      var elapsed = (Date.now() - startAt) / 1000;
      if (elapsed < 0.28) {
        var u = elapsed / 0.28;
        var ease = 1 - Math.pow(1 - u, 2.2);
        engineSetState({
          rpm: idleRpm + (peakRpm - idleRpm) * ease,
          throttle: 1,
          boostPsi: ease * 15,
          limiterCut: false
        });
      } else if (elapsed < 0.92) {
        if (!bovFired) {
          bovFired = true;
          engineTriggerBlowOff(0.75);
        }
        var d = (elapsed - 0.28) / 0.64;
        var fall = Math.pow(1 - d, 1.8);
        engineSetState({
          rpm: idleRpm + (peakRpm - idleRpm) * fall,
          throttle: 0,
          boostPsi: fall * 5,
          limiterCut: false
        });
      } else {
        engineSetState({ rpm: idleRpm, throttle: 0, boostPsi: 0, limiterCut: false });
        blipTimer = 0;
        return;
      }
      blipTimer = root.setTimeout(step, 28);
    }
    step();
    return true;
  }

  /* =========================================================================
     CHEERFUL TROPHY WIN FANFARE (Only plays if AudioContext is unlocked)
     ========================================================================= */
  function playPrizeFanfare() {
    if (!ctx || ctx.state !== "running") return false;
    var t = ctx.currentTime;
    var out = destNode();
    var notes = [
      { f: 523.25, at: 0.00, d: 0.14 }, /* C5 */
      { f: 659.25, at: 0.11, d: 0.14 }, /* E5 */
      { f: 783.99, at: 0.22, d: 0.18 }, /* G5 */
      { f: 1046.5, at: 0.36, d: 0.48 }  /* C6 */
    ];
    notes.forEach(function (n) {
      var osc = ctx.createOscillator();
      var osc2 = ctx.createOscillator();
      var lp = ctx.createBiquadFilter();
      var g = ctx.createGain();
      osc.type = "triangle";
      osc2.type = "sine";
      osc.frequency.setValueAtTime(n.f, t + n.at);
      osc2.frequency.setValueAtTime(n.f * 2, t + n.at);
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2800, t + n.at);
      g.gain.setValueAtTime(0.0001, t + n.at);
      g.gain.linearRampToValueAtTime(0.22, t + n.at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n.at + n.d);
      osc.connect(lp);
      osc2.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(t + n.at);
      osc2.start(t + n.at);
      safeStop(osc, t + n.at + n.d + 0.04);
      safeStop(osc2, t + n.at + n.d + 0.04);
      root.setTimeout(function () {
        safeDisconnect(osc);
        safeDisconnect(osc2);
        safeDisconnect(lp);
        safeDisconnect(g);
      }, (n.at + n.d + 0.15) * 1000);
    });
    return true;
  }

  var api = {
    unlock: unlock,
    isUnlocked: isUnlocked,
    hornStart: hornStart,
    hornStop: hornStop,
    hornBlast: hornBlast,
    hornDouble: hornDouble,
    engineStart: engineStart,
    engineSetState: engineSetState,
    engineStop: engineStop,
    engineTriggerBlowOff: engineTriggerBlowOff,
    engineRevBlip: engineRevBlip,
    playPrizeFanfare: playPrizeFanfare,
    isEngineRunning: function () { return !!engineState; },
    isHornActive: function () { return !!hornState; }
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BernieAudio = api;
})(typeof window !== "undefined" ? window : global);
