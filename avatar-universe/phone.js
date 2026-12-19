/* Pretend World Phone. In-game numbers only. No real calls, no phone links. */
(function () {
  var store = window.AUStore;
  var draw = window.AUDraw;
  var ui = window.AUUI;

  var PRETEND_PALS = [
    {
      id: "pal-gumdrop", name: "Gumdrop", portrait: "preset-star", worldNumber: "201", pretend: true,
      greeting: "Hi! My candy planet smells like frosting!",
      voice: { pitch: 1.36, rate: 1.06 },
      replies: {
        wave: "Hi hi! I'm waving a giant lollipop at you!",
        laugh: "Hee hee! You just made the gumdrops bounce!",
        heart: "Aww, sending you a sparkly marshmallow heart!",
        star: "Yay! A golden sugar star just for you!"
      }
    },
    {
      id: "pal-crystal", name: "Crystal", portrait: "preset-moon", worldNumber: "202", pretend: true,
      greeting: "Hello! Come explore my crystal cave!",
      voice: { pitch: 1.22, rate: 0.96 },
      replies: {
        wave: "Hello friend! The crystals shimmer when you wave.",
        laugh: "Oh, that echoes so nicely in my cave!",
        heart: "Sending a glowing rainbow crystal heart!",
        star: "Here is a bright starstone from my planet."
      }
    },
    {
      id: "pal-comet", name: "Comet", portrait: "preset-pilot", worldNumber: "203", pretend: true,
      greeting: "Zoom! Ready for a Cloud Hopper race?",
      voice: { pitch: 1.08, rate: 1.16 },
      replies: {
        wave: "Whoosh! High-five from orbit!",
        laugh: "Haha, I almost did a flip in my spacesuit!",
        heart: "Roger that! Big cosmic heart received!",
        star: "Zoom zoom! Ten bonus rocket stars for you!"
      }
    },
    {
      id: "pal-moss", name: "Moss", portrait: "preset-flower", worldNumber: "204", pretend: true,
      greeting: "Hi friend! I planted glowing flowers!",
      voice: { pitch: 0.95, rate: 0.93 },
      replies: {
        wave: "Hello there! Even the pine trees are waving back.",
        laugh: "That made a tiny squirrel giggle beside me.",
        heart: "Sending a warm garden heart full of sunshine.",
        star: "You earned a cozy firefly star tonight."
      }
    }
  ];

  var GREETINGS = [
    "Hi! I was building a planet.",
    "Hello! Want to play a 3D game?",
    "You called! I saved you a golden star.",
    "Hi from my cozy house!",
    "Beep beep. I mean, hello!"
  ];
  var EMOTES = [
    { id: "wave", label: "👋 Wave", burst: "👋", line: "I'm waving back!" },
    { id: "laugh", label: "😂 Laugh", burst: "😂", line: "Hee hee! That's so funny!" },
    { id: "heart", label: "💖 Heart", burst: "💖", line: "Sending you a big heart!" },
    { id: "star", label: "⭐ Star", burst: "⭐", line: "You get a shiny gold star!" }
  ];

  var phone = null;
  var callLayer = null;
  var stopRing = null;
  var ringTimer = 0;
  var dial = "";
  var voiceEnabled = true;
  var currentSpeechText = "";

  function hasSpeech() {
    return typeof window !== "undefined" && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function";
  }

  function stopSpeaking() {
    if (!hasSpeech()) return;
    try { window.speechSynthesis.cancel(); } catch (err) { /* ignore */ }
  }

  function voiceForProfile(profile) {
    if (profile && profile.voice) return profile.voice;
    var name = String((profile && profile.name) || "Friend");
    var hash = 0;
    for (var i = 0; i < name.length; i++) hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
    var p = 0.96 + (Math.abs(hash) % 36) / 100;
    var r = 0.96 + (Math.abs(hash >> 4) % 18) / 100;
    return { pitch: p, rate: r };
  }

  function pickVoice() {
    if (!hasSpeech()) return null;
    try {
      var list = window.speechSynthesis.getVoices() || [];
      for (var i = 0; i < list.length; i++) {
        if (/^en(-|_|$)/i.test(list[i].lang || "") && list[i].localService) return list[i];
      }
      for (var j = 0; j < list.length; j++) {
        if (/^en(-|_|$)/i.test(list[j].lang || "")) return list[j];
      }
    } catch (err) { /* ignore */ }
    return null;
  }

  /* Speaks ONLY from an explicit user tap — never called automatically on connect! */
  function speakReply(profile, text, artNode) {
    if (!hasSpeech() || !text) return;
    if (window.AUSfx && window.AUSfx.isMuted && window.AUSfx.isMuted()) return;
    stopSpeaking();
    try {
      var utter = new window.SpeechSynthesisUtterance(text);
      var cfg = voiceForProfile(profile);
      utter.pitch = cfg.pitch;
      utter.rate = cfg.rate;
      utter.volume = 0.95;
      var v = pickVoice();
      if (v) utter.voice = v;
      if (artNode) {
        utter.onstart = function () { artNode.classList.add("is-speaking"); };
        utter.onend = function () { artNode.classList.remove("is-speaking"); };
        utter.onerror = function () { artNode.classList.remove("is-speaking"); };
      }
      window.speechSynthesis.speak(utter);
    } catch (err) { /* ignore unsupported speech errors */ }
  }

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

  function allContacts() {
    var list = store.profiles().slice();
    var i;
    for (i = 0; i < PRETEND_PALS.length; i++) list.push(PRETEND_PALS[i]);
    return list;
  }

  function findNumber(digits) {
    var all = allContacts();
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
    if (window.AUSfx && window.AUSfx.isMuted && window.AUSfx.isMuted()) return;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    var ctx = new AudioCtx();
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 523.25;
    gain.gain.value = 0.035;
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (ctx.resume) {
      try {
        var resumeP = ctx.resume();
        if (resumeP && resumeP.catch) resumeP.catch(function () {});
      } catch (errR) { /* ignore */ }
    }
    osc.start();
    var step = 0;
    var closed = false;
    var pulse = window.setInterval(function () {
      if (closed || ctx.state === "closed") return;
      try {
        step += 1;
        osc.frequency.value = step % 2 ? 659.25 : 523.25;
        gain.gain.value = step % 2 ? 0.025 : 0.04;
      } catch (err) { /* audio context closed */ }
    }, 380);
    stopRing = function () {
      closed = true;
      window.clearInterval(pulse);
      try { osc.stop(); } catch (err) { /* already stopped */ }
      try {
        if (ctx.state !== "closed") {
          var closeP = ctx.close();
          if (closeP && closeP.catch) closeP.catch(function () {});
        }
      } catch (err2) { /* already closed */ }
    };
  }

  function spawnBurst(stage, symbol) {
    if (!stage) return;
    var i;
    for (i = 0; i < 6; i++) {
      var sp = ui.el("span", "au-call-float", symbol);
      sp.style.left = (18 + Math.random() * 64) + "%";
      sp.style.animationDelay = (i * 0.07) + "s";
      stage.appendChild(sp);
      (function (node) {
        window.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 1250);
      })(sp);
    }
  }

  function hangUp() {
    silence();
    stopSpeaking();
    currentSpeechText = "";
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
    callLayer.setAttribute("aria-label", "Pretend video call");

    var body = ui.el("div", "au-call-body");
    var badge = ui.el("p", "au-call-badge", "Pretend call. Not a real phone.");
    var title = ui.el("h2", "au-modal-title", "Calling " + profile.name + "…");
    var who = ui.el("p", "au-profile-kicker", label(profile) + (profile.pretend ? " · Pretend pal" : ""));
    var stage = ui.el("div", "au-call-stage");
    var art = ui.el("div", "au-profile-art au-call-art au-ringing");
    fillPortrait(art, profile);
    stage.appendChild(art);

    var bubble = ui.el("p", "au-call-bubble", "Ringing…");
    var voiceBar = ui.el("div", "au-call-voice-bar");
    var emotes = ui.el("div", "au-actions au-call-emotes");

    body.appendChild(badge);
    body.appendChild(title);
    body.appendChild(who);
    body.appendChild(stage);
    body.appendChild(bubble);
    if (hasSpeech()) body.appendChild(voiceBar);
    body.appendChild(emotes);

    var bar = ui.el("div", "au-modal-bar");
    var hang = ui.btn("au-btn au-hangup", "📵 Hang Up");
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
      if (window.AUSfx) window.AUSfx.play("emote");
      art.className = "au-profile-art au-call-art is-waving";
      title.textContent = "Connected with " + profile.name + "!";
      var greeting = profile.greeting || GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
      currentSpeechText = greeting;
      bubble.textContent = greeting;
      spawnBurst(stage, "✨");

      if (hasSpeech()) {
        var hearBtn = ui.btn("au-btn au-voice-btn", "🗣️ Hear " + profile.name);
        hearBtn.setAttribute("aria-label", "Hear " + profile.name + " speak this reply");
        hearBtn.addEventListener("click", function () {
          speakReply(profile, currentSpeechText || greeting, art);
        });
        var autoReplyVoice = ui.btn("au-btn au-voice-toggle" + (voiceEnabled ? " is-on" : ""), voiceEnabled ? "🔊 Reply voice: On" : "🔇 Reply voice: Off");
        autoReplyVoice.setAttribute("aria-pressed", voiceEnabled ? "true" : "false");
        autoReplyVoice.addEventListener("click", function () {
          voiceEnabled = !voiceEnabled;
          if (!voiceEnabled) stopSpeaking();
          autoReplyVoice.className = "au-btn au-voice-toggle" + (voiceEnabled ? " is-on" : "");
          autoReplyVoice.textContent = voiceEnabled ? "🔊 Reply voice: On" : "🔇 Reply voice: Off";
          autoReplyVoice.setAttribute("aria-pressed", voiceEnabled ? "true" : "false");
        });
        voiceBar.appendChild(hearBtn);
        voiceBar.appendChild(autoReplyVoice);
      }

      var i;
      for (i = 0; i < EMOTES.length; i++) {
        (function (emote) {
          var b = ui.btn("au-btn au-emote-btn", emote.label);
          b.addEventListener("click", function () {
            if (window.AUSfx) window.AUSfx.play("emote");
            art.className = "au-profile-art au-call-art";
            void art.offsetWidth;
            art.className = "au-profile-art au-call-art is-waving";
            var replyLine = (profile.replies && profile.replies[emote.id]) || emote.line;
            currentSpeechText = replyLine;
            bubble.textContent = replyLine;
            spawnBurst(stage, emote.burst);
            if (voiceEnabled && hasSpeech()) {
              speakReply(profile, replyLine, art);
            }
          });
          emotes.appendChild(b);
        })(EMOTES[i]);
      }
    }, 1150);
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
    body.appendChild(ui.el("h2", "au-modal-title", "📞 World Phone"));
    body.appendChild(ui.el("p", "au-profile-kicker", "Pretend call. Not a real phone. In-game World Numbers only."));
    var screen = ui.el("p", "au-phone-screen", "WORLD-" + (dial || "___"));
    body.appendChild(screen);
    var status = ui.el("p", "au-profile-kicker", "");
    body.appendChild(status);

    var pad = ui.el("div", "au-pin");
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "Call"];
    var i;
    for (i = 0; i < keys.length; i++) {
      (function (key) {
        var b = ui.btn("au-key" + (key === "Call" ? " au-key-call" : ""), key === "⌫" ? "Del" : key);
        b.setAttribute("aria-label", key === "⌫" ? "Delete digit" : key === "Call" ? "Call this pretend number" : key);
        b.addEventListener("click", function () {
          if (window.AUSfx) window.AUSfx.play("tap");
          if (key === "⌫") dial = dial.slice(0, -1);
          else if (key === "Call") {
            if (dial.length < 3) {
              status.textContent = "Type a 3- or 4-digit pretend number.";
              return;
            }
            var who = findNumber(dial);
            if (!who) {
              status.textContent = "Nobody has that pretend number yet.";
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

    body.appendChild(ui.el("p", "au-profile-kicker au-section-kicker", "Contacts & Pretend Pals"));
    var all = allContacts();
    for (i = 0; i < all.length; i++) {
      (function (profile) {
        var row = ui.el("div", "au-phone-row");
        var art = ui.el("div", "au-profile-face");
        fillPortrait(art, profile);
        row.appendChild(art);
        var copy = ui.el("div", "au-profile-copy");
        var nameLine = ui.el("p", "au-profile-name");
        nameLine.appendChild(document.createTextNode(profile.name));
        if (profile.pretend) nameLine.appendChild(ui.el("span", "au-pal-tag", "Pretend"));
        copy.appendChild(nameLine);
        copy.appendChild(ui.el("p", "au-profile-line", label(profile)));
        row.appendChild(copy);
        var call = ui.btn("au-btn au-btn-main", "📞 Call");
        call.addEventListener("click", function () { showCall(profile); });
        row.appendChild(call);
        body.appendChild(row);
      })(all[i]);
    }

    var close = ui.btn("au-btn", "Close");
    close.addEventListener("click", closePhone);
    bar.appendChild(close);
  }

  function open() {
    if (phone) return;
    if (window.AUSfx) window.AUSfx.play("tap");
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
