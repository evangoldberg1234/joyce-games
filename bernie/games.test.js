/* New Bernie games: excavator, engine, car ABC find, plug match.
   Deck rotation, shuffled answers, no audio autoplay, zero YouTube links. */
var assert = require("assert");
var fs = require("fs");
var path = require("path");
var questions = require("./shared/questions.js");
var guess = require("./shared/guess.js");
var carAbc = require("./car-abc/parts.js");
var plugs = require("./plugs/art.js");
var excavatorParts = require("./excavator/parts.js");
var engineParts = require("./engine/parts.js");

function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeMemoryStorage() {
  var data = {};
  return {
    getItem: function (key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem: function (key, value) {
      data[key] = String(value);
    }
  };
}

function walk(dir, files) {
  fs.readdirSync(dir).forEach(function (name) {
    var full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full, files);
    else files.push(full);
  });
}

var bernieRoot = __dirname;
var allFiles = [];
walk(bernieRoot, allFiles);
allFiles.forEach(function (file) {
  if (!/\.(html|js|css)$/.test(file)) return;
  if (/\.test\.js$/.test(file)) return;
  var src = fs.readFileSync(file, "utf8");
  assert.strictEqual(src.indexOf("youtube.com"), -1, file + " has youtube.com");
  assert.strictEqual(src.indexOf("youtu.be"), -1, file + " has youtu.be");
});
assert.ok(!fs.existsSync(path.join(bernieRoot, "videos")), "videos folder removed");

var hub = fs.readFileSync(path.join(bernieRoot, "index.html"), "utf8");
["loader/index.html", "excavator/index.html", "engine/index.html", "car-abc/index.html", "plugs/index.html", "loader-grow/index.html"].forEach(function (href) {
  assert.ok(hub.indexOf(href) !== -1, "hub links to " + href);
});

function checkVehicle(order, category, parts) {
  assert.strictEqual(parts.length, order.length);
  var pack = questions.vehicleQuestions(order, category, category);
  var rng = mulberry32(11);
  var slots = [0, 0, 0];
  var prev = "";
  var i;
  for (i = 0; i < 90; i++) {
    var round = pack.makeRound(rng, i % order.length, prev);
    assert.strictEqual(round.choices.length, 3);
    assert.strictEqual(round.category, category);
    assert.ok(round.say.indexOf("Find the ") === 0, round.say);
    assert.notStrictEqual(round.key, prev);
    prev = round.key;
    var ids = round.choices.map(function (c) { return c.id; });
    assert.strictEqual(new Set(ids).size, 3);
    var at = ids.indexOf(round.answer);
    assert.ok(at !== -1);
    slots[at] += 1;
  }
  slots.forEach(function (count, index) {
    assert.ok(count > 10, category + " answer slot " + index + " only " + count);
  });
}

checkVehicle(
  excavatorParts.parts.map(function (p) { return { id: p.id, name: p.name.toLowerCase(), svg: p.svg }; }),
  "excavator",
  excavatorParts.parts
);
checkVehicle(
  engineParts.parts.map(function (p) { return { id: p.id, name: p.name.toLowerCase(), svg: p.svg }; }),
  "engine",
  engineParts.parts
);

["tracks", "cab", "counterweight", "boom", "stick", "bucket"].forEach(function (id) {
  assert.ok(excavatorParts.parts.some(function (p) { return p.id === id && p.svg.indexOf("data:image/svg+xml") === 0; }), id);
});
["block", "pistons", "head", "intake", "turbo", "alternator", "exhaust"].forEach(function (id) {
  assert.ok(engineParts.parts.some(function (p) { return p.id === id && p.svg.indexOf("data:image/svg+xml") === 0; }), id);
});

var neededAbc = ["Tire", "Engine", "Gas Tank", "Zip Tie", "Turbo"];
neededAbc.forEach(function (name) {
  assert.ok(carAbc.items.some(function (item) { return item.name === name; }), "ABC includes " + name);
});
assert.ok(carAbc.items.length >= 26, "full A-Z car parts");
var letters = {};
carAbc.items.forEach(function (item) {
  assert.ok(item.svg.indexOf("data:image/svg+xml") === 0, item.id + " svg");
  assert.ok(item.say.indexOf(item.name) !== -1, item.say);
  if (item.letter) letters[item.letter] = true;
});
"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function (letter) {
  assert.ok(letters[letter], "missing letter " + letter);
});

var neededPlugs = [
  "usb-c", "wall-120v", "usb-b", "usb-a", "hdmi", "ethernet",
  "headphone", "dryer-240v", "car-12v", "barrel", "coax", "trailer-4pin"
];
neededPlugs.forEach(function (id) {
  var item = plugs.items.filter(function (p) { return p.id === id; })[0];
  assert.ok(item, "plug " + id);
  assert.ok(item.svg.indexOf("data:image/svg+xml") === 0, id + " plug svg");
  assert.ok(item.portSvg.indexOf("data:image/svg+xml") === 0, id + " port svg");
});

function cycleDeck(items, key) {
  var storage = makeMemoryStorage();
  var deck = questions.createDeck({
    items: items,
    category: key,
    storage: storage,
    storageKey: "bernie.deck." + key + ".v1",
    rng: mulberry32(21)
  });
  var seen = {};
  var i;
  var last = "";
  for (i = 0; i < items.length; i++) {
    var drawn = deck.draw();
    assert.ok(!seen[drawn.id], key + " repeated " + drawn.id);
    seen[drawn.id] = true;
    last = drawn.id;
  }
  var wrap = deck.draw();
  assert.notStrictEqual(wrap.id, last, key + " reshuffle repeated last item");
  var reloaded = questions.createDeck({
    items: items,
    category: key,
    storage: storage,
    storageKey: "bernie.deck." + key + ".v1",
    rng: mulberry32(99)
  });
  assert.ok(reloaded.remaining() >= 0);
}

cycleDeck(carAbc.items, "car-abc");
cycleDeck(plugs.items, "plugs");

var state = guess.createState();
var miss = guess.answer(state, false);
assert.strictEqual(miss.advance, true);
assert.strictEqual(guess.answer(state, true).ignore, true);

function read(rel) {
  return fs.readFileSync(path.join(bernieRoot, rel), "utf8");
}

[
  "shared/find.js",
  "car-abc/abc.js",
  "car-abc/parts.js",
  "plugs/plugs.js",
  "plugs/art.js",
  "excavator/excavator.js",
  "excavator/play.js",
  "excavator/parts.js",
  "engine/engine.js",
  "engine/play.js",
  "engine/parts.js"
].forEach(function (rel) {
  var src = read(rel);
  var noNs = src.split("http://www.w3.org/2000/svg").join("");
  assert.strictEqual(noNs.indexOf("http://"), -1, rel + " has http URL");
  assert.strictEqual(noNs.indexOf("https://"), -1, rel + " has https URL");
  assert.strictEqual(src.indexOf("speechSynthesis"), -1, rel + " must not speak on its own");
});

assert.ok(read("shared/find.js").indexOf("speaker.addEventListener(\"click\", hear)") !== -1, "find speech is tap-only");
assert.ok(read("shared/audio.js").indexOf("AudioContext") !== -1, "shared BernieAudio exists");
assert.ok(read("excavator/play.js").indexOf("BernieAudio") !== -1, "excavator horn uses BernieAudio");
assert.ok(read("engine/play.js").indexOf("revSound") !== -1, "engine rev exists");
assert.ok(read("engine/play.js").indexOf("BernieAudio") !== -1, "engine rev uses BernieAudio");
assert.ok(read("engine/play.js").indexOf("rpm-gauge") !== -1, "engine RPM gauge exists");
assert.strictEqual(read("excavator/three/engine.js").indexOf("AudioContext"), -1, "excavator 3D never autoplays");
assert.strictEqual(read("engine/three/engine.js").indexOf("AudioContext"), -1, "engine 3D never autoplays");
assert.ok(read("shared/prizes.js").indexOf("PRIZES") !== -1, "prize shelf module exists");
assert.ok(read("excavator/index.html").indexOf("three/engine.js") !== -1);
assert.ok(read("engine/index.html").indexOf("three/engine.js") !== -1);
assert.ok(read("excavator/index.html").indexOf("https://") === -1);
assert.ok(read("engine/index.html").indexOf("https://") === -1);
assert.ok(read("car-abc/index.html").indexOf("https://") === -1);
assert.ok(read("plugs/index.html").indexOf("https://") === -1);

console.log("Bernie new game checks passed.");
