/* Tests for Bernie's concrete question database:
   - Six loader parts in build order, wheel-mate exclusion, shuffled slots, no back-to-back key repeat.
   - Expanded concrete bank (180+ unique questions), zero duplicates, zero abstract letter/phonics questions.
   - Zero banned words, zero external URLs, valid inline SVG data URIs for colors/shapes/counting.
   - Persistent localStorage shuffled-bag deck: zero repeats until exhaustion, clean reshuffle across boundary,
     reload continuity, balanced shuffled answer positions. */
var assert = require("assert");
var fs = require("fs");
var path = require("path");
var questions = require("./questions.js");

var ORDER = ["rear-wheel", "front-wheel", "engine", "cab", "arms", "bucket"];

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
    },
    removeItem: function (key) {
      delete data[key];
    }
  };
}

function checkLoaderRound(round) {
  assert.strictEqual(round.choices.length, 3);
  assert.strictEqual(round.say, "Find the " + round.name + "!");
  assert.strictEqual(round.category, "loader");
  assert.ok(round.say.indexOf("letter") === -1, round.say);
  assert.notStrictEqual(round.say, "How many rocks?");
  var ids = round.choices.map(function (choice) { return choice.id; });
  var seen = {};
  ids.forEach(function (id) {
    assert.ok(!seen[id], "repeated " + id);
    seen[id] = true;
    assert.ok(ORDER.indexOf(id) !== -1, id);
  });
  assert.ok(seen[round.answer], "answer missing");
  assert.strictEqual(round.key, ids.slice().sort().join("+"));
}

/* 1. Existing 6-part loader checks */
assert.deepStrictEqual(questions.order.map(function (part) { return part.id; }), ORDER);

var game = questions.play(mulberry32(2));
assert.strictEqual(game.length, 6);
game.forEach(function (round, index) {
  checkLoaderRound(round);
  assert.strictEqual(round.answer, ORDER[index], "parts stay in build order");
  assert.strictEqual(round.index, index);
  if (index) assert.notStrictEqual(round.key, game[index - 1].key, "same set twice in a row");
});

var rng = mulberry32(4);
var slots = [0, 0, 0];
var prev = "";
var i;
for (i = 0; i < 180; i++) {
  var round = questions.makeRound(rng, i % 6, prev);
  checkLoaderRound(round);
  assert.strictEqual(round.answer, ORDER[i % 6]);
  assert.notStrictEqual(round.key, prev, "same set twice in a row");
  prev = round.key;
  var at = round.choices.findIndex(function (choice) { return choice.id === round.answer; });
  slots[at] += 1;
}
slots.forEach(function (count, index) {
  assert.ok(count > 20, "loader answer position " + index + " only came up " + count);
});

var stuck = questions.makeRound(function () { return 0; }, 0, "");
var other = questions.makeRound(function () { return 0; }, 0, stuck.key);
assert.notStrictEqual(other.key, stuck.key, "a fixed roll still changes the set");

var mate = { "rear-wheel": "front-wheel", "front-wheel": "rear-wheel" };
var seed;
for (seed = 1; seed <= 40; seed++) {
  var roll = mulberry32(seed);
  var step;
  for (step = 0; step < ORDER.length; step++) {
    var asked = questions.makeRound(roll, step, "");
    var ids = asked.choices.map(function (choice) { return choice.id; });
    if (mate[asked.answer]) {
      assert.ok(ids.indexOf(mate[asked.answer]) === -1, asked.answer + " must not offer " + mate[asked.answer]);
    }
    var built = ORDER.slice(0, step);
    var fresh = ORDER.slice(step + 1).filter(function (id) { return id !== mate[asked.answer]; });
    if (fresh.length >= 2) {
      ids.forEach(function (id) {
        if (id === asked.answer) return;
        assert.ok(built.indexOf(id) === -1, asked.answer + " distractor " + id + " is already built");
      });
    }
  }
}

/* 2. Expanded concrete question bank checks */
var bank = questions.bank;
assert.ok(Array.isArray(bank), "bank is an array");
assert.ok(bank.length >= 180, "expected >= 180 concrete bank questions, got " + bank.length);
assert.strictEqual(questions.totalCount, ORDER.length + bank.length);

var ABSTRACT_RE = /\b(letter|phonics|alphabet|spell|vowel|consonant|starts with|ends with|rhymes? with)\b/i;
var SINGLE_LETTER_PROMPT_RE = /^find (?:the )?[a-z][!?.]?$/i;
var BANNED_RE = /\b(knife|giraffe|gnome|phone|cereal|ship|chair|sock|pig|moon)\b/i;

var seenIds = {};
var seenPrompts = {};
var categoryCounts = {};

ORDER.forEach(function (part) {
  var prompt = ("Find the " + part.name + "!").trim().toLowerCase();
  seenIds[part.id] = true;
  seenPrompts[prompt] = true;
});

bank.forEach(function (item) {
  assert.ok(item.id && !seenIds[item.id], "duplicate or missing id: " + item.id);
  seenIds[item.id] = true;

  var promptKey = String(item.say || "").trim().toLowerCase();
  assert.ok(promptKey.length > 0, "empty prompt for " + item.id);
  assert.ok(!seenPrompts[promptKey], "duplicate prompt: " + item.say + " (" + item.id + ")");
  seenPrompts[promptKey] = true;

  assert.ok(!ABSTRACT_RE.test(item.say), "abstract letter/phonics prompt: " + item.say);
  assert.ok(!ABSTRACT_RE.test(item.label || ""), "abstract letter/phonics label: " + item.label);
  assert.ok(!SINGLE_LETTER_PROMPT_RE.test(item.say), "single-letter prompt: " + item.say);
  assert.ok(!BANNED_RE.test(item.say), "banned word in prompt: " + item.say);
  assert.ok(!BANNED_RE.test(item.name || ""), "banned word in name: " + item.name);
  assert.ok(!BANNED_RE.test(item.label || ""), "banned word in label: " + item.label);
  assert.notStrictEqual(item.say, "How many rocks?");

  if (item.kind === "color" || item.kind === "shape" || item.kind === "count") {
    assert.ok(String(item.svg || "").indexOf("data:image/svg+xml;utf8,") === 0, item.id + " must use inline SVG data URI");
    var decodedSvg = decodeURIComponent(String(item.svg).slice("data:image/svg+xml;utf8,".length));
    var svgNoNs = decodedSvg.split("http://www.w3.org/2000/svg").join("");
    assert.strictEqual(svgNoNs.indexOf("http://"), -1, item.id + " has external http URL");
    assert.strictEqual(svgNoNs.indexOf("https://"), -1, item.id + " has external https URL");
  } else {
    assert.ok(item.emoji && item.emoji.length > 0, item.id + " must have an emoji visual");
  }

  categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
});

["animals", "trucks", "colors", "shapes", "counting", "objects", "nature", "parsha", "hebrew", "russian"].forEach(function (cat) {
  assert.ok((categoryCounts[cat] || 0) >= 10, "category " + cat + " has fewer than 10 items: " + categoryCounts[cat]);
});

/* Zero external URLs in questions.js (standard SVG XML namespace URI is allowed) */
var qSrc = fs.readFileSync(path.join(__dirname, "questions.js"), "utf8");
var qNoNs = qSrc.split("http://www.w3.org/2000/svg").join("");
assert.strictEqual(qNoNs.indexOf("http://"), -1, "no external http URLs in questions.js");
assert.strictEqual(qNoNs.indexOf("https://"), -1, "no external https URLs in questions.js");
assert.strictEqual(qSrc.indexOf("AudioContext"), -1, "no AudioContext in questions.js");
assert.strictEqual(qSrc.indexOf("speechSynthesis"), -1, "no speechSynthesis in questions.js");

/* 3. Persistent localStorage no-repeat deck rotation + reshuffle boundary + shuffled answer positions */
var storage = makeMemoryStorage();
var deck = questions.createDeck({ category: "all", storage: storage, rng: mulberry32(42) });
assert.strictEqual(deck.size, bank.length);
assert.strictEqual(deck.remaining(), bank.length);

var firstCycle = {};
var lastCycleRound = null;
var bankSlots = [0, 0, 0];
for (i = 0; i < bank.length; i++) {
  var q = deck.draw();
  assert.strictEqual(q.choices.length, 3, "bank round has 3 choices");
  assert.ok(!firstCycle[q.id], "question repeated before deck exhaustion: " + q.id + " at draw " + i);
  firstCycle[q.id] = true;

  var cIds = q.choices.map(function (c) { return c.id; });
  assert.strictEqual(new Set(cIds).size, 3, "duplicate choice in " + q.id);
  var ansIdx = cIds.indexOf(q.answer);
  assert.ok(ansIdx !== -1, "answer missing in choices for " + q.id);
  bankSlots[ansIdx] += 1;

  if (q.kind === "count") {
    var counts = q.choices.map(function (c) { return c.count; });
    assert.strictEqual(new Set(counts).size, 3, "counting round must have 3 distinct counts");
  }
  if (q.emoji) {
    var emojis = q.choices.map(function (c) { return c.emoji; });
    assert.strictEqual(new Set(emojis).size, 3, "picture round must have 3 distinct emojis: " + q.id);
  }
  lastCycleRound = q;
}
assert.strictEqual(Object.keys(firstCycle).length, bank.length, "entire bank covered in one cycle");
assert.strictEqual(deck.remaining(), 0, "deck exhausted cleanly");

bankSlots.forEach(function (count, index) {
  assert.ok(count > 35, "bank answer slot " + index + " under-represented: " + count);
});

/* Next draw reshuffles and must not immediately repeat the last question */
var afterWrap = deck.draw();
assert.notStrictEqual(afterWrap.id, lastCycleRound.id, "reshuffle must not immediately repeat last question");

/* Reload continuity: a fresh deck instance reading the same localStorage continues without repeats */
var reloadStorage = makeMemoryStorage();
var d1 = questions.createDeck({ category: "animals", storage: reloadStorage, rng: mulberry32(99) });
var seenReload = {};
var half = Math.floor(d1.size / 2);
for (i = 0; i < half; i++) {
  var r1 = d1.draw();
  assert.ok(!seenReload[r1.id]);
  seenReload[r1.id] = true;
}
var d2 = questions.createDeck({ category: "animals", storage: reloadStorage, rng: mulberry32(123) });
assert.strictEqual(d2.remaining(), d1.size - half, "reloaded deck preserves remaining count");
for (i = half; i < d1.size; i++) {
  var r2 = d2.draw();
  assert.ok(!seenReload[r2.id], "reloaded deck repeated " + r2.id);
  seenReload[r2.id] = true;
}
assert.strictEqual(Object.keys(seenReload).length, d1.size, "reloaded deck finished entire category without repeats");

/* Per-category deck test across multiple reshuffles */
["colors", "shapes", "counting"].forEach(function (cat) {
  var catStore = makeMemoryStorage();
  var catDeck = questions.createDeck({ category: cat, storage: catStore, rng: mulberry32(7) });
  var prevId = "";
  var cycle;
  for (cycle = 0; cycle < 3; cycle++) {
    var seenCat = {};
    var k;
    for (k = 0; k < catDeck.size; k++) {
      var item = catDeck.draw();
      assert.strictEqual(item.category, cat);
      assert.ok(!seenCat[item.id], cat + " repeated in cycle " + cycle + ": " + item.id);
      assert.notStrictEqual(item.id, prevId, cat + " repeated back-to-back across boundary");
      seenCat[item.id] = true;
      prevId = item.id;
    }
  }
});

/* Fixed-RNG boundary check: even with constant rng returning 0, reshuffle swaps index 0 away from lastId */
var fixedStore = makeMemoryStorage();
var fixedDeck = questions.createDeck({ category: "colors", storage: fixedStore, rng: function () { return 0; } });
var lastFixed = "";
for (i = 0; i < fixedDeck.size * 2; i++) {
  var fd = fixedDeck.draw();
  assert.notStrictEqual(fd.id, lastFixed, "fixed rng still avoids back-to-back repeat");
  lastFixed = fd.id;
}

console.log(
  "Bernie question checks passed (" +
  questions.totalCount + " total concrete questions: " +
  ORDER.length + " loader + " + bank.length + " bank across " +
  Object.keys(categoryCounts).length + " categories)."
);
