/* Verifies Math Worksheets bundled datasets and safety invariants:
   - All 66 Placement Test questions (Q31, 33, 34, 35, 39, 40 + Q41-Q100)
   - All 100 Week 1 Mixed Practice questions (day-1..day-5, 20 each)
   - ZERO answer keys or explanations anywhere in bundled JSON or UI code
   - WorksheetStore draft/progress/submission logic works cleanly
   - Home page includes the Math Worksheets tile linking to worksheets/index.html
   Run: node tests/worksheets.test.js */
var assert = require("assert");
var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
}

function readText(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

/* Forbidden key names anywhere inside bundled worksheet JSON files */
var FORBIDDEN_KEYS = [
  "answer",
  "answers",
  "correct_answer",
  "good_explanation",
  "explanation",
  "solution",
  "solutions",
  "rubric",
  "key",
  "hint",
  "expected"
];

function scanForForbiddenKeys(node, trail, issues) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    node.forEach(function (item, idx) {
      scanForForbiddenKeys(item, trail + "[" + idx + "]", issues);
    });
    return;
  }
  Object.keys(node).forEach(function (k) {
    var lower = k.toLowerCase();
    if (FORBIDDEN_KEYS.indexOf(lower) !== -1) {
      issues.push("Forbidden key '" + k + "' at " + trail + "." + k);
    }
    scanForForbiddenKeys(node[k], trail + "." + k, issues);
  });
}

var placement = readJson("worksheets/data/placement-owed.json");
var week1 = readJson("worksheets/data/week-01-owed.json");

/* 1. Zero answer keys */
var keyIssues = [];
scanForForbiddenKeys(placement, "placement-owed.json", keyIssues);
scanForForbiddenKeys(week1, "week-01-owed.json", keyIssues);
assert.strictEqual(keyIssues.length, 0, "Answer key leak detected:\n" + keyIssues.join("\n"));

/* 2. Exact Placement Test structure & counts (66 questions) */
assert.strictEqual(placement.id, "placement-test");
assert.strictEqual(placement.priority, true);
assert.ok(placement.alreadyCompletedNote && placement.alreadyCompletedNote.length > 0);
assert.strictEqual(placement.sections.length, 4);

var expectedPlacementSections = [
  { id: "sec-2", numbers: [31, 33, 34, 35, 39, 40] },
  { id: "sec-3", numbers: range(41, 60) },
  { id: "sec-4", numbers: range(61, 80) },
  { id: "sec-5", numbers: range(81, 100) }
];

function range(from, to) {
  var out = [];
  for (var i = from; i <= to; i += 1) out.push(i);
  return out;
}

var placementTotal = 0;
expectedPlacementSections.forEach(function (exp, idx) {
  var sec = placement.sections[idx];
  assert.strictEqual(sec.id, exp.id, "Placement section id mismatch at " + idx);
  var gotNumbers = sec.questions.map(function (q) { return q.number; });
  assert.deepStrictEqual(gotNumbers, exp.numbers, "Placement numbers mismatch in " + exp.id);
  sec.questions.forEach(function (q) {
    assert.strictEqual(typeof q.question, "string");
    assert.ok(q.question.trim().length > 0, "Empty question in " + exp.id + " #" + q.number);
    assert.strictEqual(typeof q.needsWork, "boolean");
    placementTotal += 1;
  });
});
assert.strictEqual(placementTotal, 66, "Expected 66 Placement questions");

/* 3. Exact Week 1 Mixed Practice structure & counts (100 questions) */
assert.strictEqual(week1.id, "week-01");
assert.strictEqual(week1.priority, false);
assert.strictEqual(week1.sections.length, 5);

var week1Total = 0;
var stretchCount = 0;
["day-1", "day-2", "day-3", "day-4", "day-5"].forEach(function (id, idx) {
  var sec = week1.sections[idx];
  assert.strictEqual(sec.id, id);
  assert.strictEqual(sec.questions.length, 20, "Expected 20 questions in " + id);
  var gotNumbers = sec.questions.map(function (q) { return q.number; });
  assert.deepStrictEqual(gotNumbers, range(1, 20), "Numbers mismatch in " + id);
  sec.questions.forEach(function (q) {
    assert.strictEqual(typeof q.question, "string");
    assert.ok(q.question.trim().length > 0);
    assert.strictEqual(typeof q.needsWork, "boolean");
    assert.strictEqual(typeof q.stretch, "boolean");
    if (q.stretch) stretchCount += 1;
    week1Total += 1;
  });
});
assert.strictEqual(week1Total, 100, "Expected 100 Week 1 questions");
assert.ok(stretchCount > 0, "Expected at least one stretch problem in Week 1");

/* 4. Check no external CDNs in worksheets/index.html or CSS/JS */
["worksheets/index.html", "worksheets/worksheets.css", "worksheets/worksheets.js", "worksheets/pencil.js", "worksheets/export.js", "worksheets/client.js", "worksheets/store.js"].forEach(function (rel) {
  var content = readText(rel);
  assert.ok(!/https?:\/\//i.test(content), "External URL found in " + rel);
});

/* 5. Check Home page games.js links to worksheets/index.html */
var gamesSrc = readText("games.js");
assert.ok(gamesSrc.indexOf("worksheets/index.html") !== -1, "games.js missing worksheets/index.html");
assert.ok(gamesSrc.indexOf("Math Worksheets") !== -1, "games.js missing Math Worksheets title");

/* 6. Check client.js contract (no star awards, uses /kid-worksheets) */
var clientSrc = readText("worksheets/client.js");
assert.ok(clientSrc.indexOf("/kid-worksheets") !== -1, "client.js must post to /kid-worksheets");
assert.ok(clientSrc.indexOf("KidsStars.postJson") !== -1, "client.js must use KidsStars.postJson");
assert.ok(!/stars_earned/.test(clientSrc), "client.js must not award or handle stars_earned");
assert.ok(!/applyStars/.test(clientSrc), "client.js must not call applyStars");

/* 7. Check WorksheetStore in Node */
var memStore = {};
global.localStorage = {
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null; },
  setItem: function (k, v) { memStore[k] = String(v); },
  removeItem: function (k) { delete memStore[k]; }
};
require("../worksheets/store.js");
var wsStore = global.WorksheetStore;
assert.strictEqual(wsStore.STORAGE_KEY, "joyceWorksheets.v1");
var sec2 = placement.sections[0];
var p0 = wsStore.getSectionProgress("placement-test", sec2);
assert.strictEqual(p0.started, 0);
assert.strictEqual(p0.total, 6);

var e31 = wsStore.getEntry("placement-test", "sec-2", 31);
e31.ansPad = { w: 220, h: 72, strokes: [{ t: "p", pts: [[10, 20, 0.5], [40, 30, 0.6]] }] };
wsStore.touchSheet("placement-test", "sec-2");
var p1 = wsStore.getSectionProgress("placement-test", sec2);
assert.strictEqual(p1.started, 1);
assert.ok(memStore["joyceWorksheets.v1"], "Expected localStorage joyceWorksheets.v1 to be written");

var e33 = wsStore.getEntry("placement-test", "sec-2", 33);
e33.typedAnswer = "48";
wsStore.touchSheet("placement-test", "sec-2");
assert.strictEqual(wsStore.getSectionProgress("placement-test", sec2).started, 2);

/* Eraser-only stroke should NOT count as started */
var e34 = wsStore.getEntry("placement-test", "sec-2", 34);
e34.ansPad = { w: 220, h: 72, strokes: [{ t: "e", pts: [[10, 20, 0.5]] }] };
assert.strictEqual(wsStore.entryStarted(e34), false);

/* Recording submission sets stamp and clears dirtyAfterSubmit */
wsStore.recordSubmission("placement-test", "sec-2", {
  submissionId: "ws-test-1",
  answeredCount: 2,
  totalCount: 6,
  mock: true
});
var p2 = wsStore.getSectionProgress("placement-test", sec2);
assert.ok(p2.submission && p2.submission.submissionId === "ws-test-1");
assert.strictEqual(p2.dirtyAfterSubmit, false);

/* 8. Confirm index.html loads required shared files */
var html = readText("worksheets/index.html");
[
  "../settings.js",
  "../stars/stars.js",
  "../chat/chat.js",
  "../js/fit.js",
  "../css/site.css",
  "../css/fit.css"
].forEach(function (dep) {
  assert.ok(html.indexOf(dep) !== -1, "worksheets/index.html missing " + dep);
});

console.log(
  "Math Worksheets checks passed (" +
  placementTotal + " placement + " + week1Total + " week-1 = " + (placementTotal + week1Total) +
  " questions, " + stretchCount + " stretch, 0 answer keys, store & safety ok)."
);
