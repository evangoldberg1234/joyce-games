/* Math Wizard Bros — Main browser controller.
   Wires canvas, multi-touch controls, keyboard, Web Audio, World/Level Map,
   localStorage progress, and escalating Math Brain Breaks on EVERY death. */
(function (root) {
  "use strict";

  var Levels = root.MathWizardLevels;
  var Engine = root.MathWizardEngine;
  var Renderer = root.MathWizardRenderer;
  var Audio = root.MathWizardAudio;
  var MathGen = root.JoyceMathChallenge;

  var canvas = document.getElementById("game-canvas");
  var ctx = canvas ? canvas.getContext("2d") : null;
  var mapOverlay = document.getElementById("map-overlay");
  var pauseOverlay = document.getElementById("pause-overlay");
  var brainOverlay = document.getElementById("brain-overlay");
  var brainCard = brainOverlay ? brainOverlay.querySelector(".mw-brain-card") : null;
  var handoffOverlay = document.getElementById("handoff-overlay");
  var results2pOverlay = document.getElementById("results-2p-overlay");
  var bannerEl = document.getElementById("end-banner");
  var touchControls = document.getElementById("touch-controls");

  var save = Engine.loadSave();
  var selectedWorld = Math.floor((save.lastLevel || 0) / 4);
  var playerCount = 1; // 1 (default solo) | 2 (SNES alternating pass-the-pad)
  var session = null;
  var mode = "map"; // map | playing | paused | ending | brain | handoff | results2p
  var deathCount = save.deathCount || 0;
  var brainStreak = 0;
  var mathHistory = MathGen.createHistory(28);
  var activeQuestion = null;
  var brainBusy = false;
  var brainMissed = false;
  var brainIsGameOver = false;
  var pendingHandoffPrevGO = false;

  var state = Engine.createGameState(save.lastLevel || 0, { kidMode: save.kidMode, deathCount: deathCount });
  var lastTime = 0;
  var cssW = 800;
  var cssH = 600;
  var movePointer = null;
  var actionPointers = {};
  var pipePointer = null;
  var keyState = {};
  var touchSprint = false;

  function queryLevelIndex() {
    var m = /[?&]level=([1-8]-[1-4])/.exec(window.location.search || "");
    if (!m) return null;
    return Levels.getLevelByCode(m[1]).index;
  }

  function isTwoPlayer() {
    return playerCount === 2 && !!session;
  }

  function heartsText(count) {
    var shown = Math.min(5, Math.max(0, count));
    var out = "";
    for (var i = 0; i < shown; i++) out += "♥";
    if (count > 5) out += "+" + (count - 5);
    return out || "0";
  }

  function syncPlayerChrome() {
    var pNum = state.playerNum === 2 ? 2 : 1;
    var twoP = isTwoPlayer();
    document.body.classList.toggle("is-2p", twoP);
    document.body.setAttribute("data-player", String(pNum));
    var stage = document.querySelector(".mw-stage-wrap");
    if (stage) {
      stage.classList.toggle("is-2p", twoP);
      stage.setAttribute("data-player", String(pNum));
    }
  }

  /* ---------- Escalating Per-Death Math Brain Break ---------- */
  function setBrainGameOverChrome(isGameOver) {
    if (brainOverlay) brainOverlay.classList.toggle("is-gameover", !!isGameOver);
    if (brainCard) {
      brainCard.classList.toggle("is-gameover", !!isGameOver);
      brainCard.classList.toggle("is-p1", isTwoPlayer() && state.playerNum !== 2);
      brainCard.classList.toggle("is-p2", isTwoPlayer() && state.playerNum === 2);
    }
  }

  function showBrainQuestion(tier, isRetry) {
    activeQuestion = MathGen.generate(tier, { history: mathHistory });
    brainBusy = false;

    var kicker = document.getElementById("brain-kicker");
    var titleEl = brainOverlay ? brainOverlay.querySelector(".mw-brain-title") : null;
    var tierEl = document.getElementById("brain-tier");
    var streakEl = document.getElementById("brain-streak");
    var runEl = document.getElementById("brain-run");
    var subEl = document.getElementById("brain-sub");
    var promptEl = document.getElementById("brain-prompt");
    var choicesEl = document.getElementById("brain-choices");
    var fbEl = document.getElementById("brain-feedback");

    setBrainGameOverChrome(brainIsGameOver);

    var pPrefix = isTwoPlayer() ? ("P" + (state.playerNum === 2 ? 2 : 1) + " · ") : "";
    var activeTier = isTwoPlayer() ? Math.max(1, state.deathCount || 1) : deathCount;
    var otherSlot = isTwoPlayer() ? session.players[1 - session.activePlayer] : null;
    var otherAlive = !!(otherSlot && otherSlot.lives > 0 && !otherSlot.gameOver);

    if (kicker) {
      if (brainIsGameOver) {
        kicker.textContent = pPrefix + (isRetry
          ? "GAME OVER · Try a Fresh One · Break #" + activeTier
          : "GAME OVER · Break #" + activeTier);
      } else {
        kicker.textContent = pPrefix + (isRetry ? "Try a Fresh One · Break #" + activeTier : "Brain Break #" + activeTier);
      }
    }
    if (titleEl) {
      titleEl.textContent = brainIsGameOver
        ? (isTwoPlayer() ? "Player " + state.playerNum + " Game Over!" : "Game Over! Math Break!")
        : (isTwoPlayer() ? "⚡ P" + state.playerNum + " Math Break!" : "⚡ Math Brain Break!");
    }
    if (tierEl) tierEl.textContent = "Tier " + activeQuestion.tier + ": " + activeQuestion.tierLabel;
    if (streakEl) streakEl.textContent = "🔥 Streak: " + brainStreak;
    if (runEl) {
      if (brainIsGameOver) {
        runEl.hidden = false;
        runEl.textContent = "Reached " + state.code + " • Score " + state.score + " • Best " + (save.bestScore || 0);
      } else {
        runEl.hidden = true;
      }
    }
    if (subEl) {
      if (brainIsGameOver) {
        if (isTwoPlayer()) {
          subEl.textContent = otherAlive
            ? "All hearts lost! Solve this, then pass to Player " + otherSlot.playerNum + "!"
            : "All hearts lost! Solve this to see the 2-Player Final Results!";
        } else {
          subEl.textContent = isRetry
            ? "Same tier — solve this to start a fresh run at World 1-1 with full hearts!"
            : "All hearts lost! Solve this to reset to World 1-1 with full hearts and score 0!";
        }
      } else {
        if (isTwoPlayer()) {
          subEl.textContent = isRetry
            ? "Same tier — you've got this!"
            : otherAlive
              ? "Solve this for +250, then pass the iPad to Player " + otherSlot.playerNum + "!"
              : "Solve this for +250 and keep your solo run going!";
        } else {
          subEl.textContent = isRetry
            ? "Same tier — you've got this!"
            : "Solve this to respawn with +250 bonus! Next break will be Tier " + (tier + 1) + "!";
        }
      }
    }
    if (promptEl) promptEl.textContent = activeQuestion.prompt;
    if (fbEl && !isRetry) { fbEl.hidden = true; fbEl.className = "mw-brain-feedback"; }

    if (choicesEl) {
      choicesEl.innerHTML = "";
      activeQuestion.choices.forEach(function (choice) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mw-brain-choice";
        btn.textContent = choice;
        btn.addEventListener("click", function () {
          handleBrainAnswer(btn, choice, tier);
        });
        choicesEl.appendChild(btn);
      });
    }
  }

  function openDeathBrainBreak(info) {
    clearInputs();
    brainIsGameOver = !!(info && info.gameOver) || state.lives <= 0;
    var breakTier;
    if (isTwoPlayer()) {
      var prevDC = state.deathCount || 0;
      breakTier = Math.max(prevDC, info && info.deathCount ? info.deathCount : prevDC + 1);
      state.deathCount = breakTier;
      Engine.syncSlotFromState(session, state);
      Engine.recordBestScore(save, state.score);
    } else {
      deathCount = Math.max(deathCount + 1, info && info.deathCount ? info.deathCount : deathCount + 1);
      breakTier = deathCount;
      state.deathCount = deathCount;
      save.deathCount = deathCount;
      Engine.recordBestScore(save, state.score);
      if (brainIsGameOver) {
        save.lastLevel = 0;
      }
      Engine.writeSave(save);
    }

    mode = "brain";
    brainMissed = false;
    if (touchControls) touchControls.hidden = true;
    if (brainOverlay) brainOverlay.hidden = false;
    updateHud();
    showBrainQuestion(breakTier, false);
  }

  function handleBrainAnswer(btn, picked, tier) {
    if (brainBusy || !activeQuestion) return;
    Audio.unlock();
    var fbEl = document.getElementById("brain-feedback");
    if (picked === activeQuestion.answer) {
      brainBusy = true;
      var wasGameOver = brainIsGameOver;
      btn.classList.add("is-correct");
      Audio.correct();
      brainStreak = brainMissed ? 0 : brainStreak + 1;

      var twoP = isTwoPlayer();
      var otherSlot = twoP ? session.players[1 - session.activePlayer] : null;
      var otherAlive = !!(otherSlot && otherSlot.lives > 0 && !otherSlot.gameOver);

      if (fbEl) {
        fbEl.hidden = false;
        fbEl.className = "mw-brain-feedback is-good";
        if (twoP) {
          if (otherAlive) {
            fbEl.textContent = wasGameOver
              ? "Nice! Player " + state.playerNum + " finished — passing to Player " + otherSlot.playerNum + "!"
              : "Yes! +250 Brain Power! Passing to Player " + otherSlot.playerNum + "!";
          } else if (wasGameOver) {
            fbEl.textContent = "Awesome! Showing final 2-Player scores...";
          } else {
            fbEl.textContent = "Yes! +250 Brain Power! Keep going, Player " + state.playerNum + "!";
          }
        } else {
          fbEl.textContent = wasGameOver
            ? "Yes! Restarting fresh at World 1-1 with full hearts!"
            : "Yes! +250 Brain Power! Respawning...";
        }
      }
      updateHud();
      window.setTimeout(function () {
        brainIsGameOver = false;
        setBrainGameOverChrome(false);
        if (brainOverlay) brainOverlay.hidden = true;
        if (twoP) {
          var outcome = Engine.resolveTurnAfterBrainBreak(session, state);
          if (outcome.action === "handoff") {
            openHandoff(outcome.prevPlayer, outcome.prevGameOver);
          } else if (outcome.action === "results") {
            openResults2P();
          } else {
            mode = "playing";
            if (touchControls) touchControls.hidden = false;
            syncPlayerChrome();
            updateHud();
          }
        } else if (wasGameOver) {
          restartFreshRun();
        } else {
          Engine.respawnAfterBrainBreak(state);
          mode = "playing";
          if (touchControls) touchControls.hidden = false;
          updateHud();
        }
      }, 780);
    } else {
      brainBusy = true;
      brainMissed = true;
      brainStreak = 0;
      btn.classList.add("is-wrong");
      btn.disabled = true;
      Audio.wrong();
      if (fbEl) {
        fbEl.hidden = false;
        fbEl.className = "mw-brain-feedback";
        fbEl.textContent = "Hint: " + activeQuestion.hint + " Here's a fresh question!";
      }
      updateHud();
      window.setTimeout(function () {
        showBrainQuestion(tier, true);
      }, 1500);
    }
  }

  /* ---------- 2P Handoff & Results ---------- */
  function openHandoff(prevPlayerNum, prevGameOver) {
    clearInputs();
    hideEndBanner();
    mode = "handoff";
    pendingHandoffPrevGO = !!prevGameOver;
    if (touchControls) touchControls.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (brainOverlay) brainOverlay.hidden = true;
    if (results2pOverlay) results2pOverlay.hidden = true;

    var nextSlot = Engine.getActiveSlot(session);
    var pNum = nextSlot.playerNum;
    var p1 = session.players[0];
    var p2 = session.players[1];

    var card = document.getElementById("handoff-card");
    if (card) {
      card.classList.toggle("is-p1", pNum === 1);
      card.classList.toggle("is-p2", pNum === 2);
    }
    var prevNote = document.getElementById("handoff-prev-note");
    if (prevNote) {
      if (prevGameOver) {
        var prevSlot = session.players[prevPlayerNum === 2 ? 1 : 0];
        prevNote.hidden = false;
        prevNote.textContent = "Player " + prevPlayerNum + " is out of hearts! Final Score: " + prevSlot.score;
      } else {
        prevNote.hidden = true;
      }
    }
    var badge = document.getElementById("handoff-badge");
    if (badge) badge.textContent = "P" + pNum;
    var title = document.getElementById("handoff-title");
    if (title) title.textContent = "PLAYER " + pNum + " READY!";
    var sub = document.getElementById("handoff-sub");
    if (sub) {
      sub.textContent = prevGameOver
        ? "Pass the iPad to Player " + pNum + " — keep playing until your run ends!"
        : "Pass the iPad to Player " + pNum + ", then tap below to start your turn!";
    }
    var hoLevel = document.getElementById("ho-level");
    var hoLives = document.getElementById("ho-lives");
    var hoScore = document.getElementById("ho-score");
    if (hoLevel) hoLevel.textContent = nextSlot.code;
    if (hoLives) hoLives.textContent = heartsText(nextSlot.lives);
    if (hoScore) hoScore.textContent = String(nextSlot.score);

    var board = document.getElementById("handoff-board");
    if (board) {
      board.innerHTML =
        '<div class="mw-2p-mini-row is-p1' + (pNum === 1 ? " is-next" : "") + (p1.gameOver ? " is-out" : "") + '">' +
          '<strong>P1</strong><span>' + p1.code + '</span><span>' + (p1.gameOver ? "OUT" : heartsText(p1.lives)) + '</span><span>★ ' + p1.score + '</span>' +
        '</div>' +
        '<div class="mw-2p-mini-row is-p2' + (pNum === 2 ? " is-next" : "") + (p2.gameOver ? " is-out" : "") + '">' +
          '<strong>P2</strong><span>' + p2.code + '</span><span>' + (p2.gameOver ? "OUT" : heartsText(p2.lives)) + '</span><span>★ ' + p2.score + '</span>' +
        '</div>';
    }
    var startBtn = document.getElementById("btn-start-turn");
    if (startBtn) startBtn.textContent = "▶ Start Player " + pNum + " Turn";

    state = Engine.createOrResumePlayerState(session, makeLevelCallbacks());
    syncPlayerChrome();
    updateHud();
    if (handoffOverlay) handoffOverlay.hidden = false;
  }

  function startActiveTurn() {
    if (mode !== "handoff" || !isTwoPlayer()) return;
    Audio.unlock();
    clearInputs();
    pendingHandoffPrevGO = false;
    state = Engine.createOrResumePlayerState(session, makeLevelCallbacks());
    if (handoffOverlay) handoffOverlay.hidden = true;
    mode = "playing";
    if (touchControls) touchControls.hidden = false;
    syncPlayerChrome();
    updateHud();
  }

  function openResults2P() {
    clearInputs();
    hideEndBanner();
    mode = "results2p";
    if (touchControls) touchControls.hidden = true;
    if (brainOverlay) brainOverlay.hidden = true;
    if (handoffOverlay) handoffOverlay.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;

    var p1 = session.players[0];
    var p2 = session.players[1];
    Engine.recordBestScore(save, Math.max(p1.score, p2.score));
    var winner = Engine.getTwoPlayerWinner(session);

    var titleEl = document.getElementById("res-2p-title");
    var subEl = document.getElementById("res-2p-sub");
    if (titleEl) {
      titleEl.textContent = winner === 1 ? "🏆 PLAYER 1 WINS!"
        : winner === 2 ? "🏆 PLAYER 2 WINS!"
        : "🤝 IT'S A TIE!";
    }
    if (subEl) {
      subEl.textContent = winner === 0
        ? "Matched scores! What an awesome wizard duel!"
        : "Player " + winner + " topped the spellbook scoreboard!";
    }
    var p1Card = document.getElementById("res-p1-card");
    var p2Card = document.getElementById("res-p2-card");
    if (p1Card) p1Card.classList.toggle("is-winner", winner === 1 || winner === 0);
    if (p2Card) p2Card.classList.toggle("is-winner", winner === 2 || winner === 0);

    var p1Score = document.getElementById("res-p1-score");
    var p2Score = document.getElementById("res-p2-score");
    var p1Meta = document.getElementById("res-p1-meta");
    var p2Meta = document.getElementById("res-p2-meta");
    if (p1Score) p1Score.textContent = "★ " + p1.score;
    if (p2Score) p2Score.textContent = "★ " + p2.score;
    if (p1Meta) p1Meta.textContent = "World " + p1.code + " • ✨ " + p1.runes + " • 🦉 " + p1.owls + " • 🧠 " + p1.deathCount;
    if (p2Meta) p2Meta.textContent = "World " + p2.code + " • ✨ " + p2.runes + " • 🦉 " + p2.owls + " • 🧠 " + p2.deathCount;

    if (results2pOverlay) results2pOverlay.hidden = false;
  }

  function startTwoPlayerGame(startIdx) {
    clearInputs();
    hideEndBanner();
    playerCount = 2;
    brainIsGameOver = false;
    setBrainGameOverChrome(false);
    if (mapOverlay) mapOverlay.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (brainOverlay) brainOverlay.hidden = true;
    if (results2pOverlay) results2pOverlay.hidden = true;

    session = Engine.createTwoPlayerSession({
      kidMode: save.kidMode,
      startLevelIdx: startIdx != null ? startIdx : 0
    });
    state = Engine.createOrResumePlayerState(session, makeLevelCallbacks());
    if (handoffOverlay) handoffOverlay.hidden = true;
    mode = "playing";
    if (touchControls) touchControls.hidden = false;
    syncPlayerChrome();
    updateHud();
  }

  /* ---------- Input Handling (Multi-touch + Keyboard) ---------- */
  var input = { left: false, right: false, down: false, jump: false, run: false, yarn: false, touch: false };

  function haptic() {
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) { /* ignore */ }
  }

  function anyAction(act) {
    var ids = Object.keys(actionPointers);
    for (var i = 0; i < ids.length; i++) {
      if (actionPointers[ids[i]] === act) return true;
    }
    return false;
  }

  function syncInput() {
    var pLeft = !!(movePointer && movePointer.horiz === "left");
    var pRight = !!(movePointer && movePointer.horiz === "right");
    var pDown = !!(movePointer && movePointer.down) || pipePointer != null;
    var pJump = anyAction("jump");
    var pSpark = anyAction("spark");
    touchSprint = !!(movePointer && (pLeft || pRight));
    input.left = pLeft || !!(keyState.ArrowLeft || keyState.KeyA);
    input.right = pRight || !!(keyState.ArrowRight || keyState.KeyD);
    input.down = pDown || !!(keyState.ArrowDown || keyState.KeyS);
    input.jump = pJump || !!(keyState.Space || keyState.ArrowUp || keyState.KeyW || keyState.KeyZ);
    input.yarn = pSpark || !!(keyState.KeyX || keyState.KeyJ);
    input.run = !!(keyState.ShiftLeft || keyState.ShiftRight || keyState.KeyX);
    input.touch = touchSprint;
  }

  function updateButtonVisuals() {
    var pad = document.getElementById("dpad-zone");
    var jumpBtn = document.getElementById("btn-jump");
    var sparkBtn = document.getElementById("btn-spark");
    var pipeBtn = document.getElementById("btn-pipe");
    if (pad) {
      pad.classList.toggle("is-left", !!(movePointer && movePointer.horiz === "left"));
      pad.classList.toggle("is-right", !!(movePointer && movePointer.horiz === "right"));
      pad.classList.toggle("is-down", !!(movePointer && movePointer.down));
    }
    if (jumpBtn) jumpBtn.classList.toggle("is-down", anyAction("jump"));
    if (sparkBtn) sparkBtn.classList.toggle("is-down", anyAction("spark"));
    if (pipeBtn) pipeBtn.classList.toggle("is-down", pipePointer != null || !!(movePointer && movePointer.down));
  }

  function clearInputs() {
    movePointer = null;
    actionPointers = {};
    pipePointer = null;
    keyState = {};
    touchSprint = false;
    syncInput();
    updateButtonVisuals();
  }

  function pointInRect(rect, x, y, pad) {
    pad = pad || 0;
    return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
  }

  function bindTouchButtons() {
    var dpad = document.getElementById("dpad-zone");
    var actionZone = document.getElementById("action-zone");
    var jumpHit = document.getElementById("jump-hit");
    var sparkBtn = document.getElementById("btn-spark");
    var pipeBtn = document.getElementById("btn-pipe");

    function readMovePad(clientX, clientY) {
      var rect = dpad.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var dx = clientX - cx;
      var dy = clientY - cy;
      var horiz;
      if (dx < -8) horiz = "left";
      else if (dx > 8) horiz = "right";
      else horiz = (movePointer && movePointer.horiz) || (dx < 0 ? "left" : "right");
      var down = dy > Math.max(26, rect.height * 0.34);
      return { horiz: horiz, down: down };
    }

    function applyMove(clientX, clientY) {
      if (!movePointer) return;
      var next = readMovePad(clientX, clientY);
      movePointer.horiz = next.horiz;
      movePointer.down = next.down;
      syncInput();
      updateButtonVisuals();
    }

    function actionFromPoint(clientX, clientY) {
      if (sparkBtn) {
        var sr = sparkBtn.getBoundingClientRect();
        if (pointInRect(sr, clientX, clientY, 10)) return "spark";
      }
      if (jumpHit) {
        var jr = jumpHit.getBoundingClientRect();
        if (pointInRect(jr, clientX, clientY, 12)) return "jump";
      }
      return "jump";
    }

    if (dpad) {
      dpad.addEventListener("pointerdown", function (ev) {
        Audio.unlock();
        if (mode !== "playing") return;
        ev.preventDefault();
        haptic();
        movePointer = { id: ev.pointerId, horiz: "right", down: false };
        try { dpad.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        applyMove(ev.clientX, ev.clientY);
      });
      dpad.addEventListener("pointermove", function (ev) {
        if (!movePointer || ev.pointerId !== movePointer.id) return;
        ev.preventDefault();
        applyMove(ev.clientX, ev.clientY);
      });
      function releaseMove(ev) {
        if (movePointer && ev.pointerId === movePointer.id) {
          movePointer = null;
          syncInput();
          updateButtonVisuals();
        }
      }
      dpad.addEventListener("pointerup", releaseMove);
      dpad.addEventListener("pointercancel", releaseMove);
    }

    if (actionZone) {
      actionZone.addEventListener("pointerdown", function (ev) {
        Audio.unlock();
        if (mode !== "playing") return;
        ev.preventDefault();
        haptic();
        actionPointers[ev.pointerId] = actionFromPoint(ev.clientX, ev.clientY);
        try { actionZone.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        syncInput();
        updateButtonVisuals();
      });
      actionZone.addEventListener("pointermove", function (ev) {
        if (!(ev.pointerId in actionPointers)) return;
        ev.preventDefault();
        syncInput();
        updateButtonVisuals();
      });
      function releaseAction(ev) {
        if (ev.pointerId in actionPointers) {
          delete actionPointers[ev.pointerId];
          syncInput();
          updateButtonVisuals();
        }
      }
      actionZone.addEventListener("pointerup", releaseAction);
      actionZone.addEventListener("pointercancel", releaseAction);
    }

    if (pipeBtn) {
      pipeBtn.addEventListener("pointerdown", function (ev) {
        Audio.unlock();
        if (mode !== "playing") return;
        ev.preventDefault();
        haptic();
        pipePointer = ev.pointerId;
        try { pipeBtn.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
        syncInput();
        updateButtonVisuals();
      });
      pipeBtn.addEventListener("pointermove", function (ev) {
        if (pipePointer !== ev.pointerId) return;
        ev.preventDefault();
      });
      function releasePipe(ev) {
        if (pipePointer === ev.pointerId) {
          pipePointer = null;
          syncInput();
          updateButtonVisuals();
        }
      }
      pipeBtn.addEventListener("pointerup", releasePipe);
      pipeBtn.addEventListener("pointercancel", releasePipe);
    }

    if (touchControls) {
      touchControls.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    }
  }

  function bindKeyboard() {
    window.addEventListener("keydown", function (ev) {
      Audio.unlock();
      if (ev.code === "Escape" || ev.code === "KeyP") {
        if (mode === "playing") { setPaused(true); ev.preventDefault(); }
        else if (mode === "paused") { setPaused(false); ev.preventDefault(); }
        return;
      }
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].indexOf(ev.code) !== -1) {
        if (mode === "playing") ev.preventDefault();
      }
      keyState[ev.code] = true;
      syncInput();
    });
    window.addEventListener("keyup", function (ev) {
      delete keyState[ev.code];
      syncInput();
    });
    window.addEventListener("blur", clearInputs);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState !== "visible") clearInputs();
    });
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    var playerEl = document.getElementById("hud-player");
    var otherEl = document.getElementById("hud-other");
    var lvlEl = document.getElementById("hud-level");
    var runesEl = document.getElementById("hud-runes");
    var scoreEl = document.getElementById("hud-score");
    var spritesEl = document.getElementById("hud-sprites");
    var livesEl = document.getElementById("hud-lives");
    var tierEl = document.getElementById("hud-tier");
    var powerEl = document.getElementById("hud-power");
    var sparkBtn = document.getElementById("btn-spark");

    var twoP = isTwoPlayer();
    if (playerEl) {
      playerEl.hidden = !twoP;
      if (twoP) {
        var pNum = state.playerNum === 2 ? 2 : 1;
        playerEl.textContent = "P" + pNum;
        playerEl.classList.toggle("is-p1", pNum === 1);
        playerEl.classList.toggle("is-p2", pNum === 2);
      }
    }
    if (otherEl) {
      otherEl.hidden = !twoP;
      if (twoP) {
        var oIdx = state.playerNum === 2 ? 0 : 1;
        var oSlot = session.players[oIdx];
        otherEl.classList.toggle("is-p1", oSlot.playerNum === 1);
        otherEl.classList.toggle("is-p2", oSlot.playerNum === 2);
        otherEl.innerHTML = "P" + oSlot.playerNum + ": <strong>" + (oSlot.gameOver ? "OUT" : oSlot.score) + "</strong>";
      }
    }

    if (lvlEl) lvlEl.textContent = state.code;
    if (runesEl) runesEl.textContent = String(state.treats);
    if (scoreEl) scoreEl.textContent = String(state.score);
    if (spritesEl) spritesEl.textContent = state.kittensFound + "/3";
    if (tierEl) tierEl.textContent = "T" + Math.max(1, (twoP ? state.deathCount : deathCount) || 1);
    if (livesEl) {
      livesEl.textContent = heartsText(state.lives);
    }
    if (powerEl) {
      var icon = state.player.starTimer > 0 ? "★"
        : state.player.power === "yarn" ? "✨"
        : state.player.power === "big" ? "📘" : "🧙";
      powerEl.textContent = icon;
    }
    if (sparkBtn) sparkBtn.classList.toggle("is-glow", state.player.power === "yarn");
    var pipeBtn = document.getElementById("btn-pipe");
    if (pipeBtn) {
      pipeBtn.hidden = !(mode === "playing" && Engine.nearBonusPipe(state));
    }
  }

  /* ---------- Level Lifecycle ---------- */
  function handleSound(name, arg) {
    if (!Audio || typeof Audio[name] !== "function") return;
    Audio[name](arg);
  }

  function showEndBanner(title, subtitle, emoji) {
    if (!bannerEl) return;
    document.getElementById("end-emoji").textContent = emoji;
    document.getElementById("end-title").textContent = title;
    document.getElementById("end-sub").textContent = subtitle;
    bannerEl.hidden = false;
  }

  function hideEndBanner() {
    if (bannerEl) bannerEl.hidden = true;
  }

  function makeLevelCallbacks() {
    return {
      onSound: handleSound,
      onDeath: function (info) {
        openDeathBrainBreak(info);
      },
      onWin: function (result) {
        mode = "ending";
        clearInputs();
        var twoP = isTwoPlayer();
        if (twoP) {
          Engine.recordSlotLevelClear(session, state, result);
          Engine.recordBestScore(save, result.score);
        } else {
          Engine.recordLevelClear(save, result);
        }
        var isFinal = result.index === Levels.LEVEL_COUNT - 1;
        var pPrefix = twoP ? ("P" + state.playerNum + " · ") : "";
        showEndBanner(
          isFinal ? (pPrefix + "YOU SAVED THE GRAND NUMBER QUEEN!") : (pPrefix + result.code + " CLEARED!"),
          "Rescued " + result.rescueCat.name + "! • " + result.treats + " runes • " + result.kittens + "/3 owls",
          isFinal ? "👑" : "🧙"
        );
        window.setTimeout(function () {
          hideEndBanner();
          if (twoP && isFinal) {
            var curSlot = Engine.getActiveSlot(session);
            curSlot.levelIdx = 0;
            curSlot.code = Levels.getLevel(0).code;
            curSlot.savedState = null;
            startLevel(0, { carryRun: true });
          } else if (isFinal) {
            state = Engine.restartAfterGameOver(state, makeLevelCallbacks());
            openMap(true);
          } else {
            startLevel(result.index + 1, { carryRun: true });
          }
        }, 1600);
      }
    };
  }

  function restartFreshRun() {
    clearInputs();
    hideEndBanner();
    brainIsGameOver = false;
    setBrainGameOverChrome(false);
    if (mapOverlay) mapOverlay.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (brainOverlay) brainOverlay.hidden = true;
    if (handoffOverlay) handoffOverlay.hidden = true;
    if (results2pOverlay) results2pOverlay.hidden = true;

    if (isTwoPlayer()) {
      startTwoPlayerGame(0);
      return;
    }

    save.lastLevel = 0;
    Engine.writeSave(save);

    state = Engine.restartAfterGameOver(state, Object.assign({
      kidMode: save.kidMode,
      deathCount: deathCount
    }, makeLevelCallbacks()));

    mode = "playing";
    if (touchControls) touchControls.hidden = false;
    syncPlayerChrome();
    updateHud();
  }

  function startLevel(levelIndex, opts) {
    opts = opts || {};
    clearInputs();
    hideEndBanner();
    brainIsGameOver = false;
    setBrainGameOverChrome(false);
    if (mapOverlay) mapOverlay.hidden = true;
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (brainOverlay) brainOverlay.hidden = true;
    if (handoffOverlay) handoffOverlay.hidden = true;
    if (results2pOverlay) results2pOverlay.hidden = true;

    if (opts.fresh2P) {
      startTwoPlayerGame(levelIndex);
      return;
    }

    var twoP = isTwoPlayer();
    var mustReset = !!opts.freshRun || state.gameOver || state.lives <= 0;
    var targetIndex = opts.freshRun ? (opts.index != null ? opts.index : 0) : levelIndex;
    if (!twoP) {
      save.lastLevel = targetIndex;
      Engine.writeSave(save);
    }

    var callbacks = makeLevelCallbacks();
    if (mustReset) {
      state = Engine.createGameState(targetIndex, Object.assign({
        kidMode: save.kidMode,
        playerNum: twoP ? state.playerNum : 1,
        twoPlayer: twoP,
        deathCount: twoP ? (state.deathCount || 0) : deathCount,
        lives: opts.lives != null ? opts.lives : Engine.defaultLives(save.kidMode),
        maxLives: Engine.defaultLives(save.kidMode),
        score: opts.score != null ? opts.score : 0,
        power: opts.power || (save.kidMode ? "big" : "small")
      }, callbacks));
    } else if (opts.carryRun !== false) {
      state = Engine.createNextLevelState(state, Object.assign({
        index: targetIndex,
        kidMode: save.kidMode,
        playerNum: twoP ? state.playerNum : 1,
        twoPlayer: twoP,
        deathCount: twoP ? (state.deathCount || 0) : deathCount,
        lives: opts.lives != null ? opts.lives : state.lives,
        score: opts.score != null ? opts.score : state.score,
        power: opts.power || (state.player ? state.player.power : undefined)
      }, callbacks));
    } else {
      state = Engine.createGameState(targetIndex, Object.assign({
        kidMode: save.kidMode,
        playerNum: twoP ? state.playerNum : 1,
        twoPlayer: twoP,
        deathCount: twoP ? (state.deathCount || 0) : deathCount,
        lives: opts.lives,
        score: opts.score,
        power: opts.power
      }, callbacks));
    }

    if (twoP) {
      Engine.syncSlotFromState(session, state);
    }

    mode = "playing";
    if (touchControls) touchControls.hidden = false;
    syncPlayerChrome();
    updateHud();
  }

  function setPaused(paused) {
    if (paused && mode === "playing") {
      mode = "paused";
      clearInputs();
      if (pauseOverlay) pauseOverlay.hidden = false;
      if (touchControls) touchControls.hidden = true;
    } else if (!paused && mode === "paused") {
      mode = "playing";
      if (pauseOverlay) pauseOverlay.hidden = true;
      if (touchControls) touchControls.hidden = false;
    }
  }

  /* ---------- World / Level Map ---------- */
  function isLevelUnlocked(idx) {
    return save.unlockAll || idx <= (save.unlocked || 0);
  }

  function renderMap() {
    var tabsEl = document.getElementById("world-tabs");
    var gridEl = document.getElementById("level-grid");
    var statsEl = document.getElementById("map-stats");
    var kidBtn = document.getElementById("toggle-kid-mode");
    var unlockBtn = document.getElementById("toggle-unlock-all");
    var playBtn = document.getElementById("btn-continue");

    if (statsEl) {
      var bestPart = (save.bestScore || 0) > 0 ? " • 🏆 Best " + save.bestScore : "";
      statsEl.textContent = "🦉 " + Engine.countRescued(save) + "/32 Owls • ✨ " + (save.totalTreats || 0) + " Runes • 🧠 Break Tier " + Math.max(1, deathCount) + bestPart;
    }
    if (kidBtn) {
      kidBtn.setAttribute("aria-pressed", save.kidMode ? "true" : "false");
      kidBtn.textContent = save.kidMode ? "💖 Kid Mode: ON" : "💖 Kid Mode: OFF";
    }
    if (unlockBtn) {
      unlockBtn.setAttribute("aria-pressed", save.unlockAll ? "true" : "false");
      unlockBtn.textContent = save.unlockAll ? "🔓 All 32 Open" : "🔒 Story Order";
    }
    var mode1Btn = document.getElementById("btn-mode-1p");
    var mode2Btn = document.getElementById("btn-mode-2p");
    if (mode1Btn) {
      mode1Btn.classList.toggle("is-active", playerCount === 1);
      mode1Btn.setAttribute("aria-pressed", playerCount === 1 ? "true" : "false");
    }
    if (mode2Btn) {
      mode2Btn.classList.toggle("is-active", playerCount === 2);
      mode2Btn.setAttribute("aria-pressed", playerCount === 2 ? "true" : "false");
    }
    if (playBtn) {
      var contLv = Levels.getLevel(playerCount === 2 ? 0 : (save.lastLevel || 0));
      playBtn.textContent = playerCount === 2
        ? "▶ Start 2P · " + contLv.code + " · " + contLv.name
        : "▶ Play " + contLv.code + " · " + contLv.name;
    }

    if (tabsEl) {
      tabsEl.innerHTML = "";
      Levels.WORLDS.forEach(function (w, wi) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mw-world-tab" + (wi === selectedWorld ? " is-active" : "");
        btn.style.setProperty("--wcol", w.badgeColor);
        var cleared = 0;
        for (var s = 0; s < 4; s++) {
          var code = (wi + 1) + "-" + (s + 1);
          if (save.completed[code] && save.completed[code].rescued) cleared++;
        }
        btn.innerHTML = '<span class="w-em">' + w.emoji + '</span><span class="w-num">W' + (wi + 1) + '</span><span class="w-done">' + cleared + '/4</span>';
        btn.addEventListener("click", function () {
          Audio.unlock();
          selectedWorld = wi;
          renderMap();
        });
        tabsEl.appendChild(btn);
      });
    }

    if (gridEl) {
      gridEl.innerHTML = "";
      var world = Levels.WORLDS[selectedWorld];
      var heading = document.getElementById("world-heading");
      if (heading) heading.textContent = world.emoji + " World " + world.id + ": " + world.name;

      for (var s = 0; s < 4; s++) {
        (function (stageIdx) {
          var idx = selectedWorld * 4 + stageIdx;
          var lv = Levels.getLevel(idx);
          var unlocked = isLevelUnlocked(idx);
          var done = save.completed[lv.code];
          var card = document.createElement("button");
          card.type = "button";
          card.className = "mw-level-card" + (done && done.rescued ? " is-done" : "") + (!unlocked ? " is-locked" : "");
          card.style.setProperty("--wcol", world.badgeColor);
          card.disabled = !unlocked;
          var themeEmoji = lv.theme === "castle" ? "🏰" : lv.theme === "sky" ? "☁️" : lv.theme === "underground" ? "🕳️" : "🌿";
          var catBadge = done && done.rescued ? "🦉 Rescued " + lv.rescueCat.name : (lv.stage === 4 ? "👑 Boss: " + world.bossName : "Rescue " + lv.rescueCat.name);
          var meta = done
            ? "✨ " + done.treats + " • 🦉 " + done.kittens + "/3 • ★ " + done.bestScore
            : (unlocked ? themeEmoji + " Tap to play!" : "🔒 Clear " + Levels.getLevel(idx - 1).code);
          card.innerHTML =
            '<span class="lc-top"><strong class="lc-code">' + lv.code + '</strong><span class="lc-ico">' + (done && done.rescued ? "✅" : unlocked ? themeEmoji : "🔒") + '</span></span>' +
            '<span class="lc-name">' + lv.name + '</span>' +
            '<span class="lc-cat">' + catBadge + '</span>' +
            '<span class="lc-meta">' + meta + '</span>';
          if (unlocked) {
            card.addEventListener("click", function () {
              Audio.unlock();
              if (playerCount === 2) startTwoPlayerGame(idx);
              else startLevel(idx);
            });
          }
          gridEl.appendChild(card);
        })(s);
      }
    }
  }

  function openMap(showCongrats) {
    mode = "map";
    clearInputs();
    brainIsGameOver = false;
    setBrainGameOverChrome(false);
    if (handoffOverlay) handoffOverlay.hidden = true;
    if (results2pOverlay) results2pOverlay.hidden = true;
    if (!isTwoPlayer() && (state.gameOver || state.lives <= 0)) {
      state = Engine.restartAfterGameOver(state, Object.assign({
        kidMode: save.kidMode,
        deathCount: deathCount
      }, makeLevelCallbacks()));
    }
    if (pauseOverlay) pauseOverlay.hidden = true;
    if (brainOverlay) brainOverlay.hidden = true;
    if (touchControls) touchControls.hidden = true;
    selectedWorld = Math.floor((save.lastLevel || 0) / 4);
    syncPlayerChrome();
    updateHud();
    renderMap();
    if (mapOverlay) mapOverlay.hidden = false;
    var congratsEl = document.getElementById("map-congrats");
    if (congratsEl) congratsEl.hidden = !showCongrats;
  }

  /* ---------- Canvas Resize & Render Loop ---------- */
  function portraitDeckActive() {
    return window.matchMedia("(orientation: portrait) and (max-width: 600px)").matches;
  }

  function layoutBottomPad() {
    if (portraitDeckActive() || mode !== "playing") return 0;
    if (!touchControls || touchControls.hidden) return 0;
    var row = touchControls.querySelector(".mw-controls-row") || touchControls;
    return Math.round(row.getBoundingClientRect().height + 8);
  }

  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    cssW = Math.max(300, Math.round(rect.width || window.innerWidth));
    cssH = Math.max(240, Math.round(rect.height || window.innerHeight));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loop(now) {
    var dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;

    if (mode === "playing" || mode === "ending") {
      state.viewBottomPad = layoutBottomPad();
      Engine.step(state, input, dt);
      updateHud();
    } else if (mode === "map") {
      state.viewBottomPad = 0;
      state.time += dt;
      state.cameraX = 120 + Math.sin(state.time * 0.25) * 120;
    }

    if (ctx) Renderer.render(ctx, state, cssW, cssH);
    window.requestAnimationFrame(loop);
  }

  function bindUi() {
    var soundBtn = document.getElementById("btn-sound");
    function paintSound() {
      if (!soundBtn) return;
      var muted = Audio.isMuted();
      soundBtn.textContent = muted ? "🔇" : "🔊";
      soundBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    }
    if (soundBtn) {
      soundBtn.addEventListener("click", function () { Audio.toggleMute(); paintSound(); });
      paintSound();
    }
    var mode1Btn = document.getElementById("btn-mode-1p");
    var mode2Btn = document.getElementById("btn-mode-2p");
    if (mode1Btn) mode1Btn.addEventListener("click", function () {
      Audio.unlock();
      playerCount = 1;
      session = null;
      syncPlayerChrome();
      renderMap();
    });
    if (mode2Btn) mode2Btn.addEventListener("click", function () {
      Audio.unlock();
      playerCount = 2;
      renderMap();
    });
    var mapBtn = document.getElementById("btn-map");
    if (mapBtn) mapBtn.addEventListener("click", function () { setPaused(true); });
    var contBtn = document.getElementById("btn-continue");
    if (contBtn) contBtn.addEventListener("click", function () {
      Audio.unlock();
      if (playerCount === 2) startTwoPlayerGame(0);
      else startLevel(save.lastLevel || 0);
    });
    var startTurnBtn = document.getElementById("btn-start-turn");
    if (startTurnBtn) startTurnBtn.addEventListener("click", startActiveTurn);
    var resPlayAgain = document.getElementById("btn-2p-play-again");
    if (resPlayAgain) resPlayAgain.addEventListener("click", function () {
      Audio.unlock();
      startTwoPlayerGame(0);
    });
    var resToMap = document.getElementById("btn-2p-to-map");
    if (resToMap) resToMap.addEventListener("click", function () { openMap(false); });
    var resumeBtn = document.getElementById("btn-resume");
    if (resumeBtn) resumeBtn.addEventListener("click", function () { setPaused(false); });
    var restartBtn = document.getElementById("btn-restart");
    if (restartBtn) restartBtn.addEventListener("click", function () {
      if (pauseOverlay) pauseOverlay.hidden = true;
      startLevel(state.levelIndex, { carryRun: true });
    });
    var toMapBtn = document.getElementById("btn-to-map");
    if (toMapBtn) toMapBtn.addEventListener("click", function () { openMap(false); });
    var kidBtn = document.getElementById("toggle-kid-mode");
    if (kidBtn) kidBtn.addEventListener("click", function () {
      save.kidMode = !save.kidMode;
      Engine.writeSave(save);
      if (state.lives >= state.maxLives && !state.gameOver) {
        state = Engine.createGameState(state.levelIndex, Object.assign({
          kidMode: save.kidMode,
          deathCount: deathCount
        }, makeLevelCallbacks()));
        updateHud();
      }
      renderMap();
    });
    var unlockBtn = document.getElementById("toggle-unlock-all");
    if (unlockBtn) unlockBtn.addEventListener("click", function () {
      save.unlockAll = !save.unlockAll;
      Engine.writeSave(save);
      renderMap();
    });
  }

  function init() {
    bindTouchButtons();
    bindKeyboard();
    bindUi();
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", function () { window.setTimeout(resize, 150); });

    var direct = queryLevelIndex();
    if (direct != null) startLevel(direct);
    else openMap(false);
    window.requestAnimationFrame(loop);

    root.__mathWizardTest = {
      getState: function () { return state; },
      getSave: function () { return save; },
      getMode: function () { return mode; },
      getPlayerCount: function () { return playerCount; },
      getSession: function () { return session; },
      isGameOver: function () { return brainIsGameOver || !!state.gameOver; },
      getDeathCount: function () { return isTwoPlayer() ? (state.deathCount || 0) : deathCount; },
      getQuestion: function () { return activeQuestion; },
      setPlayerCount: function (n) {
        playerCount = n === 2 ? 2 : 1;
        if (playerCount === 1) session = null;
        if (mode === "map") renderMap();
        syncPlayerChrome();
      },
      startTwoPlayer: startTwoPlayerGame,
      startTurn: startActiveTurn,
      startLevel: startLevel,
      advanceLevel: function (idx) { startLevel(idx != null ? idx : state.levelIndex + 1, { carryRun: true }); },
      restartGameOver: restartFreshRun,
      openMap: openMap,
      triggerDeath: function (forceTier) {
        if (forceTier != null) {
          if (isTwoPlayer()) {
            state.deathCount = Math.max(0, forceTier - 1);
          } else {
            deathCount = Math.max(0, forceTier - 1);
            state.deathCount = deathCount;
          }
        }
        Engine.loseLife(state);
      }
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : globalThis);
