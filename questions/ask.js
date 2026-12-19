/* Draws one multiple-choice question. Hebrew is RTL. The speaker
   button appears only when the device has a voice for that language.
   Includes a compact persistent scoreboard and collapsible text search bar. */
(function (root) {
  var shuffle = root.QShuffle;
  if (!shuffle && typeof require === "function") shuffle = require("./shuffle.js");

  var SCORE_KEY = "joyce-question-scoreboard";
  var SCORE_META = [
    { id: "math", label: "Math" },
    { id: "parsha", label: "Parsha" },
    { id: "hebrew", label: "Hebrew" },
    { id: "russian", label: "Russian" },
    { id: "english", label: "English" },
    { id: "verbal", label: "Verbal" }
  ];
  var lockedQids = {};
  var scoreboardEl = null;

  function hasHebrew(text) {
    return /[\u0590-\u05FF]/.test(text || "");
  }

  function hasCyrillic(text) {
    return /[\u0400-\u04FF]/.test(text || "");
  }

  function inferCategory(question) {
    if (!question) return "";
    if (question.subject) return String(question.subject).toLowerCase();
    var id = String(question.id || "");
    if (/^math-/.test(id)) return "math";
    if (/^v\d/.test(id)) return "verbal";
    if (/^e\d/.test(id)) return "english";
    if (/^h\d/.test(id)) return "hebrew";
    if (/^r\d/.test(id)) return "russian";
    if (/^p\d/.test(id)) return "parsha";
    return "";
  }

  function getScoreboard() {
    if (root.QuestionBank && root.QuestionBank.scoreboard) {
      return root.QuestionBank.scoreboard.summary();
    }
    var empty = {
      correct: 0,
      total: 0,
      streak: 0,
      bestStreak: 0,
      categories: {}
    };
    SCORE_META.forEach(function (m) {
      empty.categories[m.id] = { correct: 0, total: 0, streak: 0, bestStreak: 0 };
    });
    try {
      var raw = root.localStorage && root.localStorage.getItem(SCORE_KEY);
      if (!raw) return empty;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") return empty;
      empty.streak = Math.max(0, Number(saved.streak) || 0);
      empty.bestStreak = Math.max(empty.streak, Number(saved.bestStreak) || 0);
      SCORE_META.forEach(function (m) {
        var r = (saved.categories && saved.categories[m.id]) || {};
        var c = Math.max(0, Number(r.correct) || 0);
        var t = Math.max(c, Number(r.total) || 0);
        empty.categories[m.id] = {
          correct: c,
          total: t,
          streak: Math.max(0, Number(r.streak) || 0),
          bestStreak: Math.max(0, Number(r.bestStreak) || 0)
        };
        empty.correct += c;
        empty.total += t;
      });
    } catch (err) { /* ignore */ }
    return empty;
  }

  function recordScore(category, correct) {
    if (root.QuestionBank && root.QuestionBank.scoreboard) {
      return root.QuestionBank.scoreboard.record(category, correct);
    }
    return getScoreboard();
  }

  function updateScoreboardDom(host) {
    var target = host || scoreboardEl;
    if (!target || typeof document === "undefined") return;
    var summary = getScoreboard();
    var streakEl = target.querySelector("[data-sb-streak]");
    var bestEl = target.querySelector("[data-sb-best]");
    var totalEl = target.querySelector("[data-sb-total]");
    if (streakEl) streakEl.textContent = "Streak " + summary.streak;
    if (bestEl) bestEl.textContent = "Best " + summary.bestStreak;
    if (totalEl) totalEl.textContent = summary.correct + "/" + summary.total;
    SCORE_META.forEach(function (meta) {
      var chip = target.querySelector('[data-sb-cat="' + meta.id + '"]');
      if (!chip) return;
      var row = summary.categories[meta.id] || { correct: 0, total: 0 };
      chip.textContent = meta.label + " " + row.correct + "/" + row.total;
      chip.classList.toggle("has-score", row.total > 0);
    });
  }

  function buildScoreboardEl() {
    var wrap = document.createElement("section");
    wrap.className = "q-scoreboard";
    wrap.setAttribute("aria-label", "Question scoreboard");
    wrap.setAttribute("data-scoreboard", "1");

    var head = document.createElement("div");
    head.className = "q-sb-head";
    var total = document.createElement("span");
    total.className = "q-sb-pill q-sb-total";
    total.setAttribute("data-sb-total", "1");
    var streak = document.createElement("span");
    streak.className = "q-sb-pill q-sb-streak";
    streak.setAttribute("data-sb-streak", "1");
    var best = document.createElement("span");
    best.className = "q-sb-pill q-sb-best";
    best.setAttribute("data-sb-best", "1");
    head.appendChild(total);
    head.appendChild(streak);
    head.appendChild(best);
    wrap.appendChild(head);

    var grid = document.createElement("div");
    grid.className = "q-sb-cats";
    SCORE_META.forEach(function (meta) {
      var chip = document.createElement("span");
      chip.className = "q-sb-cat";
      chip.setAttribute("data-sb-cat", meta.id);
      grid.appendChild(chip);
    });
    wrap.appendChild(grid);
    updateScoreboardDom(wrap);
    return wrap;
  }

  function mountScoreboard(container) {
    if (!container || typeof document === "undefined") return null;
    var existing = container.querySelector('[data-scoreboard="1"]');
    if (existing) {
      scoreboardEl = existing;
      updateScoreboardDom(existing);
      return existing;
    }
    var el = buildScoreboardEl();
    scoreboardEl = el;
    container.appendChild(el);
    return el;
  }

  function mountSearch(container, opts) {
    opts = opts || {};
    if (!container || typeof document === "undefined") return null;
    var wrap = document.createElement("div");
    wrap.className = "q-search-wrap";

    var row = document.createElement("div");
    row.className = "q-search-row";
    var input = document.createElement("input");
    input.type = "search";
    input.className = "q-search-input";
    input.setAttribute("placeholder", opts.placeholder || "Search topics or questions...");
    input.setAttribute("aria-label", "Search questions or topics");
    input.autocomplete = "off";

    var clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "q-search-clear";
    clearBtn.textContent = "Clear";
    clearBtn.hidden = true;
    row.appendChild(input);
    row.appendChild(clearBtn);
    wrap.appendChild(row);

    var list = document.createElement("div");
    list.className = "q-search-results";
    list.hidden = true;
    wrap.appendChild(list);

    function drawResults() {
      var term = input.value.trim();
      clearBtn.hidden = !term;
      list.innerHTML = "";
      if (!term) {
        list.hidden = true;
        return;
      }
      var fn = opts.search || (root.QuestionBank && root.QuestionBank.search);
      var hits = typeof fn === "function" ? fn(term, { limit: 10 }) : [];
      list.hidden = false;
      if (!hits.length) {
        var none = document.createElement("p");
        none.className = "q-search-empty";
        none.textContent = "No matching topics or questions found.";
        list.appendChild(none);
        return;
      }
      hits.forEach(function (hit) {
        var item = document.createElement("div");
        item.className = "q-search-hit";
        var meta = document.createElement("span");
        meta.className = "q-search-meta";
        meta.textContent = (hit.subject || "").toUpperCase() + (hit.level ? " · L" + hit.level : "");
        var txt = document.createElement("span");
        txt.className = "q-search-text";
        txt.textContent = hit.prompt;
        if (hasHebrew(hit.prompt)) txt.dir = "auto";
        var ans = document.createElement("span");
        ans.className = "q-search-ans";
        ans.textContent = "Answer: " + hit.answer;
        if (hasHebrew(hit.answer)) ans.dir = "auto";
        item.appendChild(meta);
        item.appendChild(txt);
        item.appendChild(ans);
        list.appendChild(item);
      });
    }

    input.addEventListener("input", drawResults);
    clearBtn.addEventListener("click", function () {
      input.value = "";
      drawResults();
      input.focus();
    });

    container.appendChild(wrap);
    return wrap;
  }

  function voiceFor(lang) {
    if (!window.speechSynthesis || !lang) return null;
    var voices = window.speechSynthesis.getVoices();
    var want = String(lang).slice(0, 2).toLowerCase();
    var i;
    for (i = 0; i < voices.length; i++) {
      var code = (voices[i].lang || "").toLowerCase();
      if (code.indexOf(want) === 0) return voices[i];
    }
    return null;
  }

  function speak(text, lang) {
    try {
      if (!window.speechSynthesis || !text) return;
      var voice = voiceFor(lang);
      if (!voice) return;
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = voice.lang;
      utter.voice = voice;
      window.speechSynthesis.speak(utter);
    } catch (err) {
      /* No voice is fine. The words stay on the screen. */
    }
  }

  function decorate(el, text) {
    if (hasHebrew(text)) {
      el.classList.add("q-he");
      el.dir = /[A-Za-z]/.test(text) ? "auto" : "rtl";
      el.lang = "he";
    } else if (hasCyrillic(text)) {
      el.classList.add("q-ru");
      el.lang = "ru";
    }
  }

  function render(parent, question, onChoice) {
    parent.innerHTML = "";
    parent.setAttribute("data-answer", question.answer);
    parent.setAttribute("data-qid", question.id);
    if (question.id) delete lockedQids[question.id];

    var toolbar = document.createElement("div");
    toolbar.className = "q-toolbar";

    var hear = document.createElement("button");
    hear.type = "button";
    hear.className = "q-speak";
    hear.textContent = "Hear it";
    hear.hidden = !voiceFor(question.speakLang);
    hear.addEventListener("click", function () {
      speak(question.speak || question.prompt, question.speakLang);
    });
    toolbar.appendChild(hear);

    var searchToggle = document.createElement("button");
    searchToggle.type = "button";
    searchToggle.className = "q-search-toggle";
    searchToggle.textContent = "Search topics";
    searchToggle.setAttribute("aria-expanded", "false");
    toolbar.appendChild(searchToggle);

    var searchDrawer = document.createElement("div");
    searchDrawer.className = "q-search-drawer";
    searchDrawer.hidden = true;
    searchToggle.addEventListener("click", function () {
      var open = searchDrawer.hidden;
      searchDrawer.hidden = !open;
      searchToggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && !searchDrawer.childNodes.length) {
        mountSearch(searchDrawer, { placeholder: "Search questions or topics..." });
      }
      if (open) {
        var inp = searchDrawer.querySelector(".q-search-input");
        if (inp) inp.focus();
      }
    });

    var prompt = document.createElement("p");
    prompt.className = "q-prompt";
    prompt.textContent = question.prompt;
    if (question.prompt.length > 70) prompt.classList.add("q-long");
    decorate(prompt, question.prompt);
    parent.appendChild(prompt);
    parent.appendChild(toolbar);
    parent.appendChild(searchDrawer);

    if (window.speechSynthesis && hear.hidden) {
      window.speechSynthesis.onvoiceschanged = function () {
        hear.hidden = !voiceFor(question.speakLang);
      };
    }

    var choices = document.createElement("div");
    choices.className = "q-choices";
    if (question.choices.join("").length > 80) choices.classList.add("q-wordy");
    if (question.choices.every(function (c) { return String(c).length <= (hasCyrillic(c) ? 6 : 8); })) choices.classList.add("q-short");
    shuffle(question.choices).forEach(function (choice) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "q-choice";
      button.textContent = choice;
      button.setAttribute("data-choice", choice);
      decorate(button, choice);
      button.addEventListener("click", function () {
        onChoice(choice, button);
      });
      choices.appendChild(button);
    });
    parent.appendChild(choices);
    var note = document.createElement("p");
    note.className = "q-note";
    note.setAttribute("data-note", "1");
    parent.appendChild(note);

    mountScoreboard(parent);
  }

  function lock(parent, choice, question, correct) {
    var buttons = parent.querySelectorAll(".q-choice");
    var i;
    for (i = 0; i < buttons.length; i++) {
      buttons[i].disabled = true;
      if (buttons[i].getAttribute("data-choice") === question.answer) buttons[i].classList.add("right");
      else if (buttons[i].getAttribute("data-choice") === choice) buttons[i].classList.add("wrong");
    }
    var qid = (question && question.id) || parent.getAttribute("data-qid") || "";
    if (!qid || !lockedQids[qid]) {
      if (qid) lockedQids[qid] = true;
      var cat = inferCategory(question);
      if (cat) recordScore(cat, correct);
      updateScoreboardDom(parent.querySelector('[data-scoreboard="1"]'));
    }
    var note = parent.querySelector("[data-note]");
    if (!note) return;
    var why = question.explain || "";
    if (!window.JoyceStyle || typeof window.JoyceStyle.t !== "function") {
      note.textContent = (correct ? "Yes! " : "Almost! Next time try another one — ") + why;
      return;
    }
    var lead = correct
      ? window.JoyceStyle.t("ask.yes", "Yes! ")
      : window.JoyceStyle.t("ask.no", "Almost! ");
    note.textContent = lead + why;
  }

  root.Ask = {
    render: render,
    lock: lock,
    voiceFor: voiceFor,
    mountScoreboard: mountScoreboard,
    mountSearch: mountSearch,
    recordScore: recordScore,
    getScoreboard: getScoreboard,
    _shuffle: shuffle
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.Ask;
})(typeof globalThis !== "undefined" ? globalThis : this);
