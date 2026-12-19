/* ColorKu 3D — Full Three.js Wooden ColorKu controller.
   Preserves colorku/engine.js, JoyceBrainBreaks, JoyceStyle, and localStorage keys. */

import { ColorKuBoard3D, MARBLE_PALETTE } from "./board3d.js";
import * as SFX from "./sfx.js";

const SIZES = [
  { size: 4, label: "4×4", name: "Little" },
  { size: 6, label: "6×6", name: "Bigger" },
  { size: 9, label: "9×9", name: "Giant" }
];

const canvas = document.getElementById("colorku-canvas");
const sizesEl = document.getElementById("ck-sizes");
const statusEl = document.getElementById("ck-status");
const paletteEl = document.getElementById("ck-palette");
const progressPill = document.getElementById("ck-progress-pill");
const viewPill = document.getElementById("ck-view-pill");
const numPill = document.getElementById("ck-num-pill");
const sfxBtn = document.getElementById("sfx-btn");
const howtoBtn = document.getElementById("howto-btn");
const btnNotes = document.getElementById("btn-notes");
const btnUndo = document.getElementById("btn-undo");
const btnErase = document.getElementById("btn-erase");
const btnHint = document.getElementById("btn-hint");
const btnNew = document.getElementById("btn-new");
const modalRoot = document.getElementById("ck-modal-root");
const fallbackEl = document.getElementById("ck-fallback");

let size = 9;
let boxRows = 3;
let boxCols = 3;
let givens = [];
let cells = [];
let solution = null;
let notes = [];
let history = [];
let selected = null;
let notesMode = false;
let showNumbers = false;
let topDown = false;
let message = "";
let howtoOpen = false;
let justSolved = false;
let hideWin = false;
let levelEnding = false;
let dealing = false;
let board3d = null;

function childKey() {
  const settings = window.KIDS_SETTINGS;
  if (settings && settings.childKey) return settings.childKey;
  return "joyce";
}

function childName() {
  const settings = window.KIDS_SETTINGS;
  if (settings && settings.childName) return settings.childName;
  if (window.KIDS_CHAT && window.KIDS_CHAT.kidName) return window.KIDS_CHAT.kidName;
  return "friend";
}

function tone(key, fallback, vars) {
  if (window.JoyceStyle && typeof window.JoyceStyle.t === "function") {
    return window.JoyceStyle.t(key, fallback, vars);
  }
  return fallback;
}

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (_) {
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (_) {}
}

function boardKey() {
  return "jw-marble-" + childKey();
}

function howtoKey() {
  return "jw-marble-howto-" + childKey();
}

function prefsKey() {
  return "jw-marble-prefs-" + childKey();
}

function emptyNotes(total) {
  return Array.from({ length: total }, () => []);
}

function breakLevel() {
  if (size === 9) return 8;
  if (size === 6) return 5;
  return 3;
}

function afterLevel(won, next) {
  if (levelEnding) return;
  levelEnding = true;
  justSolved = false;
  hideWin = false;
  const level = breakLevel();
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

function isDirty() {
  for (let i = 0; i < cells.length; i++) {
    if (!givens[i] && cells[i]) return true;
  }
  return false;
}

function save() {
  safeSet(boardKey(), JSON.stringify({
    size,
    givens,
    cells,
    notes
  }));
}

function savePrefs() {
  safeSet(prefsKey(), JSON.stringify({ showNumbers, topDown }));
}

function loadPrefs() {
  try {
    const raw = JSON.parse(safeGet(prefsKey()) || "{}");
    showNumbers = !!raw.showNumbers;
    topDown = !!raw.topDown;
  } catch (_) {}
}

function load() {
  const raw = safeGet(boardKey());
  if (!raw || !window.MarbleEngine) return null;
  try {
    const data = JSON.parse(raw);
    const info = window.MarbleEngine.spec(data.size);
    if (!info) return null;
    const total = info.n * info.n;
    if (!Array.isArray(data.givens) || !Array.isArray(data.cells) || data.givens.length !== total || data.cells.length !== total) {
      return null;
    }
    for (let i = 0; i < total; i++) {
      const g = data.givens[i] | 0;
      const v = data.cells[i] | 0;
      if (g < 0 || g > info.n || v < 0 || v > info.n) return null;
      if (g && v !== g) return null;
    }
    if (Object.keys(window.MarbleEngine.conflicts(data.givens, data.size)).length) return null;
    const loadedNotes = Array.isArray(data.notes) && data.notes.length === total
      ? data.notes.map((arr) => (Array.isArray(arr) ? arr.filter((x) => x >= 1 && x <= info.n) : []))
      : emptyNotes(total);
    return { size: data.size, givens: data.givens, cells: data.cells, notes: loadedNotes };
  } catch (_) {
    return null;
  }
}

function ensureSolution() {
  if (solution && solution.length === size * size) return solution;
  if (!window.MarbleEngine) return null;
  const res = window.MarbleEngine.countSolutions(givens, size, 1);
  if (res && res.solution) {
    solution = res.solution;
  }
  return solution;
}

function pushUndo() {
  history.push({
    cells: cells.slice(),
    notes: notes.map((arr) => arr.slice())
  });
  if (history.length > 40) history.shift();
}

function clearPeerNotes(index, ballId) {
  const r = Math.floor(index / size);
  const c = index % size;
  const br0 = Math.floor(r / boxRows) * boxRows;
  const bc0 = Math.floor(c / boxCols) * boxCols;

  for (let i = 0; i < size; i++) {
    removeNoteAt(r * size + i, ballId);
    removeNoteAt(i * size + c, ballId);
  }
  for (let rr = br0; rr < br0 + boxRows; rr++) {
    for (let cc = bc0; cc < bc0 + boxCols; cc++) {
      removeNoteAt(rr * size + cc, ballId);
    }
  }
}

function removeNoteAt(idx, ballId) {
  const arr = notes[idx];
  if (!arr || !arr.length) return;
  const pos = arr.indexOf(ballId);
  if (pos !== -1) arr.splice(pos, 1);
}

function applyBoard(givensIn, cellsIn, nextSize, rows, cols, notesIn = null, solutionIn = null, cascade = false) {
  size = nextSize;
  boxRows = rows;
  boxCols = cols;
  givens = givensIn.slice();
  cells = cellsIn.slice();
  notes = notesIn ? notesIn.map((a) => a.slice()) : emptyNotes(size * size);
  solution = solutionIn ? solutionIn.slice() : null;
  history = [];
  selected = null;
  hideWin = false;

  const state = window.MarbleEngine.assess(cells, size);
  justSolved = !!state.solved;
  message = justSolved
    ? tone("marble.win", "You did it!")
    : tone("marble.start", "Tap a wooden dimple, then tap a marble.");

  if (board3d) {
    board3d.buildBoard(size, boxRows, boxCols, givens);
    board3d.setShowNumbers(showNumbers);
    board3d.setTopDown(topDown);
    board3d.syncState({
      cells,
      givens,
      notes,
      bad: state.bad,
      selected,
      animateNew: cascade,
      dealCascade: cascade
    });
    if (justSolved) board3d.triggerWinCelebration();
  }
}

function finishDeal(nextSize) {
  const made = window.MarbleEngine.generate(nextSize);
  applyBoard(made.givens, made.givens, made.size, made.boxRows, made.boxCols, null, made.solution, true);
  justSolved = false;
  dealing = false;
  message = tone("marble.start", "Tap a wooden dimple, then tap a marble.");
  save();
  renderUI();
}

function deal(nextSize) {
  dealing = true;
  justSolved = false;
  hideWin = false;
  selected = null;
  if (nextSize >= 9) {
    message = tone("marble.mixing", "Polishing fresh marbles…");
    renderUI();
    window.setTimeout(() => finishDeal(nextSize), 35);
    return;
  }
  finishDeal(nextSize);
}

function requestDeal(nextSize) {
  if (dealing || levelEnding) return;
  if (justSolved) {
    afterLevel(true, () => deal(nextSize));
    return;
  }
  if (isDirty()) {
    afterLevel(false, () => deal(nextSize));
    return;
  }
  deal(nextSize);
}

function selectCell(cellIndex) {
  if (dealing || justSolved) return;
  selected = cellIndex;
  SFX.playSelect();
  if (givens[cellIndex]) {
    message = tone("marble.starter", "Gold-ring marbles are starters. Tap an empty dimple.");
  } else {
    message = notesMode
      ? "Notes on: tap colors to tuck mini beads."
      : tone("marble.now", "Now tap a glossy marble.");
  }
  sync3D(false);
  renderUI();
}

function place(ballId) {
  if (dealing || justSolved) return;
  if (selected == null) {
    message = tone("marble.first", "Tap an empty wooden dimple first.");
    renderUI();
    return;
  }
  if (givens[selected]) {
    message = tone("marble.starter", "Gold-ring marbles are starters. Pick an empty dimple.");
    SFX.playClash();
    renderUI();
    return;
  }

  pushUndo();

  if (notesMode) {
    if (cells[selected]) cells[selected] = 0;
    const arr = notes[selected] || (notes[selected] = []);
    const pos = arr.indexOf(ballId);
    if (pos === -1) arr.push(ballId);
    else arr.splice(pos, 1);
    SFX.playPlace(ballId, true);
    message = "Tucked mini note beads.";
    save();
    sync3D(false);
    renderUI();
    return;
  }

  cells[selected] = ballId;
  notes[selected] = [];
  clearPeerNotes(selected, ballId);

  const state = window.MarbleEngine.assess(cells, size);
  if (state.solved) {
    justSolved = true;
    message = tone("marble.win", "You did it!");
    SFX.playWin();
    if (board3d) board3d.triggerWinCelebration();
  } else if (state.bad[selected]) {
    message = tone("marble.clash", "That color is already in the row, column, or box.");
    SFX.playClash();
  } else if (Object.keys(state.bad).length) {
    message = tone("marble.pink", "A glowing red cell needs a different marble.");
    SFX.playPlace(ballId, false);
  } else {
    message = tone("marble.nice", "Nice drop!");
    SFX.playPlace(ballId, false);
  }

  save();
  sync3D(true);
  renderUI();
}

function erase() {
  if (dealing || justSolved) return;
  if (selected == null) {
    message = tone("marble.first", "Tap a dimple first.");
    renderUI();
    return;
  }
  if (givens[selected]) {
    message = tone("marble.starter", "Gold-ring marbles are starters. Pick an empty dimple.");
    SFX.playClash();
    renderUI();
    return;
  }
  if (!cells[selected] && !(notes[selected] && notes[selected].length)) return;

  pushUndo();
  cells[selected] = 0;
  notes[selected] = [];
  SFX.playErase();
  const state = window.MarbleEngine.assess(cells, size);
  message = Object.keys(state.bad).length
    ? tone("marble.pink", "A glowing red cell needs a different marble.")
    : tone("marble.now", "Dimple cleared. Tap a marble.");
  save();
  sync3D(false);
  renderUI();
}

function undo() {
  if (dealing || justSolved || !history.length) return;
  const prev = history.pop();
  cells = prev.cells;
  notes = prev.notes;
  SFX.playErase();
  const state = window.MarbleEngine.assess(cells, size);
  message = Object.keys(state.bad).length
    ? tone("marble.pink", "A glowing red cell needs a different marble.")
    : "Stepped back one move.";
  save();
  sync3D(false);
  renderUI();
}

function giveHint() {
  if (dealing || justSolved) return;
  const sol = ensureSolution();
  if (!sol) return;

  // Prefer the selected empty/wrong cell, otherwise pick an empty or wrong cell
  let target = null;
  if (selected != null && !givens[selected] && cells[selected] !== sol[selected]) {
    target = selected;
  } else {
    for (let i = 0; i < cells.length; i++) {
      if (!givens[i] && cells[i] === 0) {
        target = i;
        break;
      }
    }
    if (target == null) {
      for (let i = 0; i < cells.length; i++) {
        if (!givens[i] && cells[i] !== sol[i]) {
          target = i;
          break;
        }
      }
    }
  }
  if (target == null) return;

  pushUndo();
  selected = target;
  const rightBall = sol[target];
  cells[target] = rightBall;
  notes[target] = [];
  clearPeerNotes(target, rightBall);

  const state = window.MarbleEngine.assess(cells, size);
  if (state.solved) {
    justSolved = true;
    message = tone("marble.win", "You did it!");
    SFX.playWin();
    if (board3d) board3d.triggerWinCelebration();
  } else {
    const ball = MARBLE_PALETTE[rightBall - 1];
    message = "Hint: placed a " + (ball ? ball.name : "matching") + " marble!";
    SFX.playHint();
  }

  save();
  sync3D(true);
  if (board3d) board3d.flashHint(target);
  renderUI();
}

function sync3D(animateNew) {
  if (!board3d || !window.MarbleEngine) return;
  const state = window.MarbleEngine.assess(cells, size);
  board3d.syncState({
    cells,
    givens,
    notes,
    bad: state.bad,
    selected,
    animateNew
  });
}

function makeBallEl(id, withNumber) {
  const ball = document.createElement("span");
  ball.className = "ball b" + id;
  ball.setAttribute("aria-hidden", "true");
  if (withNumber) {
    const num = document.createElement("span");
    num.className = "ball-num";
    num.textContent = String(id);
    ball.appendChild(num);
  }
  return ball;
}

function renderSizes() {
  sizesEl.innerHTML = "";
  for (const item of SIZES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ck-size-btn";
    btn.setAttribute("aria-pressed", item.size === size ? "true" : "false");
    btn.textContent = item.label;
    btn.title = item.name + " (" + item.label + ")";
    btn.addEventListener("click", () => {
      if (item.size === size && !justSolved && !isDirty()) return;
      SFX.playSelect();
      requestDeal(item.size);
    });
    sizesEl.appendChild(btn);
  }
}

function renderPalette() {
  paletteEl.innerHTML = "";
  paletteEl.setAttribute("data-count", String(size));

  const counts = new Array(size + 1).fill(0);
  for (let i = 0; i < cells.length; i++) {
    const v = cells[i] | 0;
    if (v >= 1 && v <= size) counts[v]++;
  }

  const selVal = selected != null ? (cells[selected] | 0) : 0;
  const selNotes = selected != null && notes[selected] ? notes[selected] : [];

  for (let i = 0; i < size; i++) {
    const ball = MARBLE_PALETTE[i];
    const remaining = Math.max(0, size - counts[ball.id]);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ck-ball-btn";
    btn.setAttribute("data-ball", String(ball.id));
    btn.setAttribute("aria-label", ball.name + " marble" + (showNumbers ? " " + ball.id : "") + ", " + remaining + " left");

    const isPicked = notesMode ? selNotes.indexOf(ball.id) !== -1 : selVal === ball.id;
    if (isPicked) {
      btn.classList.add("picked");
      btn.setAttribute("aria-pressed", "true");
    }
    if (!notesMode && remaining === 0) {
      btn.classList.add("done");
    }

    btn.appendChild(makeBallEl(ball.id, showNumbers));

    const badge = document.createElement("span");
    badge.className = "ck-ball-count";
    badge.textContent = remaining === 0 ? "✓" : String(remaining);
    btn.appendChild(badge);

    btn.addEventListener("click", () => place(ball.id));
    paletteEl.appendChild(btn);
  }
}

function renderModal() {
  modalRoot.innerHTML = "";
  if (howtoOpen) {
    const overlay = document.createElement("div");
    overlay.className = "ck-overlay";
    const sheet = document.createElement("div");
    sheet.className = "ck-sheet";
    const body = document.createElement("div");
    body.className = "ck-sheet-body";

    const h2 = document.createElement("h2");
    h2.textContent = tone("chrome.howto", "Instructions");
    const lead = document.createElement("p");
    lead.textContent = tone("marble.howtoLead", "Hi " + childName() + "! Place glossy marbles into the carved wooden board.", { name: childName() });

    const list = document.createElement("ol");
    const steps = [
      "Tap any empty wooden dimple on the 3D board.",
      "Tap a glossy marble in the tray to drop it in.",
      "Each color goes once in every row, every column, and every wooden box.",
      "Gold-ring dimples hold fixed starter marbles.",
      "Use Notes to tuck tiny candidate beads into a dimple, or tap 123 to show numbers."
    ];
    for (const step of steps) {
      const li = document.createElement("li");
      li.textContent = step;
      list.appendChild(li);
    }

    const ex = document.createElement("div");
    ex.className = "ck-example";
    ex.setAttribute("aria-hidden", "true");
    [1, 2, 4, 5, 7].forEach((id) => ex.appendChild(makeBallEl(id, showNumbers)));

    body.append(h2, lead, list, ex);

    const go = document.createElement("button");
    go.type = "button";
    go.className = "ck-big-btn";
    go.textContent = tone("marble.go", "Let's play");
    go.addEventListener("click", () => {
      SFX.playSelect();
      safeSet(howtoKey(), "yes");
      howtoOpen = false;
      renderModal();
    });

    sheet.append(body, go);
    overlay.appendChild(sheet);
    modalRoot.appendChild(overlay);
  } else if (justSolved && !hideWin) {
    const overlay = document.createElement("div");
    overlay.className = "ck-overlay";
    const sheet = document.createElement("div");
    sheet.className = "ck-sheet ck-yay";

    const party = document.createElement("div");
    party.className = "ck-party-balls";
    party.setAttribute("aria-hidden", "true");
    for (let i = 1; i <= size; i++) {
      party.appendChild(makeBallEl(i, showNumbers));
    }

    const h2 = document.createElement("h2");
    h2.textContent = tone("marble.win", "You did it!");
    const text = document.createElement("p");
    text.textContent = tone("marble.happy", "Every glossy marble is in its perfect wooden dimple!");

    const again = document.createElement("button");
    again.type = "button";
    again.className = "ck-big-btn";
    again.textContent = tone("marble.again", "New puzzle");
    again.addEventListener("click", () => {
      SFX.playSelect();
      requestDeal(size);
    });

    const see = document.createElement("button");
    see.type = "button";
    see.className = "ck-big-btn quiet";
    see.textContent = tone("marble.see", "Admire 3D board");
    see.addEventListener("click", () => {
      SFX.playSelect();
      hideWin = true;
      renderModal();
    });

    sheet.append(party, h2, text, again, see);
    overlay.appendChild(sheet);
    modalRoot.appendChild(overlay);
  }
}

function renderUI() {
  if (!window.MarbleEngine) return;
  const state = window.MarbleEngine.assess(cells, size);
  const badCount = Object.keys(state.bad).length;

  statusEl.textContent = message;
  statusEl.className = "ck-status" + (state.solved ? " win" : (badCount ? " warn" : ""));

  let filled = 0;
  for (let i = 0; i < cells.length; i++) if (cells[i]) filled++;
  progressPill.textContent = filled + " / " + (size * size);

  viewPill.textContent = topDown ? "📐 Top View" : "📐 3D View";
  viewPill.setAttribute("aria-pressed", topDown ? "true" : "false");

  numPill.setAttribute("aria-pressed", showNumbers ? "true" : "false");

  sfxBtn.textContent = SFX.isMuted() ? "🔇" : "🔊";
  sfxBtn.setAttribute("aria-label", SFX.isMuted() ? "Unmute sound" : "Mute sound");

  btnNotes.setAttribute("aria-pressed", notesMode ? "true" : "false");
  btnUndo.disabled = history.length === 0 || justSolved;

  renderSizes();
  renderPalette();
  renderModal();
}

/* Wire topbar & control buttons */
sfxBtn.addEventListener("click", () => {
  SFX.toggleMuted();
  if (!SFX.isMuted()) SFX.playSelect();
  renderUI();
});

howtoBtn.addEventListener("click", () => {
  SFX.playSelect();
  howtoOpen = true;
  renderModal();
});

viewPill.addEventListener("click", () => {
  SFX.playSelect();
  topDown = !topDown;
  savePrefs();
  if (board3d) board3d.setTopDown(topDown);
  renderUI();
});

numPill.addEventListener("click", () => {
  SFX.playSelect();
  showNumbers = !showNumbers;
  savePrefs();
  if (board3d) board3d.setShowNumbers(showNumbers);
  renderUI();
});

btnNotes.addEventListener("click", () => {
  SFX.playSelect();
  notesMode = !notesMode;
  message = notesMode ? "Notes on: tap colors to tuck mini beads." : "Notes off: tap a marble to place it.";
  renderUI();
});

btnUndo.addEventListener("click", undo);
btnErase.addEventListener("click", erase);
btnHint.addEventListener("click", giveHint);
btnNew.addEventListener("click", () => {
  SFX.playSelect();
  requestDeal(size);
});

/* Keyboard support for iPad keyboards & desktop */
window.addEventListener("keydown", (e) => {
  if (howtoOpen || (justSolved && !hideWin)) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key;
  if (key >= "1" && key <= "9") {
    const val = parseInt(key, 10);
    if (val <= size) {
      e.preventDefault();
      place(val);
    }
    return;
  }
  if (key === "Backspace" || key === "Delete" || key === "0") {
    e.preventDefault();
    erase();
    return;
  }
  if (key === "n" || key === "N") {
    notesMode = !notesMode;
    renderUI();
    return;
  }
  if (key === "z" || key === "Z") {
    undo();
    return;
  }
  if (key === "h" || key === "H") {
    giveHint();
    return;
  }
  if (key.startsWith("Arrow")) {
    e.preventDefault();
    let idx = selected == null ? 0 : selected;
    let r = Math.floor(idx / size);
    let c = idx % size;
    if (key === "ArrowUp") r = (r + size - 1) % size;
    else if (key === "ArrowDown") r = (r + 1) % size;
    else if (key === "ArrowLeft") c = (c + size - 1) % size;
    else if (key === "ArrowRight") c = (c + 1) % size;
    selectCell(r * size + c);
  }
});

/* Initialize Three.js 3D board & boot puzzle */
loadPrefs();

try {
  board3d = new ColorKuBoard3D(canvas, {
    onCellTap: (idx) => selectCell(idx)
  });
} catch (err) {
  fallbackEl.hidden = false;
  fallbackEl.textContent = "3D board could not start on this browser.";
}

if (window.MarbleEngine) {
  const saved = load();
  if (saved) {
    const info = window.MarbleEngine.spec(saved.size);
    applyBoard(saved.givens, saved.cells, saved.size, info.br, info.bc, saved.notes, null, false);
  } else {
    const made = window.MarbleEngine.generate(9);
    applyBoard(made.givens, made.givens, made.size, made.boxRows, made.boxCols, null, made.solution, true);
    justSolved = false;
    message = tone("marble.start", "Tap a wooden dimple, then tap a marble.");
    save();
  }
}

window.addEventListener("jw-style-change", renderUI);
renderUI();
