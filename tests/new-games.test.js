/* Unit tests for Math Tetris, Math Wizard Bros, Bernie Loader-to-Excavator,
   and shared escalating math challenge generator.
   Run: node tests/new-games.test.js */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");
var MathGen = require(path.join(ROOT, "js/math-challenge.js"));
var ARCHIVE = path.join(ROOT, "archive/joyce-2026-12-25");
var Tetris = require(path.join(ARCHIVE, "tetris/engine.js"));
var WizardLevels = require(path.join(ARCHIVE, "math-wizard/levels.js"));
var Wizard = require(path.join(ARCHIVE, "math-wizard/engine.js"));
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

/* ---------- 3b. Math Wizard Bros 2P Alternating Mode ---------- */
(function testMathWizard2P() {
  var sess = Wizard.createTwoPlayerSession({ kidMode: false });
  assert.strictEqual(sess.playerCount, 2);
  assert.strictEqual(sess.activePlayer, 0);
  assert.strictEqual(sess.players[0].lives, 3);
  assert.strictEqual(sess.players[1].lives, 3);
  assert.strictEqual(sess.players[0].code, "1-1");
  assert.strictEqual(sess.players[1].code, "1-1");

  // P1 starts, clears 1-1 -> advances to 1-2 with score/power/runes/owls
  var p1 = Wizard.createOrResumePlayerState(sess);
  assert.strictEqual(p1.playerNum, 1);
  assert.strictEqual(p1.twoPlayer, true);
  p1.score = 1500;
  p1.treats = 6;
  p1.kittensFound = 2;
  Wizard.setPlayerPower(p1, "yarn");
  Wizard.recordSlotLevelClear(sess, p1, {
    index: 0, code: "1-1", score: 1500, treats: 6, kittens: 2, lives: 3, power: "yarn"
  });
  var p1Lv2 = Wizard.createNextLevelState(p1, { index: 1 });
  assert.strictEqual(p1Lv2.playerNum, 1);
  assert.strictEqual(p1Lv2.code, "1-2");
  p1Lv2.score = 1900;
  p1Lv2.treats = 2;
  p1Lv2.kittensFound = 1;
  Wizard.syncSlotFromState(sess, p1Lv2);

  // P1 dies on 1-2 -> Brain Break -> handoff to P2
  Wizard.loseLife(p1Lv2);
  assert.strictEqual(p1Lv2.lives, 2);
  assert.strictEqual(p1Lv2.deathCount, 1);
  var out1 = Wizard.resolveTurnAfterBrainBreak(sess, p1Lv2);
  assert.strictEqual(out1.action, "handoff");
  assert.strictEqual(out1.nextPlayer, 2);
  assert.strictEqual(out1.prevGameOver, false);
  assert.strictEqual(sess.activePlayer, 1);
  // P1 got +250 Brain Power and keeps 1-2 / yarn / runes / owls / deathCount 1
  assert.strictEqual(sess.players[0].score, 2150);
  assert.strictEqual(sess.players[0].code, "1-2");
  assert.strictEqual(sess.players[0].runes, 8);
  assert.strictEqual(sess.players[0].owls, 3);
  assert.strictEqual(sess.players[0].lives, 2);
  assert.strictEqual(sess.players[0].deathCount, 1);

  // P2 starts cleanly on 1-1 with full hearts, score 0, independent deathCount 0!
  var p2 = Wizard.createOrResumePlayerState(sess);
  assert.strictEqual(p2.playerNum, 2);
  assert.strictEqual(p2.code, "1-1");
  assert.strictEqual(p2.lives, 3);
  assert.strictEqual(p2.score, 0);
  assert.strictEqual(p2.player.power, "small");
  assert.strictEqual(p2.deathCount, 0);

  // P2 loses all lives (1st death hands back to P1, P1 resumes 1-2!)
  p2.score = 400;
  Wizard.loseLife(p2);
  assert.strictEqual(p2.deathCount, 1);
  var out2 = Wizard.resolveTurnAfterBrainBreak(sess, p2);
  assert.strictEqual(out2.action, "handoff");
  assert.strictEqual(out2.nextPlayer, 1);
  assert.strictEqual(sess.players[1].score, 650);
  assert.strictEqual(sess.players[1].lives, 2);

  // P1 resumes THEIR OWN level 1-2 with score 2150 & lives 2!
  var p1Back = Wizard.createOrResumePlayerState(sess);
  assert.strictEqual(p1Back.playerNum, 1);
  assert.strictEqual(p1Back.code, "1-2");
  assert.strictEqual(p1Back.score, 2150);
  assert.strictEqual(p1Back.lives, 2);
  assert.strictEqual(p1Back.deathCount, 1);

  // P1 runs out of lives (Game Over) -> hands off to surviving P2
  p1Back.lives = 1;
  Wizard.loseLife(p1Back);
  assert.strictEqual(p1Back.gameOver, true);
  var out3 = Wizard.resolveTurnAfterBrainBreak(sess, p1Back);
  assert.strictEqual(out3.action, "handoff");
  assert.strictEqual(out3.prevGameOver, true);
  assert.strictEqual(out3.nextPlayer, 2);
  assert.strictEqual(sess.players[0].gameOver, true);
  assert.strictEqual(sess.players[0].lives, 0);

  // P2 dies while P1 is already OUT -> P2 continues!
  var p2Cont = Wizard.createOrResumePlayerState(sess);
  Wizard.loseLife(p2Cont);
  assert.strictEqual(p2Cont.lives, 1);
  var out4 = Wizard.resolveTurnAfterBrainBreak(sess, p2Cont);
  assert.strictEqual(out4.action, "continue");
  assert.strictEqual(out4.nextPlayer, 2);

  // P2 loses final life -> BOTH finished -> 2P Final Results (P1 wins 2150 vs 900)
  p2Cont.score = 2400; // P2 takes the lead!
  Wizard.loseLife(p2Cont);
  assert.strictEqual(p2Cont.gameOver, true);
  var out5 = Wizard.resolveTurnAfterBrainBreak(sess, p2Cont);
  assert.strictEqual(out5.action, "results");
  assert.strictEqual(out5.allFinished, true);
  assert.strictEqual(out5.winner, 2);

  // Tie detection
  sess.players[0].score = 2400;
  assert.strictEqual(Wizard.getTwoPlayerWinner(sess), 0);

  // Clean reset returns BOTH players to World 1-1, score 0, full hearts
  Wizard.resetTwoPlayerSession(sess, { kidMode: true });
  assert.strictEqual(sess.activePlayer, 0);
  assert.strictEqual(sess.allFinished, false);
  sess.players.forEach(function (pl) {
    assert.strictEqual(pl.code, "1-1");
    assert.strictEqual(pl.levelIdx, 0);
    assert.strictEqual(pl.score, 0);
    assert.strictEqual(pl.lives, 5);
    assert.strictEqual(pl.maxLives, 5);
    assert.strictEqual(pl.runes, 0);
    assert.strictEqual(pl.owls, 0);
    assert.strictEqual(pl.deathCount, 0);
    assert.strictEqual(pl.gameOver, false);
    assert.strictEqual(pl.savedState, null);
  });
  console.log("Math Wizard Bros 2P alternating checks passed.");
})();

/* ---------- 2b. Math Tetris 2P Alternating Mode ---------- */
(function testTetris2P() {
  var sess = Tetris.createTwoPlayerSession({ rng1: mulberry32(101), rng2: mulberry32(202) });
  assert.strictEqual(sess.playerCount, 2);
  assert.strictEqual(sess.activePlayer, 0);
  assert.strictEqual(sess.players[0].lives, 3);
  assert.strictEqual(sess.players[1].lives, 3);

  var p1 = sess.players[0].state;
  var p2 = sess.players[1].state;
  assert.notStrictEqual(p1.board, p2.board, "independent boards per player");

  // Mutate P1's board, hold, score, level, round
  p1.board[19][0] = "T";
  p1.board[19][1] = "I";
  Tetris.holdPiece(p1);
  p1.score = 1200;
  p1.lines = 4;
  p1.round = 2;
  p1.level = 2;
  p1.mathStreak = 1;

  // Verify P2 is completely untouched
  assert.strictEqual(p2.board[19][0], null, "P2 board unaffected by P1");
  assert.strictEqual(p2.hold, null, "P2 hold unaffected by P1");
  assert.strictEqual(p2.score, 0, "P2 score unaffected by P1");
  assert.strictEqual(p2.round, 1, "P2 round unaffected by P1");

  // P1 tops out -> loses 1 life -> Math Break -> board resets keeping score/level/round -> handoff to P2
  var t1 = Tetris.recordTwoPlayerTopOut(sess);
  assert.strictEqual(t1.livesLeft, 2);
  assert.strictEqual(t1.gameOver, false);
  Tetris.advanceAfterDeathMath(p1, 250);
  var r1 = Tetris.resolveTwoPlayerAfterTopOut(sess);
  assert.strictEqual(r1.action, "handoff");
  assert.strictEqual(r1.nextPlayer, 2);
  assert.strictEqual(p1.board[19][0], null, "P1 board cleared for next turn");
  assert.strictEqual(p1.score, 1450, "P1 score kept + math break bonus");
  assert.strictEqual(p1.round, 2, "P1 round preserved across top-out");
  assert.strictEqual(p1.level, 2, "P1 level preserved across top-out");

  // P2 tops out all 3 lives while alternating, then P1 finishes
  p2.score = 900;
  Tetris.recordTwoPlayerTopOut(sess); // P2 lives 2
  assert.strictEqual(Tetris.resolveTwoPlayerAfterTopOut(sess).nextPlayer, 1);

  Tetris.recordTwoPlayerTopOut(sess); // P1 lives 1
  assert.strictEqual(Tetris.resolveTwoPlayerAfterTopOut(sess).nextPlayer, 2);

  Tetris.recordTwoPlayerTopOut(sess); // P2 lives 1
  assert.strictEqual(Tetris.resolveTwoPlayerAfterTopOut(sess).nextPlayer, 1);

  // P1 loses final life -> hands off to surviving P2
  var tP1Out = Tetris.recordTwoPlayerTopOut(sess);
  assert.strictEqual(tP1Out.gameOver, true);
  var rP1Out = Tetris.resolveTwoPlayerAfterTopOut(sess);
  assert.strictEqual(rP1Out.action, "handoff");
  assert.strictEqual(rP1Out.prevGameOver, true);
  assert.strictEqual(rP1Out.nextPlayer, 2);

  // P2 loses final life -> BOTH finished -> 2P results (P1 wins 1450 vs 900)
  var tP2Out = Tetris.recordTwoPlayerTopOut(sess);
  assert.strictEqual(tP2Out.gameOver, true);
  var rDone = Tetris.resolveTwoPlayerAfterTopOut(sess);
  assert.strictEqual(rDone.action, "results");
  assert.strictEqual(rDone.allFinished, true);
  assert.strictEqual(rDone.winner, 1);

  // Tie case
  p2.score = p1.score;
  assert.strictEqual(Tetris.getTwoPlayerWinner(sess), 0);

  // Clean reset
  Tetris.resetTwoPlayerSession(sess, { rng1: mulberry32(303), rng2: mulberry32(404) });
  assert.strictEqual(sess.activePlayer, 0);
  assert.strictEqual(sess.allFinished, false);
  sess.players.forEach(function (pl) {
    assert.strictEqual(pl.lives, 3);
    assert.strictEqual(pl.gameOver, false);
    assert.strictEqual(pl.deathCount, 0);
    assert.strictEqual(pl.state.score, 0);
    assert.strictEqual(pl.state.lines, 0);
    assert.strictEqual(pl.state.round, 1);
    assert.strictEqual(pl.state.level, 1);
    assert.strictEqual(pl.state.board[19][0], null);
  });
  console.log("Math Tetris 2P alternating checks passed.");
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
  ["level-test/index.html", "practice/index.html", "books/index.html", "homework/index.html", "worksheets/index.html"].forEach(function (href) {
    assert.ok(homeGames.indexOf(href) !== -1, "games.js still links " + href);
  });
  ["animal-puzzle/index.html", "ice-cream-scoop/index.html", "spa-salon/index.html", "colorku/index.html", "avatar-universe/index.html", "tetris/index.html", "math-wizard/index.html"].forEach(function (href) {
    assert.strictEqual(homeGames.indexOf(href), -1, "games.js no longer lists " + href);
  });
  ["animal-puzzle", "ice-cream-scoop", "spa-salon", "colorku", "avatar-universe", "tetris", "math-wizard"].forEach(function (dir) {
    assert.ok(fs.existsSync(path.join(ARCHIVE, dir, "index.html")), "archived " + dir + " remains");
    assert.ok(!fs.existsSync(path.join(ROOT, dir, "index.html")), dir + " is not left on the live root");
  });

  var bernieHub = fs.readFileSync(path.join(ROOT, "bernie/index.html"), "utf8");
  assert.ok(bernieHub.indexOf("loader-grow/index.html") !== -1, "bernie hub links loader-grow");

  var checkDirs = [
    "archive/joyce-2026-12-25/tetris",
    "archive/joyce-2026-12-25/math-wizard",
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
