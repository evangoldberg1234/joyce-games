// Ice Cream Scoop: seaside crossword-Sudoku waves paired with a
// Three.js 3D seaside ice cream parlor composer. Profiles and the
// scoop board stay on this device.
(function () {
  var STORE_KEY = "joyce-ice-cream-scoop";
  var HOWTO_KEY = "joyce-scoop-howto";
  var MAX_PROFILES = 4;
  var MAX_SCOOPS = 3;
  var MAX_TOPS = 3;
  var MAX_CREATIONS = 6;

  var AVATARS = ["🍦", "🐬", "🦀", "🐠", "🐧", "🐙", "🐳", "🐢"];

  var POINTS = { Easy: 10, Medium: 20, Harder: 30 };

  var FLAVORS = [
    { id: "vanilla", name: "Vanilla", color: "#fff3c4" },
    { id: "chocolate", name: "Chocolate", color: "#7a4528" },
    { id: "strawberry", name: "Strawberry", color: "#ff7aa2" },
    { id: "blueberry", name: "Blueberry", color: "#6a7dff" },
    { id: "mint", name: "Mint", color: "#7ddea0" },
    { id: "ocean", name: "Ocean", color: "#3ec6e0" }
  ];

  var CONES = [
    { id: "waffle", name: "Waffle", emoji: "🧇" },
    { id: "cup", name: "Cup", emoji: "🍨" },
    { id: "boat", name: "Boat", emoji: "⛵" }
  ];

  var DRIZZLES = [
    { id: "none", name: "None", color: "#e6eef6" },
    { id: "chocolate", name: "Choco", color: "#4a2311" },
    { id: "caramel", name: "Caramel", color: "#d98424" },
    { id: "berry", name: "Berry", color: "#d92865" }
  ];

  var WAFERS = [
    { id: "none", name: "None" },
    { id: "wafer", name: "🍪 Wafer roll" },
    { id: "heart", name: "🧡 Waffle heart" }
  ];

  var TOPPINGS = [
    { id: "cherry", name: "Cherry", emoji: "🍒", need: 0 },
    { id: "sprinkles", name: "Sprinkles", emoji: "🌈", need: 0 },
    { id: "whip", name: "Whip", emoji: "🤍", need: 0 },
    { id: "fish", name: "Gummy fish", emoji: "🐟", need: 1 },
    { id: "star", name: "Starfish", emoji: "🌟", need: 2 },
    { id: "seaweed", name: "Sea candy", emoji: "🌿", need: 3 },
    { id: "pearl", name: "Pearl", emoji: "💎", need: 4 },
    { id: "gold", name: "Gold shell", emoji: "🐚", need: 6 }
  ];

  var TOP_EMOJI = {
    cherry: "🍒",
    whip: "🤍",
    fish: "🐟",
    star: "🌟",
    seaweed: "🌿",
    pearl: "💎",
    gold: "🐚"
  };

  var app = document.getElementById("app");
  var howtoBtn = document.getElementById("howto-btn");
  var scorePill = document.getElementById("score-pill");
  var sfxBtn = document.getElementById("sfx-btn");

  /* Gentle tactile WebAudio pops/chimes. Never autoplays; created lazily on click. */
  var sfxMuted = false;
  var audioCtx = null;

  function playPop(kind) {
    if (sfxMuted) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      var notes = kind === "win"
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === "scoop"
          ? [440, 659.25]
          : kind === "warn"
            ? [240, 195]
            : [587.33];
      notes.forEach(function (freq, idx) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = kind === "warn" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.001, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.055 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.18);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.2);
      });
    } catch (err) {
      /* Audio is optional. */
    }
  }

  if (sfxBtn) {
    sfxBtn.addEventListener("click", function () {
      sfxMuted = !sfxMuted;
      sfxBtn.textContent = sfxMuted ? "🔇" : "🔊";
      sfxBtn.setAttribute("aria-pressed", sfxMuted ? "true" : "false");
      if (!sfxMuted) playPop("tap");
    });
  }

  var store = loadStore();
  var screen = active() ? "harbor" : "profiles";
  var howtoOpen = false;
  var pendingRemove = null;
  var formName = "";
  var formAvatar = "🍦";
  var formNote = "";
  var makerNote = "";
  var parlorView = "full";
  var pendingParlorOpts = null;

  var levelIndex = 0;
  var cells = [];
  var selected = null;
  var note = { key: "ice.start", fallback: "Select an empty cell, then a letter or a digit.", vars: null };

  function tone(key, fallback, vars) {
    if (window.JoyceStyle && typeof window.JoyceStyle.t === "function") {
      return window.JoyceStyle.t(key, fallback, vars);
    }
    return fallback;
  }

  function setNote(key, fallback, vars) {
    note = { key: key, fallback: fallback, vars: vars || null };
    return tone(key, fallback, vars);
  }

  function noteText() {
    return tone(note.key, note.fallback, note.vars);
  }

  var message = setNote("ice.start", "Select an empty cell, then a letter or a digit.");
  var justSolved = false;
  var lastAward = null;
  var levelEnding = false;
  var hintFlash = null;
  var hintTimer = 0;

  try {
    if (!localStorage.getItem(HOWTO_KEY)) howtoOpen = true;
  } catch (err) {
    howtoOpen = true;
  }

  howtoBtn.addEventListener("click", function () {
    howtoOpen = true;
    render();
  });

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function puzzle() {
    return PUZZLES[levelIndex];
  }

  function pointsFor(item) {
    return POINTS[item.difficulty] || 10;
  }

  function emptyStore() {
    return { activeId: null, profiles: [] };
  }

  function freshDraft() {
    return {
      cone: "waffle",
      scoops: ["strawberry", "vanilla"],
      toppings: ["whip", "sprinkles", "cherry"],
      drizzle: "chocolate",
      wafer: "wafer"
    };
  }

  function normalizeProfile(profile) {
    profile.name = cleanName(profile.name) || "Swimmer";
    if (AVATARS.indexOf(profile.avatar) === -1) profile.avatar = "🍦";
    profile.points = Math.max(0, Math.round(Number(profile.points) || 0));
    profile.solved = Array.isArray(profile.solved) ? profile.solved.filter(function (id) {
      return typeof id === "string";
    }) : [];
    profile.creations = Array.isArray(profile.creations) ? profile.creations.slice(0, MAX_CREATIONS) : [];
    profile.progress = profile.progress && typeof profile.progress === "object" ? profile.progress : {};
    if (!profile.draft || typeof profile.draft !== "object") profile.draft = freshDraft();
    if (CONES.every(function (cone) { return cone.id !== profile.draft.cone; })) {
      profile.draft.cone = "waffle";
    }
    profile.draft.scoops = Array.isArray(profile.draft.scoops) ? profile.draft.scoops.slice(0, MAX_SCOOPS) : [];
    profile.draft.toppings = Array.isArray(profile.draft.toppings) ? profile.draft.toppings.slice(0, MAX_TOPS) : [];
    if (typeof profile.draft.drizzle !== "string") profile.draft.drizzle = "chocolate";
    if (typeof profile.draft.wafer !== "string") profile.draft.wafer = "wafer";
    return profile;
  }

  function loadStore() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (!raw || !Array.isArray(raw.profiles)) return emptyStore();
      raw.profiles = raw.profiles.filter(function (profile) {
        return profile && profile.id && typeof profile.name === "string";
      }).slice(0, MAX_PROFILES);
      raw.profiles.forEach(normalizeProfile);
      if (!raw.profiles.some(function (profile) { return profile.id === raw.activeId; })) {
        raw.activeId = raw.profiles.length ? raw.profiles[0].id : null;
      }
      return raw;
    } catch (err) {
      return emptyStore();
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (err) {
      /* Private browsing can block storage. The game still plays. */
    }
  }

  function active() {
    for (var i = 0; i < store.profiles.length; i++) {
      if (store.profiles[i].id === store.activeId) return store.profiles[i];
    }
    return null;
  }

  function cleanName(raw) {
    return String(raw || "").replace(/\s+/g, " ").replace(/[<>]/g, "").trim().slice(0, 12);
  }

  function wavesCleared(profile) {
    return profile ? profile.solved.length : 0;
  }

  function toppingUnlocked(profile, topping) {
    return wavesCleared(profile) >= topping.need;
  }

  function flavorById(id) {
    for (var i = 0; i < FLAVORS.length; i++) {
      if (FLAVORS[i].id === id) return FLAVORS[i];
    }
    return FLAVORS[0];
  }

  function waveWord(n) {
    return n === 1 ? "1 wave" : n + " waves";
  }

  function letterOrderOk(values, word) {
    var letters = {};
    for (var i = 0; i < word.length; i++) letters[word.charAt(i)] = true;

    function can(pos, wordIndex) {
      if (pos === values.length) return wordIndex === word.length;
      var cell = values[pos];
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
    var list = [];
    var i;
    if (clue.dir === "row") {
      for (i = 0; i < current.size; i++) list.push(clue.index * current.size + i);
    } else {
      for (i = 0; i < current.size; i++) list.push(i * current.size + clue.index);
    }
    return list;
  }

  function onClue(current, index) {
    var size = current.size;
    var row = Math.floor(index / size);
    var col = index % size;
    for (var i = 0; i < current.clues.length; i++) {
      var clue = current.clues[i];
      if (clue.dir === "row" && clue.index === row) return true;
      if (clue.dir === "col" && clue.index === col) return true;
    }
    return false;
  }

  function conflicts(current, grid) {
    var bad = {};
    var size = current.size;

    function markDuplicates(indexes) {
      var groups = {};
      indexes.forEach(function (index) {
        var value = grid[index];
        if (!value) return;
        if (!groups[value]) groups[value] = [];
        groups[value].push(index);
      });
      Object.keys(groups).forEach(function (value) {
        if (groups[value].length > 1) {
          groups[value].forEach(function (index) {
            bad[index] = "match";
          });
        }
      });
    }

    var r;
    var c;
    for (r = 0; r < size; r++) {
      var row = [];
      for (c = 0; c < size; c++) row.push(r * size + c);
      markDuplicates(row);
    }
    for (c = 0; c < size; c++) {
      var col = [];
      for (r = 0; r < size; r++) col.push(r * size + c);
      markDuplicates(col);
    }
    var br;
    var bc;
    for (br = 0; br < size; br += current.boxRows) {
      for (bc = 0; bc < size; bc += current.boxCols) {
        var box = [];
        for (r = br; r < br + current.boxRows; r++) {
          for (c = bc; c < bc + current.boxCols; c++) box.push(r * size + c);
        }
        markDuplicates(box);
      }
    }

    var orderBroken = false;
    current.clues.forEach(function (clue) {
      var indexes = clueIndexes(current, clue);
      var values = indexes.map(function (index) { return grid[index] || ""; });
      if (!letterOrderOk(values, current.word)) {
        orderBroken = true;
        indexes.forEach(function (index) {
          var value = grid[index];
          if (value && current.word.indexOf(value) !== -1) bad[index] = bad[index] || "order";
        });
      }
    });

    return { bad: bad, orderBroken: orderBroken };
  }

  function isSolved(current, grid) {
    for (var i = 0; i < current.solution.length; i++) {
      if (grid[i] !== current.solution[i]) return false;
    }
    return true;
  }

  function isGiven(current, index) {
    return current.givens[index] !== "";
  }

  function optionsFor(current, grid, index) {
    var size = current.size;
    var r = Math.floor(index / size);
    var c = index % size;
    var used = {};
    var i;
    for (i = 0; i < size; i++) {
      if (grid[r * size + i]) used[grid[r * size + i]] = true;
      if (grid[i * size + c]) used[grid[i * size + c]] = true;
    }
    var r0 = Math.floor(r / current.boxRows) * current.boxRows;
    var c0 = Math.floor(c / current.boxCols) * current.boxCols;
    var rr;
    var cc;
    for (rr = r0; rr < r0 + current.boxRows; rr++) {
      for (cc = c0; cc < c0 + current.boxCols; cc++) {
        if (grid[rr * size + cc]) used[grid[rr * size + cc]] = true;
      }
    }
    var opts = [];
    current.symbols.forEach(function (symbol) {
      if (used[symbol]) return;
      grid[index] = symbol;
      var ok = true;
      current.clues.forEach(function (clue) {
        if (!ok) return;
        var onLine = (clue.dir === "row" && clue.index === r) || (clue.dir === "col" && clue.index === c);
        if (!onLine) return;
        var indexes = clueIndexes(current, clue);
        var values = indexes.map(function (cellIndex) { return grid[cellIndex] || ""; });
        if (!letterOrderOk(values, current.word)) ok = false;
      });
      grid[index] = "";
      if (ok) opts.push(symbol);
    });
    return opts;
  }

  function hintIndex(current) {
    var empties = [];
    var i;
    for (i = 0; i < cells.length; i++) {
      if (!cells[i]) empties.push(i);
    }
    if (!empties.length) return null;
    for (i = 0; i < empties.length; i++) {
      if (optionsFor(current, cells, empties[i]).length === 1) return empties[i];
    }
    for (i = 0; i < empties.length; i++) {
      if (onClue(current, empties[i])) return empties[i];
    }
    return empties[0];
  }

  function clearFlash() {
    window.clearTimeout(hintTimer);
    hintFlash = null;
  }

  function showFlash(index, symbol) {
    clearFlash();
    hintFlash = { index: index, symbol: symbol };
    message = setNote("ice.watch", "Watch the highlighted cell.");
    playPop("scoop");
    render();
    hintTimer = window.setTimeout(function () {
      if (!hintFlash || hintFlash.index !== index) return;
      hintFlash = null;
      message = setNote("ice.canbe", symbol + " fits that cell.", { symbol: symbol });
      render();
    }, 1300);
  }

  function grant(current) {
    var profile = active();
    var replay = profile.solved.indexOf(current.id) !== -1;
    var unlocked = [];
    if (!replay) {
      var before = profile.solved.length;
      profile.solved.push(current.id);
      profile.points += pointsFor(current);
      TOPPINGS.forEach(function (topping) {
        if (topping.need > before && topping.need <= profile.solved.length) unlocked.push(topping);
      });
    }
    delete profile.progress[current.id];
    saveStore();
    return { pts: replay ? 0 : pointsFor(current), replay: replay, unlocked: unlocked };
  }

  function saveProgress(current) {
    var profile = active();
    if (!profile) return;
    if (isSolved(current, cells)) delete profile.progress[current.id];
    else profile.progress[current.id] = cells.slice();
    saveStore();
  }

  function afterLevel(won, next) {
    if (levelEnding) return;
    levelEnding = true;
    justSolved = false;
    var level = levelIndex + 1;
    function go() {
      levelEnding = false;
      next();
    }
    if (!window.JoyceBrainBreaks || !JoyceBrainBreaks.levelEnd) {
      go();
      return;
    }
    JoyceBrainBreaks.levelEnd({ won: !!won, level: level }).then(go, go);
  }

  function launchLevel(index) {
    levelIndex = index;
    var current = puzzle();
    var profile = active();
    var saved = profile && profile.progress[current.id];
    if (Array.isArray(saved) && saved.length === current.solution.length) {
      cells = saved.map(function (value) { return typeof value === "string" ? value : ""; });
      current.givens.forEach(function (given, i) {
        if (given) cells[i] = given;
      });
      cells.forEach(function (value, i) {
        if (value && current.symbols.indexOf(value) === -1) cells[i] = current.givens[i] || "";
      });
    } else {
      cells = current.givens.slice();
    }
    selected = null;
    justSolved = false;
    lastAward = null;
    clearFlash();
    if (isSolved(current, cells)) {
      justSolved = true;
      lastAward = grant(current);
      message = setNote("ice.blank", "");
    } else {
      message = setNote("ice.start", "Select an empty cell, then a letter or a digit.");
    }
    screen = "play";
    render();
  }

  function enterSymbol(symbol) {
    var current = puzzle();
    if (justSolved || isSolved(current, cells)) return;
    if (selected === null) {
      message = setNote("ice.first", "Select a cell first.");
      render();
      return;
    }
    if (isGiven(current, selected)) {
      message = setNote("ice.starter", "That cell is given. Choose an empty one.");
      render();
      return;
    }
    cells[selected] = symbol;
    var result = conflicts(current, cells);
    var hasBad = Object.keys(result.bad).length > 0;
    if (hasBad && result.orderBroken) {
      playPop("warn");
      message = setNote("ice.order", "Read the letters in order. They spell " + current.word + ".", { word: current.word });
    } else if (hasBad) {
      playPop("warn");
      message = setNote("ice.clash", "Those two cells match. Choose a different symbol.");
    } else if (symbol === current.solution[selected]) {
      playPop("scoop");
      message = setNote("ice.nice", "That placement holds.");
    } else {
      playPop("tap");
      message = setNote("ice.keep", "Continue.");
    }
    afterMove(current);
  }

  function erase() {
    var current = puzzle();
    if (justSolved || isSolved(current, cells)) return;
    if (selected === null) {
      message = setNote("ice.first", "Select a cell first.");
      render();
      return;
    }
    if (isGiven(current, selected)) {
      message = setNote("ice.starter", "That cell is given. Choose an empty one.");
      render();
      return;
    }
    cells[selected] = "";
    playPop("tap");
    message = setNote("ice.empty", "That cell is clear.");
    afterMove(current);
  }

  function afterMove(current) {
    if (isSolved(current, cells)) {
      justSolved = true;
      message = setNote("ice.blank", "");
      lastAward = grant(current);
      playPop("win");
      burst();
    } else {
      saveProgress(current);
    }
    render();
  }

  function resetLevel() {
    var current = puzzle();
    cells = current.givens.slice();
    selected = null;
    justSolved = false;
    lastAward = null;
    clearFlash();
    message = setNote("ice.cleared", "Cleared. You may begin again.");
    saveProgress(current);
    render();
  }

  function burst() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var layer = document.createElement("div");
    layer.className = "confetti";
    var emojis = ["🍦", "🌊", "🐬", "🦀", "🐠", "🍒", "⭐", "🐳", "🎉", "🐚"];
    for (var i = 0; i < 22; i++) {
      var bit = document.createElement("span");
      bit.textContent = emojis[i % emojis.length];
      bit.style.left = Math.random() * 100 + "%";
      bit.style.animationDelay = Math.random() * 0.35 + "s";
      bit.style.fontSize = 26 + Math.random() * 22 + "px";
      layer.appendChild(bit);
    }
    document.body.appendChild(layer);
    setTimeout(function () { layer.remove(); }, 1800);
  }

  function pillClass(difficulty) {
    return "pill " + difficulty.toLowerCase();
  }

  function makeButton(label, className, onClick) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  function paintScore() {
    var profile = active();
    if (!profile || screen === "profiles") {
      scorePill.hidden = true;
      return;
    }
    scorePill.hidden = false;
    scorePill.textContent = profile.points + " scoops";
    scorePill.setAttribute("aria-label", profile.name + " has " + profile.points + " scoops");
  }

  function syncParlor3D(hostEl, draft) {
    var parlor = window.IceCreamParlor3D;
    if (!parlor) return;
    if (!hostEl || !draft) {
      parlor.pause();
      return;
    }
    parlor.mount(hostEl);
    var opts = pendingParlorOpts || {};
    pendingParlorOpts = null;
    parlor.updateTreat(draft, opts);
    if (opts.view) parlor.setView(opts.view);
  }

  function renderProfiles() {
    if (window.IceCreamParlor3D) window.IceCreamParlor3D.pause();
    var intro = el("p", "screen-intro", "Who is playing?");
    var sub = el("p", "subline", "Pick a swimmer. This device can keep " + MAX_PROFILES + ".");
    app.appendChild(intro);
    app.appendChild(sub);

    if (store.profiles.length) {
      var list = el("div", "profile-list");
      store.profiles.forEach(function (profile) {
        var card = el("div", "profile-card");
        var main = document.createElement("button");
        main.type = "button";
        main.className = "profile-main" + (profile.id === store.activeId ? " is-on" : "");
        main.appendChild(el("span", "profile-emoji", profile.avatar));
        main.appendChild(el("span", "profile-name", profile.name));
        var meta = profile.points + " scoops · " + waveWord(wavesCleared(profile));
        if (profile.id === store.activeId) meta = "Playing · " + meta;
        main.appendChild(el("span", "profile-meta", meta));
        main.addEventListener("click", function () {
          playPop("tap");
          store.activeId = profile.id;
          saveStore();
          screen = "harbor";
          pendingParlorOpts = { fitCamera: true };
          render();
        });
        var remove = makeButton("Remove", "remove-btn", function () {
          pendingRemove = profile.id;
          render();
        });
        card.appendChild(main);
        card.appendChild(remove);
        list.appendChild(card);
      });
      app.appendChild(list);
    }

    var panel = el("div", "panel");
    if (store.profiles.length >= MAX_PROFILES) {
      panel.appendChild(el("h2", null, "The boat is full"));
      panel.appendChild(el("p", "form-note", "Remove a swimmer if you want a new one."));
    } else {
      panel.appendChild(el("h2", null, store.profiles.length ? "New swimmer" : "Make your swimmer"));
      var avatars = el("div", "avatars");
      AVATARS.forEach(function (avatar) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "avatar-btn" + (formAvatar === avatar ? " is-on" : "");
        button.textContent = avatar;
        button.setAttribute("aria-label", "Avatar " + avatar);
        button.setAttribute("aria-pressed", formAvatar === avatar ? "true" : "false");
        button.addEventListener("click", function () {
          playPop("tap");
          formAvatar = avatar;
          render();
        });
        avatars.appendChild(button);
      });
      var input = document.createElement("input");
      input.className = "name-input";
      input.maxLength = 12;
      input.placeholder = "Type your name";
      input.autocomplete = "off";
      input.enterKeyHint = "done";
      input.value = formName;
      input.setAttribute("aria-label", "Your name");
      input.addEventListener("input", function () {
        formName = input.value;
      });
      input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") createProfile();
      });
      var fNote = el("p", "form-note", formNote);
      var go = makeButton("Let's splash!", "big-btn sun", createProfile);
      panel.appendChild(avatars);
      panel.appendChild(input);
      panel.appendChild(fNote);
      panel.appendChild(go);
    }
    app.appendChild(panel);

    if (active()) {
      var backWrap = el("div", "stack-top");
      backWrap.appendChild(makeButton("Back", "big-btn ghost", function () {
        screen = "harbor";
        pendingParlorOpts = { fitCamera: true };
        render();
      }));
      app.appendChild(backWrap);
    }
  }

  function createProfile() {
    var name = cleanName(formName);
    if (!name) {
      formNote = "Type a name first.";
      render();
      return;
    }
    var taken = store.profiles.some(function (profile) {
      return profile.name.toLowerCase() === name.toLowerCase();
    });
    if (taken) {
      formNote = "That name is already swimming. Pick another.";
      render();
      return;
    }
    if (store.profiles.length >= MAX_PROFILES) return;
    var profile = normalizeProfile({
      id: "p" + Date.now().toString(36),
      name: name,
      avatar: formAvatar,
      points: 0,
      solved: [],
      creations: [],
      progress: {},
      draft: freshDraft()
    });
    store.profiles.push(profile);
    store.activeId = profile.id;
    saveStore();
    playPop("scoop");
    formName = "";
    formNote = "";
    formAvatar = "🍦";
    screen = "harbor";
    pendingParlorOpts = { fitCamera: true };
    render();
  }

  function renderRemove() {
    var profile = null;
    store.profiles.forEach(function (item) {
      if (item.id === pendingRemove) profile = item;
    });
    if (!profile) {
      pendingRemove = null;
      return;
    }
    var overlay = el("div", "overlay");
    var sheet = el("div", "sheet");
    sheet.appendChild(el("h2", null, "Remove " + profile.name + "?"));
    sheet.appendChild(el("p", null, "Their scoops and ice creams on this device go away."));
    sheet.appendChild(makeButton("Keep " + profile.name, "big-btn sun", function () {
      pendingRemove = null;
      render();
    }));
    sheet.appendChild(makeButton("Remove", "big-btn ghost", function () {
      store.profiles = store.profiles.filter(function (item) { return item.id !== profile.id; });
      if (store.activeId === profile.id) {
        store.activeId = store.profiles.length ? store.profiles[0].id : null;
      }
      pendingRemove = null;
      saveStore();
      if (!active()) screen = "profiles";
      render();
    }));
    overlay.appendChild(sheet);
    app.appendChild(overlay);
  }

  function renderHarbor() {
    var profile = active();
    var wrap = el("div", "harbor-grid");

    var card = el("div", "hello-card");
    var awning = el("div", "awning-bar");
    card.appendChild(awning);
    var preview3d = el("div", "harbor-3d");
    preview3d.id = "harbor-3d";
    card.appendChild(preview3d);
    var info = el("div", "hello-info");
    info.appendChild(el("span", "hello-avatar", profile.avatar));
    info.appendChild(el("h2", null, tone("ice.hi", "Welcome back, " + profile.name + ".", { name: profile.name })));
    info.appendChild(el("p", null, profile.points + " scoops · " + waveWord(wavesCleared(profile)) + " cleared"));
    card.appendChild(info);
    wrap.appendChild(card);

    var menu = el("div", "menu");
    menu.appendChild(makeButton("🌊 Play waves", "menu-btn play", function () {
      playPop("tap");
      screen = "levels";
      render();
    }));
    menu.appendChild(makeButton("🍦 Make 3D ice cream", "menu-btn maker", function () {
      playPop("scoop");
      makerNote = "";
      parlorView = "full";
      pendingParlorOpts = { fitCamera: true };
      screen = "maker";
      render();
    }));
    menu.appendChild(makeButton("🏆 Scoop board", "menu-btn board", function () {
      playPop("tap");
      screen = "board";
      render();
    }));
    menu.appendChild(makeButton("🐬 Switch swimmer", "menu-btn", function () {
      playPop("tap");
      screen = "profiles";
      render();
    }));
    wrap.appendChild(menu);

    app.appendChild(wrap);
    syncParlor3D(preview3d, profile.draft);
  }

  function renderLevels() {
    if (window.IceCreamParlor3D) window.IceCreamParlor3D.pause();
    app.appendChild(el("p", "screen-intro", "Pick a seaside wave"));
    app.appendChild(el("p", "subline", waveWord(wavesCleared(active())) + " cleared · " + active().points + " scoops"));
    var grid = el("div", "levels");
    var profile = active();
    PUZZLES.forEach(function (item, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "level-card";
      button.addEventListener("click", function () {
        playPop("tap");
        launchLevel(index);
      });
      button.appendChild(el("span", "level-emoji", item.emoji));
      button.appendChild(el("span", "level-title", item.title));
      button.appendChild(el("span", "level-wave", "Wave " + (index + 1)));
      var pill = el("span", pillClass(item.difficulty), item.difficulty);
      button.appendChild(pill);
      var done = profile.solved.indexOf(item.id) !== -1;
      button.appendChild(el("span", "reward", done ? "Cleared" : "Earns " + pointsFor(item) + " scoops"));
      if (done) {
        var star = el("span", "star", "⭐");
        star.setAttribute("aria-label", "Cleared");
        button.appendChild(star);
      }
      grid.appendChild(button);
    });
    app.appendChild(grid);
    var dock = el("div", "dock");
    dock.appendChild(makeButton("← Back to Harbor", "big-btn ghost", function () {
      screen = "harbor";
      pendingParlorOpts = { fitCamera: true };
      render();
    }));
    document.body.appendChild(dock);
  }

  function renderPlay() {
    if (window.IceCreamParlor3D) window.IceCreamParlor3D.pause();
    var current = puzzle();
    var result = conflicts(current, cells);
    var layout = el("div", "play-layout");

    /* Compact seaside clue header */
    var clueBar = el("div", "clue-card");
    var clueTop = el("div", "clue-top");
    clueTop.appendChild(el("span", "clue-word", current.emoji + " " + current.word));
    clueTop.appendChild(el("span", pillClass(current.difficulty), current.difficulty));
    clueTop.appendChild(el("span", "clue-say", current.say));
    clueBar.appendChild(clueTop);

    var strips = el("div", "strips");
    current.clues.forEach(function (clue) {
      var strip = el("div", "strip");
      strip.appendChild(el("span", "strip-label", clue.dir === "row" ? "Across" : "Down"));
      var boxes = el("div", "strip-cells");
      clueIndexes(current, clue).forEach(function (index) {
        var value = cells[index] || "";
        var mini = el("span", "mini-cell" + (value && current.word.indexOf(value) === -1 ? " num" : "") + (result.bad[index] ? " bad" : ""));
        mini.textContent = value;
        boxes.appendChild(mini);
      });
      strip.appendChild(boxes);
      strips.appendChild(strip);
    });
    clueBar.appendChild(strips);

    /* Sudoku Grid Card */
    var card = el("div", "board-card");
    var board = el("div", "board");
    board.style.setProperty("--n", String(current.size));
    board.setAttribute("role", "grid");
    board.setAttribute("aria-label", current.title + " puzzle");
    if (current.size <= 4) board.classList.add("cozy");
    else board.classList.add("wide");

    function addGutter(clue, className) {
      var gutter = el("div", "gutter " + className);
      if (clue) {
        gutter.appendChild(el("span", "clue-emoji", current.emoji));
        gutter.appendChild(el("span", "clue-spell", current.word));
        gutter.appendChild(el("span", "clue-dir", clue.dir === "row" ? "across" : "down"));
      }
      board.appendChild(gutter);
    }

    addGutter(null, "corner");
    var c;
    var r;
    for (c = 0; c < current.size; c++) {
      var colClue = null;
      current.clues.forEach(function (clue) {
        if (clue.dir === "col" && clue.index === c) colClue = clue;
      });
      addGutter(colClue, "col-clue");
    }
    for (r = 0; r < current.size; r++) {
      var rowClue = null;
      current.clues.forEach(function (clue) {
        if (clue.dir === "row" && clue.index === r) rowClue = clue;
      });
      addGutter(rowClue, "row-clue");
      for (c = 0; c < current.size; c++) {
        var index = r * current.size + c;
        var button = document.createElement("button");
        button.type = "button";
        button.className = "cell";
        var boxCol = Math.floor(c / current.boxCols);
        var boxRow = Math.floor(r / current.boxRows);
        if ((boxRow + boxCol) % 2 === 1) button.classList.add("shade");
        if (onClue(current, index)) button.classList.add("on-clue");
        if (c === 0) button.classList.add("edge-l");
        if (r === 0) button.classList.add("edge-t");
        if (c === current.size - 1) button.classList.add("edge-r");
        if (r === current.size - 1) button.classList.add("edge-b");
        if ((c + 1) % current.boxCols === 0 && c !== current.size - 1) button.classList.add("thick-r");
        if ((r + 1) % current.boxRows === 0 && r !== current.size - 1) button.classList.add("thick-b");
        var shown = cells[index];
        if (!shown && hintFlash && hintFlash.index === index) {
          shown = hintFlash.symbol;
          button.classList.add("flash");
        }
        if (shown) {
          button.textContent = shown;
          if (current.word.indexOf(shown) === -1) button.classList.add("num");
        }
        if (isGiven(current, index)) button.classList.add("given");
        if (selected === index) button.classList.add("selected");
        if (result.bad[index] && !isGiven(current, index)) button.classList.add("bad");
        button.setAttribute("aria-label", "Row " + (r + 1) + ", column " + (c + 1) + (cells[index] ? ", " + cells[index] : ", empty"));
        (function (cellIndex) {
          button.addEventListener("click", function () {
            if (justSolved) return;
            selected = cellIndex;
            playPop("tap");
            message = isGiven(current, cellIndex)
              ? setNote("ice.starter", "That cell is given. Choose an empty one.")
              : setNote("ice.now", "Now choose a letter or a digit.");
            render();
          });
        })(index);
        board.appendChild(button);
      }
    }
    card.appendChild(board);

    var status = el("p", "status" + (Object.keys(result.bad).length ? " warn" : ""), noteText());
    status.setAttribute("aria-live", "polite");

    var controls = el("div", "controls");
    var keypad = el("div", "keypad");
    keypad.setAttribute("role", "group");
    keypad.setAttribute("aria-label", "Letters and numbers");
    current.symbols.forEach(function (symbol) {
      var key = makeButton(symbol, "key" + (current.word.indexOf(symbol) === -1 ? " num" : ""), function () {
        enterSymbol(symbol);
      });
      keypad.appendChild(key);
    });
    keypad.appendChild(makeButton("⌫ Erase", "key erase", erase));

    var actions = el("div", "actions");
    actions.appendChild(makeButton("💡 Hint", "action hint", function () {
      var now = puzzle();
      if (justSolved || isSolved(now, cells)) return;
      var index = hintIndex(now);
      if (index == null) {
        message = setNote("ice.erase", "Clear a pink cell and try a different symbol.");
        render();
        return;
      }
      showFlash(index, now.solution[index]);
    }));
    actions.appendChild(makeButton("↺ Start over", "action reset", function () {
      var now = puzzle();
      if (justSolved || isSolved(now, cells)) {
        resetLevel();
        return;
      }
      afterLevel(false, function () { resetLevel(); });
    }));
    actions.appendChild(makeButton("🌊 Waves", "action back", function () {
      screen = "levels";
      justSolved = false;
      clearFlash();
      render();
    }));

    controls.appendChild(keypad);
    controls.appendChild(actions);

    var side = el("div", "side");
    side.appendChild(status);
    side.appendChild(controls);

    layout.appendChild(clueBar);
    layout.appendChild(card);
    layout.appendChild(side);
    app.appendChild(layout);
  }

  function renderCelebration() {
    var current = puzzle();
    var award = lastAward || { pts: 0, replay: true, unlocked: [] };
    var overlay = el("div", "overlay");
    var sheet = el("div", "sheet yay");
    sheet.appendChild(el("div", "party", current.emoji + " 🎉"));
    sheet.appendChild(el("h2", null, "You did it!"));
    var text = el("p");
    if (award.replay) {
      text.textContent = tone("ice.backHappy", "The " + current.title.toLowerCase() + " notes your return.", { title: current.title.toLowerCase() });
    } else {
      text.textContent = tone("ice.earned", "You earned " + award.pts + " scoops. Your total is " + active().points + ".", { pts: award.pts, total: active().points });
    }
    sheet.appendChild(text);
    if (award.unlocked && award.unlocked.length) {
      var names = award.unlocked.map(function (topping) { return topping.name; }).join(" and ");
      sheet.appendChild(el("p", null, "New topping: " + names + "!"));
    }
    var last = levelIndex === PUZZLES.length - 1;
    sheet.appendChild(makeButton(last ? "All waves" : "Next wave", "big-btn sun", function () {
      afterLevel(true, function () {
        if (last) {
          screen = "levels";
          justSolved = false;
          render();
        } else {
          launchLevel(levelIndex + 1);
        }
      });
    }));
    sheet.appendChild(makeButton("🍦 Make 3D ice cream", "big-btn pink", function () {
      var unlocked = award.unlocked || [];
      afterLevel(true, function () {
        makerNote = unlocked.length ? "New topping unlocked: " + unlocked.map(function (topping) { return topping.name; }).join(" and ") + "!" : "";
        screen = "maker";
        parlorView = "full";
        pendingParlorOpts = { fitCamera: true };
        justSolved = false;
        render();
      });
    }));
    sheet.appendChild(makeButton("Play again", "big-btn ghost", function () {
      afterLevel(true, function () { resetLevel(); });
    }));
    overlay.appendChild(sheet);
    app.appendChild(overlay);
  }

  /* Compact 2D thumbnail for the saved gallery cards */
  function drawTreat(host, creation) {
    var treat = el("div", "treat");
    var tops = el("div", "treat-tops");
    (creation.toppings || []).forEach(function (id) {
      if (TOP_EMOJI[id]) tops.textContent += TOP_EMOJI[id];
    });
    treat.appendChild(tops);
    var scoops = creation.scoops || [];
    for (var i = scoops.length - 1; i >= 0; i--) {
      var ball = el("div", "ball");
      var flavor = flavorById(scoops[i]);
      ball.style.backgroundColor = flavor.color;
      if (i === scoops.length - 1 && (creation.toppings || []).indexOf("sprinkles") !== -1) {
        ball.classList.add("sprinkled");
      }
      treat.appendChild(ball);
    }
    treat.appendChild(el("div", "base " + (creation.cone || "waffle")));
    host.appendChild(treat);
  }

  function renderMaker() {
    var profile = active();
    var draft = profile.draft;
    var layout = el("section", "maker-layout");

    /* Interactive 3D Seaside Boardwalk Ice Cream Parlor Stage */
    var stage = el("div", "parlor-stage");
    var awning = el("div", "awning-bar");
    stage.appendChild(awning);

    var parlorHost = el("div", "parlor-viewport");
    parlorHost.id = "parlor-viewport";
    stage.appendChild(parlorHost);

    var scoopBadge = el("span", "parlor-badge",
      draft.scoops.length
        ? draft.scoops.length + " scoop" + (draft.scoops.length === 1 ? "" : "s") + " · " + coneName(draft.cone)
        : "Empty " + coneName(draft.cone).toLowerCase() + " — add a scoop!"
    );
    stage.appendChild(scoopBadge);

    var camRow = el("div", "parlor-cams");
    var fullBtn = makeButton("🍦 Full", "cam-pill" + (parlorView === "full" ? " is-on" : ""), function () {
      parlorView = "full";
      playPop("tap");
      if (window.IceCreamParlor3D) window.IceCreamParlor3D.setView("full");
      fullBtn.classList.add("is-on");
      closeBtn.classList.remove("is-on");
    });
    var closeBtn = makeButton("🍒 Toppings", "cam-pill" + (parlorView === "closeup" ? " is-on" : ""), function () {
      parlorView = "closeup";
      playPop("tap");
      if (window.IceCreamParlor3D) window.IceCreamParlor3D.setView("closeup");
      closeBtn.classList.add("is-on");
      fullBtn.classList.remove("is-on");
    });
    var spinBtn = makeButton("✨ Spin!", "cam-pill spin-pill", function () {
      playPop("scoop");
      if (window.IceCreamParlor3D) window.IceCreamParlor3D.spinFlourish();
    });
    camRow.appendChild(fullBtn);
    camRow.appendChild(closeBtn);
    camRow.appendChild(spinBtn);
    stage.appendChild(camRow);
    layout.appendChild(stage);

    /* Right / Lower Scrollable Composer Panel */
    var composer = el("div", "maker-controls");

    if (makerNote) {
      var noteEl = el("p", "status good maker-status", makerNote);
      noteEl.setAttribute("aria-live", "polite");
      composer.appendChild(noteEl);
    }

    /* Base Cone / Cup / Boat */
    var coneSection = el("div", "maker-card");
    coneSection.appendChild(el("h2", "block-title", "1. Base"));
    var cones = el("div", "choices cones");
    CONES.forEach(function (cone) {
      var button = makeButton(cone.emoji + " " + cone.name, "choice" + (draft.cone === cone.id ? " is-on" : ""), function () {
        draft.cone = cone.id;
        playPop("scoop");
        pendingParlorOpts = { pop: true, fitCamera: true };
        saveStore();
        render();
      });
      button.setAttribute("aria-pressed", draft.cone === cone.id ? "true" : "false");
      cones.appendChild(button);
    });
    coneSection.appendChild(cones);
    composer.appendChild(coneSection);

    /* Scoops */
    var scoopSection = el("div", "maker-card");
    var scoopHead = el("div", "block-head");
    scoopHead.appendChild(el("h2", "block-title", "2. Scoops (" + draft.scoops.length + "/" + MAX_SCOOPS + ")"));
    if (draft.scoops.length) {
      scoopHead.appendChild(makeButton("Pop top", "mini-action", function () {
        draft.scoops.pop();
        playPop("tap");
        makerNote = "Took off the top scoop.";
        pendingParlorOpts = { pop: true, fitCamera: true };
        saveStore();
        render();
      }));
    }
    scoopSection.appendChild(scoopHead);

    var flavors = el("div", "choices flavors");
    FLAVORS.forEach(function (flavor) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      var swatch = el("span", "swatch");
      swatch.style.background = flavor.color;
      button.appendChild(swatch);
      button.appendChild(el("span", null, flavor.name));
      button.addEventListener("click", function () {
        if (draft.scoops.length >= MAX_SCOOPS) {
          playPop("warn");
          makerNote = "Three scoops is a tall cone! Tap Pop top to swap.";
          render();
          return;
        }
        draft.scoops.push(flavor.id);
        playPop("scoop");
        makerNote = flavor.name + " scoop added!";
        pendingParlorOpts = { pop: true, fitCamera: true };
        saveStore();
        render();
      });
      flavors.appendChild(button);
    });
    scoopSection.appendChild(flavors);
    composer.appendChild(scoopSection);

    /* Drizzle & Waffle Cookie */
    var sauceSection = el("div", "maker-card");
    sauceSection.appendChild(el("h2", "block-title", "3. Drizzle & Cookie"));
    var drizzleRow = el("div", "choices drizzles");
    DRIZZLES.forEach(function (d) {
      var on = (draft.drizzle || "none") === d.id;
      var button = document.createElement("button");
      button.type = "button";
      button.className = "choice" + (on ? " is-on" : "");
      var sw = el("span", "swatch");
      sw.style.background = d.color;
      button.appendChild(sw);
      button.appendChild(el("span", null, d.name));
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.addEventListener("click", function () {
        draft.drizzle = d.id;
        playPop("scoop");
        makerNote = d.id === "none" ? "Drizzle cleared." : d.name + " drizzle poured!";
        pendingParlorOpts = { pop: true };
        saveStore();
        render();
      });
      drizzleRow.appendChild(button);
    });
    sauceSection.appendChild(drizzleRow);

    var waferRow = el("div", "choices wafers");
    WAFERS.forEach(function (w) {
      var on = (draft.wafer || "none") === w.id;
      var button = makeButton(w.name, "choice" + (on ? " is-on" : ""), function () {
        draft.wafer = w.id;
        playPop("scoop");
        makerNote = w.id === "none" ? "Cookie taken off." : w.name + " tucked in!";
        pendingParlorOpts = { pop: true };
        saveStore();
        render();
      });
      button.setAttribute("aria-pressed", on ? "true" : "false");
      waferRow.appendChild(button);
    });
    sauceSection.appendChild(waferRow);
    composer.appendChild(sauceSection);

    /* Toppings */
    var topSection = el("div", "maker-card");
    topSection.appendChild(el("h2", "block-title", "4. Toppings (" + draft.toppings.length + "/" + MAX_TOPS + ")"));
    var tops = el("div", "choices tops");
    TOPPINGS.forEach(function (topping) {
      var open = toppingUnlocked(profile, topping);
      var on = draft.toppings.indexOf(topping.id) !== -1;
      var button = document.createElement("button");
      button.type = "button";
      button.className = "choice" + (on ? " is-on" : "") + (open ? "" : " locked");
      var label = el("span", null, topping.emoji + " " + topping.name);
      button.appendChild(label);
      if (!open) button.appendChild(el("span", "need", "Solve " + waveWord(topping.need)));
      button.setAttribute("aria-pressed", on ? "true" : "false");
      button.addEventListener("click", function () {
        if (!open) {
          playPop("warn");
          makerNote = "Solve " + waveWord(topping.need) + " to unlock " + topping.name + ".";
          render();
          return;
        }
        if (!draft.scoops.length) {
          playPop("warn");
          makerNote = "Add a scoop first.";
          render();
          return;
        }
        var at = draft.toppings.indexOf(topping.id);
        if (at !== -1) {
          draft.toppings.splice(at, 1);
          playPop("tap");
          makerNote = topping.name + " came off.";
        } else if (draft.toppings.length >= MAX_TOPS) {
          playPop("warn");
          makerNote = "Three toppings is plenty! Tap one to swap.";
        } else {
          draft.toppings.push(topping.id);
          playPop("scoop");
          makerNote = topping.name + " looks tasty!";
        }
        pendingParlorOpts = { pop: true };
        saveStore();
        render();
      });
      tops.appendChild(button);
    });
    topSection.appendChild(tops);
    composer.appendChild(topSection);

    /* Saved Creations Gallery */
    var gallery = el("div", "maker-card");
    gallery.appendChild(el("h2", "block-title", profile.name + "'s saved treats (" + profile.creations.length + "/" + MAX_CREATIONS + ")"));
    if (!profile.creations.length) {
      gallery.appendChild(el("p", "profile-meta center-note", "Tap Save ice cream below to keep your favorite cone."));
    } else {
      var row = el("div", "gallery");
      profile.creations.forEach(function (creation) {
        var card = el("div", "gallery-card");
        var view = document.createElement("button");
        view.type = "button";
        view.className = "treat-btn";
        drawTreat(view, creation);
        view.appendChild(el("span", "profile-meta", coneName(creation.cone)));
        view.addEventListener("click", function () {
          profile.draft = {
            cone: creation.cone,
            scoops: creation.scoops.slice(),
            toppings: creation.toppings.slice(),
            drizzle: creation.drizzle || "none",
            wafer: creation.wafer || "none"
          };
          playPop("scoop");
          makerNote = "Loaded! Spin it, tweak it, or save a copy.";
          pendingParlorOpts = { pop: true, fitCamera: true };
          saveStore();
          render();
        });
        var toss = makeButton("Toss", "toss", function () {
          profile.creations = profile.creations.filter(function (item) { return item.id !== creation.id; });
          makerNote = "Tossed.";
          saveStore();
          render();
        });
        card.appendChild(view);
        card.appendChild(toss);
        row.appendChild(card);
      });
      gallery.appendChild(row);
    }
    composer.appendChild(gallery);

    layout.appendChild(composer);
    app.appendChild(layout);

    syncParlor3D(parlorHost, draft);

    /* Pinned Bottom Dock */
    var dock = el("div", "dock");
    dock.appendChild(makeButton("← Harbor", "big-btn ghost", function () {
      screen = "harbor";
      pendingParlorOpts = { fitCamera: true };
      render();
    }));
    dock.appendChild(makeButton("💾 Save ice cream", "big-btn pink", function () {
      if (!draft.scoops.length) {
        playPop("warn");
        makerNote = "Add a scoop first.";
        render();
        return;
      }
      if (profile.creations.length >= MAX_CREATIONS) {
        playPop("warn");
        makerNote = "Your box is full. Toss one to save a new scoop.";
        render();
        return;
      }
      profile.creations.push({
        id: "c" + Date.now().toString(36),
        cone: draft.cone,
        scoops: draft.scoops.slice(),
        toppings: draft.toppings.slice(),
        drizzle: draft.drizzle || "none",
        wafer: draft.wafer || "none"
      });
      playPop("win");
      burst();
      makerNote = "Saved on " + profile.name + "'s profile!";
      saveStore();
      render();
    }));
    document.body.appendChild(dock);
  }

  function coneName(id) {
    for (var i = 0; i < CONES.length; i++) {
      if (CONES[i].id === id) return CONES[i].name;
    }
    return "Cone";
  }

  function renderBoard() {
    if (window.IceCreamParlor3D) window.IceCreamParlor3D.pause();
    var me = active();
    app.appendChild(el("p", "screen-intro", "Scoop board"));
    app.appendChild(el("p", "subline", "Who has the most scoops on this device?"));
    var ranked = store.profiles.slice().sort(function (a, b) {
      if (b.points !== a.points) return b.points - a.points;
      if (b.solved.length !== a.solved.length) return b.solved.length - a.solved.length;
      return a.name.localeCompare(b.name);
    });
    var list = el("div", "rank-list");
    var medals = ["🥇", "🥈", "🥉"];
    ranked.forEach(function (profile, index) {
      var row = el("div", "rank-row" + (profile.id === me.id ? " me" : ""));
      row.appendChild(el("div", "rank-place", medals[index] || String(index + 1)));
      row.appendChild(el("div", "rank-avatar", profile.avatar));
      var who = el("div");
      who.appendChild(el("div", "rank-name", profile.name));
      var ice = profile.creations.length === 1 ? "1 ice cream" : profile.creations.length + " ice creams";
      who.appendChild(el("div", "rank-meta", waveWord(wavesCleared(profile)) + " · " + ice));
      row.appendChild(who);
      row.appendChild(el("div", "rank-points", profile.points + " scoops"));
      list.appendChild(row);
    });
    app.appendChild(list);
    if (store.profiles.length < 2) {
      app.appendChild(el("p", "subline", "Add another swimmer if you want a race."));
    }
    var dock = el("div", "dock");
    dock.appendChild(makeButton("← Back to Harbor", "big-btn ghost", function () {
      screen = "harbor";
      pendingParlorOpts = { fitCamera: true };
      render();
    }));
    document.body.appendChild(dock);
  }

  function renderHowto() {
    var overlay = el("div", "overlay");
    var sheet = el("div", "sheet");
    var who = active();
    var name = who ? who.name : "friend";
    sheet.appendChild(el("h2", null, tone("ice.howtoTitle", "Instructions")));
    sheet.appendChild(el("p", null, tone("ice.howtoLead", name + ", this is a seaside crossword-Sudoku paired with a 3D ice cream parlor!", { name: name })));
    var list = document.createElement("ol");
    var steps = window.JoyceStyle && window.JoyceStyle.list ? window.JoyceStyle.list("ice.steps") : [];
    if (!steps.length) {
      steps = [
        "Choose a swimmer. That profile keeps scoops and ice creams on this device.",
        "Select an empty cell, then tap a letter or a digit.",
        "Each row, column, and bold box contains every letter and digit once.",
        "Mint cells are the clue. Read those letters in order. They spell the word. A digit may sit inside it.",
        "Finish a wave to earn scoops and unlock 3D toppings for the seaside ice cream parlor!",
        "The scoop board ranks everyone on this device."
      ];
    }
    steps.forEach(function (line) {
      list.appendChild(el("li", null, line));
    });
    sheet.appendChild(list);
    var example = el("div", "example");
    example.appendChild(el("div", null, "🍦 ICE across"));
    var row = el("div", "example-row");
    row.appendChild(el("div", "example-cell", "I"));
    row.appendChild(el("div", "example-cell num", "1"));
    row.appendChild(el("div", "example-cell", "C"));
    row.appendChild(el("div", "example-cell", "E"));
    example.appendChild(row);
    example.appendChild(el("p", null, tone("ice.example", "Read I, C, E. That spells ICE. The digit sits inside the word.")));
    sheet.appendChild(example);
    sheet.appendChild(el("p", null, tone("ice.pink", "A pink cell is a conflict. Hint reveals one cell. It does not fill the grid.")));
    sheet.appendChild(makeButton(tone("ice.go", "Begin"), "big-btn sun sticky-go", function () {
      try { localStorage.setItem(HOWTO_KEY, "yes"); } catch (err) { /* still closes */ }
      howtoOpen = false;
      render();
    }));
    overlay.appendChild(sheet);
    document.body.appendChild(overlay);
  }

  function clearDock() {
    var old = document.querySelector("body.scoop > .dock");
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function clearOverlay() {
    var old = document.querySelector("body.scoop > .overlay");
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function render() {
    clearDock();
    clearOverlay();
    app.innerHTML = "";
    paintScore();
    if (!active() && screen !== "profiles") screen = "profiles";
    if (screen === "profiles") renderProfiles();
    else if (screen === "harbor") renderHarbor();
    else if (screen === "levels") renderLevels();
    else if (screen === "play") renderPlay();
    else if (screen === "maker") renderMaker();
    else if (screen === "board") renderBoard();
    if (pendingRemove) renderRemove();
    else if (howtoOpen && screen !== "profiles") renderHowto();
    else if (screen === "play" && justSolved) renderCelebration();
  }

  window.addEventListener("scoop-parlor3d-ready", function () {
    var profile = active();
    if (!profile) return;
    if (screen === "maker") {
      var host = document.getElementById("parlor-viewport");
      if (host) syncParlor3D(host, profile.draft);
    } else if (screen === "harbor") {
      var hHost = document.getElementById("harbor-3d");
      if (hHost) syncParlor3D(hHost, profile.draft);
    }
  });

  window.addEventListener("jw-style-change", render);
  render();
})();
