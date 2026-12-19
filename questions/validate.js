/* Checks the shared question banks. */
var assert = require("assert");
var math = require("./math.js");
var verbal = require("./verbal.js");
var english = require("./english.js");
var hebrew = require("./hebrew.js");
var russian = require("./russian.js");
var parsha = require("./parsha.js");

var banks = {
  verbal: verbal,
  english: english,
  hebrew: hebrew,
  russian: russian,
  parsha: parsha
};

var ids = {};
var counts = {};
var STATIC_PER_LEVEL = 30;

function fail(message) {
  throw new Error(message);
}

Object.keys(banks).forEach(function (subject) {
  counts[subject] = {};
  var prompts = {};
  banks[subject].forEach(function (item) {
    if (!item.id || ids[item.id]) fail("bad id " + item.id);
    if (prompts[item.prompt]) fail(item.id + " repeats the prompt of " + prompts[item.prompt]);
    prompts[item.prompt] = item.id;
    ids[item.id] = subject;
    if (item.level < 1 || item.level > 10) fail(item.id + " level");
    if (!item.prompt || !item.explain) fail(item.id + " text");
    if (!item.choices || item.choices.length < 3) fail(item.id + " choices");
    var seen = {};
    item.choices.forEach(function (choice) {
      if (seen[choice]) fail(item.id + " duplicate choice " + choice);
      seen[choice] = true;
    });
    if (!seen[item.answer]) fail(item.id + " answer not in choices");
    counts[subject][item.level] = (counts[subject][item.level] || 0) + 1;
    var blob = JSON.stringify(item);
    if (/\u0301/.test(blob)) fail(item.id + " has a stress mark");
    [item.prompt].concat(item.choices).forEach(function (text) {
      var first = (String(text).match(/[A-Za-z\u05D0-\u05EA]/) || [""])[0];
      if (/[A-Za-z]/.test(text) && /[\u05D0-\u05EA]/.test(first)) {
        fail(item.id + " mixes English into text that starts in Hebrew, so it would read right to left: " + text);
      }
    });
  });
  var level;
  for (level = 1; level <= 10; level++) {
    if ((counts[subject][level] || 0) < STATIC_PER_LEVEL) fail(subject + " level " + level + " has " + (counts[subject][level] || 0));
  }
});

hebrew.forEach(function (item) {
  var blob = item.prompt + "\n" + item.choices.join("\n") + "\n" + item.answer;
  if (!/[\u05D0-\u05EA]/.test(blob)) fail(item.id + " missing Hebrew letters");
  if (item.level >= 2 && !/[\u0591-\u05C7]/.test(blob)) fail(item.id + " missing nikud");
});

var sawYo = false;
russian.forEach(function (item) {
  var blob = item.prompt + "\n" + item.choices.join("\n") + "\n" + item.answer;
  if (!/[\u0400-\u04FF]/.test(blob)) fail(item.id + " missing Cyrillic");
  if (/[A-Za-z]/.test(item.answer) && /[\u0400-\u04FF]/.test(item.answer)) fail(item.id + " mixed answer");
  if (/ё|Ё/.test(blob)) sawYo = true;
});
assert.ok(sawYo, "Russian bank should use ё where it belongs");

function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- math: an independent reader for the printed prompts ---------- */

var MINUS = "\u2212";

function tokenize(src) {
  var out = [];
  var i = 0;
  while (i < src.length) {
    var ch = src[i];
    if (ch === " ") { i += 1; continue; }
    if (/\d/.test(ch)) {
      var j = i;
      while (j < src.length && /\d/.test(src[j])) j += 1;
      out.push({ t: "num", v: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (src.slice(i, i + 2) === "__") { out.push({ t: "id", v: "__" }); i += 2; continue; }
    if (/[a-z]/.test(ch)) { out.push({ t: "id", v: ch }); i += 1; continue; }
    if (ch === MINUS || ch === "-") { out.push({ t: "-" }); i += 1; continue; }
    if (ch === "\u221A") { out.push({ t: "sqrt" }); i += 1; continue; }
    if (ch === "\u00B2") { out.push({ t: "pow", v: 2 }); i += 1; continue; }
    if (ch === "\u00B3") { out.push({ t: "pow", v: 3 }); i += 1; continue; }
    if ("+×÷/()".indexOf(ch) !== -1) { out.push({ t: ch }); i += 1; continue; }
    throw new Error("cannot read " + JSON.stringify(ch) + " in " + src);
  }
  return out;
}

/* Usual order: parentheses, exponents, then × ÷ (and 4n, 2(x + 1))
   left to right, then + − left to right. A leading minus binds looser
   than an exponent. */
function readExpr(src, vars) {
  var toks = tokenize(src);
  var pos = 0;
  function peek() { return toks[pos]; }
  function take(t) {
    if (!toks[pos] || toks[pos].t !== t) throw new Error("expected " + t + " in " + src);
    pos += 1;
  }
  function atom() {
    var tok = peek();
    if (!tok) throw new Error("ran out in " + src);
    if (tok.t === "sqrt") { pos += 1; return Math.sqrt(atom()); }
    if (tok.t === "num") { pos += 1; return tok.v; }
    if (tok.t === "id") {
      pos += 1;
      if (!vars || vars[tok.v] === undefined) throw new Error("unknown " + tok.v + " in " + src);
      return vars[tok.v];
    }
    if (tok.t === "(") {
      pos += 1;
      var inner = sum();
      take(")");
      return inner;
    }
    throw new Error("unexpected " + tok.t + " in " + src);
  }
  function postfix() {
    var base = atom();
    while (peek() && peek().t === "pow") { base = Math.pow(base, peek().v); pos += 1; }
    return base;
  }
  function unary() {
    if (peek() && peek().t === "-") { pos += 1; return -unary(); }
    return postfix();
  }
  function product() {
    var acc = unary();
    for (;;) {
      var tok = peek();
      if (!tok) return acc;
      if (tok.t === "×") { pos += 1; acc *= unary(); }
      else if (tok.t === "÷" || tok.t === "/") { pos += 1; acc /= unary(); }
      else if (tok.t === "id" || tok.t === "(") acc *= postfix();
      else return acc;
    }
  }
  function sum() {
    var acc = product();
    for (;;) {
      var tok = peek();
      if (tok && tok.t === "+") { pos += 1; acc += product(); }
      else if (tok && tok.t === "-") { pos += 1; acc -= product(); }
      else return acc;
    }
  }
  var result = sum();
  if (pos !== toks.length) throw new Error("left over in " + src);
  return result;
}

function near(a, b) {
  return Math.abs(a - b) < 1e-9;
}

var KINDS = {
  int: /^\u2212?\d+$/,
  dec: /^\u2212?\d+\.\d+$/,
  money: /^\$\d+\.\d\d$/,
  rem: /^\d+ R \d+$/,
  frac: /^\d+\/\d+$/,
  compare: /^\u2212?\d+(\/\d+)? [<>=] \u2212?\d+(\/\d+)?$/
};

function kindOf(choice) {
  var names = Object.keys(KINDS);
  var i;
  for (i = 0; i < names.length; i++) if (KINDS[names[i]].test(choice)) return names[i];
  return null;
}

function numberOf(choice) {
  var kind = kindOf(choice);
  if (kind === "int" || kind === "dec") return Number(choice.replace(MINUS, "-"));
  if (kind === "money") return Math.round(Number(choice.slice(1)) * 100);
  if (kind === "frac") return readExpr(choice);
  return NaN;
}

function remParts(choice) {
  var bits = choice.split(" R ");
  return [Number(bits[0]), Number(bits[1])];
}

function statementTrue(choice) {
  var bits = choice.split(" ");
  var l = readExpr(bits[0]);
  var r = readExpr(bits[2]);
  if (bits[1] === ">") return l > r && !near(l, r);
  if (bits[1] === "<") return l < r && !near(l, r);
  return near(l, r);
}

function treeValue(node, vars) {
  if (node.k === "n") return node.v;
  if (node.k === "v") return vars[node.name];
  if (node.k === "r") return Math.sqrt(treeValue(node.a, vars));
  var l = treeValue(node.l, vars);
  var r = treeValue(node.r, vars);
  if (node.o === "+") return l + r;
  if (node.o === "-") return l - r;
  if (node.o === "*") return l * r;
  if (node.o === "^") return Math.pow(l, r);
  if (l % r !== 0) fail("uneven division inside a word problem");
  return l / r;
}

function checkMath(q) {
  var where = "math level " + q.level + " " + JSON.stringify(q.prompt);
  var spec = q.spec;
  var answer = q.answer;
  assert.ok(answer && answer !== "null", where + " has no answer");
  assert.strictEqual(String(math.solve(spec)), answer, where + " solve");
  assert.strictEqual(q.choices.length, 4, where + " choices");
  var unique = {};
  q.choices.forEach(function (choice) {
    assert.ok(!unique[choice], where + " duplicate choice " + choice);
    unique[choice] = true;
  });
  assert.ok(unique[answer], where + " answer not in choices");
  var kind = kindOf(answer);
  assert.ok(kind, where + " odd answer format " + answer);
  q.choices.forEach(function (choice) {
    assert.ok(kindOf(choice) === kind || ((kind === "int" || kind === "dec") && (kindOf(choice) === "int" || kindOf(choice) === "dec")),
      where + " choice " + choice + " is not shaped like " + answer);
    if ((kind === "int" || kind === "money" || kind === "dec") && !spec.neg && numberOf(answer) >= 0) {
      assert.ok(numberOf(choice) >= 0, where + " negative choice " + choice);
    }
  });
  assert.ok(q.explain.indexOf(answer) !== -1, where + " explain does not state " + answer);
  assert.ok(q.id.length <= 60, where + " id too long");
  if (spec.text) assert.ok(q.prompt.indexOf(spec.text) !== -1, where + " prompt is missing its math");
  var wrongs = q.choices.filter(function (choice) { return choice !== answer; });

  if (spec.op === "expr" && !spec.story) {
    var got = readExpr(spec.text, spec.vars || {});
    assert.ok(near(got, numberOf(answer)), where + " reads as " + got);
    if (spec.vars) {
      Object.keys(spec.vars).forEach(function (name) {
        var shown = spec.vars[name] < 0 ? MINUS + (-spec.vars[name]) : String(spec.vars[name]);
        assert.ok(q.prompt.indexOf(name + " = " + shown) !== -1, where + " does not give " + name);
      });
    }
  } else if (spec.op === "expr") {
    var worth = treeValue(spec.tree, {});
    assert.ok(worth > 0, where + " word problem should come out positive");
    assert.strictEqual(numberOf(answer), worth, where + " word problem");
  } else if (spec.op === "eq") {
    var sides = spec.text.split(" = ");
    assert.strictEqual(sides.length, 2, where + " needs one =");
    var fits = function (choice) {
      var vars = {};
      vars[spec.v] = numberOf(choice);
      return near(readExpr(sides[0], vars), readExpr(sides[1], vars));
    };
    assert.ok(fits(answer), where + " answer does not balance");
    wrongs.forEach(function (choice) { assert.ok(!fits(choice), where + " " + choice + " also balances"); });
  } else if (spec.op === "fracAdd" || spec.op === "fracSub") {
    var exact = readExpr(spec.text);
    assert.ok(near(exact, numberOf(answer)), where + " fraction");
    assert.ok(exact > 0 && exact < 1, where + " should be a proper fraction");
    wrongs.forEach(function (choice) { assert.ok(!near(numberOf(choice), exact), where + " " + choice + " is equivalent"); });
  } else if (spec.op === "fracOf") {
    assert.ok(near(readExpr(spec.text.replace(" of ", " × ")), numberOf(answer)), where + " fraction of");
  } else if (spec.op === "divrem") {
    assert.ok(q.prompt.indexOf(String(spec.a)) !== -1 && q.prompt.indexOf(String(spec.b)) !== -1, where + " numbers");
    var qr = remParts(answer);
    assert.strictEqual(qr[0] * spec.b + qr[1], spec.a, where + " remainder");
    assert.ok(qr[1] >= 1 && qr[1] < spec.b, where + " remainder size");
    wrongs.forEach(function (choice) {
      var w = remParts(choice);
      assert.ok(w[1] >= 1 && w[1] < spec.b, where + " " + choice + " has an impossible remainder");
      assert.notStrictEqual(w[0] * spec.b + w[1], spec.a, where + " " + choice + " is also right");
    });
  } else if (spec.op === "ratio") {
    var parts = spec.text.split(/ [:=] /);
    var x = numberOf(answer);
    var t = parts.map(function (p) { return p === "x" ? x : Number(p); });
    assert.strictEqual(t[0] * t[3], t[1] * t[2], where + " proportion");
  } else if (spec.op === "compare") {
    var trues = q.choices.filter(statementTrue);
    assert.deepStrictEqual(trues, [answer], where + " should have exactly one true statement");
    answer.split(" ").filter(function (bit, i) { return i !== 1; }).forEach(function (side) {
      assert.ok(q.prompt.indexOf(side) !== -1, where + " prompt is missing " + side);
    });
  } else if (spec.op === "extreme") {
    var values = q.choices.map(numberOf);
    values.forEach(function (v, i) {
      values.forEach(function (w, j) { if (i !== j) assert.ok(!near(v, w), where + " two equal fractions"); });
    });
    var best = spec.want === "greatest" ? Math.max.apply(null, values) : Math.min.apply(null, values);
    assert.ok(near(numberOf(answer), best), where + " not the " + spec.want);
    q.choices.forEach(function (choice) { assert.ok(q.prompt.indexOf(choice) !== -1, where + " prompt is missing " + choice); });
  } else if (spec.op === "quadEq") {
    var qx = numberOf(answer);
    assert.ok(qx > 0 && near(spec.a * qx * qx + spec.b, spec.c), where + " quadEq");
  } else if (spec.op === "pctOf") {
    assert.ok(near(numberOf(answer), spec.whole * spec.pct / 100), where + " pctOf");
  } else if (spec.op === "pctDiscount") {
    assert.ok(near(numberOf(answer), spec.price * (100 - spec.pct) / 100), where + " pctDiscount");
  } else if (spec.op === "pctReverse") {
    assert.ok(near(numberOf(answer) * spec.pct / 100, spec.part), where + " pctReverse");
  } else if (spec.op === "dec") {
    assert.ok(near(numberOf(answer), Math.round(spec.ansHundredths) / 100), where + " dec");
  } else if (spec.op === "seq") {
    assert.strictEqual(numberOf(answer), spec.next, where + " seq");
  } else if (spec.op === "angle") {
    assert.strictEqual(numberOf(answer), spec.ans, where + " angle");
  } else if (spec.op === "slope") {
    assert.ok(near(numberOf(answer) * (spec.x2 - spec.x1), spec.y2 - spec.y1), where + " slope");
  } else if (spec.op === "pyth") {
    assert.strictEqual(spec.a * spec.a + spec.b * spec.b, spec.c * spec.c, where + " pyth triple");
    assert.strictEqual(numberOf(answer), spec.hyp ? spec.c : spec.b, where + " pyth");
  } else if (spec.op === "sumDiff") {
    var big = (spec.sum + spec.diff) / 2;
    var small = (spec.sum - spec.diff) / 2;
    assert.strictEqual(numberOf(answer), spec.want === "larger" ? big : small, where + " sumDiff");
  } else {
    fail(where + " unchecked op " + spec.op);
  }
}

var bank = require("./bank.js");
var mathDistinct = {};
var level;
for (level = 1; level <= 10; level++) {
  var rng = mulberry32(level * 1000);
  var seen = {};
  var distinct = 0;
  var n;
  for (n = 0; n < 4000; n++) {
    var question = math.generateMath(level, rng, {});
    assert.strictEqual(question.level, level);
    checkMath(question);
    if (!seen[question.prompt]) {
      seen[question.prompt] = true;
      distinct += 1;
    }
  }
  for (n = 0; n < 16000; n++) {
    var extra = math.generateMath(level, rng, {});
    if (!seen[extra.prompt]) {
      seen[extra.prompt] = true;
      distinct += 1;
    }
  }
  mathDistinct[level] = distinct;
  var floor = bank.poolSize("math", level);
  assert.ok(floor > 20, "math level " + level + " pool floor " + floor);
  assert.ok(distinct >= floor, "math level " + level + " built " + distinct + " distinct prompts, under the floor " + floor);
}

console.log("Question banks ok.");
Object.keys(counts).forEach(function (subject) {
  var bits = [];
  var lv;
  for (lv = 1; lv <= 10; lv++) bits.push(lv + ":" + counts[subject][lv]);
  console.log(subject + " " + bits.join(" "));
});
var mathBits = [];
for (level = 1; level <= 10; level++) mathBits.push(level + ":" + mathDistinct[level]);
console.log("math 4000 checked per level, distinct prompts in 20000 " + mathBits.join(" "));
