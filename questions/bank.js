/* Puts the question files together. Load math.js and the subject
   files before this one. Includes persistent no-repeat deck rotation,
   shared kid-friendly scoreboard, and simple text search. */
(function (root) {
  var shuffle = root.QShuffle;
  if (!shuffle && typeof require === "function") shuffle = require("./shuffle.js");

  var DECK_KEY = "joyce-question-decks";
  var SCORE_KEY = "joyce-question-scoreboard";
  var SCORE_CATEGORIES = ["math", "parsha", "hebrew", "russian", "english", "verbal"];
  var memStore = {};

  var SUBJECTS = [
    { id: "math", title: "Math", emoji: "🔢", about: "Pre-algebra and problem solving." },
    { id: "verbal", title: "Verbal", emoji: "📚", about: "Reading, words, and reasoning." },
    { id: "english", title: "English", emoji: "✏️", about: "Spelling and grammar." },
    { id: "hebrew", title: "Hebrew", emoji: "א", about: "Letters, nikud, words, and sentences." },
    { id: "russian", title: "Russian", emoji: "А", about: "Letters, words, and sentences." },
    { id: "parsha", title: "Parsha", emoji: "📜", about: "Torah stories and holidays." }
  ];

  var MATH_POOL = { 1: 1000, 2: 1000, 3: 1000, 4: 1000, 5: 1000, 6: 1000, 7: 1000, 8: 1000, 9: 1000, 10: 1000 };

  function readStorage(key) {
    try {
      if (root.localStorage && typeof root.localStorage.getItem === "function") {
        return root.localStorage.getItem(key);
      }
    } catch (err) { /* ignore private mode */ }
    return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null;
  }

  function writeStorage(key, value) {
    memStore[key] = value;
    try {
      if (root.localStorage && typeof root.localStorage.setItem === "function") {
        root.localStorage.setItem(key, value);
      }
    } catch (err) { /* ignore private mode */ }
  }

  function readJson(key, fallback) {
    try {
      var raw = readStorage(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function writeJson(key, obj) {
    writeStorage(key, JSON.stringify(obj));
  }

  function lists() {
    return {
      verbal: root.Q_VERBAL || [],
      english: root.Q_ENGLISH || [],
      hebrew: root.Q_HEBREW || [],
      russian: root.Q_RUSSIAN || [],
      parsha: root.Q_PARSHA || []
    };
  }

  function blockedItem(item, avoid) {
    if (!avoid || !item) return false;
    if (item.id && avoid[item.id] === true) return true;
    if (item.prompt && avoid[item.prompt] === true) return true;
    return false;
  }

  function isPrevious(item, avoid) {
    var last = avoid && avoid._last;
    if (!last || !last.length || !item) return false;
    var i;
    for (i = 0; i < last.length; i++) {
      if (last[i] && (last[i] === item.id || last[i] === item.prompt)) return true;
    }
    return false;
  }

  function closest(items, level, avoid) {
    avoid = avoid || {};
    var pool = [];
    var band;
    for (band = 0; band <= 2; band++) {
      pool = items.filter(function (item) {
        return Math.abs(item.level - level) <= band && !blockedItem(item, avoid);
      });
      if (pool.length) break;
    }
    if (!pool.length) {
      pool = items.filter(function (item) { return !isPrevious(item, avoid); });
      if (!pool.length) pool = items.slice();
    }
    var bestGap = 99;
    var i;
    for (i = 0; i < pool.length; i++) {
      var gap = Math.abs(pool[i].level - level);
      if (gap < bestGap) bestGap = gap;
    }
    return pool.filter(function (item) {
      return Math.abs(item.level - level) === bestGap;
    });
  }

  function shuffledCopy(item, rng) {
    var copy = {};
    var names = Object.keys(item);
    var i;
    for (i = 0; i < names.length; i++) copy[names[i]] = item[names[i]];
    copy.choices = shuffle(item.choices, rng);
    return copy;
  }

  function pick(subject, level, avoid, rng) {
    avoid = avoid || {};
    rng = rng || Math.random;
    level = Math.round(Number(level) || 1);
    var question = null;
    if (subject === "math") question = root.QMath.generateMath(level, rng, avoid);
    else {
      var pool = closest(lists()[subject] || [], level, avoid);
      if (pool.length) question = pool[Math.floor(rng() * pool.length)];
    }
    if (!question) return null;
    return shuffledCopy(question, rng);
  }

  /* ---------- persistent no-repeat deck rotation ---------- */

  function deckKey(subject, level, kid) {
    var who = String(kid || "joyce").toLowerCase();
    var lv = Math.max(1, Math.min(10, Math.round(Number(level) || 1)));
    return who + ":" + subject + ":" + lv;
  }

  function refillIds(ids, lastId, rng) {
    var bag = shuffle(ids, rng);
    if (bag.length > 1 && lastId && bag[0] === lastId) {
      var swapAt = 1 + Math.floor(rng() * (bag.length - 1));
      var tmp = bag[0];
      bag[0] = bag[swapAt];
      bag[swapAt] = tmp;
    }
    return bag;
  }

  function drawNext(subject, level, opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var lv = Math.max(1, Math.min(10, Math.round(Number(level) || 1)));
    var key = deckKey(subject, lv, opts.kid);
    var allDecks = readJson(DECK_KEY, {});
    var entry = allDecks[key] || { remaining: [], last: null, mathRecent: [] };

    if (subject === "math") {
      var recent = Array.isArray(entry.mathRecent) ? entry.mathRecent : [];
      var avoid = {};
      var i;
      for (i = 0; i < recent.length; i++) avoid[recent[i]] = true;
      if (entry.last) avoid._last = [entry.last];
      var mathQ = root.QMath.generateMath(lv, rng, avoid);
      recent = recent.concat([mathQ.id, mathQ.prompt]).slice(-120);
      entry.mathRecent = recent;
      entry.last = mathQ.prompt;
      allDecks[key] = entry;
      writeJson(DECK_KEY, allDecks);
      return shuffledCopy(mathQ, rng);
    }

    var allItems = lists()[subject] || [];
    var levelItems = allItems.filter(function (it) { return it.level === lv; });
    if (!levelItems.length) levelItems = allItems.slice();
    if (!levelItems.length) return null;

    var byId = {};
    var poolIds = [];
    for (var j = 0; j < levelItems.length; j++) {
      byId[levelItems[j].id] = levelItems[j];
      poolIds.push(levelItems[j].id);
    }

    var remaining = Array.isArray(entry.remaining)
      ? entry.remaining.filter(function (id) { return !!byId[id]; })
      : [];

    if (!remaining.length) {
      remaining = refillIds(poolIds, entry.last, rng);
    }

    var pickedId = remaining.shift();
    if (remaining.length && pickedId === entry.last) {
      remaining.push(pickedId);
      pickedId = remaining.shift();
    }

    entry.remaining = remaining;
    entry.last = pickedId;
    entry.poolSize = poolIds.length;
    allDecks[key] = entry;
    writeJson(DECK_KEY, allDecks);
    return shuffledCopy(byId[pickedId], rng);
  }

  function resetDeck(subject, level, kid) {
    var allDecks = readJson(DECK_KEY, {});
    if (!subject) {
      allDecks = {};
    } else if (level == null) {
      var prefix = String(kid || "joyce").toLowerCase() + ":" + subject + ":";
      Object.keys(allDecks).forEach(function (k) {
        if (k.indexOf(prefix) === 0) delete allDecks[k];
      });
    } else {
      delete allDecks[deckKey(subject, level, kid)];
    }
    writeJson(DECK_KEY, allDecks);
  }

  function deckState(subject, level, kid) {
    var allDecks = readJson(DECK_KEY, {});
    var entry = allDecks[deckKey(subject, level, kid)] || { remaining: [], last: null };
    return {
      remaining: Array.isArray(entry.remaining) ? entry.remaining.slice() : [],
      last: entry.last || null,
      poolSize: poolSize(subject, level)
    };
  }

  /* ---------- persistent shared scoreboard ---------- */

  function freshScoreboard() {
    var cats = {};
    SCORE_CATEGORIES.forEach(function (cat) {
      cats[cat] = { correct: 0, total: 0, streak: 0, bestStreak: 0 };
    });
    return { streak: 0, bestStreak: 0, categories: cats };
  }

  function normalizeCategory(raw) {
    var c = String(raw || "").toLowerCase().trim();
    if (c === "words") return "verbal";
    if (SCORE_CATEGORIES.indexOf(c) !== -1) return c;
    return "";
  }

  function loadScoreboard() {
    var saved = readJson(SCORE_KEY, null);
    var board = freshScoreboard();
    if (!saved || typeof saved !== "object") return board;
    board.streak = Math.max(0, Number(saved.streak) || 0);
    board.bestStreak = Math.max(board.streak, Number(saved.bestStreak) || 0);
    var srcCats = saved.categories || {};
    SCORE_CATEGORIES.forEach(function (cat) {
      var row = srcCats[cat] || {};
      var correct = Math.max(0, Number(row.correct) || 0);
      var total = Math.max(correct, Number(row.total) || 0);
      var streak = Math.max(0, Number(row.streak) || 0);
      var best = Math.max(streak, Number(row.bestStreak) || 0);
      board.categories[cat] = { correct: correct, total: total, streak: streak, bestStreak: best };
    });
    return board;
  }

  function recordScore(category, isCorrect) {
    var board = loadScoreboard();
    var cat = normalizeCategory(category);
    var ok = !!isCorrect;
    if (ok) {
      board.streak += 1;
      if (board.streak > board.bestStreak) board.bestStreak = board.streak;
    } else {
      board.streak = 0;
    }
    if (cat && board.categories[cat]) {
      var row = board.categories[cat];
      row.total += 1;
      if (ok) {
        row.correct += 1;
        row.streak += 1;
        if (row.streak > row.bestStreak) row.bestStreak = row.streak;
      } else {
        row.streak = 0;
      }
    }
    writeJson(SCORE_KEY, board);
    return board;
  }

  function resetScoreboard() {
    var board = freshScoreboard();
    writeJson(SCORE_KEY, board);
    return board;
  }

  function scoreSummary() {
    var board = loadScoreboard();
    var totalCorrect = 0;
    var totalAnswered = 0;
    SCORE_CATEGORIES.forEach(function (cat) {
      totalCorrect += board.categories[cat].correct;
      totalAnswered += board.categories[cat].total;
    });
    return {
      correct: totalCorrect,
      total: totalAnswered,
      streak: board.streak,
      bestStreak: board.bestStreak,
      categories: board.categories
    };
  }

  /* ---------- simple text search across question banks ---------- */

  function search(query, opts) {
    opts = opts || {};
    var q = String(query || "").trim().toLowerCase();
    var wantSubject = opts.subject ? String(opts.subject).toLowerCase() : "";
    var wantLevel = opts.level != null && opts.level !== "" ? Math.round(Number(opts.level)) : null;
    var limit = Math.max(1, Math.min(100, Number(opts.limit) || 24));
    var all = lists();
    var results = [];
    Object.keys(all).forEach(function (subject) {
      if (wantSubject && subject !== wantSubject) return;
      var items = all[subject] || [];
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (wantLevel && it.level !== wantLevel) continue;
        if (q) {
          var hay = (subject + " level " + it.level + " " + (it.id || "") + " " + (it.prompt || "") + " " + (it.answer || "") + " " + (it.explain || "")).toLowerCase();
          if (hay.indexOf(q) === -1) continue;
        }
        results.push({
          id: it.id,
          subject: subject,
          level: it.level,
          prompt: it.prompt,
          answer: it.answer,
          explain: it.explain
        });
        if (results.length >= limit) return;
      }
    });
    return results;
  }

  function poolSize(subject, level) {
    level = Math.round(Number(level) || 1);
    if (level < 1) level = 1;
    if (level > 10) level = 10;
    if (subject === "math") return MATH_POOL[level];
    var items = lists()[subject] || [];
    var n = 0;
    var i;
    for (i = 0; i < items.length; i++) {
      if (items[i].level === level) n += 1;
    }
    return n || items.length || 1;
  }

  function recentLimit(subject, level) {
    var pool = poolSize(subject, level);
    if (pool <= 1) return 0;
    return Math.min(8, pool - 1);
  }

  function avoidFromRecent(recentKeys, limit) {
    var avoid = {};
    var keys = recentKeys || [];
    var count = Math.max(0, limit) * 2;
    var slice = count ? keys.slice(Math.max(0, keys.length - count)) : [];
    var i;
    for (i = 0; i < slice.length; i++) {
      if (slice[i]) avoid[slice[i]] = true;
    }
    if (keys.length) {
      var tail = keys.slice(-2);
      var last = [];
      for (i = 0; i < tail.length; i++) if (tail[i]) last.push(tail[i]);
      if (last.length) avoid._last = last;
    }
    return avoid;
  }

  function rememberRecent(recentKeys, question) {
    var ring = (recentKeys || []).slice();
    if (question && question.id != null && question.id !== "") ring.push(String(question.id));
    if (question && question.prompt && String(question.prompt) !== String(question.id)) {
      ring.push(String(question.prompt));
    }
    var max = 8 * 2;
    if (ring.length > max) ring = ring.slice(ring.length - max);
    return ring;
  }

  function subjects() {
    var settings = root.KIDS_SETTINGS;
    if (!settings || !settings.subjects) return SUBJECTS.slice();
    var on = settings.subjects;
    var langs = settings.languages || [];
    return SUBJECTS.filter(function (item) {
      if (on[item.id] === false) return false;
      if (langs.length && item.id === "hebrew" && langs.indexOf("he") === -1) return false;
      if (langs.length && item.id === "russian" && langs.indexOf("ru") === -1) return false;
      if (langs.length && item.id === "english" && langs.indexOf("en") === -1) return false;
      return true;
    });
  }

  root.QuestionBank = {
    get subjects() { return subjects(); },
    lists: lists,
    pick: pick,
    drawNext: drawNext,
    resetDeck: resetDeck,
    deckState: deckState,
    poolSize: poolSize,
    recentLimit: recentLimit,
    avoidFromRecent: avoidFromRecent,
    rememberRecent: rememberRecent,
    search: search,
    DECK_KEY: DECK_KEY,
    SCORE_KEY: SCORE_KEY,
    SCORE_CATEGORIES: SCORE_CATEGORIES,
    scoreboard: {
      load: loadScoreboard,
      record: recordScore,
      reset: resetScoreboard,
      summary: scoreSummary,
      get: function (category) {
        var b = loadScoreboard();
        var cat = normalizeCategory(category);
        return cat ? b.categories[cat] : null;
      }
    }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.QuestionBank;
})(typeof globalThis !== "undefined" ? globalThis : this);
