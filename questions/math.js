/* Procedural pre-algebra+ math, levels 1–10.
   Every level challenges learners with pre-algebra and above: linear
   equations, negative numbers, fractions, decimals, ratios, percentages,
   order of operations, distributive property, exponents & square roots,
   geometry (perimeter, area, volume, angles, Pythagorean theorem),
   sequences & logic, slope/functions, and multi-step word problems.
   Every item keeps a spec so validate.js can recompute the answer. No DOM. */
(function (root) {
  var shuffle = root.QShuffle;
  if (!shuffle && typeof require === "function") shuffle = require("./shuffle.js");

  var MINUS = "\u2212";
  var SQRT = "\u221A";
  var SUP = { 2: "\u00B2", 3: "\u00B3" };
  var PREC = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
  var NAMES = ["Maya", "Eli", "Noa", "Ari", "Leah", "Sam", "Talia", "Ben", "Dina", "Max", "Rina", "Yoni", "Shira", "Gabe", "Tova", "Levi"];

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function pickOne(rng, list) {
    return list[Math.floor(rng() * list.length)];
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a;
  }

  function lcm(a, b) {
    return a / gcd(a, b) * b;
  }

  function isInt(n) {
    return typeof n === "number" && isFinite(n) && Math.round(n) === n;
  }

  function fmtInt(n) {
    return n < 0 ? MINUS + String(-n) : String(n);
  }

  function fmtDec(n) {
    var r = Math.round(n * 100) / 100;
    if (r === 0) return "0";
    var neg = r < 0 ? MINUS : "";
    var s = String(Math.abs(r));
    return neg + s;
  }

  function fmtMoney(cents) {
    var c = Math.round(cents);
    var sign = c < 0 ? MINUS : "";
    c = Math.abs(c);
    var r = c % 100;
    return sign + "$" + Math.floor(c / 100) + "." + (r < 10 ? "0" : "") + r;
  }

  function fmtRem(q, r) {
    return q + " R " + r;
  }

  function fmtFrac(n, d) {
    return d === 1 ? fmtInt(n) : n + "/" + d;
  }

  /* ---------- expression trees ---------- */

  function wrap(x) {
    if (typeof x === "number") return { k: "n", v: x };
    if (typeof x === "string") return { k: "v", name: x };
    return x;
  }

  function op(o, l, r) {
    return { k: "o", o: o, l: wrap(l), r: wrap(r) };
  }

  function plus(l, r) { return op("+", l, r); }
  function minus(l, r) { return op("-", l, r); }
  function times(l, r) { return op("*", l, r); }
  function divide(l, r) { return op("/", l, r); }
  function power(l, r) { return op("^", l, r); }
  function rootOf(n) { return { k: "r", a: wrap(n) }; }

  function coef(l, r) {
    if (l === 1) return wrap(r);
    var node = op("*", l, r);
    node.implicit = true;
    return node;
  }

  function slash(l, r) {
    var node = op("/", l, r);
    node.slash = true;
    return node;
  }

  function addConst(tree, n) {
    if (n === 0) return wrap(tree);
    return n > 0 ? plus(tree, n) : minus(tree, -n);
  }

  function show(node, lead) {
    if (node.k === "n") {
      var s = fmtInt(node.v);
      return node.v < 0 && !lead ? "(" + s + ")" : s;
    }
    if (node.k === "v") return node.name;
    if (node.k === "r") {
      return SQRT + (node.a.k === "n" && node.a.v >= 0 ? String(node.a.v) : "(" + show(node.a, true) + ")");
    }
    var p = PREC[node.o];
    var leftParen = node.l.k === "o" && PREC[node.l.o] < p;
    if (node.o === "^" && (node.l.k === "o" || node.l.k === "r" || (node.l.k === "n" && node.l.v < 0))) leftParen = true;
    var l = leftParen ? "(" + show(node.l, true) + ")" : show(node.l, lead);
    if (node.o === "^") return l + SUP[node.r.v];
    var rightParen = node.r.k === "o" &&
      (PREC[node.r.o] < p || (PREC[node.r.o] === p && (node.o === "-" || node.o === "/")));
    var r = rightParen ? "(" + show(node.r, true) + ")" : show(node.r, false);
    if (node.o === "*") return node.implicit ? l + r : l + " × " + r;
    if (node.o === "/") return node.slash ? l + "/" + r : l + " ÷ " + r;
    return l + " " + (node.o === "-" ? MINUS : "+") + " " + r;
  }

  function text(node) {
    return show(wrap(node), true);
  }

  function evalTree(node, vars, strict) {
    if (node.k === "n") return node.v;
    if (node.k === "v") return vars && vars[node.name] !== undefined ? vars[node.name] : NaN;
    if (node.k === "r") {
      var arg = evalTree(node.a, vars, strict);
      if (arg < 0) return NaN;
      var sq = Math.sqrt(arg);
      if (strict && !isInt(sq)) return NaN;
      return sq;
    }
    var l = evalTree(node.l, vars, strict);
    var r = evalTree(node.r, vars, strict);
    if (node.o === "+") return l + r;
    if (node.o === "-") return l - r;
    if (node.o === "*") return l * r;
    if (node.o === "^") return Math.pow(l, r);
    if (r === 0) return NaN;
    if (strict && (!isInt(l) || !isInt(r) || l % r !== 0)) return NaN;
    return l / r;
  }

  function value(tree, vars) {
    return evalTree(tree, vars || {}, true);
  }

  function solveEq(spec) {
    function f(t, strict) {
      var vars = {};
      vars[spec.v] = t;
      return evalTree(spec.left, vars, strict) - evalTree(spec.right, vars, strict);
    }
    var f0 = f(0, false);
    var m = f(1, false) - f0;
    if (!isFinite(m) || Math.abs(m) < 1e-12) return null;
    var x = Math.round(-f0 / m);
    if (Math.abs(x + f0 / m) > 1e-6) return null;
    if (f(x, true) !== 0) return null;
    return x;
  }

  function relation(l, r) {
    var diff = l[0] * r[1] - r[0] * l[1];
    return diff > 0 ? ">" : diff < 0 ? "<" : "=";
  }

  function statement(l, sym, r) {
    return fmtFrac(l[0], l[1]) + " " + sym + " " + fmtFrac(r[0], r[1]);
  }

  function solve(spec) {
    var v;
    if (spec.op === "add") return fmtInt(spec.a + spec.b);
    if (spec.op === "sub") return fmtInt(spec.a - spec.b);
    if (spec.op === "missing") return fmtInt(spec.sum - spec.a);
    if (spec.op === "chain") return fmtInt(spec.a + spec.b - spec.c);
    if (spec.op === "mul") return fmtInt(spec.a * spec.b);
    if (spec.op === "div") return isInt(spec.a / spec.b) ? fmtInt(spec.a / spec.b) : null;
    if (spec.op === "muladd") return fmtInt(spec.a * spec.b + spec.c);
    if (spec.op === "expr") {
      v = value(spec.tree, spec.vars);
      if (!isInt(v)) return null;
      if (spec.unit === "money") return fmtMoney(v);
      return fmtInt(v);
    }
    if (spec.op === "eq") {
      v = solveEq(spec);
      return v === null ? null : fmtInt(v);
    }
    if (spec.op === "quadEq") {
      var rhs = (spec.c - spec.b) / spec.a;
      if (rhs < 0) return null;
      v = Math.sqrt(rhs);
      return isInt(v) ? fmtInt(v) : null;
    }
    if (spec.op === "divrem") {
      if (!(spec.b > 0)) return null;
      return fmtRem(Math.floor(spec.a / spec.b), spec.a % spec.b);
    }
    if (spec.op === "fracAdd") return fmtFrac(spec.a + spec.b, spec.d);
    if (spec.op === "fracSub") return fmtFrac(spec.a - spec.b, spec.d);
    if (spec.op === "fracOf") {
      v = spec.whole * spec.n / spec.d;
      return isInt(v) ? fmtInt(v) : null;
    }
    if (spec.op === "pctOf") {
      v = spec.whole * spec.pct / 100;
      return isInt(v) ? fmtInt(v) : null;
    }
    if (spec.op === "pctDiscount") {
      v = spec.price * (100 - spec.pct) / 100;
      return isInt(v) ? (spec.unit === "money" ? fmtMoney(v) : fmtInt(v)) : null;
    }
    if (spec.op === "pctReverse") {
      v = spec.part * 100 / spec.pct;
      return isInt(v) ? fmtInt(v) : null;
    }
    if (spec.op === "dec") {
      v = Math.round(spec.ansHundredths) / 100;
      return fmtDec(v);
    }
    if (spec.op === "ratio") {
      var t = spec.terms;
      var gap = t.indexOf(null);
      if (gap === 0) v = t[1] * t[2] / t[3];
      else if (gap === 1) v = t[0] * t[3] / t[2];
      else if (gap === 2) v = t[0] * t[3] / t[1];
      else v = t[1] * t[2] / t[0];
      return isInt(v) ? fmtInt(v) : null;
    }
    if (spec.op === "compare") return statement(spec.l, relation(spec.l, spec.r), spec.r);
    if (spec.op === "extreme") {
      var best = spec.list[0];
      spec.list.forEach(function (f) {
        var rel = relation(f, best);
        if ((spec.want === "greatest" && rel === ">") || (spec.want === "least" && rel === "<")) best = f;
      });
      return fmtFrac(best[0], best[1]);
    }
    if (spec.op === "seq") return isInt(spec.next) ? fmtInt(spec.next) : null;
    if (spec.op === "angle") return isInt(spec.ans) ? fmtInt(spec.ans) : null;
    if (spec.op === "slope") {
      if (spec.x2 === spec.x1) return null;
      v = (spec.y2 - spec.y1) / (spec.x2 - spec.x1);
      return isInt(v) ? fmtInt(v) : null;
    }
    if (spec.op === "pyth") {
      v = Math.sqrt(spec.hyp ? spec.a * spec.a + spec.b * spec.b : spec.c * spec.c - spec.a * spec.a);
      return isInt(v) ? fmtInt(v) : null;
    }
    if (spec.op === "sumDiff") {
      var big = (spec.sum + spec.diff) / 2;
      var small = (spec.sum - spec.diff) / 2;
      if (!isInt(big) || !isInt(small)) return null;
      return fmtInt(spec.want === "larger" ? big : small);
    }
    return null;
  }

  /* ---------- wrong choices ---------- */

  function intChoices(rng, answer, traps, allowNeg) {
    var list = [fmtInt(answer)];
    var used = {};
    used[answer] = true;
    function add(n) {
      if (list.length >= 4) return;
      if (!isInt(n)) return;
      if (n < 0 && !allowNeg) return;
      if (n === 0 && answer > 0 && !allowNeg) return;
      if (used[n]) return;
      used[n] = true;
      list.push(fmtInt(n));
    }
    var t = shuffle(traps || [], rng);
    var i;
    for (i = 0; i < t.length && list.length < 3; i++) add(t[i]);
    var abs = Math.abs(answer);
    var steps = abs < 10 ? [1, 2, 3] : [1, 2, 10];
    if (abs >= 100) steps.push(100);
    if (abs >= 1000) steps.push(1000);
    var span = Math.max(3, Math.round(abs * 0.15));
    var tries = 0;
    while (list.length < 4 && tries < 60) {
      tries += 1;
      var d = rng() < 0.7 ? pickOne(rng, steps) : 1 + Math.floor(rng() * span);
      add(answer + (rng() < 0.5 ? -d : d));
    }
    var step = 1;
    while (list.length < 4 && step < 1000) {
      add(answer + step);
      add(answer - step);
      step += 1;
    }
    return list;
  }

  function decChoices(rng, hundredths, traps, allowNeg) {
    var list = [fmtDec(hundredths / 100)];
    var used = {};
    used[fmtDec(hundredths / 100)] = true;
    function add(h) {
      if (list.length >= 4 || !isInt(h)) return;
      if (h < 0 && !allowNeg) return;
      var s = fmtDec(h / 100);
      if (used[s]) return;
      used[s] = true;
      list.push(s);
    }
    var t = shuffle(traps || [], rng);
    var i;
    for (i = 0; i < t.length && list.length < 3; i++) add(t[i]);
    var tries = 0;
    while (list.length < 4 && tries < 60) {
      tries += 1;
      var d = pickOne(rng, [10, 20, 25, 50, 100, 5]);
      add(hundredths + (rng() < 0.5 ? -d : d));
    }
    var step = 10;
    while (list.length < 4 && step < 2000) {
      add(hundredths + step);
      step += 10;
    }
    return list;
  }

  function moneyChoices(rng, cents, traps) {
    var list = [fmtMoney(cents)];
    var used = {};
    used[cents] = true;
    function add(n) {
      if (list.length >= 4 || !isInt(n) || n < 0 || used[n]) return;
      used[n] = true;
      list.push(fmtMoney(n));
    }
    var t = shuffle(traps || [], rng);
    var i;
    for (i = 0; i < t.length && list.length < 3; i++) add(t[i]);
    var tries = 0;
    while (list.length < 4 && tries < 60) {
      tries += 1;
      var d = pickOne(rng, [5, 10, 25, 50, 100]);
      add(cents + (rng() < 0.5 ? -d : d));
    }
    var step = 5;
    while (list.length < 4 && step < 5000) {
      add(cents + step);
      step += 5;
    }
    return list;
  }

  function remChoices(rng, spec) {
    var b = spec.b;
    var q = Math.floor(spec.a / b);
    var r = spec.a % b;
    var cands = shuffle([
      [q, r + 1], [q, r - 1], [q + 1, r], [q - 1, r],
      [q + 1, r - 1], [q - 1, r + 1], [q, r + 2], [q + 2, r]
    ], rng);
    var list = [fmtRem(q, r)];
    var i;
    for (i = 0; i < cands.length && list.length < 4; i++) {
      var c = cands[i];
      if (c[0] < 1 || c[1] < 1 || c[1] >= b) continue;
      var s = fmtRem(c[0], c[1]);
      if (list.indexOf(s) === -1) list.push(s);
    }
    var extra = q + 3;
    while (list.length < 4) {
      list.push(fmtRem(extra, r));
      extra += 1;
    }
    return list;
  }

  function fracChoices(rng, spec) {
    var d = spec.d;
    var n = spec.op === "fracAdd" ? spec.a + spec.b : spec.a - spec.b;
    var mistake = spec.op === "fracAdd" ? [n, d * 2] : [spec.a + spec.b, d];
    var near = shuffle([[n + 1, d], [n - 1, d], [n + 2, d], [n - 2, d], [n, d + 1]], rng);
    var cands = [mistake].concat(near);
    var list = [fmtFrac(n, d)];
    var i;
    for (i = 0; i < cands.length && list.length < 4; i++) {
      var c = cands[i];
      if (c[0] < 1 || c[1] < 2) continue;
      if (c[0] * d === n * c[1]) continue;
      var s = fmtFrac(c[0], c[1]);
      if (list.indexOf(s) === -1) list.push(s);
    }
    var extra = n + 3;
    while (list.length < 4) {
      list.push(fmtFrac(extra, d));
      extra += 1;
    }
    return list;
  }

  function compareChoices(spec) {
    var sym = relation(spec.l, spec.r);
    var list = [statement(spec.l, sym, spec.r)];
    [">", "<", "="].forEach(function (s) {
      if (s !== sym) list.push(statement(spec.l, s, spec.r));
    });
    list.push(statement(spec.r, sym === "=" ? ">" : sym, spec.l));
    return list;
  }

  function parseAnswer(answer) {
    return Number(String(answer).replace(MINUS, "-").replace("$", ""));
  }

  function choicesFor(rng, built, answer) {
    var spec = built.spec;
    if (spec.op === "compare") return compareChoices(spec);
    if (spec.op === "extreme") {
      return spec.list.map(function (f) { return fmtFrac(f[0], f[1]); });
    }
    if (spec.op === "divrem") return remChoices(rng, spec);
    if (spec.op === "fracAdd" || spec.op === "fracSub") return fracChoices(rng, spec);
    if (spec.op === "dec") return decChoices(rng, Math.round(spec.ansHundredths), built.traps, !!spec.neg || spec.ansHundredths < 0);
    var n = parseAnswer(answer);
    if (spec.unit === "money") return moneyChoices(rng, Math.round(n * 100), built.traps);
    return intChoices(rng, n, built.traps, !!spec.neg || n < 0);
  }

  /* ---------- helpers ---------- */

  function arith(tree, traps, explain, extra) {
    var t = text(tree);
    var spec = { op: "expr", tree: tree, text: t };
    var key;
    if (extra) for (key in extra) spec[key] = extra[key];
    return { spec: spec, prompt: t, explain: explain, traps: traps || [] };
  }

  function story(tree, prompt, explain, traps, extra) {
    var spec = { op: "expr", tree: tree, story: true };
    var key;
    if (extra) for (key in extra) spec[key] = extra[key];
    return { spec: spec, prompt: prompt, explain: explain, traps: traps || [] };
  }

  function equation(v, left, right, explain, traps, extra) {
    left = wrap(left);
    right = wrap(right);
    var t = text(left) + " = " + text(right);
    var spec = { op: "eq", v: v, left: left, right: right, text: t };
    if (extra && extra.neg) spec.neg = true;
    return {
      spec: spec,
      prompt: "Solve for " + v + ": " + t,
      explain: explain,
      traps: traps || []
    };
  }

  /* ---------- equations ---------- */

  function genOneStep(rng) {
    var v = pickOne(rng, ["x", "n", "y"]);
    var kind = randInt(rng, 0, 3);
    var x;
    var b;
    if (kind === 0) {
      b = randInt(rng, 12, 65);
      x = randInt(rng, 8, 65);
      return equation(v, plus(v, b), x + b,
        "Subtract " + b + " from both sides: " + (x + b) + " " + MINUS + " " + b + " = " + x + ".", [x + 2 * b, x + 10, x - 10]);
    }
    if (kind === 1) {
      b = randInt(rng, 12, 60);
      x = randInt(rng, b + 5, b + 60);
      return equation(v, minus(v, b), x - b,
        "Add " + b + " to both sides: " + (x - b) + " + " + b + " = " + x + ".", [x - 2 * b, x + 10, x - 10]);
    }
    if (kind === 2) {
      b = randInt(rng, 3, 12);
      x = randInt(rng, 3, 14);
      return equation(v, coef(b, v), b * x,
        "Divide both sides by " + b + ": " + b * x + " ÷ " + b + " = " + x + ".", [b * x - b, x + 1, b * x + b]);
    }
    b = randInt(rng, 2, 9);
    x = b * randInt(rng, 3, 14);
    return equation(v, slash(v, b), x / b,
      "Multiply both sides by " + b + ": " + x / b + " × " + b + " = " + x + ".", [x / b + b, x / b, x + b]);
  }

  function genTwoStep(xLo, xHi, aHi, bHi, allowNeg) {
    return function (rng) {
      var v = pickOne(rng, ["x", "x", "n", "y"]);
      var a = randInt(rng, 2, aHi);
      var x = randInt(rng, xLo, xHi);
      if (allowNeg && x === 0) x = -randInt(rng, 2, 8);
      var b = randInt(rng, 2, bHi);
      var addIt = rng() < 0.5 || (!allowNeg && a * x <= b);
      var c = addIt ? a * x + b : a * x - b;
      var left = addIt ? plus(coef(a, v), b) : minus(coef(a, v), b);
      var undo = addIt ? fmtInt(c) + " " + MINUS + " " + b + " = " + fmtInt(a * x) : fmtInt(c) + " + " + b + " = " + fmtInt(a * x);
      return equation(v, left, c,
        (addIt ? "Subtract " : "Add ") + b + " from both sides: " + undo + ". Divide by " + a + ": " + v + " = " + fmtInt(x) + ".",
        [addIt ? c - b : c + b, -x, x + 1, x - 1],
        { neg: !!allowNeg || x < 0 });
    };
  }

  function genDivEq(rng) {
    var d = randInt(rng, 2, 7);
    var k = randInt(rng, 2, 13);
    var x = d * k;
    var b = randInt(rng, 1, 18);
    var addIt = rng() < 0.55 || k <= b;
    var c = addIt ? k + b : k - b;
    var left = addIt ? plus(slash("x", d), b) : minus(slash("x", d), b);
    return equation("x", left, c,
      (addIt ? "Subtract " : "Add ") + b + ": x/" + d + " = " + k + ". Multiply by " + d + ": x = " + x + ".",
      [k, addIt ? (c + b) * d : (c - b) * d, c * d, x + d]);
  }

  function genDistEq(aHi, xHi, bHi, allowNeg) {
    return function (rng) {
      var a = randInt(rng, 2, aHi);
      var b = randInt(rng, 1, bHi);
      var sub = rng() < 0.5;
      var x = allowNeg ? randInt(rng, -xHi, xHi) : (sub ? randInt(rng, b + 1, b + xHi) : randInt(rng, 2, xHi));
      if (x === 0) x = 3;
      var inside = sub ? x - b : x + b;
      var c = a * inside;
      var left = coef(a, sub ? minus("x", b) : plus("x", b));
      return equation("x", left, c,
        "Divide both sides by " + a + ": x " + (sub ? MINUS : "+") + " " + b + " = " + fmtInt(inside) + ". So x = " + fmtInt(x) + ".",
        [inside, sub ? inside - b : inside + b, -x, x + 2],
        { neg: !!allowNeg || x < 0 });
    };
  }

  function genNestedEq(rng) {
    var a = randInt(rng, 2, 6);
    var b = randInt(rng, 1, 9);
    var e = randInt(rng, 1, 18);
    var sub = rng() < 0.45;
    var x = sub ? randInt(rng, b + 1, b + 12) : randInt(rng, 2, 12);
    var inside = sub ? x - b : x + b;
    var c = a * inside + e;
    var left = plus(coef(a, sub ? minus("x", b) : plus("x", b)), e);
    return equation("x", left, c,
      "Subtract " + e + ": " + a + "(x " + (sub ? MINUS : "+") + " " + b + ") = " + (c - e) + ". Divide by " + a + ": x " +
        (sub ? MINUS : "+") + " " + b + " = " + inside + ". So x = " + x + ".",
      [inside, (c - e) / a + (sub ? -b : b), x + 2, x - 1]);
  }

  function genBothSides(allowNeg) {
    return function (rng) {
      var x = allowNeg ? randInt(rng, -10, 12) : randInt(rng, 2, 12);
      if (x === 0) x = 4;
      var a = randInt(rng, 3, 10);
      var c = randInt(rng, 1, a - 1);
      var b = randInt(rng, 1, 20) * (rng() < 0.5 ? -1 : 1);
      var d = a * x + b - c * x;
      var left = addConst(coef(a, "x"), b);
      var right = addConst(coef(c, "x"), d);
      return equation("x", left, right,
        "Subtract " + (c === 1 ? "x" : c + "x") + " from both sides: " + text(addConst(coef(a - c, "x"), b)) + " = " + fmtInt(d) +
          ". Then " + (a - c === 1 ? "x" : (a - c) + "x") + " = " + fmtInt(d - b) + ", so x = " + fmtInt(x) + ".",
        [-x, d - b, x + 1, x - 1],
        { neg: !!allowNeg || x < 0 });
    };
  }

  function genDistBothSides(rng) {
    var a = randInt(rng, 3, 6);
    var c = randInt(rng, 2, a - 1);
    var x = randInt(rng, 2, 12);
    var b = randInt(rng, 1, 7);
    var d = a * (x + b) - c * x;
    if (d % c !== 0 || d <= 0) {
      // Pick d divisible by c cleanly by adjusting b
      var e = randInt(rng, 1, 12);
      var totalR = c * (x + e);
      var bVal = totalR - a * x;
      if (bVal === 0) return genBothSides(true)(rng);
      var left = coef(a, "x");
      left = addConst(left, bVal);
      var right = coef(c, plus("x", e));
      return equation("x", left, right,
        "Expand right side: " + c + "x + " + (c * e) + ". Collect x terms: " + (a - c) + "x = " + (c * e - bVal) + ", so x = " + x + ".",
        [x + 1, x - 1, e, bVal], { neg: x < 0 });
    }
    var k = d / c;
    return equation("x", coef(a, plus("x", b)), coef(c, plus("x", k)),
      "Distribute both sides: " + a + "x + " + (a * b) + " = " + c + "x + " + d + ". So " + (a - c) + "x = " + (d - a * b) + ", and x = " + x + ".",
      [x + 1, x - 1, b + k, x + 2]);
  }

  function genQuadPos(rng) {
    var x = randInt(rng, 3, 12);
    var kind = randInt(rng, 0, 1);
    if (kind === 0) {
      var b = randInt(rng, 2, 35);
      var c = x * x + b;
      return {
        spec: { op: "quadEq", a: 1, b: b, c: c, text: "x² + " + b + " = " + c },
        prompt: "If x > 0, solve: x² + " + b + " = " + c,
        explain: "Subtract " + b + ": x² = " + (x * x) + ". Taking the positive square root gives x = " + x + ".",
        traps: [x * x, (x * x) / 2, x + 1, x - 1]
      };
    }
    var a = randInt(rng, 2, 5);
    var total = a * x * x;
    return {
      spec: { op: "quadEq", a: a, b: 0, c: total, text: a + "x² = " + total },
      prompt: "If x > 0, solve: " + a + "x² = " + total,
      explain: "Divide by " + a + ": x² = " + (x * x) + ". Taking the positive square root gives x = " + x + ".",
      traps: [x * x, a * x, x + 1, x - 1]
    };
  }

  /* ---------- expressions, distributive, exponents & roots ---------- */

  function genParens(rng) {
    var kind = randInt(rng, 0, 4);
    var a = randInt(rng, 2, 9);
    var b = randInt(rng, 2, 12);
    var c = randInt(rng, 2, 9);
    var tree;
    var trap;
    if (kind === 0) {
      tree = times(a, plus(b, c));
      trap = a * b + c;
    } else if (kind === 1) {
      var d = randInt(rng, 1, (a + b) * c - 1);
      tree = minus(times(plus(a, b), c), d);
      trap = a + b * c - d;
    } else if (kind === 2) {
      tree = plus(times(a + 3, b), c * 3);
      trap = (a + 3) * (b + c * 3);
    } else if (kind === 3) {
      var s = randInt(rng, 2, 6);
      var t = randInt(rng, 1, 6);
      var k = randInt(rng, 2, 9);
      tree = divide((s + t) * k, plus(s, t));
      trap = Math.round((s + t) * k / s + t);
    } else {
      var prod = b * c;
      var big = randInt(rng, prod + 1, Math.max(prod + 25, 95));
      tree = minus(big, times(b, c));
      trap = (big - b) * c;
    }
    var ans = value(tree);
    return arith(tree, [trap, ans + 10, ans - 1],
      "Parentheses first, then × and ÷, then + and " + MINUS + ". " + text(tree) + " = " + fmtInt(ans) + ".");
  }

  function genDistributiveEval(rng) {
    var a = randInt(rng, 3, 12);
    var b = randInt(rng, 4, 25);
    var c = randInt(rng, 2, 15);
    var sub = rng() < 0.45 && b > c;
    var tree = coef(a, sub ? minus(b, c) : plus(b, c));
    var ans = value(tree);
    var trap = sub ? a * b - c : a * b + c;
    return {
      spec: { op: "expr", tree: tree, text: text(tree) },
      prompt: "Use the distributive property to evaluate: " + text(tree),
      explain: a + " × " + b + (sub ? " " + MINUS + " " : " + ") + a + " × " + c + " = " + (a * b) + (sub ? " " + MINUS + " " : " + ") + (a * c) + " = " + ans + ".",
      traps: [trap, ans + a, ans - a, a + b + c]
    };
  }

  function genSquaresAndRoots(rng) {
    var kind = randInt(rng, 0, 3);
    var roots = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];
    var sq = pickOne(rng, roots);
    var r = Math.sqrt(sq);
    var a = randInt(rng, 2, 9);
    var tree;
    var trap;
    if (kind === 0) {
      var sq2 = pickOne(rng, roots);
      tree = plus(rootOf(sq), rootOf(sq2));
      trap = Math.round(Math.sqrt(sq + sq2));
    } else if (kind === 1) {
      tree = plus(rootOf(sq), power(a, 2));
      trap = r + a * 2;
    } else if (kind === 2) {
      var b = randInt(rng, 2, 6);
      tree = times(b, rootOf(sq));
      trap = b * (sq / 2);
    } else {
      tree = minus(power(a, 2), rootOf(sq));
      trap = a * 2 - r;
    }
    var ans = value(tree);
    return arith(tree, [trap, ans + 2, ans - 2],
      SQRT + sq + " = " + r + ". Evaluate roots and exponents first, then × and ÷, then + and " + MINUS + ". Answer: " + fmtInt(ans) + ".",
      { neg: ans < 0 });
  }

  function genExpOps(rng) {
    var kind = randInt(rng, 0, 2);
    var tree;
    var trap;
    if (kind === 0) {
      var r = randInt(rng, 2, 6);
      var k = randInt(rng, 2, 9);
      var q = randInt(rng, 1, 15);
      var s = randInt(rng, 2, 6);
      tree = plus(divide(minus(q + r * k, q), r), power(s, 2));
      trap = k + 2 * s;
    } else if (kind === 1) {
      var b = randInt(rng, 1, 5);
      var c = randInt(rng, 1, 5);
      var d = randInt(rng, 2, 3);
      var a = randInt(rng, Math.ceil(Math.sqrt((b + c) * d)), 10);
      tree = minus(power(a, 2), times(plus(b, c), d));
      trap = (a * a - b - c) * d;
    } else {
      var base = randInt(rng, 2, 5);
      var n = randInt(rng, 2, 6);
      var m = n * randInt(rng, 2, 9);
      tree = plus(power(base, 3), divide(m, n));
      trap = base * 3 + m / n;
    }
    var ans = value(tree);
    return arith(tree, [trap, ans + 2, ans - 4],
      "Parentheses, then exponents, then × and ÷, then + and " + MINUS + ". " + text(tree) + " = " + ans + ".");
  }

  function genExpOpsHard(rng) {
    var kind = randInt(rng, 0, 2);
    var tree;
    var trap;
    var roots = [16, 25, 36, 49, 64, 81, 100];
    if (kind === 0) {
      var a = randInt(rng, 2, 7);
      var b = randInt(rng, 2, 7);
      var sq = (a + b) * (a + b);
      var divs = [];
      var i;
      for (i = 2; i <= 12; i++) if (sq % i === 0) divs.push(i);
      if (!divs.length) divs.push(a + b);
      var c = pickOne(rng, divs);
      var d = randInt(rng, 2, 5);
      var e = randInt(rng, 2, Math.max(2, Math.min(9, Math.floor(sq / c / d))));
      tree = minus(divide(power(plus(a, b), 2), c), times(d, e));
      trap = Math.round((a * a + b * b) / c - d * e);
    } else if (kind === 1) {
      var x = randInt(rng, 3, 5);
      var y = randInt(rng, 2, 6);
      var rv = pickOne(rng, roots);
      tree = plus(minus(power(x, 3), power(y, 2)), rootOf(rv));
      trap = x * 3 - y * 2 + Math.sqrt(rv);
    } else {
      var m = randInt(rng, 3, 8);
      var n = randInt(rng, 1, m * m - 1);
      var t = randInt(rng, 2, 5);
      var u = t * randInt(rng, 2, 7);
      tree = plus(times(2, minus(power(m, 2), n)), divide(u, t));
      trap = 2 * m * m - n + u / t;
    }
    var ans = value(tree);
    return arith(tree, [trap, ans + 3, ans - 6],
      "Parentheses, then exponents/roots, then × and ÷ left to right, then + and " + MINUS + ". " + text(tree) + " = " + fmtInt(ans) + ".",
      { neg: ans < 0 });
  }

  function genEval(rng) {
    var v = pickOne(rng, ["n", "x", "y", "a", "k"]);
    var n = randInt(rng, 2, 12);
    var a = randInt(rng, 2, 9);
    var b = randInt(rng, 1, 20);
    var sub = rng() < 0.5 && a * n > b;
    var tree = sub ? minus(coef(a, v), b) : plus(coef(a, v), b);
    var vars = {};
    vars[v] = n;
    var ans = value(tree, vars);
    var glued = Number(String(a) + String(n));
    var item = arith(tree, [sub ? glued - b : glued + b, sub ? a + n - b : a + n + b, sub ? a * n + b : a * n - b],
      a + v + " means " + a + " × " + v + ". " + a + " × " + n + " = " + a * n + ", then " + a * n + (sub ? " " + MINUS + " " : " + ") + b + " = " + ans + ".",
      { vars: vars });
    item.prompt = "If " + v + " = " + n + ", what is " + item.spec.text + "?";
    return item;
  }

  function genEvalTwo(rng) {
    var a = randInt(rng, 2, 9);
    var b = randInt(rng, 2, 9);
    var p = randInt(rng, 2, 6);
    var kind = randInt(rng, 0, 3);
    var tree;
    var how;
    if (kind === 0) {
      tree = plus(coef(p, "a"), power("b", 2));
      how = p + " × " + a + " = " + p * a + " and " + b + "² = " + b * b + ".";
    } else if (kind === 1) {
      tree = coef(p, plus("a", "b"));
      how = a + " + " + b + " = " + (a + b) + ", then × " + p + ".";
    } else if (kind === 2) {
      tree = plus(coef("a", "b"), p);
      how = "ab means a × b: " + a + " × " + b + " = " + a * b + ".";
    } else {
      tree = minus(power("a", 2), coef(p, "b"));
      how = a + "² = " + a * a + " and " + p + " × " + b + " = " + p * b + ".";
    }
    var vars = { a: a, b: b };
    var ans = value(tree, vars);
    var item = arith(tree, [ans + 1, ans - 2, ans + 10, a + b + p],
      how + " The answer is " + fmtInt(ans) + ".", { vars: vars, neg: ans < 0 });
    item.prompt = "If a = " + a + " and b = " + b + ", what is " + item.spec.text + "?";
    return item;
  }

  function genEvalNeg(rng) {
    var kind = randInt(rng, 0, 2);
    var tree;
    var vars;
    var v;
    if (kind === 0) {
      v = "x";
      var n = -randInt(rng, 1, 9);
      var a = randInt(rng, 2, 7);
      var b = randInt(rng, 1, 25);
      tree = plus(coef(a, v), b);
      vars = { x: n };
    } else if (kind === 1) {
      v = "n";
      var m = randInt(rng, 2, 9);
      var p = randInt(rng, 2, 6);
      tree = minus(power(v, 2), coef(p, v));
      vars = { n: m };
    } else {
      v = "y";
      var y = -randInt(rng, 2, 8);
      var q = randInt(rng, 2, 18);
      tree = minus(q, coef(randInt(rng, 2, 6), v));
      vars = { y: y };
    }
    var ans = value(tree, vars);
    var item = arith(tree, [-ans, ans + 2, ans - 2, ans + 10],
      "Substitute " + fmtInt(vars[v]) + " for " + v + " and track signs carefully. The answer is " + fmtInt(ans) + ".",
      { vars: vars, neg: true });
    item.prompt = "If " + v + " = " + fmtInt(vars[v]) + ", what is " + item.spec.text + "?";
    return item;
  }

  /* ---------- negative integers ---------- */

  function negNote(ans) {
    return " The answer is " + fmtInt(ans) + ".";
  }

  function genNegIntro(rng) {
    var a = randInt(rng, -12, 10);
    var b = randInt(rng, 2, 18);
    var tree;
    if (a >= 0) {
      a = randInt(rng, 1, 12);
      b = randInt(rng, a + 1, a + 12);
      tree = minus(a, b);
    } else {
      tree = rng() < 0.5 ? plus(a, b) : minus(a, randInt(rng, 1, 12));
    }
    var ans = value(tree);
    return arith(tree, [-ans, ans + 2, ans - 2],
      "Picture a number line: adding moves right, subtracting moves left." + negNote(ans), { neg: true });
  }

  function genNegAddSub(rng) {
    var kind = randInt(rng, 0, 3);
    var a = randInt(rng, 2, 18);
    var b = randInt(rng, 2, 18);
    var tree;
    if (kind === 0) tree = plus(-a, -b);
    else if (kind === 1) tree = minus(-a, b);
    else if (kind === 2) tree = minus(a, a + b);
    else tree = plus(-(a + b), a);
    var ans = value(tree);
    return arith(tree, [-ans, ans + 2 * Math.min(a, b), ans - 1],
      "Two negatives add up to a larger negative; subtracting moves left." + negNote(ans), { neg: true });
  }

  function genNegHarder(rng) {
    var kind = randInt(rng, 0, 2);
    var a = randInt(rng, 2, 15);
    var b = randInt(rng, 2, 18);
    var c = randInt(rng, 2, 15);
    var tree;
    var hint;
    if (kind === 0) {
      tree = minus(-a, -b);
      hint = "Subtracting a negative is adding: " + MINUS + a + " + " + b + ".";
    } else if (kind === 1) {
      tree = plus(a, -(a + b));
      hint = "Adding a negative is subtracting.";
    } else {
      tree = minus(plus(-a, b), c);
      hint = "Work left to right.";
    }
    var ans = value(tree);
    return arith(tree, [-ans, ans + 2, ans - 2],
      hint + negNote(ans), { neg: true });
  }

  function genNegMul(rng) {
    var kind = randInt(rng, 0, 2);
    var a = randInt(rng, 2, 11);
    var b = randInt(rng, 2, 11);
    var tree;
    if (kind === 0) tree = times(-a, b);
    else if (kind === 1) tree = times(-a, -b);
    else tree = plus(-randInt(rng, 2, 15), times(a, -b));
    var ans = value(tree);
    return arith(tree, [-ans, ans + a, ans - b],
      "Negative × positive = negative; negative × negative = positive. Multiply before adding." + negNote(ans),
      { neg: true });
  }

  /* ---------- fractions, decimals, percentages, ratios ---------- */

  function genFracAdd(dLo, dHi) {
    return function (rng) {
      var d = randInt(rng, dLo, dHi);
      var a = randInt(rng, 1, d - 2);
      var b = randInt(rng, 1, d - 1 - a);
      var n = a + b;
      var g = gcd(n, d);
      return {
        spec: { op: "fracAdd", a: a, b: b, d: d, text: a + "/" + d + " + " + b + "/" + d },
        prompt: a + "/" + d + " + " + b + "/" + d,
        explain: "Add numerators and keep denominator: " + a + " + " + b + " = " + n +
          ", giving " + fmtFrac(n, d) + "." + (g > 1 ? " Simplified: " + fmtFrac(n / g, d / g) + "." : "")
      };
    };
  }

  function genFracSub(dLo, dHi) {
    return function (rng) {
      var d = randInt(rng, dLo, dHi);
      var a = randInt(rng, 2, d - 1);
      var b = randInt(rng, 1, a - 1);
      var n = a - b;
      return {
        spec: { op: "fracSub", a: a, b: b, d: d, text: a + "/" + d + " " + MINUS + " " + b + "/" + d },
        prompt: a + "/" + d + " " + MINUS + " " + b + "/" + d,
        explain: "Subtract numerators and keep denominator: " + fmtFrac(n, d) + "."
      };
    };
  }

  function genFracOf(dLo, dHi, kLo, kHi) {
    return function (rng) {
      var d;
      var n;
      do {
        d = randInt(rng, dLo, dHi);
        n = randInt(rng, 1, d - 1);
      } while (gcd(n, d) !== 1);
      var k = randInt(rng, kLo, kHi);
      var whole = d * k;
      var ans = n * k;
      var t = n + "/" + d + " of " + whole;
      return {
        spec: { op: "fracOf", n: n, d: d, whole: whole, text: t },
        prompt: "What is " + t + "?",
        explain: whole + " ÷ " + d + " = " + k + ", and " + n + " × " + k + " = " + ans + ".",
        traps: [k, whole - ans, ans + k]
      };
    };
  }

  function compareItem(l, r, why) {
    var spec = { op: "compare", l: l, r: r };
    var ans = solve(spec);
    return {
      spec: spec,
      prompt: "Compare " + fmtFrac(l[0], l[1]) + " and " + fmtFrac(r[0], r[1]) + ". Which is true?",
      explain: why + " So " + ans + "."
    };
  }

  function genCompareRelated(rng) {
    var d1 = randInt(rng, 2, 6);
    var m = randInt(rng, 2, 3);
    var d2 = d1 * m;
    var n1 = randInt(rng, 1, d1 - 1);
    var n2 = rng() < 0.2 ? n1 * m : randInt(rng, 1, d2 - 1);
    var why = n1 + "/" + d1 + " = " + n1 * m + "/" + d2 + ".";
    return rng() < 0.5 ? compareItem([n1, d1], [n2, d2], why) : compareItem([n2, d2], [n1, d1], why);
  }

  function genCompareUnlike(rng) {
    var d1, d2, n1, n2;
    do {
      d1 = randInt(rng, 3, 12);
      d2 = randInt(rng, 3, 12);
      n1 = randInt(rng, 1, d1 - 1);
      n2 = randInt(rng, 1, d2 - 1);
    } while (d1 === d2 || d1 % d2 === 0 || d2 % d1 === 0 || gcd(n1, d1) !== 1 || gcd(n2, d2) !== 1 || lcm(d1, d2) > 72);
    var L = lcm(d1, d2);
    var why = "Using " + L + "ths: " + n1 + "/" + d1 + " = " + n1 * L / d1 + "/" + L + ", " + n2 + "/" + d2 + " = " + n2 * L / d2 + "/" + L + ".";
    return compareItem([n1, d1], [n2, d2], why);
  }

  function genCompareNeg(rng) {
    var a, b;
    do {
      a = randInt(rng, -25, 12);
      b = randInt(rng, -25, 12);
    } while (a === b || (a >= 0 && b >= 0));
    return compareItem([a, 1], [b, 1], "On a number line, the number further right is greater.");
  }

  var FAMILIES = [[2, 3, 4, 6, 8, 12], [2, 4, 5, 10, 20], [3, 6, 9, 18], [2, 3, 6, 9, 18], [2, 4, 8, 16]];

  function genExtreme(want) {
    return function (rng) {
      var fam = pickOne(rng, FAMILIES);
      var L = fam.reduce(lcm, 1);
      var list = [];
      var seen = {};
      var tries = 0;
      while (list.length < 4 && tries < 200) {
        tries += 1;
        var d = pickOne(rng, fam);
        var n = randInt(rng, 1, d - 1);
        if (gcd(n, d) !== 1) continue;
        var key = n * L / d;
        if (seen[key]) continue;
        seen[key] = true;
        list.push([n, d]);
      }
      var spec = { op: "extreme", want: want, list: list };
      var shown = list.map(function (f) { return fmtFrac(f[0], f[1]); });
      var ans = solve(spec);
      return {
        spec: spec,
        prompt: "Which fraction is the " + want + ": " + shown.slice(0, 3).join(", ") + ", or " + shown[3] + "?",
        explain: "In " + L + "ths: " + list.map(function (f) { return fmtFrac(f[0], f[1]) + " = " + f[0] * L / f[1] + "/" + L; }).join(", ") +
          ". The " + want + " is " + ans + "."
      };
    };
  }

  function genDecimals(rng) {
    var kind = randInt(rng, 0, 2);
    var aH, bH, ansH, prompt, explain, traps;
    if (kind === 0) {
      aH = randInt(rng, 11, 99) * 5;
      bH = randInt(rng, 11, 99) * 5;
      ansH = aH + bH;
      prompt = "Calculate: " + fmtDec(aH / 100) + " + " + fmtDec(bH / 100);
      explain = "Line up the decimal points: " + fmtDec(aH / 100) + " + " + fmtDec(bH / 100) + " = " + fmtDec(ansH / 100) + ".";
      traps = [ansH + 100, ansH - 10, ansH + 50];
    } else if (kind === 1) {
      aH = randInt(rng, 55, 199) * 5;
      bH = randInt(rng, 11, Math.min(89, Math.floor(aH / 5) - 5)) * 5;
      ansH = aH - bH;
      prompt = "Calculate: " + fmtDec(aH / 100) + " " + MINUS + " " + fmtDec(bH / 100);
      explain = "Line up the decimal points: " + fmtDec(aH / 100) + " " + MINUS + " " + fmtDec(bH / 100) + " = " + fmtDec(ansH / 100) + ".";
      traps = [ansH + 100, ansH - 10, ansH + 50];
    } else {
      var dTenths = randInt(rng, 11, 49);
      if (dTenths % 10 === 0) dTenths += 3;
      var mult = randInt(rng, 2, 9);
      ansH = dTenths * mult * 10;
      prompt = "Calculate: " + fmtDec(dTenths / 10) + " × " + mult;
      explain = dTenths + " × " + mult + " = " + (dTenths * mult) + ", then shift one decimal place: " + fmtDec(ansH / 100) + ".";
      traps = [ansH + 100, ansH - 100, ansH + 10];
    }
    return {
      spec: { op: "dec", ansHundredths: ansH },
      prompt: prompt,
      explain: explain,
      traps: traps
    };
  }

  function genPercentOf(rng) {
    var pcts = [10, 15, 20, 25, 30, 40, 50, 60, 75, 80];
    var pct = pickOne(rng, pcts);
    var g = gcd(pct, 100);
    var step = 100 / g;
    var whole = step * randInt(rng, 2, 12);
    var ans = whole * pct / 100;
    return {
      spec: { op: "pctOf", pct: pct, whole: whole },
      prompt: "What is " + pct + "% of " + whole + "?",
      explain: pct + "% = " + pct + "/100. (" + pct + " × " + whole + ") ÷ 100 = " + ans + ".",
      traps: [ans + step, Math.max(1, ans - step), whole - ans, pct]
    };
  }

  function genPercentDiscount(rng) {
    var pct = pickOne(rng, [10, 20, 25, 30, 40, 50]);
    var g = gcd(pct, 100);
    var step = 100 / g;
    var price = step * randInt(rng, 2, 10);
    var off = price * pct / 100;
    var sale = price - off;
    var item = pickOne(rng, ["jacket", "backpack", "book set", "bike helmet", "board game"]);
    return {
      spec: { op: "pctDiscount", pct: pct, price: price },
      prompt: "A " + item + " costs $" + price + " and is " + pct + "% off. What is the sale price in dollars?",
      explain: pct + "% of $" + price + " is $" + off + ". $" + price + " " + MINUS + " $" + off + " = " + sale + " dollars.",
      traps: [off, price + off, sale + 5, Math.max(1, sale - 5)]
    };
  }

  function genPercentReverse(rng) {
    var pct = pickOne(rng, [10, 20, 25, 50, 75]);
    var g = gcd(pct, 100);
    var whole = (100 / g) * randInt(rng, 2, 12);
    var part = whole * pct / 100;
    return {
      spec: { op: "pctReverse", pct: pct, part: part },
      prompt: pct + "% of what number is " + part + "?",
      explain: part + " ÷ (" + pct + "/100) = " + part + " × 100 ÷ " + pct + " = " + whole + ".",
      traps: [Math.round(part * pct / 100), whole + 10, Math.max(1, whole - 10), part * 2]
    };
  }

  function genRatio(rng) {
    var a, b;
    do {
      a = randInt(rng, 1, 9);
      b = randInt(rng, 2, 9);
    } while (a === b || gcd(a, b) !== 1);
    var k = randInt(rng, 2, 9);
    var gap = rng() < 0.5 ? 3 : 2;
    var terms = [a, b, a * k, b * k];
    var ans = terms[gap];
    terms[gap] = null;
    var shown = terms.map(function (t) { return t === null ? "x" : String(t); });
    var t = shown[0] + " : " + shown[1] + " = " + shown[2] + " : " + shown[3];
    return {
      spec: { op: "ratio", terms: terms, text: t },
      prompt: t + ". What is x?",
      explain: "Scale both terms by " + k + ", so x = " + ans + ".",
      traps: gap === 3 ? [b + (a * k - a), a * k + b, b * k + 1] : [a + (b * k - b), b * k - a, a * k + 1]
    };
  }

  function genRecipe(rng) {
    var a = randInt(rng, 2, 5);
    var b = randInt(rng, 2, 8);
    if (a === b) b += 1;
    var k = randInt(rng, 2, 7);
    var who = pickOne(rng, NAMES);
    var pair = pickOne(rng, [["red beads", "blue beads"], ["cups of flour", "cups of milk"], ["apples", "pears"]]);
    return story(times(divide(a * k, a), b),
      "For every " + a + " " + pair[0] + ", " + who + " needs " + b + " " + pair[1] + ". With " + a * k + " " + pair[0] + ", how many " + pair[1] + " are needed?",
      a * k + " ÷ " + a + " = " + k + " batches. " + k + " × " + b + " = " + k * b + ".",
      [a * k + (b - a), k + b, k * b + b]);
  }

  function genUnitPrice(rng) {
    var p = randInt(rng, 2, 9);
    var n1 = randInt(rng, 2, 6);
    var n2 = randInt(rng, n1 + 1, 14);
    var thing = pickOne(rng, ["notebooks", "toy cars", "bracelets", "comic books", "plants"]);
    return story(times(divide(n1 * p, n1), n2),
      n1 + " " + thing + " cost $" + n1 * p + ". At the same rate, how many dollars do " + n2 + " " + thing + " cost?",
      "One costs $" + p + ". " + n2 + " × $" + p + " = " + n2 * p + " dollars.",
      [n1 * p + (n2 - n1), n2 * p + p, n1 * p + n2]);
  }

  function genRatioTotal(rng) {
    var a, b;
    do {
      a = randInt(rng, 1, 7);
      b = randInt(rng, 2, 8);
    } while (a === b || gcd(a, b) !== 1);
    var k = randInt(rng, 2, 9);
    var total = (a + b) * k;
    var pair = pickOne(rng, [["cats", "dogs", "animals"], ["red marbles", "blue marbles", "marbles"], ["fiction books", "nonfiction books", "books"]]);
    return story(times(divide(total, plus(a, b)), b),
      "The ratio of " + pair[0] + " to " + pair[1] + " is " + a + " : " + b + ". There are " + total + " " + pair[2] + " total. How many are " + pair[1] + "?",
      a + " + " + b + " = " + (a + b) + " parts. " + total + " ÷ " + (a + b) + " = " + k + " each. " + b + " × " + k + " = " + b * k + ".",
      [a * k, Math.round(total / b), total - b]);
  }

  /* ---------- geometry, angles, volume, Pythagorean ---------- */

  function genPerimeterRect(rng) {
    var l = randInt(rng, 6, 22);
    var w = randInt(rng, 3, l - 1);
    var p = 2 * (l + w);
    return story(times(2, plus(l, w)),
      "A rectangle is " + l + " cm long and " + w + " cm wide. What is its perimeter in cm?",
      "2 × (" + l + " + " + w + ") = " + p + " cm.", [l * w, l + w, 2 * l + w]);
  }

  function genMissingSide(rng) {
    var l = randInt(rng, 6, 22);
    var w = randInt(rng, 3, 18);
    if (w === l) w += 1;
    var p = 2 * (l + w);
    return story(divide(minus(p, times(2, l)), 2),
      "A rectangle has perimeter " + p + " cm and one side " + l + " cm. What is the adjacent side in cm?",
      "(" + p + " " + MINUS + " " + 2 * l + ") ÷ 2 = " + w + " cm.", [p - l, p - 2 * l, w + 2]);
  }

  function genArea(rng) {
    var l = randInt(rng, 6, 19);
    var w = randInt(rng, 3, 14);
    return story(times(l, w),
      "A rectangle is " + l + " m long and " + w + " m wide. What is its area in square m?",
      l + " × " + w + " = " + l * w + " square m.", [2 * (l + w), l + w, l * w + l]);
  }

  function genTriangleArea(rng) {
    var b = randInt(rng, 4, 20);
    var h = randInt(rng, 3, 16);
    if ((b * h) % 2 !== 0) b += 1;
    var area = (b * h) / 2;
    return story(divide(times(b, h), 2),
      "A triangle has base " + b + " cm and height " + h + " cm. What is its area in square cm?",
      "Area = (base × height) ÷ 2 = (" + b + " × " + h + ") ÷ 2 = " + area + ".",
      [b * h, b + h, area + b]);
  }

  function genAreaFromPerimeter(rng) {
    var l = randInt(rng, 6, 16);
    var w = randInt(rng, 3, 14);
    if (w === l) w += 1;
    var p = 2 * (l + w);
    return story(times(l, divide(minus(p, times(2, l)), 2)),
      "A rectangle has perimeter " + p + " cm and length " + l + " cm. What is its area in square cm?",
      "Width = (" + p + " " + MINUS + " " + 2 * l + ") ÷ 2 = " + w + ". Area = " + l + " × " + w + " = " + l * w + ".",
      [p, l * w + w, 2 * l * w]);
  }

  function genSquareAreaPerimeter(rng) {
    var s = randInt(rng, 4, 14);
    return story(times(4, s),
      "A square has area " + s * s + " square cm. What is its perimeter in cm?",
      "Side = " + SQRT + (s * s) + " = " + s + " cm. Perimeter = 4 × " + s + " = " + 4 * s + " cm.",
      [s * s, s * 2, s * 4 + s]);
  }

  function genLShape(rng) {
    var L = randInt(rng, 9, 18);
    var W = randInt(rng, 6, 14);
    var a = randInt(rng, 2, Math.floor(L / 2));
    var b = randInt(rng, 2, Math.floor(W / 2));
    var ans = L * W - a * b;
    return story(minus(times(L, W), times(a, b)),
      "A " + L + " cm by " + W + " cm rectangle has a " + a + " cm by " + b + " cm corner cut out. What area remains, in square cm?",
      L * W + " " + MINUS + " " + a * b + " = " + ans + " square cm.",
      [L * W, 2 * (L + W), L * W - a - b]);
  }

  function genPrismVolume(rng) {
    var l = randInt(rng, 3, 12);
    var w = randInt(rng, 2, 9);
    var h = randInt(rng, 2, 8);
    var v = l * w * h;
    return story(times(times(l, w), h),
      "A rectangular box is " + l + " cm long, " + w + " cm wide, and " + h + " cm tall. What is its volume in cubic cm?",
      "Volume = l × w × h = " + l + " × " + w + " × " + h + " = " + v + ".",
      [2 * (l * w + l * h + w * h), l + w + h, l * w + h]);
  }

  function genAngles(rng) {
    var kind = randInt(rng, 0, 3);
    if (kind === 0) {
      var a = randInt(rng, 22, 110);
      var b = randInt(rng, 22, 140 - a);
      var ans = 180 - a - b;
      return {
        spec: { op: "angle", ans: ans },
        prompt: "Two angles of a triangle measure " + a + "° and " + b + "°. How many degrees is the third angle?",
        explain: "Triangle angles sum to 180°: 180 " + MINUS + " " + a + " " + MINUS + " " + b + " = " + ans + ".",
        traps: [90 - Math.min(a, 80), 360 - a - b, a + b, ans + 10]
      };
    }
    if (kind === 1) {
      var c = randInt(rng, 18, 72);
      var comp = 90 - c;
      return {
        spec: { op: "angle", ans: comp },
        prompt: "Two angles are complementary (sum to 90°). One is " + c + "°. How many degrees is the other?",
        explain: "90 " + MINUS + " " + c + " = " + comp + ".",
        traps: [180 - c, comp + 10, Math.max(1, comp - 10), c]
      };
    }
    if (kind === 2) {
      var s = randInt(rng, 35, 145);
      var supp = 180 - s;
      return {
        spec: { op: "angle", ans: supp },
        prompt: "Two angles form a straight line (180°). One is " + s + "°. How many degrees is the other?",
        explain: "180 " + MINUS + " " + s + " = " + supp + ".",
        traps: [360 - s, supp + 10, Math.max(1, supp - 10), s]
      };
    }
    var k1 = randInt(rng, 1, 3);
    var k2 = randInt(rng, 2, 4);
    var k3 = randInt(rng, 1, 3);
    var sumK = k1 + k2 + k3;
    while (180 % sumK !== 0) { k3 += 1; sumK = k1 + k2 + k3; }
    var x = 180 / sumK;
    return {
      spec: { op: "angle", ans: x },
      prompt: "A triangle's angles are " + k1 + "x, " + k2 + "x, and " + k3 + "x degrees. What is x?",
      explain: sumK + "x = 180, so x = 180 ÷ " + sumK + " = " + x + ".",
      traps: [x * k2, 360 / sumK, x + 5, Math.max(1, x - 5)]
    };
  }

  function genPyth(rng) {
    var triples = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20]];
    var t = pickOne(rng, triples);
    var hyp = rng() < 0.6;
    if (hyp) {
      return {
        spec: { op: "pyth", a: t[0], b: t[1], c: t[2], hyp: true },
        prompt: "A right triangle has legs " + t[0] + " and " + t[1] + ". How long is the hypotenuse?",
        explain: t[0] + "² + " + t[1] + "² = " + (t[0] * t[0] + t[1] * t[1]) + " = " + t[2] + "², so the hypotenuse is " + t[2] + ".",
        traps: [t[0] + t[1], t[2] + 1, t[2] - 1, t[2] + 2]
      };
    }
    return {
      spec: { op: "pyth", a: t[0], b: t[1], c: t[2], hyp: false },
      prompt: "A right triangle has hypotenuse " + t[2] + " and one leg " + t[0] + ". How long is the other leg?",
      explain: t[2] + "² " + MINUS + " " + t[0] + "² = " + (t[2] * t[2] - t[0] * t[0]) + " = " + t[1] + "², so the other leg is " + t[1] + ".",
      traps: [t[2] - t[0], t[1] + 1, t[1] - 1, t[1] + 2]
    };
  }

  /* ---------- sequences, slope, rate, logic, multi-step word problems ---------- */

  function genSequence(rng) {
    var kind = randInt(rng, 0, 2);
    var seq, next, prompt, explain, traps;
    if (kind === 0) {
      var start = randInt(rng, 2, 25);
      var diff = randInt(rng, 3, 12);
      seq = [start, start + diff, start + 2 * diff, start + 3 * diff];
      next = start + 4 * diff;
      prompt = "What comes next in the sequence: " + seq.join(", ") + ", __?";
      explain = "Each term adds " + diff + ": " + seq[3] + " + " + diff + " = " + next + ".";
      traps = [next + diff, next - 1, next + 2];
    } else if (kind === 1) {
      var s = randInt(rng, 2, 5);
      var r = pickOne(rng, [2, 3]);
      seq = [s, s * r, s * r * r, s * r * r * r];
      next = seq[3] * r;
      prompt = "What comes next in the sequence: " + seq.join(", ") + ", __?";
      explain = "Each term multiplies by " + r + ": " + seq[3] + " × " + r + " = " + next + ".";
      traps = [seq[3] + (seq[3] - seq[2]), next - seq[2], next + r];
    } else {
      var k = randInt(rng, 1, 7);
      seq = [k * k, (k + 1) * (k + 1), (k + 2) * (k + 2), (k + 3) * (k + 3)];
      next = (k + 4) * (k + 4);
      prompt = "What comes next in the sequence: " + seq.join(", ") + ", __?";
      explain = "These are consecutive perfect squares, ending with " + (k + 4) + "² = " + next + ".";
      traps = [seq[3] + (seq[3] - seq[2]), next - 1, next + 2];
    }
    return { spec: { op: "seq", next: next }, prompt: prompt, explain: explain, traps: traps };
  }

  function genSlope(rng) {
    var m = pickOne(rng, [-4, -3, -2, -1, 1, 2, 3, 4, 5]);
    var x1 = randInt(rng, -4, 4);
    var dx = randInt(rng, 2, 6);
    var x2 = x1 + dx;
    var y1 = randInt(rng, -6, 8);
    var y2 = y1 + m * dx;
    return {
      spec: { op: "slope", x1: x1, y1: y1, x2: x2, y2: y2, neg: true },
      prompt: "Find the slope of the line through (" + fmtInt(x1) + ", " + fmtInt(y1) + ") and (" + fmtInt(x2) + ", " + fmtInt(y2) + ").",
      explain: "Slope = (" + fmtInt(y2) + " " + MINUS + " " + fmtInt(y1) + ") ÷ (" + fmtInt(x2) + " " + MINUS + " " + fmtInt(x1) + ") = " + fmtInt(m) + ".",
      traps: [-m, m + 1, m - 1, m + 2]
    };
  }

  function genSumDiff(rng) {
    var small = randInt(rng, 6, 35);
    var big = small + randInt(rng, 4, 24);
    var sum = big + small;
    var diff = big - small;
    var want = rng() < 0.5 ? "larger" : "smaller";
    var ans = want === "larger" ? big : small;
    return {
      spec: { op: "sumDiff", sum: sum, diff: diff, want: want },
      prompt: "Two numbers have a sum of " + sum + " and a difference of " + diff + ". What is the " + want + " number?",
      explain: "The numbers are " + big + " and " + small + " (" + big + " + " + small + " = " + sum + ", " + big + " " + MINUS + " " + small + " = " + diff + "). The " + want + " is " + ans + ".",
      traps: [want === "larger" ? small : big, Math.floor(sum / 2), ans + 2]
    };
  }

  function genRate(rng) {
    var r = randInt(rng, 25, 70);
    var t = randInt(rng, 2, 7);
    var d = r * t;
    return story(times(r, t),
      "A train travels at " + r + " miles per hour for " + t + " hours. How many miles does it travel?",
      "Distance = rate × time = " + r + " × " + t + " = " + d + " miles.",
      [r + t, d + r, d - t]);
  }

  function genTrays(rng) {
    var t = randInt(rng, 3, 9);
    var c = randInt(rng, 12, 30);
    var e = randInt(rng, 10, t * c - 10);
    var who = pickOne(rng, NAMES);
    var left = t * c - e;
    return story(minus(times(t, c), e),
      who + " baked " + t + " trays of " + c + " cookies. The class ate " + e + " of them. How many cookies are left?",
      t + " × " + c + " = " + t * c + ". " + t * c + " " + MINUS + " " + e + " = " + left + ".",
      [t * c, t * c + e, left + 10]);
  }

  function genShare(rng) {
    var b, m, k, tries = 0;
    do {
      b = randInt(rng, 2, 9);
      m = randInt(rng, 6, 30);
      k = randInt(rng, 2, 9);
      tries += 1;
    } while (((b * m) % k !== 0 || b * m / k < 2 || k === b) && tries < 300);
    if ((b * m) % k !== 0) k = b;
    var who = pickOne(rng, NAMES);
    var each = b * m / k;
    return story(divide(times(b, m), k),
      who + " has " + b + " bags of " + m + " marbles and shares them equally among " + k + " friends. How many marbles does each get?",
      b + " × " + m + " = " + b * m + ". " + b * m + " ÷ " + k + " = " + each + ".",
      [b * m, b * m - k, each + 1]);
  }

  function genDollarsChange(rng) {
    var n = randInt(rng, 2, 6);
    var p = randInt(rng, 2, 9);
    var q = randInt(rng, 1, 8);
    var spent = n * p + q;
    var bill = spent < 20 ? 20 : spent < 50 ? 50 : 100;
    var who = pickOne(rng, NAMES);
    return story(minus(bill, plus(times(n, p), q)),
      who + " buys " + n + " notebooks for $" + p + " each and a pen for $" + q + ", paying with a $" + bill + " bill. How many dollars of change?",
      "Spent $" + spent + ". $" + bill + " " + MINUS + " $" + spent + " = " + (bill - spent) + " dollars.",
      [bill - n * p, spent, bill - spent + p]);
  }

  function genCupcakes(rng) {
    var d = pickOne(rng, [3, 4, 5, 6, 8]);
    var n;
    do { n = randInt(rng, 1, d - 1); } while (gcd(n, d) !== 1);
    var kids = randInt(rng, 2, 6);
    var unit = lcm(d, kids);
    var total = unit * randInt(rng, 1, 3);
    while ((total - total * n / d) % kids !== 0) total += unit;
    var choc = total * n / d;
    var each = (total - choc) / kids;
    return story(divide(minus(total, divide(times(total, n), d)), kids),
      "There are " + total + " cupcakes. " + n + "/" + d + " are chocolate. The rest are shared equally by " + kids + " kids. How many does each kid get?",
      choc + " are chocolate, leaving " + (total - choc) + ". Divided by " + kids + " = " + each + ".",
      [Math.round(choc / kids), Math.round(total / kids), total - choc]);
  }

  function genBuses(rng) {
    var cap = 48, classes = 4, per = 24, total = 96, tries;
    for (tries = 0; tries < 200; tries++) {
      var c = pickOne(rng, [20, 24, 30, 36, 40, 48]);
      var k = randInt(rng, 3, 9);
      var p = randInt(rng, 18, 30);
      if ((k * p) % c === 0 && k * p / c >= 3) {
        cap = c; classes = k; per = p; total = k * p;
        break;
      }
    }
    return story(divide(times(classes, per), cap),
      "A school has " + classes + " classes of " + per + " students. Every bus holds " + cap + " students and all buses are full. How many buses?",
      classes + " × " + per + " = " + total + ". " + total + " ÷ " + cap + " = " + total / cap + ".",
      [total, total / cap + 1, classes]);
  }

  /* Every level 1–10 is pre-algebra and above! */
  var LEVELS = {
    1: [genOneStep, genTwoStep(2, 10, 6, 15, false), genNegIntro, genParens, genDistributiveEval, genSquaresAndRoots, genPerimeterRect, genMissingSide, genSequence, genFracOf(2, 6, 2, 8)],
    2: [genTwoStep(2, 12, 8, 20, false), genNegIntro, genNegAddSub, genDistEq(5, 10, 8, false), genParens, genSquaresAndRoots, genDecimals, genPercentOf, genAngles, genArea],
    3: [genTwoStep(2, 12, 9, 25, true), genNegAddSub, genNegMul, genFracAdd(5, 12), genFracSub(4, 12), genDecimals, genPercentOf, genPercentDiscount, genRatio, genAngles, genTriangleArea, genSequence],
    4: [genDivEq, genDistEq(6, 12, 9, false), genEval, genExpOps, genNegHarder, genPercentDiscount, genPercentReverse, genCompareRelated, genRatioTotal, genLShape, genAngles, genSquaresAndRoots],
    5: [genNestedEq, genBothSides(false), genEvalTwo, genExpOps, genNegMul, genDecimals, genPercentReverse, genCupcakes, genRecipe, genUnitPrice, genAngles, genSumDiff],
    6: [genBothSides(false), genDistEq(8, 15, 10, true), genEvalNeg, genExpOpsHard, genNegHarder, genCompareUnlike, genExtreme("greatest"), genPercentDiscount, genRatioTotal, genAreaFromPerimeter, genSquareAreaPerimeter, genSequence],
    7: [genTwoStep(-8, 15, 12, 35, true), genDistBothSides, genNestedEq, genNegMul, genPercentReverse, genUnitPrice, genTrays, genShare, genDollarsChange, genRate, genTriangleArea, genPrismVolume],
    8: [genBothSides(true), genDistBothSides, genQuadPos, genSlope, genEvalNeg, genExpOpsHard, genCompareNeg, genRatio, genRate, genPrismVolume, genAngles, genSequence],
    9: [genBothSides(true), genDistBothSides, genQuadPos, genSlope, genPyth, genExpOpsHard, genSumDiff, genExtreme("least"), genAreaFromPerimeter, genBuses, genCupcakes, genPercentDiscount],
    10: [genDistBothSides, genBothSides(true), genQuadPos, genSlope, genPyth, genExpOpsHard, genEvalNeg, genNegMul, genRatioTotal, genPrismVolume, genLShape, genSumDiff, genPercentReverse]
  };

  function specFor(level, rng) {
    var list = LEVELS[level];
    return list[Math.floor(rng() * list.length)](rng);
  }

  function hash(textValue) {
    var h = 5381;
    var i;
    for (i = 0; i < textValue.length; i++) h = ((h << 5) + h + textValue.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function mathId(level, prompt) {
    var flat = String(prompt).replace(/\s+/g, "");
    if (flat.length <= 40) return "math-" + level + "-" + flat;
    return "math-" + level + "-w" + hash(flat);
  }

  function speakable(prompt) {
    return String(prompt)
      .replace(/__ R __/g, "what, remainder what")
      .replace(/__/g, "blank")
      .replace(/\u221A/g, "square root of ")
      .replace(/(^|[\s(:])\u2212(?=[\d$])/g, "$1negative ")
      .replace(/\u2212/g, " minus ")
      .replace(/×/g, " times ")
      .replace(/÷/g, " divided by ")
      .replace(/\u00B2/g, " squared")
      .replace(/\u00B3/g, " cubed")
      .replace(/°/g, " degrees")
      .replace(/ : /g, " to ")
      .replace(/([\da-z])\/(\d)/g, "$1 over $2")
      .replace(/(\d)([a-z])\b/g, "$1 $2")
      .replace(/\s+/g, " ")
      .trim();
  }

  function blocked(avoid, prompt, id) {
    if (!avoid) return false;
    if (prompt && avoid[prompt] === true) return true;
    if (id && avoid[id] === true) return true;
    return false;
  }

  function isPrevious(avoid, prompt, id) {
    var last = avoid && avoid._last;
    if (!last) return false;
    var i;
    for (i = 0; i < last.length; i++) {
      if (last[i] && (last[i] === prompt || last[i] === id)) return true;
    }
    return false;
  }

  function generateMath(level, rng, avoid) {
    level = Math.round(Number(level) || 1);
    if (level < 1) level = 1;
    if (level > 10) level = 10;
    avoid = avoid || {};
    rng = rng || Math.random;
    var built = null;
    var spare = null;
    var tries = 0;
    while (tries < 80) {
      tries += 1;
      var candidate = specFor(level, rng);
      var id = mathId(level, candidate.prompt);
      if (!blocked(avoid, candidate.prompt, id)) {
        built = candidate;
        break;
      }
      if (!isPrevious(avoid, candidate.prompt, id)) spare = candidate;
    }
    if (!built) built = spare || specFor(level, rng);
    var answer = solve(built.spec);
    while (answer === null && tries < 200) {
      tries += 1;
      built = specFor(level, rng);
      answer = solve(built.spec);
    }
    return {
      id: mathId(level, built.prompt),
      subject: "math",
      level: level,
      prompt: built.prompt,
      choices: shuffle(choicesFor(rng, built, answer), rng),
      answer: answer,
      explain: built.explain,
      spec: built.spec,
      speak: speakable(built.prompt),
      speakLang: "en-US"
    };
  }

  root.QMath = { generateMath: generateMath, solve: solve, show: text, speakable: speakable, LEVEL_KINDS: LEVELS };
  if (typeof module !== "undefined" && module.exports) module.exports = root.QMath;
})(typeof globalThis !== "undefined" ? globalThis : this);
