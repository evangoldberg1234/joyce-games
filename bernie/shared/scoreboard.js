/* Persistent kid-friendly scoreboard for Bernie's question rounds.
   Tracks correct answers, current streak, best streak, and total answered
   both overall and per category in localStorage. No DOM, no audio. */
(function (root) {
  var DEFAULT_KEY = "bernie.scoreboard.v1";

  function safeStorage(candidate) {
    if (candidate && typeof candidate.getItem === "function" && typeof candidate.setItem === "function") {
      return candidate;
    }
    try {
      if (root && root.localStorage &&
          typeof root.localStorage.getItem === "function" &&
          typeof root.localStorage.setItem === "function") {
        return root.localStorage;
      }
    } catch (err) { /* storage disabled */ }
    return null;
  }

  function emptyBucket() {
    return { correct: 0, total: 0, streak: 0, bestStreak: 0 };
  }

  function normalizeBucket(raw) {
    if (!raw || typeof raw !== "object") return emptyBucket();
    var correct = Number(raw.correct);
    var total = Number(raw.total);
    var streak = Number(raw.streak);
    var bestStreak = Number(raw.bestStreak);
    return {
      correct: isFinite(correct) && correct >= 0 ? Math.floor(correct) : 0,
      total: isFinite(total) && total >= 0 ? Math.floor(total) : 0,
      streak: isFinite(streak) && streak >= 0 ? Math.floor(streak) : 0,
      bestStreak: isFinite(bestStreak) && bestStreak >= 0 ? Math.floor(bestStreak) : 0
    };
  }

  function copyBucket(bucket) {
    return {
      correct: bucket.correct,
      total: bucket.total,
      streak: bucket.streak,
      bestStreak: bucket.bestStreak
    };
  }

  function emptyState() {
    return { overall: emptyBucket(), categories: {} };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return emptyState();
    var out = {
      overall: normalizeBucket(raw.overall),
      categories: {}
    };
    if (raw.categories && typeof raw.categories === "object") {
      var keys = Object.keys(raw.categories);
      var i;
      for (i = 0; i < keys.length; i++) {
        out.categories[keys[i]] = normalizeBucket(raw.categories[keys[i]]);
      }
    }
    return out;
  }

  function createScoreboard(opts) {
    var options = opts || {};
    var storage = safeStorage(options.storage);
    var key = options.storageKey || DEFAULT_KEY;

    function load() {
      if (!storage) return emptyState();
      try {
        var text = storage.getItem(key);
        if (!text) return emptyState();
        return normalizeState(JSON.parse(text));
      } catch (err) {
        return emptyState();
      }
    }

    function save(state) {
      if (!storage) return;
      try {
        storage.setItem(key, JSON.stringify(state));
      } catch (err) { /* quota or privacy mode */ }
    }

    var state = load();

    function apply(bucket, isCorrect) {
      bucket.total += 1;
      if (isCorrect) {
        bucket.correct += 1;
        bucket.streak += 1;
        if (bucket.streak > bucket.bestStreak) bucket.bestStreak = bucket.streak;
      } else {
        bucket.streak = 0;
      }
    }

    function record(category, isCorrect) {
      var cat = String(category || "general").toLowerCase();
      if (!state.categories[cat]) state.categories[cat] = emptyBucket();
      var ok = !!isCorrect;
      apply(state.overall, ok);
      apply(state.categories[cat], ok);
      save(state);
      return getStats(cat);
    }

    function getStats(category) {
      var cat = category ? String(category).toLowerCase() : "";
      var categories = {};
      var keys = Object.keys(state.categories);
      var i;
      for (i = 0; i < keys.length; i++) {
        categories[keys[i]] = copyBucket(state.categories[keys[i]]);
      }
      return {
        overall: copyBucket(state.overall),
        category: cat ? copyBucket(state.categories[cat] || emptyBucket()) : null,
        categories: categories
      };
    }

    function reset() {
      state = emptyState();
      save(state);
      return getStats();
    }

    function reload() {
      state = load();
      return getStats();
    }

    return {
      record: record,
      getStats: getStats,
      reset: reset,
      reload: reload,
      storageKey: key
    };
  }

  var api = {
    DEFAULT_KEY: DEFAULT_KEY,
    createScoreboard: createScoreboard
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BernieScoreboard = api;
})(typeof window !== "undefined" ? window : global);
