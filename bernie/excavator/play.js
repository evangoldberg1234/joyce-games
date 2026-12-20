/* Playable 3D excavator: smooth continuous hold-to-move hydraulics, scoop, dump, horn.
   Sounds only on tap — zero autoplay. */
(function (root) {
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

  function honk() {
    var Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return;
    try {
      var audio = new Ctx();
      var t = audio.currentTime;
      [330, 415].forEach(function (freq, index) {
        var osc = audio.createOscillator();
        var gain = audio.createGain();
        osc.type = "sawtooth";
        osc.frequency.value = freq;
        osc.connect(gain);
        gain.connect(audio.destination);
        var startAt = t + index * 0.14;
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.08, startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.2);
        osc.start(startAt);
        osc.stop(startAt + 0.22);
      });
    } catch (err) { /* missing speaker should not block play */ }
  }

  function start(opts) {
    var speak = opts.speak;
    var engine3d = null;
    var play = el("div", "machine-play drive-play is-3d");
    var scene = el("div", "scene");
    var dock = el("div", "machine-dock drive-bar dock-3d");
    play.appendChild(scene);
    play.appendChild(dock);
    opts.mount.innerHTML = "";
    opts.mount.appendChild(play);
    document.body.classList.add("is-driving");

    function attach(eng) {
      if (!eng || engine3d) return;
      engine3d = eng;
      engine3d.enterPlayMode();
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
      if (engine3d) engine3d.scoop();
    });
    var dump = iconButton("scoop", "⬇️", "Dump");
    dump.addEventListener("click", function () {
      if (engine3d) engine3d.dump();
    });
    var horn = iconButton("tool-btn horn-btn", "📯", "Horn");
    horn.addEventListener("click", function () {
      if (engine3d) engine3d.triggerHorn();
      honk();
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
      document.body.classList.remove("is-driving");
      if (opts.onAgain) opts.onAgain();
    });

    dock.appendChild(scoop);
    dock.appendChild(dump);
    dock.appendChild(horn);
    dock.appendChild(speaker);
    dock.appendChild(again);
  }

  root.BernieExcavatorPlay = { start: start };
})(typeof window !== "undefined" ? window : global);
