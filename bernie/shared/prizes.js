/* Persistent Trophy & Prize Shelf for Bernie's 5 games.
   Stores progress & unlocked prizes in localStorage under "bernie.prizes.v1".
   Self-contained inline SVG illustrations — zero external CDNs, zero autoplay. */
(function (root) {
  var DEFAULT_KEY = "bernie.prizes.v1";

  function safeStorage(candidate) {
    if (candidate && typeof candidate.getItem === "function" && typeof candidate.setItem === "function") {
      return candidate;
    }
    try {
      if (root && root.localStorage &&
          typeof root.localStorage.getItem === "function" &&
          typeof root.localStorage.setItem === "function") {
        return root.localStorage;
      }
    } catch (err) { /* storage unavailable */ }
    return null;
  }

  function svgUri(inner) {
    var raw = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      '<defs>' +
      '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fff4a3"/><stop offset="0.45" stop-color="#ffd234"/><stop offset="1" stop-color="#b86b08"/>' +
      '</linearGradient>' +
      '<linearGradient id="s" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#f8fafc"/><stop offset="0.5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#475569"/>' +
      '</linearGradient>' +
      '<linearGradient id="r" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ff8f6b"/><stop offset="0.5" stop-color="#dc2626"/><stop offset="1" stop-color="#7f1d1d"/>' +
      '</linearGradient>' +
      '<linearGradient id="b" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#1d4ed8"/>' +
      '</linearGradient>' +
      '<linearGradient id="w" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#8b5a2b"/><stop offset="1" stop-color="#451a03"/>' +
      '</linearGradient>' +
      '</defs>' + inner + '</svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(raw);
  }

  function prizeArt(kind) {
    switch (kind) {
      case "hardhat":
        return svgUri(
          '<ellipse cx="50" cy="84" rx="34" ry="7" fill="rgba(40,24,6,0.22)"/>' +
          '<path d="M18 62 C18 30 34 20 50 20 C66 20 82 30 82 62 Z" fill="url(#g)" stroke="#6b3b06" stroke-width="4"/>' +
          '<path d="M44 21 H56 V58 H44 Z" fill="#fff4a3" stroke="#8a5209" stroke-width="2.5"/>' +
          '<rect x="10" y="59" width="80" height="12" rx="6" fill="url(#g)" stroke="#6b3b06" stroke-width="4"/>' +
          '<circle cx="50" cy="40" r="6" fill="url(#r)" stroke="#fff" stroke-width="2"/>' +
          '<path d="M29 36 C32 29 37 26 40 25" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.8"/>'
        );
      case "bucket":
        return svgUri(
          '<ellipse cx="50" cy="85" rx="34" ry="7" fill="rgba(40,24,6,0.22)"/>' +
          '<path d="M22 36 L34 24 H76 L72 72 Q68 80 50 80 H26 Q18 76 18 64 Z" fill="url(#g)" stroke="#6b3b06" stroke-width="4" stroke-linejoin="round"/>' +
          '<path d="M18 64 L8 60 L16 70 L8 72 L22 76" fill="url(#s)" stroke="#334155" stroke-width="3" stroke-linejoin="round"/>' +
          '<path d="M34 34 H66" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.75"/>' +
          '<polygon points="48,40 51,48 60,48 53,53 55,61 48,56 41,61 43,53 36,48 45,48" fill="#fff6bf" stroke="#8a5209" stroke-width="2"/>'
        );
      case "tracks":
        return svgUri(
          '<ellipse cx="50" cy="88" rx="28" ry="6" fill="rgba(40,24,6,0.2)"/>' +
          '<path d="M36 8 L46 38 L54 38 L64 8 Z" fill="url(#b)" stroke="#1e3a8a" stroke-width="3" stroke-linejoin="round"/>' +
          '<circle cx="50" cy="56" r="28" fill="url(#g)" stroke="#6b3b06" stroke-width="4"/>' +
          '<circle cx="50" cy="56" r="21" fill="none" stroke="#fff6bf" stroke-width="2.5" stroke-dasharray="5 3"/>' +
          '<rect x="31" y="48" width="38" height="16" rx="8" fill="#334155" stroke="#0f172a" stroke-width="3"/>' +
          '<circle cx="39" cy="56" r="4" fill="url(#g)"/><circle cx="50" cy="56" r="3.5" fill="url(#s)"/><circle cx="61" cy="56" r="4" fill="url(#g)"/>'
        );
      case "digcup":
        return svgUri(
          '<ellipse cx="50" cy="88" rx="30" ry="6" fill="rgba(40,24,6,0.22)"/>' +
          '<path d="M28 24 H72 L66 56 Q62 66 50 66 Q38 66 34 56 Z" fill="url(#g)" stroke="#6b3b06" stroke-width="4" stroke-linejoin="round"/>' +
          '<path d="M29 30 C16 30 14 48 31 50" fill="none" stroke="url(#g)" stroke-width="6" stroke-linecap="round"/>' +
          '<path d="M71 30 C84 30 86 48 69 50" fill="none" stroke="url(#g)" stroke-width="6" stroke-linecap="round"/>' +
          '<rect x="44" y="64" width="12" height="12" fill="url(#g)" stroke="#6b3b06" stroke-width="3"/>' +
          '<rect x="30" y="75" width="40" height="11" rx="4" fill="url(#w)" stroke="#3b1d06" stroke-width="3"/>' +
          '<path d="M40 44 L50 32 L60 44 L56 44 L52 54 L48 54 L44 44 Z" fill="#fff6bf" stroke="#8a5209" stroke-width="2" stroke-linejoin="round"/>'
        );
      case "wrench":
        return svgUri(
          '<ellipse cx="50" cy="86" rx="30" ry="6" fill="rgba(40,24,6,0.2)"/>' +
          '<g transform="rotate(-42 50 50)">' +
          '<rect x="42" y="18" width="16" height="64" rx="6" fill="url(#g)" stroke="#6b3b06" stroke-width="4"/>' +
          '<path d="M35 16 A16 16 0 1 1 65 16 L58 24 H42 Z" fill="url(#g)" stroke="#6b3b06" stroke-width="4" stroke-linejoin="round"/>' +
          '<circle cx="50" cy="14" r="7" fill="#fff4a3"/>' +
          '<path d="M38 80 A14 14 0 1 0 62 80 L57 74 H43 Z" fill="url(#s)" stroke="#334155" stroke-width="3.5" stroke-linejoin="round"/>' +
          '<rect x="47" y="34" width="6" height="32" rx="3" fill="#fff6bf" opacity="0.8"/>' +
          '</g>'
        );
      case "turbo":
        return svgUri(
          '<ellipse cx="50" cy="86" rx="32" ry="6" fill="rgba(40,24,6,0.22)"/>' +
          '<circle cx="48" cy="50" r="28" fill="url(#s)" stroke="#1e293b" stroke-width="4"/>' +
          '<path d="M48 22 C74 22 86 38 82 54 H66 C66 42 58 34 48 34 Z" fill="url(#g)" stroke="#6b3b06" stroke-width="3.5"/>' +
          '<rect x="64" y="16" width="22" height="14" rx="4" fill="url(#r)" stroke="#7f1d1d" stroke-width="3"/>' +
          '<circle cx="48" cy="50" r="15" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/>' +
          '<path d="M48 35 L52 48 L44 48 Z M62 46 L50 51 L47 46 Z M56 62 L47 52 L52 48 Z M38 61 L46 48 L50 52 Z M34 45 L48 48 L46 53 Z" fill="url(#g)"/>' +
          '<circle cx="48" cy="50" r="5" fill="#fff6bf"/>'
        );
      case "spark":
        return svgUri(
          '<ellipse cx="50" cy="88" rx="30" ry="6" fill="rgba(40,24,6,0.22)"/>' +
          '<path d="M28 26 H72 L66 56 Q62 66 50 66 Q38 66 34 56 Z" fill="url(#g)" stroke="#6b3b06" stroke-width="4"/>' +
          '<rect x="44" y="64" width="12" height="12" fill="url(#g)" stroke="#6b3b06" stroke-width="3"/>' +
          '<rect x="30" y="75" width="40" height="11" rx="4" fill="url(#w)" stroke="#3b1d06" stroke-width="3"/>' +
          '<polygon points="53,29 39,49 49,49 45,62 61,42 51,42" fill="#fff" stroke="#8a5209" stroke-width="2" stroke-linejoin="round"/>'
        );
      case "abcstar":
        return svgUri(
          '<ellipse cx="50" cy="86" rx="32" ry="6" fill="rgba(40,24,6,0.2)"/>' +
          '<polygon points="50,10 61,35 88,38 67,56 73,82 50,69 27,82 33,56 12,38 39,35" fill="url(#g)" stroke="#6b3b06" stroke-width="4" stroke-linejoin="round"/>' +
          '<text x="50" y="57" text-anchor="middle" font-size="22" font-weight="900" font-family="Trebuchet MS, Arial, sans-serif" fill="#6b3b06">ABC</text>'
        );
      case "plugmedal":
        return svgUri(
          '<ellipse cx="50" cy="88" rx="28" ry="6" fill="rgba(40,24,6,0.2)"/>' +
          '<path d="M35 8 L46 36 H54 L65 8 Z" fill="url(#r)" stroke="#7f1d1d" stroke-width="3" stroke-linejoin="round"/>' +
          '<circle cx="50" cy="56" r="28" fill="url(#g)" stroke="#6b3b06" stroke-width="4"/>' +
          '<rect x="38" y="42" width="24" height="16" rx="5" fill="#1e293b" stroke="#fff" stroke-width="2"/>' +
          '<rect x="43" y="34" width="4" height="10" rx="1.5" fill="url(#s)"/>' +
          '<rect x="53" y="34" width="4" height="10" rx="1.5" fill="url(#s)"/>' +
          '<rect x="47" y="58" width="6" height="14" rx="2" fill="#1e293b"/>'
        );
      case "powerking":
      default:
        return svgUri(
          '<ellipse cx="50" cy="88" rx="30" ry="6" fill="rgba(40,24,6,0.22)"/>' +
          '<path d="M22 44 L30 22 L42 36 L50 18 L58 36 L70 22 L78 44 Z" fill="url(#g)" stroke="#6b3b06" stroke-width="3.5" stroke-linejoin="round"/>' +
          '<rect x="24" y="46" width="52" height="32" rx="9" fill="url(#g)" stroke="#6b3b06" stroke-width="4"/>' +
          '<polygon points="53,50 42,64 50,64 47,74 59,60 51,60" fill="#fff" stroke="#8a5209" stroke-width="2" stroke-linejoin="round"/>'
        );
    }
  }

  /* 10 collectible prizes across all 5 Bernie games (2 per game) */
  var PRIZES = [
    {
      id: "loader-builder",
      name: "Golden Hard Hat",
      game: "loader",
      gameName: "Build a Loader",
      href: "loader/index.html",
      metric: "loader_build",
      target: 1,
      unit: "build",
      icon: "⛑️",
      art: prizeArt("hardhat"),
      hint: "Build the loader"
    },
    {
      id: "golden-bucket",
      name: "Golden Bucket",
      game: "loader",
      gameName: "Build a Loader",
      href: "loader/index.html",
      metric: "loader_dump",
      target: 3,
      unit: "loads",
      icon: "🪣",
      art: prizeArt("bucket"),
      hint: "Dump 3 loads"
    },
    {
      id: "excavator-medal",
      name: "Iron Tracks Medal",
      game: "excavator",
      gameName: "Build an Excavator",
      href: "excavator/index.html",
      metric: "excavator_build",
      target: 1,
      unit: "build",
      icon: "🏅",
      art: prizeArt("tracks"),
      hint: "Build the excavator"
    },
    {
      id: "dig-champ",
      name: "Digging Champ Cup",
      game: "excavator",
      gameName: "Build an Excavator",
      href: "excavator/index.html",
      metric: "excavator_dump",
      target: 3,
      unit: "digs",
      icon: "🏆",
      art: prizeArt("digcup"),
      hint: "Dump 3 scoops"
    },
    {
      id: "engine-wrench",
      name: "Mechanic Wrench",
      game: "engine",
      gameName: "Build an Engine",
      href: "engine/index.html",
      metric: "engine_build",
      target: 1,
      unit: "build",
      icon: "🔧",
      art: prizeArt("wrench"),
      hint: "Build the engine"
    },
    {
      id: "super-turbo",
      name: "Super Turbo Cup",
      game: "engine",
      gameName: "Build an Engine",
      href: "engine/index.html",
      metric: "engine_redline",
      target: 3,
      unit: "revs",
      icon: "🏎️",
      art: prizeArt("turbo"),
      hint: "Hit redline 3 times"
    },
    {
      id: "spark-master",
      name: "Spark Master Trophy",
      game: "car-abc",
      gameName: "Car Parts ABC",
      href: "car-abc/index.html",
      metric: "car_abc_match",
      target: 5,
      unit: "parts",
      icon: "⚡",
      art: prizeArt("spark"),
      hint: "Match 5 parts"
    },
    {
      id: "abc-star",
      name: "Garage Star Cup",
      game: "car-abc",
      gameName: "Car Parts ABC",
      href: "car-abc/index.html",
      metric: "car_abc_match",
      target: 10,
      unit: "parts",
      icon: "🌟",
      art: prizeArt("abcstar"),
      hint: "Match 10 parts"
    },
    {
      id: "plug-medal",
      name: "Socket Pro Medal",
      game: "plugs",
      gameName: "Find the Right Plug",
      href: "plugs/index.html",
      metric: "plugs_match",
      target: 5,
      unit: "plugs",
      icon: "🔌",
      art: prizeArt("plugmedal"),
      hint: "Match 5 plugs"
    },
    {
      id: "power-trophy",
      name: "Power King Trophy",
      game: "plugs",
      gameName: "Find the Right Plug",
      href: "plugs/index.html",
      metric: "plugs_match",
      target: 10,
      unit: "plugs",
      icon: "👑",
      art: prizeArt("powerking"),
      hint: "Match 10 plugs"
    }
  ];

  function prizeById(id) {
    var i;
    for (i = 0; i < PRIZES.length; i++) {
      if (PRIZES[i].id === id) return PRIZES[i];
    }
    return null;
  }

  function prizesForGame(game) {
    return PRIZES.filter(function (p) { return p.game === game; });
  }

  function prizesForMetric(metric) {
    return PRIZES.filter(function (p) { return p.metric === metric; });
  }

  function emptyState() {
    return { progress: {}, unlocked: {} };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return emptyState();
    var out = { progress: {}, unlocked: {} };
    if (raw.progress && typeof raw.progress === "object") {
      Object.keys(raw.progress).forEach(function (k) {
        var n = Number(raw.progress[k]);
        out.progress[k] = isFinite(n) && n >= 0 ? Math.floor(n) : 0;
      });
    }
    if (raw.unlocked && typeof raw.unlocked === "object") {
      Object.keys(raw.unlocked).forEach(function (k) {
        var v = raw.unlocked[k];
        if (v && typeof v === "object") {
          out.unlocked[k] = {
            at: Number(v.at) || 0,
            count: Math.max(1, Math.floor(Number(v.count) || 1))
          };
        } else if (v) {
          out.unlocked[k] = { at: 0, count: 1 };
        }
      });
    }
    return out;
  }

  function createPrizeStore(opts) {
    var options = opts || {};
    var storage = safeStorage(options.storage);
    var key = options.storageKey || DEFAULT_KEY;

    function load() {
      if (!storage) return emptyState();
      try {
        var text = storage.getItem(key);
        if (!text) return emptyState();
        return normalizeState(JSON.parse(text));
      } catch (err) {
        return emptyState();
      }
    }

    function save(state) {
      if (!storage) return;
      try {
        storage.setItem(key, JSON.stringify(state));
      } catch (err) { /* quota or privacy mode */ }
    }

    var state = load();

    function getProgress(metric) {
      return state.progress[metric] || 0;
    }

    function isUnlocked(prizeId) {
      return !!state.unlocked[prizeId];
    }

    function unlockedCount() {
      var count = 0;
      var i;
      for (i = 0; i < PRIZES.length; i++) {
        if (state.unlocked[PRIZES[i].id]) count += 1;
      }
      return count;
    }

    function addProgress(metric, amount) {
      var delta = amount === undefined ? 1 : Math.floor(Number(amount) || 0);
      if (delta <= 0) return { progress: getProgress(metric), newlyUnlocked: [] };
      var nextVal = getProgress(metric) + delta;
      state.progress[metric] = nextVal;

      var newlyUnlocked = [];
      var now = Date.now();
      var candidates = prizesForMetric(metric);
      var i;
      for (i = 0; i < candidates.length; i++) {
        var p = candidates[i];
        if (!state.unlocked[p.id] && nextVal >= p.target) {
          state.unlocked[p.id] = { at: now, count: 1 };
          newlyUnlocked.push(p);
        }
      }
      save(state);
      return {
        progress: nextVal,
        newlyUnlocked: newlyUnlocked
      };
    }

    function getNextPrize(metric) {
      var val = getProgress(metric);
      var list = prizesForMetric(metric).sort(function (a, b) { return a.target - b.target; });
      var i;
      for (i = 0; i < list.length; i++) {
        if (!state.unlocked[list[i].id]) {
          return {
            prize: list[i],
            current: Math.min(val, list[i].target),
            target: list[i].target,
            allWon: false
          };
        }
      }
      var last = list[list.length - 1] || null;
      return {
        prize: last,
        current: last ? last.target : 0,
        target: last ? last.target : 0,
        allWon: true
      };
    }

    function getSnapshot() {
      var list = PRIZES.map(function (p) {
        var val = getProgress(p.metric);
        return {
          prize: p,
          unlocked: !!state.unlocked[p.id],
          progress: Math.min(val, p.target),
          totalProgress: val
        };
      });
      return {
        prizes: list,
        unlockedCount: unlockedCount(),
        totalCount: PRIZES.length
      };
    }

    function reload() {
      state = load();
      return getSnapshot();
    }

    function reset() {
      state = emptyState();
      save(state);
      return getSnapshot();
    }

    return {
      storageKey: key,
      getProgress: getProgress,
      isUnlocked: isUnlocked,
      unlockedCount: unlockedCount,
      addProgress: addProgress,
      getNextPrize: getNextPrize,
      getSnapshot: getSnapshot,
      reload: reload,
      reset: reset
    };
  }

  /* =========================================================================
     DOM HELPERS (Only run when document exists)
     ========================================================================= */
  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function defaultStore() {
    if (!api._defaultStore) api._defaultStore = createPrizeStore();
    else api._defaultStore.reload();
    return api._defaultStore;
  }

  function renderShelf(container, opts) {
    if (typeof document === "undefined" || !container) return null;
    var store = (opts && opts.store) || defaultStore();
    var snap = store.getSnapshot();

    container.innerHTML = "";
    container.classList.add("trophy-shelf");

    var head = el("div", "shelf-head");
    var title = el("span", "shelf-title");
    title.textContent = "🏆 Bernie's Trophies";
    var badge = el("span", "shelf-count");
    badge.textContent = snap.unlockedCount + " / " + snap.totalCount;
    badge.dataset.unlocked = String(snap.unlockedCount);
    badge.dataset.total = String(snap.totalCount);
    head.appendChild(title);
    head.appendChild(badge);
    container.appendChild(head);

    var grid = el("div", "shelf-grid");
    snap.prizes.forEach(function (entry) {
      var p = entry.prize;
      var slot = el("button", "shelf-slot" + (entry.unlocked ? " won" : " locked"));
      slot.type = "button";
      slot.dataset.prizeId = p.id;
      slot.dataset.unlocked = entry.unlocked ? "1" : "0";
      slot.setAttribute(
        "aria-label",
        entry.unlocked ? (p.name + " unlocked") : (p.name + " locked, " + entry.progress + " of " + p.target)
      );
      var img = el("img", "shelf-img");
      img.src = p.art;
      img.alt = "";
      img.draggable = false;
      slot.appendChild(img);

      if (!entry.unlocked) {
        var lock = el("span", "shelf-lock");
        lock.setAttribute("aria-hidden", "true");
        lock.textContent = "?";
        slot.appendChild(lock);
      } else {
        var shine = el("span", "shelf-spark");
        shine.setAttribute("aria-hidden", "true");
        shine.textContent = "✨";
        slot.appendChild(shine);
      }

      slot.addEventListener("click", function () {
        showShowcase(entry);
      });
      grid.appendChild(slot);
    });
    container.appendChild(grid);
    return snap;
  }

  function showShowcase(entry) {
    if (typeof document === "undefined" || !entry) return;
    var old = document.querySelector(".prize-modal-backdrop");
    if (old) old.remove();

    var p = entry.prize;
    var backdrop = el("div", "prize-modal-backdrop");
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", p.name);

    var card = el("div", "prize-modal-card showcase" + (entry.unlocked ? " won" : " locked"));
    var artWrap = el("div", "prize-art-wrap");
    if (entry.unlocked) artWrap.appendChild(el("div", "prize-rays"));
    var img = el("img", "prize-modal-img");
    img.src = p.art;
    img.alt = p.name;
    artWrap.appendChild(img);

    var kicker = el("p", "prize-kicker");
    kicker.textContent = entry.unlocked ? "WON!" : "TO WIN:";
    var name = el("h2", "prize-title");
    name.textContent = p.name;
    var desc = el("p", "prize-sub");
    desc.textContent = entry.unlocked
      ? ("From " + p.gameName + "!")
      : (p.hint + " (" + entry.progress + " / " + p.target + ")");

    var actions = el("div", "prize-actions");
    var playLink = el("a", "prize-btn primary");
    playLink.href = p.href;
    playLink.textContent = entry.unlocked ? "Play again!" : "Go play!";
    var closeBtn = el("button", "prize-btn ghost");
    closeBtn.type = "button";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", function () { backdrop.remove(); });
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) backdrop.remove();
    });

    actions.appendChild(playLink);
    actions.appendChild(closeBtn);
    card.appendChild(artWrap);
    card.appendChild(kicker);
    card.appendChild(name);
    card.appendChild(desc);
    card.appendChild(actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  function showWinModal(prize, opts) {
    if (typeof document === "undefined" || !prize) return null;
    var options = opts || {};
    var old = document.querySelector(".prize-modal-backdrop");
    if (old) old.remove();

    if (root.BernieAudio && typeof root.BernieAudio.playPrizeFanfare === "function") {
      root.BernieAudio.playPrizeFanfare();
    }

    var backdrop = el("div", "prize-modal-backdrop win-celebration");
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "You won " + prize.name);
    backdrop.dataset.prizeId = prize.id;

    /* Joyful confetti shower */
    var confettiLayer = el("div", "prize-confetti-layer");
    confettiLayer.setAttribute("aria-hidden", "true");
    var colors = ["#ffe14a", "#ff5a5a", "#3ecf8e", "#4aa3ff", "#ff9f1c", "#ffffff"];
    var i;
    for (i = 0; i < 42; i++) {
      var bit = el("span", "prize-confetti");
      var x = ((i * 53 + 17) % 94) + 2;
      var dur = 2.4 + ((i * 7) % 10) * 0.18;
      var delay = ((i * 13) % 14) * 0.14;
      bit.style.left = x + "%";
      bit.style.background = colors[i % colors.length];
      bit.style.animationDuration = dur.toFixed(2) + "s";
      bit.style.animationDelay = "-" + delay.toFixed(2) + "s";
      bit.style.width = (i % 3 === 0 ? 13 : 9) + "px";
      bit.style.height = (i % 3 === 0 ? 13 : 16) + "px";
      if (i % 3 === 0) bit.style.borderRadius = "50%";
      confettiLayer.appendChild(bit);
    }
    backdrop.appendChild(confettiLayer);

    var card = el("div", "prize-modal-card won");
    var artWrap = el("div", "prize-art-wrap");
    artWrap.appendChild(el("div", "prize-rays"));
    var img = el("img", "prize-modal-img");
    img.src = prize.art;
    img.alt = prize.name;
    artWrap.appendChild(img);

    var kicker = el("p", "prize-kicker");
    kicker.textContent = "YOU WON!";
    var title = el("h2", "prize-title");
    title.textContent = prize.name;
    var sub = el("p", "prize-sub");
    var store = options.store || defaultStore();
    sub.textContent = "Trophy " + store.unlockedCount() + " of " + PRIZES.length + "!";

    var actions = el("div", "prize-actions");
    var keepBtn = el("button", "prize-btn primary");
    keepBtn.type = "button";
    keepBtn.textContent = options.buttonLabel || "Keep Playing!";

    var closed = false;
    function dismiss() {
      if (closed) return;
      closed = true;
      backdrop.remove();
      if (typeof options.onContinue === "function") options.onContinue();
    }
    keepBtn.addEventListener("click", dismiss);

    actions.appendChild(keepBtn);
    if (options.hubHref) {
      var shelfLink = el("a", "prize-btn ghost");
      shelfLink.href = options.hubHref;
      shelfLink.textContent = "🏆 Shelf";
      actions.appendChild(shelfLink);
    }

    card.appendChild(artWrap);
    card.appendChild(kicker);
    card.appendChild(title);
    card.appendChild(sub);
    card.appendChild(actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    if (typeof keepBtn.focus === "function") {
      root.setTimeout(function () {
        try { keepBtn.focus(); } catch (err) {}
      }, 60);
    }
    return { dismiss: dismiss, el: backdrop };
  }

  function createProgressChip(opts) {
    if (typeof document === "undefined") return null;
    var options = opts || {};
    var store = options.store || defaultStore();
    var metric = options.metric;
    var chip = el("div", "prize-chip");
    chip.setAttribute("role", "status");
    chip.setAttribute("aria-live", "polite");

    var icon = el("img", "prize-chip-img");
    icon.alt = "";
    icon.draggable = false;

    var textWrap = el("span", "prize-chip-text");
    var label = el("span", "prize-chip-label");
    var bar = el("span", "prize-chip-bar");
    var fill = el("span", "prize-chip-fill");
    bar.appendChild(fill);
    textWrap.appendChild(label);
    textWrap.appendChild(bar);

    chip.appendChild(icon);
    chip.appendChild(textWrap);

    function update(overrideVal, overrideTarget) {
      var info = store.getNextPrize(metric);
      var p = info.prize;
      if (!p) return info;
      var cur = typeof overrideVal === "number" ? overrideVal : info.current;
      var tgt = typeof overrideTarget === "number" ? overrideTarget : info.target;
      icon.src = p.art;
      var pct = tgt > 0 ? Math.max(0, Math.min(100, (cur / tgt) * 100)) : 100;
      fill.style.width = pct + "%";
      if (info.allWon && overrideVal === undefined) {
        chip.classList.add("all-won");
        label.textContent = "🏆 Won!";
      } else {
        chip.classList.remove("all-won");
        var shortName = options.short ? "" : (" " + p.name.split(" ")[0]);
        label.textContent = Math.min(cur, tgt) + "/" + tgt + (options.unitLabel ? (" " + options.unitLabel) : shortName);
      }
      chip.dataset.prizeId = p.id;
      chip.dataset.current = String(cur);
      chip.dataset.target = String(tgt);
      return info;
    }

    update();
    return {
      el: chip,
      update: update,
      flash: function () {
        chip.classList.remove("pulse");
        if (typeof chip.offsetWidth === "number") void chip.offsetWidth;
        chip.classList.add("pulse");
      }
    };
  }

  var api = {
    DEFAULT_KEY: DEFAULT_KEY,
    PRIZES: PRIZES,
    prizeById: prizeById,
    prizesForGame: prizesForGame,
    prizesForMetric: prizesForMetric,
    createPrizeStore: createPrizeStore,
    defaultStore: defaultStore,
    renderShelf: renderShelf,
    showWinModal: showWinModal,
    createProgressChip: createProgressChip
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  root.BerniePrizes = api;
})(typeof window !== "undefined" ? window : global);
