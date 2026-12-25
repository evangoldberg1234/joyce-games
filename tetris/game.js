/* Math Tetris browser controller & crisp DPR-aware HTML5 Canvas renderer. */
(function (root) {
  "use strict";

  var Engine = root.MathTetrisEngine;
  var Audio = root.MathTetrisAudio;
  var MathGen = root.JoyceMathChallenge;

  var BEST_KEY = "joyce-math-tetris-best";
  var boardCanvas = document.getElementById("board-canvas");
  var ctx = boardCanvas ? boardCanvas.getContext("2d") : null;
  var holdCanvas = document.getElementById("hold-canvas");
  var holdCtx = holdCanvas ? holdCanvas.getContext("2d") : null;
  var nextCanvas = document.getElementById("next-canvas");
  var nextCtx = nextCanvas ? nextCanvas.getContext("2d") : null;
  var boardWrap = document.getElementById("board-wrap");

  var startOverlay = document.getElementById("start-overlay");
  var mathOverlay = document.getElementById("math-overlay");
  var pauseOverlay = document.getElementById("pause-overlay");
  var goOverlay = document.getElementById("gameover-overlay");

  function loadBest() {
    try { return Math.max(0, Number(root.localStorage.getItem(BEST_KEY)) || 0); }
    catch (err) { return 0; }
  }
  function saveBest(val) {
    try { root.localStorage.setItem(BEST_KEY, String(Math.floor(val))); }
    catch (err) { /* ignore */ }
  }

  var state = Engine.createState({ bestScore: loadBest() });
  var mode = "start"; // start | playing | math | paused | gameover
  var mathHistory = MathGen.createHistory(24);
  var currentQuestion = null;
  var mathBusy = false;
  var mathMissedOnce = false;
  var particles = [];
  var popups = [];
  var softHolding = false;
  var repeatTimers = {};
  var cellSize = 28;
  var lastTime = 0;
  var timeNow = 0;

  /* ---------- Particles & Popups ---------- */
  function spawnLineParticles(rows) {
    var palette = ["#ffd60a", "#28d7ff", "#ff70a6", "#2ec45a", "#ffffff"];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      for (var c = 0; c < Engine.COLS; c++) {
        for (var k = 0; k < 3; k++) {
          particles.push({
            x: (c + 0.5) * cellSize,
            y: (r + 0.5) * cellSize,
            vx: (Math.random() - 0.5) * 260,
            vy: -90 - Math.random() * 190,
            size: 4 + Math.random() * 5,
            color: palette[Math.floor(Math.random() * palette.length)],
            life: 0.45 + Math.random() * 0.35,
            maxLife: 0.8
          });
        }
      }
    }
  }

  function addPopup(text, y, color) {
    popups.push({
      text: text,
      x: (Engine.COLS * cellSize) / 2,
      y: y,
      color: color || "#ffe066",
      life: 1.0,
      maxLife: 1.0
    });
  }

  function updateFx(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (var j = popups.length - 1; j >= 0; j--) {
      var pop = popups[j];
      pop.life -= dt;
      if (pop.life <= 0) { popups.splice(j, 1); continue; }
      pop.y -= 42 * dt;
    }
  }

  /* ---------- Canvas Sizing ---------- */
  function resizeBoard() {
    if (!boardCanvas || !boardWrap || !ctx) return;
    var rect = boardWrap.getBoundingClientRect();
    var maxW = Math.max(150, rect.width - 10);
    var maxH = Math.max(240, rect.height - 10);
    var cs = Math.floor(Math.min(maxW / Engine.COLS, maxH / Engine.ROWS));
    cellSize = Math.max(15, Math.min(34, cs));
    var cssW = cellSize * Engine.COLS;
    var cssH = cellSize * Engine.ROWS;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    boardCanvas.style.width = cssW + "px";
    boardCanvas.style.height = cssH + "px";
    boardCanvas.width = Math.round(cssW * dpr);
    boardCanvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------- Drawing ---------- */
  function drawBevelCell(g, x, y, s, type, alpha) {
    var col = Engine.PIECE_COLORS[type] || Engine.PIECE_COLORS.T;
    g.save();
    g.globalAlpha = alpha == null ? 1 : alpha;
    var pad = Math.max(1, s * 0.05);
    var w = s - pad * 2;
    g.fillStyle = col.fill;
    g.fillRect(x + pad, y + pad, w, w);

    // Top-left glossy highlight
    g.fillStyle = col.light;
    g.beginPath();
    g.moveTo(x + pad, y + pad);
    g.lineTo(x + pad + w, y + pad);
    g.lineTo(x + pad + w - s * 0.16, y + pad + s * 0.16);
    g.lineTo(x + pad + s * 0.16, y + pad + s * 0.16);
    g.lineTo(x + pad + s * 0.16, y + pad + w - s * 0.16);
    g.lineTo(x + pad, y + pad + w);
    g.closePath();
    g.fill();

    // Bottom-right shade
    g.fillStyle = col.dark;
    g.beginPath();
    g.moveTo(x + pad + w, y + pad + w);
    g.lineTo(x + pad, y + pad + w);
    g.lineTo(x + pad + s * 0.16, y + pad + w - s * 0.16);
    g.lineTo(x + pad + w - s * 0.16, y + pad + w - s * 0.16);
    g.lineTo(x + pad + w - s * 0.16, y + pad + s * 0.16);
    g.lineTo(x + pad + w, y + pad);
    g.closePath();
    g.fill();

    // Inner specular dot
    g.fillStyle = "rgba(255,255,255,0.32)";
    g.fillRect(x + pad + s * 0.22, y + pad + s * 0.22, Math.max(2, s * 0.24), Math.max(2, s * 0.12));
    g.restore();
  }

  function drawMiniPiece(g, type, cx, cy, s, alpha) {
    if (!type) return;
    var shape = Engine.SHAPES[type][0];
    var minX = 9, maxX = -1, minY = 9, maxY = -1;
    for (var i = 0; i < shape.length; i++) {
      minX = Math.min(minX, shape[i][0]);
      maxX = Math.max(maxX, shape[i][0]);
      minY = Math.min(minY, shape[i][1]);
      maxY = Math.max(maxY, shape[i][1]);
    }
    var pw = (maxX - minX + 1) * s;
    var ph = (maxY - minY + 1) * s;
    var ox = cx - pw / 2 - minX * s;
    var oy = cy - ph / 2 - minY * s;
    for (var j = 0; j < shape.length; j++) {
      drawBevelCell(g, ox + shape[j][0] * s, oy + shape[j][1] * s, s, type, alpha);
    }
  }

  function drawPreviews() {
    if (holdCtx && holdCanvas) {
      holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
      if (state.hold) {
        drawMiniPiece(holdCtx, state.hold, holdCanvas.width / 2, holdCanvas.height / 2, 22, state.canHold ? 1 : 0.45);
      }
    }
    if (nextCtx && nextCanvas) {
      nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
      for (var i = 0; i < Math.min(3, state.queue.length); i++) {
        drawMiniPiece(nextCtx, state.queue[i], nextCanvas.width / 2, 42 + i * 76, 20, 1);
      }
    }
  }

  function render() {
    if (!ctx) return;
    var W = Engine.COLS * cellSize;
    var H = Engine.ROWS * cellSize;

    // Deep starry playfield backdrop
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#170e3b");
    bg.addColorStop(1, "#0d0824");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle gridlines
    ctx.strokeStyle = "rgba(255,255,255,0.065)";
    ctx.lineWidth = 1;
    for (var c = 1; c < Engine.COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cellSize + 0.5, 0);
      ctx.lineTo(c * cellSize + 0.5, H);
      ctx.stroke();
    }
    for (var r = 1; r < Engine.ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * cellSize + 0.5);
      ctx.lineTo(W, r * cellSize + 0.5);
      ctx.stroke();
    }

    // Locked blocks
    var clearingMap = {};
    for (var ci = 0; ci < state.clearingRows.length; ci++) clearingMap[state.clearingRows[ci]] = true;
    for (var row = 0; row < Engine.ROWS; row++) {
      for (var col = 0; col < Engine.COLS; col++) {
        var cell = state.board[row][col];
        if (!cell) continue;
        if (clearingMap[row]) {
          var flash = 0.5 + 0.5 * Math.sin(timeNow * 45);
          ctx.fillStyle = flash > 0.4 ? "#ffffff" : "#ffe066";
          ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        } else {
          drawBevelCell(ctx, col * cellSize, row * cellSize, cellSize, cell, 1);
        }
      }
    }

    // Ghost piece + Active piece
    if (state.current && !state.gameOver) {
      var ghostY = Engine.getGhostY(state);
      var gCells = Engine.getCells(state.current, state.current.rot, state.current.x, ghostY);
      var gColor = Engine.PIECE_COLORS[state.current.type].light;
      ctx.save();
      ctx.strokeStyle = gColor;
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      for (var gi = 0; gi < gCells.length; gi++) {
        var gx = gCells[gi][0] * cellSize + 2;
        var gy = gCells[gi][1] * cellSize + 2;
        if (gCells[gi][1] >= 0) {
          ctx.fillRect(gx, gy, cellSize - 4, cellSize - 4);
          ctx.strokeRect(gx, gy, cellSize - 4, cellSize - 4);
        }
      }
      ctx.restore();

      var aCells = Engine.getCells(state.current);
      for (var ai = 0; ai < aCells.length; ai++) {
        if (aCells[ai][1] >= 0) {
          drawBevelCell(ctx, aCells[ai][0] * cellSize, aCells[ai][1] * cellSize, cellSize, state.current.type, 1);
        }
      }
    }

    // Particles
    for (var pi = 0; pi < particles.length; pi++) {
      var p = particles[pi];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Popups
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (var po = 0; po < popups.length; po++) {
      var pop = popups[po];
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "900 " + Math.max(14, Math.round(cellSize * 0.72)) + "px 'Trebuchet MS', sans-serif";
      ctx.strokeStyle = "#1a0b40";
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    drawPreviews();
  }

  function updateHud() {
    if (state.score > state.bestScore) state.bestScore = state.score;
    saveBest(state.bestScore);
    var map = {
      "d-score": state.score,
      "d-best": state.bestScore,
      "d-round": state.round,
      "d-level": state.level,
      "d-lines": state.lines,
      "d-streak": state.mathStreak,
      "m-score": state.score,
      "m-round": state.round,
      "m-lines": state.lines,
      "m-goal": Math.min(state.linesPerRound, state.linesInRound) + "/" + state.linesPerRound
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = String(map[id]);
    });
    var fill = document.getElementById("round-fill");
    if (fill) {
      fill.style.width = Math.min(100, Math.round((state.linesInRound / state.linesPerRound) * 100)) + "%";
    }
    var note = document.getElementById("round-note");
    if (note) note.textContent = Math.min(state.linesPerRound, state.linesInRound) + " / " + state.linesPerRound + " lines";
  }

  /* ---------- Math Round Break Modal ---------- */
  function showMathQuestion(tier, isRetry) {
    currentQuestion = MathGen.generate(tier, { history: mathHistory });
    mathBusy = false;
    var kicker = document.getElementById("math-kicker");
    var tierEl = document.getElementById("math-tier");
    var streakEl = document.getElementById("math-streak");
    var promptEl = document.getElementById("math-prompt");
    var choicesEl = document.getElementById("math-choices");
    var fbEl = document.getElementById("math-feedback");

    if (kicker) kicker.textContent = isRetry ? "Fresh Question · Round " + state.round : "Round " + state.round + " Clear!";
    if (tierEl) tierEl.textContent = "Tier " + currentQuestion.tier + ": " + currentQuestion.tierLabel;
    if (streakEl) streakEl.textContent = "🔥 Streak: " + state.mathStreak;
    if (promptEl) promptEl.textContent = currentQuestion.prompt;
    if (fbEl && !isRetry) { fbEl.hidden = true; fbEl.className = "mt-feedback"; }

    if (choicesEl) {
      choicesEl.innerHTML = "";
      currentQuestion.choices.forEach(function (choice) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mt-choice";
        btn.textContent = choice;
        btn.addEventListener("click", function () {
          handleMathAnswer(btn, choice);
        });
        choicesEl.appendChild(btn);
      });
    }
  }

  function openMathBreak() {
    mode = "math";
    stopAllRepeats();
    softHolding = false;
    mathMissedOnce = false;
    Audio.roundBreak();
    if (mathOverlay) mathOverlay.hidden = false;
    showMathQuestion(state.round, false);
  }

  function handleMathAnswer(btn, picked) {
    if (mathBusy || !currentQuestion) return;
    Audio.unlock();
    var fbEl = document.getElementById("math-feedback");
    if (picked === currentQuestion.answer) {
      mathBusy = true;
      btn.classList.add("is-correct");
      Audio.correct();
      if (fbEl) {
        fbEl.hidden = false;
        fbEl.className = "mt-feedback is-good";
        fbEl.textContent = "Awesome! +" + (250 * state.level) + " Round Bonus!";
      }
      if (mathMissedOnce) state.mathStreak = 0;
      Engine.advanceAfterMath(state, 250);
      if (mathMissedOnce) state.mathStreak = 0;
      updateHud();
      window.setTimeout(function () {
        if (mathOverlay) mathOverlay.hidden = true;
        mode = "playing";
        addPopup("ROUND " + state.round + "!", (Engine.ROWS * cellSize) * 0.42, "#70f5a8");
      }, 850);
    } else {
      mathBusy = true;
      mathMissedOnce = true;
      state.mathStreak = 0;
      btn.classList.add("is-wrong");
      btn.disabled = true;
      Audio.wrong();
      if (fbEl) {
        fbEl.hidden = false;
        fbEl.className = "mt-feedback";
        fbEl.textContent = "Hint: " + currentQuestion.hint + " Try a fresh one!";
      }
      updateHud();
      window.setTimeout(function () {
        showMathQuestion(state.round, true);
      }, 1500);
    }
  }

  /* ---------- Actions & Controls ---------- */
  function doMove(dx) {
    if (mode !== "playing") return;
    Audio.unlock();
    if (Engine.move(state, dx)) Audio.move();
  }
  function doRotate(dir) {
    if (mode !== "playing") return;
    Audio.unlock();
    if (Engine.rotate(state, dir)) Audio.rotate();
  }
  function doHold() {
    if (mode !== "playing") return;
    Audio.unlock();
    if (Engine.holdPiece(state)) Audio.hold();
  }
  function doHardDrop() {
    if (mode !== "playing") return;
    Audio.unlock();
    var res = Engine.hardDrop(state);
    Audio.hardDrop();
    if (res.cleared && res.cleared.length > 0) {
      onLinesCleared(res.cleared);
    }
    if (state.gameOver) triggerGameOver();
    updateHud();
  }

  function onLinesCleared(rows) {
    Audio.lineClear(rows.length);
    spawnLineParticles(rows);
    var label = rows.length === 4 ? "TETRIS! +4" : rows.length === 3 ? "TRIPLE!" : rows.length === 2 ? "DOUBLE!" : "CLEAR!";
    var y = rows[0] * cellSize;
    addPopup(label, Math.max(40, y), rows.length === 4 ? "#ffd60a" : "#28d7ff");
    updateHud();
  }

  function triggerGameOver() {
    mode = "gameover";
    stopAllRepeats();
    Audio.gameOver();
    saveBest(state.bestScore);
    var stats = document.getElementById("go-stats");
    if (stats) {
      stats.textContent = "Score: " + state.score + " • Lines: " + state.lines + " • Rounds Cleared: " + state.mathSolved;
    }
    if (goOverlay) goOverlay.hidden = false;
  }

  function startNewGame() {
    Audio.unlock();
    stopAllRepeats();
    softHolding = false;
    particles = [];
    popups = [];
    state = Engine.createState({ bestScore: loadBest() });
    if (startOverlay) startOverlay.hidden = true;
    if (mathOverlay) mathOverlay.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (goOverlay) goOverlay.hidden = true;
    mode = "playing";
    resizeBoard();
    updateHud();
  }

  function setPaused(paused) {
    if (paused && mode === "playing") {
      mode = "paused";
      stopAllRepeats();
      if (pauseOverlay) pauseOverlay.hidden = false;
    } else if (!paused && mode === "paused") {
      mode = "playing";
      if (pauseOverlay) pauseOverlay.hidden = true;
    }
  }

  function stopRepeat(id) {
    if (repeatTimers[id]) {
      window.clearTimeout(repeatTimers[id].t1);
      window.clearInterval(repeatTimers[id].t2);
      delete repeatTimers[id];
    }
  }
  function stopAllRepeats() {
    Object.keys(repeatTimers).forEach(stopRepeat);
  }

  function bindHoldButton(btnId, fn, intervalMs) {
    var btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      btn.classList.add("is-down");
      try { btn.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
      fn();
      stopRepeat(btnId);
      if (intervalMs) {
        var t1 = window.setTimeout(function () {
          var t2 = window.setInterval(fn, intervalMs);
          repeatTimers[btnId].t2 = t2;
        }, 160);
        repeatTimers[btnId] = { t1: t1, t2: 0 };
      }
    });
    function release() {
      btn.classList.remove("is-down");
      stopRepeat(btnId);
    }
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
  }

  function bindControls() {
    bindHoldButton("btn-left", function () { doMove(-1); }, 85);
    bindHoldButton("btn-right", function () { doMove(1); }, 85);
    bindHoldButton("btn-rotate", function () { doRotate(1); }, 0);
    bindHoldButton("btn-hold", doHold, 0);
    bindHoldButton("btn-drop", doHardDrop, 0);

    var downBtn = document.getElementById("btn-down");
    if (downBtn) {
      downBtn.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        Audio.unlock();
        downBtn.classList.add("is-down");
        softHolding = true;
        try { downBtn.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        if (mode === "playing") {
          var res = Engine.softDrop(state);
          if (res.moved) Audio.softDrop();
          else if (res.cleared && res.cleared.length > 0) onLinesCleared(res.cleared);
          updateHud();
        }
      });
      function releaseDown() {
        downBtn.classList.remove("is-down");
        softHolding = false;
      }
      downBtn.addEventListener("pointerup", releaseDown);
      downBtn.addEventListener("pointercancel", releaseDown);
    }

    window.addEventListener("keydown", function (ev) {
      if (ev.code === "KeyP" || ev.code === "Escape") {
        if (mode === "playing") { setPaused(true); ev.preventDefault(); }
        else if (mode === "paused") { setPaused(false); ev.preventDefault(); }
        return;
      }
      if (mode !== "playing") return;
      if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space"].indexOf(ev.code) !== -1) {
        ev.preventDefault();
      }
      if (ev.code === "ArrowLeft" || ev.code === "KeyA") doMove(-1);
      else if (ev.code === "ArrowRight" || ev.code === "KeyD") doMove(1);
      else if (ev.code === "ArrowUp" || ev.code === "KeyW" || ev.code === "KeyX") doRotate(1);
      else if (ev.code === "KeyZ") doRotate(-1);
      else if (ev.code === "ArrowDown" || ev.code === "KeyS") softHolding = true;
      else if (ev.code === "Space") doHardDrop();
      else if (ev.code === "KeyC" || ev.code === "ShiftLeft" || ev.code === "ShiftRight") doHold();
    });
    window.addEventListener("keyup", function (ev) {
      if (ev.code === "ArrowDown" || ev.code === "KeyS") softHolding = false;
    });
    window.addEventListener("blur", function () { softHolding = false; stopAllRepeats(); });
  }

  function bindUi() {
    var soundBtn = document.getElementById("btn-sound");
    function paintSound() {
      if (!soundBtn) return;
      var m = Audio.isMuted();
      soundBtn.textContent = m ? "🔇" : "🔊";
      soundBtn.setAttribute("aria-pressed", m ? "true" : "false");
    }
    if (soundBtn) {
      soundBtn.addEventListener("click", function () { Audio.toggleMute(); paintSound(); });
      paintSound();
    }
    var btnPause = document.getElementById("btn-pause");
    if (btnPause) btnPause.addEventListener("click", function () { setPaused(mode === "playing"); });
    var btnStart = document.getElementById("btn-start");
    if (btnStart) btnStart.addEventListener("click", startNewGame);
    var btnResume = document.getElementById("btn-resume");
    if (btnResume) btnResume.addEventListener("click", function () { setPaused(false); });
    var btnRestart = document.getElementById("btn-restart-pause");
    if (btnRestart) btnRestart.addEventListener("click", startNewGame);
    var btnAgain = document.getElementById("btn-play-again");
    if (btnAgain) btnAgain.addEventListener("click", startNewGame);
  }

  function loop(now) {
    var dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    timeNow += dt;

    updateFx(dt);
    if (mode === "playing") {
      var res = Engine.tick(state, dt, softHolding);
      if (res.event === "line_clear" && res.cleared && res.cleared.length > 0) {
        onLinesCleared(res.cleared);
      } else if (res.event === "round_break") {
        openMathBreak();
      } else if (res.event === "locked") {
        Audio.lock();
        updateHud();
      } else if (res.event === "fell" && softHolding) {
        updateHud();
      }
      if (state.gameOver) triggerGameOver();
    }

    render();
    window.requestAnimationFrame(loop);
  }

  function init() {
    bindControls();
    bindUi();
    resizeBoard();
    updateHud();
    window.addEventListener("resize", resizeBoard);
    window.addEventListener("orientationchange", function () { window.setTimeout(resizeBoard, 150); });
    window.requestAnimationFrame(loop);

    root.__mathTetrisTest = {
      getState: function () { return state; },
      getMode: function () { return mode; },
      getQuestion: function () { return currentQuestion; },
      startNewGame: startNewGame,
      openMathBreak: openMathBreak,
      fillNearClear: function () {
        for (var r = Engine.ROWS - 4; r < Engine.ROWS; r++) {
          for (var c = 0; c < Engine.COLS; c++) {
            state.board[r][c] = c === Engine.COLS - 1 ? null : Engine.PIECE_TYPES[(r + c) % 7];
          }
        }
        state.current = { type: "I", rot: 1, x: Engine.COLS - 3, y: Engine.ROWS - 8 };
        state.linesInRound = 0;
        render();
      },
      triggerRoundBreak: function () {
        state.lines = 4;
        state.linesInRound = 4;
        state.score = 800;
        updateHud();
        openMathBreak();
      }
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : globalThis);
