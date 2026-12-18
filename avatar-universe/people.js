/* People: design an avatar and keep a saved cast. */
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

  var draft = null;
  var catId = "skin";
  var deleteArmed = false;
  var view = null;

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
    if (id === "cloth") return "outfitColor";
    return id;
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
      paint();
    }
    if (!faceOn(item) || AUFace.isOpen(item.id)) {
      apply();
      return;
    }
    AUFace.unlock(item).then(function (ok) {
      if (ok) apply();
    });
  }

  function paint() {
    ensure();
    if (!view.gl && window.AU3D) {
      view.art.innerHTML = "";
      view.gl = AU3D.attach(view.frame, { walk: false });
    }
    if (view.gl) {
      view.gl.setBuilder(function () {
        return {
          nodes: AU3D.avatarNodes(draft, 0, 0, 0.4),
          target: [0, 0.9, 0],
          dist: 2.5,
          yaw: 0.7,
          pitch: 0.32,
          clear: [0.62, 0.78, 1],
          follow: null
        };
      });
    } else {
      view.art.innerHTML = draw.avatarSvg(draft, draft.name || "New person");
    }
    view.hint.textContent = "Pick a look, type a name, then save.";
    view.name.value = draft.name || "";
    ui.fillCats(view.cats, CATS, catId, function (id) {
      catId = id;
      deleteArmed = false;
      paint();
    });
    var list = lists()[catId];
    var field = fieldFor(catId);
    ui.fillPicks(view.opts, list, function (item) {
      return draft[field] === item.id;
    }, function (item) {
      draft[field] = item.id;
      deleteArmed = false;
      paint();
    });
    ui.fillCards(view.gallery, store.data().avatars, draft.id, function (item) {
      return draw.avatarSvg(item, item.name);
    }, function (item) { return item.name; }, openProfile, function (item) {
      return faceOn(item) ? "Locked" : "";
    });
    view.del.textContent = deleteArmed ? "Sure?" : "Delete";
    view.del.disabled = !draft.id;
    var saved = draft.id ? store.avatar(draft.id) : null;
    view.face.textContent = saved && saved.lock && saved.lock.on ? "Face ID on" : "Set up Face ID";
  }

  function mount(root) {
    view = ui.editor(root);
    view.name.placeholder = "Name";
    view.name.addEventListener("input", function () {
      draft.name = view.name.value;
      deleteArmed = false;
    });
    view.face = ui.btn("au-btn au-face", "Set up Face ID");
    view.bar.insertBefore(view.face, view.name);
    view.save = ui.btn("au-btn au-btn-main", "Save");
    view.fresh = ui.btn("au-btn", "New");
    view.del = ui.btn("au-btn au-btn-quiet", "Delete");
    view.actions.appendChild(view.save);
    view.actions.appendChild(view.fresh);
    view.actions.appendChild(view.del);
    view.face.addEventListener("click", function () {
      if (!draft.id) {
        view.hint.textContent = "Save this person first, then Face ID can lock the profile.";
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
        paint();
      });
    });
    view.save.addEventListener("click", function () {
      draft.name = view.name.value.replace(/^\s+|\s+$/g, "");
      var saved = store.saveAvatar(draft);
      draft = store.clone(saved);
      deleteArmed = false;
      paint();
    });
    view.fresh.addEventListener("click", function () {
      draft = cat.blankAvatar();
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
      var id = draft.id;
      if (window.AUFace) AUFace.forget(id);
      store.removeAvatar(id);
      draft = null;
      deleteArmed = false;
      paint();
    });
    if (store.onSwitch) {
      store.onSwitch(function () {
        draft = null;
        deleteArmed = false;
      });
    }
    store.subscribe(function () { if (view) paint(); });
    paint();
  }

  window.AUPeople = { mount: mount };
})();
