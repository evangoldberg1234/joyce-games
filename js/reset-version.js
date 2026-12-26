/* One-time iPad reset for Joyce's Web.
   Load this first. It clears Joyce's saved progress and chat UI,
   and it keeps kidsChat.joyce.token so the family code is not asked again.
   Bernie and Miriam keys are left alone. */
(function (root) {
  var VERSION_KEY = "joyce.resetVersion";
  var VERSION = "2026-12-26-v1";
  var KEEP = {
    "kidsChat.joyce.token": true
  };
  var KEYS = [
    "kidsChat.joyce.session",
    "kidsChat.joyce.history",
    "kidsChat.joyce.seen",
    "kidsChat.joyce.notified",
    "kidsChat.joyce.alerts",
    "level-test.joyce",
    "joyce-brain-breaks",
    "joyce-question-decks",
    "joyce-question-scoreboard",
    "joyce-animal-solved",
    "joyce-animal-progress",
    "joyce-animal-howto",
    "joyce-ice-cream-scoop",
    "joyce-scoop-howto",
    "joyce-spa-salon",
    "joyce-spa-howto",
    "jw-marble-joyce",
    "jw-marble-howto-joyce",
    "jw-marble-prefs-joyce",
    "joyce-avatar-universe",
    "joyce-au-skits",
    "joyce-au-custom-colors",
    "au_render_style",
    "joyce-math-wizard-save",
    "joyce-math-tetris-best",
    "joyceWorksheets.v1",
    "joyceWorksheets.mockList",
    "kidsHomework.joyce.pending",
    "jw-style",
    "jw-animal-muted",
    "jw-colorku-muted",
    "joyce-world-sfx-muted",
    "joyce-math-tetris-muted",
    "joyce-math-wizard-muted"
  ];

  function store() {
    try {
      return root && root.localStorage;
    } catch (err) {
      return null;
    }
  }

  function reset() {
    var local = store();
    if (!local || typeof local.getItem !== "function" || typeof local.removeItem !== "function") return false;
    try {
      if (local.getItem(VERSION_KEY) === VERSION) return false;
      var i;
      for (i = 0; i < KEYS.length; i++) {
        if (KEEP[KEYS[i]]) continue;
        local.removeItem(KEYS[i]);
      }
      local.setItem(VERSION_KEY, VERSION);
      return true;
    } catch (err) {
      return false;
    }
  }

  reset();

  root.JoyceResetVersion = {
    VERSION_KEY: VERSION_KEY,
    VERSION: VERSION,
    KEYS: KEYS,
    KEEP: KEEP,
    reset: reset
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.JoyceResetVersion;
  }
})(typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : this);
