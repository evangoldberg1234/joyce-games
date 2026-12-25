/* Bernie's Loader to Excavator — Lush 2D HTML5 Canvas construction yard.
   Supports 5 visible heavy-equipment evolution stages:
   Skid-Steer -> Wheel Loader -> Quarry Loader -> Tracked Excavator -> Giant Mega-Excavator!
   Strictly gesture-only audio (never autoplays). Zero reading required. */
(function (root) {
  "use strict";

  var Stages = root.BernieGrowStages;
  var Audio = root.BernieGrowAudio;

  var canvas = document.getElementById("yard-canvas");
  var ctx = canvas ? canvas.getContext("2d") : null;
  var growFill = document.getElementById("grow-fill");
  var dumpCountEl = document.getElementById("dump-count");
  var stageDotsEl = document.getElementById("stage-dots");
  var toastEl = document.getElementById("stage-toast");
  var winOverlay = document.getElementById("win-overlay");
  var btnScoop = document.getElementById("btn-scoop");
  var btnDump = document.getElementById("btn-dump");

  var cssW = 800;
  var cssH = 500;
  var lastTime = 0;
  var nowTime = 0;

  var progress = {
    dumps: 0,
    stage: Stages.STAGES[0]
  };

  var machine = {
    x: 0.45, // normalized 0..1 across yard width
    vx: 0,
    facing: -1, // -1 faces left toward piles, +1 faces right toward hopper
    wheelRot: 0,
    bucketLoad: null, // null | { kind: "rock"|"gravel"|"sand", amount: 1 }
    action: "idle", // idle | scoop | dump
    actionTimer: 0,
    growPop: 0, // spring pop animation when evolving!
    bounce: 0, // horn bounce
    driveTarget: null
  };

  var piles = [];
  var debris = []; // falling rocks/sand/confetti/horn puffs
  var clouds = [
    { x: 0.14, y: 0.14, s: 1.0 },
    { x: 0.46, y: 0.1, s: 1.25 },
    { x: 0.78, y: 0.16, s: 0.9 }
  ];
  var chuteTimer = 0.8;
  var chuteDropAnim = 0;
  var moveLeft = false;
  var moveRight = false;
  var toastTimer = 0;
  var rumbleTimer = 0;
  var hopperFillVisual = 0;

  var PILE_COLORS = {
    rock: { base: "#6c757d", light: "#adb5bd", dark: "#343a40", dot: "#dee2e6" },
    gravel: { base: "#9e8c76", light: "#cbbba7", dark: "#5c4d3d", dot: "#e0d4c3" },
    sand: { base: "#eab308", light: "#fde047", dark: "#a16207", dot: "#fef08a" }
  };

  function seedPiles() {
    piles = [
      { x: 0.18, kind: "rock", amount: 3, maxAmount: 3 },
      { x: 0.34, kind: "gravel", amount: 3, maxAmount: 3 },
      { x: 0.50, kind: "sand", amount: 3, maxAmount: 3 }
    ];
  }

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    toastTimer = 2.4;
  }

  function updateHud() {
    if (dumpCountEl) dumpCountEl.textContent = String(progress.dumps);
    if (growFill) {
      growFill.style.width = Math.round(Stages.meterFraction(progress.dumps) * 100) + "%";
    }
    if (stageDotsEl) {
      var dots = stageDotsEl.querySelectorAll(".bl-stage-dot");
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle("is-reached", i <= progress.stage.index);
        dots[i].classList.toggle("is-current", i === progress.stage.index);
      }
    }
    var canScoop = !machine.bucketLoad && !!nearestPile(0.18) && machine.action === "idle";
    var canDump = !!machine.bucketLoad && machine.action === "idle";
    if (btnScoop) btnScoop.classList.toggle("is-ready", canScoop);
    if (btnDump) btnDump.classList.toggle("is-ready", canDump && machine.x > 0.58);
  }

  function nearestPile(maxDist) {
    var best = null;
    var bestD = maxDist == null ? 0.2 : maxDist;
    for (var i = 0; i < piles.length; i++) {
      if (piles[i].amount <= 0) continue;
      var d = Math.abs(machine.x - piles[i].x);
      if (d < bestD) {
        bestD = d;
        best = piles[i];
      }
    }
    return best;
  }

  function spawnConfetti(cx, cy, count) {
    var cols = ["#ff4d6d", "#ffd43b", "#22c55e", "#3b82f6", "#a855f7", "#ffffff"];
    for (var i = 0; i < (count || 36); i++) {
      debris.push({
        kind: "confetti",
        x: cx + (Math.random() - 0.5) * 90,
        y: cy + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 320,
        vy: -220 - Math.random() * 280,
        r: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 10,
        color: cols[i % cols.length],
        life: 1.8 + Math.random() * 1.1,
        maxLife: 2.9,
        gravity: 340
      });
    }
  }

  function spawnChunks(cx, cy, kind, count, vxSpread, vyBase) {
    var pal = PILE_COLORS[kind] || PILE_COLORS.rock;
    for (var i = 0; i < (count || 10); i++) {
      debris.push({
        kind: "chunk",
        x: cx + (Math.random() - 0.5) * 28,
        y: cy + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * (vxSpread || 160),
        vy: (vyBase || -120) - Math.random() * 120,
        r: kind === "sand" ? 4 + Math.random() * 4 : 6 + Math.random() * 7,
        color: i % 3 === 0 ? pal.light : i % 3 === 1 ? pal.base : pal.dark,
        life: 0.7 + Math.random() * 0.45,
        maxLife: 1.15,
        gravity: 560
      });
    }
  }

  function spawnDust(cx, cy, count) {
    for (var i = 0; i < (count || 6); i++) {
      debris.push({
        kind: "dust",
        x: cx + (Math.random() - 0.5) * 24,
        y: cy,
        vx: (Math.random() - 0.5) * 70,
        vy: -25 - Math.random() * 55,
        r: 8 + Math.random() * 10,
        color: "rgba(245, 228, 196, 0.85)",
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        gravity: -20
      });
    }
  }

  function spawnHornNote(cx, cy) {
    debris.push({
      kind: "note",
      text: "HONK!",
      x: cx,
      y: cy,
      vx: machine.facing * 45,
      vy: -95,
      r: 22,
      color: "#ef4444",
      life: 0.85,
      maxLife: 0.85,
      gravity: 0
    });
  }

  function refillEmptyPile() {
    var empty = null;
    for (var i = 0; i < piles.length; i++) {
      if (piles[i].amount <= 0) { empty = piles[i]; break; }
    }
    if (!empty) return;
    var kinds = ["rock", "gravel", "sand"];
    empty.kind = kinds[Math.floor(Math.random() * kinds.length)];
    empty.amount = empty.maxAmount;
    chuteDropAnim = 0.65;
    spawnChunks(empty.x * cssW, cssH * 0.28, empty.kind, 12, 90, 40);
  }

  /* ---------- Actions ---------- */
  function doScoop() {
    Audio.unlock();
    if (machine.action !== "idle") return;
    var pile = nearestPile(0.26);
    if (!pile) {
      // Friendly auto-drive toward the nearest pile if Bernie taps Scoop right away!
      var any = nearestPile(1.0);
      if (any) machine.driveTarget = any.x;
      return;
    }
    if (machine.bucketLoad) {
      machine.driveTarget = 0.76;
      return;
    }
    machine.facing = machine.x >= pile.x ? -1 : 1;
    machine.action = "scoop";
    machine.actionTimer = 0.58;
    machine.bucketLoad = { kind: pile.kind, amount: 1 };
    pile.amount = Math.max(0, pile.amount - 1);
    Audio.scoop();
    spawnChunks(pile.x * cssW, groundY() - 26, pile.kind, 12, 160, -140);
    spawnDust(pile.x * cssW, groundY() - 8, 7);
    if (pile.amount === 0) chuteTimer = 1.4;
    updateHud();
  }

  function doDump() {
    Audio.unlock();
    if (machine.action !== "idle") return;
    if (!machine.bucketLoad) {
      var p = nearestPile(1.0);
      if (p) machine.driveTarget = p.x;
      return;
    }
    // Drive smoothly to the hopper if still far away, then dump!
    if (machine.x < 0.62) {
      machine.facing = 1;
      machine.driveTarget = 0.74;
      // Still perform an instant joyful dump if Bernie taps twice or is close enough
      if (machine.x < 0.48) return;
    }
    machine.facing = 1;
    machine.action = "dump";
    machine.actionTimer = 0.62;
    var loadKind = machine.bucketLoad.kind;
    machine.bucketLoad = null;
    Audio.dump();
    var hopperX = cssW * 0.86;
    spawnChunks(hopperX, groundY() - 95, loadKind, 18, 120, -60);
    spawnDust(hopperX, groundY() - 55, 8);
    hopperFillVisual = Math.min(1, hopperFillVisual + 0.25);

    var res = Stages.recordDump(progress);
    if (res.evolved) {
      machine.growPop = 1.0;
      Audio.evolve();
      spawnConfetti(machine.x * cssW, groundY() - 120, 46);
      showToast((res.stage.kind === "excavator" ? "🦾 " : "🚧 ") + res.stage.name + "!");
    }
    if (res.won) {
      spawnConfetti(cssW * 0.5, cssH * 0.28, 72);
      window.setTimeout(function () {
        if (winOverlay) winOverlay.hidden = false;
      }, 950);
    }
    updateHud();
  }

  function doHorn() {
    Audio.unlock();
    machine.bounce = 0.48;
    Audio.horn();
    spawnHornNote(machine.x * cssW + machine.facing * 50, groundY() - 135 * progress.stage.scale);
  }

  function resetGame() {
    progress.dumps = 0;
    progress.stage = Stages.STAGES[0];
    machine.x = 0.45;
    machine.facing = -1;
    machine.bucketLoad = null;
    machine.action = "idle";
    machine.driveTarget = null;
    machine.growPop = 0.6;
    hopperFillVisual = 0;
    seedPiles();
    if (winOverlay) winOverlay.hidden = true;
    showToast("🚜 Skid-Steer!");
    updateHud();
  }

  /* ---------- Drawing ---------- */
  function groundY() {
    return cssH * 0.78;
  }

  function drawSkyAndYard() {
    var gy = groundY();
    // Bright sunny sky
    var sky = ctx.createLinearGradient(0, 0, 0, gy);
    sky.addColorStop(0, "#4ea8de");
    sky.addColorStop(0.65, "#bae6fd");
    sky.addColorStop(1, "#fef3c7");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cssW, gy);

    // Warm sun
    var sunX = cssW * 0.14;
    var sunY = cssH * 0.16;
    ctx.fillStyle = "rgba(255, 225, 100, 0.35)";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds (separate path per puff so no diagonal tangent joins)
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      var cx = ((c.x + nowTime * 0.009 * (0.7 + i * 0.2)) % 1.25 - 0.12) * cssW;
      var cy = c.y * cssH;
      var s = c.s * Math.min(1.1, cssW / 600);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42 * s, 19 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - 24 * s, cy + 5 * s, 26 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 26 * s, cy + 6 * s, 28 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant warm quarry hills
    ctx.fillStyle = "#d9a96c";
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(cssW * 0.12, gy - 78);
    ctx.lineTo(cssW * 0.32, gy - 92);
    ctx.lineTo(cssW * 0.48, gy - 38);
    ctx.lineTo(cssW * 0.68, gy - 110);
    ctx.lineTo(cssW * 0.88, gy - 84);
    ctx.lineTo(cssW, gy - 20);
    ctx.lineTo(cssW, gy);
    ctx.closePath();
    ctx.fill();

    // Overhead rock/sand dump chute on the left!
    var chuteX = cssW * 0.22;
    ctx.fillStyle = "#64748b";
    ctx.fillRect(chuteX - 7, 0, 14, gy * 0.28);
    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.moveTo(chuteX - 42, 0);
    ctx.lineTo(chuteX + 42, 0);
    ctx.lineTo(chuteX + 24, gy * 0.26);
    ctx.lineTo(chuteX - 24, gy * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.stroke();
    // Yellow/black hazard stripe on chute
    ctx.fillStyle = "#ffd43b";
    ctx.fillRect(chuteX - 28, gy * 0.2, 56, 10);

    // Wooden safety fence
    ctx.fillStyle = "#b07237";
    var fy = gy - 28;
    ctx.fillRect(0, fy + 6, cssW, 6);
    for (var fx = 24; fx < cssW; fx += 72) {
      ctx.fillRect(fx, fy - 4, 8, 32);
    }

    // Ground dirt road
    var dirt = ctx.createLinearGradient(0, gy, 0, cssH);
    dirt.addColorStop(0, "#d49b4e");
    dirt.addColorStop(0.28, "#b87d34");
    dirt.addColorStop(1, "#7c4f1d");
    ctx.fillStyle = dirt;
    ctx.fillRect(0, gy, cssW, cssH - gy);

    // Tire track sheen line
    ctx.fillStyle = "rgba(90, 56, 18, 0.25)";
    ctx.fillRect(0, gy + 8, cssW, 8);
    ctx.fillRect(0, gy + 26, cssW, 6);

    // Small pebbles in dirt
    ctx.fillStyle = "rgba(255,240,210,0.35)";
    for (var pi = 0; pi < 18; pi++) {
      ctx.beginPath();
      ctx.ellipse((pi * 97 + 19) % cssW, gy + 18 + (pi * 23) % Math.max(20, cssH - gy - 24), 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPile(p) {
    if (p.amount <= 0) return;
    var gy = groundY();
    var px = p.x * cssW;
    var scale = 0.55 + (p.amount / p.maxAmount) * 0.55;
    var baseW = Math.min(130, cssW * 0.23);
    var w = baseW * scale;
    var h = Math.min(72, cssH * 0.17, baseW * 0.62) * scale;
    var pal = PILE_COLORS[p.kind];

    ctx.save();
    ctx.translate(px, gy + 4);
    // Soft shadow
    ctx.fillStyle = "rgba(45, 28, 8, 0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.62, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main mound
    ctx.fillStyle = pal.base;
    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w * 0.56, 0);
    ctx.quadraticCurveTo(-w * 0.24, -h * 1.15, 0, -h);
    ctx.quadraticCurveTo(w * 0.28, -h * 1.12, w * 0.56, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Highlight crest
    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.ellipse(-w * 0.1, -h * 0.58, w * 0.2, h * 0.16, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Chunky rocks/pebbles for texture
    for (var i = 0; i < 6; i++) {
      var rx = (i - 2.5) * w * 0.14;
      var ry = -h * (0.2 + (i % 3) * 0.18);
      ctx.fillStyle = i % 2 === 0 ? pal.dot : pal.dark;
      ctx.beginPath();
      ctx.ellipse(rx, ry, p.kind === "sand" ? 3.5 : 7, p.kind === "sand" ? 3 : 5, i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHopper() {
    var gy = groundY();
    var hx = cssW * 0.87;
    var hw = Math.min(130, cssW * 0.22);
    var hh = Math.min(115, cssH * 0.26);

    ctx.save();
    ctx.translate(hx, gy + 4);

    // Glowing bouncing arrow cue when Bernie is carrying a load!
    if (machine.bucketLoad) {
      var bob = Math.sin(nowTime * 6) * 8;
      ctx.fillStyle = "#f97316";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -hh - 12 + bob);
      ctx.lineTo(-18, -hh - 36 + bob);
      ctx.lineTo(18, -hh - 36 + bob);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Rock & sand mound peeking neatly over the hopper rim
    var fillFrac = Math.min(1, Stages.meterFraction(progress.dumps));
    var fillH = Math.min(hw * 0.42, fillFrac * hh * 0.46);
    if (fillH > 4) {
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.ellipse(0, -hh * 0.72, hw * 0.44, fillH * 0.75 + 8, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#6c757d";
      ctx.beginPath();
      ctx.arc(-hw * 0.14, -hh * 0.72 - fillH * 0.22, Math.max(5, hw * 0.08), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hw * 0.12, -hh * 0.72 - fillH * 0.3, Math.max(6, hw * 0.085), 0, Math.PI * 2);
      ctx.fill();
    }

    // Hopper steel bin
    ctx.fillStyle = "#2563eb";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.52, -hh * 0.72);
    ctx.lineTo(hw * 0.52, -hh * 0.72);
    ctx.lineTo(hw * 0.36, 0);
    ctx.lineTo(-hw * 0.36, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Yellow/black safety bar
    ctx.fillStyle = "#ffd43b";
    ctx.fillRect(-hw * 0.48, -hh * 0.72, hw * 0.96, 12);
    ctx.fillStyle = "#1e293b";
    for (var s = -hw * 0.42; s < hw * 0.42; s += 20) {
      ctx.fillRect(s, -hh * 0.72, 9, 12);
    }

    // Big white down arrow icon (zero reading!)
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-14, -38);
    ctx.lineTo(-6, -38);
    ctx.lineTo(-6, -54);
    ctx.lineTo(6, -54);
    ctx.lineTo(6, -38);
    ctx.lineTo(14, -38);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawLoadInBucket(bx, by, radius) {
    if (!machine.bucketLoad) return;
    var pal = PILE_COLORS[machine.bucketLoad.kind] || PILE_COLORS.rock;
    ctx.fillStyle = pal.base;
    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx - 5, by - 4, radius * 0.65, 0, Math.PI * 2);
    ctx.arc(bx + 6, by - 6, radius * 0.7, 0, Math.PI * 2);
    ctx.arc(bx, by - 12, radius * 0.58, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  function drawWheel(x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Tread notches
    ctx.fillStyle = "#334155";
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r * 0.92), Math.sin(a) * (r * 0.92), r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    // Yellow rim
    ctx.fillStyle = "#ffd43b";
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMachine() {
    var st = progress.stage;
    var gy = groundY();
    var x = machine.x * cssW;
    var baseScale = Math.min(1.15, Math.max(0.56, cssW / 760));
    var pop = 1 + Math.sin(machine.growPop * Math.PI) * 0.24;
    var hornBounce = machine.bounce > 0 ? Math.abs(Math.sin(nowTime * 28)) * 9 : 0;
    var s = st.scale * baseScale * pop;

    // Action arm angle progress
    var actT = machine.action !== "idle" ? 1 - Math.abs(machine.actionTimer - 0.3) / 0.3 : 0;
    actT = Math.max(0, Math.min(1, actT));

    ctx.save();
    ctx.translate(x, gy + 6 - hornBounce);

    // Ground shadow
    ctx.fillStyle = "rgba(45, 28, 8, 0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 4 + hornBounce, 74 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(machine.facing * s, s);

    if (st.kind === "loader") {
      // ----- FRONT-END LOADER (Stages 1-3) -----
      var armLift = machine.action === "scoop" ? -0.3 + actT * 0.7
        : machine.action === "dump" ? 0.85
        : machine.bucketLoad ? 0.38 : 0.08;
      var bucketDump = machine.action === "dump" ? -0.95 * actT : 0;

      // Exhaust stack(s)
      ctx.fillStyle = "#475569";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.5;
      ctx.fillRect(-38, -96, 8, 34); ctx.strokeRect(-38, -96, 8, 34);
      if (st.exhaustStacks >= 2) {
        ctx.fillRect(-50, -96, 8, 34); ctx.strokeRect(-50, -96, 8, 34);
      }

      // Engine body
      ctx.fillStyle = st.bodyColor;
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-60, -68, 86, 44, 10);
      ctx.fill(); ctx.stroke();

      // Racing/safety stripe
      ctx.fillStyle = st.stripeColor;
      ctx.fillRect(-56, -48, 76, 9);

      // Cab
      ctx.fillStyle = st.bodyColor;
      ctx.beginPath();
      ctx.roundRect(-24, -104, 48, 42, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#93c5fd";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-14, -97, 32, 26, 5);
      ctx.fill(); ctx.stroke();

      // Amber beacon on Quarry Loader!
      if (st.beacons > 0) {
        var glow = 0.55 + 0.45 * Math.sin(nowTime * 10);
        ctx.fillStyle = "rgba(255, 190, 11, " + glow.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(0, -112, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ff922b";
        ctx.fillRect(-5, -112, 10, 8);
      }

      // Articulated loader lift arms + hydraulic cylinder
      ctx.save();
      ctx.translate(16, -54);
      ctx.rotate(-armLift);
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 13;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(52, 22);
      ctx.stroke();
      ctx.strokeStyle = st.bodyColor;
      ctx.lineWidth = 8;
      ctx.stroke();

      // Bucket pivot
      ctx.translate(54, 22);
      ctx.rotate(bucketDump + armLift * 0.65);
      drawLoadInBucket(12, -4, 13);
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(28, 6);
      ctx.quadraticCurveTo(28, 22, -2, 20);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();

      // Chunky wheels!
      var wr = st.index === 0 ? 19 : st.index === 1 ? 23 : 26;
      drawWheel(-38, -wr + 6, wr, machine.wheelRot);
      drawWheel(16, -wr + 6, wr, machine.wheelRot);
    } else {
      // ----- TRACKED EXCAVATOR / MEGA-EXCAVATOR (Stages 4-5) -----
      var isMega = st.index === 4;
      // Heavy steel caterpillar tracks!
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-64, -28, 128, 34, 17);
      ctx.fill(); ctx.stroke();
      // Track rollers spinning
      for (var ri = -44; ri <= 44; ri += 22) {
        ctx.fillStyle = ri === -44 || ri === 44 ? "#ffd43b" : "#94a3b8";
        ctx.beginPath();
        ctx.arc(ri, -11, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Turntable ring
      ctx.fillStyle = "#334155";
      ctx.fillRect(-30, -38, 60, 12);

      // Counterweight + engine house
      ctx.fillStyle = st.bodyColor;
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-60, -76, 86, 42, 10);
      ctx.fill(); ctx.stroke();
      // Dark rear counterweight bumper
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.roundRect(-64, -74, 24, 38, 8);
      ctx.fill();
      // Bold stripe
      ctx.fillStyle = st.stripeColor;
      ctx.fillRect(-38, -56, 62, 10);

      // Exhaust stack(s)
      ctx.fillStyle = "#475569";
      ctx.fillRect(-32, -104, 8, 30); ctx.strokeRect(-32, -104, 8, 30);
      if (isMega) {
        ctx.fillRect(-44, -108, 8, 34); ctx.strokeRect(-44, -108, 8, 34);
      }

      // Tall Excavator Operator Cab
      ctx.fillStyle = st.bodyColor;
      ctx.beginPath();
      ctx.roundRect(-16, -116, 46, 46, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7dd3fc";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-4, -109, 30, 31, 5);
      ctx.fill(); ctx.stroke();

      // Flashing amber beacons (2 on Mega-Excavator!)
      for (var bi = 0; bi < st.beacons; bi++) {
        var bx = -6 + bi * 22;
        var bGlow = 0.55 + 0.45 * Math.sin(nowTime * 11 + bi * Math.PI);
        ctx.fillStyle = "rgba(255, 190, 11, " + bGlow.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(bx, -124, isMega ? 13 : 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ff6b00";
        ctx.fillRect(bx - 5, -124, 10, 8);
      }

      // Articulated Excavator Boom -> Stick -> Toothed Digging Bucket!
      var boomAngle = machine.action === "scoop" ? -0.35 + actT * 0.45
        : machine.action === "dump" ? -0.95
        : machine.bucketLoad ? -0.78 : -0.62;
      var stickAngle = machine.action === "scoop" ? 1.15 - actT * 0.5
        : machine.action === "dump" ? 0.45
        : 0.92;
      var bucketCurl = machine.action === "dump" ? -1.1 * actT : machine.bucketLoad ? 0.35 : 0;

      ctx.save();
      ctx.translate(22, -62);
      ctx.rotate(boomAngle);
      // Boom
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = isMega ? 20 : 16;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(66, -12);
      ctx.stroke();
      ctx.strokeStyle = st.bodyColor;
      ctx.lineWidth = isMega ? 14 : 11;
      ctx.stroke();
      // Hydraulic piston
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(8, 12); ctx.lineTo(44, -4);
      ctx.stroke();

      // Stick (dipper arm)
      ctx.translate(66, -12);
      ctx.rotate(stickAngle);
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = isMega ? 16 : 13;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(54, 4);
      ctx.stroke();
      ctx.strokeStyle = st.bodyColor;
      ctx.lineWidth = isMega ? 10 : 8;
      ctx.stroke();

      // Curved Toothed Excavator Bucket!
      ctx.translate(54, 4);
      ctx.rotate(bucketCurl);
      drawLoadInBucket(8, 10, isMega ? 16 : 13);
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(22, -2);
      ctx.quadraticCurveTo(32, 22, 2, 24);
      ctx.lineTo(-10, 12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Digging teeth
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(4, 24); ctx.lineTo(0, 32); ctx.lineTo(10, 23);
      ctx.moveTo(14, 22); ctx.lineTo(12, 30); ctx.lineTo(20, 20);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawDebris() {
    for (var i = 0; i < debris.length; i++) {
      var d = debris[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
      if (d.kind === "confetti") {
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.r / 2, -d.r * 0.35, d.r, d.r * 0.7);
      } else if (d.kind === "note") {
        ctx.font = "900 28px 'Trebuchet MS', sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 5;
        ctx.strokeText(d.text, d.x, d.y);
        ctx.fillStyle = d.color;
        ctx.fillText(d.text, d.x, d.y);
      } else {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function resize() {
    if (!canvas || !ctx) return;
    var rect = canvas.getBoundingClientRect();
    cssW = Math.max(300, Math.round(rect.width || window.innerWidth));
    cssH = Math.max(220, Math.round(rect.height || 420));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function update(dt) {
    nowTime += dt;
    if (machine.growPop > 0) machine.growPop = Math.max(0, machine.growPop - dt * 2.2);
    if (machine.bounce > 0) machine.bounce = Math.max(0, machine.bounce - dt);
    if (chuteDropAnim > 0) chuteDropAnim = Math.max(0, chuteDropAnim - dt);
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0 && toastEl) toastEl.hidden = true;
    }

    if (machine.action !== "idle") {
      machine.actionTimer -= dt;
      if (machine.actionTimer <= 0) {
        machine.action = "idle";
        updateHud();
      }
    }

    // Driving
    var dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    if (dir !== 0) {
      machine.driveTarget = null;
      machine.vx = dir * 0.34;
      machine.facing = dir;
    } else if (machine.driveTarget != null) {
      var diff = machine.driveTarget - machine.x;
      if (Math.abs(diff) < 0.015) {
        machine.driveTarget = null;
        machine.vx = 0;
      } else {
        machine.facing = diff > 0 ? 1 : -1;
        machine.vx = machine.facing * 0.34;
      }
    } else {
      machine.vx *= Math.pow(0.05, dt);
      if (Math.abs(machine.vx) < 0.01) machine.vx = 0;
    }

    machine.x = Math.max(0.11, Math.min(0.79, machine.x + machine.vx * dt));
    machine.wheelRot += machine.vx * dt * 16;

    if (Math.abs(machine.vx) > 0.08) {
      rumbleTimer -= dt;
      if (rumbleTimer <= 0) {
        rumbleTimer = 0.16;
        Audio.rumble();
        spawnDust(machine.x * cssW - machine.facing * 38, groundY() + 2, 2);
      }
    }

    // Refill empty piles from chute
    chuteTimer -= dt;
    if (chuteTimer <= 0) {
      refillEmptyPile();
      chuteTimer = 2.6;
    }

    // Debris physics
    for (var i = debris.length - 1; i >= 0; i--) {
      var d = debris[i];
      d.life -= dt;
      if (d.life <= 0) { debris.splice(i, 1); continue; }
      d.vy += (d.gravity || 0) * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.kind === "confetti") d.rot += d.vr * dt;
    }
    updateHud();
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, cssW, cssH);
    drawSkyAndYard();
    for (var i = 0; i < piles.length; i++) drawPile(piles[i]);
    drawHopper();
    drawMachine();
    drawDebris();
  }

  function loop(now) {
    var dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    update(dt);
    render();
    window.requestAnimationFrame(loop);
  }

  function bindHold(id, setFn) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      Audio.unlock();
      el.classList.add("is-down");
      setFn(true);
      try { el.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    });
    function release() {
      el.classList.remove("is-down");
      setFn(false);
    }
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
  }

  function bindInputs() {
    bindHold("btn-left", function (on) { moveLeft = on; });
    bindHold("btn-right", function (on) { moveRight = on; });

    if (btnScoop) btnScoop.addEventListener("click", doScoop);
    if (btnDump) btnDump.addEventListener("click", doDump);
    var btnHorn = document.getElementById("btn-horn");
    if (btnHorn) btnHorn.addEventListener("click", doHorn);

    // Tap/drag right in the yard to drive straight there!
    if (canvas) {
      canvas.addEventListener("pointerdown", function (ev) {
        Audio.unlock();
        var rect = canvas.getBoundingClientRect();
        var nx = (ev.clientX - rect.left) / Math.max(1, rect.width);
        machine.driveTarget = Math.max(0.11, Math.min(0.79, nx));
      });
    }

    window.addEventListener("keydown", function (ev) {
      if (ev.code === "ArrowLeft" || ev.code === "KeyA") { Audio.unlock(); moveLeft = true; }
      else if (ev.code === "ArrowRight" || ev.code === "KeyD") { Audio.unlock(); moveRight = true; }
      else if (ev.code === "Space" || ev.code === "ArrowUp") { ev.preventDefault(); doScoop(); }
      else if (ev.code === "ArrowDown" || ev.code === "KeyE") { ev.preventDefault(); doDump(); }
      else if (ev.code === "KeyH") { doHorn(); }
    });
    window.addEventListener("keyup", function (ev) {
      if (ev.code === "ArrowLeft" || ev.code === "KeyA") moveLeft = false;
      else if (ev.code === "ArrowRight" || ev.code === "KeyD") moveRight = false;
    });

    var btnAgain = document.getElementById("btn-play-again");
    if (btnAgain) btnAgain.addEventListener("click", function () { Audio.unlock(); resetGame(); });
    var btnKeep = document.getElementById("btn-keep-digging");
    if (btnKeep) btnKeep.addEventListener("click", function () {
      Audio.unlock();
      if (winOverlay) winOverlay.hidden = true;
    });
  }

  function init() {
    seedPiles();
    bindInputs();
    resize();
    updateHud();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", function () { window.setTimeout(resize, 150); });
    window.requestAnimationFrame(loop);

    root.__bernieGrowTest = {
      getProgress: function () { return progress; },
      getMachine: function () { return machine; },
      setStageDumps: function (d) {
        progress.dumps = d;
        progress.stage = Stages.stageForDumps(d);
        machine.growPop = 0.6;
        showToast((progress.stage.kind === "excavator" ? "🦾 " : "🚜 ") + progress.stage.name + "!");
        updateHud();
        render();
      },
      scoop: doScoop,
      dump: doDump,
      horn: doHorn,
      reset: resetGame
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : globalThis);
