/*
 * Kids Chat: a floating chat bubble that lets a kid talk to her Grok Bot.
 * Self-contained (loads chat.css from its own folder). No build step, no dependencies.
 *
 * Put this on a page:
 *   <script>window.KIDS_CHAT = { kid: "miriam", botName: "Mirlil", functionsUrl: "https://<ref>.supabase.co/functions/v1" };</script>
 *   <script src="chat/chat.js" defer></script>
 *
 * Options (all optional except kid):
 *   kid            "miriam" | "joyce"
 *   kidName        shown in the passcode screen ("Hi Miriam!")
 *   botName        "Mirlil" / "Sofie"
 *   botEmoji       avatar emoji for the bot
 *   functionsUrl   Supabase Edge Functions base URL. Empty = "chat is sleeping".
 *   theme          "rainbow" or "plain"
 *   colors         { accent, accentDark, kidBubble, kidInk, botBubble, ink, line }
 *   quickReplies   array of short strings shown as big buttons (set [] to hide)
 *   passcodeKeypad true = big number keypad (default), false = text box (for word passcodes)
 *   pollMs         how often to check for replies while the chat is open (default 3000)
 *   gameRequestButton  show the "🎮 New game" button once the server reports stars (default true; false hides it)
 *   gameCost       price shown on that button (default 20; the server decides the real price)
 *
 * Stars: when the backend has the star ledger, kid-chat-poll returns `stars` and the header shows "⭐ N".
 * A game request (the 🎮 button, or KidsChat.requestGame(text, {forFriend})) sends `game_request: true`; the server
 * deducts the stars, or answers 402 with a kid-friendly `message` that is shown as is. The page can read and push
 * the balance with KidsChat.stars() / KidsChat.setStars(n), and listen for window "kidschat:stars" events
 * ({detail: {kid, stars}}). Older backends without stars simply show no star counter and no 🎮 button.
 *
 * Security notes: no secret lives in this file. The kid types the family passcode once; the server returns a
 * signed device token (kept in localStorage) that expires. All text is rendered with textContent.
 *
 * Confirmed messages are also kept in localStorage (kidsChat.<kid>.history) so a reload or a page
 * change still shows the conversation. Unsent local placeholders are not stored. The first poll still
 * omits after_id, and the reply is merged in by id.
 *
 * Polls redraw the list only when a message was added, a status changed, or the thinking line
 * flipped. If she has scrolled up, the list stays put and a pill offers a way back to the bottom.
 *
 * A new reply from the bot, while the chat is closed or she is scrolled up, shows an in-page
 * banner, an unread count on the bubble and the tab title. The 🔔 button can also chime and,
 * where the browser allows it, post a Notification. kidsChat.<kid>.notified remembers the last
 * bot message already announced, so a reload does not repeat it.
 */
(function () {
  "use strict";
  if (window.__kidsChatLoaded) return;
  window.__kidsChatLoaded = true;

  var user = window.KIDS_CHAT || {};
  var KID = String(user.kid || "").toLowerCase();
  var defaults = {
    kidName: KID ? KID.charAt(0).toUpperCase() + KID.slice(1) : "friend",
    botName: "Bot",
    botEmoji: "🤖",
    functionsUrl: "",
    theme: "plain",
    colors: {},
    quickReplies: ["👋 Hi!", "😂", "❤️", "👍", "🌈", "Tell me a joke!"],
    passcodeKeypad: true,
    pollMs: 3000,
    closedPollMs: 30000,
    thinkingTimeoutMs: 5 * 60 * 1000,
    maxChars: 300,
    gameRequestButton: true,
    gameCost: 20
  };
  var cfg = {};
  Object.keys(defaults).forEach(function (k) { cfg[k] = user[k] !== undefined ? user[k] : defaults[k]; });
  cfg.functionsUrl = String(cfg.functionsUrl || "").trim().replace(/\/+$/, "");
  if (cfg.functionsUrl && !/^https:\/\//.test(cfg.functionsUrl) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(cfg.functionsUrl + "/")) {
    cfg.functionsUrl = ""; // only https (or localhost for testing)
  }

  // ---------------------------------------------------------------------------------------------
  // Styles: load chat.css from next to this script.
  // ---------------------------------------------------------------------------------------------
  var here = (function () {
    var s = document.currentScript;
    if (!s) {
      var all = document.getElementsByTagName("script");
      for (var i = all.length - 1; i >= 0; i--) if (/chat\.js(\?|$)/.test(all[i].src)) { s = all[i]; break; }
    }
    return s && s.src ? s.src.replace(/[^/]*$/, "") : "chat/";
  })();
  if (!document.querySelector('link[href$="chat.css"]')) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = here + "chat.css";
    document.head.appendChild(link);
  }

  // ---------------------------------------------------------------------------------------------
  // Storage
  // ---------------------------------------------------------------------------------------------
  var KEY = "kidsChat." + KID + ".";
  function load(k) { try { return localStorage.getItem(KEY + k); } catch (e) { return null; } }
  function save(k, v) {
    try {
      if (v === null) localStorage.removeItem(KEY + k);
      else localStorage.setItem(KEY + k, v);
      return true;
    } catch (e) { /* private mode or quota */
      return false;
    }
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }
  function storedId(key) {
    var raw = load(key);
    if (raw == null || raw === "") return null;
    var n = Number(raw);
    return isFinite(n) && n >= 0 ? n : null;
  }
  var sessionId = load("session");
  if (!sessionId) { sessionId = uuid(); save("session", sessionId); }
  var token = load("token");

  // ---------------------------------------------------------------------------------------------
  // DOM helpers
  // ---------------------------------------------------------------------------------------------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function button(cls, text, label, onTap) {
    var b = el("button", cls, text);
    b.type = "button";
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", onTap);
    return b;
  }

  var root = el("div", "kc-root kc-theme-" + (cfg.theme === "rainbow" ? "rainbow" : "plain"));
  var c = cfg.colors || {};
  var vars = { accent: "--kc-accent", accentDark: "--kc-accent-dark", kidBubble: "--kc-kid-bg", kidInk: "--kc-kid-ink",
    botBubble: "--kc-bot-bg", ink: "--kc-ink", line: "--kc-line" };
  Object.keys(vars).forEach(function (k) { if (c[k]) root.style.setProperty(vars[k], c[k]); });

  // Floating bubble
  var fab = button("kc-fab", "", "Chat with " + cfg.botName, function () { setOpen(!isOpen); });
  var fabFace = el("span", "kc-fab-face", "💬");
  fabFace.setAttribute("aria-hidden", "true");
  var fabLabel = el("span", "kc-fab-label", "Chat with " + cfg.botName);
  var badge = el("span", "kc-badge", "");
  badge.hidden = true;
  fab.appendChild(fabFace);
  fab.appendChild(fabLabel);
  fab.appendChild(badge);

  // Panel
  var panel = el("section", "kc-panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Chat with " + cfg.botName);
  panel.hidden = true;

  var head = el("header", "kc-head");
  var avatar = el("span", "kc-avatar", cfg.botEmoji);
  avatar.setAttribute("aria-hidden", "true");
  var headText = el("div", "kc-head-text");
  var headName = el("div", "kc-head-name", cfg.botName);
  var headSub = el("div", "kc-head-sub", "");
  headText.appendChild(headName);
  headText.appendChild(headSub);
  var closeBtn = button("kc-close", "✕", "Close chat", function () { setOpen(false); });
  var starsPill = el("span", "kc-stars", "");
  starsPill.hidden = true;
  var bellBtn = button("kc-bell", "🔕", "Notifications off", onBell);
  bellBtn.setAttribute("aria-pressed", "false");
  head.appendChild(avatar);
  head.appendChild(headText);
  head.appendChild(starsPill);
  head.appendChild(bellBtn);
  head.appendChild(closeBtn);

  var body = el("div", "kc-body");
  panel.appendChild(head);
  panel.appendChild(body);
  root.appendChild(panel);
  root.appendChild(fab);

  var toast = el("div", "kc-toast", "");
  toast.setAttribute("role", "status");
  toast.hidden = true;
  panel.appendChild(toast);
  var toastTimer = null;
  function showToast(text, ms) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, ms || 3500);
  }

  var banner = button("kc-reply", "", "Open the new reply", onBanner);
  banner.hidden = true;
  var bannerEmoji = el("span", "kc-reply-emoji", cfg.botEmoji);
  bannerEmoji.setAttribute("aria-hidden", "true");
  var bannerBody = el("span", "kc-reply-body");
  var bannerTitle = el("span", "kc-reply-title", cfg.botName);
  var bannerText = el("span", "kc-reply-text", "");
  bannerBody.appendChild(bannerTitle);
  bannerBody.appendChild(bannerText);
  banner.appendChild(bannerEmoji);
  banner.appendChild(bannerBody);
  root.appendChild(banner);

  // ---------------------------------------------------------------------------------------------
  // Network
  // ---------------------------------------------------------------------------------------------
  function mockStars() {
    try {
      return /(?:^|[?&])starsmock=1(?:&|$)/.test(window.location.search);
    } catch (err) {
      return false;
    }
  }

  function api(fn, payload, method) {
    /* Mock mode must not call the server or replace the saved token. */
    if (mockStars()) return Promise.resolve({ ok: false, error: "offline", mock: true, status: 0 });
    var url = cfg.functionsUrl + "/" + fn;
    var opts = { method: method || "POST", headers: {}, cache: "no-store" };
    if (opts.method === "GET") {
      url += "?kid=" + encodeURIComponent(KID);
    } else {
      opts.headers["Content-Type"] = "application/json";
      payload.kid = KID;
      opts.body = JSON.stringify(payload);
    }
    var ctl = window.AbortController ? new AbortController() : null;
    if (ctl) { opts.signal = ctl.signal; setTimeout(function () { ctl.abort(); }, 15000); }
    return fetch(url, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        data = data || {};
        data.status = res.status;
        if (data.token) { token = data.token; save("token", token); }
        return data;
      });
    }, function () { return { status: 0, ok: false, error: "offline" }; });
  }

  // ---------------------------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------------------------
  var HISTORY_MAX = 500;
  var NEAR_BOTTOM = 60;
  var isOpen = false;
  var mode = "idle"; // idle | checking | sleeping | nocode | locked | chat
  var messages = []; // {id, direction, text, status, created_at, local?}
  var lastId = 0;
  var pollTimer = null;
  var polling = false;
  var unread = 0;
  var stars = null; // last balance the server reported (null = unknown / backend without stars)
  var newBelow = false;
  var paintingList = false;
  var scrollGen = 0;
  var seenId = storedId("seen");
  var notifiedId = storedId("notified");
  if (seenId == null && notifiedId != null) seenId = notifiedId;
  var alertsOn = load("alerts") === "1";
  var titleBase = "";
  var bannerTimer = null;
  var bannerId = 0;
  var audioCtx = null;
  var audioArmed = false;
  paintBell();

  function paintBell() {
    bellBtn.textContent = alertsOn ? "🔔" : "🔕";
    bellBtn.setAttribute("aria-pressed", alertsOn ? "true" : "false");
    bellBtn.setAttribute("aria-label", alertsOn ? "Notifications on" : "Notifications off");
  }

  function onBell() {
    alertsOn = !alertsOn;
    save("alerts", alertsOn ? "1" : "0");
    paintBell();
    if (!alertsOn) return;
    armAudio();
    if (typeof window.Notification !== "function") {
      showToast("You'll see replies here while this page is open. Add it to your Home Screen for alerts when you're away.", 7000);
      return;
    }
    if (Notification.permission === "granted") {
      showToast("I'll ping you when " + cfg.botName + " replies!", 3500);
      return;
    }
    if (Notification.permission === "denied") {
      showToast("Alerts are blocked in the browser. You'll still see them on this page.", 6500);
      return;
    }
    try {
      var asked = Notification.requestPermission();
      if (asked && asked.then) {
        asked.then(function (result) {
          if (result === "granted") showToast("I'll ping you when " + cfg.botName + " replies!", 3500);
          else showToast("That's ok. You'll still see replies here while this page is open.", 6000);
        }, function () {
          showToast("You'll still see replies here while this page is open.", 5000);
        });
      }
    } catch (e) {
      showToast("You'll still see replies here while this page is open.", 5000);
    }
  }

  function onBanner() {
    var id = bannerId;
    hideBanner();
    if (!isOpen || mode !== "chat") setOpen(true);
    revealMessage(id);
    if (mode === "chat") markRead();
  }

  function armAudio() {
    audioArmed = true;
    if (!alertsOn) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) { /* this browser has no sound */ }
  }
  document.addEventListener("pointerdown", armAudio, true);
  document.addEventListener("keydown", armAudio, true);

  function chime() {
    if (!alertsOn || !audioArmed) return;
    try {
      armAudio();
      if (!audioCtx) return;
      var now = audioCtx.currentTime;
      var notes = [523.25, 659.25];
      for (var i = 0; i < notes.length; i++) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = notes[i];
        var start = now + i * 0.09;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.045, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      }
    } catch (e) { /* sound is blocked */ }
  }

  function previewOf(m) {
    var text = String((m && m.text) || "").replace(/\s+/g, " ").trim();
    if (!text) return "Sent a message";
    if (text.length > 90) return text.slice(0, 89) + "…";
    return text;
  }

  function hideBanner() {
    clearTimeout(bannerTimer);
    bannerTimer = null;
    banner.hidden = true;
  }

  function showBanner(m, count) {
    bannerId = m.id;
    bannerTitle.textContent = count > 1 ? cfg.botName + " · " + count + " new" : cfg.botName;
    bannerText.textContent = previewOf(m);
    banner.setAttribute("aria-label", "Open " + cfg.botName + "'s reply");
    banner.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(hideBanner, 8000);
  }

  function setUnreadTitle(n) {
    var stripped = String(document.title || "").replace(/^\(\d+\)\s+/, "");
    if (!titleBase) titleBase = stripped;
    var next = n > 0 ? "(" + n + ") " + titleBase : titleBase;
    if (document.title !== next) document.title = next;
  }

  function maxBotId() {
    var max = 0;
    for (var i = 0; i < messages.length; i++) {
      var m = messages[i];
      if (m.direction === "bot" && isConfirmed(m) && m.id > max) max = m.id;
    }
    return max;
  }

  function countUnseen() {
    if (seenId == null) return 0;
    var n = 0;
    for (var i = 0; i < messages.length; i++) {
      var m = messages[i];
      if (m.direction === "bot" && isConfirmed(m) && m.id > seenId) n++;
    }
    return n;
  }

  function syncUnread() {
    unread = countUnseen();
    var show = unread > 0 && !isOpen;
    badge.hidden = !show;
    if (show) badge.textContent = unread > 9 ? "9+" : String(unread);
    fab.classList.toggle("kc-hot", show);
    setUnreadTitle(unread);
  }

  function baselineNotices() {
    if (notifiedId != null) return;
    var max = maxBotId();
    if (!max) return;
    notifiedId = max;
    seenId = max;
    save("notified", String(max));
    save("seen", String(max));
  }

  function markRead() {
    var max = maxBotId();
    hideBanner();
    if (max) {
      if (notifiedId == null || max > notifiedId) {
        notifiedId = max;
        save("notified", String(max));
      }
      if (seenId == null || max > seenId) {
        seenId = max;
        save("seen", String(max));
      }
    }
    unread = 0;
    badge.hidden = true;
    fab.classList.remove("kc-hot");
    setUnreadTitle(0);
  }

  function caughtUp() {
    return !!(isOpen && list && document.visibilityState !== "hidden" && nearBottom());
  }

  function nativeNotify(m) {
    if (!alertsOn || typeof window.Notification !== "function" || Notification.permission !== "granted") return false;
    try {
      var note = new Notification(cfg.botName + " replied!", {
        body: previewOf(m),
        tag: "kids-chat-" + KID,
        renotify: true
      });
      note.onclick = function () {
        try { window.focus(); } catch (e) { /* the page may already be focused */ }
        bannerId = m.id;
        onBanner();
        try { note.close(); } catch (e2) { /* already closed */ }
      };
      return true;
    } catch (e) {
      return false;
    }
  }

  function noticeNewReplies() {
    if (notifiedId == null) {
      baselineNotices();
      syncUnread();
      return;
    }
    var fresh = [];
    var newest = null;
    for (var i = 0; i < messages.length; i++) {
      var m = messages[i];
      if (m.direction !== "bot" || !isConfirmed(m) || m.id <= notifiedId) continue;
      fresh.push(m);
      if (!newest || m.id > newest.id) newest = m;
    }
    if (!newest) {
      syncUnread();
      return;
    }
    if (caughtUp()) {
      markRead();
      return;
    }
    notifiedId = newest.id;
    save("notified", String(notifiedId));
    syncUnread();
    showBanner(newest, fresh.length);
    var away = document.visibilityState === "hidden" || !isOpen;
    if (!(alertsOn && away && nativeNotify(newest))) chime();
  }

  function revealMessage(id) {
    if (!list || !id) return;
    var node = null;
    try { node = list.querySelector('[data-id="' + id + '"]'); } catch (e) { node = null; }
    if (!node) {
      jumpToBottom();
      return;
    }
    var top = list.scrollTop + (node.getBoundingClientRect().top - list.getBoundingClientRect().top);
    top = top - Math.max(0, list.clientHeight - node.offsetHeight - 12);
    if (top < 0) top = 0;
    var smooth = true;
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) smooth = false;
    } catch (e) { /* smooth is fine */ }
    try {
      if (smooth && list.scrollTo) {
        list.scrollTo({ top: top, behavior: "smooth" });
        return;
      }
    } catch (e) { /* jump straight there */ }
    list.scrollTop = top;
  }

  function setStars(n) {
    if (typeof n !== "number" || !isFinite(n) || n < 0) return;
    n = Math.floor(n);
    var changed = n !== stars;
    stars = n;
    starsPill.textContent = "⭐ " + n;
    starsPill.setAttribute("aria-label", n + " stars");
    starsPill.hidden = false;
    if (gameBtn) gameBtn.hidden = !cfg.gameRequestButton;
    if (changed) {
      try { window.dispatchEvent(new CustomEvent("kidschat:stars", { detail: { kid: KID, stars: n } })); } catch (e) { /* old browser */ }
    }
  }

  function setOpen(open) {
    isOpen = open;
    panel.hidden = !open;
    root.classList.toggle("kc-open", open);
    fab.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      if (mode === "idle" || mode === "sleeping" || mode === "nocode") start();
      else if (mode === "chat") {
        renderChat();
        schedulePoll(0);
        focusInput();
        markRead();
      }
    } else {
      schedulePoll();
      syncUnread();
    }
  }

  function start() {
    if (!KID || !cfg.functionsUrl) return showSleeping();
    showChecking();
    if (token) {
      mode = "chat";
      restoreHistory();
      baselineNotices();
      renderChat();
      markRead();
      return poll(true);
    }
    api("kid-chat-poll", null, "GET").then(function (r) {
      if (r.ok && r.configured && r.passcode_set === false) showAskGrownUp();
      else if (r.ok && r.configured) showLocked();
      else showSleeping();
    });
  }

  // ---------------------------------------------------------------------------------------------
  // Screens
  // ---------------------------------------------------------------------------------------------
  function clearBody() { while (body.firstChild) body.removeChild(body.firstChild); }

  function showChecking() {
    mode = "checking";
    headSub.textContent = "";
    clearBody();
    var box = el("div", "kc-center");
    box.appendChild(el("div", "kc-big-emoji kc-spin", "🌀"));
    box.appendChild(el("p", "kc-center-text", "Waking up " + cfg.botName + "…"));
    body.appendChild(box);
  }

  function showSleeping() {
    mode = "sleeping";
    stopPoll();
    headSub.textContent = "Sleeping";
    clearBody();
    var box = el("div", "kc-center");
    box.appendChild(el("div", "kc-big-emoji kc-float", "😴"));
    box.appendChild(el("p", "kc-center-title", "Chat is sleeping"));
    box.appendChild(el("p", "kc-center-text", cfg.botName + " can't chat right now. Try again later!"));
    box.appendChild(button("kc-btn", "🔄 Try again", null, function () { start(); }));
    body.appendChild(box);
  }

  // No family code has been set up for this kid yet (the server answers "no_passcode_yet").
  function showAskGrownUp() {
    mode = "nocode";
    stopPoll();
    token = null;
    save("token", null);
    headSub.textContent = "Almost ready";
    clearBody();
    var box = el("div", "kc-center");
    box.appendChild(el("div", "kc-big-emoji kc-float", "🔑"));
    box.appendChild(el("p", "kc-center-title", "Ask a grown-up for the code"));
    box.appendChild(el("p", "kc-center-text", cfg.botName + " is almost ready! A grown-up needs to set up the secret family code first."));
    box.appendChild(button("kc-btn", "🔄 Try again", null, function () { start(); }));
    body.appendChild(box);
  }

  function showLocked(message) {
    mode = "locked";
    stopPoll();
    token = null;
    save("token", null);
    headSub.textContent = "Secret code";
    clearBody();
    var box = el("div", "kc-lock");
    box.appendChild(el("div", "kc-big-emoji", "🔐"));
    box.appendChild(el("p", "kc-center-title", "Hi " + cfg.kidName + "!"));
    box.appendChild(el("p", "kc-center-text", "Type the secret family code to chat with " + cfg.botName + "."));
    var err = el("p", "kc-lock-error", message || "");
    err.setAttribute("role", "alert");
    var code = "";
    var submitting = false;

    function submit() {
      if (submitting || code.length < 1) return;
      submitting = true;
      box.classList.add("kc-busy");
      api("kid-chat-send", { passcode: code, session_id: sessionId }).then(function (r) {
        submitting = false;
        box.classList.remove("kc-busy");
        if (r.ok && r.token) {
          mode = "chat";
          restoreHistory();
          baselineNotices();
          renderChat();
          markRead();
          poll(true);
          return;
        }
        code = "";
        if (dots) drawDots();
        if (input) input.value = "";
        if (r.error === "no_passcode_yet") return showAskGrownUp();
        if (r.error === "wrong_passcode") err.textContent = "Oops! That's not it. Try again.";
        else if (r.error === "too_many_tries") err.textContent = "Too many tries. Ask a grown-up, or wait a few minutes.";
        else if (r.error === "not_configured" || r.status === 0 || r.status >= 500) return showSleeping();
        else err.textContent = "Hmm, that didn't work. Try again.";
        box.classList.remove("kc-shake");
        void box.offsetWidth;
        box.classList.add("kc-shake");
      });
    }

    var dots = null, input = null;
    function drawDots() {
      dots.textContent = "";
      var n = Math.max(4, code.length);
      for (var i = 0; i < n; i++) dots.appendChild(el("span", "kc-dot" + (i < code.length ? " kc-dot-on" : "")));
    }

    if (cfg.passcodeKeypad) {
      dots = el("div", "kc-dots");
      dots.setAttribute("aria-label", "Code");
      drawDots();
      box.appendChild(dots);
      box.appendChild(err);
      var pad = el("div", "kc-keypad");
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].forEach(function (k) {
        var cls = "kc-key" + (k === "✓" ? " kc-key-go" : k === "⌫" ? " kc-key-back" : "");
        var label = k === "✓" ? "Done" : k === "⌫" ? "Delete" : k;
        pad.appendChild(button(cls, k, label, function () {
          err.textContent = "";
          if (k === "⌫") code = code.slice(0, -1);
          else if (k === "✓") return submit();
          else if (code.length < 12) code += k;
          drawDots();
        }));
      });
      box.appendChild(pad);
    } else {
      input = el("input", "kc-code-input");
      input.type = "password";
      input.autocomplete = "off";
      input.setAttribute("autocapitalize", "none");
      input.setAttribute("aria-label", "Secret code");
      input.maxLength = 64;
      input.addEventListener("input", function () { code = input.value; err.textContent = ""; });
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
      box.appendChild(input);
      box.appendChild(err);
      box.appendChild(button("kc-btn kc-btn-go", "Let's chat! 🚀", null, submit));
    }
    body.appendChild(box);
  }

  // Chat screen pieces (built once per render)
  var list = null, thinking = null, textarea = null, counter = null, sendBtn = null, gameBtn = null, jumpBtn = null;

  function renderChat() {
    headSub.textContent = "Online";
    keepStars();
    clearBody();
    var frame = el("div", "kc-scroll");
    list = el("div", "kc-list");
    list.setAttribute("aria-live", "polite");
    list.addEventListener("scroll", onListScroll);
    jumpBtn = button("kc-jump", "Jump to bottom ↓", "Jump to bottom", jumpToBottom);
    jumpBtn.hidden = true;
    thinking = el("div", "kc-msg kc-bot kc-thinking");
    var tb = el("div", "kc-bubble");
    tb.appendChild(el("span", "kc-thinking-text", cfg.botName + " is thinking"));
    var dotsWrap = el("span", "kc-typing");
    dotsWrap.appendChild(el("i"));
    dotsWrap.appendChild(el("i"));
    dotsWrap.appendChild(el("i"));
    tb.appendChild(dotsWrap);
    thinking.appendChild(el("span", "kc-msg-avatar", cfg.botEmoji));
    thinking.appendChild(tb);
    thinking.hidden = true;

    var composer = el("div", "kc-composer");
    if (cfg.quickReplies && cfg.quickReplies.length) {
      var quick = el("div", "kc-quick");
      cfg.quickReplies.forEach(function (q) {
        quick.appendChild(button("kc-quick-btn", q, "Send " + q, function () { send(q); }));
      });
      composer.appendChild(quick);
    }
    var row = el("div", "kc-row");
    textarea = el("textarea", "kc-input");
    textarea.rows = 1;
    textarea.maxLength = cfg.maxChars;
    textarea.placeholder = "Type to " + cfg.botName + "…";
    textarea.setAttribute("aria-label", "Message to " + cfg.botName);
    textarea.addEventListener("input", onType);
    textarea.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(textarea.value); }
    });
    sendBtn = button("kc-send", "🚀", "Send", function () { send(textarea.value); });
    sendBtn.appendChild(el("span", "kc-send-text", "Send"));
    gameBtn = button("kc-game", "🎮", "Ask " + cfg.botName + " for a new game (" + cfg.gameCost + " stars)", function () {
      if (!textarea.value.trim()) {
        showToast("Type what game you'd like, then tap 🎮. A new game costs " + cfg.gameCost + " ⭐", 5000);
        focusInput();
        return;
      }
      send(textarea.value, { game: true });
    });
    gameBtn.appendChild(el("span", "kc-game-text", cfg.gameCost + "⭐"));
    gameBtn.hidden = !(cfg.gameRequestButton && stars !== null);
    row.appendChild(textarea);
    row.appendChild(gameBtn);
    row.appendChild(sendBtn);
    counter = el("div", "kc-counter", "");
    composer.appendChild(row);
    composer.appendChild(counter);

    frame.appendChild(list);
    frame.appendChild(jumpBtn);
    body.appendChild(frame);
    body.appendChild(composer);
    drawMessages({ pin: true });
    onType();
  }

  function onType() {
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 140) + "px";
    var n = Array.from ? Array.from(textarea.value).length : textarea.value.length;
    counter.textContent = n > cfg.maxChars - 60 ? n + " / " + cfg.maxChars : "";
    sendBtn.disabled = textarea.value.trim().length === 0;
  }
  // Keep the star counter even when the chat screen is rebuilt.
  function keepStars() { if (stars !== null) setStars(stars); }

  function focusInput() {
    // Don't pop the iPad keyboard over the conversation automatically; only on desktop-sized pointers.
    if (textarea && window.matchMedia && window.matchMedia("(pointer: fine)").matches) textarea.focus();
  }

  function timeLabel(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  function nearBottom() {
    if (!list) return true;
    return list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM;
  }

  function placeJump(show) {
    if (!jumpBtn) return;
    if (!show) {
      jumpBtn.hidden = true;
      return;
    }
    var label = newBelow ? "New message ↓" : "Jump to bottom ↓";
    jumpBtn.textContent = label;
    jumpBtn.setAttribute("aria-label", newBelow ? "New message, jump to bottom" : "Jump to bottom");
    jumpBtn.hidden = false;
  }

  function onListScroll() {
    if (paintingList || !list) return;
    if (nearBottom()) {
      newBelow = false;
      placeJump(false);
      if (document.visibilityState !== "hidden") markRead();
    } else {
      placeJump(true);
    }
  }

  function jumpToBottom() {
    if (!list) return;
    newBelow = false;
    var top = list.scrollHeight;
    var smooth = true;
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) smooth = false;
    } catch (e) { /* keep the smooth jump */ }
    try {
      if (smooth && list.scrollTo) {
        list.scrollTo({ top: top, behavior: "smooth" });
        return;
      }
    } catch (e) { /* fall through */ }
    list.scrollTop = top;
    placeJump(false);
  }

  function applyScroll(pin, savedTop) {
    if (!list) return;
    var gen = ++scrollGen;
    var node = list;
    function target() { return pin ? node.scrollHeight : savedTop; }
    function apply() {
      if (gen !== scrollGen || list !== node) return;
      var top = target();
      if (Math.abs(node.scrollTop - top) > 1) node.scrollTop = top;
    }
    node.scrollTop = target();
    // iPad Safari often ignores scrollTop in the same turn as a DOM rebuild.
    if (window.requestAnimationFrame) {
      requestAnimationFrame(function () {
        apply();
        requestAnimationFrame(apply);
      });
    }
  }

  // opts.pin: stick to the bottom (panel just opened, or she just sent / resent).
  // opts.arrived: a new message landed while this draw may leave her up in the history.
  function drawMessages(opts) {
    opts = opts || {};
    if (!list) return;
    var pin = opts.pin === true || nearBottom();
    var savedTop = list.scrollTop;
    if (opts.arrived && !pin) newBelow = true;
    if (pin) newBelow = false;
    paintingList = true;
    list.textContent = "";
    if (!messages.length) {
      var hello = el("div", "kc-empty");
      hello.appendChild(el("div", "kc-big-emoji kc-float", cfg.botEmoji));
      hello.appendChild(el("p", "kc-center-text", "Say hi to " + cfg.botName + "!"));
      list.appendChild(hello);
    }
    messages.forEach(function (m) {
      var mine = m.direction === "kid";
      var row = el("div", "kc-msg " + (mine ? "kc-kid" : "kc-bot") + (m.local ? " kc-pending" : ""));
      if (isConfirmed(m)) row.setAttribute("data-id", String(m.id));
      if (!mine) row.appendChild(el("span", "kc-msg-avatar", cfg.botEmoji));
      var bubble = el("div", "kc-bubble", m.text);
      row.appendChild(bubble);
      var metaText = m.local ? "Sending…" : timeLabel(m.created_at);
      if (m.game_request) metaText = "🎮 Game wish" + (m.for_friend ? " for a friend" : "") + (metaText ? " · " + metaText : "");
      var meta = el("div", "kc-meta", metaText);
      if (mine && m.status === "failed") {
        meta.textContent = "";
        meta.appendChild(button("kc-retry", "⚠️ " + cfg.botName + " didn't get it. Tap to try again", null, function () { resend(m); }));
      }
      var col = el("div", "kc-col");
      col.appendChild(bubble);
      col.appendChild(meta);
      row.appendChild(col);
      list.appendChild(row);
    });
    list.appendChild(thinking);
    thinking.hidden = !isThinking();
    applyScroll(pin, savedTop);
    paintingList = false;
    placeJump(!pin && !nearBottom());
  }

  function isThinking() {
    for (var i = messages.length - 1; i >= 0; i--) {
      var m = messages[i];
      if (m.direction === "bot") return false;
      if (m.direction === "kid") {
        if (m.status === "failed") return false;
        var age = Date.now() - new Date(m.created_at).getTime();
        return m.local || age < cfg.thinkingTimeoutMs;
      }
    }
    return false;
  }

  function isConfirmed(m) {
    return !!(m && !m.local && typeof m.id === "number" && isFinite(m.id));
  }

  function packMessage(m) {
    var out = {
      id: m.id,
      direction: m.direction === "kid" ? "kid" : "bot",
      text: typeof m.text === "string" ? m.text : "",
      status: typeof m.status === "string" ? m.status : "",
      created_at: typeof m.created_at === "string" ? m.created_at : ""
    };
    if (m.game_request) out.game_request = true;
    if (m.for_friend) out.for_friend = true;
    return out;
  }

  function trimMemory() {
    var count = 0;
    var i;
    for (i = 0; i < messages.length; i++) if (isConfirmed(messages[i])) count++;
    if (count <= HISTORY_MAX) return;
    var drop = count - HISTORY_MAX;
    var next = [];
    for (i = 0; i < messages.length; i++) {
      if (drop && isConfirmed(messages[i])) { drop--; continue; }
      next.push(messages[i]);
    }
    messages = next;
  }

  function persistHistory() {
    var confirmed = [];
    var i;
    for (i = 0; i < messages.length; i++) {
      if (isConfirmed(messages[i])) confirmed.push(packMessage(messages[i]));
    }
    if (confirmed.length > HISTORY_MAX) confirmed = confirmed.slice(confirmed.length - HISTORY_MAX);
    var payloads = [confirmed];
    if (confirmed.length > 100) payloads.push(confirmed.slice(confirmed.length - 100));
    for (i = 0; i < payloads.length; i++) {
      try {
        if (save("history", JSON.stringify(payloads[i]))) return;
      } catch (e) { /* quota or a value that will not serialize */ }
    }
  }

  function restoreHistory() {
    messages = [];
    lastId = 0;
    var parsed = null;
    try { parsed = JSON.parse(load("history") || "null"); } catch (e) { parsed = null; }
    if (!Array.isArray(parsed)) return;
    var seen = {};
    var kept = [];
    var i;
    for (i = 0; i < parsed.length; i++) {
      var m = parsed[i];
      if (!isConfirmed(m) || seen[m.id]) continue;
      seen[m.id] = true;
      kept.push(m);
    }
    kept.sort(function (a, b) { return a.id - b.id; });
    if (kept.length > HISTORY_MAX) kept = kept.slice(kept.length - HISTORY_MAX);
    messages = kept;
    for (i = 0; i < messages.length; i++) if (messages[i].id > lastId) lastId = messages[i].id;
    var cleaned = kept.length !== parsed.length;
    if (!cleaned) {
      for (i = 0; i < kept.length; i++) if (parsed[i] !== kept[i]) { cleaned = true; break; }
    }
    if (cleaned) persistHistory();
  }

  function messageViewKey() {
    var key = isThinking() ? "1" : "0";
    for (var i = 0; i < messages.length; i++) {
      var m = messages[i];
      key += "\n" + (m.local ? "L" : "S") + "\t" + m.id + "\t" + (m.status || "");
    }
    return key;
  }

  function merge(incoming) {
    var added = 0;
    var grew = false;
    var dirty = false;
    incoming.forEach(function (m) {
      if (!isConfirmed(m)) return;
      var existing = null;
      for (var i = 0; i < messages.length; i++) if (messages[i].id === m.id) { existing = messages[i]; break; }
      if (existing) {
        if (existing.status !== m.status) { existing.status = m.status; dirty = true; }
        if (m.id > lastId) lastId = m.id;
        return;
      }
      messages.push(m);
      grew = true;
      dirty = true;
      if (m.direction === "bot") added++;
      if (m.id > lastId) lastId = m.id;
    });
    messages.sort(function (a, b) { return (a.local ? 1e15 : a.id) - (b.local ? 1e15 : b.id); });
    if (dirty) {
      trimMemory();
      persistHistory();
    }
    return { added: added, grew: grew };
  }

  // ---------------------------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------------------------
  // opts.game: a paid request for a new game (opts.forFriend: for a friend; her name is in the text).
  function send(raw, opts) {
    opts = opts || {};
    var text = String(raw || "").trim();
    if (!text || mode !== "chat") return;
    var local = { id: "local-" + Date.now(), direction: "kid", text: text, status: "queued", created_at: new Date().toISOString(), local: true,
      game_request: !!opts.game, for_friend: !!(opts.game && opts.forFriend) };
    messages.push(local);
    if (textarea && textarea.value.trim() === text) { textarea.value = ""; onType(); }
    drawMessages({ pin: true });
    /* game_request asks the server to charge its own price. No cost is sent. */
    var payload = { token: token, text: text };
    if (opts.game) { payload.game_request = true; if (opts.forFriend) payload.for_friend = true; }
    api("kid-chat-send", payload).then(function (r) {
      messages = messages.filter(function (m) { return m !== local; });
      if (typeof r.stars === "number") setStars(r.stars);
      else if (typeof r.balance === "number") setStars(r.balance);
      if (r.ok && r.message) {
        merge([r.message]);
        drawMessages({ pin: true });
        schedulePoll(1500);
        return;
      }
      drawMessages({ pin: true });
      handleError(r, text);
    });
  }

  function resend(m) {
    m.status = "queued";
    m.created_at = new Date().toISOString();
    if (isConfirmed(m)) persistHistory();
    drawMessages({ pin: true });
    api("kid-chat-send", { token: token, resend_id: m.id }).then(function (r) {
      if (r.ok && r.message) {
        m.status = r.message.status;
        if (isConfirmed(m)) persistHistory();
        drawMessages({ pin: true });
        schedulePoll(1500);
        return;
      }
      m.status = "failed";
      if (isConfirmed(m)) persistHistory();
      drawMessages({ pin: true });
      handleError(r);
    });
  }

  function handleError(r, text) {
    if (text && textarea && !textarea.value) { textarea.value = text; onType(); }
    if (r.error === "no_passcode_yet") return showAskGrownUp();
    if (r.status === 401) return showLocked("Please type the secret code again.");
    if (r.error === "not_configured") return showSleeping();
    if (r.error === "slow_down") return showToast("Whoa, slow down! 🐢 Wait a little bit, then try again.");
    // Stars: the server's own kid-friendly text ("You need 20 stars to ask for a new game. You have N. …").
    if (r.error === "not_enough_stars") return showToast(r.message || "You need more stars for that. Play Practice to earn more! ⭐", 7000);
    if (r.error === "ring_failed" && r.message) return showToast(r.message, 6000);
    if (r.error === "too_long") return showToast("That's a lot of words! Try a shorter message.");
    if (r.error === "empty") return;
    if (r.status === 0) return showToast("Hmm, no internet. Try again in a moment. 📶");
    showToast("Oops, something went wrong. Try again!");
  }

  function poll(first) {
    if (polling || mode !== "chat" || !token) return;
    polling = true;
    var payload = { token: token };
    // The first poll always omits after_id so statuses refresh and other devices merge in.
    if (!first && lastId) payload.after_id = lastId;
    api("kid-chat-poll", payload).then(function (r) {
      polling = false;
      if (r.ok && r.messages) {
        if (typeof r.stars === "number") setStars(r.stars);
        var incoming = Array.isArray(r.messages) ? r.messages : [];
        var before = messageViewKey();
        var merged = merge(incoming);
        if (isOpen && list && messageViewKey() !== before) drawMessages({ arrived: merged.grew });
        noticeNewReplies();
        if (first && isOpen) focusInput();
      } else if (r.error === "no_passcode_yet") {
        if (isOpen) showAskGrownUp(); else { mode = "idle"; token = null; save("token", null); }
        return;
      } else if (r.status === 401) {
        if (isOpen) showLocked("Please type the secret code again."); else { mode = "idle"; token = null; save("token", null); }
        return;
      } else if (r.error === "not_configured" || (first && r.status === 0)) {
        if (isOpen) showSleeping(); else mode = "idle";
        return;
      }
      schedulePoll();
    });
  }

  function stopPoll() { clearTimeout(pollTimer); pollTimer = null; }
  function schedulePoll(ms) {
    stopPoll();
    if (mode !== "chat" || !token) return;
    var hidden = document.visibilityState === "hidden";
    var wait = ms !== undefined ? ms : (isOpen && !hidden ? cfg.pollMs : cfg.closedPollMs);
    // Keep polling in a background tab so a reply can still raise a notification.
    pollTimer = setTimeout(function () { poll(false); }, wait);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible" || mode !== "chat") return;
    schedulePoll(0);
    if (caughtUp()) markRead();
  });

  // Keep the panel inside the visible screen: keyboard, rotation, and fold.
  var fit = function () {
    var h = window.innerHeight;
    if (window.visualViewport && window.visualViewport.height) h = window.visualViewport.height;
    root.style.setProperty("--kc-vh", Math.round(h) + "px");
  };
  fit();
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", fit);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fit);
    window.visualViewport.addEventListener("scroll", fit);
  }

  function mount() {
    /* No address, or chat turned off in settings: do not show the bubble. */
    if (user.chat === false || !cfg.functionsUrl || !KID) return;
    document.body.appendChild(root);
    // Returning kid with a saved token: show saved messages immediately, then refresh from the server.
    if (token && cfg.functionsUrl && KID && mode !== "chat") {
      mode = "chat";
      restoreHistory();
      baselineNotices();
      syncUnread();
      poll(true);
    }
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

  // Small hook for tests and for opening the chat from a page button.
  window.KidsChat = {
    open: function () { setOpen(true); },
    close: function () { setOpen(false); },
    /** Last star balance the server reported, or null. */
    stars: function () { return stars; },
    /** Let the page push a fresh balance (e.g. after kid-stars earn/spend) so the header stays in sync. */
    setStars: function (n) { setStars(n); },
    /** Paid request for a new game from page code: opens the chat and sends it with game_request: true. */
    requestGame: function (text, o) {
      setOpen(true);
      if (mode === "chat") send(text, { game: true, forFriend: !!(o && o.forFriend) });
    }
  };
})();
