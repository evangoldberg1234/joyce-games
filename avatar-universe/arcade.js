/* Mini-game maker and the three playable templates. */
(function () {
  var cat = window.AUCatalog;
  var store = window.AUStore;
  var ui = window.AUUI;
  var draw = window.AUDraw;

  var CATS = [
    { id: "hero", label: "Hero" },
    { id: "world", label: "World" },
    { id: "game", label: "Game" },
    { id: "treat", label: "Treat" },
    { id: "hazard", label: "Trouble" },
    { id: "speed", label: "Speed" },
    { id: "goal", label: "Goal" }
  ];

  var draft = null;
  var catId = "game";
  var deleteArmed = false;
  var view = null;
  var play = null;
  var running = false;
  var raf = 0;
  var round = null;
  var keys = { left: false, right: false, up: false, down: false };
  var jumpQueued = false;
  var sprite = null;
  var backdrop = null;
  var listening = false;

  function ensure() {
    if (draft) return;
    var data = store.data();
    if (data.games.length) draft = store.clone(data.games[0]);
    else {
      draft = cat.blankGame();
      if (data.avatars[0]) draft.avatarId = data.avatars[0].id;
      if (data.planets[0]) draft.planetId = data.planets[0].id;
    }
  }

  function speedOf(id) {
    var found = cat.byId(cat.speeds, id);
    if (!found) found = cat.speeds[1];
    if (found.id === "slow") return { mul: 0.82, spawn: 1.15, hazard: 0.28, level: found.level, maze: 7, hazards: 2 };
    if (found.id === "fast") return { mul: 1.38, spawn: 0.6, hazard: 0.5, level: found.level, maze: 11, hazards: 6 };
    return { mul: 1.05, spawn: 0.86, hazard: 0.38, level: found.level, maze: 9, hazards: 4 };
  }

  function paintOptions() {
    var data = store.data();
    if (catId === "hero") {
      if (!data.avatars.length) {
        ui.clear(view.opts);
        view.opts.appendChild(ui.el("p", "au-empty", "Save a person first."));
        return;
      }
      var heroes = [];
      var i;
      for (i = 0; i < data.avatars.length; i++) heroes.push({ id: data.avatars[i].id, label: data.avatars[i].name });
      ui.fillPicks(view.opts, heroes, function (item) { return draft.avatarId === item.id; }, function (item) {
        draft.avatarId = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "world") {
      if (!data.planets.length) {
        ui.clear(view.opts);
        view.opts.appendChild(ui.el("p", "au-empty", "Save a planet first."));
        return;
      }
      var worlds = [];
      var p;
      for (p = 0; p < data.planets.length; p++) worlds.push({ id: data.planets[p].id, label: data.planets[p].name });
      ui.fillPicks(view.opts, worlds, function (item) { return draft.planetId === item.id; }, function (item) {
        draft.planetId = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "game") {
      ui.fillPicks(view.opts, cat.templates, function (item) { return draft.template === item.id; }, function (item) {
        draft.template = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "treat") {
      ui.fillPicks(view.opts, cat.treats, function (item) { return draft.treat === item.id; }, function (item) {
        draft.treat = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "hazard") {
      ui.fillPicks(view.opts, cat.hazards, function (item) { return draft.hazard === item.id; }, function (item) {
        draft.hazard = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "speed") {
      ui.fillPicks(view.opts, cat.speeds, function (item) { return draft.speed === item.id; }, function (item) {
        draft.speed = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    var goals = [];
    var g;
    for (g = 0; g < cat.targets.length; g++) goals.push({ id: cat.targets[g].id, label: String(cat.targets[g].label) });
    ui.fillPicks(view.opts, goals, function (item) { return Number(draft.target) === Number(item.id); }, function (item) {
      draft.target = item.id;
      deleteArmed = false;
      paint();
    });
  }

  function paint() {
    if (running) return;
    ensure();
    var data = store.data();
    var avatar = store.avatar(draft.avatarId);
    var planet = store.planet(draft.planetId);
    if (planet) view.art.innerHTML = draw.planetSvg(planet, data.houses, data.avatars, planet.name);
    else view.art.innerHTML = "";
    var template = cat.byId(cat.templates, draft.template);
    view.hint.textContent = template ? template.hint : "Choose a hero, a planet, and a game.";
    view.name.value = draft.name || "";
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint();
    });
    paintOptions();
    ui.fillCards(view.gallery, data.games, draft.id, function (item) {
      var world = store.planet(item.planetId);
      return world ? draw.planetSvg(world, data.houses, data.avatars, item.name) : draw.avatarSvg(store.avatar(item.avatarId) || cat.blankAvatar(), item.name);
    }, function (item) { return item.name; }, function (item) {
      draft = store.clone(item);
      deleteArmed = false;
      paint();
    });
    view.del.textContent = deleteArmed ? "Sure?" : "Delete";
    view.del.disabled = !draft.id;
    view.playBtn.disabled = !avatar || !planet;
  }

  function loadImage(svg) {
    return new Promise(function (resolve) {
      if (!svg) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
  }

  function resize() {
    if (!play || !round) return;
    var wrap = play.canvas.parentNode;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(2, wrap.clientWidth);
    var h = Math.max(2, wrap.clientHeight);
    play.canvas.width = Math.round(w * dpr);
    play.canvas.height = Math.round(h * dpr);
    round.vw = 480;
    round.vh = 480 * (h / w);
    round.scale = play.canvas.width / round.vw;
    if (round.body) {
      var ground = round.vh - 26;
      if (round.body.y + round.body.h > ground + 6) {
        round.body.y = ground - round.body.h;
        round.body.vy = 0;
        round.body.on = true;
      }
    }
  }

  function ctxOf() {
    var ctx = play.canvas.getContext("2d");
    ctx.setTransform(round.scale, 0, 0, round.scale, 0, 0);
    return ctx;
  }

  function overlap(rect, obj) {
    var cx = obj.x;
    var cy = obj.y;
    if (cx < rect.x) cx = rect.x;
    else if (cx > rect.x + rect.w) cx = rect.x + rect.w;
    if (cy < rect.y) cy = rect.y;
    else if (cy > rect.y + rect.h) cy = rect.y + rect.h;
    var dx = obj.x - cx;
    var dy = obj.y - cy;
    return dx * dx + dy * dy < obj.r * obj.r;
  }

  function drawTreat(ctx, kind, x, y, r) {
    var color = "#ffe14a";
    var item = cat.byId(cat.treats, kind);
    if (item && item.color) color = item.color;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#24185c";
    ctx.lineWidth = 2;
    if (kind === "gem") {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.8, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.8, 0);
      ctx.closePath();
    } else if (kind === "coin") {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    } else if (kind === "candy") {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillRect(-r, -r * 0.25, r * 2, r * 0.5);
      ctx.restore();
      return;
    } else if (kind === "flower") {
      var i;
      for (i = 0; i < 5; i++) {
        var a = i * Math.PI * 2 / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#ffe14a";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    } else {
      ctx.beginPath();
      var pts = draw.starPoints(0, 0, r, r * 0.45).split(" ");
      var p;
      for (p = 0; p < pts.length; p++) {
        var pair = pts[p].split(",");
        if (p === 0) ctx.moveTo(Number(pair[0]), Number(pair[1]));
        else ctx.lineTo(Number(pair[0]), Number(pair[1]));
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawHazard(ctx, kind, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "#24185c";
    ctx.lineWidth = 2;
    if (kind === "comet") {
      ctx.fillStyle = "#ffb703";
      ctx.beginPath();
      ctx.moveTo(-r * 1.6, 0);
      ctx.lineTo(0, -r * 0.7);
      ctx.lineTo(0, r * 0.7);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(r * 0.2, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = "#ff6b35";
    } else if (kind === "spike") {
      ctx.fillStyle = "#e23b4a";
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, r);
      ctx.lineTo(-r, r);
      ctx.closePath();
    } else if (kind === "storm") {
      ctx.fillStyle = "#5d6b8a";
      ctx.beginPath();
      ctx.arc(-r * 0.3, 0, r * 0.7, 0, Math.PI * 2);
      ctx.arc(r * 0.4, -2, r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffe14a";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-r * 0.3, r);
      ctx.lineTo(r * 0.15, r * 0.2);
      ctx.lineTo(-r * 0.05, r * 1.1);
      ctx.closePath();
    } else if (kind === "cactus") {
      ctx.fillStyle = "#2f9e57";
      ctx.fillRect(-r * 0.28, -r, r * 0.56, r * 2);
      ctx.fillRect(-r, -r * 0.2, r * 0.7, r * 0.35);
      ctx.fillRect(r * 0.2, -r * 0.55, r * 0.7, r * 0.35);
    } else {
      ctx.fillStyle = "#8d6a55";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawPlayer(ctx, body) {
    ctx.save();
    if (round.hurt > 0 && Math.floor(round.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    if (sprite) {
      var dx = body.face < 0 ? body.x + body.w : body.x;
      ctx.translate(dx, body.y);
      if (body.face < 0) ctx.scale(-1, 1);
      ctx.drawImage(sprite, 0, 0, body.w, body.h);
    } else {
      ctx.fillStyle = "#7b4bff";
      ctx.fillRect(body.x, body.y, body.w, body.h);
    }
    ctx.restore();
  }

  function hurtPlayer() {
    if (round.hurt > 0) return;
    round.hearts -= 1;
    round.hurt = 1.1;
    paintHud();
    if (round.hearts <= 0) endRound(false);
  }

  function paintHud() {
    if (!round) return;
    play.score.textContent = round.score + " / " + round.target;
    var hearts = "";
    var i;
    for (i = 0; i < round.hearts; i++) hearts += "♥";
    if (!hearts) hearts = "No hearts";
    play.hearts.textContent = round.hearts + (round.hearts === 1 ? " heart" : " hearts");
  }

  function makeRunner(kind) {
    var spec = speedOf(draft.speed);
    var body = { x: 48, y: 0, w: 42, h: 56, vy: 0, on: false, face: 1 };
    round.body = body;
    round.score = 0;
    round.hearts = 3;
    round.hurt = 0;
    round.time = 0;
    round.spawn = 0.4;
    round.items = [];
    round.target = Math.max(1, Number(draft.target) || 8);
    round.kind = kind;
    round.spec = spec;
    function ground() { return round.vh - 26; }
    function platforms() {
      var g = ground();
      return [
        { x: 70, y: g - 92, w: 120, h: 12 },
        { x: 230, y: g - 140, w: 110, h: 12 },
        { x: 360, y: g - 84, w: 100, h: 12 }
      ];
    }
    body.y = ground() - body.h;
    function spawn() {
      var good = Math.random() > spec.hazard;
      var y;
      if (kind === "sky") y = -20;
      else {
        var lanes = [ground() - 24, ground() - 110, ground() - 156];
        y = lanes[Math.floor(Math.random() * lanes.length)];
      }
      round.items.push({
        good: good,
        x: kind === "sky" ? 30 + Math.random() * (round.vw - 60) : round.vw + 16,
        y: y,
        r: 14
      });
    }
    round.step = function (dt) {
      round.time += dt;
      if (round.hurt > 0) round.hurt -= dt;
      var g = ground();
      if (kind === "star") {
        var vx = 0;
        if (keys.left) vx -= 210 * spec.mul;
        if (keys.right) vx += 210 * spec.mul;
        if (vx) body.face = vx < 0 ? -1 : 1;
        if (jumpQueued && body.on) {
          body.vy = -640;
          body.on = false;
          jumpQueued = false;
          store.note("jumps");
        }
        body.vy += 1500 * dt;
        body.x += vx * dt;
        if (body.x < 8) body.x = 8;
        if (body.x > round.vw - body.w - 8) body.x = round.vw - body.w - 8;
        var prev = body.y;
        body.y += body.vy * dt;
        body.on = false;
        var plats = platforms();
        plats.push({ x: -40, y: g, w: round.vw + 80, h: 40 });
        var i;
        if (body.vy >= 0) {
          for (i = 0; i < plats.length; i++) {
            var plat = plats[i];
            var feet = body.y + body.h;
            var was = prev + body.h;
            if (body.x + body.w > plat.x + 8 && body.x < plat.x + plat.w - 8 && was <= plat.y + 4 && feet >= plat.y) {
              body.y = plat.y - body.h;
              body.vy = 0;
              body.on = true;
            }
          }
        }
        if (body.y > round.vh) {
          body.y = g - body.h;
          body.vy = 0;
          hurtPlayer();
        }
      } else {
        var dir = 0;
        if (keys.left) dir -= 1;
        if (keys.right) dir += 1;
        if (dir) body.face = dir;
        body.x += dir * 280 * spec.mul * dt;
        if (round.dragX != null) body.x = round.dragX - body.w / 2;
        if (body.x < 8) body.x = 8;
        if (body.x > round.vw - body.w - 8) body.x = round.vw - body.w - 8;
        body.y = g - body.h;
      }
      round.spawn -= dt;
      if (round.spawn <= 0) {
        spawn();
        round.spawn = spec.spawn;
      }
      var next = [];
      var n;
      for (n = 0; n < round.items.length; n++) {
        var obj = round.items[n];
        if (kind === "star") obj.x -= 150 * spec.mul * dt;
        else obj.y += 120 * spec.mul * dt;
        if (overlap(body, obj)) {
          if (obj.good) {
            round.score += 1;
            paintHud();
            if (round.score >= round.target) endRound(true);
          } else hurtPlayer();
          continue;
        }
        if (obj.x > -30 && obj.y < round.vh + 30) next.push(obj);
      }
      round.items = next;
    };
    round.draw = function (ctx) {
      var g = ground();
      ctx.fillStyle = "rgba(255,255,255,0.82)";
      ctx.fillRect(0, g, round.vw, round.vh - g);
      ctx.fillStyle = "#24185c";
      ctx.fillRect(0, g, round.vw, 6);
      if (kind === "star") {
        var plats = platforms();
        var i;
        ctx.fillStyle = "#fff";
        for (i = 0; i < plats.length; i++) {
          ctx.fillRect(plats[i].x, plats[i].y, plats[i].w, plats[i].h);
          ctx.strokeStyle = "#24185c";
          ctx.strokeRect(plats[i].x, plats[i].y, plats[i].w, plats[i].h);
        }
      }
      var j;
      for (j = 0; j < round.items.length; j++) {
        var obj = round.items[j];
        if (obj.good) drawTreat(ctx, draft.treat, obj.x, obj.y, obj.r);
        else drawHazard(ctx, draft.hazard, obj.x, obj.y, obj.r);
      }
      drawPlayer(ctx, body);
    };
    round.pointer = function (point) {
      if (kind === "sky") {
        round.dragX = point.x;
        round.dragging = true;
        return;
      }
      if (point.y < body.y + body.h * 0.4) jumpQueued = true;
    };
    round.pointerUp = function () {
      round.dragging = false;
      if (kind === "sky") round.dragX = null;
    };
  }

  function makeMaze() {
    var spec = speedOf(draft.speed);
    var cols = spec.maze;
    var rows = spec.maze;
    var cells = window.AUMaze.carve(cols, rows);
    var goal = cells[cells.length - 1];
    var gems = [];
    var hazards = [];
    var pool = [];
    var i;
    for (i = 1; i < cells.length - 1; i++) pool.push(cells[i]);
    for (i = pool.length - 1; i > 0; i--) {
      var swap = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i];
      pool[i] = pool[swap];
      pool[swap] = tmp;
    }
    var need = Math.min(roundTarget(), pool.length);
    for (i = 0; i < need; i++) gems.push(pool[i].c + "," + pool[i].r);
    for (i = 0; i < spec.hazards && need + i < pool.length; i++) hazards.push(pool[need + i].c + "," + pool[need + i].r);
    round.score = 0;
    round.hearts = 3;
    round.hurt = 0;
    round.time = 0;
    round.target = need;
    round.kind = "maze";
    round.cols = cols;
    round.rows = rows;
    round.cells = cells;
    round.gems = gems;
    round.hazards = hazards;
    round.pc = 0;
    round.pr = 0;
    round.note = "";
    function keyOf(c, r) { return c + "," + r; }
    function cellAt(c, r) { return cells[r * cols + c]; }
    function tryMove(dc, dr) {
      if (!running || round.over) return;
      var wall = dc === 1 ? 1 : dc === -1 ? 3 : dr === 1 ? 2 : 0;
      var cur = cellAt(round.pc, round.pr);
      if (!cur || cur.walls[wall]) return;
      var nc = round.pc + dc;
      var nr = round.pr + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) return;
      round.pc = nc;
      round.pr = nr;
      var id = keyOf(nc, nr);
      var gi = round.gems.indexOf(id);
      if (gi !== -1) {
        round.gems.splice(gi, 1);
        round.score += 1;
      }
      var hi = round.hazards.indexOf(id);
      if (hi !== -1) {
        round.hazards.splice(hi, 1);
        hurtPlayer();
      }
      if (nc === goal.c && nr === goal.r && round.gems.length === 0) endRound(true);
      else if (nc === goal.c && nr === goal.r) round.note = "Collect the treats, then step on the flag.";
      else round.note = "";
      paintHud();
    }
    round.tryMove = tryMove;
    round.swipe = null;
    round.pointer = function (point) { round.swipe = point; };
    round.pointerUp = function (point) {
      if (!round.swipe || !point) return;
      var dx = point.x - round.swipe.x;
      var dy = point.y - round.swipe.y;
      round.swipe = null;
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
      if (Math.abs(dx) > Math.abs(dy)) tryMove(dx > 0 ? 1 : -1, 0);
      else tryMove(0, dy > 0 ? 1 : -1);
    };
    round.step = function (dt) { round.time += dt; };
    round.draw = function (ctx) {
      var size = Math.min((round.vw - 20) / cols, (round.vh - 20) / rows);
      var ox = (round.vw - size * cols) / 2;
      var oy = (round.vh - size * rows) / 2;
      round.maze = { size: size, ox: ox, oy: oy };
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.fillRect(ox, oy, size * cols, size * rows);
      var r;
      var c;
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          var x = ox + c * size;
          var y = oy + r * size;
          var id = keyOf(c, r);
          if (c === goal.c && r === goal.r) {
            ctx.fillStyle = "#ffe14a";
            ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
          }
          if (round.gems.indexOf(id) !== -1) drawTreat(ctx, draft.treat, x + size / 2, y + size / 2, size * 0.22);
          if (round.hazards.indexOf(id) !== -1) drawHazard(ctx, draft.hazard, x + size / 2, y + size / 2, size * 0.2);
          var cell = cellAt(c, r);
          ctx.strokeStyle = "#24185c";
          ctx.lineWidth = Math.max(2, size * 0.07);
          ctx.beginPath();
          if (cell.walls[0]) { ctx.moveTo(x, y); ctx.lineTo(x + size, y); }
          if (cell.walls[1]) { ctx.moveTo(x + size, y); ctx.lineTo(x + size, y + size); }
          if (cell.walls[2]) { ctx.moveTo(x, y + size); ctx.lineTo(x + size, y + size); }
          if (cell.walls[3]) { ctx.moveTo(x, y); ctx.lineTo(x, y + size); }
          ctx.stroke();
        }
      }
      drawPlayer(ctx, {
        x: ox + round.pc * size + size * 0.18,
        y: oy + round.pr * size + size * 0.12,
        w: size * 0.64,
        h: size * 0.72,
        face: 1
      });
    };
  }

  function roundTarget() {
    return Math.max(1, Number(draft.target) || 8);
  }

  function frame(now) {
    if (!running || !round) return;
    if (!round.last) round.last = now;
    var dt = Math.min(0.033, (now - round.last) / 1000);
    round.last = now;
    round.step(dt);
    if (round.kind !== "star" && round.hopV) {
      round.hop = (round.hop || 0) + round.hopV * dt;
      round.hopV -= 18 * dt;
      if (round.hop <= 0) {
        round.hop = 0;
        round.hopV = 0;
      }
    }
    if (window.AU3D && play.gl) {
      play.gl.setBuilder(function () {
        return AU3D.playNodes(round, store.avatar(draft.avatarId));
      });
    } else {
      var ctx = ctxOf();
      ctx.clearRect(0, 0, round.vw, round.vh);
      if (backdrop) ctx.drawImage(backdrop, 0, 0, round.vw, round.vh);
      else {
        ctx.fillStyle = "#9eb6ff";
        ctx.fillRect(0, 0, round.vw, round.vh);
      }
      round.draw(ctx);
    }
    if (round.note && play.hint) play.hint.textContent = round.note;
    raf = window.requestAnimationFrame(frame);
  }

  function showResult(won) {
    play.pad.hidden = true;
    play.result.hidden = false;
    play.resultTitle.textContent = won ? "You did it!" : "Try again!";
    play.again.disabled = true;
    play.back.disabled = true;
  }

  function endRound(won) {
    if (!round || round.over) return;
    round.over = true;
    running = false;
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    jumpQueued = false;
    if (raf) window.cancelAnimationFrame(raf);
    showResult(won);
    var level = speedOf(draft.speed).level || 1;
    function unlock() {
      if (!play) return;
      play.again.disabled = false;
      play.back.disabled = false;
    }
    if (!window.JoyceBrainBreaks || !JoyceBrainBreaks.levelEnd) {
      unlock();
      return;
    }
    JoyceBrainBreaks.levelEnd({ won: !!won, level: level }).then(unlock, unlock);
  }

  function bindKeys() {
    if (listening) return;
    listening = true;
    window.addEventListener("keydown", function (event) {
      if (!running || !round) return;
      var map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down", A: "left", D: "right", W: "up", S: "down" };
      if (map[event.key]) {
        event.preventDefault();
        keys[map[event.key]] = true;
        if (round.kind === "maze" && !event.repeat) {
          var move = map[event.key];
          if (move === "left") round.tryMove(-1, 0);
          if (move === "right") round.tryMove(1, 0);
          if (move === "up") round.tryMove(0, -1);
          if (move === "down") round.tryMove(0, 1);
        }
        if ((event.key === "ArrowUp" || event.key === "w" || event.key === "W") && round.kind === "star") jumpQueued = true;
        return;
      }
        if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        requestJump();
      }
    });
    window.addEventListener("keyup", function (event) {
      var map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", a: "left", d: "right", w: "up", s: "down", A: "left", D: "right", W: "up", S: "down" };
      if (map[event.key]) keys[map[event.key]] = false;
    });
  }

  function holdButton(node, onDown, onUp) {
    function down(event) {
      event.preventDefault();
      onDown();
    }
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointerup", onUp);
    node.addEventListener("pointercancel", onUp);
    node.addEventListener("pointerleave", onUp);
  }

  function buildPad(kind) {
    ui.clear(play.pad);
    play.pad.hidden = false;
    play.result.hidden = true;
    function keyBtn(label, name) {
      var b = ui.btn("au-key au-pad-key", label);
      b.setAttribute("aria-label", name);
      return b;
    }
    if (kind === "maze") {
      var up = keyBtn("Up", "Up");
      var left = keyBtn("Left", "Left");
      var down = keyBtn("Down", "Down");
      var right = keyBtn("Right", "Right");
      var grid = ui.el("div", "au-dpad");
      grid.appendChild(up);
      grid.appendChild(left);
      grid.appendChild(down);
      grid.appendChild(right);
      function arm(node, dc, dr) {
        var timer = 0;
        holdButton(node, function () {
          if (round && round.tryMove) round.tryMove(dc, dr);
          window.clearInterval(timer);
          timer = window.setInterval(function () {
            if (round && round.tryMove) round.tryMove(dc, dr);
          }, 180);
        }, function () { window.clearInterval(timer); });
      }
      arm(up, 0, -1);
      arm(down, 0, 1);
      arm(left, -1, 0);
      arm(right, 1, 0);
      play.pad.appendChild(grid);
      play.pad.appendChild(jumpBar());
      return;
    }
    var leftBtn = keyBtn("Left", "Left");
    var rightBtn = keyBtn("Right", "Right");
    holdButton(leftBtn, function () { keys.left = true; }, function () { keys.left = false; });
    holdButton(rightBtn, function () { keys.right = true; }, function () { keys.right = false; });
    play.pad.appendChild(leftBtn);
    play.pad.appendChild(rightBtn);
    play.pad.appendChild(jumpBar());
  }

  function requestJump() {
    if (!round || round.over) return;
    if (round.kind === "star") jumpQueued = true;
    else if (!(round.hop > 0) && !round.hopV) {
      round.hopV = 6.2;
      store.note("jumps");
    }
  }

  function jumpBar() {
    var jump = ui.btn("au-btn au-jumpbar", "SPACE / JUMP");
    jump.addEventListener("pointerdown", function (event) {
      event.preventDefault();
      requestJump();
    });
    return jump;
  }

  function pointOf(event) {
    var rect = play.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * round.vw,
      y: ((event.clientY - rect.top) / rect.height) * round.vh
    };
  }

  function startRound(avatar, planet) {
    var data = store.data();
    round = { over: false, game: draft, last: 0, vw: 480, vh: 270, scale: 1 };
    resize();
    if (draft.template === "maze") makeMaze();
    else makeRunner(draft.template === "sky" ? "sky" : "star");
    play.layer.hidden = false;
    view.stage.parentNode.classList.add("is-playing");
    if (window.AU3D && !play.gl) {
      play.canvas.style.display = "none";
      play.gl = AU3D.attach(play.canvas.parentNode, { walk: false, before: play.pad });
      play.gl.onJump = requestJump;
    }
    play.hint.textContent = cat.byId(cat.templates, draft.template).hint;
    store.note("visits");
    buildPad(draft.template === "maze" ? "maze" : draft.template === "sky" ? "sky" : "star");
    paintHud();
    resize();
    running = true;
    bindKeys();
    var token = {};
    round.token = token;
    loadImage(draw.avatarSvg(avatar, avatar.name)).then(function (img) {
      if (!round || round.token !== token) return null;
      sprite = img;
      return loadImage(draw.planetSvg(planet, data.houses, data.avatars, planet.name));
    }).then(function (img) {
      if (!round || round.token !== token || !img) return;
      backdrop = img;
    });
    raf = window.requestAnimationFrame(frame);
  }

  function beginPlay() {
    ensure();
    var avatar = store.avatar(draft.avatarId);
    var planet = store.planet(draft.planetId);
    if (!avatar || !planet) {
      view.hint.textContent = "Pick a saved person and a saved planet first.";
      return;
    }
    var gate = window.AUFace && AUFace.isLocked(avatar) && !AUFace.isOpen(avatar.id)
      ? AUFace.unlock(avatar)
      : Promise.resolve(true);
    gate.then(function (ok) {
      if (!ok) return;
      startRound(avatar, planet);
    });
  }

  function leavePlay() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    jumpQueued = false;
    round = null;
    sprite = null;
    backdrop = null;
    if (play) play.layer.hidden = true;
    if (view) view.stage.parentNode.classList.remove("is-playing");
    paint();
  }

  function mount(root) {
    view = ui.editor(root);
    view.frame.className += " au-frame-scene";
    ui.watch(view.stage, view.frame, draw.frame.ratio);
    view.name.placeholder = "Game name";
    view.name.addEventListener("input", function () {
      draft.name = view.name.value;
      deleteArmed = false;
    });
    view.playBtn = ui.btn("au-btn au-btn-play", "Play");
    view.save = ui.btn("au-btn au-btn-main", "Save");
    view.fresh = ui.btn("au-btn", "New");
    view.del = ui.btn("au-btn au-btn-quiet", "Delete");
    view.actions.appendChild(view.playBtn);
    view.actions.appendChild(view.save);
    view.actions.appendChild(view.fresh);
    view.actions.appendChild(view.del);
    view.playBtn.addEventListener("click", beginPlay);
    view.save.addEventListener("click", function () {
      draft.name = view.name.value.replace(/^\s+|\s+$/g, "");
      var saved = store.saveGame(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      paint();
    });
    view.fresh.addEventListener("click", function () {
      var data = store.data();
      draft = cat.blankGame();
      if (data.avatars[0]) draft.avatarId = data.avatars[0].id;
      if (data.planets[0]) draft.planetId = data.planets[0].id;
      deleteArmed = false;
      paint();
    });
    view.del.addEventListener("click", function () {
      if (!draft.id) return;
      if (!deleteArmed) {
        deleteArmed = true;
        view.del.textContent = "Sure?";
        return;
      }
      store.removeGame(draft.id);
      draft = null;
      deleteArmed = false;
      paint();
    });

    play = {};
    play.layer = ui.el("div", "au-play");
    play.layer.hidden = true;
    var hud = ui.el("div", "au-hud");
    play.stop = ui.btn("au-btn au-btn-quiet", "Stop");
    play.score = ui.el("p", "au-score", "0 / 8");
    play.hearts = ui.el("p", "au-hearts", "♥♥♥");
    hud.appendChild(play.stop);
    hud.appendChild(play.score);
    hud.appendChild(play.hearts);
    play.hint = ui.el("p", "au-hint", "");
    var wrap = ui.el("div", "au-canvas-wrap");
    play.canvas = document.createElement("canvas");
    play.canvas.setAttribute("aria-label", "Mini-game");
    wrap.appendChild(play.canvas);
    play.pad = ui.el("div", "au-pad");
    play.result = ui.el("div", "au-result");
    play.result.hidden = true;
    play.resultTitle = ui.el("p", "au-result-title", "");
    play.again = ui.btn("au-btn au-btn-play", "Play again");
    play.back = ui.btn("au-btn", "Back");
    var resultActions = ui.el("div", "au-actions");
    resultActions.appendChild(play.again);
    resultActions.appendChild(play.back);
    play.result.appendChild(play.resultTitle);
    play.result.appendChild(resultActions);
    play.layer.appendChild(hud);
    play.layer.appendChild(play.hint);
    play.layer.appendChild(wrap);
    play.layer.appendChild(play.pad);
    play.layer.appendChild(play.result);
    root.appendChild(play.layer);

    play.stop.addEventListener("click", function () { endRound(false); });
    play.again.addEventListener("click", function () {
      if (play.again.disabled) return;
      beginPlay();
    });
    play.back.addEventListener("click", function () {
      if (play.back.disabled) return;
      leavePlay();
    });
    play.canvas.addEventListener("pointerdown", function (event) {
      if (!running || !round || !round.pointer) return;
      event.preventDefault();
      round.pointer(pointOf(event), true);
    });
    play.canvas.addEventListener("pointermove", function (event) {
      if (!running || !round || !round.dragging || round.kind !== "sky") return;
      round.pointer(pointOf(event));
    });
    play.canvas.addEventListener("pointerup", function (event) {
      if (round && round.pointerUp) round.pointerUp(pointOf(event));
    });
    window.addEventListener("resize", function () { if (running) resize(); });
    if (store.onSwitch) {
      store.onSwitch(function () {
        draft = null;
        deleteArmed = false;
        if (round) leavePlay();
      });
    }
    store.subscribe(function () { if (view && !running) paint(); });
    paint();
  }

  window.AUGames = {
    mount: mount,
    pause: function () {
      if (!running) return;
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
    },
    resume: function () {
      if (!round || round.over || running) return;
      var panel = view && view.stage && view.stage.parentNode;
      if (!panel || panel.hidden || !panel.classList.contains("is-playing")) return;
      running = true;
      round.last = 0;
      raf = window.requestAnimationFrame(frame);
    }
  };
})();
