/* Procedural math, levels 1–10, from late 2nd grade through pre-algebra.
   Every item keeps a spec so a checker can recompute the answer.
   Expression and equation prompts are printed from the same tree the
   answer is solved from. No DOM. */
(function (root) {
  var shuffle = root.QShuffle;
  if (!shuffle && typeof require === "function") shuffle = require("./shuffle.js");

  var MINUS = "\u2212";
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

  function fmtMoney(cents) {
    var c = Math.round(cents);
    var sign = c < 0 ? MINUS : "";
    c = Math.abs(c);
    var r = c % 100;
    return sign + "$" + Math.floor(c / 100) + "." + (r < 10 ? "0" : "") + r;
  }

  function fmtDollars(cents) {
    return cents % 100 === 0 ? "$" + cents / 100 : fmtMoney(cents);
  }

  function fmtRem(q, r) {
    return q + " R " + r;
  }

  function fmtFrac(n, d) {
    return d === 1 ? fmtInt(n) : n + "/" + d;
  }

  function plural(n, one, many) {
    return n + " " + (n === 1 ? one : many);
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

  /* 4n, 2(x + 4): a number written right against what it multiplies. */
  function coef(l, r) {
    if (l === 1) return wrap(r);
    var node = op("*", l, r);
    node.implicit = true;
    return node;
  }

  /* x/3 rather than x ÷ 3. */
  function slash(l, r) {
    var node = op("/", l, r);
    node.slash = true;
    return node;
  }

  function addConst(tree, n) {
    if (n === 0) return wrap(tree);
    return n > 0 ? plus(tree, n) : minus(tree, -n);
  }

  /* Parentheses come from precedence, so the printed text always means
     the tree under the usual order of operations. A negative number is
     wrapped unless it opens the expression. */
  function show(node, lead) {
    if (node.k === "n") {
      var s = fmtInt(node.v);
      return node.v < 0 && !lead ? "(" + s + ")" : s;
    }
    if (node.k === "v") return node.name;
    var p = PREC[node.o];
    var leftParen = node.l.k === "o" && PREC[node.l.o] < p;
    if (node.o === "^" && (node.l.k === "o" || (node.l.k === "n" && node.l.v < 0))) leftParen = true;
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

  /* strict: every division must come out even. */
  function evalTree(node, vars, strict) {
    if (node.k === "n") return node.v;
    if (node.k === "v") return vars && vars[node.name] !== undefined ? vars[node.name] : NaN;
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

  /* Linear in the unknown: read the slope from two points, then check
     the whole-number answer exactly. */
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
      return spec.unit === "money" ? fmtMoney(v) : fmtInt(v);
    }
    if (spec.op === "eq") {
      v = solveEq(spec);
      return v === null ? null : fmtInt(v);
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

  /* Exactly one of the four is true. Flipping the sides of a true < or >
     makes it false; for = the flip uses > instead. */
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
    var n = parseAnswer(answer);
    if (spec.unit === "money") return moneyChoices(rng, Math.round(n * 100), built.traps);
    return intChoices(rng, n, built.traps, !!spec.neg || n < 0);
  }

  /* ---------- builders ---------- */

  function digits(n) {
    return String(Math.abs(n)).split("").reverse().map(Number);
  }

  function carries(a, b) {
    var x = digits(a);
    var y = digits(b);
    var carry = 0;
    var count = 0;
    var i;
    for (i = 0; i < Math.max(x.length, y.length); i++) {
      carry = (x[i] || 0) + (y[i] || 0) + carry >= 10 ? 1 : 0;
      count += carry;
    }
    return count;
  }

  function borrows(a, b) {
    var x = digits(a);
    var y = digits(b);
    var owe = 0;
    var count = 0;
    var i;
    for (i = 0; i < x.length; i++) {
      owe = (x[i] || 0) - owe < (y[i] || 0) ? 1 : 0;
      count += owe;
    }
    return count;
  }

  /* Adding each column with no carry. */
  function noCarrySum(a, b) {
    var x = digits(a);
    var y = digits(b);
    var top = Math.max(x.length, y.length) - 1;
    var out = (x[top] || 0) + (y[top] || 0);
    var i;
    for (i = top - 1; i >= 0; i--) out = out * 10 + ((x[i] || 0) + (y[i] || 0)) % 10;
    return out;
  }

  /* Smaller digit from bigger in each column, the classic borrowing slip. */
  function noBorrowDiff(a, b) {
    var x = digits(a);
    var y = digits(b);
    var out = 0;
    var i;
    for (i = x.length - 1; i >= 0; i--) out = out * 10 + Math.abs((x[i] || 0) - (y[i] || 0));
    return out;
  }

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

  function equation(v, left, right, explain, traps, ask) {
    left = wrap(left);
    right = wrap(right);
    var t = text(left) + " = " + text(right);
    var prompt = ask === false ? t : "Solve for " + v + ": " + t;
    return {
      spec: { op: "eq", v: v, left: left, right: right, text: t },
      prompt: prompt,
      explain: explain,
      traps: traps || []
    };
  }

  /* ---------- generators ---------- */

  function genAdd(aLo, aHi, bLo, bHi, minCarry) {
    return function (rng) {
      var a;
      var b;
      var tries = 0;
      do {
        a = randInt(rng, aLo, aHi);
        b = randInt(rng, bLo, bHi);
        tries += 1;
      } while (carries(a, b) < minCarry && tries < 300);
      var s = a + b;
      return arith(plus(a, b), [noCarrySum(a, b), s - 10, s + 10],
        a + " + " + b + " = " + s + ". Line up the places and carry whenever a column reaches 10 or more.");
    };
  }

  function genSub(aLo, aHi, bLo, bHi, minBorrow) {
    return function (rng) {
      var a;
      var b;
      var tries = 0;
      do {
        a = randInt(rng, aLo, aHi);
        b = randInt(rng, bLo, bHi);
        tries += 1;
      } while ((b >= a || borrows(a, b) < minBorrow) && tries < 300);
      if (b >= a) b = Math.floor(a / 2);
      var d = a - b;
      return arith(minus(a, b), [noBorrowDiff(a, b), d + 10, d - 10],
        a + " " + MINUS + " " + b + " = " + d + ". Check it: " + d + " + " + b + " = " + a + ".");
    };
  }

  /* A top number with zeros in the middle: 400, 503, 8004, 1000. */
  function genSubZeros(places) {
    return function (rng) {
      var top = places === 3 ? randInt(rng, 2, 9) : randInt(rng, 1, 9);
      var a = top * Math.pow(10, places - 1) + (rng() < 0.5 ? 0 : randInt(rng, 1, 9));
      if (places === 4 && rng() < 0.2) a = 1000;
      var b;
      var tries = 0;
      do {
        b = randInt(rng, places === 3 ? 101 : 201, a - 1);
        tries += 1;
      } while ((b % 10 <= a % 10 || Math.floor(b / 10) % 10 === 0) && tries < 300);
      var d = a - b;
      return arith(minus(a, b), [noBorrowDiff(a, b), d + 10, d + 100],
        "Borrow across the zeros. " + a + " " + MINUS + " " + b + " = " + d + ". Check it: " + d + " + " + b + " = " + a + ".");
    };
  }

  function genMul(aList, bLo, bHi) {
    return function (rng) {
      var a = pickOne(rng, aList);
      var b = randInt(rng, bLo, bHi);
      var p = a * b;
      var tree = rng() < 0.5 ? times(a, b) : times(b, a);
      return arith(tree, [a * (b + 1), a * (b - 1), (a + 1) * b, a + b],
        a + " × " + b + " = " + p + ".");
    };
  }

  function genDiv(bList, qLo, qHi) {
    return function (rng) {
      var b = pickOne(rng, bList);
      var q = randInt(rng, qLo, qHi);
      var a = b * q;
      return arith(divide(a, b), [q + 1, q - 1, q + 2, b],
        b + " × " + q + " = " + a + ", so " + a + " ÷ " + b + " = " + q + ".");
    };
  }

  function genMul2x1(aLo, aHi, bLo, bHi) {
    return function (rng) {
      var a = randInt(rng, aLo, aHi);
      var b = randInt(rng, bLo, bHi);
      var p = a * b;
      var tens = Math.floor(a / 10) * 10;
      var ones = a % 10;
      var lostCarry = Math.floor(a / 10) * b * 10 + (ones * b) % 10;
      var tree = rng() < 0.5 ? times(a, b) : times(b, a);
      return arith(tree, [lostCarry, p + 10, p - b, p + b],
        "Split " + a + " into " + tens + " and " + ones + ". " + tens + " × " + b + " = " + tens * b +
        " and " + ones + " × " + b + " = " + ones * b + ". " + tens * b + " + " + ones * b + " = " + p + ".");
    };
  }

  function genMul3x1(rng) {
    var a = randInt(rng, 112, 489);
    var b = randInt(rng, 3, 9);
    var p = a * b;
    var h = Math.floor(a / 100) * 100;
    var rest = a - h;
    return arith(times(a, b), [p + 10, p - 10, p + 100, h * b + rest],
      h + " × " + b + " = " + h * b + " and " + rest + " × " + b + " = " + rest * b + ". Together " + a + " × " + b + " = " + p + ".");
  }

  function genMul2x2(aLo, aHi, bLo, bHi) {
    return function (rng) {
      var a = randInt(rng, aLo, aHi);
      var b = randInt(rng, bLo, bHi);
      if (b % 10 === 0) b += 1;
      var p = a * b;
      var bt = Math.floor(b / 10) * 10;
      var bo = b % 10;
      var noShift = a * bo + a * (bt / 10);
      return arith(times(a, b), [noShift, p + 10, p - 10, p + 100],
        a + " × " + bt + " = " + a * bt + " and " + a + " × " + bo + " = " + a * bo + ". " +
        a * bt + " + " + a * bo + " = " + p + ".");
    };
  }

  function genDivRem(bLo, bHi, qLo, qHi, maxA) {
    return function (rng) {
      var a;
      var b;
      var q;
      var r;
      var tries = 0;
      do {
        b = randInt(rng, bLo, bHi);
        q = randInt(rng, qLo, qHi);
        r = randInt(rng, 1, b - 1);
        a = q * b + r;
        tries += 1;
      } while (a > maxA && tries < 300);
      return {
        spec: { op: "divrem", a: a, b: b, text: a + " ÷ " + b },
        prompt: a + " ÷ " + b + " = __ R __",
        explain: b + " × " + q + " = " + q * b + ", and " + a + " " + MINUS + " " + q * b + " = " + r +
          " left over. So " + a + " ÷ " + b + " = " + fmtRem(q, r) + "."
      };
    };
  }

  function genDivRemStory(rng) {
    var b = randInt(rng, 3, 9);
    var q = randInt(rng, 6, 25);
    var r = randInt(rng, 1, b - 1);
    var a = q * b + r;
    var who = pickOne(rng, NAMES);
    var thing = pickOne(rng, ["stickers", "marbles", "beads", "crayons", "cards"]);
    return {
      spec: { op: "divrem", a: a, b: b },
      prompt: who + " shares " + a + " " + thing + " equally among " + b + " friends. How many does each friend get, and how many are left over?",
      explain: b + " × " + q + " = " + q * b + ", so each friend gets " + q + " and " + r + " " +
        (r === 1 ? "is" : "are") + " left over: " + fmtRem(q, r) + "."
    };
  }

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
        explain: "The bottoms match, so add the tops and keep the bottom: " + a + " + " + b + " = " + n +
          ", giving " + fmtFrac(n, d) + "." + (g > 1 ? " That is the same as " + fmtFrac(n / g, d / g) + "." : "")
      };
    };
  }

  function genFracSub(dLo, dHi) {
    return function (rng) {
      var d = randInt(rng, dLo, dHi);
      var a = randInt(rng, 2, d - 1);
      var b = randInt(rng, 1, a - 1);
      var n = a - b;
      var g = gcd(n, d);
      return {
        spec: { op: "fracSub", a: a, b: b, d: d, text: a + "/" + d + " " + MINUS + " " + b + "/" + d },
        prompt: a + "/" + d + " " + MINUS + " " + b + "/" + d,
        explain: "The bottoms match, so subtract the tops and keep the bottom: " + a + " " + MINUS + " " + b + " = " + n +
          ", giving " + fmtFrac(n, d) + "." + (g > 1 ? " That is the same as " + fmtFrac(n / g, d / g) + "." : "")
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
        explain: "One part is " + whole + " ÷ " + d + " = " + k + ". " + n + " parts are " + n + " × " + k + " = " + ans + ".",
        traps: [k, whole - ans, ans + k, whole / n]
      };
    };
  }

  function genFracLeft(rng) {
    var d;
    var n;
    do {
      d = randInt(rng, 3, 8);
      n = randInt(rng, 1, d - 1);
    } while (gcd(n, d) !== 1);
    var k = randInt(rng, 4, 12);
    var whole = d * k;
    var read = n * k;
    var who = pickOne(rng, NAMES);
    return story(minus(whole, divide(times(whole, n), d)),
      who + "'s book has " + whole + " pages. " + who + " has read " + n + "/" + d + " of it. How many pages are left to read?",
      whole + " ÷ " + d + " = " + k + ", so " + n + "/" + d + " is " + read + " pages. " + whole + " " + MINUS + " " + read + " = " + (whole - read) + " pages are left.",
      [read, k, whole - k]);
  }

  function genCoins(rng) {
    var q = randInt(rng, 1, 3);
    var d = randInt(rng, 0, 4);
    var n = randInt(rng, 0, 3);
    var p = randInt(rng, 0, 4);
    if (d + n + p === 0) d = 2;
    var who = pickOne(rng, NAMES);
    var parts = [plural(q, "quarter", "quarters")];
    var tree = wrap(times(q, 25));
    var sums = [q * 25];
    if (d) { parts.push(plural(d, "dime", "dimes")); tree = plus(tree, times(d, 10)); sums.push(d * 10); }
    if (n) { parts.push(plural(n, "nickel", "nickels")); tree = plus(tree, times(n, 5)); sums.push(n * 5); }
    if (p) { parts.push(plural(p, "penny", "pennies")); tree = plus(tree, p); sums.push(p); }
    var list = parts.length === 2 ? parts.join(" and ") : parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1];
    var total = value(tree);
    return story(tree,
      who + " has " + list + ". How many cents is that?",
      "Quarters are 25¢, dimes 10¢, nickels 5¢, pennies 1¢. " + sums.join(" + ") + " = " + total + " cents.",
      [total - 10, total + 5, total + 25, q + d + n + p]);
  }

  function genChange(rng) {
    var bill = pickOne(rng, [5, 10]);
    var cost = randInt(rng, 21, bill * 20 - 1) * 5;
    var who = pickOne(rng, NAMES);
    var item = pickOne(rng, ["a snack", "a toy car", "a notebook", "a yo-yo", "a bag of grapes"]);
    var change = bill * 100 - cost;
    return story(minus(bill * 100, cost),
      who + " buys " + item + " for " + fmtMoney(cost) + " and pays with a $" + bill + " bill. How much change does " + who + " get?",
      "$" + bill + ".00 " + MINUS + " " + fmtMoney(cost) + " = " + fmtMoney(change) + ".",
      [noBorrowDiff(bill * 100, cost), change + 100, change - 10],
      { unit: "money" });
  }

  function genChangeTwo(rng) {
    var bill = pickOne(rng, [10, 20]);
    var c1;
    var c2;
    do {
      c1 = randInt(rng, 20, bill * 10) * 5;
      c2 = randInt(rng, 10, bill * 8) * 5;
    } while (c1 + c2 >= bill * 100 - 5);
    var who = pickOne(rng, NAMES);
    var pair = pickOne(rng, [["a book", "a pen"], ["a kite", "string"], ["a puzzle", "a snack"], ["paint", "a brush"]]);
    var spent = c1 + c2;
    var change = bill * 100 - spent;
    return story(minus(bill * 100, plus(c1, c2)),
      who + " buys " + pair[0] + " for " + fmtMoney(c1) + " and " + pair[1] + " for " + fmtMoney(c2) + ", paying with a $" + bill + " bill. How much change?",
      fmtMoney(c1) + " + " + fmtMoney(c2) + " = " + fmtMoney(spent) + ". $" + bill + ".00 " + MINUS + " " + fmtMoney(spent) + " = " + fmtMoney(change) + ".",
      [spent, change + 100, change - 50, bill * 100 - c1],
      { unit: "money" });
  }

  function genPerimeterRect(rng) {
    var l = randInt(rng, 5, 18);
    var w = randInt(rng, 2, l - 1);
    var p = 2 * (l + w);
    return story(times(2, plus(l, w)),
      "A rectangle is " + l + " cm long and " + w + " cm wide. What is its perimeter in cm?",
      "Perimeter is the distance all the way around: " + l + " + " + w + " + " + l + " + " + w + " = " + p + " cm.",
      [l * w, l + w, 2 * l + w]);
  }

  function genSquareSide(rng) {
    var s = randInt(rng, 3, 25);
    var p = 4 * s;
    return story(divide(p, 4),
      "A square has a perimeter of " + p + " cm. How long is each side, in cm?",
      "A square has 4 equal sides, so " + p + " ÷ 4 = " + s + " cm.",
      [p / 2, p - 4, s * 2]);
  }

  function genMissingSide(rng) {
    var l = randInt(rng, 6, 20);
    var w = randInt(rng, 2, 18);
    if (w === l) w += 1;
    var p = 2 * (l + w);
    return story(divide(minus(p, times(2, l)), 2),
      "A rectangle has a perimeter of " + p + " cm. One side is " + l + " cm long. How long is the side next to it, in cm?",
      "Two sides of " + l + " cm make " + 2 * l + " cm. " + p + " " + MINUS + " " + 2 * l + " = " + (p - 2 * l) + " cm for the other two sides, so each is " + w + " cm.",
      [p - l, p - 2 * l, (p - l) / 2]);
  }

  function genArea(rng) {
    var l = randInt(rng, 6, 19);
    var w = randInt(rng, 3, 12);
    var place = pickOne(rng, ["garden", "rug", "patio", "poster", "playground"]);
    var unit = place === "poster" || place === "rug" ? "dm" : "m";
    return story(times(l, w),
      "A rectangular " + place + " is " + l + " " + unit + " long and " + w + " " + unit + " wide. What is its area in square " + unit + "?",
      "Area is length × width: " + l + " × " + w + " = " + l * w + " square " + unit + ".",
      [2 * (l + w), l + w, l * w + l]);
  }

  function genAreaFromPerimeter(rng) {
    var l = randInt(rng, 6, 16);
    var w = randInt(rng, 3, 14);
    if (w === l) w += 1;
    var p = 2 * (l + w);
    return story(times(l, divide(minus(p, times(2, l)), 2)),
      "A rectangle has a perimeter of " + p + " cm, and its length is " + l + " cm. What is its area in square cm?",
      "The width is (" + p + " " + MINUS + " " + 2 * l + ") ÷ 2 = " + w + " cm. Area = " + l + " × " + w + " = " + l * w + " square cm.",
      [p, l * (p - 2 * l), l * w + w, 2 * l * w]);
  }

  function genSquareAreaPerimeter(rng) {
    var s = randInt(rng, 3, 12);
    return story(times(4, s),
      "A square has an area of " + s * s + " square cm. What is its perimeter in cm?",
      s + " × " + s + " = " + s * s + ", so each side is " + s + " cm. The perimeter is 4 × " + s + " = " + 4 * s + " cm.",
      [s * s, s * 2, s * s * 4 / s + s]);
  }

  function genAreaTimesPerimeter(rng) {
    var l = randInt(rng, 4, 12);
    var w = randInt(rng, 3, 12);
    if (w === l) w += 1;
    var area = l * w;
    return story(times(2, plus(l, divide(area, l))),
      "A rectangle has an area of " + area + " square cm. One side is " + l + " cm. What is its perimeter in cm?",
      "The other side is " + area + " ÷ " + l + " = " + w + " cm. Perimeter = 2 × (" + l + " + " + w + ") = " + 2 * (l + w) + " cm.",
      [l + w, area, 2 * l + w]);
  }

  function genLShape(rng) {
    var L = randInt(rng, 9, 16);
    var W = randInt(rng, 6, 12);
    var a = randInt(rng, 2, Math.floor(L / 2));
    var b = randInt(rng, 2, Math.floor(W / 2));
    var ans = L * W - a * b;
    return story(minus(times(L, W), times(a, b)),
      "A rectangle " + L + " cm by " + W + " cm has a " + a + " cm by " + b + " cm square-cornered piece cut out of one corner. What is the area left, in square cm?",
      L + " × " + W + " = " + L * W + ". The cut piece is " + a + " × " + b + " = " + a * b + ". " + L * W + " " + MINUS + " " + a * b + " = " + ans + " square cm.",
      [L * W, 2 * (L + W), L * W - a - b]);
  }

  function genMissing(rng) {
    var a = randInt(rng, 12, 48);
    var x = randInt(rng, 12, 48);
    var sum = a + x;
    var left = rng() < 0.5 ? plus("__", a) : plus(a, "__");
    return equation("__", left, sum,
      sum + " " + MINUS + " " + a + " = " + x + ", so the blank is " + x + ".",
      [sum + a, x + 10, x - 10], false);
  }

  function genMissingSub(rng) {
    var a = randInt(rng, 45, 99);
    var x = randInt(rng, 12, a - 11);
    var c = a - x;
    return equation("__", minus(a, "__"), c,
      a + " " + MINUS + " " + c + " = " + x + ", so the blank is " + x + ".",
      [a + c, x + 10, c], false);
  }

  function genOneStep(rng) {
    var v = pickOne(rng, ["x", "n", "y"]);
    var kind = randInt(rng, 0, 3);
    var x;
    var b;
    if (kind === 0) {
      b = randInt(rng, 12, 60);
      x = randInt(rng, 8, 60);
      return equation(v, plus(v, b), x + b,
        "Take " + b + " from both sides: " + (x + b) + " " + MINUS + " " + b + " = " + x + ".", [x + 2 * b, x + 10, x - 10]);
    }
    if (kind === 1) {
      b = randInt(rng, 12, 60);
      x = randInt(rng, b + 5, b + 60);
      return equation(v, minus(v, b), x - b,
        "Add " + b + " to both sides: " + (x - b) + " + " + b + " = " + x + ".", [x - 2 * b, x + 10, x - 10]);
    }
    if (kind === 2) {
      b = randInt(rng, 3, 9);
      x = randInt(rng, 3, 12);
      return equation(v, times(b, v), b * x,
        "Divide both sides by " + b + ": " + b * x + " ÷ " + b + " = " + x + ".", [b * x - b, x + 1, b * x * b]);
    }
    b = randInt(rng, 2, 9);
    x = b * randInt(rng, 3, 12);
    return equation(v, divide(v, b), x / b,
      "Multiply both sides by " + b + ": " + x / b + " × " + b + " = " + x + ".", [x / b + b, x / b, x + b]);
  }

  function genBalance(rng) {
    var a = randInt(rng, 2, 9);
    var x = randInt(rng, 2, 12);
    var b = randInt(rng, 1, 15);
    var addIt = rng() < 0.6 || a * x <= b;
    var c = addIt ? a * x + b : a * x - b;
    var left = addIt ? plus(times(a, "x"), b) : minus(times(a, "x"), b);
    var undo = addIt ? c + " " + MINUS + " " + b + " = " + a * x : c + " + " + b + " = " + a * x;
    return equation("x", left, c,
      "Undo the " + (addIt ? "+ " : MINUS + " ") + b + " first: " + undo + ". Then " + a * x + " ÷ " + a + " = " + x + ".",
      [addIt ? c - b : c + b, addIt ? (c + b) / a : (c - b) / a, c / a, x + 1]);
  }

  function genTwoStep(xLo, xHi, aHi, bHi) {
    return function (rng) {
      var v = pickOne(rng, ["x", "x", "n", "y"]);
      var a = randInt(rng, 2, aHi);
      var x = randInt(rng, xLo, xHi);
      var b = randInt(rng, 2, bHi);
      var addIt = rng() < 0.5 || a * x <= b;
      var c = addIt ? a * x + b : a * x - b;
      var left = addIt ? plus(coef(a, v), b) : minus(coef(a, v), b);
      var undo = addIt ? c + " " + MINUS + " " + b + " = " + a * x : c + " + " + b + " = " + a * x;
      return equation(v, left, c,
        (addIt ? "Subtract " : "Add ") + b + " from both sides: " + undo + ". Divide by " + a + ": " + v + " = " + x + ".",
        [addIt ? c - b : c + b, addIt ? (c + b) / a : (c - b) / a, x + 1, x - 1]);
    };
  }

  function genDivEq(rng) {
    var d = randInt(rng, 2, 6);
    var k = randInt(rng, 2, 12);
    var x = d * k;
    var b = randInt(rng, 1, 15);
    var addIt = rng() < 0.55 || k <= b;
    var c = addIt ? k + b : k - b;
    var left = addIt ? plus(slash("x", d), b) : minus(slash("x", d), b);
    return equation("x", left, c,
      (addIt ? "Subtract " : "Add ") + b + ": x/" + d + " = " + k + ". Multiply by " + d + ": x = " + x + ".",
      [k, addIt ? (c + b) * d : (c - b) * d, c * d, x + d]);
  }

  function genDistEq(aHi, xHi, bHi) {
    return function (rng) {
      var a = randInt(rng, 2, aHi);
      var b = randInt(rng, 1, bHi);
      var sub = rng() < 0.5;
      var x = sub ? randInt(rng, b + 1, b + xHi) : randInt(rng, 2, xHi);
      var inside = sub ? x - b : x + b;
      var c = a * inside;
      var left = coef(a, sub ? minus("x", b) : plus("x", b));
      return equation("x", left, c,
        "Divide both sides by " + a + ": x " + (sub ? MINUS : "+") + " " + b + " = " + inside + ". So x = " + x + ".",
        [inside, sub ? inside - b : inside + b, sub ? (c + b) / a : (c - b) / a, c - b]);
    };
  }

  function genNestedEq(rng) {
    var a = randInt(rng, 2, 5);
    var b = randInt(rng, 1, 9);
    var e = randInt(rng, 1, 15);
    var sub = rng() < 0.4;
    var x = sub ? randInt(rng, b + 1, b + 10) : randInt(rng, 2, 12);
    var inside = sub ? x - b : x + b;
    var c = a * inside + e;
    var left = plus(coef(a, sub ? minus("x", b) : plus("x", b)), e);
    return equation("x", left, c,
      "Subtract " + e + ": " + a + "(x " + (sub ? MINUS : "+") + " " + b + ") = " + (c - e) + ". Divide by " + a + ": x " +
        (sub ? MINUS : "+") + " " + b + " = " + inside + ". So x = " + x + ".",
      [inside, (c - e) / a + (sub ? -b : b), c / a - b, x + 1]);
  }

  function genBothSides(rng) {
    var x = randInt(rng, 2, 12);
    var a = randInt(rng, 3, 9);
    var c = randInt(rng, 1, a - 1);
    var b = randInt(rng, 1, 20) * (rng() < 0.5 ? -1 : 1);
    var d = a * x + b - c * x;
    var left = addConst(coef(a, "x"), b);
    var right = addConst(coef(c, "x"), d);
    return equation("x", left, right,
      "Take " + (c === 1 ? "x" : c + "x") + " from both sides: " + text(addConst(coef(a - c, "x"), b)) + " = " + fmtInt(d) +
        ". Then " + (a - c === 1 ? "x" : (a - c) + "x") + " = " + fmtInt(d - b) + ", so x = " + x + ".",
      [(d - b) / (a + c), d - b, x + 1, x - 1], true);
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
      var a = randInt(rng, 2, 6);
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
      var q = randInt(rng, 2, 15);
      tree = minus(q, coef(randInt(rng, 2, 5), v));
      vars = { y: y };
    }
    var ans = value(tree, vars);
    var item = arith(tree, [-ans, ans + 2, ans - 2, ans + 10],
      "Put " + fmtInt(vars[v]) + " in for " + v + " and keep track of the signs. The answer is " + fmtInt(ans) + ".",
      { vars: vars, neg: true });
    item.prompt = "If " + v + " = " + fmtInt(vars[v]) + ", what is " + item.spec.text + "?";
    return item;
  }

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
      trap = (s + t) * k / s + t;
    } else {
      var big = randInt(rng, b * c + 1, 90);
      tree = minus(big, times(b, c));
      trap = (big - b) * c;
    }
    var ans = value(tree);
    return arith(tree, [trap, ans + 10, ans - 1],
      "Do what is in parentheses first, then × and ÷, then + and " + MINUS + ". " + text(tree) + " = " + ans + ".");
  }

  function genSquares(rng) {
    var kind = randInt(rng, 0, 3);
    var a = randInt(rng, 2, 9);
    var b = randInt(rng, 2, 9);
    var c = randInt(rng, 2, 9);
    var tree;
    var trap;
    if (kind === 0) {
      tree = plus(power(a, 2), times(b, c));
      trap = a * 2 + b * c;
    } else if (kind === 1) {
      if (a * a < b * c) a = Math.ceil(Math.sqrt(b * c)) + 1;
      tree = minus(power(a, 2), times(b, c));
      trap = (a * a - b) * c;
    } else if (kind === 2) {
      tree = times(b, power(c, 2));
      trap = (b * c) * (b * c);
    } else {
      var s = randInt(rng, 1, 6);
      tree = power(plus(s, c), 2);
      trap = s * s + c * c;
    }
    var ans = value(tree);
    return arith(tree, [trap, ans + 1, ans - 10],
      "Exponents come before × and ÷, which come before + and " + MINUS + " (parentheses first of all). " + text(tree) + " = " + ans + ".");
  }

  function genExpOps(rng) {
    var kind = randInt(rng, 0, 2);
    var tree;
    var trap;
    if (kind === 0) {
      var r = randInt(rng, 2, 6);
      var k = randInt(rng, 2, 9);
      var q = randInt(rng, 1, 15);
      var s = randInt(rng, 2, 5);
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
      var base = randInt(rng, 2, 4);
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
      trap = (a * a + b * b) / c - d * e;
    } else if (kind === 1) {
      var x = randInt(rng, 3, 4);
      var y = randInt(rng, 2, 5);
      var p = randInt(rng, 2, 9);
      var q = randInt(rng, 2, 9);
      tree = plus(minus(power(x, 3), power(y, 2)), times(p, q));
      trap = x * 3 - y * 2 + p * q;
    } else {
      var m = randInt(rng, 3, 7);
      var n = randInt(rng, 1, m * m - 1);
      var t = randInt(rng, 2, 5);
      var u = t * randInt(rng, 2, 6);
      tree = plus(times(2, minus(power(m, 2), n)), divide(u, t));
      trap = 2 * m * m - n + u / t;
    }
    var ans = value(tree);
    return arith(tree, [trap, ans + 3, ans - 6],
      "Parentheses, then exponents, then × and ÷ from left to right, then + and " + MINUS + ". " + text(tree) + " = " + fmtInt(ans) + ".",
      { neg: ans < 0 });
  }

  function negNote(ans) {
    return " The answer is " + fmtInt(ans) + ".";
  }

  function genNegIntro(rng) {
    var a = randInt(rng, -9, 9);
    var b = randInt(rng, 2, 15);
    var tree;
    if (a >= 0) {
      a = randInt(rng, 1, 9);
      b = randInt(rng, a + 1, a + 9);
      tree = minus(a, b);
    } else {
      tree = rng() < 0.5 ? plus(a, b) : minus(a, randInt(rng, 1, 9));
    }
    var ans = value(tree);
    return arith(tree, [-ans, ans + 2, ans - 2],
      "Picture a number line. Adding moves right, subtracting moves left." + negNote(ans), { neg: true });
  }

  function genNegAddSub(rng) {
    var kind = randInt(rng, 0, 3);
    var a = randInt(rng, 2, 15);
    var b = randInt(rng, 2, 15);
    var tree;
    if (kind === 0) tree = plus(-a, -b);
    else if (kind === 1) tree = minus(-a, b);
    else if (kind === 2) tree = minus(a, a + b);
    else tree = plus(-(a + b), a);
    var ans = value(tree);
    return arith(tree, [-ans, ans + 2 * Math.min(a, b), ans - 1],
      "Two negatives add up to a bigger negative. Subtracting from a negative moves further left." + negNote(ans), { neg: true });
  }

  function genNegHarder(rng) {
    var kind = randInt(rng, 0, 2);
    var a = randInt(rng, 2, 12);
    var b = randInt(rng, 2, 15);
    var c = randInt(rng, 2, 15);
    var tree;
    var hint;
    if (kind === 0) {
      tree = minus(-a, -b);
      hint = "Subtracting a negative is the same as adding: " + MINUS + a + " + " + b + ".";
    } else if (kind === 1) {
      tree = plus(a, -(a + b));
      hint = "Adding a negative is the same as subtracting.";
    } else {
      tree = minus(plus(-a, b), c);
      hint = "Work from left to right.";
    }
    var ans = value(tree);
    return arith(tree, [-ans, ans + 2, ans - 2],
      hint + negNote(ans), { neg: true });
  }

  function genNegMul(rng) {
    var kind = randInt(rng, 0, 2);
    var a = randInt(rng, 2, 9);
    var b = randInt(rng, 2, 9);
    var tree;
    if (kind === 0) tree = times(-a, b);
    else if (kind === 1) tree = times(-a, -b);
    else tree = plus(-randInt(rng, 2, 12), times(a, -b));
    var ans = value(tree);
    return arith(tree, [-ans, ans + a, ans - b],
      "A negative times a positive is negative. A negative times a negative is positive. Multiply before adding." + negNote(ans),
      { neg: true });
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
    var a = [n1, d1];
    var b = [n2, d2];
    var why = n1 + "/" + d1 + " = " + n1 * m + "/" + d2 + ", and " + n2 + "/" + d2 + " has " + n2 + " of the same parts.";
    return rng() < 0.5 ? compareItem(a, b, why) : compareItem(b, a, why);
  }

  function genCompareUnlike(rng) {
    var d1;
    var d2;
    var n1;
    var n2;
    do {
      d1 = randInt(rng, 3, 12);
      d2 = randInt(rng, 3, 12);
      n1 = randInt(rng, 1, d1 - 1);
      n2 = randInt(rng, 1, d2 - 1);
    } while (d1 === d2 || d1 % d2 === 0 || d2 % d1 === 0 || gcd(n1, d1) !== 1 || gcd(n2, d2) !== 1 || lcm(d1, d2) > 72);
    var L = lcm(d1, d2);
    var why = "Use " + L + "ths: " + n1 + "/" + d1 + " = " + n1 * L / d1 + "/" + L + " and " + n2 + "/" + d2 + " = " + n2 * L / d2 + "/" + L + ".";
    return compareItem([n1, d1], [n2, d2], why);
  }

  function genCompareNeg(rng) {
    var a;
    var b;
    do {
      a = randInt(rng, -20, 12);
      b = randInt(rng, -20, 12);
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

  function genRatio(rng) {
    var a;
    var b;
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
      explain: "Both parts are multiplied by the same number. " + a * k + " ÷ " + a + " = " + k + " (or " + b * k + " ÷ " + b + "), so x = " + ans + ".",
      traps: gap === 3 ? [b + (a * k - a), a * k + b, b * k + 1] : [a + (b * k - b), b * k - a, a * k + 1]
    };
  }

  function genRecipe(rng) {
    var a = randInt(rng, 2, 5);
    var b = randInt(rng, 2, 7);
    if (a === b) b += 1;
    var k = randInt(rng, 2, 6);
    var who = pickOne(rng, NAMES);
    var pair = pickOne(rng, [["red beads", "blue beads"], ["cups of flour", "cups of milk"], ["cups of paint", "drops of glue"], ["apples", "pears"]]);
    return story(times(divide(a * k, a), b),
      "For every " + a + " " + pair[0] + ", " + who + " needs " + b + " " + pair[1] + ". With " + a * k + " " + pair[0] + ", how many " + pair[1] + " are needed?",
      a * k + " ÷ " + a + " = " + k + " groups. " + k + " × " + b + " = " + k * b + " " + pair[1] + ".",
      [a * k + (b - a), a * k * b, k + b]);
  }

  function genUnitPrice(rng) {
    var p = randInt(rng, 2, 9);
    var n1 = randInt(rng, 2, 6);
    var n2 = randInt(rng, n1 + 1, 12);
    var thing = pickOne(rng, ["notebooks", "toy cars", "bracelets", "comic books", "plants"]);
    return story(times(divide(n1 * p, n1), n2),
      n1 + " " + thing + " cost $" + n1 * p + ". At the same price, how many dollars do " + n2 + " " + thing + " cost?",
      "One costs $" + n1 * p + " ÷ " + n1 + " = $" + p + ". " + n2 + " cost " + n2 + " × $" + p + " = $" + n2 * p + ".",
      [n1 * p + (n2 - n1), n2 * p + p, n1 * p * n2]);
  }

  function genRatioTotal(rng) {
    var a;
    var b;
    do {
      a = randInt(rng, 1, 7);
      b = randInt(rng, 2, 8);
    } while (a === b || gcd(a, b) !== 1);
    var k = randInt(rng, 2, 9);
    var total = (a + b) * k;
    var pair = pickOne(rng, [["cats", "dogs", "animals at the shelter"], ["red marbles", "blue marbles", "marbles in the jar"], ["fiction books", "nonfiction books", "books on the shelf"]]);
    return story(times(divide(total, plus(a, b)), b),
      "The ratio of " + pair[0] + " to " + pair[1] + " is " + a + " : " + b + ". There are " + total + " " + pair[2] + " in all. How many are " + pair[1] + "?",
      a + " + " + b + " = " + (a + b) + " parts. " + total + " ÷ " + (a + b) + " = " + k + " in each part. " + b + " × " + k + " = " + b * k + ".",
      [a * k, total / b, total - b]);
  }

  function genTrays(rng) {
    var t = randInt(rng, 3, 9);
    var c = randInt(rng, 12, 30);
    var e = randInt(rng, 10, t * c - 10);
    var who = pickOne(rng, NAMES);
    var left = t * c - e;
    return story(minus(times(t, c), e),
      who + " baked " + t + " trays of " + c + " cookies. The class ate " + e + " of them. How many cookies are left?",
      t + " × " + c + " = " + t * c + " cookies. " + t * c + " " + MINUS + " " + e + " = " + left + " are left.",
      [t * c, t * c + e, t + c - e, left + 10]);
  }

  function genShare(rng) {
    var b;
    var m;
    var k;
    var tries = 0;
    do {
      b = randInt(rng, 2, 9);
      m = randInt(rng, 6, 30);
      k = randInt(rng, 2, 9);
      tries += 1;
    } while (((b * m) % k !== 0 || b * m / k < 2 || k === b) && tries < 300);
    if ((b * m) % k !== 0) k = b;
    var who = pickOne(rng, NAMES);
    var thing = pickOne(rng, ["marbles", "stickers", "pretzels", "beads", "trading cards"]);
    var each = b * m / k;
    return story(divide(times(b, m), k),
      who + " has " + b + " bags of " + m + " " + thing + " and shares them equally among " + k + " kids. How many does each kid get?",
      b + " × " + m + " = " + b * m + " in all. " + b * m + " ÷ " + k + " = " + each + " each.",
      [b * m, b * m - k, each + 1, m]);
  }

  function genDollarsChange(rng) {
    var n = randInt(rng, 2, 6);
    var p = randInt(rng, 2, 9);
    var q = randInt(rng, 1, 8);
    var bill = n * p + q < 20 ? 20 : n * p + q < 50 ? 50 : 100;
    var who = pickOne(rng, NAMES);
    var spent = n * p + q;
    return story(minus(bill, plus(times(n, p), q)),
      who + " buys " + n + " notebooks for $" + p + " each and a pen for $" + q + ", paying with a $" + bill + " bill. How many dollars of change?",
      n + " × $" + p + " = $" + n * p + ". $" + n * p + " + $" + q + " = $" + spent + ". $" + bill + " " + MINUS + " $" + spent + " = $" + (bill - spent) + ".",
      [bill - n * p, spent, bill - n * p - q * n, bill - spent + p]);
  }

  function genGiveAway(rng) {
    var k = randInt(rng, 3, 8);
    var e = randInt(rng, 4, 12);
    var have = randInt(rng, k * e + 3, k * e + 60);
    var who = pickOne(rng, NAMES);
    return story(minus(have, times(k, e)),
      who + " has " + have + " stickers and gives " + k + " friends " + e + " stickers each. How many stickers are left?",
      k + " × " + e + " = " + k * e + " given away. " + have + " " + MINUS + " " + k * e + " = " + (have - k * e) + ".",
      [have - k - e, have - e, have - k * e + 10]);
  }

  function genTheater(rng) {
    var rows = randInt(rng, 8, 24);
    var seats = randInt(rng, 10, 25);
    var empty = randInt(rng, 5, rows * seats - 20);
    return story(minus(times(rows, seats), empty),
      "A theater has " + rows + " rows of " + seats + " seats. " + empty + " seats are empty. How many people are sitting?",
      rows + " × " + seats + " = " + rows * seats + " seats. " + rows * seats + " " + MINUS + " " + empty + " = " + (rows * seats - empty) + " people.",
      [rows * seats, rows * seats + empty, rows + seats + empty]);
  }

  function genSaving(rng) {
    var per = randInt(rng, 4, 15);
    var weeks = randInt(rng, 4, 12);
    var spend = randInt(rng, 5, per * weeks - 5);
    var who = pickOne(rng, NAMES);
    return story(minus(times(per, weeks), spend),
      who + " saves $" + per + " a week for " + weeks + " weeks, then spends $" + spend + " on a game. How many dollars are left?",
      per + " × " + weeks + " = $" + per * weeks + ". $" + per * weeks + " " + MINUS + " $" + spend + " = $" + (per * weeks - spend) + ".",
      [per * weeks, per + weeks - spend, per * weeks + spend]);
  }

  function genStamps(rng) {
    var start = randInt(rng, 120, 400);
    var sheets = randInt(rng, 3, 8);
    var per = pickOne(rng, [10, 12, 15, 20, 25]);
    var gave = randInt(rng, 20, 120);
    var who = pickOne(rng, NAMES);
    var ans = start + sheets * per - gave;
    return story(minus(plus(start, times(sheets, per)), gave),
      who + " had " + start + " stamps, bought " + sheets + " sheets of " + per + " stamps, then gave away " + gave + ". How many stamps now?",
      sheets + " × " + per + " = " + sheets * per + ". " + start + " + " + sheets * per + " = " + (start + sheets * per) + ". Minus " + gave + " is " + ans + ".",
      [start + sheets * per, start - gave + sheets + per, ans + per]);
  }

  function genPacks(rng) {
    var a = randInt(rng, 3, 9);
    var x = pickOne(rng, [6, 8, 10, 12, 24]);
    var b = randInt(rng, 2, 8);
    var y = pickOne(rng, [4, 5, 6, 8, 15]);
    var used = randInt(rng, 5, Math.min(40, a * x + b * y - 5));
    var ans = a * x + b * y - used;
    return story(minus(plus(times(a, x), times(b, y)), used),
      "A teacher buys " + a + " boxes of " + x + " pencils and " + b + " boxes of " + y + " erasers. The class uses " + used + " items. How many items are left?",
      a + " × " + x + " = " + a * x + " and " + b + " × " + y + " = " + b * y + ". " + (a * x + b * y) + " " + MINUS + " " + used + " = " + ans + ".",
      [a * x + b * y, ans + 10, (a + b) * (x + y) - used]);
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
      "There are " + total + " cupcakes. " + n + "/" + d + " of them are chocolate. The rest are shared equally by " + kids + " kids. How many does each kid get?",
      n + "/" + d + " of " + total + " is " + choc + ". " + total + " " + MINUS + " " + choc + " = " + (total - choc) + ". " + (total - choc) + " ÷ " + kids + " = " + each + ".",
      [choc / kids, total / kids, total - choc]);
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
      "A school has " + classes + " classes of " + per + " students. Every bus holds exactly " + cap + " students and all the buses are full. How many buses are there?",
      classes + " × " + per + " = " + total + " students. " + total + " ÷ " + cap + " = " + total / cap + " buses.",
      [total, total / cap + 1, classes]);
  }

  function genMoneyMulti(rng) {
    var n = randInt(rng, 2, 4);
    var price = randInt(rng, 25, 95) * 5;
    while (n * price >= 2000) price -= 50;
    var who = pickOne(rng, NAMES);
    var spent = n * price;
    return story(minus(2000, times(n, price)),
      who + " buys " + n + " books at " + fmtMoney(price) + " each and pays with a $20 bill. How much change?",
      n + " × " + fmtMoney(price) + " = " + fmtMoney(spent) + ". $20.00 " + MINUS + " " + fmtMoney(spent) + " = " + fmtMoney(2000 - spent) + ".",
      [2000 - price, spent, 2000 - spent - 100],
      { unit: "money" });
  }

  /* Each level draws evenly from its list. */
  var LEVELS = {
    1: [genAdd(15, 79, 15, 79, 1), genSub(40, 99, 11, 89, 1), genMissing, genMul([2, 3, 4, 5], 3, 10)],
    2: [genAdd(105, 899, 25, 99, 1), genSub(120, 899, 25, 99, 1), genMissingSub, genMul([3, 4, 5], 4, 12), genDiv([3, 4, 5], 4, 12), genCoins],
    3: [genAdd(158, 799, 158, 799, 2), genSubZeros(3), genMul([6, 7, 8, 9], 3, 10), genPerimeterRect, genChange],
    4: [genAdd(358, 899, 258, 899, 3), genSubZeros(3), genMul([6, 7, 8, 9, 12], 3, 12), genDiv([6, 7, 8, 9, 12], 3, 12), genSquareSide, genMissingSide, genChangeTwo],
    5: [genAdd(1200, 4999, 1200, 4999, 2), genSubZeros(4), genSub(3000, 9999, 1000, 8999, 2), genMul2x1(12, 49, 3, 9), genDivRem(3, 9, 3, 9, 99),
      genFracAdd(5, 12), genFracOf(2, 6, 2, 8), genOneStep],
    6: [genSubZeros(4), genMul2x1(25, 99, 3, 9), genDivRem(3, 9, 10, 19, 99), genFracSub(4, 12), genFracOf(3, 8, 3, 12),
      genBalance, genEval, genParens, genArea],
    7: [genMul2x1(36, 99, 6, 9), genMul3x1, genDivRem(4, 9, 10, 24, 99), genCompareRelated, genSquares, genTwoStep(2, 12, 9, 25),
      genTrays, genShare, genDollarsChange, genNegIntro],
    8: [genDivEq, genDistEq(6, 12, 9), genEvalTwo, genExpOps, genNegAddSub, genCompareNeg, genRatio, genRecipe,
      genTheater, genGiveAway, genSaving, genDivRemStory],
    9: [genMul2x2(12, 49, 11, 29), genStamps, genPacks, genFracLeft, genFracOf(5, 12, 4, 12), genCompareUnlike, genExtreme("greatest"),
      genDistEq(9, 20, 12), genTwoStep(6, 25, 12, 40), genNegHarder, genAreaFromPerimeter, genSquareAreaPerimeter, genUnitPrice],
    10: [genMul2x2(36, 99, 13, 99), genBothSides, genNestedEq, genExpOpsHard, genNegMul, genEvalNeg, genRatioTotal, genCupcakes,
      genBuses, genMoneyMulti, genLShape, genAreaTimesPerimeter, genExtreme("least")]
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

  /* Short prompts keep their readable id. Word problems use a hash so
     the id stays short for the star server. */
  function mathId(level, prompt) {
    var flat = String(prompt).replace(/\s+/g, "");
    if (flat.length <= 40) return "math-" + level + "-" + flat;
    return "math-" + level + "-w" + hash(flat);
  }

  function speakable(prompt) {
    return String(prompt)
      .replace(/__ R __/g, "what, remainder what")
      .replace(/__/g, "blank")
      .replace(/(^|[\s(:])\u2212(?=[\d$])/g, "$1negative ")
      .replace(/\u2212/g, " minus ")
      .replace(/×/g, " times ")
      .replace(/÷/g, " divided by ")
      .replace(/\u00B2/g, " squared")
      .replace(/\u00B3/g, " cubed")
      .replace(/ : /g, " to ")
      .replace(/([\da-z])\/(\d)/g, "$1 over $2")
      .replace(/(\d)([a-z])\b/g, "$1 $2")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* Avoid matches either the prompt or the id. _last is the question
     just asked, used only when every random try hits the avoid list. */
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
    /* validate.js checks every generator, so this is only a safety net. */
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
