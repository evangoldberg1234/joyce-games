/* Six loader parts in build order, local Three.js 3D engine checks,
   and audio/asset safety checks. Run: node bernie/loader/assembly.test.js */
var assert = require("assert");
var fs = require("fs");
var path = require("path");
var questions = require("../shared/questions.js");
var guess = require("../shared/guess.js");

var ORDER = ["rear-wheel", "front-wheel", "engine", "cab", "arms", "bucket"];
assert.deepStrictEqual(questions.order.map(function (part) { return part.id; }), ORDER);

var earned = [];
var state = guess.createState();
ORDER.forEach(function (id, index) {
  if (index === 0 || index === 3) {
    var miss = guess.answer(state, false);
    assert.strictEqual(miss.earned, false);
    assert.strictEqual(miss.advance, true, id + " advances on miss (no redo)");
    assert.strictEqual(miss.say, "Try again");
    assert.strictEqual(guess.answer(state, true).ignore, true, id + " missed round cannot be redone");
    guess.nextQuestion(state);
  }
  var got = guess.answer(state, true);
  assert.strictEqual(got.earned, true, id + " awards on a fresh question");
  var extra = guess.answer(state, true);
  assert.strictEqual(extra.ignore, true, id + " is not awarded twice");
  assert.strictEqual(extra.earned, false);
  earned.push(id);
  guess.nextQuestion(state);
});
assert.deepStrictEqual(earned, ORDER);
assert.strictEqual(earned.length, 6);

/* Choice tile images and wheel cue outline stay intact */
var img = path.join(__dirname, "img");
ORDER.forEach(function (id) {
  assert.ok(fs.existsSync(path.join(img, "tile-" + id + ".webp")), "tile " + id);
  assert.ok(fs.existsSync(path.join(img, id + ".webp")), id);
});
assert.ok(fs.existsSync(path.join(img, "outline.webp")), "outline");

/* Local vendored Three.js files referenced by bernie/loader/three/ exist */
var root = path.join(__dirname, "..", "..");
assert.ok(fs.existsSync(path.join(root, "avatar-universe/vendor/three.module.min.js")), "vendored three.module.min.js");
assert.ok(fs.existsSync(path.join(root, "avatar-universe/vendor/OrbitControls.js")), "vendored OrbitControls.js");

/* Loader HTML wires 3D canvas + module engine with no external CDN URLs */
var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
assert.ok(html.indexOf('id="bernie-3d-canvas"') !== -1, "3D canvas element present");
assert.ok(html.indexOf('src="three/engine.js"') !== -1, "3D engine module loaded");
assert.ok(html.indexOf('src="../shared/scoreboard.js"') !== -1, "scoreboard module loaded");
assert.strictEqual(html.indexOf("http://"), -1, "no external http URLs in loader/index.html");
assert.strictEqual(html.indexOf("https://"), -1, "no external https URLs in loader/index.html");

var sbSrc = fs.readFileSync(path.join(__dirname, "../shared/scoreboard.js"), "utf8");
assert.strictEqual(sbSrc.indexOf("http://"), -1, "scoreboard has no http URLs");
assert.strictEqual(sbSrc.indexOf("https://"), -1, "scoreboard has no https URLs");
assert.strictEqual(sbSrc.indexOf("AudioContext"), -1, "scoreboard never creates AudioContext");
assert.strictEqual(sbSrc.indexOf("speechSynthesis"), -1, "scoreboard never calls speechSynthesis");

/* All 3D modules exist, stay offline/self-contained, and never autoplay audio */
var threeModules = [
  "three/materials.js",
  "three/particles3d.js",
  "three/loader3d.js",
  "three/world3d.js",
  "three/engine.js"
];
threeModules.forEach(function (rel) {
  var full = path.join(__dirname, rel);
  assert.ok(fs.existsSync(full), rel + " exists");
  var src = fs.readFileSync(full, "utf8");
  assert.strictEqual(src.indexOf("http://"), -1, rel + " has no http URLs");
  assert.strictEqual(src.indexOf("https://"), -1, rel + " has no https URLs");
  assert.strictEqual(src.indexOf("fetch("), -1, rel + " makes no network calls");
  assert.strictEqual(src.indexOf("AudioContext"), -1, rel + " never creates AudioContext");
  assert.strictEqual(src.indexOf("speechSynthesis"), -1, rel + " never calls speechSynthesis");
});

/* Verify 3D loader defines all 6 buildable parts, articulation, headlights, and bucket load */
var loader3dSrc = fs.readFileSync(path.join(__dirname, "three/loader3d.js"), "utf8");
ORDER.forEach(function (id) {
  assert.ok(loader3dSrc.indexOf(id) !== -1, "loader3d defines part " + id);
});
assert.ok(loader3dSrc.indexOf("setArticulation") !== -1, "loader3d supports articulated steering");
assert.ok(loader3dSrc.indexOf("setBoomAndBucket") !== -1, "loader3d supports hydraulic boom and bucket");
assert.ok(loader3dSrc.indexOf("setHeadlights") !== -1, "loader3d supports headlights");
assert.ok(loader3dSrc.indexOf("setBucketLoad") !== -1, "loader3d supports bucket dirt/rock load");
assert.ok(loader3dSrc.indexOf("DAMSTRONG") !== -1 || fs.readFileSync(path.join(__dirname, "three/materials.js"), "utf8").indexOf("DAMSTRONG") !== -1, "Damstrong branding present");

/* Verify 3D world includes workshop bay, construction yard, mounds, cones, trees, and dump truck */
var world3dSrc = fs.readFileSync(path.join(__dirname, "three/world3d.js"), "utf8");
assert.ok(world3dSrc.indexOf("createWorkshopBay") !== -1, "workshop bay exists");
assert.ok(world3dSrc.indexOf("createConstructionYard") !== -1, "construction yard exists");
assert.ok(world3dSrc.indexOf("createDumpTruck3D") !== -1, "3D dump truck exists");
assert.ok(world3dSrc.indexOf("createDirtMound") !== -1, "3D dirt mounds exist");
assert.ok(world3dSrc.indexOf("makeSafetyCone") !== -1, "safety cones exist");
assert.ok(world3dSrc.indexOf("makeTree") !== -1, "trees exist");

/* Verify Bernie hub links to the loader and the new games, with no YouTube videos page */
var hubHtml = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
assert.ok(hubHtml.indexOf('href="loader/index.html"') !== -1, "hub links to loader");
assert.ok(hubHtml.indexOf('href="excavator/index.html"') !== -1, "hub links to excavator");
assert.ok(hubHtml.indexOf('href="engine/index.html"') !== -1, "hub links to engine");
assert.ok(hubHtml.indexOf('href="car-abc/index.html"') !== -1, "hub links to car ABC");
assert.ok(hubHtml.indexOf('href="plugs/index.html"') !== -1, "hub links to plugs");
assert.strictEqual(hubHtml.indexOf("videos/index.html"), -1, "hub does not link to videos");
assert.strictEqual(hubHtml.indexOf("youtube.com"), -1, "hub has no youtube.com");
assert.strictEqual(hubHtml.indexOf("youtu.be"), -1, "hub has no youtu.be");
assert.ok(!fs.existsSync(path.join(__dirname, "..", "videos")), "videos folder is gone");

console.log("Bernie 3D loader assembly checks passed.");
