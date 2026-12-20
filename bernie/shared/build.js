/* Build-a-vehicle by finding the next real part.
   Tap a photo or picture tile. In 3D mode earned parts snap onto the Three.js loader;
   in 2D fallback mode they fly to their board spot.
   Wrong answers show brief feedback, record on the persistent scoreboard (streak resets),
   and immediately advance to a fresh non-repeating question (no redo). */
(function (root) {
  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function reduced() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function title(name) {
    if (!name) return "";
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  function iconButton(className, icon, label) {
    var btn = el("button", className);
    btn.type = "button";
    var mark = el("span", "btn-icon");
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = icon;
    var text = el("span", "btn-label");
    text.textContent = label;
    btn.appendChild(mark);
    btn.appendChild(text);
    return btn;
  }

  function makeScoreChip(kind, icon, initial) {
    var item = el("span", "sb-item sb-" + kind);
    var mark = el("span", "sb-icon");
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = icon;
    var val = el("span", "sb-val sb-" + kind + "-val");
    val.textContent = String(initial || 0);
    item.appendChild(mark);
    item.appendChild(val);
    return item;
  }

  function start(opts) {
    var vehicle = opts.vehicle;
    var questions = opts.questions;
    var speak = opts.speak;
    var photo = !!(vehicle.board && vehicle.parts[0] && vehicle.parts[0].src);
    var placed = [];
    var round = null;
    var prevKey = "";
    var roundToken = 1;
    var busy = false;
    var started = false;
    var alive = true;
    var missedIds = {};
    var gestureAt = 0;
    var gestureX = null;
    var gestureY = null;
    var guess = root.BernieGuess.createState();
    var scoreboard = opts.scoreboard || (
      root.BernieScoreboard && root.BernieScoreboard.createScoreboard
        ? root.BernieScoreboard.createScoreboard({ storage: opts.storage })
        : null
    );
    var deck = questions && questions.createDeck
      ? questions.createDeck({ category: "all", storage: opts.storage })
      : null;
    var engine3d = null;
    var advanceTimer = 0;

    var wrap = el("div", "build");

    var scoreboardEl = el("div", "scoreboard");
    scoreboardEl.setAttribute("role", "status");
    scoreboardEl.setAttribute("aria-live", "polite");
    var sbCorrect = makeScoreChip("correct", "✅", 0);
    var sbStreak = makeScoreChip("streak", "🔥", 0);
    var sbTotal = makeScoreChip("total", "🎯", 0);
    scoreboardEl.appendChild(sbCorrect);
    scoreboardEl.appendChild(sbStreak);
    scoreboardEl.appendChild(sbTotal);

    var hud = el("div", "hud");
    var catChip = el("span", "cat-chip");
    catChip.hidden = true;
    var word = el("p", "prompt-word");
    var speaker = el("button", "speaker");
    speaker.type = "button";
    speaker.textContent = "🔊";
    speaker.setAttribute("aria-label", "Hear it");
    var pips = el("div", "pips");
    pips.setAttribute("aria-hidden", "true");
    hud.appendChild(catChip);
    hud.appendChild(word);
    hud.appendChild(speaker);
    hud.appendChild(pips);

    var note = el("p", "try");
    note.setAttribute("role", "status");
    var art = el("div", "art");
    var choices = el("div", "choices");
    var startBtn = iconButton("start-go", "▶", "Start");
    var pendingRound = null;

    wrap.appendChild(scoreboardEl);
    wrap.appendChild(hud);
    wrap.appendChild(note);
    wrap.appendChild(art);
    wrap.appendChild(choices);
    wrap.appendChild(startBtn);
    opts.mount.innerHTML = "";
    opts.mount.appendChild(wrap);

    var board = null;

    function nextUnplacedIndex(extraId) {
      var order = questions.order;
      var i;
      for (i = 0; i < order.length; i++) {
        var id = order[i].id;
        if (id === extraId) continue;
        if (placed.indexOf(id) === -1) return i;
      }
      return -1;
    }

    function paintScoreboard() {
      var cat = round && round.category ? round.category : (vehicle.id || "loader");
      var snap = scoreboard ? scoreboard.getStats(cat) : {
        overall: { correct: 0, total: 0, streak: 0, bestStreak: 0 },
        category: { correct: 0, total: 0, streak: 0, bestStreak: 0 }
      };
      var overall = snap.overall;
      var catStats = snap.category || { correct: 0, total: 0, streak: 0, bestStreak: 0 };
      var cVal = sbCorrect.querySelector(".sb-correct-val");
      var sVal = sbStreak.querySelector(".sb-streak-val");
      var tVal = sbTotal.querySelector(".sb-total-val");
      if (cVal) cVal.textContent = String(overall.correct);
      if (sVal) sVal.textContent = String(overall.streak);
      if (tVal) tVal.textContent = String(overall.total);
      scoreboardEl.dataset.correct = String(overall.correct);
      scoreboardEl.dataset.streak = String(overall.streak);
      scoreboardEl.dataset.total = String(overall.total);
      scoreboardEl.dataset.category = cat;
      scoreboardEl.dataset.catCorrect = String(catStats.correct);
      scoreboardEl.dataset.catTotal = String(catStats.total);
      scoreboardEl.setAttribute(
        "aria-label",
        overall.correct + " correct, " + overall.streak + " streak, " + overall.total + " answered"
      );
    }

    function bit(part) {
      var img = el("img", "bit");
      img.src = part.src;
      img.alt = "";
      img.draggable = false;
      var box = vehicle.board;
      img.style.left = (part.x / box.w * 100) + "%";
      img.style.top = (part.y / box.h * 100) + "%";
      img.style.width = (part.w / box.w * 100) + "%";
      img.style.height = (part.h / box.h * 100) + "%";
      return img;
    }

    function paintBoard() {
      if (!board) {
        board = el("div", "board");
        board.style.aspectRatio = vehicle.board.w + " / " + vehicle.board.h;
        art.appendChild(board);
      }
      board.innerHTML = "";
      var skin = el("div", "outline");
      var ghost = el("img", "silhouette");
      ghost.src = vehicle.outline || "img/outline.webp";
      ghost.alt = "";
      ghost.draggable = false;
      skin.appendChild(ghost);
      board.appendChild(skin);
      var have = {};
      var i;
      for (i = 0; i < placed.length; i++) have[placed[i]] = true;
      for (i = 0; i < vehicle.parts.length; i++) {
        if (have[vehicle.parts[i].id]) board.appendChild(bit(vehicle.parts[i]));
      }
    }

    function activeTargetPartId() {
      if (!started || !round) return "";
      return round.targetPartId || (round.category === "loader" ? round.answer : "");
    }

    function paintVehicle(justPlacedId) {
      if (engine3d) {
        engine3d.updateBuild({
          placed: placed.slice(),
          targetId: activeTargetPartId(),
          justPlacedId: justPlacedId || ""
        });
      }
      if (photo) {
        paintBoard();
        return;
      }
      if (vehicle.draw && placed.length) {
        vehicle.draw(art, {
          parts: placed.slice(),
          just: placed[placed.length - 1]
        });
      }
      var old = art.querySelectorAll(".bit");
      var i;
      for (i = old.length - 1; i >= 0; i--) old[i].remove();
      for (i = 0; i < placed.length; i++) {
        var mark = el("span", "bit");
        mark.dataset.id = placed[i];
        art.appendChild(mark);
      }
    }

    function attach3D(eng) {
      if (!alive || !eng || engine3d) return;
      engine3d = eng;
      wrap.classList.add("is-3d");
      engine3d.enterBuildMode({
        placed: placed.slice(),
        targetId: activeTargetPartId(),
        quizActive: started
      });
    }

    function onReady3D(event) {
      if (event && event.detail) attach3D(event.detail);
      else if (root.Bernie3D) attach3D(root.Bernie3D);
    }

    if (root.Bernie3D) {
      attach3D(root.Bernie3D);
    } else if (root.addEventListener) {
      root.addEventListener("bernie-3d-ready", onReady3D);
    }

    function partById(id) {
      var i;
      for (i = 0; i < vehicle.parts.length; i++) {
        if (vehicle.parts[i].id === id) return vehicle.parts[i];
      }
      return null;
    }

    function tileSrc(id) {
      var part = partById(id);
      if (part && part.svg) return part.svg;
      return "img/tile-" + id + ".webp";
    }

    function paintPips() {
      pips.innerHTML = "";
      var order = questions.order;
      var i;
      for (i = 0; i < order.length; i++) {
        var on = placed.indexOf(order[i].id) !== -1;
        var pip = el("span", "pip" + (on ? " got" : ""));
        var icon = el("img", "pip-photo");
        icon.src = tileSrc(order[i].id);
        icon.alt = "";
        icon.draggable = false;
        pip.appendChild(icon);
        pips.appendChild(pip);
      }
    }

    function paintChoices() {
      choices.innerHTML = "";
      if (!round) return;
      var token = roundToken;
      round.choices.forEach(function (choice) {
        var btn = el("button", "choice");
        btn.type = "button";
        btn.dataset.id = choice.id;
        btn.setAttribute("aria-label", choice.label || choice.name);
        if (choice.svg) {
          btn.classList.add("svg-choice");
          var svgImg = el("img", "choice-photo choice-svg");
          svgImg.src = choice.svg;
          svgImg.alt = "";
          svgImg.draggable = false;
          btn.appendChild(svgImg);
        } else if (choice.emoji) {
          btn.classList.add("pic");
          var emo = el("span", "choice-emoji");
          emo.setAttribute("aria-hidden", "true");
          emo.textContent = choice.emoji;
          btn.appendChild(emo);
        } else {
          var img = el("img", "choice-photo");
          img.src = choice.svg || tileSrc(choice.id);
          img.alt = "";
          img.draggable = false;
          btn.appendChild(img);
          if (choice.id === "front-wheel" || choice.id === "rear-wheel") {
            var tag = el("span", "wheel-tag");
            tag.setAttribute("aria-hidden", "true");
            tag.textContent = choice.id === "front-wheel" ? "F" : "R";
            btn.appendChild(tag);
          }
        }
        btn.addEventListener("click", function (event) {
          if (event && typeof event.clientX === "number" && (event.clientX || event.clientY)) {
            var at = Date.now();
            var sameSpot = gestureX !== null && at - gestureAt < 450 &&
              Math.abs(event.clientX - gestureX) < 28 &&
              Math.abs(event.clientY - gestureY) < 28;
            if (sameSpot) {
              if (event.preventDefault) event.preventDefault();
              if (event.stopPropagation) event.stopPropagation();
              return;
            }
            gestureAt = at;
            gestureX = event.clientX;
            gestureY = event.clientY;
          }
          if (event && event.preventDefault) event.preventDefault();
          if (event && event.stopPropagation) event.stopPropagation();
          choose(choice.id, token);
        });
        choices.appendChild(btn);
      });
    }

    function remember() {
      wrap.dataset.answer = round ? round.answer : "";
      wrap.dataset.say = round ? round.say : "";
      wrap.dataset.category = round && round.category ? round.category : (vehicle.id || "loader");
      wrap.dataset.placed = String(placed.length);
    }

    function paintWheelCue() {
      var old = hud.querySelector(".wheel-cue");
      if (old) old.remove();
      if (!started || !round || round.category !== "loader" ||
          (round.id !== "front-wheel" && round.id !== "rear-wheel")) {
        return;
      }
      var cue = el("div", "wheel-cue");
      cue.setAttribute("aria-hidden", "true");
      var img = el("img");
      img.src = vehicle.outline || "img/outline.webp";
      img.alt = "";
      img.draggable = false;
      var dot = el("span", "wheel-cue-dot " + (round.id === "front-wheel" ? "front" : "rear"));
      cue.appendChild(img);
      cue.appendChild(dot);
      if (word.nextSibling) hud.insertBefore(cue, word.nextSibling);
      else hud.appendChild(cue);
    }

    function paintCategoryChip() {
      var vehicleCat = vehicle.id || "loader";
      if (!started || !round || !round.category || round.category === "loader" || round.category === vehicleCat) {
        catChip.hidden = true;
        catChip.textContent = "";
        return;
      }
      var icon = round.categoryIcon ? round.categoryIcon + " " : "";
      catChip.textContent = icon + (round.categoryName || title(round.category));
      catChip.hidden = false;
    }

    function paintPrompt() {
      if (!round) return;
      word.textContent = round.label ? round.label : title(round.name);
      paintCategoryChip();
      paintWheelCue();
      paintScoreboard();
      remember();
    }

    function showPlay(on) {
      word.hidden = !on;
      speaker.hidden = !on;
      choices.hidden = !on;
      scoreboardEl.hidden = !on;
      startBtn.hidden = on;
      wrap.classList.toggle ? wrap.classList.toggle("playing", !!on) : null;
      if (engine3d) engine3d.setBuildQuizActive(!!on);
      if (on) {
        paintCategoryChip();
        paintWheelCue();
        paintScoreboard();
      } else {
        catChip.hidden = true;
        var cue = hud.querySelector(".wheel-cue");
        if (cue) cue.remove();
      }
    }

    /* Speech exists only here, and only because the speaker button was tapped. */
    function hear() {
      if (!started || !round || !speak) return;
      speak.arm();
      if (speak.lines) speak.lines([round.say]);
      else speak.speak(round.say);
    }

    function buttonFor(id) {
      var buttons = choices.querySelectorAll(".choice");
      var i;
      for (i = 0; i < buttons.length; i++) {
        if (buttons[i].dataset.id === id) return buttons[i];
      }
      return null;
    }

    function disableAllChoices() {
      var buttons = choices.querySelectorAll(".choice");
      var i;
      for (i = 0; i < buttons.length; i++) buttons[i].disabled = true;
    }

    function wiggle(id) {
      var btn = buttonFor(id);
      if (!btn) return;
      btn.classList.remove("wiggle");
      if (typeof btn.offsetWidth === "number") void btn.offsetWidth;
      btn.classList.add("wiggle");
    }

    function markWrong(id) {
      var btn = buttonFor(id);
      if (!btn || btn.dataset.id !== id) return;
      missedIds[id] = true;
      btn.classList.add("spent", "miss");
      if (!btn.querySelector(".mark-x")) {
        var mark = el("span", "mark-x");
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = "✕";
        btn.appendChild(mark);
      }
      wiggle(id);
      disableAllChoices();
    }

    function landBox(part) {
      if (!board || !board.getBoundingClientRect || !part || !vehicle.board) return null;
      var rect = board.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      var box = vehicle.board;
      return {
        left: rect.left + (part.x / box.w) * rect.width,
        top: rect.top + (part.y / box.h) * rect.height,
        width: (part.w / box.w) * rect.width,
        height: (part.h / box.h) * rect.height
      };
    }

    function partRecord(id) {
      var i;
      for (i = 0; i < vehicle.parts.length; i++) {
        if (vehicle.parts[i].id === id) return vehicle.parts[i];
      }
      return { id: id };
    }

    function flyTo(fromBtn, part, done) {
      if (engine3d) {
        done();
        return;
      }
      var photoNode = fromBtn && fromBtn.querySelector(".choice-photo");
      var to = landBox(part);
      if (reduced() || !fromBtn || !fromBtn.getBoundingClientRect || !to || !photoNode) {
        done();
        return;
      }
      var from = fromBtn.getBoundingClientRect();
      if (!from.width || !to.width) {
        done();
        return;
      }
      var flyer = el("img", "flyer");
      flyer.src = photoNode.src;
      flyer.alt = "";
      flyer.style.left = from.left + "px";
      flyer.style.top = from.top + "px";
      flyer.style.width = from.width + "px";
      flyer.style.height = from.height + "px";
      document.body.appendChild(flyer);
      var frame = root.requestAnimationFrame || function (fn) { return root.setTimeout(fn, 16); };
      frame(function () {
        flyer.style.left = to.left + "px";
        flyer.style.top = to.top + "px";
        flyer.style.width = Math.max(to.width, 24) + "px";
        flyer.style.height = Math.max(to.height, 24) + "px";
      });
      root.setTimeout(function () {
        flyer.remove();
        done();
      }, 620);
    }

    function freshBankRound(previousKey) {
      var targetIdx = nextUnplacedIndex("");
      var targetId = targetIdx >= 0 ? questions.order[targetIdx].id : "";
      if (deck) {
        var drawn = deck.draw({ previousKey: previousKey });
        drawn.targetPartId = targetId;
        return drawn;
      }
      var fallback = questions.makeRound(Math.random, Math.max(0, targetIdx), previousKey);
      fallback.targetPartId = targetId;
      return fallback;
    }

    function loadRound() {
      root.BernieGuess.nextQuestion(guess);
      if (pendingRound) {
        round = pendingRound;
        pendingRound = null;
      } else {
        var nextIdx = nextUnplacedIndex("");
        round = questions.makeRound(Math.random, Math.max(0, nextIdx), prevKey);
      }
      roundToken += 1;
      missedIds = {};
      note.textContent = "";
      paintPrompt();
      paintChoices();
      paintVehicle();
      paintPips();
    }

    function finishBuild() {
      choices.hidden = true;
      speaker.hidden = true;
      catChip.hidden = true;
      word.hidden = false;
      word.textContent = "You built it!";
      note.textContent = "";
      wrap.classList.add("finished");
      art.classList.add("done-build", "shine");
      if (board) {
        board.classList.add("built", "shine");
        var skin = board.querySelector(".outline");
        if (skin) skin.remove();
      }
      if (engine3d) engine3d.celebrateBuild();
      paintPips();
      paintScoreboard();
      remember();

      var prizeRes = null;
      var prizes = root.BerniePrizes;
      var prizeStore = opts.prizes || (prizes && prizes.defaultStore ? prizes.defaultStore() : null);
      if (prizeStore && vehicle.id) {
        prizeRes = prizeStore.addProgress(vehicle.id + "_build", 1);
      }
      var newlyWon = prizeRes && prizeRes.newlyUnlocked && prizeRes.newlyUnlocked[0];
      var actionLabel = vehicle.id === "engine" ? "Rev it!" : (vehicle.id === "excavator" ? "Dig it!" : "Drive it!");

      function proceed() {
        alive = false;
        if (advanceTimer) root.clearTimeout(advanceTimer);
        if (root.removeEventListener) root.removeEventListener("bernie-3d-ready", onReady3D);
        busy = false;
        if (opts.onDone) opts.onDone();
      }

      root.setTimeout(function () {
        if (!alive) return;
        if (newlyWon && prizes && prizes.showWinModal) {
          prizes.showWinModal(newlyWon, {
            store: prizeStore,
            buttonLabel: actionLabel,
            hubHref: "../index.html",
            onContinue: proceed
          });
        } else {
          proceed();
        }
      }, newlyWon ? 1100 : 2000);
    }

    function advanceAfterMiss(missedRound) {
      busy = true;
      prevKey = missedRound.key;
      pendingRound = freshBankRound(missedRound.key);
      if (advanceTimer) root.clearTimeout(advanceTimer);
      advanceTimer = root.setTimeout(function () {
        advanceTimer = 0;
        if (!alive) return;
        busy = false;
        loadRound();
      }, 650);
    }

    function commit(currentRound, fromBtn) {
      busy = true;
      disableAllChoices();
      if (fromBtn) fromBtn.classList.add("correct");
      var earnedPartId = currentRound.targetPartId || currentRound.id;
      var willFinish = placed.indexOf(earnedPartId) === -1 && (placed.length + 1 >= questions.order.length);
      if (!willFinish) {
        var nextIdx = nextUnplacedIndex(earnedPartId);
        pendingRound = questions.makeRound(Math.random, Math.max(0, nextIdx), currentRound.key);
      }
      flyTo(fromBtn, partRecord(earnedPartId), function () {
        if (placed.indexOf(earnedPartId) === -1) placed.push(earnedPartId);
        prevKey = currentRound.key;
        paintVehicle(earnedPartId);
        paintPips();
        remember();
        if (willFinish) {
          finishBuild();
          return;
        }
        /* Let the landed piece and the filled pip sit before the next question. */
        root.setTimeout(function () {
          busy = false;
          loadRound();
        }, 1400);
      });
    }

    function choose(id, token) {
      if (!started || busy || token !== roundToken || !round) return;
      var isCorrect = id === round.answer;
      var result = root.BernieGuess.answer(guess, isCorrect);
      if (result.ignore || result.revoke) return;
      var cat = round.category || vehicle.id || "loader";
      if (scoreboard) scoreboard.record(cat, isCorrect);
      paintScoreboard();
      if (result.wrong) {
        markWrong(id);
        note.textContent = "";
        advanceAfterMiss(round);
        return;
      }
      if (!result.earned) return;
      commit(round, buttonFor(id));
    }

    speaker.addEventListener("click", hear);

    startBtn.addEventListener("click", function () {
      if (started) return;
      started = true;
      showPlay(true);
      paintVehicle();
    });

    loadRound();
    showPlay(false);
    paintPips();
    paintVehicle();
  }

  root.BernieBuild = { start: start };
})(typeof window !== "undefined" ? window : global);
