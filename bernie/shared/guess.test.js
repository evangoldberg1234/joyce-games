/* A wrong tap locks the round so Bernie never redoes a missed question:
   show brief wrong feedback, advance to a fresh question, and ignore repeat taps.
   A right tap awards once and ignores repeat taps.
   Also verifies persistent scoreboard tracking and streak reset. */
var assert = require("assert");
var guess = require("./guess.js");
var scoreboardMod = require("./scoreboard.js");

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

var state = guess.createState();
var missed = guess.answer(state, false);
assert.strictEqual(missed.greyChoice, true);
assert.strictEqual(missed.wrong, true);
assert.strictEqual(missed.earned, false);
assert.strictEqual(missed.advance, true, "wrong answer advances to a fresh question");
assert.strictEqual(missed.say, "Try again");
assert.strictEqual(missed.ignore, false);
assert.strictEqual(missed.revoke, false);
assert.strictEqual(missed.cooldown, false);

/* No redo on the missed round: both right and wrong taps are ignored */
var redoRight = guess.answer(state, true);
assert.strictEqual(redoRight.ignore, true, "cannot redo a missed question with the right tap");
assert.strictEqual(redoRight.earned, false);
assert.strictEqual(redoRight.advance, false);
assert.strictEqual(redoRight.say, "");
assert.notStrictEqual(redoRight.say, "Listen first");

var redoWrong = guess.answer(state, false);
assert.strictEqual(redoWrong.ignore, true, "cannot tap wrong twice on the same round");
assert.strictEqual(redoWrong.earned, false);
assert.notStrictEqual(redoWrong.say, "Listen first");

/* Advancing opens a fresh question where a right tap earns */
guess.nextQuestion(state);
var fresh = guess.answer(state, true);
assert.strictEqual(fresh.earned, true);
assert.strictEqual(fresh.advance, true);
assert.strictEqual(fresh.wrong, false);
assert.strictEqual(fresh.say, "Yes!");
assert.strictEqual(guess.answer(state, true).ignore, true, "a second tap does not award again");
assert.strictEqual(guess.answer(state, true).earned, false);

/* Scoreboard persistence, per-category tracking, and streak reset */
var storage = makeMemoryStorage();
var sb = scoreboardMod.createScoreboard({ storage: storage });
assert.deepStrictEqual(sb.getStats("animals").overall, { correct: 0, total: 0, streak: 0, bestStreak: 0 });

sb.record("animals", true);
sb.record("trucks", true);
var afterTwo = sb.record("animals", true);
assert.deepStrictEqual(afterTwo.overall, { correct: 3, total: 3, streak: 3, bestStreak: 3 });
assert.deepStrictEqual(afterTwo.category, { correct: 2, total: 2, streak: 2, bestStreak: 2 });
assert.deepStrictEqual(sb.getStats("trucks").category, { correct: 1, total: 1, streak: 1, bestStreak: 1 });

/* Wrong answer awards no points, resets streak to 0, increments total, keeps bestStreak */
var afterMiss = sb.record("animals", false);
assert.deepStrictEqual(afterMiss.overall, { correct: 3, total: 4, streak: 0, bestStreak: 3 });
assert.deepStrictEqual(afterMiss.category, { correct: 2, total: 3, streak: 0, bestStreak: 2 });
assert.deepStrictEqual(sb.getStats("trucks").category, { correct: 1, total: 1, streak: 1, bestStreak: 1 }, "unrelated category streak untouched");

/* Persists across reload (new instance on same localStorage) */
var reloaded = scoreboardMod.createScoreboard({ storage: storage });
assert.deepStrictEqual(reloaded.getStats("animals").overall, { correct: 3, total: 4, streak: 0, bestStreak: 3 });
assert.deepStrictEqual(reloaded.getStats("animals").category, { correct: 2, total: 3, streak: 0, bestStreak: 2 });

reloaded.record("loader", true);
assert.deepStrictEqual(reloaded.getStats("loader").overall, { correct: 4, total: 5, streak: 1, bestStreak: 3 });
assert.deepStrictEqual(reloaded.getStats("loader").category, { correct: 1, total: 1, streak: 1, bestStreak: 1 });

reloaded.reset();
assert.deepStrictEqual(reloaded.getStats("loader").overall, { correct: 0, total: 0, streak: 0, bestStreak: 0 });

console.log("Bernie guess & scoreboard checks passed.");
