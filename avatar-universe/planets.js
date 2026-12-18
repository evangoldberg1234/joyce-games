/* Planets: paint a world, then set saved houses and people on it. */
(function () {
  var cat = window.AUCatalog;
  var store = window.AUStore;
  var ui = window.AUUI;
  var draw = window.AUDraw;

  var CATS = [
    { id: "biome", label: "Biome" },
    { id: "extras", label: "Extras" },
    { id: "houses", label: "Houses" },
    { id: "people", label: "People" }
  ];

  var MOONS = [
    { id: 0, label: "0 moons" },
    { id: 1, label: "1 moon" },
    { id: 2, label: "2 moons" },
    { id: 3, label: "3 moons" }
  ];

  var draft = null;
  var catId = "biome";
  var armed = null;
  var deleteArmed = false;
  var view = null;
  var marks = null;
  var drag = null;

  function ensure() {
    if (draft) return;
    var data = store.data();
    if (data.planets.length) draft = store.clone(data.planets[0]);
    else draft = cat.blankPlanet();
  }

  function placed(list, id) {
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function tFromEvent(event) {
    var rect = view.frame.getBoundingClientRect();
    var x = (event.clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, (x - 0.359) / 0.281));
  }

  function paintMarks() {
    ui.clear(marks);
    var houses = draft.houses || [];
    var people = draft.people || [];
    var i;
    for (i = 0; i < houses.length; i++) addMark("house", houses[i]);
    for (i = 0; i < people.length; i++) addMark("person", people[i]);
  }

  function addMark(kind, spot) {
    var point = draw.surfacePoint(spot.t);
    var b = ui.btn("au-mark" + (armed && armed.kind === kind && armed.id === spot.id ? " is-on" : ""));
    b.style.left = (point.x / 640 * 100) + "%";
    b.style.top = (point.y / 560 * 100) + "%";
    var data = store.data();
    if (kind === "house") {
      var house = store.house(spot.id);
      b.innerHTML = house ? draw.houseSvg(house, data.avatars, house.name) : "";
      b.setAttribute("aria-label", house ? house.name : "House");
    } else {
      var who = store.avatar(spot.id);
      b.innerHTML = who ? draw.avatarSvg(who, who.name) : "";
      b.setAttribute("aria-label", who ? who.name : "Person");
    }
    b.addEventListener("pointerdown", function (event) {
      event.preventDefault();
      event.stopPropagation();
      armed = { kind: kind, id: spot.id };
      drag = { pointer: event.pointerId, spot: spot, moved: false, x: event.clientX, y: event.clientY };
      if (b.setPointerCapture) {
        try { b.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
      }
      function move(e) {
        if (!drag || e.pointerId !== drag.pointer) return;
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 8) drag.moved = true;
        drag.spot.t = tFromEvent(e);
        var p = draw.surfacePoint(drag.spot.t);
        b.style.left = (p.x / 640 * 100) + "%";
        b.style.top = (p.y / 560 * 100) + "%";
      }
      function up(e) {
        if (!drag || e.pointerId !== drag.pointer) return;
        b.removeEventListener("pointermove", move);
        b.removeEventListener("pointerup", up);
        b.removeEventListener("pointercancel", up);
        drag = null;
        paint();
      }
      b.addEventListener("pointermove", move);
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
    });
    marks.appendChild(b);
  }

  function togglePlace(kind, id) {
    var list = kind === "house" ? draft.houses : draft.people;
    var cap = kind === "house" ? 4 : 6;
    var have = placed(list, id);
    if (have) {
      var kept = [];
      var i;
      for (i = 0; i < list.length; i++) if (list[i].id !== id) kept.push(list[i]);
      if (kind === "house") draft.houses = kept;
      else draft.people = kept;
      if (armed && armed.id === id) armed = null;
      return;
    }
    if (list.length >= cap) {
      view.hint.textContent = kind === "house" ? "Four houses fit on a planet." : "Six people fit on a planet.";
      return;
    }
    list.push({ id: id, t: 0.35 + list.length * 0.12 });
    if (kind === "house") store.note("builds");
    armed = { kind: kind, id: id };
  }

  function paintOptions() {
    var data = store.data();
    if (catId === "biome") {
      ui.fillPicks(view.opts, cat.biomes, function (item) { return draft.biome === item.id; }, function (item) {
        draft.biome = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "extras") {
      var extras = [
        { id: "rings", label: draft.rings ? "Rings on" : "Rings off" },
        { id: "glow", label: draft.glow ? "Glow on" : "Glow off" },
        { id: "stars", label: draft.stars ? "Stars on" : "Stars off" }
      ];
      ui.clear(view.opts);
      ui.fillPicks(view.opts, extras, function (item) { return !!draft[item.id]; }, function (item) {
        draft[item.id] = !draft[item.id];
        deleteArmed = false;
        paint();
      });
      var moons = ui.el("div", "au-inline");
      var i;
      for (i = 0; i < MOONS.length; i++) {
        (function (moon) {
          var on = Number(draft.moons) === moon.id;
          var b = ui.btn("au-pick" + (on ? " is-on" : ""), moon.label);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.addEventListener("click", function () {
            draft.moons = moon.id;
            deleteArmed = false;
            paint();
          });
          moons.appendChild(b);
        })(MOONS[i]);
      }
      view.opts.appendChild(moons);
      return;
    }
    if (catId === "houses") {
      if (!data.houses.length) {
        ui.clear(view.opts);
        view.opts.appendChild(ui.el("p", "au-empty", "Save a house first."));
        return;
      }
      var houses = [];
      var h;
      for (h = 0; h < data.houses.length; h++) houses.push({ id: data.houses[h].id, label: data.houses[h].name });
      ui.fillPicks(view.opts, houses, function (item) { return !!placed(draft.houses, item.id); }, function (item) {
        deleteArmed = false;
        togglePlace("house", item.id);
        paint();
      });
      return;
    }
    if (!data.avatars.length) {
      ui.clear(view.opts);
      view.opts.appendChild(ui.el("p", "au-empty", "Save a person first."));
      return;
    }
    var people = [];
    var p;
    for (p = 0; p < data.avatars.length; p++) people.push({ id: data.avatars[p].id, label: data.avatars[p].name });
    ui.fillPicks(view.opts, people, function (item) { return !!placed(draft.people, item.id); }, function (item) {
      deleteArmed = false;
      togglePlace("person", item.id);
      paint();
    });
  }

  function paint() {
    ensure();
    if (!draft.houses) draft.houses = [];
    if (!draft.people) draft.people = [];
    var data = store.data();
    if (!view.gl && window.AU3D) {
      view.art.innerHTML = "";
      if (marks) marks.style.display = "none";
      view.surface = false;
      view.gl = AU3D.attach(view.frame, { walk: true });
      view.gl.setWalking(false);
      view.gl.surfaces = function () {
        var found = [];
        var hs = draft.houses || [];
        var n;
        for (n = 0; n < hs.length; n++) {
          found.push({
            x: ((Number(hs[n].t) || 0) - 0.5) * 8,
            z: -2,
            hw: 1.3,
            hd: 1.05,
            top: 0.77
          });
        }
        return found;
      };
      var walkBtn = document.createElement("button");
      walkBtn.type = "button";
      walkBtn.className = "au-btn";
      walkBtn.textContent = "Walk";
      walkBtn.addEventListener("click", function () {
        view.surface = !view.surface;
        if (view.surface) store.note("visits");
        view.gl.setWalking(view.surface);
        walkBtn.textContent = view.surface ? "Orbit" : "Walk";
        walkBtn.className = "au-btn" + (view.surface ? " au-btn-main" : "");
      });
      view.gl.bar.appendChild(walkBtn);
      var placeBtn = document.createElement("button");
      placeBtn.type = "button";
      placeBtn.className = "au-btn";
      placeBtn.textContent = "Place";
      placeBtn.addEventListener("click", function () {
        var placing = view.gl.mode !== "place";
        view.gl.setMode(placing ? "place" : "look");
        placeBtn.textContent = placing ? "Look" : "Place";
        placeBtn.className = "au-btn" + (placing ? " au-btn-main" : "");
      });
      view.gl.bar.appendChild(placeBtn);
      view.gl.onFloor = function (hit, phase) {
        if (phase !== "up" || !hit || !armed) return;
        var spot = placed(armed.kind === "house" ? draft.houses : draft.people, armed.id);
        if (!spot) return;
        spot.t = Math.max(0, Math.min(1, (hit.x + 4) / 8));
      };
    }
    if (view.gl) {
      view.gl.setBuilder(function () {
        return AU3D.planetScene(draft, data.houses, data.avatars, view.surface, view.gl.walker);
      });
    } else {
      view.art.innerHTML = draw.planetSvg(draft, data.houses, data.avatars, draft.name || "New planet");
      paintMarks();
    }
    view.name.value = draft.name || "";
    var hint = "Drag to spin the planet. Walk to stroll. Tap a house or person, then the ground.";
    if (catId === "houses" || catId === "people") hint = "Tap a name to put it on the world. Place mode, then tap the ground to slide it.";
    view.hint.textContent = hint;
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint();
    });
    paintOptions();
    ui.fillCards(view.gallery, data.planets, draft.id, function (item) {
      return draw.planetSvg(item, data.houses, data.avatars, item.name);
    }, function (item) { return item.name; }, function (item) {
      draft = store.clone(item);
      armed = null;
      deleteArmed = false;
      paint();
    });
    view.del.textContent = deleteArmed ? "Sure?" : "Delete";
    view.del.disabled = !draft.id;
  }

  function mount(root) {
    view = ui.editor(root);
    marks = ui.el("div", "au-marks");
    view.frame.appendChild(marks);
    view.frame.className += " au-frame-scene";
    ui.watch(view.stage, view.frame, draw.frame.ratio);
    view.frame.addEventListener("pointerdown", function (event) {
      if (event.target.closest && event.target.closest(".au-mark")) return;
      if (!armed) return;
      var list = armed.kind === "house" ? draft.houses : draft.people;
      var spot = placed(list, armed.id);
      if (!spot) return;
      spot.t = tFromEvent(event);
      deleteArmed = false;
      paint();
    });
    view.name.placeholder = "Planet name";
    view.name.addEventListener("input", function () {
      draft.name = view.name.value;
      deleteArmed = false;
    });
    view.save = ui.btn("au-btn au-btn-main", "Save");
    view.fresh = ui.btn("au-btn", "New");
    view.del = ui.btn("au-btn au-btn-quiet", "Delete");
    view.actions.appendChild(view.save);
    view.actions.appendChild(view.fresh);
    view.actions.appendChild(view.del);
    view.save.addEventListener("click", function () {
      draft.name = view.name.value.replace(/^\s+|\s+$/g, "");
      var saved = store.savePlanet(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      paint();
    });
    view.fresh.addEventListener("click", function () {
      draft = cat.blankPlanet();
      armed = null;
      deleteArmed = false;
      paint();
      view.name.focus();
    });
    view.del.addEventListener("click", function () {
      if (!draft.id) return;
      if (!deleteArmed) {
        deleteArmed = true;
        view.del.textContent = "Sure?";
        return;
      }
      store.removePlanet(draft.id);
      draft = null;
      armed = null;
      deleteArmed = false;
      paint();
    });
    if (store.onSwitch) {
      store.onSwitch(function () {
        draft = null;
        armed = null;
        deleteArmed = false;
      });
    }
    store.subscribe(function () { if (view) paint(); });
    paint();
  }

  window.AUPlanets = { mount: mount };
})();
