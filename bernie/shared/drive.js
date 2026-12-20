/* Drive scene.
   In 3D mode: drive the articulated Damstrong wheel loader around a sunny 3D construction yard
   with a thumb joystick, hydraulic Bucket Up/Down, Scoop/Dump, Horn, and Headlights.
   In 2D fallback mode: tap Scoop to load and dump rocks into the truck. */
(function (root) {
  var SVGNS = "http://www.w3.org/2000/svg";

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function svg(name, attrs, parent) {
    var node = document.createElementNS(SVGNS, name);
    var key;
    for (key in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, key)) node.setAttribute(key, attrs[key]);
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function lin(defs, id, x2, y2, stops) {
    var g = svg("linearGradient", { id: id, x1: "0", y1: "0", x2: x2, y2: y2 }, defs);
    var i;
    for (i = 0; i < stops.length; i++) {
      svg("stop", { offset: stops[i][0], "stop-color": stops[i][1] }, g);
    }
  }

  function rad(defs, id, stops) {
    var g = svg("radialGradient", { id: id, cx: "35%", cy: "32%", r: "70%" }, defs);
    var i;
    for (i = 0; i < stops.length; i++) {
      svg("stop", { offset: stops[i][0], "stop-color": stops[i][1] }, g);
    }
  }

  function grit(defs, id, dark, light) {
    var p = svg("pattern", {
      id: id, width: "18", height: "14", patternUnits: "userSpaceOnUse"
    }, defs);
    svg("circle", { cx: "4", cy: "4", r: "1.2", fill: dark }, p);
    svg("circle", { cx: "12", cy: "9", r: "0.9", fill: light }, p);
    svg("circle", { cx: "8", cy: "12", r: "0.6", fill: dark }, p);
  }

  function scenery() {
    var board = svg("svg", {
      class: "scenery",
      viewBox: "0 0 800 480",
      preserveAspectRatio: "xMidYMid slice",
      "aria-hidden": "true"
    });
    var defs = svg("defs", {}, board);
    lin(defs, "sc-sky", "0", "1", [["0%", "#7eb6e8"], ["55%", "#d5eeff"], ["100%", "#f4fbff"]]);
    rad(defs, "sc-sun", [["0%", "#fff6c8"], ["70%", "#ffe08a"], ["100%", "rgba(255,224,138,0)"]]);
    lin(defs, "sc-hill", "0", "1", [["0%", "#d5e4ae"], ["100%", "#9bb36a"]]);
    lin(defs, "sc-ground", "0", "1", [["0%", "#e6c48a"], ["38%", "#c4924e"], ["100%", "#8d5a2c"]]);
    grit(defs, "sc-grit", "rgba(90,48,18,0.45)", "rgba(255,220,160,0.35)");
    svg("rect", { width: "800", height: "480", fill: "url(#sc-sky)" }, board);
    svg("circle", { cx: "210", cy: "72", r: "64", fill: "url(#sc-sun)" }, board);
    svg("circle", { cx: "210", cy: "72", r: "22", fill: "#fff3c4" }, board);
    svg("path", {
      d: "M0 228 C 150 196, 300 214, 460 186 C 600 164, 700 198, 800 176 L 800 250 L 0 250 Z",
      fill: "url(#sc-hill)"
    }, board);
    svg("rect", { y: "210", width: "800", height: "270", fill: "url(#sc-ground)" }, board);
    svg("rect", { y: "210", width: "800", height: "270", fill: "url(#sc-grit)" }, board);
    svg("path", {
      d: "M0 228 C 160 214, 320 240, 500 220 C 660 204, 740 232, 800 216",
      fill: "none", stroke: "rgba(255,236,196,0.35)", "stroke-width": "8"
    }, board);
    return board;
  }

  function blob(parent, cx, cy, rx, ry, fill, stroke, group, turn) {
    var g = svg("g", {
      class: group,
      transform: "rotate(" + turn + " " + cx + " " + cy + ")"
    }, parent);
    svg("ellipse", {
      cx: cx, cy: cy, rx: rx, ry: ry,
      fill: fill, stroke: stroke, "stroke-width": "4"
    }, g);
  }

  function pileArt() {
    var board = svg("svg", {
      viewBox: "0 0 240 200",
      "aria-hidden": "true"
    });
    svg("ellipse", { cx: "120", cy: "188", rx: "108", ry: "14", fill: "rgba(40,32,24,0.28)" }, board);
    blob(board, 108, 58, 40, 30, "#d7d2c8", "#4a4742", "rock-3", -8);
    blob(board, 156, 70, 36, 28, "#c4a06a", "#4a3018", "rock-3", 12);
    blob(board, 58, 108, 46, 34, "#cfd3d6", "#34383c", "rock-2", -14);
    blob(board, 124, 100, 50, 36, "#b7b1a6", "#3e3b36", "rock-2", 6);
    blob(board, 186, 116, 42, 32, "#d2b48a", "#5a3a1c", "rock-2", 16);
    blob(board, 46, 156, 48, 34, "#eeeae3", "#4a4742", "rock-1", -6);
    blob(board, 118, 162, 54, 36, "#c8c2b8", "#35322e", "rock-1", 4);
    blob(board, 186, 158, 50, 34, "#b98a58", "#3a2814", "rock-1", -10);
    return board;
  }

  function wheel(parent, cx, cy) {
    svg("circle", { cx: cx, cy: cy, r: "22", fill: "url(#tr-rubber)" }, parent);
    svg("circle", {
      cx: cx, cy: cy, r: "16", fill: "none", stroke: "#141414",
      "stroke-width": "5", "stroke-dasharray": "5 4"
    }, parent);
    svg("circle", { cx: cx, cy: cy, r: "9", fill: "url(#tr-rim)" }, parent);
    svg("circle", { cx: cx, cy: cy, r: "3", fill: "#2a2e32" }, parent);
  }

  function truckArt(host) {
    var board = svg("svg", { viewBox: "0 0 300 160", "aria-hidden": "true" });
    var defs = svg("defs", {}, board);
    lin(defs, "tr-paint", "0", "1", [["0%", "#f6e7a2"], ["40%", "#e0b034"], ["100%", "#b88616"]]);
    lin(defs, "tr-steel", "0", "1", [["0%", "#f4f5f6"], ["50%", "#aeb4ba"], ["100%", "#5c636a"]]);
    lin(defs, "tr-glass", "0", "1", [["0%", "rgba(236,250,255,0.95)"], ["100%", "rgba(70,130,160,0.8)"]]);
    rad(defs, "tr-rubber", [["0%", "#4a4a4a"], ["100%", "#0c0c0c"]]);
    rad(defs, "tr-rim", [["0%", "#f4f5f6"], ["100%", "#4a5158"]]);
    lin(defs, "tr-soil", "0", "1", [["0%", "#c9a06a"], ["100%", "#6a3c1c"]]);
    svg("ellipse", { cx: "150", cy: "148", rx: "120", ry: "8", fill: "rgba(40,22,8,0.28)" }, board);
    wheel(board, 58, 126);
    wheel(board, 168, 128);
    wheel(board, 214, 128);
    svg("rect", { x: "40", y: "112", width: "210", height: "12", rx: "3", fill: "#2c3136" }, board);
    svg("path", {
      d: "M108 108 L118 40 L262 34 L270 108 Z",
      fill: "url(#tr-paint)", stroke: "#8a6410", "stroke-width": "2"
    }, board);
    svg("path", { d: "M128 96 L140 50 L238 46 L250 96 Z", fill: "#5a4030" }, board);
    svg("path", { d: "M124 48 L248 42 L252 58 L126 62 Z", fill: "rgba(255,255,255,0.28)" }, board);
    var rib;
    for (rib = 0; rib < 4; rib++) {
      svg("line", {
        x1: String(148 + rib * 26), y1: "56",
        x2: String(154 + rib * 26), y2: "98",
        stroke: "rgba(90,58,12,0.45)", "stroke-width": "3", "stroke-linecap": "round"
      }, board);
    }
    svg("path", { d: "M116 100 L262 100 L258 108 L112 108 Z", fill: "url(#tr-steel)" }, board);
    svg("line", {
      x1: "150", y1: "108", x2: "196", y2: "78",
      stroke: "url(#tr-steel)", "stroke-width": "7", "stroke-linecap": "round"
    }, board);
    var dirt = svg("rect", {
      x: "124", y: "100", width: "124", height: "0", rx: "2", fill: "url(#tr-soil)"
    }, board);
    svg("path", {
      d: "M14 64 h78 a8 8 0 0 1 8 8 v36 h-86 z",
      fill: "url(#tr-paint)", stroke: "#8a6410", "stroke-width": "2"
    }, board);
    svg("rect", { x: "26", y: "72", width: "52", height: "24", rx: "3", fill: "url(#tr-glass)" }, board);
    svg("path", { d: "M30 76 h22 v8 h-22 z", fill: "rgba(255,255,255,0.55)" }, board);
    svg("rect", { x: "88", y: "36", width: "8", height: "28", rx: "2", fill: "#2a2e32" }, board);
    svg("circle", { cx: "22", cy: "96", r: "5", fill: "#f4e7b0" }, board);
    host.appendChild(board);
    return dirt;
  }

  function clamp(value, min, max) {
    if (value < min) return min;
    if (value > max) return max;
    return value;
  }

  var SCOOPS = 3;

  function scoopSay(n, total) {
    var line = n + "!";
    if (n >= total) return [line, "You did it!"];
    return [line];
  }

  function start(opts) {
    var vehicle = opts.vehicle;
    var speak = opts.speak;
    var spots = vehicle.drive || {};
    var origin = spots.start || { x: 0.5, y: 0.86 };
    var pileAt = spots.pile || { x: 0.82, y: 0.86 };
    var dumpAt = spots.dump || { x: 0.18, y: 0.86 };
    var pos = { x: origin.x, y: origin.y };
    var facing = 1;
    var parked = origin.x;
    var pose = "rest";
    var loads = 0;
    var filled = 0;
    var raf = 0;
    var shown = "";
    var alive = true;
    var scooping = false;
    var engine3d = null;
    var prizes = root.BerniePrizes;
    var prizeStore = opts.prizes || (prizes && prizes.defaultStore ? prizes.defaultStore() : null);
    var dumpPrizeChip = (prizes && prizes.createProgressChip && prizeStore)
      ? prizes.createProgressChip({ store: prizeStore, metric: "loader_dump", short: true })
      : null;
    var all = vehicle.parts.map(function (part) { return part.id; });

    var scene = el("div", "scene");
    if (vehicle.yard) {
      var yard = el("img", "scenery");
      yard.src = vehicle.yard;
      yard.alt = "";
      scene.appendChild(yard);
    } else {
      scene.appendChild(scenery());
    }
    var pile = el("div", "pile");
    pile.setAttribute("aria-hidden", "true");
    if (vehicle.pile) {
      var mound = el("img");
      mound.src = vehicle.pile;
      mound.alt = "";
      pile.appendChild(mound);
    } else {
      pile.appendChild(pileArt());
    }
    var truck = el("div", "truck");
    truck.setAttribute("aria-hidden", "true");
    var dirt = truckArt(truck);
    var rig = el("div", "rig");
    var art = el("div", "rig-art");
    rig.appendChild(art);
    var cheer = el("p", "cheer");
    cheer.setAttribute("role", "status");
    scene.appendChild(pile);
    scene.appendChild(truck);
    scene.appendChild(rig);
    scene.appendChild(cheer);

    var tally = el("div", "tally-board");
    var numeral = el("p", "numeral");
    numeral.textContent = "";
    var stack = el("div", "count-stack");
    tally.appendChild(numeral);
    tally.appendChild(stack);
    var banner = el("p", "done-line");
    banner.textContent = "You did it!";
    banner.hidden = true;
    var badge = el("p", "end-badge");
    badge.textContent = "⭐";
    badge.hidden = true;
    scene.appendChild(tally);
    scene.appendChild(banner);
    scene.appendChild(badge);

    var play = el("div", "drive-play");
    var bar = el("div", "drive-bar");
    function iconButton(className, icon, label) {
      var btn = el("button", className);
      btn.type = "button";
      var mark = el("span", "btn-icon");
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = icon;
      var text = el("span", "btn-label");
      text.textContent = label;
      btn.appendChild(mark);
      btn.appendChild(text);
      return btn;
    }

    var scoop = iconButton("scoop", "🪣", "Scoop");
    var again = iconButton("again", "↻", "Build again");
    again.hidden = true;
    var speaker = el("button", "speaker");
    speaker.type = "button";
    speaker.textContent = "🔊";
    speaker.setAttribute("aria-label", "Hear it");
    var loadMark = el("div", "truck-load");
    loadMark.setAttribute("aria-hidden", "true");
    var rockI;
    for (rockI = 0; rockI < 9; rockI++) {
      loadMark.appendChild(el("span", "stone stone-" + (rockI % 3)));
    }
    truck.appendChild(loadMark);
    bar.appendChild(speaker);
    bar.appendChild(scoop);
    bar.appendChild(again);
    play.appendChild(scene);
    play.appendChild(bar);

    opts.mount.innerHTML = "";
    opts.mount.appendChild(play);

    pile.style.left = (pileAt.x * 100) + "%";
    pile.style.top = (pileAt.y * 100) + "%";
    truck.style.left = (dumpAt.x * 100) + "%";
    truck.style.top = (dumpAt.y * 100) + "%";

    function lockPage() {
      var node = opts.mount;
      while (node) {
        if (node.classList && node.classList.contains("app")) {
          node.style.overflow = "hidden";
          node.style.touchAction = "none";
        }
        node = node.parentNode;
      }
      document.documentElement.classList.add("no-scroll");
      document.body.classList.add("is-driving");
    }

    function preventScroll(event) {
      if (!document.body.classList.contains("is-driving")) return;
      event.preventDefault();
    }

    function unlockPage() {
      document.documentElement.classList.remove("no-scroll");
      document.body.classList.remove("is-driving");
    }

    function paint() {
      if (!alive) return;
      var key = pose + "-" + loads;
      if (shown !== key) {
        vehicle.draw(art, {
          parts: all,
          bucketUp: pose !== "rest",
          carrying: pose === "carry" || pose === "dump",
          pose: pose,
          just: ""
        });
        shown = key;
      }
      rig.style.left = (pos.x * 100) + "%";
      rig.style.top = (pos.y * 100) + "%";
      rig.style.transform = "translate(-50%, -100%) scaleX(" + facing + ")";
      var piled = Math.min(filled, SCOOPS);
      dirt.setAttribute("height", String(piled * 18));
      dirt.setAttribute("y", String(100 - piled * 18));
    }

    /* Put a point along the loader on a point in the scene. */
    function alignBucket(targetX, frac) {
      var sceneBox = scene.getBoundingClientRect ? scene.getBoundingClientRect() : null;
      var rigBox = rig.getBoundingClientRect ? rig.getBoundingClientRect() : null;
      if (!sceneBox || !rigBox || !sceneBox.width || !rigBox.width) {
        return facing < 0 ? 0.5 : 0.34;
      }
      if (frac == null) frac = facing < 0 ? 0.84 : 0.12;
      var wantLeft = targetX - rigBox.width * frac;
      var minLeft = sceneBox.left + 2;
      var maxLeft = sceneBox.right - rigBox.width - 2;
      if (wantLeft < minLeft) wantLeft = minLeft;
      if (wantLeft > maxLeft) wantLeft = maxLeft;
      var mid = wantLeft + rigBox.width / 2;
      return clamp((mid - sceneBox.left) / sceneBox.width, 0.08, 0.94);
    }

    function moveTo(x, ms, done) {
      var from = pos.x;
      var t0 = Date.now();
      var finished = false;
      var lastT = -1;
      function finish() {
        if (finished || !alive) return;
        finished = true;
        pos.x = x;
        paint();
        if (done) done();
      }
      function frame() {
        if (finished || !alive) return;
        var t = Math.min(1, (Date.now() - t0) / ms);
        if (t <= lastT) return;
        lastT = t;
        var eased = 1 - Math.pow(1 - t, 3);
        pos.x = from + (x - from) * eased;
        paint();
        if (t < 1) raf = window.requestAnimationFrame(frame);
        else finish();
      }
      window.setTimeout(finish, ms + 90);
      if (window.requestAnimationFrame) frame();
      else finish();
    }

    function boxOf(node) {
      if (!node || !node.getBoundingClientRect) return null;
      var box = node.getBoundingClientRect();
      if (!box || !box.width || !box.height) return null;
      return box;
    }

    function cssVar(node, name, value) {
      if (node.style.setProperty) node.style.setProperty(name, value);
      else node.style[name] = value;
    }

    /* Stones leave the bucket lip and land in the bed. Nothing is drawn above that path. */
    function dropRocks() {
      var sceneBox = boxOf(scene);
      var images = art.querySelectorAll ? art.querySelectorAll("img") : [];
      var bucketNode = null;
      var i;
      for (i = 0; i < images.length; i++) {
        if (String(images[i].src || "").indexOf("bucket") !== -1) bucketNode = images[i];
      }
      var lipBox = boxOf(bucketNode) || boxOf(rig);
      var bedBox = boxOf(truck.querySelector(".truck-load")) || boxOf(truck);
      var tones = ["grey", "brown", "slate"];
      var count = 7;
      for (i = 0; i < count; i++) {
        var rock = el("span", "falling-rock " + tones[i % 3]);
        var leftPct = 58 + (i % 4) * 3;
        var topPct = 72;
        var dx = (i - 3) * 4;
        var dy = 36;
        if (sceneBox && lipBox && bedBox) {
          var along = (i - (count - 1) / 2) * Math.min(12, lipBox.width * 0.07);
          var lipX = lipBox.left + lipBox.width * 0.55 + along;
          var lipY = lipBox.bottom - Math.min(10, lipBox.height * 0.08);
          var bedX = bedBox.left + bedBox.width * (0.22 + (i % 5) * 0.12);
          var bedY = bedBox.top + bedBox.height * 0.78;
          if (bedY < lipY) bedY = lipY;
          leftPct = ((lipX - sceneBox.left) / sceneBox.width) * 100;
          topPct = ((lipY - sceneBox.top) / sceneBox.height) * 100;
          dx = bedX - lipX;
          dy = bedY - lipY;
        }
        rock.style.left = leftPct + "%";
        rock.style.top = topPct + "%";
        cssVar(rock, "--dx", dx + "px");
        cssVar(rock, "--dy", dy + "px");
        rock.style.animationDelay = ((i % 4) * 0.03) + "s";
        scene.appendChild(rock);
        (function (node) {
          window.setTimeout(function () {
            if (node.parentNode) node.remove();
          }, 1600);
        })(rock);
      }
    }

    function showCount(n) {
      numeral.textContent = String(n);
      numeral.classList.remove("stay");
      if (typeof numeral.offsetWidth === "number") void numeral.offsetWidth;
      numeral.classList.add("stay");
      stack.innerHTML = "";
      var i;
      for (i = 0; i < n; i++) stack.appendChild(el("span", "count-stone stone-" + (i % 3)));
    }

    /* Web Audio horn plays ONLY on explicit horn/speaker interaction. */
    function honk(doubleBlast) {
      if (root.BernieAudio) {
        if (doubleBlast && root.BernieAudio.hornDouble) root.BernieAudio.hornDouble();
        else if (root.BernieAudio.hornBlast) root.BernieAudio.hornBlast();
      }
    }

    function recordDumpPrize() {
      var newlyWon = null;
      if (prizeStore) {
        var res = prizeStore.addProgress("loader_dump", 1);
        newlyWon = res.newlyUnlocked && res.newlyUnlocked[0];
      }
      if (dumpPrizeChip) {
        dumpPrizeChip.update();
        dumpPrizeChip.flash();
      }
      return newlyWon;
    }

    function showDumpPrizeModal(newlyWon) {
      if (!newlyWon || !prizes || !prizes.showWinModal || !alive) return;
      prizes.showWinModal(newlyWon, {
        store: prizeStore,
        buttonLabel: "Keep Driving!",
        hubHref: "../index.html"
      });
    }

    function hear() {
      if (!alive || !speak) return;
      var line = "Scoop!";
      if (loads >= SCOOPS) line = "You did it!";
      else if (engine3d && engine3d.carrying) line = "Dump it in the truck!";
      else if (loads) line = loads + "!";
      speak.arm();
      if (speak.lines) speak.lines([line]);
      else speak.speak(line);
      if (loads >= SCOOPS) honk(true);
    }

    function celebrate() {
      tally.hidden = true;
      banner.hidden = false;
      badge.hidden = false;
      cheer.textContent = "";
      facing = 1;
      pose = "rest";
      shown = "";
      pos.x = 0.4;
      paint();
      rig.classList.add("honk");
      var sceneBox = boxOf(scene);
      var fall = sceneBox ? Math.max(120, sceneBox.height - 48) : 520;
      cssVar(scene, "--fall", fall + "px");
      var colors = ["#ffe14a", "#ff5a5a", "#3ecf8e", "#4aa3ff", "#fff"];
      var i;
      for (i = 0; i < 46; i++) {
        var bit = el("span", i % 3 === 0 ? "confetti star" : "confetti");
        bit.style.left = (1 + (i * 96 / 45)) + "%";
        bit.style.top = "48px";
        cssVar(bit, "--fall", fall + "px");
        bit.style.animationDelay = ((i % 12) * 0.05) + "s";
        bit.style.background = colors[i % colors.length];
        scene.appendChild(bit);
      }
    }

    function lockScoop() {
      scooping = true;
      scoop.disabled = true;
      scoop.classList.add("busy");
    }

    function unlockScoop() {
      scooping = false;
      if (loads >= SCOOPS) return;
      scoop.disabled = false;
      scoop.classList.remove("busy");
    }

    function showAgain() {
      scoop.hidden = true;
      scoop.disabled = true;
      again.hidden = false;
      again.disabled = true;
      again.classList.add("cooling");
      celebrate();
      scooping = false;
      window.setTimeout(function () {
        if (!alive) return;
        again.disabled = false;
        again.classList.remove("cooling");
      }, 2500);
    }

    /* =========================================================================
       3D CONSTRUCTION YARD HUD & TOUCH CONTROLS (JOYSTICK + BUCKET + HORN + LIGHTS)
       ========================================================================= */
    var hintPill = null;
    var moreBtn = null;

    function updateScoopLabel(icon, label, ready) {
      var mark = scoop.querySelector(".btn-icon");
      var text = scoop.querySelector(".btn-label");
      if (mark) mark.textContent = icon;
      if (text) text.textContent = label;
      if (ready) scoop.classList.add("ready");
      else scoop.classList.remove("ready");
    }

    function setup3DControls(eng) {
      if (!alive || !eng || engine3d) return;
      engine3d = eng;
      play.classList.add("is-3d");

      // Compact top status pill showing 3 truck-load rock slots + simple 2-word toddler cue
      hintPill = el("div", "drive-pill");
      hintPill.setAttribute("aria-live", "polite");
      var pillDots = el("span", "drive-pill-dots");
      var d;
      for (d = 0; d < SCOOPS; d++) {
        var dot = el("span", "drive-dot");
        pillDots.appendChild(dot);
      }
      var pillText = el("span", "drive-pill-text");
      pillText.textContent = "Scoop dirt!";
      hintPill.appendChild(pillDots);
      hintPill.appendChild(pillText);
      if (dumpPrizeChip) hintPill.appendChild(dumpPrizeChip.el);
      scene.appendChild(hintPill);

      // Build bottom 3D tactile toddler dock: Joystick on left, Action buttons on right
      bar.innerHTML = "";
      bar.classList.add("dock-3d");

      // 1. Thumb Joystick
      var joyPad = el("div", "joy-pad");
      joyPad.setAttribute("role", "application");
      joyPad.setAttribute("aria-label", "Drive joystick");
      var arrows = [
        ["joy-dir up", "▲"],
        ["joy-dir down", "▼"],
        ["joy-dir left", "◀"],
        ["joy-dir right", "▶"]
      ];
      var a;
      for (a = 0; a < arrows.length; a++) {
        var dir = el("span", arrows[a][0]);
        dir.setAttribute("aria-hidden", "true");
        dir.textContent = arrows[a][1];
        joyPad.appendChild(dir);
      }
      var joyKnob = el("div", "joy-knob");
      joyPad.appendChild(joyKnob);

      var joyPointer = null;
      function updateStickFromEvent(e) {
        var rect = joyPad.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;
        var maxR = Math.max(24, rect.width * 0.36);
        var dx = e.clientX - cx;
        var dy = e.clientY - cy;
        var dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        joyKnob.style.transform = "translate(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px)";
        engine3d.setDriveInput(dx / maxR, dy / maxR);
      }
      function releaseStick() {
        joyPointer = null;
        joyPad.classList.remove("active");
        joyKnob.style.transform = "translate(0px, 0px)";
        engine3d.setDriveInput(0, 0);
      }
      joyPad.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        joyPointer = e.pointerId;
        joyPad.classList.add("active");
        if (joyPad.setPointerCapture) {
          try { joyPad.setPointerCapture(e.pointerId); } catch (err) {}
        }
        updateStickFromEvent(e);
      });
      joyPad.addEventListener("pointermove", function (e) {
        if (joyPointer !== e.pointerId) return;
        e.preventDefault();
        updateStickFromEvent(e);
      });
      joyPad.addEventListener("pointerup", function (e) {
        if (joyPointer !== e.pointerId) return;
        releaseStick();
      });
      joyPad.addEventListener("pointercancel", releaseStick);

      // 2. Right-side action grid
      var actionCol = el("div", "dock-actions");
      var topRow = el("div", "dock-row-main");
      var subRow = el("div", "dock-row-tools");

      moreBtn = iconButton("more-dirt", "🚜", "Drive more");
      moreBtn.hidden = true;

      var boomUp = iconButton("tool-btn boom-up", "⬆️", "Up");
      boomUp.setAttribute("aria-label", "Bucket Up");
      var boomDown = iconButton("tool-btn boom-down", "⬇️", "Down");
      boomDown.setAttribute("aria-label", "Bucket Down");
      var hornBtn = iconButton("tool-btn horn-btn", "📯", "Horn");
      hornBtn.setAttribute("aria-label", "Horn");
      var lightsBtn = iconButton("tool-btn lights-btn", "💡", "Lights");
      lightsBtn.setAttribute("aria-label", "Headlights");

      function bindHold(btn, dir) {
        btn.addEventListener("pointerdown", function (e) {
          e.preventDefault();
          btn.classList.add("held");
          engine3d.nudgeBoom(dir * 0.14);
          engine3d.setBoomControl(dir);
        });
        function stopHold() {
          btn.classList.remove("held");
          engine3d.setBoomControl(0);
        }
        btn.addEventListener("pointerup", stopHold);
        btn.addEventListener("pointerleave", stopHold);
        btn.addEventListener("pointercancel", stopHold);
      }
      bindHold(boomUp, 1);
      bindHold(boomDown, -1);

      var hornHeld = false;
      function ringHorn() {
        if (!alive) return;
        engine3d.triggerHorn();
        honk(false);
      }
      function startHornHold(e) {
        if (!alive) return;
        if (e && e.preventDefault) e.preventDefault();
        hornHeld = true;
        hornBtn.classList.add("held");
        engine3d.triggerHorn();
        if (root.BernieAudio && root.BernieAudio.hornStart) root.BernieAudio.hornStart();
      }
      function stopHornHold() {
        if (!hornHeld) return;
        hornHeld = false;
        hornBtn.classList.remove("held");
        if (root.BernieAudio && root.BernieAudio.hornStop) root.BernieAudio.hornStop();
      }
      hornBtn.addEventListener("pointerdown", startHornHold);
      hornBtn.addEventListener("pointerup", stopHornHold);
      hornBtn.addEventListener("pointerleave", stopHornHold);
      hornBtn.addEventListener("pointercancel", stopHornHold);
      hornBtn.addEventListener("click", function (e) {
        /* Keyboard activation (Enter/Space) fires click with detail === 0 */
        if (e && e.detail === 0) ringHorn();
      });

      lightsBtn.addEventListener("click", function () {
        var on = engine3d.toggleHeadlights();
        if (on) lightsBtn.classList.add("on");
        else lightsBtn.classList.remove("on");
      });

      moreBtn.addEventListener("click", function () {
        loads = 0;
        filled = 0;
        banner.hidden = true;
        badge.hidden = true;
        tally.hidden = false;
        numeral.textContent = "";
        numeral.classList.remove("stay");
        stack.innerHTML = "";
        again.hidden = true;
        moreBtn.hidden = true;
        scoop.hidden = false;
        scoop.disabled = false;
        scoop.classList.remove("busy");
        engine3d.resetYardForMorePlay();
        updatePillDots(0);
      });

      topRow.appendChild(scoop);
      topRow.appendChild(moreBtn);
      topRow.appendChild(again);
      topRow.appendChild(speaker);

      subRow.appendChild(boomUp);
      subRow.appendChild(boomDown);
      subRow.appendChild(hornBtn);
      subRow.appendChild(lightsBtn);

      actionCol.appendChild(topRow);
      actionCol.appendChild(subRow);

      bar.appendChild(joyPad);
      bar.appendChild(actionCol);

      function updatePillDots(count) {
        var dots = pillDots.querySelectorAll(".drive-dot");
        var j;
        for (j = 0; j < dots.length; j++) {
          if (j < count) dots[j].classList.add("got");
          else dots[j].classList.remove("got");
        }
      }

      engine3d.enterDriveMode({
        totalScoops: SCOOPS,
        onHornKey: ringHorn,
        onBusyChange: function (isBusy) {
          scooping = !!isBusy;
          if (loads >= SCOOPS) return;
          scoop.disabled = !!isBusy;
          if (isBusy) scoop.classList.add("busy");
          else scoop.classList.remove("busy");
        },
        onProximity: function (info) {
          if (!alive) return;
          updatePillDots(info.filled);
          if (info.filled >= SCOOPS) {
            pillText.textContent = "You did it!";
            return;
          }
          if (info.carrying) {
            pillText.textContent = info.nearTruck ? "Tap Dump!" : "Drive to truck!";
            updateScoopLabel("⬇️", "Dump", info.nearTruck);
          } else {
            pillText.textContent = info.nearMound ? "Tap Scoop!" : "Scoop dirt!";
            updateScoopLabel("🪣", "Scoop", info.nearMound);
          }
        },
        onScoop: function () {
          if (!alive) return;
          pillText.textContent = "Drive to truck!";
          updateScoopLabel("⬇️", "Dump", false);
        },
        onDump: function (count, total) {
          if (!alive) return;
          loads = count;
          filled = count;
          pile.className = "pile scoop-" + Math.min(count, SCOOPS);
          truck.className = "truck fill-" + Math.min(count, SCOOPS);
          updatePillDots(count);
          showCount(count);
          var won = recordDumpPrize();
          if (count >= total) {
            window.setTimeout(function () {
              if (!alive) return;
              tally.hidden = true;
              banner.hidden = false;
              badge.hidden = false;
              scoop.hidden = true;
              scoop.disabled = true;
              moreBtn.hidden = false;
              again.hidden = false;
              again.disabled = true;
              again.classList.add("cooling");
              showDumpPrizeModal(won);
              window.setTimeout(function () {
                if (!alive) return;
                again.disabled = false;
                again.classList.remove("cooling");
              }, 1600);
            }, 900);
          } else if (won) {
            window.setTimeout(function () { showDumpPrizeModal(won); }, 450);
          }
        }
      });
    }

    function onReady3D(event) {
      if (event && event.detail) setup3DControls(event.detail);
      else if (root.Bernie3D) setup3DControls(root.Bernie3D);
    }

    scoop.addEventListener("click", function () {
      if (!alive || scooping || scoop.disabled || loads >= SCOOPS) return;
      if (engine3d) {
        engine3d.triggerAction();
        return;
      }
      lockScoop();
      loads += 1;
      var n = loads;
      var last = n >= SCOOPS;
      facing = 1;
      pose = "rest";
      shown = "";
      paint();
      var pileBox = pile.getBoundingClientRect ? pile.getBoundingClientRect() : { left: 0, width: 0 };
      var intoPile = pileBox.left + pileBox.width * 0.55;
      moveTo(alignBucket(intoPile), 700, function () {
        if (!alive) return;
        pose = "carry";
        shown = "";
        paint();
        window.setTimeout(function () {
          if (!alive) return;
          facing = -1;
          shown = "";
          paint();
          var truckBox = truck.getBoundingClientRect ? truck.getBoundingClientRect() : { left: 0, width: 0 };
          var tireTarget = truckBox.left + truckBox.width * 0.2 - 36;
          moveTo(alignBucket(tireTarget, 0.84), 800, function () {
            if (!alive) return;
            pose = "dump";
            shown = "";
            paint();
            dropRocks();
            filled = n;
            pile.className = "pile scoop-" + n;
            truck.className = "truck fill-" + n;
            window.setTimeout(function () {
              if (!alive) return;
              pose = "rest";
              shown = "";
              paint();
              window.setTimeout(function () {
                if (!alive) return;
                showCount(n);
                var won2d = recordDumpPrize();
                if (last) {
                  window.setTimeout(function () {
                    if (!alive) return;
                    showAgain();
                    showDumpPrizeModal(won2d);
                  }, 1200);
                  return;
                }
                if (won2d) showDumpPrizeModal(won2d);
                facing = 1;
                shown = "";
                moveTo(parked, 700, function () {
                  unlockScoop();
                });
              }, 340);
            }, 1150);
          });
        }, 560);
      });
    });

    speaker.addEventListener("click", hear);

    function stopHornOnExit() {
      if (root.BernieAudio && root.BernieAudio.hornStop) root.BernieAudio.hornStop();
    }

    again.addEventListener("click", function () {
      if (!alive || again.hidden || again.disabled) return;
      alive = false;
      stopHornOnExit();
      if (root.removeEventListener) root.removeEventListener("bernie-3d-ready", onReady3D);
      if (raf && window.cancelAnimationFrame) window.cancelAnimationFrame(raf);
      unlockPage();
      if (opts.onAgain) opts.onAgain();
    });

    document.addEventListener("touchmove", preventScroll, { passive: false });
    lockPage();
    paint();

    if (root.Bernie3D) {
      setup3DControls(root.Bernie3D);
    } else if (root.addEventListener) {
      root.addEventListener("bernie-3d-ready", onReady3D);
    }
  }

  root.BernieDrive = { start: start, scoopSay: scoopSay, scoops: SCOOPS };
})(typeof window !== "undefined" ? window : global);
