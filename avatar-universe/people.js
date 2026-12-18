/* People: 3D Avatar Creator with live turntable, playful emotes, and Face ID lock. */
(function () {
  var cat = window.AUCatalog;
  var store = window.AUStore;
  var ui = window.AUUI;
  var draw = window.AUDraw;

  var CATS = [
    { id: "skin", label: "Skin" },
    { id: "hair", label: "Hair" },
    { id: "hairColor", label: "Hair color" },
    { id: "eyes", label: "Eyes" },
    { id: "outfit", label: "Outfit" },
    { id: "cloth", label: "Color" },
    { id: "hat", label: "Hat" },
    { id: "pet", label: "Pet" }
  ];

  var EMOTES = [
    { id: "wave", label: "👋 Wave" },
    { id: "spin", label: "🌀 Spin" },
    { id: "jump", label: "⬆️ Jump" },
    { id: "dance", label: "💃 Dance" }
  ];

  var draft = null;
  var catId = "skin";
  var deleteArmed = false;
  var view = null;
  var active = false;

  function lists() {
    return {
      skin: cat.skins,
      hair: cat.hairs,
      hairColor: cat.hairColors,
      eyes: cat.eyes,
      outfit: cat.outfits,
      cloth: cat.clothColors,
      hat: cat.hats,
      pet: cat.pets
    };
  }

  function fieldFor(id) {
    return id === "cloth" ? "outfitColor" : id;
  }

  function faceOn(item) {
    return window.AUFace && AUFace.isLocked(item);
  }

  function ensure() {
    if (draft) return;
    var data = store.data();
    var i;
    for (i = 0; i < data.avatars.length; i++) {
      if (!faceOn(data.avatars[i]) || AUFace.isOpen(data.avatars[i].id)) {
        draft = store.clone(data.avatars[i]);
        return;
      }
    }
    draft = cat.blankAvatar();
  }

  function openProfile(item) {
    function apply() {
      draft = store.clone(item);
      deleteArmed = false;
      paint(true);
    }
    if (!faceOn(item) || AUFace.isOpen(item.id)) {
      apply();
      return;
    }
    AUFace.unlock(item).then(function (ok) {
      if (ok) apply();
    });
  }

  function paintTools() {
    if (!active || !window.AU3D) return;
    var btns = [];
    var i;
    for (i = 0; i < EMOTES.length; i++) {
      (function (em) {
        var b = ui.btn("au-tool-pill", em.label);
        b.addEventListener("click", function () {
          var eng = AU3D.engine();
          if (eng) eng.playEmote(em.id);
        });
        btns.push(b);
      })(EMOTES[i]);
    }
    AU3D.setQuickTools(btns);
    AU3D.setControlsVisible(false);
  }

  function sync3D(sparkle) {
    if (!active || !window.AU3D) return;
    ensure();
    AU3D.whenReady(function (eng) {
      if (!active) return;
      eng.showAvatarStudio(draft, { sparkle: !!sparkle });
    });
  }

  function paint(sparkle) {
    if (!view) return;
    ensure();
    view.hint.textContent = "Drag to spin your 3D character! Pick a look, try an emote, and save.";
    view.name.value = draft.name || "";
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint(false);
    });
    var list = lists()[catId];
    var field = fieldFor(catId);
    ui.fillPicks(view.opts, list, function (item) {
      return draft[field] === item.id;
    }, function (item) {
      draft[field] = item.id;
      deleteArmed = false;
      paint(true);
    });
    ui.fillCards(view.gallery, store.data().avatars, draft.id, function (item) {
      return draw.avatarSvg(item, item.name);
    }, function (item) { return item.name; }, openProfile, function (item) {
      return faceOn(item) ? "🔒" : "";
    });
    view.del.textContent = deleteArmed ? "Sure?" : "Delete";
    view.del.disabled = !draft.id;
    var saved = draft.id ? store.avatar(draft.id) : null;
    view.face.textContent = saved && saved.lock && saved.lock.on ? "🔒 Face ID on" : "🔒 Face ID";
    if (active) {
      paintTools();
      sync3D(sparkle);
    }
  }

  function mount(root) {
    view = ui.editor(root);
    view.name.placeholder = "Person name";
    view.name.addEventListener("input", function () {
      draft.name = view.name.value;
      deleteArmed = false;
    });
    view.face = ui.btn("au-btn au-face", "🔒 Face ID");
    view.save = ui.btn("au-btn au-btn-main", "Save");
    view.fresh = ui.btn("au-btn", "New");
    view.del = ui.btn("au-btn au-btn-quiet", "Delete");
    view.actions.appendChild(view.face);
    view.actions.appendChild(view.save);
    view.actions.appendChild(view.fresh);
    view.actions.appendChild(view.del);

    view.face.addEventListener("click", function () {
      if (!draft.id) {
        view.hint.textContent = "Save this person first, then Face ID can lock them.";
        return;
      }
      var current = store.avatar(draft.id);
      if (faceOn(current) && !AUFace.isOpen(current.id)) {
        openProfile(current);
        return;
      }
      AUFace.settings(current).then(function () {
        var fresh = store.avatar(draft.id);
        if (fresh) draft = store.clone(fresh);
        deleteArmed = false;
        paint(false);
      });
    });

    view.save.addEventListener("click", function () {
      draft.name = view.name.value.replace(/^\s+|\s+$/g, "");
      var saved = store.saveAvatar(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("save");
      paint(true);
    });

    view.fresh.addEventListener("click", function () {
      draft = cat.blankAvatar();
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("tap");
      paint(true);
      view.name.focus();
    });

    view.del.addEventListener("click", function () {
      if (!draft.id) return;
      if (!deleteArmed) {
        deleteArmed = true;
        view.del.textContent = "Sure?";
        return;
      }
      var id = draft.id;
      if (window.AUFace) AUFace.forget(id);
      store.removeAvatar(id);
      draft = null;
      deleteArmed = false;
      if (window.AUSfx) window.AUSfx.play("erase");
      paint(false);
    });

    if (store.onSwitch) {
      store.onSwitch(function () {
        draft = null;
        deleteArmed = false;
      });
    }
    store.subscribe(function () { if (view) paint(false); });
    paint(false);
  }

  window.AUPeople = {
    mount: mount,
    activate: function () {
      active = true;
      paint(false);
    },
    deactivate: function () {
      active = false;
    },
    currentDraft: function () {
      ensure();
      return draft;
    }
  };
})();
