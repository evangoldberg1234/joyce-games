/* Bernie Web Audio synthesizer safety & API checks.
   Run: node bernie/shared/audio.test.js */
var assert = require("assert");
var fs = require("fs");
var path = require("path");
var audio = require("./audio.js");

/* Module import must NEVER autoplay or create AudioContext */
assert.strictEqual(audio.isUnlocked(), false, "not unlocked on load");
assert.strictEqual(audio.isEngineRunning(), false, "engine synth not running on load");
assert.strictEqual(audio.isHornActive(), false, "horn not active on load");

/* Without Web Audio in Node, every method degrades safely without throwing */
assert.strictEqual(audio.hornStart(), false);
audio.hornStop();
assert.strictEqual(audio.hornBlast({ durationMs: 200 }), false);
assert.strictEqual(audio.hornDouble(), false);
assert.strictEqual(audio.engineStart(), false);
audio.engineSetState({ rpm: 3200, throttle: 0.8, boostPsi: 8, limiterCut: false });
audio.engineStop();
assert.strictEqual(audio.engineTriggerBlowOff(0.7), false);
assert.strictEqual(audio.engineRevBlip(), false);
assert.strictEqual(audio.playPrizeFanfare(), false);

var src = fs.readFileSync(path.join(__dirname, "audio.js"), "utf8");
assert.strictEqual(src.indexOf("http://"), -1, "audio.js has no http URL");
assert.strictEqual(src.indexOf("https://"), -1, "audio.js has no https URL");
assert.strictEqual(src.indexOf("fetch("), -1, "audio.js makes no network calls");
assert.strictEqual(src.indexOf("speechSynthesis"), -1, "audio.js never calls speechSynthesis");

/* Verify rich synthesis layers exist (dual-tone horn + brass formant + air hiss + turbo BOV + limiter) */
assert.ok(src.indexOf("311.13") !== -1 && src.indexOf("392.00") !== -1, "dual-tone air horn frequencies present");
assert.ok(src.indexOf("createWaveShaper") !== -1, "brass/exhaust waveshaper present");
assert.ok(src.indexOf("createPeriodicWave") !== -1, "custom harmonic PeriodicWave present");
assert.ok(src.indexOf("createDynamicsCompressor") !== -1, "master compressor prevents clipping");
assert.ok(src.indexOf("engineTriggerBlowOff") !== -1, "turbo blow-off valve flutter present");
assert.ok(src.indexOf("limiterGate") !== -1, "redline rev-limiter bounce present");

console.log("Bernie Web Audio synthesizer checks passed.");
