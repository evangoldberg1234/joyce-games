/* Houses: a dollhouse you can furnish, then invite saved people inside. */
(function () {
  var cat = window.AUCatalog;
  var store = window.AUStore;
  var ui = window.AUUI;
  var draw = window.AUDraw;

  var CATS = [
    { id: "style", label: "Style" },
    { id: "wall", label: "Walls" },
    { id: "trim", label: "Roof" },
    { id: "stuff", label: "Things" },
    { id: "guests", label: "People" }
  ];

  var draft = null;
  var catId = "stuff";
  var tool = "bed";
  var selected = null;
  var deleteArmed = false;
  var view = null;
  var grid = null;
  var drag = null;

  function ensure() {
    if (draft) return;
    var data = store.data();
    if (data.houses.length) draft = store.clone(data.houses[0]);
    else draft = cat.blankHouse();
  }

  function itemAt(c, r) {
    var items = draft.items || [];
    var i;
    for (i = 0; i < items.length; i++) {
      if (items[i].c === c && items[i].r === r) return items[i];
    }
    return null;
  }

  function paintArt() {
    if (!view.gl && window.AU3D) {
      view.art.innerHTML = "";
      view.gl = AU3D.attach(view.frame, {
        walk: true,
        spin: true,
        block: function (x, z) { return AU3D.blocked(x, z, draft); }
      });
      view.gl.setWalking(false);
      view.gl.surfaces = function () {
        var tops = { bed: 0.36, couch: 0.44, table: 0.46, chair: 0.32, petbed: 0.13 };
        var found = [];
        var items = draft.items || [];
        var n;
        for (n = 0; n < items.length; n++) {
          var height = tops[items[n].kind];
          if (!height) continue;
          var spot = AU3D.cellCenter(items[n].c, items[n].r);
          found.push({ x: spot.x, z: spot.z, hw: 1.15, hd: 0.75, top: height });
        }
        return found;
      };
      var walkBtn = document.createElement("button");
      walkBtn.type = "button";
      walkBtn.className = "au-btn";
      walkBtn.textContent = "Walk";
      walkBtn.addEventListener("click", function () {
        var on = !view.gl.walking;
        view.gl.setWalking(on);
        walkBtn.textContent = on ? "Stop walk" : "Walk";
        walkBtn.className = "au-btn" + (on ? " au-btn-main" : "");
      });
      view.gl.bar.appendChild(walkBtn);
      view.gl.onSpin = function () {
        if (!selected) return;
        selected.rot = ((selected.rot || 0) + 1) % 4;
        deleteArmed = false;
      };
      view.gl.onFloor = function (hit, phase) {
        if (!hit || catId !== "stuff") return;
        var cell = AU3D.cellOf(hit.x, hit.z);
        if (!cell) return;
        var item = itemAt(cell.c, cell.r);
        if (phase === "down") {
          drag = { item: item, c: cell.c, r: cell.r, moved: false };
          if (item) selected = item;
          return;
        }
        if (!drag) return;
        if (phase === "move" && drag.item && (cell.c !== drag.item.c || cell.r !== drag.item.r) && !itemAt(cell.c, cell.r)) {
          drag.item.c = cell.c;
          drag.item.r = cell.r;
          drag.moved = true;
          selected = drag.item;
        }
        if (phase === "up") {
          if (!drag.moved && tool === "erase" && item) removeItem(item);
          else if (!drag.moved && !item && tool && tool !== "erase") {
            draft.items.push({ kind: tool, c: cell.c, r: cell.r, rot: 0 });
            selected = draft.items[draft.items.length - 1];
            store.note("builds");
          } else if (!drag.moved && item) selected = item;
          drag = null;
        }
      };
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
    }
    if (view.gl) {
      if (!draft.walk) draft.walk = { x: view.gl.walker.x, z: view.gl.walker.z, ry: view.gl.walker.ry };
      view.gl.walker.x = draft.walk.x;
      view.gl.walker.z = draft.walk.z;
      view.gl.walker.ry = draft.walk.ry || Math.PI;
      view.gl.setBuilder(function () {
        draft.walk.x = view.gl.walker.x;
        draft.walk.z = view.gl.walker.z;
        draft.walk.ry = view.gl.walker.ry;
        return AU3D.houseScene(draft, store.data().avatars, view.gl.walker, view.gl.walking);
      });
    } else {
      view.art.innerHTML = draw.houseSvg(draft, store.data().avatars, draft.name || "New house");
    }
  }

  function paintGrid() {
    var spec = draw.frame.grid;
    grid.style.left = spec.left + "%";
    grid.style.top = spec.top + "%";
    grid.style.width = spec.width + "%";
    grid.style.height = spec.height + "%";
    ui.clear(grid);
    var r;
    var c;
    for (r = 0; r < spec.rows; r++) {
      for (c = 0; c < spec.cols; c++) {
        (function (col, row) {
          var spot = ui.btn("au-spot");
          spot.style.left = (col * 100 / spec.cols) + "%";
          spot.style.top = (row * 100 / spec.rows) + "%";
          spot.style.width = (100 / spec.cols) + "%";
          spot.style.height = (100 / spec.rows) + "%";
          var item = itemAt(col, row);
          var label = item ? item.kind : "Empty spot";
          spot.setAttribute("aria-label", "Row " + (row + 1) + ", column " + (col + 1) + ", " + label);
          if (item) spot.className += " has-item";
          if (selected && selected.c === col && selected.r === row) spot.className += " is-on";
          spot.addEventListener("pointerdown", function (event) {
            onSpotDown(event, col, row, spot);
          });
          grid.appendChild(spot);
        })(c, r);
      }
    }
  }

  function onSpotDown(event, col, row, spot) {
    if (event.button && event.button !== 0) return;
    event.preventDefault();
    var item = itemAt(col, row);
    drag = {
      pointer: event.pointerId,
      col: col,
      row: row,
      item: item,
      x: event.clientX,
      y: event.clientY,
      moved: false
    };
    if (spot.setPointerCapture) {
      try { spot.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 10) drag.moved = true;
      var under = document.elementFromPoint(e.clientX, e.clientY);
      var spots = grid.querySelectorAll(".au-spot");
      var i;
      for (i = 0; i < spots.length; i++) spots[i].classList.remove("is-over");
      if (under && under.classList && under.classList.contains("au-spot")) under.classList.add("is-over");
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      spot.removeEventListener("pointermove", move);
      spot.removeEventListener("pointerup", up);
      spot.removeEventListener("pointercancel", up);
      var under = document.elementFromPoint(e.clientX, e.clientY);
      var target = null;
      if (under && under.classList && under.classList.contains("au-spot")) target = under;
      finishDrag(target);
      drag = null;
    }
    spot.addEventListener("pointermove", move);
    spot.addEventListener("pointerup", up);
    spot.addEventListener("pointercancel", up);
  }

  function finishDrag(target) {
    deleteArmed = false;
    if (drag.moved && drag.item && target) {
      var col = indexOf(target);
      if (!col) return;
      var occupant = itemAt(col.c, col.r);
      if (!occupant) {
        drag.item.c = col.c;
        drag.item.r = col.r;
        selected = drag.item;
      } else if (occupant !== drag.item) {
        var tc = drag.item.c;
        var tr = drag.item.r;
        drag.item.c = occupant.c;
        drag.item.r = occupant.r;
        occupant.c = tc;
        occupant.r = tr;
        selected = drag.item;
      }
      paint();
      return;
    }
    var item = itemAt(drag.col, drag.row);
    if (tool === "erase") {
      if (item) removeItem(item);
      paint();
      return;
    }
    if (item && !drag.moved) {
      selected = item;
      paint();
      return;
    }
    if (!item && tool && tool !== "erase") {
      draft.items.push({ kind: tool, c: drag.col, r: drag.row });
      selected = draft.items[draft.items.length - 1];
      store.note("builds");
      paint();
    }
  }

  function indexOf(spot) {
    var spots = grid.querySelectorAll(".au-spot");
    var i;
    for (i = 0; i < spots.length; i++) {
      if (spots[i] === spot) {
        return { c: i % draw.frame.grid.cols, r: Math.floor(i / draw.frame.grid.cols) };
      }
    }
    return null;
  }

  function removeItem(item) {
    var next = [];
    var i;
    for (i = 0; i < draft.items.length; i++) if (draft.items[i] !== item) next.push(draft.items[i]);
    draft.items = next;
    if (selected === item) selected = null;
  }

  function guestOn(id) {
    var list = draft.guests || [];
    var i;
    for (i = 0; i < list.length; i++) if (list[i] === id) return true;
    return false;
  }

  function paintOptions() {
    if (catId === "style") {
      ui.fillPicks(view.opts, cat.houseStyles, function (item) { return draft.style === item.id; }, function (item) {
        draft.style = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "wall") {
      ui.fillPicks(view.opts, cat.walls, function (item) { return draft.wall === item.id; }, function (item) {
        draft.wall = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "trim") {
      ui.fillPicks(view.opts, cat.trims, function (item) { return draft.trim === item.id; }, function (item) {
        draft.trim = item.id;
        deleteArmed = false;
        paint();
      });
      return;
    }
    if (catId === "guests") {
      var people = [];
      var avatars = store.data().avatars;
      var i;
      for (i = 0; i < avatars.length; i++) {
        people.push({ id: avatars[i].id, label: avatars[i].name, color: null });
      }
      if (!people.length) {
        ui.clear(view.opts);
        view.opts.appendChild(ui.el("p", "au-empty", "Save a person first."));
        return;
      }
      ui.fillPicks(view.opts, people, function (item) { return guestOn(item.id); }, function (item) {
        deleteArmed = false;
        if (guestOn(item.id)) {
          var kept = [];
          for (i = 0; i < draft.guests.length; i++) if (draft.guests[i] !== item.id) kept.push(draft.guests[i]);
          draft.guests = kept;
        } else if (draft.guests.length < 4) {
          draft.guests.push(item.id);
        } else {
          view.hint.textContent = "Four people fit in a house. Tap one to invite someone else.";
        }
        paint();
      });
      return;
    }
    var things = cat.furniture.slice();
    things.push({ id: "erase", label: "Erase" });
    ui.fillPicks(view.opts, things, function (item) { return tool === item.id; }, function (item) {
      tool = item.id;
      deleteArmed = false;
      paint();
    });
  }

  function paint() {
    ensure();
    if (!draft.items) draft.items = [];
    if (!draft.guests) draft.guests = [];
    paintArt();
    if (!view.gl) paintGrid();
    view.name.value = draft.name || "";
    var hint = "Drag to look around. Place, then tap the floor. The stick walks.";
    if (catId === "guests") hint = "Tap people to invite them in. Tap again to send them out.";
    if (tool === "erase" && catId === "stuff") hint = "Tap a piece to take it out of the room.";
    view.hint.textContent = hint;
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint();
    });
    paintOptions();
    ui.fillCards(view.gallery, store.data().houses, draft.id, function (item) {
      return draw.houseSvg(item, store.data().avatars, item.name);
    }, function (item) { return item.name; }, function (item) {
      draft = store.clone(item);
      selected = null;
      deleteArmed = false;
      paint();
    });
    view.del.textContent = deleteArmed ? "Sure?" : "Delete";
    view.del.disabled = !draft.id;
  }

  function mount(root) {
    view = ui.editor(root);
    grid = ui.el("div", "au-grid");
    view.frame.appendChild(grid);
    view.frame.className += " au-frame-scene";
    ui.watch(view.stage, view.frame, draw.frame.ratio);
    view.name.placeholder = "House name";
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
      var saved = store.saveHouse(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      paint();
    });
    view.fresh.addEventListener("click", function () {
      draft = cat.blankHouse();
      selected = null;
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
      store.removeHouse(draft.id);
      draft = null;
      selected = null;
      deleteArmed = false;
      paint();
    });
    if (store.onSwitch) {
      store.onSwitch(function () {
        draft = null;
        selected = null;
        deleteArmed = false;
      });
    }
    store.subscribe(function () { if (view) paint(); });
    paint();
  }

  window.AUHouses = { mount: mount, refit: function () { if (view) paint(); } };
})();
