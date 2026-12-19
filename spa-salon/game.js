/* Spa Salon
   Style one guest at a time in a 3D sunlit boutique salon.
   Hair is tried on the 3D mannequin, then put on the guest.
   Makeup, skincare, and nails go straight on the guest.
   Dig a hole is a silly extra station. It does not change the 40 / 20 / 5 / 0 look.
   The first finished dig adds 5 style points, kept in this game.
   Style points are not sent to the star server. The star bar only shows the real balance. */
(function () {
  var LOOKS = window.SPA_LOOKS;
  var STORE_KEY = "joyce-spa-salon";
  var HOWTO_KEY = "joyce-spa-howto";

  var app = document.getElementById("app");
  var howtoBtn = document.getElementById("howto-btn");
  var stylePill = document.getElementById("style-pill");
  var sfxBtn = document.getElementById("sfx-btn");

  var store = loadStore();
  var screen = "lobby";
  var howtoOpen = false;
  var guestId = null;
  var tab = "hair";
  var camPreset = "hair";
  var tryHair = null;
  var look = blankLook();
  var flair = { highlight: "none", accessory: "none", nailArt: "solid" };
  var note = "";
  var retrying = false;
  var report = null;
  var levelEnding = false;
  var DIG_GOAL = 8;
  var DIG_BONUS = 5;

  var HIGHLIGHT_OPTS = [
    { id: "none", label: "Natural", swatch: "#e8d2c0" },
    { id: "rosegold", label: "Rose", swatch: "#f7a9c8" },
    { id: "sunlit", label: "Gold", swatch: "#ffe38a" },
    { id: "lilac", label: "Lilac", swatch: "#c79dff" },
    { id: "ocean", label: "Aqua", swatch: "#67e0e8" }
  ];

  var ACCESSORY_OPTS = [
    { id: "none", label: "None" },
    { id: "tiara", label: "👑 Tiara" },
    { id: "bow", label: "🎀 Bow" },
    { id: "pearls", label: "🤍 Pearls" },
    { id: "stars", label: "⭐ Stars" }
  ];

  var NAIL_ART_OPTS = [
    { id: "solid", label: "Glossy" },
    { id: "glitter", label: "✨ Glitter" },
    { id: "pearls", label: "🤍 Pearls" },
    { id: "hearts", label: "💖 Hearts" },
    { id: "stars", label: "⭐ Stars" }
  ];

  var CAM_VIEWS = [
    { id: "salon", label: "🪞 Salon" },
    { id: "face", label: "✨ Face" },
    { id: "hair", label: "💇 Hair" },
    { id: "nails", label: "💅 Nails" }
  ];

  /* Gentle tactile WebAudio chimes. Created lazily ONLY on user interaction (never autoplays). */
  var sfxMuted = false;
  var audioCtx = null;

  function playChime(kind) {
    if (sfxMuted) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      var notes = kind === "win"
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === "apply"
          ? [587.33, 783.99, 987.77]
          : kind === "dig"
            ? [196, 155]
            : [523.25, 659.25];
      notes.forEach(function (freq, idx) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = kind === "dig" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.001, now + idx * 0.055);
        gain.gain.exponentialRampToValueAtTime(kind === "dig" ? 0.08 : 0.06, now + idx * 0.055 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.2);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.22);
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
      if (!sfxMuted) playChime("tap");
    });
  }

  function tone(key, fallback, vars) {
    if (window.JoyceStyle && typeof window.JoyceStyle.t === "function") {
      return window.JoyceStyle.t(key, fallback, vars);
    }
    return fallback;
  }

  var digProgress = 0;
  var digDone = false;
  var digTimer = null;
  var ignoreDigClick = false;
  var pendingStudioOpts = null;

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

  function blankLook() {
    return { hair: null, makeup: null, skin: null, nails: null };
  }

  function loadStore() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || "");
      if (!raw || typeof raw !== "object") return { best: {}, looks: {} };
      if (!raw.best || typeof raw.best !== "object") raw.best = {};
      if (!raw.looks || typeof raw.looks !== "object") raw.looks = {};
      return raw;
    } catch (err) {
      return { best: {}, looks: {} };
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (err) {
      /* Private mode can block storage. The visit still plays. */
    }
  }

  function guestById(id) {
    var i;
    for (i = 0; i < LOOKS.guests.length; i++) {
      if (LOOKS.guests[i].id === id) return LOOKS.guests[i];
    }
    return LOOKS.guests[0];
  }

  function currentGuest() {
    return guestById(guestId);
  }

  function bestFor(id) {
    var n = store.best[id];
    return typeof n === "number" ? n : null;
  }

  function digBonusPoints() {
    var n = store.digBonus;
    return typeof n === "number" && n > 0 ? n : 0;
  }

  function totalPoints() {
    var sum = 0;
    var i;
    for (i = 0; i < LOOKS.guests.length; i++) {
      var n = bestFor(LOOKS.guests[i].id);
      if (n) sum += n;
    }
    return sum + digBonusPoints();
  }

  function readyCount() {
    var count = 0;
    var i;
    for (i = 0; i < LOOKS.guests.length; i++) {
      var n = bestFor(LOOKS.guests[i].id);
      if (n != null && n >= 20) count += 1;
    }
    return count;
  }

  function makeButton(label, className, onClick) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  function paintStyle() {
    var total = totalPoints();
    stylePill.hidden = false;
    stylePill.textContent = total + " style points";
    stylePill.setAttribute("aria-label", total + " spa style points");
  }

  function openGuest(id, isRetry) {
    guestId = id;
    tab = "hair";
    camPreset = "hair";
    tryHair = null;
    look = blankLook();
    flair = { highlight: "none", accessory: "none", nailArt: "solid" };
    stopDigging();
    digProgress = 0;
    digDone = false;
    retrying = !!isRetry;
    report = null;
    var guest = guestById(id);
    note = isRetry
      ? guest.name + " is ready for another try. Match the look list."
      : "Tap a hair style. It shows up on the 3D mannequin.";
    screen = "salon";
    pendingStudioOpts = { resetCamera: "hair" };
  }

  function nextGuestAfter(id) {
    var start = 0;
    var i;
    for (i = 0; i < LOOKS.guests.length; i++) {
      if (LOOKS.guests[i].id === id) start = i;
    }
    for (i = 1; i <= LOOKS.guests.length; i++) {
      var guest = LOOKS.guests[(start + i) % LOOKS.guests.length];
      var best = bestFor(guest.id);
      if (best == null || best < 20) return guest;
    }
    return null;
  }

  function missingParts(guest) {
    var missing = [];
    if (!look.hair) missing.push("hair on " + guest.name);
    if (!look.makeup) missing.push("makeup");
    if (!look.skin) missing.push("skincare");
    if (!look.nails) missing.push("nails");
    return missing;
  }

  function copyLook() {
    return { hair: look.hair, makeup: look.makeup, skin: look.skin, nails: look.nails };
  }

  function finishLook() {
    var guest = currentGuest();
    var missing = missingParts(guest);
    if (missing.length) {
      note = "Still need " + missing.join(" and ") + ".";
      render();
      return;
    }
    var band = LOOKS.scoreLook(guest.target, copyLook());
    var prev = bestFor(guest.id);
    var improved = prev == null || band.points > prev;
    if (improved) {
      store.best[guest.id] = band.points;
      store.looks[guest.id] = copyLook();
      saveStore();
    }
    report = {
      guestId: guest.id,
      points: band.points,
      label: band.label,
      won: band.won,
      matches: band.matches,
      rows: band.rows,
      look: copyLook(),
      improved: improved,
      best: bestFor(guest.id)
    };
    screen = "score";
    note = "";
    pendingStudioOpts = { resetCamera: "score", sparkleGuest: band.points >= 20 };
    if (band.points === 40) {
      burst();
      playChime("win");
    } else if (band.won) {
      playChime("apply");
    }
    render();
  }

  function afterScore() {
    if (levelEnding || !report) return;
    levelEnding = true;
    var won = report.won;
    var level = guestById(report.guestId).level;
    var finishedId = report.guestId;
    function go() {
      levelEnding = false;
      if (won) {
        var next = nextGuestAfter(finishedId);
        if (next) openGuest(next.id, false);
        else screen = "party";
      } else {
        openGuest(finishedId, true);
      }
      render();
    }
    if (!window.JoyceBrainBreaks || !JoyceBrainBreaks.levelEnd) {
      go();
      return;
    }
    JoyceBrainBreaks.levelEnd({ won: !!won, level: level }).then(go, go);
  }

  function stopDigging() {
    if (digTimer) {
      clearInterval(digTimer);
      digTimer = null;
    }
    var scene = document.getElementById("dig-scene");
    if (scene) scene.classList.remove("is-digging");
  }

  function paintDig() {
    var scene = document.getElementById("dig-scene");
    if (!scene) return;
    scene.style.setProperty("--dug", String(digProgress));
    scene.setAttribute("data-depth", String(digProgress));
    var meter = document.getElementById("dig-meter");
    if (meter) {
      meter.setAttribute("aria-valuenow", String(digProgress));
      meter.setAttribute("aria-valuetext", digProgress + " of " + DIG_GOAL);
    }
    var fill = document.getElementById("dig-meter-fill");
    if (fill) fill.style.width = Math.round((digProgress / DIG_GOAL) * 100) + "%";
  }

  function showDigFind() {
    var scene = document.getElementById("dig-scene");
    if (scene) scene.setAttribute("data-found", "true");
    var first = digBonusPoints() === 0;
    if (first) {
      store.digBonus = DIG_BONUS;
      saveStore();
      paintStyle();
      burst();
      playChime("win");
    }
    var yay = document.getElementById("dig-yay");
    if (yay) {
      yay.hidden = false;
      yay.textContent = first
        ? tone("spa.digFirst", "Excavation complete. +" + DIG_BONUS + " style points, as advertised.", { n: DIG_BONUS })
        : tone("spa.digAgainMsg", "The same find, again.");
    }
    var live = document.getElementById("dig-note");
    if (live) {
      live.textContent = first
        ? tone("spa.digStay", "Those " + DIG_BONUS + " style points remain in this game.", { n: DIG_BONUS })
        : tone("spa.digAlready", "Those style points are already counted.");
    }
    var btn = document.getElementById("dig-btn");
    if (btn) btn.textContent = tone("spa.digAgain", "Dig again");
  }

  function digOnce() {
    if (digDone) {
      stopDigging();
      return;
    }
    digProgress += 1;
    playChime("dig");
    if (digProgress >= DIG_GOAL) {
      digProgress = DIG_GOAL;
      digDone = true;
      stopDigging();
      paintDig();
      showDigFind();
      return;
    }
    paintDig();
  }

  function resetDig() {
    digProgress = 0;
    digDone = false;
    var scene = document.getElementById("dig-scene");
    if (scene) scene.setAttribute("data-found", "false");
    paintDig();
    var yay = document.getElementById("dig-yay");
    if (yay) yay.hidden = true;
    var live = document.getElementById("dig-note");
    if (live) live.textContent = tone("spa.digHint", "Tap or hold Dig. Something is buried under the grass.");
    var btn = document.getElementById("dig-btn");
    if (btn) btn.textContent = "Dig!";
  }

  function onDigPointerDown(event) {
    if (digDone) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    ignoreDigClick = true;
    var scene = document.getElementById("dig-scene");
    if (scene) scene.classList.add("is-digging");
    digOnce();
    if (digTimer) clearInterval(digTimer);
    digTimer = setInterval(digOnce, 170);
  }

  function endDigHold() {
    stopDigging();
  }

  window.addEventListener("pointerup", endDigHold);
  window.addEventListener("pointercancel", endDigHold);

  function renderDig(tools) {
    var scene = el("div", "dig-scene");
    scene.id = "dig-scene";
    scene.setAttribute("data-found", digDone ? "true" : "false");
    scene.setAttribute("aria-label", "Cartoon hole in the grass");
    var world = el("div", "dig-world");
    world.appendChild(el("div", "dig-cloud"));
    world.appendChild(el("div", "dig-flower dig-flower-l", "🌸"));
    world.appendChild(el("div", "dig-flower dig-flower-r", "🌼"));
    world.appendChild(el("div", "dig-rock"));
    world.appendChild(el("div", "dig-grass"));
    world.appendChild(el("div", "dig-mound dig-mound-l"));
    world.appendChild(el("div", "dig-mound dig-mound-r"));
    var hole = el("div", "dig-hole");
    hole.appendChild(el("div", "dig-pit"));
    var pile = el("div", "poop");
    pile.setAttribute("aria-hidden", "true");
    pile.appendChild(el("span", "blob blob-a"));
    pile.appendChild(el("span", "blob blob-b"));
    pile.appendChild(el("span", "blob blob-c"));
    pile.appendChild(el("span", "blob blob-d"));
    hole.appendChild(pile);
    world.appendChild(hole);
    world.appendChild(el("div", "dig-shovel", "⛏️"));
    world.appendChild(el("p", "dig-mark", "Dig here"));
    scene.appendChild(world);
    tools.appendChild(scene);

    tools.appendChild(el("p", "dig-meter-label", "Dig meter"));
    var meter = el("div", "dig-meter");
    meter.id = "dig-meter";
    meter.setAttribute("role", "meter");
    meter.setAttribute("aria-label", "Dig meter");
    meter.setAttribute("aria-valuemin", "0");
    meter.setAttribute("aria-valuemax", String(DIG_GOAL));
    var fill = el("span", "dig-meter-fill");
    fill.id = "dig-meter-fill";
    meter.appendChild(fill);
    tools.appendChild(meter);

    var yay = el("p", "dig-yay", digDone ? (digBonusPoints() ? tone("spa.digFirst", "Excavation complete. +" + DIG_BONUS + " style points, as advertised.", { n: DIG_BONUS }) : tone("spa.digAgainMsg", "The same find, again.")) : "");
    yay.id = "dig-yay";
    yay.hidden = !digDone;
    tools.appendChild(yay);

    var live = el("p", "note dig-note");
    live.id = "dig-note";
    live.setAttribute("aria-live", "polite");
    if (digDone && digBonusPoints()) live.textContent = tone("spa.digStay", "Those " + DIG_BONUS + " style points remain in this game.", { n: DIG_BONUS });
    else if (digDone) live.textContent = tone("spa.digAlready", "Those style points are already counted.");
    else live.textContent = tone("spa.digHint", "Tap or hold Dig. Something is buried under the grass.");
    tools.appendChild(live);
  }

  function burst() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var layer = document.createElement("div");
    layer.className = "confetti";
    var emojis = ["💅", "💇", "💖", "🌸", "⭐", "✨", "🎀", "🫧"];
    var i;
    for (i = 0; i < 18; i++) {
      var bit = document.createElement("span");
      bit.textContent = emojis[i % emojis.length];
      bit.style.left = (i * 17) % 100 + "%";
      bit.style.animationDelay = (i % 5) * 0.08 + "s";
      layer.appendChild(bit);
    }
    document.body.appendChild(layer);
    setTimeout(function () {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 1600);
  }

  /* Compact stylized 2D portrait for lobby & party cards */
  function addHairPieces(doll, style) {
    var hair = el("div", "hair hair-" + (style || "none"));
    if (style === "bun") {
      hair.appendChild(el("span", "cap"));
      hair.appendChild(el("span", "ball"));
      hair.appendChild(el("span", "crown"));
    } else if (style === "spikes") {
      hair.appendChild(el("span", "spike"));
      hair.appendChild(el("span", "spike"));
      hair.appendChild(el("span", "spike"));
      hair.appendChild(el("span", "spike"));
      hair.appendChild(el("span", "spike"));
      hair.appendChild(el("span", "cap"));
    } else if (style === "waves") {
      hair.appendChild(el("span", "flow"));
      hair.appendChild(el("span", "bangs"));
    } else if (style === "curls") {
      var c;
      for (c = 0; c < 7; c++) hair.appendChild(el("span", "curl"));
    } else if (style === "braids") {
      var left = el("span", "braid left");
      left.appendChild(el("span", "band"));
      var right = el("span", "braid right");
      right.appendChild(el("span", "band"));
      hair.appendChild(el("span", "cap"));
      hair.appendChild(left);
      hair.appendChild(right);
    } else if (style === "bob") {
      hair.appendChild(el("span", "bob"));
      hair.appendChild(el("span", "bangs"));
    } else if (style === "plain") {
      hair.appendChild(el("span", "cap"));
    }
    doll.appendChild(hair);
  }

  function addFace(head) {
    var eyeL = el("span", "eye left");
    eyeL.appendChild(el("i"));
    var eyeR = el("span", "eye right");
    eyeR.appendChild(el("i"));
    head.appendChild(eyeL);
    head.appendChild(eyeR);
    head.appendChild(el("span", "blush left"));
    head.appendChild(el("span", "blush right"));
    head.appendChild(el("span", "mouth"));
    head.appendChild(el("span", "mask"));
    head.appendChild(el("span", "cuke left"));
    head.appendChild(el("span", "cuke right"));
    head.appendChild(el("span", "drop drop-a"));
    head.appendChild(el("span", "drop drop-b"));
    head.appendChild(el("span", "drop drop-c"));
    head.appendChild(el("span", "spark"));
    head.appendChild(el("span", "spark two"));
    head.appendChild(el("span", "star-paint", "⭐"));
  }

  function addHands(robe, skin) {
    ["left", "right"].forEach(function (side) {
      var hand = el("span", "hand " + side);
      var n;
      for (n = 0; n < 4; n++) hand.appendChild(el("i"));
      robe.appendChild(hand);
    });
    robe.style.setProperty("--skin", skin);
  }

  function mountDoll(parent, spec) {
    var guest = spec.guest;
    var hairId = spec.hairId;
    var makeupId = spec.makeupId || "none";
    var skinId = spec.skinId || "none";
    var nailId = spec.nailId;
    var hair = hairId ? LOOKS.find("hair", hairId) : null;
    var makeup = LOOKS.find("makeup", makeupId);
    var skin = LOOKS.find("skin", skinId);
    var nails = nailId ? LOOKS.find("nails", nailId) : null;
    var doll = el("div", "doll " + spec.kind);
    doll.setAttribute("data-hair", hairId || (spec.kind === "guest" ? "plain" : "none"));
    doll.setAttribute("data-makeup", spec.kind === "guest" ? makeupId : "none");
    doll.setAttribute("data-skin", spec.kind === "guest" ? skinId : "none");
    doll.style.setProperty("--skin", spec.kind === "mannequin" ? "#f6e6d6" : guest.skin);
    doll.style.setProperty("--hair", hair ? hair.color : guest.hairColor);
    doll.style.setProperty("--outfit", guest.outfit);
    doll.style.setProperty("--blush", makeup ? makeup.blush : "transparent");
    doll.style.setProperty("--lip", makeup ? makeup.lip : "#e7a090");
    doll.style.setProperty("--nail", nails ? nails.color : "#f3d2c8");
    doll.style.setProperty("--mask", skin ? skin.mask : "transparent");
    addHairPieces(doll, hairId || (spec.kind === "guest" ? "plain" : "none"));
    var head = el("div", "head");
    addFace(head);
    doll.appendChild(head);
    if (spec.kind === "guest") {
      var robe = el("div", "robe");
      robe.appendChild(el("span", "sash"));
      addHands(robe, guest.skin);
      doll.appendChild(robe);
    } else {
      doll.appendChild(el("span", "neck"));
      doll.appendChild(el("span", "pole"));
      doll.appendChild(el("span", "base"));
    }
    parent.appendChild(doll);
  }

  function syncStudio3D(hostEl, scoreMode) {
    var studio = window.SpaStudio3D;
    if (!studio) return;
    if (!hostEl) {
      studio.pause();
      return;
    }
    var guest = scoreMode && report ? guestById(report.guestId) : currentGuest();
    var activeLook = scoreMode && report ? report.look : look;
    studio.mount(hostEl);
    var opts = pendingStudioOpts || {};
    pendingStudioOpts = null;
    studio.updateLook({
      guest: guest,
      hairId: activeLook.hair,
      tryHairId: scoreMode ? null : tryHair,
      makeupId: activeLook.makeup,
      skinId: activeLook.skin,
      nailId: activeLook.nails,
      highlight: flair.highlight,
      accessory: flair.accessory,
      nailArt: flair.nailArt,
      scoreMode: !!scoreMode
    }, opts);
    if (opts.transfer) {
      studio.triggerTransferBurst();
    }
    if (opts.resetCamera) {
      studio.setCameraPreset(opts.resetCamera, true);
    } else if (opts.glideCamera) {
      studio.setCameraPreset(opts.glideCamera, false);
    }
  }

  function renderLobby() {
    if (window.SpaStudio3D) window.SpaStudio3D.pause();
    var hero = el("div", "lobby-hero");
    hero.appendChild(el("p", "kicker", tone("spa.kicker", "The 3D boutique salon is open")));
    hero.appendChild(el("h1", null, "Spa Salon"));
    hero.appendChild(el("p", "subline", tone("spa.sub", "Style 3D hair on the mannequin, pamper your guest with makeup, spa masks & glossy nails.")));
    var progress = el("p", "progress", readyCount() + " of " + LOOKS.guests.length + " guests look ready · " + totalPoints() + " style points");
    hero.appendChild(progress);
    app.appendChild(hero);

    var grid = el("div", "guest-grid");
    LOOKS.guests.forEach(function (guest) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "guest-card";
      card.id = "guest-" + guest.id;
      var best = bestFor(guest.id);
      var saved = store.looks[guest.id];
      var preview = el("div", "preview");
      mountDoll(preview, {
        kind: "guest",
        guest: guest,
        hairId: saved ? saved.hair : null,
        makeupId: saved ? saved.makeup : null,
        skinId: saved ? saved.skin : null,
        nailId: saved ? saved.nails : null
      });
      card.appendChild(preview);
      card.appendChild(el("span", "guest-name", guest.name));
      card.appendChild(el("span", "guest-wish", guest.wish));
      card.appendChild(el("span", "guest-best", best == null ? "Not styled yet" : "Best " + best + " style points"));
      if (best != null && best >= 20) card.appendChild(el("span", "ready-pill", "✨ Ready"));
      card.addEventListener("click", function () {
        playChime("tap");
        openGuest(guest.id, best != null && best < 20);
        render();
      });
      grid.appendChild(card);
    });
    app.appendChild(grid);
    if (readyCount() === LOOKS.guests.length) {
      var partyBtn = el("div", "lobby-foot");
      partyBtn.appendChild(makeButton("✨ See the sparkling salon", "big-btn warm", function () {
        screen = "party";
        render();
      }));
      app.appendChild(partyBtn);
    }
  }

  function renderSalon() {
    var guest = currentGuest();
    var salon = el("section", "salon" + (tab === "dig" ? " is-digging-tab" : ""));
    salon.setAttribute("data-screen", "salon");

    /* Interactive 3D Boutique Salon Stage (hidden when Dig station is open) */
    var studioHost = null;
    if (tab !== "dig") {
      var stage = el("div", "studio-stage");
      studioHost = el("div", "studio-viewport");
      studioHost.id = "studio-viewport";
      stage.appendChild(studioHost);

      /* Top status badges over 3D scene */
      var badges = el("div", "studio-badges");
      var hairOn = look.hair ? LOOKS.find("hair", look.hair) : null;
      var tried = tryHair ? LOOKS.find("hair", tryHair) : null;
      badges.appendChild(el("span", "studio-badge guest-badge", guest.name + ": " + (hairOn ? hairOn.name : "Waiting for hair")));
      badges.appendChild(el("span", "studio-badge man-badge", "Mannequin: " + (tried ? tried.name : "Try hair")));
      stage.appendChild(badges);

      /* Bottom camera view presets over 3D scene */
      var camBar = el("div", "cam-bar");
      camBar.setAttribute("role", "group");
      camBar.setAttribute("aria-label", "Camera views");
      CAM_VIEWS.forEach(function (view) {
        var cBtn = document.createElement("button");
        cBtn.type = "button";
        cBtn.className = "cam-pill" + (camPreset === view.id ? " is-on" : "");
        cBtn.textContent = view.label;
        cBtn.setAttribute("aria-pressed", camPreset === view.id ? "true" : "false");
        cBtn.addEventListener("click", function () {
          camPreset = view.id;
          playChime("tap");
          if (window.SpaStudio3D) window.SpaStudio3D.setCameraPreset(view.id, false);
          Array.prototype.forEach.call(camBar.querySelectorAll(".cam-pill"), function (b) {
            b.classList.toggle("is-on", b === cBtn);
            b.setAttribute("aria-pressed", b === cBtn ? "true" : "false");
          });
        });
        camBar.appendChild(cBtn);
      });
      stage.appendChild(camBar);
      salon.appendChild(stage);
    }

    /* Right / Lower Inspector Column: Wish card + Station Tools */
    var sideCol = el("div", "salon-side");

    var wish = el("div", "wish");
    var wishHead = el("div", "wish-head");
    wishHead.appendChild(el("span", "kicker", "Guest " + guest.level + " · " + guest.name));
    wishHead.appendChild(el("h2", null, guest.wish));
    wish.appendChild(wishHead);
    wish.appendChild(el("p", "wish-line", "“" + guest.line + "”"));
    var chips = el("ul", "wish-list");
    LOOKS.cats.forEach(function (cat) {
      var item = LOOKS.find(cat.id, guest.target[cat.id]);
      var picked = look[cat.id];
      var done = !!picked;
      var matched = picked && picked === guest.target[cat.id];
      var li = el("li", done ? (matched ? "is-matched" : "is-picked") : "", (matched ? "✓ " : "") + cat.emoji + " " + (item ? item.name : ""));
      chips.appendChild(li);
    });
    wish.appendChild(chips);
    if (retrying) wish.appendChild(el("p", "retry-note", "New try. Match every part of the list."));
    sideCol.appendChild(wish);

    var tools = el("div", "tools");
    var tabs = el("div", "tabs");
    var stations = LOOKS.cats.concat([{ id: "dig", label: "Dig", emoji: "⛏️" }]);
    stations.forEach(function (cat) {
      var button = document.createElement("button");
      button.type = "button";
      button.id = "tab-" + cat.id;
      button.className = "tab" + (tab === cat.id ? " is-on" : "");
      button.setAttribute("aria-pressed", tab === cat.id ? "true" : "false");
      button.textContent = cat.emoji + " " + cat.label;
      button.addEventListener("click", function () {
        stopDigging();
        tab = cat.id;
        playChime("tap");
        if (cat.id === "hair") {
          camPreset = "hair";
          pendingStudioOpts = { glideCamera: "hair" };
          note = tryHair ? "Put this hair on " + guest.name + " when you like it." : "Tap a hair style for the 3D mannequin.";
        } else if (cat.id === "makeup" || cat.id === "skin") {
          camPreset = "face";
          pendingStudioOpts = { glideCamera: "face" };
          note = "Tap one. It goes right on " + guest.name + ".";
        } else if (cat.id === "nails") {
          camPreset = "nails";
          pendingStudioOpts = { glideCamera: "nails" };
          note = "Pick a glossy polish and nail art for " + guest.name + ".";
        } else if (cat.id === "dig") {
          note = tone("spa.digHint", "Tap or hold Dig. Something is buried under the grass.");
        }
        render();
      });
      tabs.appendChild(button);
    });
    tools.appendChild(tabs);

    if (tab === "dig") {
      renderDig(tools);
    } else {
      var choices = el("div", "choices");
      var list = LOOKS[tab];
      list.forEach(function (item) {
        var on = tab === "hair" ? tryHair === item.id : look[tab] === item.id;
        var button = document.createElement("button");
        button.type = "button";
        button.id = "opt-" + item.id;
        button.className = "choice" + (on ? " is-on" : "");
        button.setAttribute("aria-pressed", on ? "true" : "false");
        var swatch = el("span", "swatch");
        swatch.style.background = item.swatch;
        button.appendChild(swatch);
        button.appendChild(el("span", "choice-name", item.emoji + " " + item.name));
        button.addEventListener("click", function () {
          playChime("tap");
          if (tab === "hair") {
            tryHair = item.id;
            pendingStudioOpts = { sparkleMannequin: true };
            note = item.name + " is on the mannequin. Put it on " + guest.name + " when it looks right.";
          } else {
            look[tab] = item.id;
            pendingStudioOpts = tab === "nails" ? { sparkleHands: true } : { sparkleGuest: true };
            note = item.name + " is on " + guest.name + ".";
          }
          render();
        });
        choices.appendChild(button);
      });
      tools.appendChild(choices);

      /* Bonus 3D studio customization strips (Highlights, Accessories, Nail Art) */
      if (tab === "hair") {
        var hiRow = el("div", "flair-row");
        hiRow.appendChild(el("span", "flair-label", "Highlights"));
        var hiWrap = el("div", "flair-pills");
        HIGHLIGHT_OPTS.forEach(function (h) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "flair-pill" + (flair.highlight === h.id ? " is-on" : "");
          var dot = el("span", "mini-dot");
          dot.style.background = h.swatch;
          b.appendChild(dot);
          b.appendChild(document.createTextNode(h.label));
          b.addEventListener("click", function () {
            flair.highlight = h.id;
            playChime("tap");
            pendingStudioOpts = { sparkleMannequin: !!tryHair, sparkleGuest: !!look.hair };
            render();
          });
          hiWrap.appendChild(b);
        });
        hiRow.appendChild(hiWrap);
        tools.appendChild(hiRow);

        var accRow = el("div", "flair-row");
        accRow.appendChild(el("span", "flair-label", "Extra"));
        var accWrap = el("div", "flair-pills");
        ACCESSORY_OPTS.forEach(function (a) {
          var b = makeButton(a.label, "flair-pill" + (flair.accessory === a.id ? " is-on" : ""), function () {
            flair.accessory = a.id;
            playChime("tap");
            pendingStudioOpts = { sparkleGuest: true };
            render();
          });
          accWrap.appendChild(b);
        });
        accRow.appendChild(accWrap);
        tools.appendChild(accRow);
      } else if (tab === "nails") {
        var artRow = el("div", "flair-row");
        artRow.appendChild(el("span", "flair-label", "Nail art"));
        var artWrap = el("div", "flair-pills");
        NAIL_ART_OPTS.forEach(function (a) {
          var b = makeButton(a.label, "flair-pill" + (flair.nailArt === a.id ? " is-on" : ""), function () {
            flair.nailArt = a.id;
            playChime("tap");
            pendingStudioOpts = { sparkleHands: true };
            render();
          });
          artWrap.appendChild(b);
        });
        artRow.appendChild(artWrap);
        tools.appendChild(artRow);
      }

      var live = el("p", "note");
      live.setAttribute("aria-live", "polite");
      live.textContent = note;
      tools.appendChild(live);
    }

    sideCol.appendChild(tools);
    salon.appendChild(sideCol);
    app.appendChild(salon);

    if (tab === "dig") {
      if (window.SpaStudio3D) window.SpaStudio3D.pause();
      paintDig();
    } else {
      syncStudio3D(studioHost, false);
    }

    var dock = el("div", "dock");
    if (tab === "dig") {
      var digBtn = makeButton(digDone ? "Dig again" : "Dig!", "big-btn dig-btn", function () {
        if (ignoreDigClick) {
          ignoreDigClick = false;
          return;
        }
        if (digDone) resetDig();
      });
      digBtn.id = "dig-btn";
      digBtn.addEventListener("pointerdown", onDigPointerDown);
      dock.appendChild(digBtn);
    }
    dock.appendChild(makeButton("Guests", "big-btn ghost", function () {
      screen = "lobby";
      render();
    }));
    var apply = makeButton(
      tryHair ? "Put this hair on " + guest.name : "Pick hair on mannequin",
      "big-btn" + (tryHair && look.hair !== tryHair ? " ready-hair" : ""),
      function () {
        if (!tryHair) {
          tab = "hair";
          camPreset = "hair";
          pendingStudioOpts = { glideCamera: "hair" };
          note = "Tap a hair style. It shows up on the mannequin.";
          render();
          return;
        }
        look.hair = tryHair;
        var picked = LOOKS.find("hair", tryHair);
        playChime("apply");
        pendingStudioOpts = { transfer: true };
        note = guest.name + " has " + (picked ? picked.name : "that hair") + "!";
        render();
      }
    );
    apply.id = "apply-hair";
    if (tab !== "dig") dock.appendChild(apply);
    var done = makeButton("All done", "big-btn warm" + (missingParts(guest).length ? "" : " ready"), finishLook);
    done.id = "all-done";
    dock.appendChild(done);
    document.body.appendChild(dock);
  }

  function renderScore() {
    var guest = guestById(report.guestId);
    var panel = el("section", "score-card");
    panel.setAttribute("data-screen", "score");
    panel.appendChild(el("p", "kicker", guest.name + " · " + guest.wish));
    var title = el("h1", "score-title", report.label);
    title.id = "score-title";
    panel.appendChild(title);
    var points = el("p", "score-points", report.points + " style points");
    points.id = "score-points";
    panel.appendChild(points);
    panel.appendChild(el("p", "score-note", scoreBlurb(guest)));

    var frame3d = el("div", "score-3d");
    panel.appendChild(frame3d);

    var list = el("ul", "match-list");
    report.rows.forEach(function (row) {
      var li = el("li", row.hit ? "hit" : "miss");
      li.textContent = row.hit
        ? tone("spa.hit", "Matched. " + row.wantedName, { name: row.wantedName })
        : tone("spa.miss", "The list asked for " + row.wantedName + ". This look has " + row.gotName + ".", { wanted: row.wantedName, got: row.gotName });
      list.appendChild(li);
    });
    panel.appendChild(list);
    if (report.improved) panel.appendChild(el("p", "best-note", "New best for " + guest.name + "."));
    panel.appendChild(el("p", "ledger-note", "Style points stay in Spa Salon. Your star bar does not change."));
    app.appendChild(panel);

    syncStudio3D(frame3d, true);

    var nextLabel = "Try again";
    if (report.won) nextLabel = nextGuestAfter(guest.id) ? "Next guest" : "See the salon";
    var go = makeButton(nextLabel, "big-btn warm", function () {
      go.disabled = true;
      afterScore();
    });
    go.id = "continue-btn";
    var dock = el("div", "dock");
    dock.appendChild(go);
    document.body.appendChild(dock);
  }

  function scoreBlurb(guest) {
    if (report.points === 40) return "Every part matches. " + guest.name + " looks ready!";
    if (report.points === 20) return "So close. Three parts match the list.";
    if (report.points === 5) return "Two parts match. A Brain Break, then you can try again.";
    return "That look missed the list. A Brain Break, then you can try again.";
  }

  function renderParty() {
    if (window.SpaStudio3D) window.SpaStudio3D.pause();
    var panel = el("section", "score-card");
    panel.appendChild(el("p", "kicker", "The spa is glowing"));
    panel.appendChild(el("h1", null, "Every guest looks ready"));
    panel.appendChild(el("p", "score-points", totalPoints() + " style points"));
    panel.appendChild(el("p", "score-note", "You matched a look for each guest. Style points stay in this game."));
    var row = el("div", "party-row");
    LOOKS.guests.forEach(function (guest) {
      var cell = el("div", "party-guest");
      var saved = store.looks[guest.id] || {};
      var frame = el("div", "preview");
      mountDoll(frame, {
        kind: "guest",
        guest: guest,
        hairId: saved.hair,
        makeupId: saved.makeup,
        skinId: saved.skin,
        nailId: saved.nails
      });
      cell.appendChild(frame);
      cell.appendChild(el("p", "guest-name", guest.name));
      cell.appendChild(el("p", "guest-best", (bestFor(guest.id) || 0) + " style points"));
      row.appendChild(cell);
    });
    panel.appendChild(row);
    app.appendChild(panel);
    var dock = el("div", "dock");
    dock.appendChild(makeButton("Style someone again", "big-btn warm", function () {
      screen = "lobby";
      render();
    }));
    document.body.appendChild(dock);
  }

  function closeHowto() {
    howtoOpen = false;
    try {
      localStorage.setItem(HOWTO_KEY, "1");
    } catch (err) {
      /* The help can open again from the button. */
    }
    render();
  }

  function renderHowto() {
    var overlay = el("div", "overlay");
    var sheet = el("div", "sheet howto-sheet");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-labelledby", "howto-title");
    var title = el("h2", null, tone("chrome.howto", "Instructions"));
    title.id = "howto-title";
    sheet.appendChild(title);
    sheet.appendChild(el("p", "howto-lead", tone("spa.howtoLead", "Each guest arrives with one requested look.")));
    /* Above the steps so the start control is on screen before any scrolling. */
    var start = makeButton("Let's play", "big-btn sun howto-go", closeHowto);
    start.textContent = tone("spa.lets", "Let's play");
    sheet.appendChild(start);
    var steps = el("div", "howto-steps");
    var list = document.createElement("ol");
    var spaSteps = window.JoyceStyle && window.JoyceStyle.list ? window.JoyceStyle.list("spa.steps") : [];
    if (!spaSteps.length) {
      spaSteps = [
        "Read the look list. It tells you the hair, makeup, skincare, and nails.",
        "Tap a hair style. It goes on the 3D mannequin head first. Drag the 3D view to spin!",
        "Tap Put this hair on the guest when you want them to wear it.",
        "Pick makeup, skincare, and nail polish. Those go right on the guest.",
        "Tap Dig anytime. Tap or hold Dig until a silly surprise pops up. The first time adds 5 style points.",
        "Tap All done. The spa checks the list.",
        "Looks amazing is 40 style points. Looks okay is 20. Looks kinda bad is 5. Looks horrible is 0.",
        "Style points stay in this game. The star bar is your real stars."
      ];
    }
    spaSteps.forEach(function (line) {
      list.appendChild(el("li", null, line));
    });
    steps.appendChild(list);
    sheet.appendChild(steps);
    var foot = el("div", "howto-foot");
    var go = makeButton(tone("spa.style", "Begin"), "big-btn warm howto-go", closeHowto);
    go.id = "lets-style";
    foot.appendChild(go);
    sheet.appendChild(foot);
    overlay.appendChild(sheet);
    /* Above the dock, then onto the body so the header cannot paint over the card. */
    document.documentElement.appendChild(overlay);
    document.body.appendChild(overlay);
  }

  function clearDock() {
    var old = document.querySelector(".dock");
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function clearOverlay() {
    var old = document.querySelector("body.spa .overlay, html > .overlay");
    if (!old) old = document.querySelector(".overlay");
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function render() {
    stopDigging();
    clearDock();
    clearOverlay();
    app.innerHTML = "";
    paintStyle();
    if (!LOOKS) {
      app.appendChild(el("p", "subline", "The spa looks are missing."));
      return;
    }
    if (screen === "salon") renderSalon();
    else if (screen === "score") renderScore();
    else if (screen === "party") renderParty();
    else renderLobby();
    if (howtoOpen && screen !== "score") renderHowto();
  }

  window.addEventListener("spa-studio3d-ready", function () {
    if (screen === "salon" && tab !== "dig") {
      var host = document.getElementById("studio-viewport");
      if (host) syncStudio3D(host, false);
    } else if (screen === "score") {
      var sHost = document.querySelector(".score-3d");
      if (sHost) syncStudio3D(sHost, true);
    }
  });

  window.addEventListener("jw-style-change", render);
  render();
})();
