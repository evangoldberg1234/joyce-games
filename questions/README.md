# Question bank

Shared questions for the level quest and for practice. Copy this folder unchanged. The host page sets `window.KIDS_CHAT` and the colors through CSS variables (`--sky-deep`, `--ink`, `--line`, `--sun`). Nothing in here names a particular child.

## Files

- `math.js` builds math at pre-algebra level and above across all levels 1–10: one- and two-step equations, division equations, the distributive property, nested parentheses, variables on both sides, positive-root quadratics, negative integers, fractions, decimals, percentages (of, discount, reverse), ratios and unit prices, geometry (perimeter, area, triangle/L-shape area, prism volume, angles, Pythagorean theorem), sequences, slope, rate, sum/difference logic, and multi-step word problems. Each item keeps a `spec` so the answer can be recomputed, and `QMath.solve(spec)` does that.
- `verbal.js`, `english.js`, `hebrew.js`, `russian.js`, and `parsha.js` are checked multiple-choice banks with 35 unique items at each level (350 per subject), running from about 3rd grade at level 1 to 5th or 6th grade at level 10.
- `bank.js` picks items without immediate repeats via persistent shuffled deck rotation (`localStorage` key `joyce-question-decks`), manages the shared persistent scoreboard (`joyce-question-scoreboard`, categories `math`, `parsha`, `hebrew`, `russian`, `english`, `verbal`), and exposes `QuestionBank.search(query, opts)`.
- `ask.js` and `ask.css` draw the question with a compact responsive scoreboard and a collapsible text search bar (`<input type="search">`) for searching questions and topics. Hebrew text is `dir="rtl"` and `lang="he"` (`dir="auto"` when it mixes in English, which must come first so the line reads left to right), with a font stack that can show nikud on iOS. A Hear it button appears only when `speechSynthesis` has a voice for that language (`he-IL`, `ru-RU`, or `en-US`).
- Russian uses Cyrillic and the letter ё where it belongs. There are no stress marks.

## Check

```bash
node questions/validate.js
```

The checker requires unique ids, unique prompts within a subject, the answer to be one of the choices, no duplicate choices, at least 30 items at each level, Hebrew letters (and nikud from level 2 up), English-first wording wherever English and Hebrew mix, and Cyrillic without stress marks.

For math it builds thousands of questions at every level and solves each one again, both with `solve(spec)` and with a separate expression parser. It checks that every choice has the same shape as the answer (a whole number, money, a remainder, a fraction, or a comparison), that no wrong choice also balances an equation or equals the answer as a fraction, and that each level makes more distinct prompts than the floor in `bank.js`.

```bash
node questions/no-repeat.test.js
node questions/deck-and-scoreboard.test.js
```

These check that answers land in every slot about equally often, decks exhaust without repeats or immediate reshuffle repeats, the scoreboard tracks streaks and persists in `localStorage`, search matches across subjects, and Brain Break replaces wrong answers with fresh questions instead of allowing retries.
