/* Picture-first find / match rounds for Bernie.
   Shuffled no-repeat deck, shuffled answer slots, no redo on a miss,
   scoreboard updates, and speech only after the speaker is tapped. */
(function (root) {
  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function shuffle(rng, list) {
    var arr = list.slice();
    var i;
    for (i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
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
    var items = opts.items || [];
    var byId = {};
    var i;
    for (i = 0; i < items.length; i++) byId[items[i].id] = items[i];
    var choiceCount = opts.choiceCount === 3 ? 3 : 4;
    var speak = opts.speak;
    var category = opts.category || "find";
    var guess = root.BernieGuess.createState();
    var scoreboard = opts.scoreboard || (
      root.BernieScoreboard && root.BernieScoreboard.createScoreboard
        ? root.BernieScoreboard.createScoreboard({ storage: opts.storage })
        : null
    );
    var questions = opts.questions || root.BernieQuestions;
    var deck = questions && questions.createDeck
      ? questions.createDeck({
          items: items,
          category: category,
          storage: opts.storage,
          storageKey: opts.storageKey || ("bernie.deck." + category + ".v1")
        })
      : null;
    var round = null;
    var busy = false;
    var alive = true;
    var advanceTimer = 0;
    var roundToken = 1;
    var prizes = root.BerniePrizes;
    var prizeStore = opts.prizes || (prizes && prizes.defaultStore ? prizes.defaultStore() : null);
    var prizeMetric = category === "car-abc" ? "car_abc_match" : (category === "plugs" ? "plugs_match" : (category + "_match"));

    var wrap = el("div", "find-play");
    var scoreboardEl = el("div", "scoreboard");
    scoreboardEl.setAttribute("role", "status");
    scoreboardEl.appendChild(makeScoreChip("correct", "✅", 0));
    scoreboardEl.appendChild(makeScoreChip("streak", "🔥", 0));
    scoreboardEl.appendChild(makeScoreChip("total", "🎯", 0));

    var prizeChip = (prizes && prizes.createProgressChip && prizeStore)
      ? prizes.createProgressChip({ store: prizeStore, metric: prizeMetric, short: true })
      : null;

    var top = el("div", "find-top");
    var prompt = el("p", "find-prompt");
    var speaker = el("button", "speaker");
    speaker.type = "button";
    speaker.textContent = "🔊";
    speaker.setAttribute("aria-label", "Hear it");
    top.appendChild(prompt);
    if (prizeChip) top.appendChild(prizeChip.el);
    top.appendChild(speaker);

    var strip = el("div", "abc-strip");
    if (opts.letters) {
      var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      for (i = 0; i < letters.length; i++) {
        (function (letter) {
          var btn = el("button", "abc-jump");
          btn.type = "button";
          btn.textContent = letter;
          btn.setAttribute("aria-label", "Find " + letter);
          btn.addEventListener("click", function () {
            jumpToLetter(letter);
          });
          strip.appendChild(btn);
        })(letters.charAt(i));
      }
    } else {
      strip.hidden = true;
    }

    var target = el("div", "find-target");
    var note = el("p", "find-note");
    note.setAttribute("role", "status");
    var choices = el("div", "find-choices");

    wrap.appendChild(scoreboardEl);
    wrap.appendChild(top);
    wrap.appendChild(strip);
    wrap.appendChild(target);
    wrap.appendChild(note);
    wrap.appendChild(choices);
    opts.mount.innerHTML = "";
    opts.mount.appendChild(wrap);

    function paintScoreboard() {
      var snap = scoreboard ? scoreboard.getStats(category) : {
        overall: { correct: 0, total: 0, streak: 0 }
      };
      var overall = snap.overall;
      var cVal = scoreboardEl.querySelector(".sb-correct-val");
      var sVal = scoreboardEl.querySelector(".sb-streak-val");
      var tVal = scoreboardEl.querySelector(".sb-total-val");
      if (cVal) cVal.textContent = String(overall.correct);
      if (sVal) sVal.textContent = String(overall.streak);
      if (tVal) tVal.textContent = String(overall.total);
      scoreboardEl.dataset.correct = String(overall.correct);
      scoreboardEl.dataset.streak = String(overall.streak);
      scoreboardEl.dataset.total = String(overall.total);
    }

    function paintStrip() {
      if (!opts.letters) return;
      var buttons = strip.querySelectorAll(".abc-jump");
      var n;
      for (n = 0; n < buttons.length; n++) {
        var on = round && round.letter === buttons[n].textContent;
        if (on) buttons[n].classList.add("on");
        else buttons[n].classList.remove("on");
      }
    }

    function paintTarget() {
      target.innerHTML = "";
      if (!round) return;
      if (round.letter) {
        var letter = el("p", "find-letter");
        letter.textContent = round.letter;
        target.appendChild(letter);
      }
      if (opts.showTarget !== false && round.targetSvg) {
        var img = el("img");
        img.src = round.targetSvg;
        img.alt = "";
        img.draggable = false;
        target.appendChild(img);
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
        var img = el("img", "choice-photo choice-svg");
        img.src = choice.svg;
        img.alt = "";
        img.draggable = false;
        btn.appendChild(img);
        btn.addEventListener("click", function (event) {
          if (event && event.preventDefault) event.preventDefault();
          choose(choice.id, token);
        });
        choices.appendChild(btn);
      });
    }

    function remember() {
      wrap.dataset.answer = round ? round.answer : "";
      wrap.dataset.say = round ? round.say : "";
      wrap.dataset.category = category;
    }

    function pickDistractors(item, rng) {
      var pool = items.filter(function (other) { return other.id !== item.id; });
      var mixed = shuffle(rng || Math.random, pool);
      return mixed.slice(0, Math.max(2, choiceCount - 1));
    }

    function makeRound(item) {
      var distractors = pickDistractors(item, Math.random);
      var picked = shuffle(Math.random, [item].concat(distractors)).slice(0, choiceCount);
      if (!picked.some(function (c) { return c.id === item.id; })) {
        picked[0] = item;
        picked = shuffle(Math.random, picked);
      }
      return {
        id: item.id,
        letter: item.letter || "",
        name: item.name,
        say: item.say,
        answer: item.id,
        targetSvg: opts.targetSvg ? opts.targetSvg(item) : item.svg,
        choices: picked.map(function (part) {
          return {
            id: part.id,
            name: part.name,
            label: part.label || part.name,
            svg: opts.choiceSvg ? opts.choiceSvg(part) : part.svg
          };
        })
      };
    }

    function loadItem(item) {
      root.BernieGuess.nextQuestion(guess);
      round = makeRound(item);
      roundToken += 1;
      busy = false;
      note.textContent = "";
      prompt.textContent = round.say;
      paintTarget();
      paintChoices();
      paintStrip();
      paintScoreboard();
      remember();
      target.classList.remove("round-in", "snap-ok");
      choices.classList.remove("round-in");
      if (typeof wrap.offsetWidth === "number") void wrap.offsetWidth;
      target.classList.add("round-in");
      choices.classList.add("round-in");
    }

    function nextFromDeck() {
      if (deck) return byId[deck.draw().id] || items[0];
      return items[Math.floor(Math.random() * items.length)];
    }

    function jumpToLetter(letter) {
      if (busy) return;
      var found = null;
      var n;
      for (n = 0; n < items.length; n++) {
        if (items[n].letter === letter) found = items[n];
      }
      if (found) loadItem(found);
    }

    function hear() {
      if (!round || !speak) return;
      speak.arm();
      if (speak.lines) speak.lines([round.say]);
      else speak.speak(round.say);
    }

    function buttonFor(id) {
      var buttons = choices.querySelectorAll(".choice");
      var n;
      for (n = 0; n < buttons.length; n++) {
        if (buttons[n].dataset.id === id) return buttons[n];
      }
      return null;
    }

    function markWrong(id) {
      var btn = buttonFor(id);
      if (!btn) return;
      btn.classList.add("spent", "miss", "wiggle");
      if (!btn.querySelector(".mark-x")) {
        var mark = el("span", "mark-x");
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = "✕";
        btn.appendChild(mark);
      }
      var buttons = choices.querySelectorAll(".choice");
      var n;
      for (n = 0; n < buttons.length; n++) buttons[n].disabled = true;
    }

    function choose(id, token) {
      if (busy || token !== roundToken || !round) return;
      var isCorrect = id === round.answer;
      var result = root.BernieGuess.answer(guess, isCorrect);
      if (result.ignore || result.revoke) return;
      if (scoreboard) scoreboard.record(category, isCorrect);
      paintScoreboard();
      if (result.wrong) {
        busy = true;
        markWrong(id);
        note.textContent = "";
        if (advanceTimer) root.clearTimeout(advanceTimer);
        advanceTimer = root.setTimeout(function () {
          if (!alive) return;
          loadItem(nextFromDeck());
        }, 650);
        return;
      }
      if (!result.earned) return;
      if (root.BernieAudio && root.BernieAudio.unlock) root.BernieAudio.unlock();
      busy = true;
      var btn = buttonFor(id);
      if (btn) btn.classList.add("correct");
      target.classList.add("snap-ok");
      var buttons = choices.querySelectorAll(".choice");
      var n;
      for (n = 0; n < buttons.length; n++) buttons[n].disabled = true;

      var newlyWon = null;
      if (prizeStore) {
        var res = prizeStore.addProgress(prizeMetric, 1);
        if (prizeChip) {
          prizeChip.update();
          prizeChip.flash();
        }
        newlyWon = res.newlyUnlocked && res.newlyUnlocked[0];
      }

      if (newlyWon && prizes && prizes.showWinModal) {
        advanceTimer = root.setTimeout(function () {
          if (!alive) return;
          prizes.showWinModal(newlyWon, {
            store: prizeStore,
            buttonLabel: "Keep Playing!",
            hubHref: "../index.html",
            onContinue: function () {
              if (!alive) return;
              loadItem(nextFromDeck());
            }
          });
        }, 380);
      } else {
        advanceTimer = root.setTimeout(function () {
          if (!alive) return;
          loadItem(nextFromDeck());
        }, 700);
      }
    }

    speaker.addEventListener("click", hear);
    loadItem(nextFromDeck());
  }

  root.BernieFind = { start: start };
})(typeof window !== "undefined" ? window : global);
