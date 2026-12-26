/* Pure Math Tetris simulation engine.
   Runs identically in browser and Node.js tests.
   Features: 10x20 well, 7-bag randomizer, hold piece, ghost piece drop calculation,
   3-piece next preview, forgiving wall kicks, and Math Round Breaks every 4 lines. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.MathTetrisEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var COLS = 10;
  var ROWS = 20;
  var LINES_PER_ROUND = 4;
  var DEFAULT_2P_LIVES = 3;

  var PIECE_COLORS = {
    I: { fill: "#28d7ff", light: "#99f3ff", dark: "#0a8db0" },
    O: { fill: "#ffd60a", light: "#fff394", dark: "#b88600" },
    T: { fill: "#b14cff", light: "#e0b3ff", dark: "#6919a3" },
    S: { fill: "#2ec45a", light: "#94f2af", dark: "#177a34" },
    Z: { fill: "#ff4d6d", light: "#ffa3b5", dark: "#b01937" },
    J: { fill: "#3b82f6", light: "#9ec5ff", dark: "#1a4bb0" },
    L: { fill: "#ff922b", light: "#ffd0a1", dark: "#b85506" }
  };

  var SHAPES = {
    I: [
      [[0, 1], [1, 1], [2, 1], [3, 1]],
      [[2, 0], [2, 1], [2, 2], [2, 3]],
      [[0, 2], [1, 2], [2, 2], [3, 2]],
      [[1, 0], [1, 1], [1, 2], [1, 3]]
    ],
    O: [
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]]
    ],
    T: [
      [[1, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [1, 1], [2, 1], [1, 2]],
      [[0, 1], [1, 1], [2, 1], [1, 2]],
      [[1, 0], [0, 1], [1, 1], [1, 2]]
    ],
    S: [
      [[1, 0], [2, 0], [0, 1], [1, 1]],
      [[1, 0], [1, 1], [2, 1], [2, 2]],
      [[1, 1], [2, 1], [0, 2], [1, 2]],
      [[0, 0], [0, 1], [1, 1], [1, 2]]
    ],
    Z: [
      [[0, 0], [1, 0], [1, 1], [2, 1]],
      [[2, 0], [1, 1], [2, 1], [1, 2]],
      [[0, 1], [1, 1], [1, 2], [2, 2]],
      [[1, 0], [0, 1], [1, 1], [0, 2]]
    ],
    J: [
      [[0, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [1, 2]],
      [[0, 1], [1, 1], [2, 1], [2, 2]],
      [[1, 0], [1, 1], [0, 2], [1, 2]]
    ],
    L: [
      [[2, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [1, 1], [1, 2], [2, 2]],
      [[0, 1], [1, 1], [2, 1], [0, 2]],
      [[0, 0], [1, 0], [1, 1], [1, 2]]
    ]
  };

  var PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"];

  var KICKS_JLSTZ = {
    "0>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "1>0": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "1>2": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "2>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "2>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "3>2": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "3>0": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "0>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
  };

  var KICKS_I = {
    "0>1": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    "1>0": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    "1>2": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
    "2>1": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    "2>3": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    "3>2": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    "3>0": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    "0>3": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
  };

  var CLEAR_POINTS = { 1: 100, 2: 300, 3: 500, 4: 800 };

  function makeBoard() {
    var rows = [];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < COLS; c++) row.push(null);
      rows.push(row);
    }
    return rows;
  }

  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function refillBag(state) {
    var bag = shuffle(PIECE_TYPES, state.rng);
    for (var i = 0; i < bag.length; i++) state.bag.push(bag[i]);
  }

  function ensureQueue(state, n) {
    while (state.queue.length < n) {
      if (state.bag.length === 0) refillBag(state);
      state.queue.push(state.bag.shift());
    }
  }

  function getCells(piece, rotOverride, xOverride, yOverride) {
    var rot = rotOverride != null ? ((rotOverride % 4) + 4) % 4 : piece.rot;
    var px = xOverride != null ? xOverride : piece.x;
    var py = yOverride != null ? yOverride : piece.y;
    var shape = SHAPES[piece.type][rot];
    var out = [];
    for (var i = 0; i < shape.length; i++) {
      out.push([px + shape[i][0], py + shape[i][1]]);
    }
    return out;
  }

  function collides(board, piece, rotOverride, xOverride, yOverride) {
    var cells = getCells(piece, rotOverride, xOverride, yOverride);
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i][0];
      var r = cells[i][1];
      if (c < 0 || c >= COLS || r >= ROWS) return true;
      if (r >= 0 && board[r][c] !== null) return true;
    }
    return false;
  }

  function dropInterval(level) {
    // Smooth kid-friendly speed ramp (seconds per row)
    var lv = Math.max(1, level);
    return Math.max(0.11, 0.85 * Math.pow(0.84, lv - 1));
  }

  function spawnPiece(state, typeOverride) {
    var type = typeOverride;
    if (!type) {
      ensureQueue(state, 4);
      type = state.queue.shift();
      ensureQueue(state, 4);
    }
    var piece = {
      type: type,
      rot: 0,
      x: 3,
      y: type === "I" ? -1 : 0
    };
    if (collides(state.board, piece, 0, piece.x, piece.y)) {
      state.gameOver = true;
      state.current = piece;
      return false;
    }
    state.current = piece;
    state.canHold = true;
    state.lockTimer = 0;
    return true;
  }

  function createState(opts) {
    opts = opts || {};
    var startLives = opts.lives != null ? Math.max(0, Math.round(Number(opts.lives))) : 1;
    var maxLives = opts.maxLives != null ? Math.max(startLives, Math.round(Number(opts.maxLives))) : Math.max(1, startLives);
    var state = {
      board: makeBoard(),
      rng: opts.rng || Math.random,
      bag: [],
      queue: [],
      current: null,
      hold: null,
      canHold: true,
      score: 0,
      bestScore: Math.max(0, Number(opts.bestScore) || 0),
      lines: 0,
      level: 1,
      round: 1,
      linesInRound: 0,
      linesPerRound: opts.linesPerRound || LINES_PER_ROUND,
      mathStreak: 0,
      mathSolved: 0,
      lives: startLives,
      maxLives: maxLives,
      dropTimer: 0,
      lockTimer: 0,
      clearingRows: [],
      clearTimer: 0,
      pendingRoundBreak: false,
      gameOver: false,
      lastClearCount: 0,
      combo: 0
    };
    ensureQueue(state, 4);
    spawnPiece(state);
    return state;
  }

  function resetBoardKeepProgress(state) {
    state.board = makeBoard();
    state.hold = null;
    state.canHold = true;
    state.current = null;
    state.clearingRows = [];
    state.clearTimer = 0;
    state.dropTimer = 0;
    state.lockTimer = 0;
    state.combo = 0;
    state.pendingRoundBreak = false;
    state.gameOver = false;
    ensureQueue(state, 4);
    spawnPiece(state);
    return state;
  }

  function advanceAfterDeathMath(state, bonusPoints) {
    var bonus = bonusPoints == null ? 250 : bonusPoints;
    state.score += bonus;
    if (state.score > state.bestScore) state.bestScore = state.score;
    state.mathSolved += 1;
    state.mathStreak += 1;
    return state;
  }

  /* ---------- 2-Player Alternating (SNES Pass-the-Pad) Session ---------- */
  function createTwoPlayerSession(opts) {
    opts = opts || {};
    var livesPerPlayer = opts.lives != null ? Math.max(1, Math.round(Number(opts.lives))) : DEFAULT_2P_LIVES;
    var rng1 = opts.rng1 || opts.rng || Math.random;
    var rng2 = opts.rng2 || opts.rng || Math.random;
    var lpr = opts.linesPerRound || LINES_PER_ROUND;
    return {
      playerCount: 2,
      livesPerPlayer: livesPerPlayer,
      activePlayer: 0, // 0 = P1, 1 = P2
      allFinished: false,
      players: [
        {
          playerNum: 1,
          name: "Player 1",
          lives: livesPerPlayer,
          maxLives: livesPerPlayer,
          deathCount: 0,
          gameOver: false,
          state: createState({ rng: rng1, linesPerRound: lpr, lives: livesPerPlayer, maxLives: livesPerPlayer, bestScore: opts.bestScore })
        },
        {
          playerNum: 2,
          name: "Player 2",
          lives: livesPerPlayer,
          maxLives: livesPerPlayer,
          deathCount: 0,
          gameOver: false,
          state: createState({ rng: rng2, linesPerRound: lpr, lives: livesPerPlayer, maxLives: livesPerPlayer, bestScore: opts.bestScore })
        }
      ]
    };
  }

  function getActiveSlot(session) {
    return session.players[session.activePlayer];
  }

  function recordTwoPlayerTopOut(session) {
    var slot = getActiveSlot(session);
    slot.lives = Math.max(0, slot.lives - 1);
    slot.state.lives = slot.lives;
    slot.deathCount += 1;
    slot.gameOver = slot.lives <= 0;
    slot.state.gameOver = true;
    return {
      playerNum: slot.playerNum,
      livesLeft: slot.lives,
      gameOver: slot.gameOver,
      deathCount: slot.deathCount,
      score: slot.state.score
    };
  }

  function getTwoPlayerWinner(session) {
    var s1 = session.players[0].state.score;
    var s2 = session.players[1].state.score;
    if (s1 > s2) return 1;
    if (s2 > s1) return 2;
    return 0; // tie
  }

  function resolveTwoPlayerAfterTopOut(session) {
    var curIdx = session.activePlayer;
    var cur = session.players[curIdx];
    if (!cur.gameOver && cur.lives > 0) {
      resetBoardKeepProgress(cur.state);
    }

    var otherIdx = 1 - curIdx;
    var other = session.players[otherIdx];
    if (other.lives > 0 && !other.gameOver) {
      session.activePlayer = otherIdx;
      return {
        action: "handoff",
        prevPlayer: cur.playerNum,
        prevGameOver: cur.gameOver,
        nextPlayer: other.playerNum,
        nextIdx: otherIdx,
        allFinished: false
      };
    }

    if (cur.lives > 0 && !cur.gameOver) {
      return {
        action: "continue",
        prevPlayer: cur.playerNum,
        prevGameOver: false,
        nextPlayer: cur.playerNum,
        nextIdx: curIdx,
        allFinished: false
      };
    }

    session.allFinished = true;
    return {
      action: "results",
      prevPlayer: cur.playerNum,
      prevGameOver: true,
      winner: getTwoPlayerWinner(session),
      allFinished: true
    };
  }

  function resetTwoPlayerSession(session, opts) {
    opts = opts || {};
    var livesPerPlayer = opts.lives != null ? opts.lives : (session ? session.livesPerPlayer : DEFAULT_2P_LIVES);
    var fresh = createTwoPlayerSession({
      lives: livesPerPlayer,
      bestScore: opts.bestScore,
      linesPerRound: opts.linesPerRound,
      rng: opts.rng,
      rng1: opts.rng1,
      rng2: opts.rng2
    });
    if (session) {
      session.livesPerPlayer = fresh.livesPerPlayer;
      session.activePlayer = 0;
      session.allFinished = false;
      session.players = fresh.players;
      return session;
    }
    return fresh;
  }

  function getGhostY(state) {
    if (!state.current) return 0;
    var y = state.current.y;
    while (!collides(state.board, state.current, state.current.rot, state.current.x, y + 1)) {
      y++;
    }
    return y;
  }

  function move(state, dx) {
    if (!state.current || state.gameOver || state.clearingRows.length > 0) return false;
    if (!collides(state.board, state.current, state.current.rot, state.current.x + dx, state.current.y)) {
      state.current.x += dx;
      if (state.lockTimer > 0) state.lockTimer = Math.max(0, state.lockTimer - 0.14);
      return true;
    }
    return false;
  }

  function rotate(state, dir) {
    if (!state.current || state.gameOver || state.clearingRows.length > 0) return false;
    var p = state.current;
    if (p.type === "O") return false;
    var d = dir === -1 ? -1 : 1;
    var nextRot = (p.rot + d + 4) % 4;
    var table = p.type === "I" ? KICKS_I : KICKS_JLSTZ;
    var kicks = table[p.rot + ">" + nextRot] || [[0, 0]];
    for (var i = 0; i < kicks.length; i++) {
      var nx = p.x + kicks[i][0];
      var ny = p.y + kicks[i][1];
      if (!collides(state.board, p, nextRot, nx, ny)) {
        p.rot = nextRot;
        p.x = nx;
        p.y = ny;
        if (state.lockTimer > 0) state.lockTimer = Math.max(0, state.lockTimer - 0.14);
        return true;
      }
    }
    return false;
  }

  function holdPiece(state) {
    if (!state.current || !state.canHold || state.gameOver || state.clearingRows.length > 0) return false;
    var activeType = state.current.type;
    if (state.hold === null) {
      state.hold = activeType;
      spawnPiece(state);
    } else {
      var swap = state.hold;
      state.hold = activeType;
      spawnPiece(state, swap);
    }
    state.canHold = false;
    return true;
  }

  function lockCurrent(state) {
    if (!state.current) return { cleared: [], triggeredBreak: false };
    var p = state.current;
    var cells = getCells(p);
    var toppedOut = false;
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i][0];
      var r = cells[i][1];
      if (r < 0) { toppedOut = true; continue; }
      if (r < ROWS && c >= 0 && c < COLS) {
        state.board[r][c] = p.type;
      }
    }
    if (toppedOut) {
      state.gameOver = true;
      return { cleared: [], triggeredBreak: false };
    }

    var full = [];
    for (var row = 0; row < ROWS; row++) {
      var allFilled = true;
      for (var col = 0; col < COLS; col++) {
        if (state.board[row][col] === null) { allFilled = false; break; }
      }
      if (allFilled) full.push(row);
    }

    state.dropTimer = 0;
    state.lockTimer = 0;

    if (full.length > 0) {
      state.clearingRows = full;
      state.clearTimer = 0.28;
      state.combo += 1;
      var base = CLEAR_POINTS[full.length] || 800;
      var comboBonus = state.combo > 1 ? (state.combo - 1) * 50 * state.level : 0;
      state.score += base * state.level + comboBonus;
      state.lines += full.length;
      state.linesInRound += full.length;
      state.lastClearCount = full.length;
      if (state.score > state.bestScore) state.bestScore = state.score;
      state.current = null;
      return { cleared: full, triggeredBreak: state.linesInRound >= state.linesPerRound };
    }

    state.combo = 0;
    spawnPiece(state);
    return { cleared: [], triggeredBreak: false };
  }

  function finishLineClear(state) {
    if (state.clearingRows.length === 0) return { triggeredBreak: false };
    var keep = [];
    var rowSet = {};
    for (var i = 0; i < state.clearingRows.length; i++) rowSet[state.clearingRows[i]] = true;
    for (var r = 0; r < ROWS; r++) {
      if (!rowSet[r]) keep.push(state.board[r]);
    }
    while (keep.length < ROWS) {
      var empty = [];
      for (var c = 0; c < COLS; c++) empty.push(null);
      keep.unshift(empty);
    }
    state.board = keep;
    state.clearingRows = [];
    state.clearTimer = 0;

    var shouldBreak = false;
    if (state.linesInRound >= state.linesPerRound) {
      state.pendingRoundBreak = true;
      shouldBreak = true;
    } else {
      spawnPiece(state);
    }
    return { triggeredBreak: shouldBreak };
  }

  function advanceAfterMath(state, bonusPoints) {
    var bonus = bonusPoints == null ? 250 : bonusPoints;
    state.score += bonus * Math.max(1, state.level);
    if (state.score > state.bestScore) state.bestScore = state.score;
    state.linesInRound = Math.max(0, state.linesInRound - state.linesPerRound);
    state.round += 1;
    state.level += 1;
    state.mathSolved += 1;
    state.mathStreak += 1;
    state.pendingRoundBreak = false;
    if (!state.current && !state.gameOver) spawnPiece(state);
    return state;
  }

  function softDrop(state) {
    if (!state.current || state.gameOver || state.clearingRows.length > 0) return { moved: false, locked: false };
    if (!collides(state.board, state.current, state.current.rot, state.current.x, state.current.y + 1)) {
      state.current.y += 1;
      state.score += 1;
      if (state.score > state.bestScore) state.bestScore = state.score;
      state.dropTimer = 0;
      return { moved: true, locked: false };
    }
    var lockRes = lockCurrent(state);
    return { moved: false, locked: true, cleared: lockRes.cleared };
  }

  function hardDrop(state) {
    if (!state.current || state.gameOver || state.clearingRows.length > 0) return { distance: 0, cleared: [] };
    var targetY = getGhostY(state);
    var dist = targetY - state.current.y;
    state.current.y = targetY;
    state.score += Math.max(0, dist * 2);
    if (state.score > state.bestScore) state.bestScore = state.score;
    var lockRes = lockCurrent(state);
    return { distance: dist, cleared: lockRes.cleared, dropRow: targetY };
  }

  function tick(state, dt, softHolding) {
    if (state.gameOver || state.pendingRoundBreak) return { event: "idle" };
    if (state.clearingRows.length > 0) {
      state.clearTimer -= dt;
      if (state.clearTimer <= 0) {
        var fin = finishLineClear(state);
        return { event: fin.triggeredBreak ? "round_break" : "clear_done" };
      }
      return { event: "clearing" };
    }
    if (!state.current) return { event: "idle" };

    var interval = softHolding ? Math.min(0.055, dropInterval(state.level)) : dropInterval(state.level);
    var onFloor = collides(state.board, state.current, state.current.rot, state.current.x, state.current.y + 1);
    if (onFloor) {
      state.lockTimer += dt * (softHolding ? 2.2 : 1);
      if (state.lockTimer >= 0.45) {
        var lockRes = lockCurrent(state);
        return { event: lockRes.cleared.length > 0 ? "line_clear" : "locked", cleared: lockRes.cleared };
      }
      return { event: "resting" };
    }

    state.lockTimer = 0;
    state.dropTimer += dt;
    if (state.dropTimer >= interval) {
      state.dropTimer = 0;
      state.current.y += 1;
      if (softHolding) {
        state.score += 1;
        if (state.score > state.bestScore) state.bestScore = state.score;
      }
      return { event: "fell" };
    }
    return { event: "idle" };
  }

  return {
    COLS: COLS,
    ROWS: ROWS,
    LINES_PER_ROUND: LINES_PER_ROUND,
    DEFAULT_2P_LIVES: DEFAULT_2P_LIVES,
    PIECE_TYPES: PIECE_TYPES,
    PIECE_COLORS: PIECE_COLORS,
    SHAPES: SHAPES,
    createState: createState,
    resetBoardKeepProgress: resetBoardKeepProgress,
    createTwoPlayerSession: createTwoPlayerSession,
    getActiveSlot: getActiveSlot,
    recordTwoPlayerTopOut: recordTwoPlayerTopOut,
    resolveTwoPlayerAfterTopOut: resolveTwoPlayerAfterTopOut,
    getTwoPlayerWinner: getTwoPlayerWinner,
    resetTwoPlayerSession: resetTwoPlayerSession,
    getCells: getCells,
    collides: collides,
    getGhostY: getGhostY,
    move: move,
    rotate: rotate,
    holdPiece: holdPiece,
    softDrop: softDrop,
    hardDrop: hardDrop,
    tick: tick,
    finishLineClear: finishLineClear,
    advanceAfterMath: advanceAfterMath,
    advanceAfterDeathMath: advanceAfterDeathMath,
    dropInterval: dropInterval
  };
});
