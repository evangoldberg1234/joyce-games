/* Playable 3D running engine. Smooth tap-or-hold rev physics.
   Rev sound plays ONLY when the rev/horn button is tapped — never autoplay. */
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

  function revSound() {
    var Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return;
    try {
      var audio = new Ctx();
      var t = audio.currentTime;
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(72, t);
      osc.frequency.exponentialRampToValueAtTime(195, t + 0.28);
      osc.frequency.exponentialRampToValueAtTime(92, t + 0.56);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.09, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.62);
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

    var rev = iconButton("scoop", "🏁", "Rev");
    rev.addEventListener("pointerdown", function () {
      rev.classList.add("held");
      if (engine3d) engine3d.setRev(true);
    });
    function releaseRev() {
      rev.classList.remove("held");
      if (engine3d) engine3d.setRev(false);
    }
    rev.addEventListener("pointerup", releaseRev);
    rev.addEventListener("pointerleave", releaseRev);
    rev.addEventListener("pointercancel", releaseRev);
    rev.addEventListener("click", function () {
      if (engine3d && engine3d.blipRev) engine3d.blipRev();
      else if (engine3d) engine3d.setRev(true);
      revSound();
    });

    var horn = iconButton("tool-btn horn-btn", "📯", "Horn");
    horn.addEventListener("click", function () {
      if (engine3d) engine3d.triggerHorn();
      revSound();
    });
    var speaker = el("button", "speaker");
    speaker.type = "button";
    speaker.textContent = "🔊";
    speaker.setAttribute("aria-label", "Hear it");
    speaker.addEventListener("click", function () {
      if (!speak) return;
      speak.arm();
      speak.speak("Rev the engine!");
    });
    var again = iconButton("again", "↻", "Build again");
    again.addEventListener("click", function () {
      document.body.classList.remove("is-driving");
      if (opts.onAgain) opts.onAgain();
    });

    dock.appendChild(rev);
    dock.appendChild(horn);
    dock.appendChild(speaker);
    dock.appendChild(again);
  }

  root.BernieEnginePlay = { start: start };
})(typeof window !== "undefined" ? window : global);
