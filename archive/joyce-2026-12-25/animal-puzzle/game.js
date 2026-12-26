/* Animal Puzzle — 3D Storybook Wooden Meadow controller.
   Preserves puzzles.js, JoyceBrainBreaks, KidsStars hint spending, JoyceStyle,
   and localStorage keys. */

import { MeadowStage3D } from "./meadow3d.js";
import * as SFX from "./sfx.js";

const SOLVED_KEY = "joyce-animal-solved";
const PROGRESS_KEY = "joyce-animal-progress";
const HOWTO_KEY = "joyce-animal-howto";

const mainEl = document.getElementById("app");
const meadowCanvas = document.getElementById("meadow-canvas");
const stageBadge = document.getElementById("ap-stage-badge");
const stageSub = document.getElementById("ap-stage-sub");
const pickerShell = document.getElementById("ap-picker-shell");
const boardShell = document.getElementById("ap-board-shell");
const controlsShell = document.getElementById("ap-controls-shell");
const modalRoot = document.getElementById("ap-modal-root");
const howtoBtn = document.getElementById("howto-btn");
const sfxBtn = document.getElementById("ap-sfx-btn");

let screen = "pick";
let howtoOpen = false;
let levelIndex = 0;
let cells = [];
let selected = null;
let activeClueKey = null;
let lastPlacedIndex = -1;
let message = "Tap an empty wooden tile, then tap a letter or number.";
let statusTone = "";
let justSolved = false;
let hideWin = false;
let levelEnding = false;
let hintFlash = null;
let hintTimer = 0;
let hintBusy = false;
let meadow3d = null;

const ALL_PUZZLES = typeof PUZZLES !== "undefined" ? PUZZLES : [];

function puzzle() {
  return ALL_PUZZLES[levelIndex];
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (_) {}
}

function loadSolved() {
  try {
    const raw = JSON.parse(localStorage.getItem(SOLVED_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (_) {
    return [];
  }
}

function markSolved(id) {
  const done = loadSolved();
  if (done.indexOf(id) === -1) {
    done.push(id);
    safeSet(SOLVED_KEY, JSON.stringify(done));
  }
}

function loadProgress(id) {
  try {
    const all = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
    const saved = all[id];
    return Array.isArray(saved) ? saved : null;
  } catch (_) {
    return null;
  }
}

function saveProgress() {
  const current = puzzle();
  let all = {};
  try {
    all = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
  } catch (_) {
    all = {};
  }
  if (isSolved(current, cells)) {
    delete all[current.id];
  } else {
    all[current.id] = cells.slice();
  }
  safeSet(PROGRESS_KEY, JSON.stringify(all));
}

function afterLevel(won, next) {
  if (levelEnding) return;
  levelEnding = true;
  justSolved = false;
  hideWin = false;
  const level = levelIndex + 1;
  function go() {
    levelEnding = false;
    next();
  }
  if (!window.JoyceBrainBreaks || !window.JoyceBrainBreaks.levelEnd) {
    go();
    return;
  }
  window.JoyceBrainBreaks.levelEnd({ won: !!won, level }).then(go, go);
}

function isGiven(current, index) {
  return current.givens[index] !== "";
}

function letterOrderOk(values, word) {
  const letters = {};
  for (let i = 0; i < word.length; i++) {
    letters[word.charAt(i)] = true;
  }
  function can(pos, wordIndex) {
    if (pos === values.length) return wordIndex === word.length;
    const cell = values[pos];
    if (!cell) {
      if (can(pos + 1, wordIndex)) return true;
      return wordIndex < word.length && can(pos + 1, wordIndex + 1);
    }
    if (letters[cell]) {
      if (wordIndex < word.length && cell === word.charAt(wordIndex)) {
        return can(pos + 1, wordIndex + 1);
      }
      return false;
    }
    return can(pos + 1, wordIndex);
  }
  return can(0, 0);
}

function clueIndexes(current, clue) {
  const list = [];
  if (clue.dir === "row") {
    for (let i = 0; i < current.size; i++) list.push(clue.index * current.size + i);
  } else {
    for (let i = 0; i < current.size; i++) list.push(i * current.size + clue.index);
  }
  return list;
}

function lineValues(current, indexList, grid) {
  return indexList.map((idx) => grid[idx] || "");
}

function isClueComplete(current, clue, grid) {
  const idxs = clueIndexes(current, clue);
  const vals = lineValues(current, idxs, grid);
  if (vals.some((v) => !v)) return false;
  const seen = new Set(vals);
  if (seen.size !== current.size) return false;
  return letterOrderOk(vals, current.word);
}

function completedUnitsCount(current, grid) {
  const n = current.size;
  let units = 0;
  function checkList(idxs) {
    const seen = new Set();
    for (const idx of idxs) {
      if (!grid[idx]) return false;
      seen.add(grid[idx]);
    }
    return seen.size === n;
  }
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) row.push(r * n + c);
    if (checkList(row)) units++;
  }
  for (let c = 0; c < n; c++) {
    const col = [];
    for (let r = 0; r < n; r++) col.push(r * n + c);
    if (checkList(col)) units++;
  }
  for (let br = 0; br < n; br += current.boxRows) {
    for (let bc = 0; bc < n; bc += current.boxCols) {
      const box = [];
      for (let r = br; r < br + current.boxRows; r++) {
        for (let c = bc; c < bc + current.boxCols; c++) box.push(r * n + c);
      }
      if (checkList(box)) units++;
    }
  }
  return units;
}

function conflicts(current, grid) {
  const bad = {};
  const size = current.size;

  function markDuplicates(indexes) {
    const groups = {};
    indexes.forEach((index) => {
      const value = grid[index];
      if (!value) return;
      if (!groups[value]) groups[value] = [];
      groups[value].push(index);
    });
    Object.keys(groups).forEach((value) => {
      if (groups[value].length > 1) {
        groups[value].forEach((index) => {
          bad[index] = "match";
        });
      }
    });
  }

  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) row.push(r * size + c);
    markDuplicates(row);
  }
  for (let c = 0; c < size; c++) {
    const col = [];
    for (let r = 0; r < size; r++) col.push(r * size + c);
    markDuplicates(col);
  }
  for (let br = 0; br < size; br += current.boxRows) {
    for (let bc = 0; bc < size; bc += current.boxCols) {
      const box = [];
      for (let r = br; r < br + current.boxRows; r++) {
        for (let c = bc; c < bc + current.boxCols; c++) box.push(r * size + c);
      }
      markDuplicates(box);
    }
  }

  let orderBroken = false;
  current.clues.forEach((clue) => {
    const indexes = clueIndexes(current, clue);
    const values = lineValues(current, indexes, grid);
    if (!letterOrderOk(values, current.word)) {
      orderBroken = true;
      indexes.forEach((index) => {
        const value = grid[index];
        if (value && current.word.indexOf(value) !== -1) {
          bad[index] = bad[index] || "order";
        }
      });
    }
  });

  return { bad, orderBroken };
}

function isSolved(current, grid) {
  for (let i = 0; i < current.solution.length; i++) {
    if (grid[i] !== current.solution[i]) return false;
  }
  return true;
}

function optionsFor(current, grid, index) {
  const size = current.size;
  const r = Math.floor(index / size);
  const c = index % size;
  const used = {};
  for (let i = 0; i < size; i++) {
    if (grid[r * size + i]) used[grid[r * size + i]] = true;
    if (grid[i * size + c]) used[grid[i * size + c]] = true;
  }
  const r0 = Math.floor(r / current.boxRows) * current.boxRows;
  const c0 = Math.floor(c / current.boxCols) * current.boxCols;
  for (let rr = r0; rr < r0 + current.boxRows; rr++) {
    for (let cc = c0; cc < c0 + current.boxCols; cc++) {
      if (grid[rr * size + cc]) used[grid[rr * size + cc]] = true;
    }
  }
  const opts = [];
  current.symbols.forEach((symbol) => {
    if (used[symbol]) return;
    grid[index] = symbol;
    let ok = true;
    current.clues.forEach((clue) => {
      if (!ok) return;
      const onLine =
        (clue.dir === "row" && clue.index === r) ||
        (clue.dir === "col" && clue.index === c);
      if (!onLine) return;
      const indexes = clueIndexes(current, clue);
      if (!letterOrderOk(lineValues(current, indexes, grid), current.word)) ok = false;
    });
    grid[index] = "";
    if (ok) opts.push(symbol);
  });
  return opts;
}

function progressRatio(current, grid) {
  let blanks = 0;
  let filled = 0;
  for (let i = 0; i < current.givens.length; i++) {
    if (!current.givens[i]) {
      blanks++;
      if (grid[i]) filled++;
    }
  }
  return blanks ? filled / blanks : 1;
}

function launchLevel(index) {
  levelIndex = index;
  const current = puzzle();
  const saved = loadProgress(current.id);
  if (saved && saved.length === current.solution.length) {
    cells = saved.slice();
  } else {
    cells = current.givens.slice();
  }
  selected = null;
  activeClueKey = null;
  lastPlacedIndex = -1;
  justSolved = false;
  hideWin = false;
  statusTone = "";
  clearFlash();
  message = isSolved(current, cells)
    ? "You already solved " + current.title + "!"
    : "Tap an empty tile, then tap a letter or number.";
  screen = "play";
  render();
  if (meadow3d) {
    meadow3d.setFocusAnimal(current.id, progressRatio(current, cells), loadSolved());
    meadow3d.resize();
    meadow3d.hopAnimal(current.id, "good");
  }
}

function enterSymbol(symbol) {
  const current = puzzle();
  if (justSolved || isSolved(current, cells)) return;
  if (selected === null) {
    message = "Tap an empty tile first.";
    statusTone = "";
    render();
    return;
  }
  if (isGiven(current, selected)) {
    message = "That carved tile is a starter. Pick an empty one.";
    statusTone = "";
    SFX.playClash();
    if (meadow3d) meadow3d.hopAnimal(current.id, "oops");
    render();
    return;
  }

  const prevWords = current.clues.filter((cl) => isClueComplete(current, cl, cells)).length;
  const prevUnits = completedUnitsCount(current, cells);

  cells[selected] = symbol;
  lastPlacedIndex = selected;

  const result = conflicts(current, cells);
  const hasBad = Object.keys(result.bad).length > 0;
  const nextWords = current.clues.filter((cl) => isClueComplete(current, cl, cells)).length;
  const nextUnits = completedUnitsCount(current, cells);

  if (isSolved(current, cells)) {
    justSolved = true;
    hideWin = false;
    statusTone = "cheer";
    message = current.emoji + " You solved " + current.title + "!";
    markSolved(current.id);
    SFX.playWin();
    if (meadow3d) meadow3d.triggerWinParty(current.id);
  } else if (hasBad && result.orderBroken) {
    statusTone = "warn";
    message = "Read the letters in order — they spell " + current.word + ".";
    SFX.playClash();
    if (meadow3d) meadow3d.hopAnimal(current.id, "oops");
  } else if (hasBad) {
    statusTone = "warn";
    message = "Two tiles match in that line or box. Try another!";
    SFX.playClash();
    if (meadow3d) meadow3d.hopAnimal(current.id, "oops");
  } else if (nextWords > prevWords) {
    statusTone = "cheer";
    message = current.emoji + " Awesome! You spelled " + current.word + "!";
    SFX.playWordDone();
    if (meadow3d) {
      meadow3d.setFocusAnimal(current.id, progressRatio(current, cells), loadSolved());
      meadow3d.hopAnimal(current.id, "word");
    }
  } else if (nextUnits > prevUnits) {
    statusTone = "cheer";
    message = "Yay! Line or box complete!";
    SFX.playUnitDone();
    if (meadow3d) {
      meadow3d.setFocusAnimal(current.id, progressRatio(current, cells), loadSolved());
      meadow3d.hopAnimal(current.id, "unit");
    }
  } else {
    statusTone = "";
    message = symbol === current.solution[selected] ? "Nice tile!" : "Keep going!";
    SFX.playTile(current.symbols.indexOf(symbol));
    if (meadow3d) {
      meadow3d.setFocusAnimal(current.id, progressRatio(current, cells), loadSolved());
      meadow3d.hopAnimal(current.id, "good");
    }
  }

  saveProgress();
  render();
}

function erase() {
  const current = puzzle();
  if (justSolved || isSolved(current, cells)) return;
  if (selected === null) {
    message = "Tap a tile first.";
    statusTone = "";
    render();
    return;
  }
  if (isGiven(current, selected)) {
    message = "That carved tile is a starter. Pick an empty one.";
    statusTone = "";
    SFX.playClash();
    render();
    return;
  }
  cells[selected] = "";
  lastPlacedIndex = -1;
  statusTone = "";
  message = "Tile cleared.";
  SFX.playErase();
  saveProgress();
  render();
}

function hintIndex(current) {
  const empties = [];
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) empties.push(i);
  }
  if (!empties.length) return null;
  for (let i = 0; i < empties.length; i++) {
    if (optionsFor(current, cells, empties[i]).length === 1) return empties[i];
  }
  const onClue = {};
  current.clues.forEach((clue) => {
    clueIndexes(current, clue).forEach((idx) => {
      onClue[idx] = true;
    });
  });
  for (let i = 0; i < empties.length; i++) {
    if (onClue[empties[i]]) return empties[i];
  }
  return empties[0];
}

function clearFlash() {
  window.clearTimeout(hintTimer);
  hintFlash = null;
}

function showFlash(index, symbol) {
  clearFlash();
  hintFlash = { index, symbol };
  selected = index;
  const left = starsOn() && window.KidsStars ? window.KidsStars.lastBalance() : null;
  statusTone = "cheer";
  message = "Watch the glowing green tile!" + (left == null ? "" : " Stars left: " + left + ".");
  SFX.playHint();
  if (meadow3d) meadow3d.hopAnimal(puzzle().id, "unit");
  render();
  hintTimer = window.setTimeout(() => {
    if (!hintFlash || hintFlash.index !== index) return;
    hintFlash = null;
    message = "That tile can be " + symbol + "!";
    render();
  }, 1400);
}

function starsOn() {
  const feats = window.KIDS_SETTINGS && window.KIDS_SETTINGS.features;
  if (feats) return !!feats.stars;
  const cfg = window.KIDS_CHAT || {};
  return !!String(cfg.functionsUrl || "") && cfg.stars !== false;
}

function hintCost() {
  const prices = window.KIDS_SETTINGS && window.KIDS_SETTINGS.starPrices;
  if (prices && typeof prices.animalPuzzleHint === "number") return prices.animalPuzzleHint;
  if (window.KidsStars && typeof window.KidsStars.HINT_COST === "number") return window.KidsStars.HINT_COST;
  return 5;
}

function hintLabel() {
  if (!starsOn()) return "💡 Hint";
  return "💡 Hint (" + hintCost() + "★)";
}

function childName() {
  if (window.KIDS_SETTINGS && window.KIDS_SETTINGS.childName) return window.KIDS_SETTINGS.childName;
  return (window.KIDS_CHAT && window.KIDS_CHAT.kidName) || "friend";
}

function tone(key, fallback, vars) {
  if (window.JoyceStyle && typeof window.JoyceStyle.t === "function") {
    return window.JoyceStyle.t(key, fallback, vars);
  }
  return fallback;
}

function hint() {
  const current = puzzle();
  if (hintBusy || justSolved || isSolved(current, cells)) return;
  if (hintIndex(current) == null) return;
  if (!starsOn()) {
    const freeIdx = hintIndex(current);
    if (freeIdx == null) return;
    showFlash(freeIdx, current.solution[freeIdx]);
    return;
  }
  if (!window.KidsStars) {
    message = "Stars are waking up...";
    render();
    return;
  }
  hintBusy = true;
  message = "Checking stars...";
  render();
  window.KidsStars.spend({ reason: "hint", item: "animal-puzzle" }).then((res) => {
    hintBusy = false;
    if (res.ok) {
      const idx = hintIndex(puzzle());
      if (idx == null) return;
      showFlash(idx, puzzle().solution[idx]);
      return;
    }
    statusTone = "warn";
    message = window.KidsStars.messageFor(res);
    render();
  });
}

function resetLevel() {
  const current = puzzle();
  cells = current.givens.slice();
  selected = null;
  lastPlacedIndex = -1;
  justSolved = false;
  hideWin = false;
  statusTone = "";
  clearFlash();
  message = "Board cleared. Ready to try again!";
  SFX.playErase();
  saveProgress();
  if (meadow3d) meadow3d.setFocusAnimal(current.id, 0, loadSolved());
  render();
}

function openPicker() {
  screen = "pick";
  justSolved = false;
  hideWin = false;
  render();
  if (meadow3d) {
    meadow3d.setParadeMode(loadSolved());
    meadow3d.resize();
  }
}

function renderPicker() {
  const solved = loadSolved();
  stageBadge.textContent = "🌿 Hi " + childName() + "! Tap an animal in the meadow";
  stageSub.hidden = false;
  stageSub.textContent = "⭐ " + solved.length + " / " + ALL_PUZZLES.length;

  pickerShell.innerHTML = "";
  const grid = document.createElement("div");
  grid.className = "ap-levels";

  ALL_PUZZLES.forEach((item, idx) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "ap-level-card";
    card.addEventListener("mouseenter", () => {
      if (meadow3d) meadow3d.hopAnimal(item.id, "good");
    });
    card.addEventListener("click", () => {
      SFX.playTap();
      launchLevel(idx);
    });

    const emoji = document.createElement("span");
    emoji.className = "ap-level-emoji";
    emoji.textContent = item.emoji;

    const title = document.createElement("span");
    title.className = "ap-level-title";
    title.textContent = item.title;

    const meta = document.createElement("div");
    meta.className = "ap-level-meta";
    const diff = document.createElement("span");
    diff.className = "ap-diff-pill " + item.difficulty.toLowerCase();
    diff.textContent = item.difficulty;
    const sz = document.createElement("span");
    sz.className = "ap-grid-pill";
    sz.textContent = item.size + "×" + item.size;
    meta.append(diff, sz);

    card.append(emoji, title, meta);

    if (solved.indexOf(item.id) !== -1) {
      const star = document.createElement("span");
      star.className = "ap-solved-star";
      star.textContent = "⭐";
      star.setAttribute("aria-label", "Solved");
      card.appendChild(star);
    }
    grid.appendChild(card);
  });

  pickerShell.appendChild(grid);
}

function renderPlay() {
  const current = puzzle();
  const result = conflicts(current, cells);
  const wordsDone = current.clues.filter((cl) => isClueComplete(current, cl, cells)).length;

  stageBadge.textContent = current.emoji + " " + current.title + " · Spell " + current.word;
  stageSub.hidden = false;
  stageSub.textContent = "Words " + wordsDone + "/" + current.clues.length;

  // Board shell
  boardShell.innerHTML = "";
  const head = document.createElement("div");
  head.className = "ap-board-head";

  const titleBadge = document.createElement("span");
  titleBadge.className = "ap-board-title";
  titleBadge.textContent = current.emoji + " " + current.title + " (" + current.size + "×" + current.size + ")";

  const chips = document.createElement("div");
  chips.className = "ap-chips";
  chips.setAttribute("aria-label", "Puzzle symbols");
  current.symbols.forEach((sym) => {
    const ch = document.createElement("span");
    ch.className = "ap-chip" + (current.word.indexOf(sym) === -1 ? " num" : "");
    ch.textContent = sym;
    chips.appendChild(ch);
  });
  head.append(titleBadge, chips);

  const viewport = document.createElement("div");
  viewport.className = "ap-board-viewport";

  const board = document.createElement("div");
  board.className = "ap-grid";
  board.style.setProperty("--n", String(current.size));
  board.setAttribute("role", "grid");
  board.setAttribute("aria-label", current.title + " wooden meadow puzzle");

  const activeCells = new Set();
  if (activeClueKey) {
    current.clues.forEach((cl) => {
      if (cl.dir + ":" + cl.index === activeClueKey) {
        clueIndexes(current, cl).forEach((i) => activeCells.add(i));
      }
    });
  }

  function addGutter(clue) {
    const gutter = document.createElement("div");
    gutter.className = "ap-gutter";
    if (clue) {
      const cKey = clue.dir + ":" + clue.index;
      const done = isClueComplete(current, clue, cells);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ap-clue-btn" + (done ? " solved" : "") + (activeClueKey === cKey ? " active" : "");
      btn.innerHTML =
        '<span class="ap-clue-top">' + (done ? "✓ " : "") + current.word + "</span>" +
        '<span class="ap-clue-dir">' + (clue.dir === "row" ? "→ across" : "↓ down") + "</span>";
      btn.addEventListener("click", () => {
        SFX.playTap();
        activeClueKey = activeClueKey === cKey ? null : cKey;
        statusTone = "";
        message = "Spell " + current.word + " in order " + (clue.dir === "row" ? "across this row." : "down this column.");
        if (meadow3d) meadow3d.hopAnimal(current.id, "good");
        render();
      });
      gutter.appendChild(btn);
    }
    board.appendChild(gutter);
  }

  // Corner gutter
  addGutter(null);

  for (let c = 0; c < current.size; c++) {
    const colClue = current.clues.find((cl) => cl.dir === "col" && cl.index === c) || null;
    addGutter(colClue);
  }

  for (let r = 0; r < current.size; r++) {
    const rowClue = current.clues.find((cl) => cl.dir === "row" && cl.index === r) || null;
    addGutter(rowClue);

    for (let c = 0; c < current.size; c++) {
      const idx = r * current.size + c;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ap-cell";

      const boxCol = Math.floor(c / current.boxCols);
      const boxRow = Math.floor(r / current.boxRows);
      if ((boxRow + boxCol) % 2 === 1) btn.classList.add("shade");
      if (c === 0) btn.classList.add("edge-l");
      if (r === 0) btn.classList.add("edge-t");
      if (c === current.size - 1) btn.classList.add("edge-r");
      if (r === current.size - 1) btn.classList.add("edge-b");
      if ((c + 1) % current.boxCols === 0 && c !== current.size - 1) btn.classList.add("thick-r");
      if ((r + 1) % current.boxRows === 0 && r !== current.size - 1) btn.classList.add("thick-b");

      if (cells[idx]) {
        btn.textContent = cells[idx];
        btn.classList.add("filled");
        if (current.word.indexOf(cells[idx]) === -1) btn.classList.add("num");
      } else if (hintFlash && hintFlash.index === idx) {
        btn.textContent = hintFlash.symbol;
        btn.classList.add("flash");
        if (current.word.indexOf(hintFlash.symbol) === -1) btn.classList.add("num");
      }

      if (isGiven(current, idx)) btn.classList.add("given");
      if (selected === idx) btn.classList.add("selected");
      if (activeCells.has(idx)) btn.classList.add("clue-hl");
      if (result.bad[idx] && !isGiven(current, idx)) btn.classList.add("bad");
      if (idx === lastPlacedIndex) btn.classList.add("pop");

      btn.setAttribute(
        "aria-label",
        "Row " + (r + 1) + ", column " + (c + 1) + (cells[idx] ? ", " + cells[idx] : ", empty")
      );
      btn.addEventListener("click", () => {
        if (justSolved) return;
        SFX.playTap();
        selected = idx;
        lastPlacedIndex = -1;
        statusTone = "";
        message = isGiven(current, idx)
          ? "That carved tile is a starter. Pick an empty one."
          : "Now tap a wooden letter or number tile.";
        render();
      });
      board.appendChild(btn);
    }
  }

  viewport.appendChild(board);
  boardShell.append(head, viewport);

  // Controls shell
  controlsShell.innerHTML = "";
  const status = document.createElement("p");
  const hasBad = Object.keys(result.bad).length > 0;
  status.className = "ap-status" + (hasBad ? " warn" : (statusTone ? " " + statusTone : ""));
  status.setAttribute("aria-live", "polite");
  status.textContent = message;

  const keypad = document.createElement("div");
  keypad.className = "ap-keypad";
  keypad.setAttribute("role", "group");
  keypad.setAttribute("aria-label", "Letters and numbers");
  current.symbols.forEach((sym) => {
    const key = document.createElement("button");
    key.type = "button";
    key.className = "ap-key" + (current.word.indexOf(sym) === -1 ? " num" : "");
    key.textContent = sym;
    key.addEventListener("click", () => enterSymbol(sym));
    keypad.appendChild(key);
  });
  const eraseBtn = document.createElement("button");
  eraseBtn.type = "button";
  eraseBtn.className = "ap-key erase";
  eraseBtn.textContent = "⌫";
  eraseBtn.setAttribute("aria-label", "Erase tile");
  eraseBtn.addEventListener("click", erase);
  keypad.appendChild(eraseBtn);

  const actions = document.createElement("div");
  actions.className = "ap-actions";

  const hintBtn = document.createElement("button");
  hintBtn.type = "button";
  hintBtn.className = "ap-action hint";
  hintBtn.textContent = hintLabel();
  hintBtn.addEventListener("click", hint);

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "ap-action reset";
  resetBtn.textContent = "Reset";
  resetBtn.addEventListener("click", () => {
    if (justSolved || isSolved(current, cells)) {
      resetLevel();
      return;
    }
    afterLevel(false, () => resetLevel());
  });

  const animalsBtn = document.createElement("button");
  animalsBtn.type = "button";
  animalsBtn.className = "ap-action animals";
  animalsBtn.textContent = "🐾 Animals";
  animalsBtn.addEventListener("click", () => {
    SFX.playTap();
    openPicker();
  });

  actions.append(hintBtn, resetBtn, animalsBtn);
  controlsShell.append(status, keypad, actions);
}

function renderModal() {
  modalRoot.innerHTML = "";
  if (howtoOpen) {
    const overlay = document.createElement("div");
    overlay.className = "ap-overlay";
    const sheet = document.createElement("div");
    sheet.className = "ap-sheet";
    const body = document.createElement("div");
    body.className = "ap-sheet-body";
    const who = childName().replace(/[&<>]/g, "");
    const steps = (window.JoyceStyle && window.JoyceStyle.list && window.JoyceStyle.list("animal.steps")) || [];
    const listSteps = steps.length ? steps : [
      "Tap an empty wooden tile on the meadow board.",
      "Tap a letter or number tile below to place it.",
      "Each row, column, and bold wooden box uses every letter and number once.",
      "On a clue line, the letters spell the animal in order — numbers can sit between them!"
    ];
    body.innerHTML =
      "<h2>" + tone("chrome.howto", "Instructions") + "</h2>" +
      "<p>" + tone("animal.lead", who + ", this is a storybook crossword paired with a Sudoku.", { name: who }) + "</p>" +
      "<ol>" + listSteps.map((s) => "<li>" + s.replace(/[&<>]/g, "") + "</li>").join("") + "</ol>" +
      '<div class="ap-example">' +
      "<div><strong>🐱 CAT</strong> → across</div>" +
      '<div class="ap-example-row">' +
      '<div class="ap-example-cell">C</div>' +
      '<div class="ap-example-cell num">1</div>' +
      '<div class="ap-example-cell">A</div>' +
      '<div class="ap-example-cell">T</div>' +
      "</div>" +
      "<p>" + tone("animal.example", "Read C, A, T in order. That spells CAT, with 1 tucked inside!") + "</p>" +
      "</div>";

    const go = document.createElement("button");
    go.type = "button";
    go.className = "ap-big-btn";
    go.textContent = tone("animal.go", "Let's play");
    go.addEventListener("click", () => {
      SFX.playTap();
      safeSet(HOWTO_KEY, "yes");
      howtoOpen = false;
      renderModal();
    });

    sheet.append(body, go);
    overlay.appendChild(sheet);
    modalRoot.appendChild(overlay);
  } else if (justSolved && !hideWin) {
    const current = puzzle();
    const overlay = document.createElement("div");
    overlay.className = "ap-overlay";
    const sheet = document.createElement("div");
    sheet.className = "ap-sheet ap-yay";

    const party = document.createElement("div");
    party.className = "ap-yay-party";
    party.textContent = current.emoji + " 🌟 🎉";

    const title = document.createElement("h2");
    title.textContent = tone("animal.win", "Meadow Solved!");

    const text = document.createElement("p");
    text.textContent = tone("animal.happy", "The " + current.title.toLowerCase() + " puzzle is complete and the animals are dancing!", { title: current.title.toLowerCase() });

    const last = levelIndex === ALL_PUZZLES.length - 1;
    const next = document.createElement("button");
    next.type = "button";
    next.className = "ap-big-btn";
    next.textContent = last ? "All animals" : "Next animal →";
    next.addEventListener("click", () => {
      SFX.playTap();
      afterLevel(true, () => {
        if (last) openPicker();
        else launchLevel(levelIndex + 1);
      });
    });

    const see = document.createElement("button");
    see.type = "button";
    see.className = "ap-big-btn quiet";
    see.textContent = "Watch the 3D party";
    see.addEventListener("click", () => {
      SFX.playTap();
      hideWin = true;
      renderModal();
    });

    sheet.append(party, title, text, next, see);
    overlay.appendChild(sheet);
    modalRoot.appendChild(overlay);
  }
}

function render() {
  mainEl.setAttribute("data-screen", screen);
  sfxBtn.textContent = SFX.isMuted() ? "🔇" : "🔊";
  sfxBtn.setAttribute("aria-label", SFX.isMuted() ? "Unmute sound" : "Mute sound");

  if (screen === "pick") {
    pickerShell.hidden = false;
    boardShell.hidden = true;
    controlsShell.hidden = true;
    renderPicker();
  } else {
    pickerShell.hidden = true;
    boardShell.hidden = false;
    controlsShell.hidden = false;
    renderPlay();
  }
  renderModal();
}

howtoBtn.addEventListener("click", () => {
  SFX.playTap();
  howtoOpen = true;
  renderModal();
});

sfxBtn.addEventListener("click", () => {
  SFX.toggleMuted();
  if (!SFX.isMuted()) SFX.playTap();
  render();
});

/* Keyboard support for iPad keyboards & desktop */
window.addEventListener("keydown", (e) => {
  if (screen !== "play" || howtoOpen || (justSolved && !hideWin)) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const current = puzzle();
  const up = e.key.toUpperCase();
  if (current.symbols.indexOf(up) !== -1) {
    e.preventDefault();
    enterSymbol(up);
    return;
  }
  if (e.key === "Backspace" || e.key === "Delete") {
    e.preventDefault();
    erase();
    return;
  }
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    const n = current.size;
    let idx = selected == null ? 0 : selected;
    let r = Math.floor(idx / n);
    let c = idx % n;
    if (e.key === "ArrowUp") r = (r + n - 1) % n;
    else if (e.key === "ArrowDown") r = (r + 1) % n;
    else if (e.key === "ArrowLeft") c = (c + n - 1) % n;
    else if (e.key === "ArrowRight") c = (c + 1) % n;
    selected = r * n + c;
    render();
  }
});

/* Boot Three.js 3D Storybook Meadow */
try {
  meadow3d = new MeadowStage3D(meadowCanvas, {
    onAnimalTap: (animalId) => {
      SFX.playTap();
      if (screen === "pick") {
        const idx = ALL_PUZZLES.findIndex((p) => p.id === animalId);
        if (idx !== -1) launchLevel(idx);
      }
    }
  });
  meadow3d.setParadeMode(loadSolved());
} catch (_) {
  meadow3d = null;
}

window.addEventListener("jw-style-change", render);
render();
