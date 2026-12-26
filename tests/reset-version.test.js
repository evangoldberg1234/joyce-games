/* Joyce's one-time iPad reset. Clears Joyce progress and chat UI,
   keeps the family-code token, and leaves Bernie and Miriam keys alone.
   Run: node tests/reset-version.test.js */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");
var store = {};

function makeStorage() {
  return {
    getItem: function (key) {
      return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null;
    },
    setItem: function (key, value) {
      store[key] = String(value);
    },
    removeItem: function (key) {
      delete store[key];
    }
  };
}

global.localStorage = makeStorage();
global.window = global;

var seed = {
  "kidsChat.joyce.token": "keep-family-token",
  "kidsChat.joyce.session": "old-session",
  "kidsChat.joyce.history": "[]",
  "kidsChat.joyce.seen": "3",
  "kidsChat.joyce.notified": "3",
  "kidsChat.joyce.alerts": "1",
  "level-test.joyce": "{}",
  "level-test.miriam": "{\"keep\":true}",
  "joyce-brain-breaks": "{}",
  "joyce-question-decks": "{}",
  "joyce-question-scoreboard": "{}",
  "joyce-animal-solved": "[]",
  "joyce-animal-progress": "{}",
  "joyce-animal-howto": "yes",
  "joyce-ice-cream-scoop": "{}",
  "joyce-scoop-howto": "yes",
  "joyce-spa-salon": "{}",
  "joyce-spa-howto": "1",
  "jw-marble-joyce": "{}",
  "jw-marble-howto-joyce": "1",
  "jw-marble-prefs-joyce": "{}",
  "joyce-avatar-universe": "{}",
  "joyce-au-skits": "[]",
  "joyce-au-custom-colors": "[]",
  "au_render_style": "classic",
  "joyce-math-wizard-save": "{}",
  "joyce-math-tetris-best": "12",
  "joyceWorksheets.v1": "{}",
  "joyceWorksheets.mockList": "[]",
  "kidsHomework.joyce.pending": "{}",
  "jw-style": "young",
  "jw-animal-muted": "1",
  "jw-colorku-muted": "1",
  "joyce-world-sfx-muted": "1",
  "joyce-math-tetris-muted": "1",
  "joyce-math-wizard-muted": "1",
  "bernie.prizes.v1": "{\"keep\":true}",
  "bernie.deck.v1": "{\"keep\":true}",
  "bernie.scoreboard.v1": "{\"keep\":true}",
  "kidsChat.miriam.token": "miriam-token",
  "kidsChat.miriam.history": "[]"
};

Object.keys(seed).forEach(function (key) {
  store[key] = seed[key];
});

var reset = require("../js/reset-version.js");
assert.ok(reset && reset.KEYS, "reset helper is exported");
assert.strictEqual(store["joyce.resetVersion"], "2026-12-26-v1");
assert.strictEqual(store["kidsChat.joyce.token"], "keep-family-token");
assert.strictEqual(store["bernie.prizes.v1"], "{\"keep\":true}");
assert.strictEqual(store["bernie.deck.v1"], "{\"keep\":true}");
assert.strictEqual(store["bernie.scoreboard.v1"], "{\"keep\":true}");
assert.strictEqual(store["kidsChat.miriam.token"], "miriam-token");
assert.strictEqual(store["kidsChat.miriam.history"], "[]");
assert.strictEqual(store["level-test.miriam"], "{\"keep\":true}");

reset.KEYS.forEach(function (key) {
  assert.strictEqual(store[key], undefined, "cleared " + key);
});

store["kidsChat.joyce.history"] = "[\"later\"]";
store["jw-style"] = "older";
assert.strictEqual(reset.reset(), false, "second run is a no-op");
assert.strictEqual(store["kidsChat.joyce.history"], "[\"later\"]");
assert.strictEqual(store["jw-style"], "older");
assert.strictEqual(store["kidsChat.joyce.token"], "keep-family-token");

var pages = [
  "index.html",
  "level-test/index.html",
  "practice/index.html",
  "books/index.html",
  "homework/index.html",
  "worksheets/index.html"
];
pages.forEach(function (rel) {
  var html = fs.readFileSync(path.join(ROOT, rel), "utf8");
  var resetAt = html.indexOf("reset-version.js");
  var fitAt = html.indexOf("fit.js");
  assert.ok(resetAt !== -1, rel + " loads reset-version.js");
  assert.ok(fitAt === -1 || resetAt < fitAt, rel + " loads reset-version.js first");
});

var bernie = fs.readFileSync(path.join(ROOT, "bernie/index.html"), "utf8");
assert.strictEqual(bernie.indexOf("reset-version.js"), -1, "Bernie hub does not load Joyce reset");

var settings = fs.readFileSync(path.join(ROOT, "settings.js"), "utf8");
assert.ok(/botName:\s*"\?\?\?\?"/.test(settings), "bot display name is ????");
assert.ok(/newGame:\s*20/.test(settings));
assert.ok(/animalPuzzleHint:\s*5/.test(settings));
assert.ok(/practice:\s*1/.test(settings));
assert.ok(/perSheet:\s*10/.test(settings));
assert.ok(/perDay:\s*20/.test(settings));

var home = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
assert.strictEqual(home.indexOf("Sofie"), -1, "home page has no Sofie text");
assert.ok(home.indexOf("????") !== -1);

var cname = fs.readFileSync(path.join(ROOT, "CNAME"), "utf8").trim();
assert.strictEqual(cname, "joyce.goldberghq.com");

console.log("Joyce reset-version checks passed.");
