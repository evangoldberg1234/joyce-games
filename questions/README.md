# Question bank

Shared questions for the level quest and for practice. Copy this folder unchanged. The host page sets `window.KIDS_CHAT` and the colors through CSS variables (`--sky-deep`, `--ink`, `--line`, `--sun`). Nothing in here names a particular child.

## Files

- `math.js` builds math for levels 1–10: multi-digit arithmetic with regrouping, times tables, remainders (`14 R 1`), fractions, money, perimeter and area, word problems, and pre-algebra from level 5 up (one- and two-step equations, the distributive property, evaluating expressions, exponents, negative numbers, and ratios). Each item keeps a `spec` so the answer can be recomputed, and `QMath.solve(spec)` does that.
- `verbal.js`, `english.js`, `hebrew.js`, `russian.js`, and `parsha.js` are checked multiple-choice banks with 10 items at each level, running from about 3rd grade at level 1 to 5th or 6th grade at level 10.
- `bank.js` picks an item for a subject and level.
- `ask.js` and `ask.css` draw the question. Hebrew text is `dir="rtl"` and `lang="he"` (`dir="auto"` when it mixes in English, which must come first so the line reads left to right), with a font stack that can show nikud on iOS. A Hear it button appears only when `speechSynthesis` has a voice for that language (`he-IL`, `ru-RU`, or `en-US`).
- Russian uses Cyrillic and the letter ё where it belongs. There are no stress marks.

## Check

```bash
node questions/validate.js
```

The checker requires unique ids, unique prompts within a subject, the answer to be one of the choices, no duplicate choices, ten items at each level, Hebrew letters (and nikud from level 2 up), English-first wording wherever English and Hebrew mix, and Cyrillic without stress marks.

For math it builds thousands of questions at every level and solves each one again, both with `solve(spec)` and with a separate expression parser. It checks that every choice has the same shape as the answer (a whole number, money, a remainder, a fraction, or a comparison), that no wrong choice also balances an equation or equals the answer as a fraction, and that each level makes more distinct prompts than the floor in `bank.js`.

```bash
node questions/no-repeat.test.js
```

This checks that answers land in every slot about equally often and that a run of questions does not repeat.
