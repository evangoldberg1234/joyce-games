/* Avatar Universe checks: maze, Face ID options, and the page wire. */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var maze = require("./maze.js");
var face = require("./face.js");
var catalog = require("./catalog.js");
var store = require("./store.js");

function mulberry32(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

[7, 9, 11].forEach(function (size) {
  var n;
  for (n = 1; n <= 8; n++) {
    var cells = maze.carve(size, size, mulberry32(n * 17 + size));
    assert.strictEqual(cells.length, size * size);
    assert.strictEqual(
      maze.reachableCount(cells, size, size),
      size * size,
      size + " maze seed " + n + " is fully connected"
    );
  }
});

assert.strictEqual(
  face.sha256Hex("abc"),
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
);

var hash = face.pinHash("1234", "salt");
assert.notStrictEqual(hash, "1234");
assert.ok(face.checkPin({ pinSalt: "salt", pinHash: hash }, "1234"));
assert.ok(!face.checkPin({ pinSalt: "salt", pinHash: hash }, "9999"));
assert.ok(!face.checkPin({ pinSalt: "salt", pinHash: hash }, "12"));

var challenge = new Uint8Array(32);
var userId = new Uint8Array([1, 2, 3, 4]);
var created = face.createOptions("joyce.goldberghq.com", challenge, userId, "Luna");
assert.strictEqual(created.publicKey.rp.name, "JOYCE'S WORLD");
assert.strictEqual(created.publicKey.rp.id, "joyce.goldberghq.com");
assert.strictEqual(created.publicKey.authenticatorSelection.authenticatorAttachment, "platform");
assert.strictEqual(created.publicKey.authenticatorSelection.userVerification, "required");
assert.strictEqual(created.publicKey.challenge, challenge);

var raw = new Uint8Array([9, 8, 7, 6]);
var got = face.getOptions(challenge, raw);
assert.strictEqual(got.publicKey.userVerification, "required");
assert.strictEqual(got.publicKey.allowCredentials.length, 1);
assert.strictEqual(got.publicKey.allowCredentials[0].type, "public-key");
assert.strictEqual(got.publicKey.allowCredentials[0].id, raw);
assert.ok(!face.isLocked({ name: "Luna" }));
assert.ok(face.isLocked({ lock: { on: true, pinHash: hash, pinSalt: "salt" } }));

var seeded = store.seed();
seeded.avatars.forEach(function (avatar) {
  assert.ok(catalog.byId(catalog.skins, avatar.skin), avatar.skin);
  assert.ok(catalog.byId(catalog.hairs, avatar.hair), avatar.hair);
  assert.ok(catalog.byId(catalog.eyes, avatar.eyes), avatar.eyes);
  assert.ok(!avatar.lock, "starters are unlocked");
});
seeded.houses.forEach(function (house) {
  house.items.forEach(function (item) {
    assert.ok(item.c >= 0 && item.c < 4 && item.r >= 0 && item.r < 3, item.kind);
    assert.ok(catalog.byId(catalog.furniture, item.kind), item.kind);
  });
});

var root = path.join(__dirname, "..");
var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
var games = fs.readFileSync(path.join(root, "games.js"), "utf8");
var faceSrc = fs.readFileSync(path.join(__dirname, "face.js"), "utf8");
var arcade = fs.readFileSync(path.join(__dirname, "arcade.js"), "utf8");
assert.ok(games.indexOf('href: "avatar-universe/index.html"') !== -1);
assert.ok(html.indexOf('href="../index.html"') !== -1);
assert.ok(html.indexOf("../brain-break/brain-break.js") !== -1);
assert.ok(html.indexOf("http://") === -1);
assert.ok(html.indexOf("https://") === -1);
assert.ok(faceSrc.indexOf("isUserVerifyingPlatformAuthenticatorAvailable") !== -1);
assert.ok(faceSrc.indexOf("JOYCE'S WORLD") !== -1);
assert.ok(faceSrc.indexOf("fetch(") === -1);
assert.ok(faceSrc.indexOf("XMLHttpRequest") === -1);
assert.ok(arcade.indexOf("JoyceBrainBreaks.levelEnd") !== -1);
assert.ok(arcade.indexOf("won: !!won") !== -1);

console.log("avatar universe checks ok");
