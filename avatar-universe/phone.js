/* Pretend World Phone. In-game numbers only. No real calls, no phone links. */
(function () {
  var store = window.AUStore;
  var draw = window.AUDraw;
  var ui = window.AUUI;

  var GREETINGS = [
    "Hi! I was building a planet.",
    "Hello! Want to play?",
    "You called! I saved you a star.",
    "Hi from my house!",
    "Beep beep. I mean, hello!"
  ];
  var EMOTES = [
    { id: "wave", label: "Wave", line: "I'm waving!" },
    { id: "laugh", label: "Laugh", line: "Hee hee!" },
    { id: "heart", label: "Heart", line: "I like you!" },
    { id: "star", label: "Star", line: "You get a star!" }
  ];

  var phone = null;
  var callLayer = null;
  var stopRing = null;
  var ringTimer = 0;
  var dial = "";

  function label(profile) {
    return store.formatWorldNumber(profile.worldNumber);
  }

  function fillPortrait(node, profile) {
    while (node.firstChild) node.removeChild(node.firstChild);
    if (profile && profile.portrait === "selfie" && profile.selfie) {
      var img = document.createElement("img");
      img.className = "au-selfie";
      img.alt = "";
      node.appendChild(img);
      img.src = profile.selfie;
      return;
    }
    if (draw) node.innerHTML = draw.portraitSvg(profile, (profile && profile.avatars) || []);
  }

  function findNumber(digits) {
    var all = store.profiles();
    var i;
    for (i = 0; i < all.length; i++) if (all[i].worldNumber === digits) return all[i];
    return null;
  }

  function silence() {
    if (ringTimer) {
      rootClear(ringTimer);
      ringTimer = 0;
    }
    if (stopRing) {
      stopRing();
      stopRing = null;
    }
  }

  function rootClear(id) {
    window.clearTimeout(id);
    window.clearInterval(id);
  }

  function startRing() {
    silence();
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    var ctx = new AudioCtx();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 440;
    gain.gain.value = 0.035;
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (ctx.resume) ctx.resume();
    osc.start();
    var step = 0;
    var pulse = window.setInterval(function () {
      step += 1;
      osc.frequency.value = step % 2 ? 494 : 440;
      gain.gain.value = step % 2 ? 0.02 : 0.04;
    }, 420);
    stopRing = function () {
      window.clearInterval(pulse);
      try { osc.stop(); } catch (err) { /* already stopped */ }
      try { ctx.close(); } catch (err2) { /* already closed */ }
    };
  }

  function hangUp() {
    silence();
    if (callLayer && callLayer.parentNode) callLayer.parentNode.removeChild(callLayer);
    callLayer = null;
  }

  function showCall(profile) {
    hangUp();
    startRing();
    callLayer = document.createElement("div");
    callLayer.className = "au-call";
    callLayer.setAttribute("role", "dialog");
    callLayer.setAttribute("aria-modal", "true");
    callLayer.setAttribute("aria-label", "Pretend call");
    var body = ui.el("div", "au-call-body");
    var title = ui.el("h2", "au-modal-title", "Calling");
    var who = ui.el("p", "au-profile-kicker", profile.name + " · " + label(profile));
    var note = ui.el("p", "au-profile-kicker", "Pretend call. Not a real phone.");
    var art = ui.el("div", "au-profile-art au-call-art au-ringing");
    fillPortrait(art, profile);
    var bubble = ui.el("p", "au-call-bubble", "Ringing…");
    var emotes = ui.el("div", "au-actions au-call-emotes");
    body.appendChild(title);
    body.appendChild(who);
    body.appendChild(note);
    body.appendChild(art);
    body.appendChild(bubble);
    body.appendChild(emotes);
    var bar = ui.el("div", "au-modal-bar");
    var hang = ui.btn("au-btn au-hangup", "Hang Up");
    hang.addEventListener("click", hangUp);
    bar.appendChild(hang);
    callLayer.appendChild(body);
    callLayer.appendChild(bar);
    document.body.appendChild(callLayer);
    ringTimer = window.setTimeout(function () {
      ringTimer = 0;
      silence();
      if (!callLayer) return;
      if (store && store.note) store.note("calls");
      art.className = "au-profile-art au-call-art is-waving";
      title.textContent = "Hello!";
      bubble.textContent = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
      var i;
      for (i = 0; i < EMOTES.length; i++) {
        (function (emote) {
          var b = ui.btn("au-btn", emote.label);
          b.addEventListener("click", function () {
            art.className = "au-profile-art au-call-art is-waving";
            bubble.textContent = emote.line;
          });
          emotes.appendChild(b);
        })(EMOTES[i]);
      }
    }, 1400);
  }

  function closePhone() {
    if (phone && phone.parentNode) phone.parentNode.removeChild(phone);
    phone = null;
    dial = "";
  }

  function paintPhone() {
    if (!phone) return;
    var body = phone.querySelector(".au-phone-body");
    var bar = phone.querySelector(".au-modal-bar");
    ui.clear(body);
    ui.clear(bar);
    body.appendChild(ui.el("h2", "au-modal-title", "World Phone"));
    body.appendChild(ui.el("p", "au-profile-kicker", "Pretend calls only. These are not real phone numbers."));
    var screen = ui.el("p", "au-phone-screen", "WORLD-" + dial);
    body.appendChild(screen);
    var status = ui.el("p", "au-profile-kicker", "");
    body.appendChild(status);
    var all = store.profiles();
    var i;
    for (i = 0; i < all.length; i++) {
      (function (profile) {
        var row = ui.el("div", "au-phone-row");
        var art = ui.el("div", "au-profile-face");
        fillPortrait(art, profile);
        row.appendChild(art);
        var copy = ui.el("div", "au-profile-copy");
        copy.appendChild(ui.el("p", "au-profile-name", profile.name));
        copy.appendChild(ui.el("p", "au-profile-line", label(profile)));
        row.appendChild(copy);
        var call = ui.btn("au-btn au-btn-main", "Call");
        call.addEventListener("click", function () { showCall(profile); });
        row.appendChild(call);
        body.appendChild(row);
      })(all[i]);
    }
    var pad = ui.el("div", "au-pin");
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "Call"];
    for (i = 0; i < keys.length; i++) {
      (function (key) {
        var b = ui.btn("au-key", key === "⌫" ? "Del" : key);
        b.setAttribute("aria-label", key === "⌫" ? "Delete digit" : key === "Call" ? "Call this pretend number" : key);
        b.addEventListener("click", function () {
          if (key === "⌫") dial = dial.slice(0, -1);
          else if (key === "Call") {
            if (dial.length < 3) {
              status.textContent = "Type a pretend number.";
              return;
            }
            var who = findNumber(dial);
            if (!who) {
              status.textContent = "Nobody has that pretend number.";
              return;
            }
            showCall(who);
            return;
          } else if (dial.length < 4) dial += key;
          paintPhone();
        });
        pad.appendChild(b);
      })(keys[i]);
    }
    body.appendChild(pad);
    var close = ui.btn("au-btn", "Close");
    close.addEventListener("click", closePhone);
    bar.appendChild(close);
  }

  function open() {
    if (phone) return;
    dial = "";
    phone = document.createElement("div");
    phone.className = "au-modal au-phone";
    phone.setAttribute("role", "dialog");
    phone.setAttribute("aria-modal", "true");
    phone.setAttribute("aria-label", "World Phone");
    phone.appendChild(ui.el("div", "au-modal-body au-phone-body"));
    phone.appendChild(ui.el("div", "au-modal-bar"));
    document.body.appendChild(phone);
    paintPhone();
  }

  function mount() {
    var btn = document.getElementById("world-phone");
    if (!btn) return;
    btn.setAttribute("aria-label", "World Phone, pretend calls only");
    btn.addEventListener("click", open);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") hangUp();
  });
  window.addEventListener("pagehide", hangUp);

  window.AUPhone = {
    mount: mount,
    open: open,
    call: showCall,
    hangUp: hangUp
  };
})();
