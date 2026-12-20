/* Persistent Trophy & Prize Shelf tests.
   Run: node bernie/shared/prizes.test.js */
var assert = require("assert");
var fs = require("fs");
var path = require("path");
var prizes = require("./prizes.js");

function makeMemoryStorage() {
  var data = {};
  return {
    getItem: function (key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem: function (key, value) {
      data[key] = String(value);
    }
  };
}

assert.strictEqual(prizes.PRIZES.length, 10, "10 collectible prizes across 5 games");
["loader", "excavator", "engine", "car-abc", "plugs"].forEach(function (game) {
  var list = prizes.prizesForGame(game);
  assert.strictEqual(list.length, 2, game + " has 2 collectible prizes");
  list.forEach(function (p) {
    assert.ok(p.art.indexOf("data:image/svg+xml") === 0, p.id + " self-contained SVG");
    assert.ok(p.name && p.hint && p.target >= 1, p.id + " metadata complete");
  });
});

var storage = makeMemoryStorage();
var store = prizes.createPrizeStore({ storage: storage });
assert.strictEqual(store.unlockedCount(), 0);

/* Loader build awards Golden Hard Hat on 1 build */
var b = store.addProgress("loader_build", 1);
assert.strictEqual(b.newlyUnlocked.length, 1);
assert.strictEqual(b.newlyUnlocked[0].id, "loader-builder");
assert.strictEqual(store.isUnlocked("loader-builder"), true);

/* Repeating build does not double-unlock */
var b2 = store.addProgress("loader_build", 1);
assert.strictEqual(b2.newlyUnlocked.length, 0);

/* Loader dump unlocks Golden Bucket on dump #3 */
assert.strictEqual(store.addProgress("loader_dump", 1).newlyUnlocked.length, 0);
var next = store.getNextPrize("loader_dump");
assert.strictEqual(next.prize.id, "golden-bucket");
assert.strictEqual(next.current, 1);
assert.strictEqual(next.target, 3);
assert.strictEqual(store.addProgress("loader_dump", 1).newlyUnlocked.length, 0);
var winBucket = store.addProgress("loader_dump", 1);
assert.strictEqual(winBucket.newlyUnlocked.length, 1);
assert.strictEqual(winBucket.newlyUnlocked[0].id, "golden-bucket");

/* Car Parts ABC unlocks at 5 and 10 */
var abc5 = store.addProgress("car_abc_match", 5);
assert.strictEqual(abc5.newlyUnlocked.length, 1);
assert.strictEqual(abc5.newlyUnlocked[0].id, "spark-master");
assert.strictEqual(store.getNextPrize("car_abc_match").prize.id, "abc-star");
var abc10 = store.addProgress("car_abc_match", 5);
assert.strictEqual(abc10.newlyUnlocked.length, 1);
assert.strictEqual(abc10.newlyUnlocked[0].id, "abc-star");
assert.strictEqual(store.getNextPrize("car_abc_match").allWon, true);

/* Persists across reload */
var reloaded = prizes.createPrizeStore({ storage: storage });
assert.strictEqual(reloaded.unlockedCount(), 4);
assert.strictEqual(reloaded.isUnlocked("golden-bucket"), true);
assert.strictEqual(reloaded.isUnlocked("spark-master"), true);
assert.strictEqual(reloaded.isUnlocked("dig-champ"), false);

/* Corrupt storage handled safely */
storage.setItem(prizes.DEFAULT_KEY, "{not valid json");
var safe = prizes.createPrizeStore({ storage: storage });
assert.strictEqual(safe.unlockedCount(), 0);

/* No external URLs, no AudioContext, no speechSynthesis in prizes.js */
var src = fs.readFileSync(path.join(__dirname, "prizes.js"), "utf8");
var noNs = src.split("http://www.w3.org/2000/svg").join("");
assert.strictEqual(noNs.indexOf("http://"), -1, "prizes.js has no http URL");
assert.strictEqual(noNs.indexOf("https://"), -1, "prizes.js has no https URL");
assert.strictEqual(src.indexOf("AudioContext"), -1, "prizes.js never creates AudioContext");
assert.strictEqual(src.indexOf("speechSynthesis"), -1, "prizes.js never calls speechSynthesis");

console.log("Bernie prize shelf checks passed (10 prizes, 5 games, persistence & safety verified).");
