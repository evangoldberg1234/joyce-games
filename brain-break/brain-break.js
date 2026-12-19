/* Shared Brain Break for any game on the site.
   Include this script, then at the end of a level:
   JoyceBrainBreaks.levelEnd({ won: true, level: n }).then(continueGame);
   The promise resolves when the child taps Keep playing.
   Includes persistent no-repeat decks, shared kid-friendly scoreboard,
   no-redo advance on wrong answer, and a compact text search bar. */
(function () {
  var STORAGE_KEY = "joyce-brain-breaks";
  var SCORE_KEY = "joyce-question-scoreboard";
  var SCORE_META = [
    { id: "math", label: "Math" },
    { id: "parsha", label: "Parsha" },
    { id: "hebrew", label: "Hebrew" },
    { id: "russian", label: "Russian" },
    { id: "english", label: "English" },
    { id: "verbal", label: "Verbal" }
  ];
  var waiters = [];
  var booted = false;
  var session = null;

  function whenReady(fn) {
    if (booted) fn();
    else waiters.push(fn);
  }

  function loadScoreboard() {
    var base = window.BBEngine && window.BBEngine.freshScoreboard
      ? window.BBEngine.freshScoreboard()
      : { streak: 0, bestStreak: 0, categories: {} };
    try {
      var saved = JSON.parse(localStorage.getItem(SCORE_KEY) || "null");
      if (!saved || typeof saved !== "object") return base;
      base.streak = Math.max(0, Number(saved.streak) || 0);
      base.bestStreak = Math.max(base.streak, Number(saved.bestStreak) || 0);
      SCORE_META.forEach(function (meta) {
        var r = (saved.categories && saved.categories[meta.id]) || {};
        var c = Math.max(0, Number(r.correct) || 0);
        var t = Math.max(c, Number(r.total) || 0);
        base.categories[meta.id] = {
          correct: c,
          total: t,
          streak: Math.max(0, Number(r.streak) || 0),
          bestStreak: Math.max(0, Number(r.bestStreak) || 0)
        };
      });
    } catch (err) { /* ignore private mode */ }
    return base;
  }

  function saveScoreboard(board) {
    try {
      localStorage.setItem(SCORE_KEY, JSON.stringify(board));
    } catch (err) { /* ignore private mode */ }
  }

  function createSession() {
    var breakOpen = false;
    var openPromise = null;
    var finishBreak = null;
    var gameLevel = 1;
    var won = false;
    var state = loadState();
    repairKids();
    var liveCache = {};
    var returnPhase = "question";
    var overlay = null;
    var questions = [];
    var qIndex = 0;
    var requiredCorrect = 3;
    var correctInRound = 0;
    var wrongInRound = 0;
    var recorded = false;
    var answeredWrong = false;
    var searchOpen = false;
    var searchQuery = "";
    var owner = null;
    var phase = "players";
    var advanceTimer = 0;

    function kid(name) {
      if (!state[name]) state[name] = window.BBEngine.freshKid(name);
      return state[name];
    }

    function ensureDecks() {
      if (!state.decks || typeof state.decks !== "object") state.decks = {};
      return state.decks;
    }

    function save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (err) {
        /* Private mode can block storage. The break still works. */
      }
    }

    function repairKids() {
      ["joyce", "miriam"].forEach(function (name) {
        var fresh = window.BBEngine.freshKid(name);
        var saved = state[name] || {};
        Object.keys(fresh).forEach(function (subject) {
          var got = saved[subject] || {};
          fresh[subject] = {
            level: window.BBEngine.clampLevel(got.level == null ? fresh[subject].level : got.level, window.BBEngine.MAX[subject]),
            streak: Number(got.streak) || 0,
            missStreak: Number(got.missStreak) || 0,
            placed: !!got.placed,
            correctCount: Number(got.correctCount) || 0
          };
        });
        state[name] = fresh;
      });
    }

    function readingNow() {
      var key = window.BBEngine.iso(window.BBEngine.saturdayOnOrAfter(new Date()));
      if (Object.prototype.hasOwnProperty.call(liveCache, key)) {
        return liveCache[key] && liveCache[key] !== "pending" ? liveCache[key] : null;
      }
      var row = window.BBEngine.currentReading(new Date());
      if (!row) fetchHebcal(key);
      return row;
    }

    function fetchHebcal(key) {
      if (typeof fetch !== "function" || liveCache[key] === "pending") return;
      liveCache[key] = "pending";
      var url = "https://www.hebcal.com/hebcal?v=1&cfg=json&s=on&maj=on&start=" + key + "&end=" + key;
      fetch(url)
        .then(function (response) { return response.json(); })
        .then(function (data) {
          var row = window.BBEngine.readingFromHebcalItems(data && data.items, key);
          liveCache[key] = row || null;
        })
        .catch(function () {
          liveCache[key] = null;
        });
    }

    function styleBoost() {
      if (!window.JoyceStyle || typeof window.JoyceStyle.boost !== "function") return 0;
      var n = Number(window.JoyceStyle.boost());
      if (!isFinite(n) || n < 0) return 0;
      return n;
    }

    function levelFor(who, subject) {
      var boost = styleBoost();
      var stored = who[subject].level;
      if (typeof window.BBEngine.presentLevel === "function") {
        return window.BBEngine.presentLevel(stored, subject, gameLevel, boost);
      }
      return window.BBEngine.effectiveLevel(stored, subject, gameLevel, boost);
    }

    function deckKey(subject, level) {
      return (state.player || "joyce") + ":" + subject + ":" + level;
    }

    function makeQuestion(subject, who, rng, reading, avoidPrompt) {
      var level = levelFor(who, subject);
      var decks = ensureDecks();
      var dk = deckKey(subject, level);

      if (subject === "math") {
        var qm = null;
        var recentM = Array.isArray(decks[dk]) ? decks[dk] : [];
        for (var triesM = 0; triesM < 25; triesM++) {
          qm = window.BBEngine.generateMath(level, rng);
          if (qm.prompt !== avoidPrompt && recentM.indexOf(qm.prompt) === -1) break;
        }
        decks[dk] = recentM.concat([qm.prompt]).slice(-40);
        return qm;
      }

      if (subject === "words") {
        var qw = null;
        var recentW = Array.isArray(decks[dk]) ? decks[dk] : [];
        for (var triesW = 0; triesW < 25; triesW++) {
          qw = window.BBEngine.generateWords(level, rng);
          if (qw.prompt !== avoidPrompt && recentW.indexOf(qw.prompt) === -1) break;
        }
        decks[dk] = recentW.concat([qw.prompt]).slice(-40);
        return qw;
      }

      if (subject === "translate") {
        var pack = window.BBEngine.generateTranslateFromDeck(level, rng, state.dirIndex || 0, decks[dk]);
        state.dirIndex = pack.nextDirIndex;
        decks[dk] = pack.deck;
        return pack.question;
      }

      var pPack = window.BBEngine.pickParshaFromDeck(level, rng, reading, decks[dk]);
      decks[dk] = pPack.deck;
      return pPack.question;
    }

    function buildQuestions(who) {
      var plan = window.BBEngine.subjectsForBreak(state.rotIndex || 0);
      state.rotIndex = plan.nextRot;
      var rng = window.BBEngine.mulberry32((Date.now() ^ ((state.rotIndex + 1) * 9973)) >>> 0);
      var reading = readingNow();
      if (reading === "pending") reading = null;
      requiredCorrect = plan.subjects.length || 3;
      return plan.subjects.map(function (subject) {
        return makeQuestion(subject, who, rng, reading);
      });
    }

    function refreshLaterQuestions() {
      if (!questions.length) return;
      var who = kid(state.player);
      var rng = window.BBEngine.mulberry32((Date.now() + 13) >>> 0);
      var reading = readingNow();
      if (reading === "pending") reading = null;
      var savedDir = state.dirIndex || 0;
      for (var i = qIndex + 1; i < questions.length; i++) {
        if (questions[i].subject === "translate") state.dirIndex = savedDir;
        questions[i] = makeQuestion(questions[i].subject, who, rng, reading);
        if (questions[i].subject !== "translate") state.dirIndex = savedDir;
      }
    }

    function choosePlayer(name) {
      state.player = name;
      kid(name);
      if (!questions.length) {
        questions = buildQuestions(kid(name));
        qIndex = 0;
        correctInRound = 0;
        wrongInRound = 0;
        save();
        showQuestion();
        return;
      }
      refreshLaterQuestions();
      save();
      if (returnPhase === "done") phase = returnPhase;
      else phase = "question";
      render();
    }

    function startBreak(level) {
      if (breakOpen) return openPromise;
      gameLevel = Math.round(Number(level) || 1);
      if (gameLevel < 1) gameLevel = 1;
      breakOpen = true;
      questions = [];
      qIndex = 0;
      correctInRound = 0;
      wrongInRound = 0;
      recorded = false;
      answeredWrong = false;
      searchOpen = false;
      window.clearTimeout(advanceTimer);
      openPromise = new Promise(function (resolve) {
        finishBreak = resolve;
      });
      phase = state.player ? "question" : "players";
      if (state.player) {
        questions = buildQuestions(kid(state.player));
        save();
      }
      ensureOverlay();
      overlay.setAttribute("data-outcome", won ? "win" : "loss");
      render();
      return openPromise;
    }

    function levelEnd(opts) {
      opts = opts || {};
      won = !!opts.won;
      return startBreak(opts.level);
    }

    function endBreak() {
      window.clearTimeout(advanceTimer);
      breakOpen = false;
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      overlay = null;
      var done = finishBreak;
      finishBreak = null;
      openPromise = null;
      if (done) done();
    }

    function ensureOverlay() {
      if (overlay) return;
      overlay = document.createElement("div");
      overlay.className = "bb-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", "Brain Break");
      document.body.appendChild(overlay);
    }

    function showQuestion() {
      recorded = false;
      answeredWrong = false;
      owner = state.player;
      phase = "question";
      render();
    }

    function nextStep() {
      window.clearTimeout(advanceTimer);
      if (correctInRound >= requiredCorrect && qIndex >= questions.length - 1) {
        phase = "done";
        render();
        return;
      }
      if (qIndex >= questions.length - 1) {
        var who = kid(owner || state.player);
        var rng = window.BBEngine.mulberry32((Date.now() + Math.floor(Math.random() * 9999)) >>> 0);
        var reading = readingNow();
        if (reading === "pending") reading = null;
        var prev = questions[qIndex];
        questions.push(makeQuestion(prev.subject, who, rng, reading, prev.prompt));
        save();
      }
      qIndex += 1;
      showQuestion();
    }

    function grade(correct) {
      if (recorded) return;
      recorded = true;
      var who = kid(owner || state.player);
      var q = questions[qIndex];
      window.BBEngine.noteAnswer(who[q.subject], q.subject, correct);
      save();
      var board = loadScoreboard();
      var cat = window.BBEngine.categoryForBreakQuestion(q);
      window.BBEngine.recordScore(board, cat, correct);
      saveScoreboard(board);
    }

    function onChoice(button, question) {
      if (phase !== "question") return;
      if (button.disabled || recorded) return;
      var buttons = overlay.querySelectorAll(".bb-choice");
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].disabled = true;
        if (buttons[i].getAttribute("data-choice") === question.answer) {
          buttons[i].classList.add("right");
        }
      }

      if (button.getAttribute("data-choice") === question.answer) {
        correctInRound += 1;
        grade(true);
        var note = overlay.querySelector(".bb-note");
        if (!window.JoyceStyle) {
          if (note) note.textContent = "Yes!";
          advanceTimer = window.setTimeout(nextStep, 650);
          return;
        }
        var lead = window.JoyceStyle.t("bb.yes", "Yes!");
        var showWhy = window.JoyceStyle.get() !== "young" && question.explain;
        if (note) note.textContent = showWhy ? lead + " " + question.explain : lead;
        advanceTimer = window.setTimeout(nextStep, showWhy ? 1500 : 650);
        return;
      }

      /* Wrong answer: NO retry on the same question!
         Record miss (streak resets to 0), append a fresh replacement
         question so Joyce still earns requiredCorrect right answers,
         show brief feedback + right answer, and advance cleanly. */
      wrongInRound += 1;
      answeredWrong = true;
      button.classList.add("wrong");
      grade(false);
      var who = kid(owner || state.player);
      var rng = window.BBEngine.mulberry32((Date.now() + wrongInRound * 4099) >>> 0);
      var reading = readingNow();
      if (reading === "pending") reading = null;
      var updated = window.BBEngine.handleWrongAnswer(
        { questions: questions, correctCount: correctInRound, wrongCount: wrongInRound, requiredCorrect: requiredCorrect },
        question,
        function (subj, missed) { return makeQuestion(subj, who, rng, reading, missed.prompt); }
      );
      questions = updated.questions;
      save();
      updateScoreboardEl();

      var noteEl = overlay.querySelector(".bb-note");
      var msg = "Almost! Try another one.";
      if (noteEl) {
        noteEl.textContent = msg + " Right answer: " + question.answer + (question.explain ? " — " + question.explain : "");
      }
      var nextBtn = overlay.querySelector(".bb-next-fresh");
      if (nextBtn) {
        nextBtn.hidden = false;
      }
      advanceTimer = window.setTimeout(nextStep, 2200);
    }

    function updateScoreboardEl() {
      if (!overlay) return;
      var sb = overlay.querySelector(".bb-scoreboard");
      if (!sb) return;
      var board = loadScoreboard();
      var streakEl = sb.querySelector("[data-bb-streak]");
      var bestEl = sb.querySelector("[data-bb-best]");
      if (streakEl) streakEl.textContent = "Streak " + board.streak;
      if (bestEl) bestEl.textContent = "Best " + board.bestStreak;
      SCORE_META.forEach(function (meta) {
        var chip = sb.querySelector('[data-bb-cat="' + meta.id + '"]');
        if (!chip) return;
        var row = board.categories[meta.id] || { correct: 0, total: 0 };
        chip.textContent = meta.label + " " + row.correct + "/" + row.total;
        chip.classList.toggle("has-score", row.total > 0);
      });
    }

    function renderScoreboard() {
      var wrap = document.createElement("div");
      wrap.className = "bb-scoreboard";
      wrap.setAttribute("aria-label", "Scoreboard");
      var head = document.createElement("div");
      head.className = "bb-sb-head";
      var st = document.createElement("span");
      st.className = "bb-sb-pill bb-sb-streak";
      st.setAttribute("data-bb-streak", "1");
      var bs = document.createElement("span");
      bs.className = "bb-sb-pill bb-sb-best";
      bs.setAttribute("data-bb-best", "1");
      head.appendChild(st);
      head.appendChild(bs);
      wrap.appendChild(head);

      var cats = document.createElement("div");
      cats.className = "bb-sb-cats";
      SCORE_META.forEach(function (meta) {
        var chip = document.createElement("span");
        chip.className = "bb-sb-cat";
        chip.setAttribute("data-bb-cat", meta.id);
        cats.appendChild(chip);
      });
      wrap.appendChild(cats);
      return wrap;
    }

    function renderSearchDrawer() {
      var box = document.createElement("div");
      box.className = "bb-search-box";
      var input = document.createElement("input");
      input.type = "search";
      input.className = "bb-search-input";
      input.value = searchQuery;
      input.setAttribute("placeholder", "Search topics, parsha, or words...");
      input.setAttribute("aria-label", "Search questions or topics");
      input.autocomplete = "off";
      box.appendChild(input);

      var list = document.createElement("div");
      list.className = "bb-search-results";
      box.appendChild(list);

      function drawHits() {
        var q = input.value.trim();
        searchQuery = input.value;
        list.innerHTML = "";
        if (!q) return;
        var hits = window.BBEngine.searchContent(q, { limit: 8 });
        if (!hits.length) {
          var empty = document.createElement("p");
          empty.className = "bb-search-empty";
          empty.textContent = "No matches found.";
          list.appendChild(empty);
          return;
        }
        hits.forEach(function (hit) {
          var row = document.createElement("div");
          row.className = "bb-search-hit";
          var tag = document.createElement("strong");
          tag.textContent = hit.title + ": ";
          var txt = document.createElement("span");
          txt.textContent = hit.prompt + " → " + hit.answer;
          row.appendChild(tag);
          row.appendChild(txt);
          list.appendChild(row);
        });
      }

      input.addEventListener("input", drawHits);
      drawHits();
      return box;
    }

    function speak(text, lang) {
      try {
        if (!window.speechSynthesis || !text) return;
        window.speechSynthesis.cancel();
        var utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang || "en-US";
        window.speechSynthesis.speak(utter);
      } catch (err) {
        /* No voice is fine. The word is still on the screen. */
      }
    }

    function scriptClass(text) {
      if (/[\u0590-\u05FF]/.test(text)) return "bb-he";
      if (/[\u0400-\u04FF]/.test(text)) return "bb-ru";
      return "";
    }

    function render() {
      if (!overlay) return;
      overlay.innerHTML = "";
      overlay.setAttribute("data-screen", phase);
      if (phase !== "question") {
        overlay.removeAttribute("data-subject");
        overlay.removeAttribute("data-answer");
      }
      var card = document.createElement("div");
      card.className = "bb-card";

      var top = document.createElement("div");
      top.className = "bb-top";
      var kicker = document.createElement("p");
      kicker.className = "bb-kicker";
      kicker.textContent = window.JoyceStyle ? window.JoyceStyle.t("bb.kicker", "Brain Break") : "Brain Break";
      top.appendChild(kicker);

      var actions = document.createElement("div");
      actions.className = "bb-top-actions";
      var searchBtn = document.createElement("button");
      searchBtn.type = "button";
      searchBtn.className = "bb-search-btn";
      searchBtn.textContent = searchOpen ? "Close" : "Search";
      searchBtn.addEventListener("click", function () {
        searchOpen = !searchOpen;
        render();
        if (searchOpen) {
          var inp = overlay.querySelector(".bb-search-input");
          if (inp) inp.focus();
        }
      });
      actions.appendChild(searchBtn);

      if (phase !== "players" || questions.length) {
        var switcher = document.createElement("button");
        switcher.type = "button";
        switcher.className = "bb-switch";
        var chatCfg = window.KIDS_CHAT || {};
        var whoName = state.player === "miriam" ? "Miriam"
          : (chatCfg.kid && state.player === chatCfg.kid) ? (chatCfg.kidName || "Player")
          : state.player === "joyce" ? "Joyce"
          : "Player";
        switcher.textContent = state.player
          ? whoName + " · switch"
          : (window.JoyceStyle ? window.JoyceStyle.t("bb.switch", "Switch player") : "Switch player");
        switcher.addEventListener("click", function () {
          if (phase !== "players") returnPhase = phase;
          phase = "players";
          render();
        });
        actions.appendChild(switcher);
      }
      top.appendChild(actions);
      card.appendChild(top);

      if (searchOpen) {
        card.appendChild(renderSearchDrawer());
      }

      if (phase === "players") {
        var title = document.createElement("h2");
        title.className = "bb-title";
        title.textContent = window.JoyceStyle ? window.JoyceStyle.t("bb.who", "Who is playing?") : "Who is playing?";
        var sub = document.createElement("p");
        sub.className = "bb-sub";
        sub.textContent = window.JoyceStyle ? window.JoyceStyle.t("bb.tap", "Tap your name.") : "Tap your name.";
        var players = document.createElement("div");
        players.className = "bb-players";
        var primaryId = (window.KIDS_CHAT && window.KIDS_CHAT.kid) || "joyce";
        var primaryName = (window.KIDS_CHAT && window.KIDS_CHAT.kidName) || "Joyce";
        players.appendChild(playerButton(primaryName, primaryId));
        if (primaryId !== "miriam") players.appendChild(playerButton("Miriam", "miriam"));
        card.appendChild(title);
        card.appendChild(sub);
        card.appendChild(players);
      } else if (phase === "done") {
        var emoji = document.createElement("div");
        emoji.className = "bb-done-emoji";
        var doneTitle = document.createElement("h2");
        doneTitle.className = "bb-title";
        var doneText = document.createElement("p");
        doneText.className = "bb-sub";
        var keep = document.createElement("button");
        keep.type = "button";
        keep.className = "bb-next";
        keep.addEventListener("click", endBreak);
        if (!window.JoyceStyle) {
          emoji.textContent = "⭐ 🎉 ⭐";
          doneTitle.textContent = "Brain break complete!";
          doneText.textContent = won
            ? "You finished the level. Back to the game!"
            : "Good try. Back to the game!";
          keep.textContent = "Keep playing";
        } else {
          var register = window.JoyceStyle.get();
          emoji.textContent = register === "young" ? "⭐" : "";
          doneTitle.textContent = window.JoyceStyle.t("bb.doneTitle", "Brain break complete!");
          doneText.textContent = won
            ? window.JoyceStyle.t("bb.doneWin", "You finished the level. Back to the game!")
            : window.JoyceStyle.t("bb.doneLoss", "Good try. Back to the game!");
          keep.textContent = window.JoyceStyle.t("bb.keep", "Keep playing");
        }
        if (emoji.textContent) card.appendChild(emoji);
        card.appendChild(doneTitle);
        card.appendChild(doneText);
        card.appendChild(keep);
      } else {
        var question = questions[qIndex];
        overlay.setAttribute("data-subject", question.subject);
        overlay.setAttribute("data-answer", question.answer);
        var dots = document.createElement("ul");
        dots.className = "bb-progress";
        for (var d = 0; d < requiredCorrect; d++) {
          var dot = document.createElement("li");
          if (d < correctInRound) dot.className = "on";
          dots.appendChild(dot);
        }
        card.appendChild(dots);
        var step = document.createElement("p");
        step.className = "bb-sub";
        step.textContent = labelFor(question) + " · " + correctInRound + " of " + requiredCorrect + " right";
        card.appendChild(step);
        if (question.subject === "parsha" && question.weekTitle) {
          var week = document.createElement("p");
          week.className = "bb-week";
          week.textContent = (window.JoyceStyle ? window.JoyceStyle.t("bb.week", "This week: ") : "This week: ") + question.weekTitle;
          card.appendChild(week);
        }
        var prompt = document.createElement("p");
        prompt.className = "bb-prompt" + (question.display === "equation" ? " bb-equation" : "");
        prompt.textContent = question.prompt;
        card.appendChild(prompt);
        if (question.word) {
          var word = document.createElement("div");
          word.className = "bb-word " + scriptClass(question.word);
          word.textContent = question.word;
          if (scriptClass(question.word) === "bb-he") word.setAttribute("dir", "rtl");
          card.appendChild(word);
          if (window.speechSynthesis) {
            var hear = document.createElement("button");
            hear.type = "button";
            hear.className = "bb-speak";
            hear.textContent = window.JoyceStyle ? window.JoyceStyle.t("bb.hear", "Hear it") : "Hear it";
            hear.addEventListener("click", function () {
              speak(question.speak || question.word, question.speakLang);
            });
            card.appendChild(hear);
          }
        }
        var choices = document.createElement("div");
        choices.className = "bb-choices";
        question.choices.forEach(function (choice) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "bb-choice " + scriptClass(choice);
          button.textContent = choice;
          button.setAttribute("data-choice", choice);
          if (scriptClass(choice) === "bb-he") button.setAttribute("dir", "rtl");
          button.addEventListener("click", function () {
            onChoice(button, question);
          });
          choices.appendChild(button);
        });
        var note = document.createElement("p");
        note.className = "bb-note";
        note.textContent = "";
        var nextFresh = document.createElement("button");
        nextFresh.type = "button";
        nextFresh.className = "bb-next bb-next-fresh";
        nextFresh.textContent = "Next question →";
        nextFresh.hidden = !answeredWrong;
        nextFresh.addEventListener("click", nextStep);

        card.appendChild(choices);
        card.appendChild(note);
        card.appendChild(nextFresh);
      }

      card.appendChild(renderScoreboard());
      overlay.appendChild(card);
      updateScoreboardEl();
    }

    function playerButton(label, name) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "bb-player" + (name === "miriam" ? " miriam" : "");
      button.textContent = label;
      button.addEventListener("click", function () {
        choosePlayer(name);
      });
      return button;
    }

    function labelFor(question) {
      if (!window.JoyceStyle) {
        if (question.subject === "math") return "Adding and subtracting";
        if (question.subject === "words") return "Word problem";
        if (question.subject === "translate") return "Word match";
        return "Torah portion";
      }
      if (question.subject === "math") return window.JoyceStyle.t("bb.math", "Adding and subtracting");
      if (question.subject === "words") return window.JoyceStyle.t("bb.words", "Word problem");
      if (question.subject === "translate") return window.JoyceStyle.t("bb.translate", "Word match");
      return window.JoyceStyle.t("bb.parsha", "Torah portion");
    }

    function seedFromLevelTest(opts) {
      opts = opts || {};
      var name = opts.kid;
      if (name !== "joyce" && name !== "miriam") return { kid: name || "", plan: {}, skipped: true };
      var plan = window.BBEngine.seedPlan(opts.levels || {});
      window.BBEngine.applySeed(kid(name), plan);
      if (!state.player) state.player = name;
      save();
      return { kid: name, plan: plan };
    }

    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("jw-style-change", function () {
        if (!breakOpen) return;
        refreshLaterQuestions();
        render();
      });
    }

    return {
      levelEnd: levelEnd,
      seedFromLevelTest: seedFromLevelTest
    };
  }

  function loadState() {
    var empty = { player: null, rotIndex: 0, dirIndex: 0, decks: {} };
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || typeof saved !== "object") return empty;
      saved.rotIndex = Number(saved.rotIndex) || 0;
      saved.dirIndex = Number(saved.dirIndex) || 0;
      if (!saved.decks || typeof saved.decks !== "object") saved.decks = {};
      if (saved.player !== "joyce" && saved.player !== "miriam") saved.player = null;
      return saved;
    } catch (err) {
      return empty;
    }
  }

  function scriptBase() {
    var script = document.currentScript;
    if (script && script.src) return script.src.replace(/[^/]*$/, "");
    var tags = document.getElementsByTagName("script");
    for (var i = tags.length - 1; i >= 0; i--) {
      if (tags[i].src && /brain-break\.js$/.test(tags[i].src)) {
        return tags[i].src.replace(/[^/]*$/, "");
      }
    }
    return "brain-break/";
  }

  function loadScripts(files, done) {
    var base = scriptBase();
    var index = 0;
    function next() {
      if (index >= files.length) {
        done();
        return;
      }
      var tag = document.createElement("script");
      tag.src = base + files[index];
      index += 1;
      tag.onload = next;
      tag.onerror = next;
      document.head.appendChild(tag);
    }
    next();
  }

  window.JoyceBrainBreaks = {
    levelEnd: function (opts) {
      return new Promise(function (resolve) {
        whenReady(function () {
          if (!session) {
            resolve();
            return;
          }
          session.levelEnd(opts).then(resolve, resolve);
        });
      });
    },
    seedFromLevelTest: function (opts) {
      return new Promise(function (resolve) {
        whenReady(function () {
          if (!session) {
            resolve({ plan: {}, skipped: true });
            return;
          }
          resolve(session.seedFromLevelTest(opts));
        });
      });
    }
  };

  loadScripts(["schedule.js", "vocab.js", "parsha.js", "engine.js"], function () {
    if (window.BBEngine) session = createSession();
    booted = true;
    var queued = waiters.slice();
    waiters = [];
    queued.forEach(function (fn) { fn(); });
  });
})();
