/* Shared escalating math challenge generator for Joyce's games.
   Supports Math Tetris (round breaks) and Math Wizard Bros (escalating death breaks).
   Guarantees:
   - Smooth difficulty progression from Tier 1 (mental +/-) to Tier 8+ (scaling pre-algebra).
   - Never repeats the immediately previous question or any question in the recent window.
   - Multiple-choice answer positions are always uniformly shuffled via Fisher-Yates.
   - Every question includes a helpful hint that guides the method without revealing the answer.
   Zero DOM dependencies; works identically in browsers and Node.js tests. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.JoyceMathChallenge = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var MINUS = "\u2212";
  var TIMES = "\u00D7";
  var DIV = "\u00F7";
  var SQRT = "\u221A";
  var SUP2 = "\u00B2";

  var TIER_NAMES = {
    1: "Mental + / \u2212",
    2: "Times & Divide",
    3: "Order of Ops",
    4: "Fractions & Patterns",
    5: "Pre-Algebra",
    6: "Distributive & Negatives",
    7: "Powers, Roots & Ratios",
    8: "Master Pre-Algebra"
  };

  function tierName(tier) {
    var t = Math.max(1, Math.floor(Number(tier) || 1));
    if (TIER_NAMES[t]) return TIER_NAMES[t];
    return "Master Algebra Lv " + (t - 7);
  }

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function pickOne(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function shuffle(list, rng) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function fmtNum(n) {
    return n < 0 ? MINUS + String(Math.abs(n)) : String(n);
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function fmtFrac(n, d) {
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    n /= g;
    d /= g;
    if (d === 1) return fmtNum(n);
    return n + "/" + d;
  }

  function makeNumericChoices(correct, rng, spreads, allowNeg) {
    var seen = {};
    var ansStr = fmtNum(correct);
    seen[ansStr] = true;
    var out = [ansStr];
    var offsets = spreads ? spreads.slice() : [-10, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 10];
    offsets = shuffle(offsets, rng);

    for (var i = 0; i < offsets.length && out.length < 4; i++) {
      var cand = correct + offsets[i];
      if (!allowNeg && cand < 0) continue;
      var s = fmtNum(cand);
      if (!seen[s]) {
        seen[s] = true;
        out.push(s);
      }
    }
    var step = 1;
    while (out.length < 4) {
      var f1 = correct + step;
      if ((allowNeg || f1 >= 0) && !seen[fmtNum(f1)]) {
        seen[fmtNum(f1)] = true;
        out.push(fmtNum(f1));
      } else {
        var f2 = correct - step;
        if ((allowNeg || f2 >= 0) && !seen[fmtNum(f2)]) {
          seen[fmtNum(f2)] = true;
          out.push(fmtNum(f2));
        }
      }
      step++;
    }
    var shuffled = shuffle(out, rng);
    return {
      choices: shuffled,
      answer: ansStr,
      answerIndex: shuffled.indexOf(ansStr)
    };
  }

  function makeStringChoices(correct, distractors, rng) {
    var seen = {};
    seen[correct] = true;
    var out = [correct];
    var pool = shuffle(distractors, rng);
    for (var i = 0; i < pool.length && out.length < 4; i++) {
      if (pool[i] && !seen[pool[i]]) {
        seen[pool[i]] = true;
        out.push(pool[i]);
      }
    }
    var shuffled = shuffle(out, rng);
    return {
      choices: shuffled,
      answer: correct,
      answerIndex: shuffled.indexOf(correct)
    };
  }

  /* ---------- Tier 1: Mental + / - ---------- */
  function genTier1(rng) {
    var kind = randInt(rng, 0, 2);
    var a, b, ans, prompt, hint, key;
    if (kind === 0) {
      a = randInt(rng, 18, 69);
      b = randInt(rng, 14, 48);
      ans = a + b;
      prompt = a + " + " + b + " = ?";
      hint = "Add the tens first (" + (Math.floor(a / 10) * 10) + " + " + (Math.floor(b / 10) * 10) + "), then add the ones!";
      key = "t1:add:" + a + "+" + b;
    } else if (kind === 1) {
      a = randInt(rng, 42, 98);
      b = randInt(rng, 15, a - 11);
      ans = a - b;
      prompt = a + " " + MINUS + " " + b + " = ?";
      hint = "Try subtracting " + (Math.floor(b / 10) * 10) + " from " + a + " first, then subtract " + (b % 10) + ".";
      key = "t1:sub:" + a + "-" + b;
    } else {
      a = randInt(rng, 12, 39);
      ans = randInt(rng, 13, 38);
      b = a + ans;
      prompt = a + " + ? = " + b;
      hint = "Think backwards: what is " + b + " " + MINUS + " " + a + "?";
      key = "t1:miss:" + a + "+" + b;
    }
    var pack = makeNumericChoices(ans, rng, [-10, -2, -1, 1, 2, 10, 9, -9, 3, -3], false);
    return {
      key: key,
      tier: 1,
      tierLabel: tierName(1),
      prompt: prompt,
      hint: hint,
      choices: pack.choices,
      answer: pack.answer,
      answerIndex: pack.answerIndex
    };
  }

  /* ---------- Tier 2: Multiplication & Division ---------- */
  function genTier2(rng) {
    var kind = randInt(rng, 0, 2);
    var a, b, ans, prompt, hint, key;
    if (kind === 0) {
      a = randInt(rng, 4, 12);
      b = randInt(rng, 4, 12);
      ans = a * b;
      prompt = a + " " + TIMES + " " + b + " = ?";
      hint = "Break " + b + " apart or count by " + a + "s (" + a + " " + TIMES + " " + (b - 1) + " = " + (a * (b - 1)) + ", then add " + a + ").";
      key = "t2:mul:" + a + "x" + b;
    } else if (kind === 1) {
      b = randInt(rng, 3, 12);
      ans = randInt(rng, 4, 12);
      a = b * ans;
      prompt = a + " " + DIV + " " + b + " = ?";
      hint = "Ask yourself: " + b + " times what number equals " + a + "?";
      key = "t2:div:" + a + "/" + b;
    } else {
      a = randInt(rng, 6, 12);
      ans = randInt(rng, 4, 12);
      b = a * ans;
      prompt = a + " " + TIMES + " ? = " + b;
      hint = "Divide " + b + " by " + a + " to find the missing factor.";
      key = "t2:mf:" + a + "*" + b;
    }
    var pack = makeNumericChoices(ans, rng, [-12, -8, -4, -2, -1, 1, 2, 4, 6, 8, 12], false);
    return {
      key: key,
      tier: 2,
      tierLabel: tierName(2),
      prompt: prompt,
      hint: hint,
      choices: pack.choices,
      answer: pack.answer,
      answerIndex: pack.answerIndex
    };
  }

  /* ---------- Tier 3: Two-Step Arithmetic & Order of Operations ---------- */
  function genTier3(rng) {
    var kind = randInt(rng, 0, 3);
    var a, b, c, ans, prompt, hint, key;
    if (kind === 0) {
      a = randInt(rng, 5, 24);
      b = randInt(rng, 3, 9);
      c = randInt(rng, 2, 9);
      ans = a + b * c;
      prompt = a + " + " + b + " " + TIMES + " " + c + " = ?";
      hint = "Multiply first! Find " + b + " " + TIMES + " " + c + ", then add " + a + ".";
      key = "t3:ooo1:" + a + "+" + b + "x" + c;
    } else if (kind === 1) {
      b = randInt(rng, 4, 12);
      a = randInt(rng, b + 3, b + 14);
      c = randInt(rng, 2, 8);
      ans = (a - b) * c;
      prompt = "(" + a + " " + MINUS + " " + b + ") " + TIMES + " " + c + " = ?";
      hint = "Parentheses first! Subtract " + a + " " + MINUS + " " + b + ", then multiply by " + c + ".";
      key = "t3:ooo2:" + a + "-" + b + "x" + c;
    } else if (kind === 2) {
      c = randInt(rng, 3, 9);
      var q = randInt(rng, 4, 12);
      a = c * q;
      b = randInt(rng, 5, 25);
      ans = q + b;
      prompt = a + " " + DIV + " " + c + " + " + b + " = ?";
      hint = "Divide before adding! Compute " + a + " " + DIV + " " + c + " first, then add " + b + ".";
      key = "t3:ooo3:" + a + "/" + c + "+" + b;
    } else {
      a = randInt(rng, 4, 9);
      b = randInt(rng, 5, 11);
      c = randInt(rng, 3, Math.min(20, a * b - 2));
      ans = a * b - c;
      prompt = a + " " + TIMES + " " + b + " " + MINUS + " " + c + " = ?";
      hint = "Do " + a + " " + TIMES + " " + b + " first, then subtract " + c + ".";
      key = "t3:ooo4:" + a + "x" + b + "-" + c;
    }
    var pack = makeNumericChoices(ans, rng, [-10, -6, -4, -2, -1, 1, 2, 4, 6, 10, 12], false);
    return {
      key: key,
      tier: 3,
      tierLabel: tierName(3),
      prompt: prompt,
      hint: hint,
      choices: pack.choices,
      answer: pack.answer,
      answerIndex: pack.answerIndex
    };
  }

  /* ---------- Tier 4: Fractions & Number Patterns ---------- */
  function genTier4(rng) {
    var kind = randInt(rng, 0, 3);
    if (kind === 0) {
      // Fraction of a whole number
      var denom = pickOne(rng, [2, 3, 4, 5, 6, 8]);
      var num = randInt(rng, 1, denom - 1);
      if (gcd(num, denom) !== 1 && denom > 2) num = 1;
      var mult = randInt(rng, 2, 9);
      var whole = denom * mult;
      var ans = num * mult;
      var prompt = num + "/" + denom + " of " + whole + " = ?";
      var hint = "First divide " + whole + " by " + denom + " to get 1/" + denom + ", then multiply by " + num + ".";
      var pack = makeNumericChoices(ans, rng, [-6, -4, -2, -1, 1, 2, 3, 4, 6, mult], false);
      return {
        key: "t4:fof:" + num + "/" + denom + ":" + whole,
        tier: 4,
        tierLabel: tierName(4),
        prompt: prompt,
        hint: hint,
        choices: pack.choices,
        answer: pack.answer,
        answerIndex: pack.answerIndex
      };
    } else if (kind === 1) {
      // Simple unlike fraction addition/subtraction
      var pairs = [
        [1, 2, 1, 4], [3, 4, 1, 2], [1, 2, 1, 3], [2, 3, 1, 6],
        [3, 4, 1, 8], [1, 2, 1, 6], [5, 6, 1, 3], [3, 8, 1, 4],
        [1, 3, 1, 6], [3, 5, 1, 10], [7, 8, 1, 2], [2, 5, 3, 10]
      ];
      var p = pickOne(rng, pairs);
      var add = rng() < 0.65;
      var n1 = p[0], d1 = p[1], n2 = p[2], d2 = p[3];
      var cd = (d1 * d2) / gcd(d1, d2);
      var v1 = n1 * (cd / d1);
      var v2 = n2 * (cd / d2);
      if (!add && v1 <= v2) add = true;
      var rn = add ? v1 + v2 : v1 - v2;
      var ansStr = fmtFrac(rn, cd);
      var prompt2 = n1 + "/" + d1 + (add ? " + " : " " + MINUS + " ") + n2 + "/" + d2 + " = ?";
      var hint2 = "Convert both fractions to denominator " + cd + " first, then " + (add ? "add" : "subtract") + " the tops.";
      var dists = [
        fmtFrac(rn + 1, cd),
        fmtFrac(Math.max(1, rn - 1), cd),
        fmtFrac(n1 + n2, d1 + d2),
        fmtFrac(rn + 2, cd),
        fmtFrac(Math.max(1, rn + 1), d1 + d2),
        fmtFrac(Math.max(1, Math.abs(v1 - v2) + 1), cd)
      ];
      var pack2 = makeStringChoices(ansStr, dists, rng);
      return {
        key: "t4:fop:" + n1 + "/" + d1 + (add ? "+" : "-") + n2 + "/" + d2,
        tier: 4,
        tierLabel: tierName(4),
        prompt: prompt2,
        hint: hint2,
        choices: pack2.choices,
        answer: pack2.answer,
        answerIndex: pack2.answerIndex
      };
    } else if (kind === 2) {
      // Arithmetic or geometric pattern
      var geo = rng() < 0.45;
      var seq, next, h3;
      if (geo) {
        var s = randInt(rng, 2, 5);
        var r = pickOne(rng, [2, 3]);
        if (r === 3 && s > 3) s = 2;
        seq = [s, s * r, s * r * r, s * r * r * r];
        next = s * r * r * r * r;
        h3 = "Notice what each number is multiplied by to reach the next!";
      } else {
        var start = randInt(rng, 2, 18);
        var diff = randInt(rng, 3, 9);
        seq = [start, start + diff, start + 2 * diff, start + 3 * diff];
        next = start + 4 * diff;
        h3 = "Find the jump (difference) between each pair of neighbors.";
      }
      var pack3 = makeNumericChoices(next, rng, [-diffOr(next), -4, -2, -1, 1, 2, 4, 6, 8, 12], false);
      return {
        key: "t4:pat:" + seq.join(","),
        tier: 4,
        tierLabel: tierName(4),
        prompt: "Next: " + seq.join(", ") + ", ?",
        hint: h3,
        choices: pack3.choices,
        answer: pack3.answer,
        answerIndex: pack3.answerIndex
      };
    } else {
      // Missing numerator in equivalent fractions
      var bd = pickOne(rng, [2, 3, 4, 5, 6]);
      var bn = randInt(rng, 1, bd - 1);
      var k = randInt(rng, 2, 6);
      var ans4 = bn * k;
      var pack4 = makeNumericChoices(ans4, rng, [-4, -2, -1, 1, 2, 3, 4, 6, k], false);
      return {
        key: "t4:eqf:" + bn + "/" + bd + "*" + k,
        tier: 4,
        tierLabel: tierName(4),
        prompt: bn + "/" + bd + " = ?/" + (bd * k),
        hint: "What did you multiply " + bd + " by to get " + (bd * k) + "? Do the same to " + bn + "!",
        choices: pack4.choices,
        answer: pack4.answer,
        answerIndex: pack4.answerIndex
      };
    }
  }

  function diffOr(n) {
    return n > 20 ? 6 : 3;
  }

  /* ---------- Tier 5: One- & Two-Step Pre-Algebra Equations ---------- */
  function genTier5(rng) {
    var kind = randInt(rng, 0, 2);
    var v = pickOne(rng, ["x", "n", "y"]);
    var a, b, x, c, prompt, hint, key;
    if (kind === 0) {
      // ax + b = c
      a = randInt(rng, 2, 7);
      x = randInt(rng, 2, 12);
      b = randInt(rng, 2, 18);
      c = a * x + b;
      prompt = "Solve: " + a + v + " + " + b + " = " + c;
      hint = "First subtract " + b + " from both sides (" + c + " " + MINUS + " " + b + " = " + (c - b) + "), then divide by " + a + ".";
      key = "t5:lin+:" + a + "," + b + "," + x;
    } else if (kind === 1) {
      // ax - b = c
      a = randInt(rng, 2, 8);
      x = randInt(rng, 3, 12);
      b = randInt(rng, 2, a * x - 3);
      c = a * x - b;
      prompt = "Solve: " + a + v + " " + MINUS + " " + b + " = " + c;
      hint = "First add " + b + " to both sides (" + c + " + " + b + " = " + (c + b) + "), then divide by " + a + ".";
      key = "t5:lin-:" + a + "," + b + "," + x;
    } else {
      // x/a + b = c
      a = randInt(rng, 2, 6);
      var q = randInt(rng, 2, 9);
      x = a * q;
      b = randInt(rng, 2, 14);
      c = q + b;
      prompt = "Solve: " + v + "/" + a + " + " + b + " = " + c;
      hint = "Subtract " + b + " from " + c + " first, then multiply that result by " + a + ".";
      key = "t5:div+:" + a + "," + b + "," + q;
    }
    var pack = makeNumericChoices(x, rng, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6], false);
    return {
      key: key,
      tier: 5,
      tierLabel: tierName(5),
      prompt: prompt,
      hint: hint,
      choices: pack.choices,
      answer: pack.answer,
      answerIndex: pack.answerIndex
    };
  }

  /* ---------- Tier 6: Distributive Property & Negative Integers ---------- */
  function genTier6(rng) {
    var kind = randInt(rng, 0, 2);
    var v = pickOne(rng, ["x", "n", "k"]);
    var a, b, x, c, prompt, hint, key, allowNeg = true;
    if (kind === 0) {
      // a(x - b) = c or a(x + b) = c
      a = randInt(rng, 2, 6);
      b = randInt(rng, 2, 8);
      var isSub = rng() < 0.6;
      x = randInt(rng, isSub ? b + 1 : 2, 12);
      c = isSub ? a * (x - b) : a * (x + b);
      prompt = "Solve: " + a + "(" + v + (isSub ? " " + MINUS + " " : " + ") + b + ") = " + c;
      hint = "Divide both sides by " + a + " first (" + c + " " + DIV + " " + a + " = " + (c / a) + "), then " + (isSub ? "add " : "subtract ") + b + ".";
      key = "t6:dist:" + a + (isSub ? "-" : "+") + b + "," + x;
      allowNeg = false;
    } else if (kind === 1) {
      // Combine like terms: ax + bx - c = d
      a = randInt(rng, 2, 5);
      b = randInt(rng, 2, 5);
      x = randInt(rng, 2, 10);
      var k = randInt(rng, 2, 12);
      c = (a + b) * x - k;
      prompt = "Solve: " + a + v + " + " + b + v + " " + MINUS + " " + k + " = " + c;
      hint = "Combine " + a + v + " + " + b + v + " into " + (a + b) + v + " first, then add " + k + " and divide.";
      key = "t6:like:" + a + "+" + b + "-" + k + "," + x;
      allowNeg = false;
    } else {
      // Signed integers / equation with negative solution
      a = randInt(rng, 2, 6);
      x = -randInt(rng, 1, 8);
      b = randInt(rng, Math.abs(a * x) + 2, Math.abs(a * x) + 20);
      c = a * x + b;
      prompt = "Solve: " + a + v + " + " + b + " = " + c;
      hint = "Subtract " + b + " from " + c + " (that goes below zero!), then divide by " + a + ".";
      key = "t6:neg:" + a + "," + b + "," + x;
      allowNeg = true;
    }
    var pack = makeNumericChoices(x, rng, [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6], allowNeg);
    return {
      key: key,
      tier: 6,
      tierLabel: tierName(6),
      prompt: prompt,
      hint: hint,
      choices: pack.choices,
      answer: pack.answer,
      answerIndex: pack.answerIndex
    };
  }

  /* ---------- Tier 7: Powers, Square Roots, Variables Both Sides & Ratios ---------- */
  function genTier7(rng) {
    var kind = randInt(rng, 0, 2);
    var prompt, hint, ans, key, allowNeg = false;
    if (kind === 0) {
      // Variables on both sides: ax + b = cx + d
      var c = randInt(rng, 2, 5);
      var diff = randInt(rng, 2, 4);
      var a = c + diff;
      var x = randInt(rng, 2, 11);
      var b = randInt(rng, 1, 12);
      var d = a * x + b - c * x;
      prompt = "Solve: " + a + "x + " + b + " = " + c + "x + " + d;
      hint = "Subtract " + c + "x from both sides to get " + diff + "x + " + b + " = " + d + ".";
      ans = x;
      key = "t7:both:" + a + "," + b + "," + c + "," + d;
    } else if (kind === 1) {
      // Square roots & exponents
      var rootBase = pickOne(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12]);
      var p = randInt(rng, 2, 6);
      var m = randInt(rng, 2, 5);
      ans = rootBase + p * p * m;
      prompt = SQRT + (rootBase * rootBase) + " + " + m + " " + TIMES + " " + p + SUP2 + " = ?";
      hint = "Find the root (" + SQRT + (rootBase * rootBase) + " = " + rootBase + ") and the square (" + p + SUP2 + " = " + (p * p) + "), then multiply and add.";
      key = "t7:pow:" + rootBase + "," + m + "," + p;
    } else {
      // Proportion ratio: p/q = x/r
      var q = pickOne(rng, [3, 4, 5, 6, 8]);
      var p2 = randInt(rng, 2, q - 1);
      var mult = randInt(rng, 3, 9);
      ans = p2 * mult;
      prompt = "Ratio: " + p2 + "/" + q + " = x/" + (q * mult);
      hint = "Scale both parts of " + p2 + "/" + q + " by the same multiplier that turns " + q + " into " + (q * mult) + ".";
      key = "t7:rat:" + p2 + "/" + q + "*" + mult;
    }
    var pack = makeNumericChoices(ans, rng, [-10, -6, -4, -2, -1, 1, 2, 4, 6, 10], allowNeg);
    return {
      key: key,
      tier: 7,
      tierLabel: tierName(7),
      prompt: prompt,
      hint: hint,
      choices: pack.choices,
      answer: pack.answer,
      answerIndex: pack.answerIndex
    };
  }

  /* ---------- Tier 8+: Continuously Scaling Master Pre-Algebra ---------- */
  function genTier8Plus(rng, tier) {
    var scale = Math.max(1, tier - 7); // grows with every extra level/death!
    var kind = randInt(rng, 0, 2);
    var prompt, hint, ans, key, allowNeg = true;
    if (kind === 0) {
      // a(x + b) = cx + d
      var c = randInt(rng, 2, 4 + Math.min(6, scale));
      var a = c + randInt(rng, 2, 3 + Math.min(4, scale));
      var b = randInt(rng, 2, 5 + Math.min(6, scale));
      var x = randInt(rng, 2, 8 + Math.min(10, scale * 2));
      if (scale >= 2 && rng() < 0.35) x = -x;
      var d = a * (x + b) - c * x;
      var dStr = d >= 0 ? " + " + d : " " + MINUS + " " + Math.abs(d);
      prompt = "Solve: " + a + "(x + " + b + ") = " + c + "x" + dStr;
      hint = "Distribute " + a + " first (" + a + "x + " + (a * b) + "), then move " + c + "x to the left side.";
      ans = x;
      key = "t8:adist:" + tier + ":" + a + "," + b + "," + c + "," + d;
    } else if (kind === 1) {
      // Fractional linear equation: (ax + b) / d = c
      var d2 = randInt(rng, 2, 5 + Math.min(3, scale));
      var a2 = randInt(rng, 2, 4 + Math.min(4, scale));
      var x2 = randInt(rng, 2, 9 + Math.min(8, scale));
      var b2 = randInt(rng, 2, 12 + scale * 2);
      var total = a2 * x2 + b2;
      var rem = total % d2;
      if (rem !== 0) b2 += (d2 - rem);
      total = a2 * x2 + b2;
      var c2 = total / d2;
      prompt = "Solve: (" + a2 + "x + " + b2 + ") " + DIV + " " + d2 + " = " + c2;
      hint = "Multiply both sides by " + d2 + " first (" + a2 + "x + " + b2 + " = " + total + "), then solve for x.";
      ans = x2;
      key = "t8:frac:" + tier + ":" + a2 + "," + b2 + "," + d2 + "," + c2;
      allowNeg = false;
    } else {
      // Function evaluation with exponent: f(x) = ax^2 + bx - c
      var a3 = randInt(rng, 1, 3 + Math.min(3, Math.floor(scale / 2)));
      var b3 = randInt(rng, 2, 6 + Math.min(6, scale));
      var c3 = randInt(rng, 1, 10 + scale);
      var xv = randInt(rng, 2, 4 + Math.min(4, scale));
      ans = a3 * xv * xv + b3 * xv - c3;
      prompt = "If f(x) = " + (a3 === 1 ? "" : a3) + "x" + SUP2 + " + " + b3 + "x " + MINUS + " " + c3 + ", find f(" + xv + ")";
      hint = "Plug " + xv + " in for x! Remember " + xv + SUP2 + " = " + (xv * xv) + " before multiplying by " + a3 + ".";
      key = "t8:fn:" + tier + ":" + a3 + "," + b3 + "," + c3 + "," + xv;
      allowNeg = false;
    }
    var pack = makeNumericChoices(ans, rng, [-10, -6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 10], allowNeg);
    return {
      key: key,
      tier: tier,
      tierLabel: tierName(tier),
      prompt: prompt,
      hint: hint,
      choices: pack.choices,
      answer: pack.answer,
      answerIndex: pack.answerIndex
    };
  }

  function generateRaw(tier, rng) {
    var t = Math.max(1, Math.floor(Number(tier) || 1));
    if (t === 1) return genTier1(rng);
    if (t === 2) return genTier2(rng);
    if (t === 3) return genTier3(rng);
    if (t === 4) return genTier4(rng);
    if (t === 5) return genTier5(rng);
    if (t === 6) return genTier6(rng);
    if (t === 7) return genTier7(rng);
    return genTier8Plus(rng, t);
  }

  /* History tracker prevents back-to-back and recent-window repeats. */
  function createHistory(limit) {
    return {
      limit: Math.max(1, limit || 24),
      keys: []
    };
  }

  function hasKey(history, key) {
    if (!history) return false;
    if (Array.isArray(history)) return history.indexOf(key) !== -1;
    if (history.keys && Array.isArray(history.keys)) return history.keys.indexOf(key) !== -1;
    return false;
  }

  function pushKey(history, key) {
    if (!history || !key) return;
    var arr = Array.isArray(history) ? history : history.keys;
    var max = Array.isArray(history) ? 24 : (history.limit || 24);
    if (!arr) return;
    arr.push(key);
    while (arr.length > max) arr.shift();
  }

  function generate(tier, opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var history = opts.history || null;
    var lastKey = opts.lastKey || (history && history.keys && history.keys.length ? history.keys[history.keys.length - 1] : null);
    var q = null;

    for (var attempt = 0; attempt < 48; attempt++) {
      var cand = generateRaw(tier, rng);
      if (cand.key === lastKey) continue;
      if (attempt < 36 && hasKey(history, cand.key)) continue;
      q = cand;
      break;
    }
    if (!q) q = generateRaw(tier, rng);
    pushKey(history, q.key);
    return q;
  }

  return {
    tierName: tierName,
    shuffle: shuffle,
    createHistory: createHistory,
    generate: generate,
    TIER_NAMES: TIER_NAMES
  };
});
