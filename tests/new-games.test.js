/* Unit tests for Math Tetris, Math Wizard Bros, Bernie Loader-to-Excavator,
   and shared escalating math challenge generator.
   Run: node tests/new-games.test.js */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");
var MathGen = require(path.join(ROOT, "js/math-challenge.js"));
var Tetris = require(path.join(ROOT, "tetris/engine.js"));
var WizardLevels = require(path.join(ROOT, "math-wizard/levels.js"));
var Wizard = require(path.join(ROOT, "math-wizard/engine.js"));
var GrowStages = require(path.join(ROOT, "bernie/loader-grow/stages.js"));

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

/* ---------- 1. Shared Escalating Math Generator ---------- */
(function testMathChallenge() {
  var rng = mulberry32(42);
  for (var tier = 1; tier <= 10; tier++) {
    var history = MathGen.createHistory(20);
    var prevKey = null;
    var slots = [0, 0, 0, 0];
    var sawExpected = false;

    for (var i = 0; i < 240; i++) {
      var q = MathGen.generate(tier, { rng: rng, history: history });
      assert.strictEqual(q.tier, tier, "tier mismatch");
      assert.ok(q.prompt && q.prompt.length > 3, "empty prompt tier " + tier);
      assert.ok(q.hint && q.hint.length > 10, "empty hint tier " + tier);
      assert.strictEqual(q.choices.length, 4, "must have 4 choices");
      assert.strictEqual(new Set(q.choices).size, 4, "duplicate choice in " + q.prompt + ": " + q.choices.join(","));
      var idx = q.choices.indexOf(q.answer);
      assert.ok(idx >= 0 && idx <= 3, "answer missing from choices");
      assert.strictEqual(idx, q.answerIndex, "answerIndex mismatch");
      assert.notStrictEqual(q.key, prevKey, "back-to-back repeat at tier " + tier + ": " + q.key);
      prevKey = q.key;
      slots[idx] += 1;

      if (tier === 1 && /[+\u2212]/.test(q.prompt)) sawExpected = true;
      if (tier === 2 && /[\u00D7\u00F7]/.test(q.prompt)) sawExpected = true;
      if (tier === 3 && (/[()]/.test(q.prompt) || (/[+\u2212]/.test(q.prompt) && /[\u00D7\u00F7]/.test(q.prompt)))) sawExpected = true;
      if (tier === 4 && (/\/|Next:/.test(q.prompt))) sawExpected = true;
      if (tier >= 5 && /Solve:|f\(/.test(q.prompt)) sawExpected = true;
      if (tier === 7 && /Ratio:|x.*\u00B2|\u221A|x \+ .*x/.test(q.prompt)) sawExpected = true;
    }

    assert.ok(sawExpected, "tier " + tier + " did not emit expected difficulty style");
    slots.forEach(function (count, sIdx) {
      assert.ok(count >= 35, "tier " + tier + " answer slot " + sIdx + " skewed: " + count + "/240");
    });
  }
  assert.ok(MathGen.tierName(9) !== MathGen.tierName(10), "tier names keep scaling past tier 8");
  console.log("Math challenge checks passed (tiers 1-10, anti-repeat, uniform shuffling).");
})();

/* ---------- 2. Math Tetris Engine ---------- */
(function testTetris() {
  var st = Tetris.createState({ rng: mulberry32(99), linesPerRound: 4 });
  assert.strictEqual(st.board.length, 20);
  assert.strictEqual(st.board[0].length, 10);
  assert.ok(st.current && st.queue.length >= 3);

  var gy = Tetris.getGhostY(st);
  assert.ok(gy >= st.current.y && gy < 20);

  // Hold piece swaps once per drop and locks until next piece
  var firstType = st.current.type;
  assert.strictEqual(Tetris.holdPiece(st), true);
  assert.strictEqual(st.hold, firstType);
  assert.strictEqual(Tetris.holdPiece(st), false, "cannot hold twice before locking");

  // Hard drop locks and allows hold again
  Tetris.hardDrop(st);
  assert.strictEqual(st.canHold, true);

  // Fill 4 full rows except last column, drop vertical I-piece to trigger line clear & round break
  for (var r = 16; r < 20; r++) {
    for (var c = 0; c < 10; c++) {
      st.board[r][c] = c === 9 ? null : "T";
    }
  }
  st.current = { type: "I", rot: 1, x: 7, y: 12 };
  var dropRes = Tetris.hardDrop(st);
  assert.strictEqual(dropRes.cleared.length, 4, "should clear 4 lines (Tetris)");
  var fin = Tetris.finishLineClear(st);
  assert.strictEqual(fin.triggeredBreak, true, "clearing 4 lines triggers math round break");
  assert.strictEqual(st.pendingRoundBreak, true);

  var prevScore = st.score;
  Tetris.advanceAfterMath(st, 250);
  assert.strictEqual(st.round, 2);
  assert.strictEqual(st.level, 2);
  assert.strictEqual(st.mathStreak, 1);
  assert.strictEqual(st.pendingRoundBreak, false);
  assert.ok(st.score > prevScore, "math round bonus awarded");
  console.log("Math Tetris engine checks passed.");
})();

/* ---------- 3. Math Wizard Bros Engine & Levels ---------- */
(function testMathWizard() {
  var all = WizardLevels.getLevels();
  assert.strictEqual(all.length, 32, "must have 32 levels");
  var ops = new Set();
  all[0].treats.forEach(function (t) { ops.add(t.op); });
  ["+", "\u2212", "\u00D7", "\u00F7"].forEach(function (op) {
    assert.ok(ops.has(op), "missing math rune operator " + op + " in 1-1");
  });

  var deaths = [];
  var st = Wizard.createGameState(0, {
    onDeath: function (info) { deaths.push(info); }
  });
  // Death 1
  Wizard.loseLife(st);
  assert.strictEqual(st.awaitingBrainBreak, true);
  assert.strictEqual(deaths.length, 1);
  assert.strictEqual(deaths[0].deathCount, 1);

  // Double-death ignored while break modal is open
  Wizard.loseLife(st);
  assert.strictEqual(deaths.length, 1);

  // Respawn resumes play and awards bonus
  var s0 = st.score;
  Wizard.respawnAfterBrainBreak(st);
  assert.strictEqual(st.awaitingBrainBreak, false);
  assert.strictEqual(st.phase, "playing");
  assert.strictEqual(st.score, s0 + 250);

  // Death 2 escalates deathCount to 2
  Wizard.loseLife(st);
  assert.strictEqual(deaths.length, 2);
  assert.strictEqual(deaths[1].deathCount, 2);

  // Pit fall triggers death break immediately!
  Wizard.respawnAfterBrainBreak(st);
  st.player.y = 900;
  Wizard.step(st, {}, 0.016);
  assert.strictEqual(deaths.length, 3);
  assert.strictEqual(deaths[2].deathCount, 3);
  assert.strictEqual(deaths[2].livesLeft, 0);
  assert.strictEqual(deaths[2].gameOver, true);
  assert.strictEqual(st.gameOver, true);
  assert.strictEqual(st.phase, "gameover");

  // Mid-level respawn must NOT bypass Game Over!
  Wizard.respawnAfterBrainBreak(st);
  assert.strictEqual(st.gameOver, true);
  assert.strictEqual(st.lives, 0);
  assert.strictEqual(st.phase, "gameover");

  // Lives & run score carry across level transitions (e.g., 1-1 -> 1-2) without resetting to full
  var runDeaths = [];
  var gameOvers = [];
  var lv1 = Wizard.createGameState(0, {
    onDeath: function (info) { runDeaths.push(info); },
    onGameOver: function (info) { gameOvers.push(info); }
  });
  assert.strictEqual(lv1.lives, 3);
  assert.strictEqual(lv1.maxLives, 3);
  Wizard.loseLife(lv1);
  assert.strictEqual(lv1.lives, 2);
  assert.strictEqual(lv1.gameOver, false);
  Wizard.respawnAfterBrainBreak(lv1);
  lv1.score = 1200;
  lv1.treats = 7;
  lv1.kittensFound = 2;
  Wizard.setPlayerPower(lv1, "yarn");

  var lv2 = Wizard.createNextLevelState(lv1);
  assert.strictEqual(lv2.code, "1-2", "advances to 1-2");
  assert.strictEqual(lv2.lives, 2, "remaining lives carry over across level transition");
  assert.strictEqual(lv2.maxLives, 3, "full starting maxLives remains 3");
  assert.strictEqual(lv2.score, 1200, "run score carries across level transition");
  assert.strictEqual(lv2.treats, 0, "per-level runes reset on new level");
  assert.strictEqual(lv2.kittensFound, 0, "per-level owls reset on new level");
  assert.strictEqual(lv2.player.power, "yarn", "power-up carries across level transition");
  assert.strictEqual(lv2.deathCount, 1, "escalating deathCount carries across level transition");

  // Extra life (1-UP) also carries across level transitions (1-2 -> 1-3)
  lv2.lives += 1; // 3 lives -> 1-UP -> 4 would also carry; test 2 -> 3 -> 4
  lv2.lives = 4;
  var lv3 = Wizard.createNextLevelState(lv2);
  assert.strictEqual(lv3.code, "1-3");
  assert.strictEqual(lv3.lives, 4, "extra lives carry across levels");

  // Lose all remaining lives on 1-3 -> triggers Game Over
  lv3.lives = 1;
  Wizard.loseLife(lv3);
  assert.strictEqual(lv3.lives, 0);
  assert.strictEqual(lv3.gameOver, true);
  assert.strictEqual(lv3.phase, "gameover");
  assert.strictEqual(lv3.awaitingBrainBreak, true);
  assert.strictEqual(gameOvers.length, 1);
  assert.strictEqual(gameOvers[0].code, "1-3");
  assert.strictEqual(gameOvers[0].livesLeft, 0);

  // Best score persists in save while fresh run resets to World 1-1, full lives, score 0
  var mem = {};
  var mockStorage = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    setItem: function (k, v) { mem[k] = String(v); }
  };
  var sv = Wizard.defaultSave();
  Wizard.recordLevelClear(sv, { index: 0, code: "1-1", score: 1200, levelScore: 1200, treats: 7, kittens: 2 }, mockStorage);
  Wizard.recordLevelClear(sv, { index: 1, code: "1-2", score: 1900, levelScore: 700, treats: 5, kittens: 1 }, mockStorage);
  assert.strictEqual(sv.totalScore, 1900, "totalScore must not double-count carried run score");
  assert.strictEqual(sv.bestScore, 1900, "bestScore tracks high run score");
  Wizard.recordBestScore(sv, 2350, mockStorage);
  sv.deathCount = lv3.deathCount;
  Wizard.writeSave(sv, mockStorage);
  var reloaded = Wizard.loadSave(mockStorage);
  assert.strictEqual(reloaded.bestScore, 2350, "bestScore persists across save/load");
  assert.strictEqual(reloaded.deathCount, 2, "deathCount persists across save/load");

  var fresh = Wizard.restartAfterGameOver(lv3);
  assert.strictEqual(fresh.code, "1-1", "Game Over restart resets to World 1-1");
  assert.strictEqual(fresh.levelIndex, 0);
  assert.strictEqual(fresh.lives, 3, "Game Over restart restores full starting lives (3)");
  assert.strictEqual(fresh.maxLives, 3);
  assert.strictEqual(fresh.score, 0, "Game Over restart resets score to 0");
  assert.strictEqual(fresh.treats, 0, "Game Over restart resets runes to 0");
  assert.strictEqual(fresh.kittensFound, 0, "Game Over restart resets owls to 0");
  assert.strictEqual(fresh.player.power, "small", "Game Over restart resets power-up");
  assert.strictEqual(fresh.gameOver, false, "no stale gameOver flag");
  assert.strictEqual(fresh.awaitingBrainBreak, false, "no stale awaitingBrainBreak flag");
  assert.strictEqual(fresh.phase, "playing", "resumes cleanly in playing phase");
  assert.strictEqual(fresh.deathCount, lv3.deathCount, "escalating Brain Break tier keeps climbing");

  // Kid mode Game Over restart restores 5 hearts and big wizard
  var kidSt = Wizard.createGameState(2, { kidMode: true, lives: 1, score: 800 });
  Wizard.loseLife(kidSt);
  assert.strictEqual(kidSt.gameOver, true);
  var kidFresh = Wizard.restartAfterGameOver(kidSt);
  assert.strictEqual(kidFresh.code, "1-1");
  assert.strictEqual(kidFresh.lives, 5);
  assert.strictEqual(kidFresh.maxLives, 5);
  assert.strictEqual(kidFresh.score, 0);
  assert.strictEqual(kidFresh.player.power, "big");

  console.log("Math Wizard Bros checks passed (32 levels, runes, per-death escalation, carried lives, Game Over reset).");
})();

/* ---------- 4. Bernie Loader-to-Excavator Stages ---------- */
(function testBernieGrow() {
  assert.strictEqual(GrowStages.STAGES.length, 5);
  assert.strictEqual(GrowStages.STAGES[0].kind, "loader");
  assert.strictEqual(GrowStages.STAGES[3].kind, "excavator");
  assert.strictEqual(GrowStages.STAGES[4].kind, "excavator");

  var prog = { dumps: 0, stage: GrowStages.STAGES[0] };
  var evolutions = [];
  var wonAt = -1;
  for (var i = 0; i < GrowStages.WIN_DUMPS; i++) {
    var res = GrowStages.recordDump(prog);
    if (res.evolved) evolutions.push(res.stage.id);
    if (res.won) wonAt = res.dumps;
  }
  assert.deepStrictEqual(evolutions, ["wheel", "quarry", "excavator", "mega"]);
  assert.strictEqual(wonAt, GrowStages.WIN_DUMPS);
  assert.strictEqual(GrowStages.meterFraction(prog.dumps), 1);
  console.log("Bernie Loader-to-Excavator stage checks passed.");
})();

/* ---------- 5. Safety, Self-Contained Assets & Hub Links ---------- */
(function testSafetyAndHubs() {
  var homeGames = fs.readFileSync(path.join(ROOT, "games.js"), "utf8");
  assert.ok(homeGames.indexOf("tetris/index.html") !== -1, "games.js links Math Tetris");
  assert.ok(homeGames.indexOf("math-wizard/index.html") !== -1, "games.js links Math Wizard Bros");

  var bernieHub = fs.readFileSync(path.join(ROOT, "bernie/index.html"), "utf8");
  assert.ok(bernieHub.indexOf("loader-grow/index.html") !== -1, "bernie hub links loader-grow");

  var checkDirs = [
    "tetris",
    "math-wizard",
    "bernie/loader-grow"
  ];
  checkDirs.forEach(function (dir) {
    var fullDir = path.join(ROOT, dir);
    fs.readdirSync(fullDir).forEach(function (name) {
      if (!/\.(html|js|css)$/.test(name)) return;
      var src = fs.readFileSync(path.join(fullDir, name), "utf8");
      var noNs = src.split("http://www.w3.org/2000/svg").join("");
      assert.strictEqual(noNs.indexOf("https://"), -1, dir + "/" + name + " has external https URL");
      assert.strictEqual(noNs.indexOf("http://"), -1, dir + "/" + name + " has external http URL");
      assert.strictEqual(src.indexOf("youtube.com"), -1, dir + "/" + name + " has youtube.com");
      assert.strictEqual(src.indexOf("youtu.be"), -1, dir + "/" + name + " has youtu.be");
      if (dir === "bernie/loader-grow") {
        assert.strictEqual(src.indexOf("speechSynthesis"), -1, dir + "/" + name + " must not use speechSynthesis");
      }
    });
  });

  // Bernie sound.js must gate AudioContext behind unlocked flag
  var bernieSound = fs.readFileSync(path.join(ROOT, "bernie/loader-grow/sound.js"), "utf8");
  assert.ok(bernieSound.indexOf("if (!unlocked) return null;") !== -1, "bernie audio strictly gesture-gated");
  console.log("Safety, self-contained, and hub link checks passed.");
})();
