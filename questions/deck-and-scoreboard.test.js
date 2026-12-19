/* Comprehensive tests for expanded banks, persistent no-repeat deck
   rotation, shuffled answer positions, shared scoreboard, no-redo on
   wrong answer, and text search bar support. */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createStorage() {
  var data = {};
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem: function (k, v) { data[k] = String(v); },
    removeItem: function (k) { delete data[k]; },
    dump: function () { return JSON.parse(JSON.stringify(data)); }
  };
}

var fakeStorage = createStorage();
global.localStorage = fakeStorage;

global.Q_VERBAL = require("./verbal.js");
global.Q_ENGLISH = require("./english.js");
global.Q_HEBREW = require("./hebrew.js");
global.Q_RUSSIAN = require("./russian.js");
global.Q_PARSHA = require("./parsha.js");
global.QMath = require("./math.js");
var bank = require("./bank.js");
var ask = require("./ask.js");

global.BB_PARSHA_QUESTIONS = require("../brain-break/parsha.js");
global.BB_PARSHA_NAMES = require("../brain-break/schedule.js").names || {};
global.BB_SCHEDULE = require("../brain-break/schedule.js").rows || [];
global.BB_VOCAB = require("../brain-break/vocab.js");
var bbEngine = require("../brain-break/engine.js");

/* 1. Large counts & zero duplicate prompts & unmutated source arrays */
var staticBanks = {
  verbal: global.Q_VERBAL,
  english: global.Q_ENGLISH,
  hebrew: global.Q_HEBREW,
  russian: global.Q_RUSSIAN,
  parsha: global.Q_PARSHA
};
Object.keys(staticBanks).forEach(function (subject) {
  var items = staticBanks[subject];
  assert.strictEqual(items.length, 350, subject + " expected 350 items, got " + items.length);
  var seenPrompts = {};
  var perLevel = {};
  items.forEach(function (it) {
    assert.ok(!seenPrompts[it.prompt], subject + " duplicate prompt: " + it.prompt);
    seenPrompts[it.prompt] = true;
    perLevel[it.level] = (perLevel[it.level] || 0) + 1;
    assert.strictEqual(it.choices[0], it.answer, subject + " source mutated at " + it.id);
    assert.ok(it.choices.indexOf(it.answer) !== -1, subject + " answer missing in choices: " + it.id);
  });
  for (var lv = 1; lv <= 10; lv++) {
    assert.strictEqual(perLevel[lv], 35, subject + " level " + lv + " expected 35");
  }
});

/* Verify Brain Break expanded banks */
assert.ok(global.BB_PARSHA_QUESTIONS.length >= 370, "BB parsha should be >= 370");
assert.ok(global.BB_VOCAB.length >= 170, "BB vocab should be >= 170");
var bbSeen = {};
global.BB_PARSHA_QUESTIONS.forEach(function (q) {
  assert.ok(!bbSeen[q.q], "BB duplicate parsha prompt: " + q.q);
  bbSeen[q.q] = true;
  assert.strictEqual(q.choices[0], q.answer, "BB source mutated at " + q.id);
});

/* 2. Persistent no-repeat deck rotation in QuestionBank */
bank.resetDeck();
var rng = bbEngine.mulberry32(42);
var seenIds = {};
var slotCounts = [0, 0, 0, 0];
var lastId = null;
for (var i = 0; i < 35; i++) {
  var q = bank.drawNext("parsha", 4, { kid: "joyce", rng: rng });
  assert.ok(!seenIds[q.id], "Repeated question before deck exhausted: " + q.id);
  seenIds[q.id] = true;
  slotCounts[q.choices.indexOf(q.answer)] += 1;
  lastId = q.id;
}
assert.strictEqual(Object.keys(seenIds).length, 35, "Expected all 35 unique items in one cycle");
/* Deck is now empty: next draw reshuffles and MUST NOT immediately repeat lastId */
var afterReshuffle = bank.drawNext("parsha", 4, { kid: "joyce", rng: rng });
assert.notStrictEqual(afterReshuffle.id, lastId, "Immediate repeat across reshuffle boundary!");
/* Verify persisted in localStorage */
var savedDecks = JSON.parse(fakeStorage.getItem(bank.DECK_KEY));
assert.ok(savedDecks["joyce:parsha:4"], "Deck should persist in localStorage");
assert.strictEqual(savedDecks["joyce:parsha:4"].remaining.length, 34);
/* Verify source array remained unmutated */
global.Q_PARSHA.forEach(function (it) {
  assert.strictEqual(it.choices[0], it.answer, "Source array mutated after deck draws");
});
/* Verify answers are shuffled across slots (not stuck in slot 0) */
assert.ok(slotCounts[0] < 25 && slotCounts[1] > 0 && slotCounts[2] > 0 && slotCounts[3] > 0,
  "Answer slots should be spread out: " + slotCounts.join(","));

/* Verify math drawNext works & avoids immediate repeat */
var mathFirst = bank.drawNext("math", 1, { kid: "joyce", rng: rng });
var mathSeen = {};
mathSeen[mathFirst.prompt] = true;
for (var m = 0; m < 40; m++) {
  var mq = bank.drawNext("math", 1, { kid: "joyce", rng: rng });
  assert.ok(!mathSeen[mq.prompt], "Math repeated prompt within 40 draws: " + mq.prompt);
  mathSeen[mq.prompt] = true;
}

/* 3. Persistent no-repeat deck rotation in Brain Break engine */
var pool = ["a", "b", "c", "d", "e"];
var deck = { remaining: [], last: null };
var drawn = [];
var prev = null;
for (var step = 0; step < 15; step++) {
  var res = bbEngine.nextFromDeck(pool, deck, rng);
  deck = res.deck;
  if (prev !== null) assert.notStrictEqual(res.id, prev, "BB deck repeated immediately");
  prev = res.id;
  drawn.push(res.id);
}
for (var cycle = 0; cycle < 3; cycle++) {
  var slice = drawn.slice(cycle * 5, (cycle + 1) * 5);
  var uniq = {};
  slice.forEach(function (x) { uniq[x] = true; });
  assert.strictEqual(Object.keys(uniq).length, 5, "BB deck cycle " + cycle + " missed items");
}

/* Check pickParshaFromDeck & generateTranslateFromDeck */
var reading = { date: "2026-10-17", kind: "parsha", ids: ["bereshit"], title: "Bereshit" };
var pDeck = { remaining: [], last: null };
var pDraw1 = bbEngine.pickParshaFromDeck(1, rng, reading, pDeck);
var pDraw2 = bbEngine.pickParshaFromDeck(1, rng, reading, pDraw1.deck);
assert.notStrictEqual(pDraw1.question.id, pDraw2.question.id);

var tDeck = { remaining: [], last: null };
var tDraw1 = bbEngine.generateTranslateFromDeck(2, rng, 0, tDeck);
var tDraw2 = bbEngine.generateTranslateFromDeck(2, rng, tDraw1.nextDirIndex, tDraw1.deck);
assert.ok(tDraw1.question.word && tDraw2.question.word);
assert.notStrictEqual(tDraw1.question.id.split("-")[1], tDraw2.question.id.split("-")[1]);

/* 4. Scoreboard tracking, streak reset, best streak, and localStorage persistence */
bank.scoreboard.reset();
var b1 = bank.scoreboard.record("math", true);
assert.strictEqual(b1.streak, 1);
assert.strictEqual(b1.bestStreak, 1);
bank.scoreboard.record("parsha", true);
var b3 = bank.scoreboard.record("hebrew", true);
assert.strictEqual(b3.streak, 3);
assert.strictEqual(b3.bestStreak, 3);
var b4 = bank.scoreboard.record("russian", false);
assert.strictEqual(b4.streak, 0, "Wrong answer must reset streak to 0");
assert.strictEqual(b4.bestStreak, 3, "Best streak must remain 3");
bank.scoreboard.record("english", true);
bank.scoreboard.record("verbal", true);
var sum = bank.scoreboard.summary();
assert.strictEqual(sum.correct, 5);
assert.strictEqual(sum.total, 6);
assert.strictEqual(sum.streak, 2);
assert.strictEqual(sum.bestStreak, 3);
assert.strictEqual(sum.categories.math.correct, 1);
assert.strictEqual(sum.categories.russian.correct, 0);
assert.strictEqual(sum.categories.russian.total, 1);
var persistedBoard = JSON.parse(fakeStorage.getItem(bank.SCORE_KEY));
assert.strictEqual(persistedBoard.bestStreak, 3);
assert.strictEqual(persistedBoard.categories.hebrew.correct, 1);

/* Brain Break scoreboard helper uses identical schema */
var bbBoard = bbEngine.freshScoreboard();
bbEngine.recordScore(bbBoard, bbEngine.categoryForBreakQuestion({ subject: "math" }), true);
bbEngine.recordScore(bbBoard, bbEngine.categoryForBreakQuestion({ subject: "words" }), true);
bbEngine.recordScore(bbBoard, bbEngine.categoryForBreakQuestion({ subject: "translate", wordLang: "en", targetLang: "he" }), false);
assert.strictEqual(bbBoard.streak, 0);
assert.strictEqual(bbBoard.bestStreak, 2);
assert.strictEqual(bbBoard.categories.math.correct, 1);
assert.strictEqual(bbBoard.categories.verbal.correct, 1);
assert.strictEqual(bbBoard.categories.hebrew.total, 1);
assert.strictEqual(bbBoard.categories.hebrew.correct, 0);

/* 5. No-redo on wrong answer */
var round = {
  questions: [{ id: "q1", subject: "math", prompt: "2x + 3 = 11" }],
  correctCount: 0,
  wrongCount: 0,
  requiredCorrect: 3
};
var afterWrong = bbEngine.handleWrongAnswer(round, round.questions[0], function (subj, missed) {
  return { id: "q2", subject: subj, prompt: "3x - 2 = 10", replacedId: missed.id };
});
assert.strictEqual(afterWrong.correctCount, 0, "Wrong answer must not increment correctCount");
assert.strictEqual(afterWrong.wrongCount, 1);
assert.strictEqual(afterWrong.questions.length, 2, "Must append a fresh replacement question");
assert.notStrictEqual(afterWrong.questions[1].id, round.questions[0].id);

/* 6. Search bar logic + UI source checks */
var parshaHits = bank.search("Shabbat");
assert.ok(parshaHits.length >= 3, "Expected Shabbat search hits");
var ruHits = bank.search("молоко");
assert.ok(ruHits.length >= 1, "Expected Russian search hits");
var heHits = bank.search("שָׁלוֹם");
assert.ok(heHits.length >= 1, "Expected Hebrew search hits");
var bbHits = bbEngine.searchContent("Noach");
assert.ok(bbHits.length >= 1, "Expected BB search hits for Noach");
var bbVocabHits = bbEngine.searchContent("elephant");
assert.ok(bbVocabHits.length >= 1, "Expected BB vocab search hits");

/* Verify both UIs expose <input type="search"> and scoreboard, and no retries in BB */
var askSrc = fs.readFileSync(path.join(__dirname, "ask.js"), "utf8");
assert.ok(askSrc.indexOf('input.type = "search"') !== -1, "ask.js must include text search input");
assert.ok(askSrc.indexOf("q-scoreboard") !== -1, "ask.js must render scoreboard");
var bbSrc = fs.readFileSync(path.join(__dirname, "..", "brain-break", "brain-break.js"), "utf8");
assert.ok(bbSrc.indexOf('input.type = "search"') !== -1, "brain-break.js must include text search input");
assert.ok(bbSrc.indexOf("bb-scoreboard") !== -1, "brain-break.js must render scoreboard");
assert.ok(bbSrc.indexOf("handleWrongAnswer") !== -1, "brain-break.js must use no-redo replacement");
assert.ok(bbSrc.indexOf("generateTranslateFromDeck") !== -1 && bbSrc.indexOf("pickParshaFromDeck") !== -1,
  "brain-break.js must use persistent deck rotation");

/* Preserve Ask._shuffle identity check */
assert.strictEqual(ask._shuffle, require("./shuffle.js"));

console.log("Deck, scoreboard, no-redo, and search checks passed!");
