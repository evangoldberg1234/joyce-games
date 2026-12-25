/* Playable 3D excavator: smooth continuous hold-to-move hydraulics, scoop, dump,
   heavy-equipment press-and-hold air horn, and Digging Champ Cup prize progress.
   Sounds only on tap — zero autoplay. */
(function (root) {
  var DIG_GOAL = 3;

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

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

  function honk(doubleBlast) {
    if (!root.BernieAudio) return;
    if (doubleBlast && root.BernieAudio.hornDouble) root.BernieAudio.hornDouble({ pitchScale: 0.88 });
    else if (root.BernieAudio.hornBlast) root.BernieAudio.hornBlast({ pitchScale: 0.88 });
  }

  function start(opts) {
    var speak = opts.speak;
    var engine3d = null;
    var alive = true;
    var digs = 0;
    var prizes = root.BerniePrizes;
    var prizeStore = opts.prizes || (prizes && prizes.defaultStore ? prizes.defaultStore() : null);
    var digChip = (prizes && prizes.createProgressChip && prizeStore)
      ? prizes.createProgressChip({ store: prizeStore, metric: "excavator_dump", short: true })
      : null;

    var play = el("div", "machine-play drive-play is-3d");
    var scene = el("div", "scene");

    var pill = el("div", "drive-pill");
    pill.setAttribute("aria-live", "polite");
    var pillDots = el("span", "drive-pill-dots");
    var d;
    for (d = 0; d < DIG_GOAL; d++) {
      pillDots.appendChild(el("span", "drive-dot"));
    }
    var pillText = el("span", "drive-pill-text");
    pillText.textContent = "Dig dirt!";
    pill.appendChild(pillDots);
    pill.appendChild(pillText);
    if (digChip) pill.appendChild(digChip.el);
    scene.appendChild(pill);

    var dock = el("div", "machine-dock drive-bar dock-3d");
    play.appendChild(scene);
    play.appendChild(dock);
    opts.mount.innerHTML = "";
    opts.mount.appendChild(play);
    document.body.classList.add("is-driving");

    function updateDots(count) {
      var dots = pillDots.querySelectorAll(".drive-dot");
      var i;
      for (i = 0; i < dots.length; i++) {
        if (i < count) dots[i].classList.add("got");
        else dots[i].classList.remove("got");
      }
    }

    function handleScoop() {
      if (!alive) return;
      pillText.textContent = "Tap Dump!";
    }

    function handleDump() {
      if (!alive) return;
      digs = Math.min(DIG_GOAL, digs + 1);
      updateDots(digs);
      pillText.textContent = digs >= DIG_GOAL ? "You did it!" : "Dig more!";
      var newlyWon = null;
      if (prizeStore) {
        var res = prizeStore.addProgress("excavator_dump", 1);
        newlyWon = res.newlyUnlocked && res.newlyUnlocked[0];
      }
      if (digChip) {
        digChip.update();
        digChip.flash();
      }
      if (newlyWon && prizes && prizes.showWinModal) {
        root.setTimeout(function () {
          if (!alive) return;
          prizes.showWinModal(newlyWon, {
            store: prizeStore,
            buttonLabel: "Keep Digging!",
            hubHref: "../index.html"
          });
        }, 420);
      }
    }

    function attach(eng) {
      if (!eng || engine3d) return;
      engine3d = eng;
      engine3d.enterPlayMode({ onScoop: handleScoop, onDump: handleDump });
      if (engine3d.setCallbacks) {
        engine3d.setCallbacks({ onScoop: handleScoop, onDump: handleDump });
      }
    }
    if (root.Bernie3D) attach(root.Bernie3D);
    else root.addEventListener("bernie-3d-ready", function (event) {
      attach(event && event.detail ? event.detail : root.Bernie3D);
    });

    function addHold(label, icon, part, delta) {
      var btn = iconButton("tool-btn", icon, label);
      var dir = delta >= 0 ? 1 : -1;
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        btn.classList.add("held");
        if (engine3d) {
          if (engine3d.setControl) engine3d.setControl(part, dir);
          else engine3d.nudge(part, delta);
        }
      });
      function stop() {
        btn.classList.remove("held");
        if (engine3d && engine3d.setControl) engine3d.setControl(part, 0);
      }
      btn.addEventListener("pointerup", stop);
      btn.addEventListener("pointerleave", stop);
      btn.addEventListener("pointercancel", stop);
      btn.addEventListener("click", function (e) {
        if (e && e.detail === 0 && engine3d) engine3d.nudge(part, delta);
      });
      dock.appendChild(btn);
    }

    addHold("Left", "⬅️", "swing", -0.18);
    addHold("Right", "➡️", "swing", 0.18);
    addHold("Boom", "⬆️", "boom", 0.12);
    addHold("Down", "⬇️", "boom", -0.12);
    addHold("Stick", "↗️", "stick", 0.12);
    addHold("In", "↙️", "stick", -0.12);
    addHold("Curl", "🥄", "bucket", 0.16);
    addHold("Open", "👐", "bucket", -0.16);

    var scoop = iconButton("scoop", "🪣", "Scoop");
    scoop.addEventListener("click", function () {
      if (root.BernieAudio && root.BernieAudio.unlock) root.BernieAudio.unlock();
      if (engine3d) engine3d.scoop();
    });
    var dump = iconButton("scoop", "⬇️", "Dump");
    dump.addEventListener("click", function () {
      if (root.BernieAudio && root.BernieAudio.unlock) root.BernieAudio.unlock();
      if (engine3d) engine3d.dump();
    });

    var horn = iconButton("tool-btn horn-btn", "📯", "Horn");
    var hornHeld = false;
    function stopHornHold() {
      if (!hornHeld) return;
      hornHeld = false;
      horn.classList.remove("held");
      if (root.BernieAudio && root.BernieAudio.hornStop) root.BernieAudio.hornStop();
    }
    horn.addEventListener("pointerdown", function (e) {
      if (e && e.preventDefault) e.preventDefault();
      hornHeld = true;
      horn.classList.add("held");
      if (engine3d) engine3d.triggerHorn();
      if (root.BernieAudio && root.BernieAudio.hornStart) root.BernieAudio.hornStart({ pitchScale: 0.88 });
    });
    horn.addEventListener("pointerup", stopHornHold);
    horn.addEventListener("pointerleave", stopHornHold);
    horn.addEventListener("pointercancel", stopHornHold);
    horn.addEventListener("click", function (e) {
      if (e && e.detail === 0) {
        if (engine3d) engine3d.triggerHorn();
        honk(false);
      }
    });

    var speaker = el("button", "speaker");
    speaker.type = "button";
    speaker.textContent = "🔊";
    speaker.setAttribute("aria-label", "Hear it");
    speaker.addEventListener("click", function () {
      if (!speak) return;
      speak.arm();
      speak.speak("Dig with the bucket!");
    });
    var again = iconButton("again", "↻", "Build again");
    again.addEventListener("click", function () {
      alive = false;
      if (root.BernieAudio && root.BernieAudio.hornStop) root.BernieAudio.hornStop();
      document.body.classList.remove("is-driving");
      if (opts.onAgain) opts.onAgain();
    });

    dock.appendChild(scoop);
    dock.appendChild(dump);
    dock.appendChild(horn);
    dock.appendChild(speaker);
    dock.appendChild(again);
  }

  root.BernieExcavatorPlay = { start: start, digGoal: DIG_GOAL };
})(typeof window !== "undefined" ? window : global);
