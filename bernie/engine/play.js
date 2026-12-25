/* Playable 3D running engine with live analog tachometer (RPM gauge),
   turbo boost readout, Super Turbo Cup redline challenge, rich multi-cylinder
   turbocharged Web Audio synth, and real heavy-equipment horn.
   All audio starts ONLY on Bernie's direct tap/press/hold — never autoplay. */
(function (root) {
  var SVGNS = "http://www.w3.org/2000/svg";
  var REDLINE_GOAL = 3;
  var REDLINE_RPM = 6500;
  var REDLINE_RESET_RPM = 5200;
  var MAX_RPM = 8000;
  var MIN_ANGLE = -132;
  var MAX_ANGLE = 132;

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function svgEl(tag, attrs, parent) {
    var node = document.createElementNS(SVGNS, tag);
    var key;
    for (key in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, key)) node.setAttribute(key, String(attrs[key]));
    }
    if (parent) parent.appendChild(node);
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

  /* Keep revSound() helper exported for direct tap feedback & test compatibility. */
  function revSound() {
    if (root.BernieAudio && root.BernieAudio.engineRevBlip) {
      root.BernieAudio.engineRevBlip();
    }
  }

  function polar(cx, cy, r, deg) {
    var rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r };
  }

  function arcPath(cx, cy, r, startDeg, endDeg) {
    var p1 = polar(cx, cy, r, startDeg);
    var p2 = polar(cx, cy, r, endDeg);
    var large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    return "M " + p1.x.toFixed(2) + " " + p1.y.toFixed(2) +
      " A " + r + " " + r + " 0 " + large + " 1 " + p2.x.toFixed(2) + " " + p2.y.toFixed(2);
  }

  function rpmToAngle(rpm) {
    var clamped = Math.max(0, Math.min(MAX_RPM, rpm));
    return MIN_ANGLE + (clamped / MAX_RPM) * (MAX_ANGLE - MIN_ANGLE);
  }

  function createRpmGauge() {
    var wrap = el("div", "rpm-gauge");
    wrap.setAttribute("role", "meter");
    wrap.setAttribute("aria-label", "Engine RPM tachometer");
    wrap.setAttribute("aria-valuemin", "0");
    wrap.setAttribute("aria-valuemax", String(MAX_RPM));
    wrap.setAttribute("aria-valuenow", "860");
    wrap.dataset.rpm = "860";
    wrap.dataset.boost = "0.0";
    wrap.dataset.redline = "0";

    var svg = svgEl("svg", { viewBox: "0 0 220 220", class: "rpm-svg", "aria-hidden": "true" });
    var defs = svgEl("defs", {}, svg);

    var bezelGrad = svgEl("linearGradient", { id: "rpm-bezel", x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#e2e8f0" }, bezelGrad);
    svgEl("stop", { offset: "48%", "stop-color": "#64748b" }, bezelGrad);
    svgEl("stop", { offset: "100%", "stop-color": "#1e293b" }, bezelGrad);

    var faceGrad = svgEl("radialGradient", { id: "rpm-face", cx: "50%", cy: "36%", r: "65%" }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#263041" }, faceGrad);
    svgEl("stop", { offset: "75%", "stop-color": "#101621" }, faceGrad);
    svgEl("stop", { offset: "100%", "stop-color": "#070b12" }, faceGrad);

    var sweepGrad = svgEl("linearGradient", { id: "rpm-sweep", x1: "0", y1: "1", x2: "1", y2: "0" }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#22c55e" }, sweepGrad);
    svgEl("stop", { offset: "55%", "stop-color": "#facc15" }, sweepGrad);
    svgEl("stop", { offset: "82%", "stop-color": "#f97316" }, sweepGrad);
    svgEl("stop", { offset: "100%", "stop-color": "#ef4444" }, sweepGrad);

    /* Outer chrome/carbon bezel & dial face */
    svgEl("circle", { cx: "110", cy: "110", r: "106", fill: "url(#rpm-bezel)", stroke: "#0f172a", "stroke-width": "3" }, svg);
    svgEl("circle", { cx: "110", cy: "110", r: "96", fill: "url(#rpm-face)", stroke: "#334155", "stroke-width": "2" }, svg);

    /* Base track arc */
    svgEl("path", {
      d: arcPath(110, 110, 78, MIN_ANGLE, MAX_ANGLE),
      fill: "none", stroke: "#1e293b", "stroke-width": "10", "stroke-linecap": "round"
    }, svg);

    /* Active live colored sweep arc */
    var activeArc = svgEl("path", {
      d: arcPath(110, 110, 78, MIN_ANGLE, rpmToAngle(860)),
      fill: "none", stroke: "url(#rpm-sweep)", "stroke-width": "10", "stroke-linecap": "round",
      class: "rpm-active-arc"
    }, svg);

    /* Redline zone band (6.5k - 8k) */
    var redStart = rpmToAngle(6500);
    var redArc = svgEl("path", {
      d: arcPath(110, 110, 88, redStart, MAX_ANGLE),
      fill: "none", stroke: "#ef4444", "stroke-width": "5", "stroke-linecap": "round",
      class: "rpm-redline-arc"
    }, svg);

    /* Major & minor ticks + numerals 0..8 */
    var i;
    for (i = 0; i <= 16; i++) {
      var val = i * 500;
      var ang = rpmToAngle(val);
      var major = i % 2 === 0;
      var isRed = val >= 6500;
      var pOut = polar(110, 110, 84, ang);
      var pIn = polar(110, 110, major ? 69 : 76, ang);
      svgEl("line", {
        x1: pIn.x.toFixed(1), y1: pIn.y.toFixed(1),
        x2: pOut.x.toFixed(1), y2: pOut.y.toFixed(1),
        stroke: isRed ? "#ff5252" : (major ? "#f8fafc" : "#94a3b8"),
        "stroke-width": major ? "3.2" : "1.8",
        "stroke-linecap": "round"
      }, svg);
      if (major) {
        var tp = polar(110, 110, 56, ang);
        var label = svgEl("text", {
          x: tp.x.toFixed(1), y: (tp.y + 5.5).toFixed(1),
          "text-anchor": "middle",
          "font-size": "16",
          "font-weight": "900",
          "font-family": "Trebuchet MS, Arial, sans-serif",
          fill: isRed ? "#ff6b6b" : "#f1f5f9"
        }, svg);
        label.textContent = String(val / 1000);
      }
    }

    /* Legend & Shift LED */
    var legend = svgEl("text", {
      x: "110", y: "88", "text-anchor": "middle",
      "font-size": "10", "font-weight": "800", "letter-spacing": "0.9",
      "font-family": "Trebuchet MS, Arial, sans-serif", fill: "#94a3b8"
    }, svg);
    legend.textContent = "RPM ×1000";

    var led = svgEl("circle", { cx: "110", cy: "40", r: "6", fill: "#3b1d1d", stroke: "#64748b", "stroke-width": "1.6", class: "rpm-shift-led" }, svg);

    /* Spring-damped needle group */
    var needleGroup = svgEl("g", { class: "rpm-needle", transform: "rotate(" + rpmToAngle(860).toFixed(1) + " 110 110)" }, svg);
    svgEl("path", { d: "M 106.8 118 L 110 34 L 113.2 118 Z", fill: "#ff3b30", stroke: "#7f1d1d", "stroke-width": "0.9", "stroke-linejoin": "round" }, needleGroup);
    svgEl("circle", { cx: "110", cy: "110", r: "11.5", fill: "#475569", stroke: "#e2e8f0", "stroke-width": "2" }, svg);
    svgEl("circle", { cx: "110", cy: "110", r: "5", fill: "#0f172a" }, svg);

    /* Subtle glass glare */
    svgEl("path", {
      d: "M 34 86 A 84 84 0 0 1 174 52 A 96 96 0 0 0 34 86 Z",
      fill: "rgba(255,255,255,0.09)"
    }, svg);

    wrap.appendChild(svg);

    /* Digital RPM + Boost PSI readout neatly nestled at bottom of dial */
    var digital = el("div", "rpm-digital");
    var rpmNum = el("span", "rpm-num");
    rpmNum.textContent = "860";
    var rpmUnit = el("span", "rpm-unit");
    rpmUnit.textContent = "RPM";
    digital.appendChild(rpmNum);
    digital.appendChild(rpmUnit);

    var boostRow = el("div", "rpm-boost");
    var boostTrack = el("span", "rpm-boost-track");
    var boostFill = el("span", "rpm-boost-fill");
    boostTrack.appendChild(boostFill);
    var boostText = el("span", "rpm-boost-val");
    boostText.textContent = "0 PSI";
    boostRow.appendChild(boostTrack);
    boostRow.appendChild(boostText);

    wrap.appendChild(digital);
    wrap.appendChild(boostRow);

    /* Visual spring-damped needle smoothing state */
    var shownRpm = 860;
    var needleVel = 0;

    function update(targetRpm, boostPsi, redline, limiterCut, dt) {
      var stepDt = Math.max(0.008, Math.min(0.05, dt || 0.016));
      var k = 170;
      var damping = 18;
      var force = (targetRpm - shownRpm) * k - needleVel * damping;
      needleVel += force * stepDt;
      shownRpm = Math.max(0, Math.min(MAX_RPM, shownRpm + needleVel * stepDt));

      var ang = rpmToAngle(shownRpm);
      needleGroup.setAttribute("transform", "rotate(" + ang.toFixed(1) + " 110 110)");
      activeArc.setAttribute("d", arcPath(110, 110, 78, MIN_ANGLE, Math.max(MIN_ANGLE + 1, ang)));

      var rounded = Math.round(targetRpm);
      rpmNum.textContent = rounded.toLocaleString ? rounded.toLocaleString("en-US") : String(rounded);
      var psi = Math.max(0, Number(boostPsi) || 0);
      boostFill.style.width = Math.min(100, (psi / 18) * 100).toFixed(1) + "%";
      boostText.textContent = psi.toFixed(1) + " PSI";

      wrap.setAttribute("aria-valuenow", String(rounded));
      wrap.dataset.rpm = String(rounded);
      wrap.dataset.boost = psi.toFixed(1);
      wrap.dataset.redline = redline ? "1" : "0";

      if (redline) {
        wrap.classList.add("in-redline");
        led.setAttribute("fill", limiterCut ? "#fef08a" : "#ff2e2e");
        redArc.setAttribute("stroke-width", limiterCut ? "8" : "6.5");
      } else {
        wrap.classList.remove("in-redline");
        led.setAttribute("fill", psi > 8 ? "#f59e0b" : "#3b1d1d");
        redArc.setAttribute("stroke-width", "5");
      }
    }

    return { el: wrap, update: update };
  }

  function start(opts) {
    var speak = opts.speak;
    var engine3d = null;
    var alive = true;
    var engineAudioArmed = false;
    var redlineArmed = true;
    var redlineHits = 0;
    var fallbackRevHeld = false;
    var fallbackRpm = 860;
    var fallbackBoost = 0;
    var fallbackThrottle = 0;
    var fallbackBlip = 0;
    var lastFrameAt = Date.now();
    var raf = 0;

    var prizes = root.BerniePrizes;
    var prizeStore = opts.prizes || (prizes && prizes.defaultStore ? prizes.defaultStore() : null);
    var turboChip = (prizes && prizes.createProgressChip && prizeStore)
      ? prizes.createProgressChip({ store: prizeStore, metric: "engine_redline", short: true })
      : null;

    var play = el("div", "machine-play drive-play is-3d engine-play");
    var scene = el("div", "scene");

    /* Compact top status pill showing 3 redline dots + prize chip */
    var pill = el("div", "drive-pill engine-pill");
    pill.setAttribute("aria-live", "polite");
    var pillDots = el("span", "drive-pill-dots");
    var d;
    for (d = 0; d < REDLINE_GOAL; d++) pillDots.appendChild(el("span", "drive-dot"));
    var pillText = el("span", "drive-pill-text");
    pillText.textContent = "Hit redline!";
    pill.appendChild(pillDots);
    pill.appendChild(pillText);
    if (turboChip) pill.appendChild(turboChip.el);
    scene.appendChild(pill);

    /* Crisp Analog Tachometer (RPM Gauge) */
    var gauge = createRpmGauge();
    scene.appendChild(gauge.el);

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

    function armEngineAudio() {
      if (engineAudioArmed) return;
      engineAudioArmed = true;
      if (root.BernieAudio && root.BernieAudio.engineStart) {
        root.BernieAudio.engineStart();
      }
    }

    function handleRedlineHit() {
      redlineHits = Math.min(REDLINE_GOAL, redlineHits + 1);
      updateDots(redlineHits);
      pillText.textContent = redlineHits >= REDLINE_GOAL ? "Super Turbo!" : "Hit redline!";
      var newlyWon = null;
      if (prizeStore) {
        var res = prizeStore.addProgress("engine_redline", 1);
        newlyWon = res.newlyUnlocked && res.newlyUnlocked[0];
      }
      if (turboChip) {
        turboChip.update();
        turboChip.flash();
      }
      if (newlyWon && prizes && prizes.showWinModal) {
        root.setTimeout(function () {
          if (!alive) return;
          prizes.showWinModal(newlyWon, {
            store: prizeStore,
            buttonLabel: "Keep Revving!",
            hubHref: "../index.html"
          });
        }, 280);
      }
    }

    function processTelemetry(t, dt) {
      gauge.update(t.rpm, t.boostPsi, t.redline, t.limiterCut, dt);

      if (engineAudioArmed && root.BernieAudio && root.BernieAudio.isEngineRunning()) {
        root.BernieAudio.engineSetState({
          rpm: t.rpm,
          throttle: t.throttle,
          boostPsi: t.boostPsi,
          limiterCut: t.limiterCut
        });
        if (t.blowOffIntensity > 0.15) {
          root.BernieAudio.engineTriggerBlowOff(t.blowOffIntensity);
        }
      }

      if (t.rpm >= REDLINE_RPM && redlineArmed) {
        redlineArmed = false;
        handleRedlineHit();
      } else if (t.rpm < REDLINE_RESET_RPM) {
        redlineArmed = true;
      }
    }

    function syncLoop() {
      if (!alive) return;
      var now = Date.now();
      var dt = Math.min(0.05, Math.max(0.008, (now - lastFrameAt) / 1000));
      lastFrameAt = now;

      if (engine3d && engine3d.getTelemetry) {
        processTelemetry(engine3d.getTelemetry(), dt);
      } else {
        /* Fallback physics so gauge & audio stay buttery smooth even without WebGL */
        var wasBlip = fallbackBlip > 0;
        if (fallbackBlip > 0) fallbackBlip = Math.max(0, fallbackBlip - dt);
        var active = fallbackRevHeld || fallbackBlip > 0;
        var blowOff = 0;
        if (wasBlip && !active && fallbackBoost >= 3.2) blowOff = Math.min(1, fallbackBoost / 14);
        fallbackThrottle += ((active ? 1 : 0) - fallbackThrottle) * Math.min(1, dt * 10);
        if (active) {
          fallbackRpm += (7650 - fallbackRpm) * Math.min(1, dt * 3.8);
          fallbackBoost += (Math.max(0, ((fallbackRpm - 1900) / 4800) * 17.5) - fallbackBoost) * Math.min(1, dt * 4.5);
        } else {
          var idle = 860 + Math.sin(now * 0.007) * 18;
          fallbackRpm += (idle - fallbackRpm) * Math.min(1, dt * 2.4);
          fallbackBoost += (0 - fallbackBoost) * Math.min(1, dt * 6);
        }
        processTelemetry({
          rpm: Math.round(fallbackRpm),
          boostPsi: fallbackBoost,
          throttle: fallbackThrottle,
          redline: fallbackRpm >= REDLINE_RPM,
          limiterCut: fallbackRpm >= 7380 && Math.sin(now * 0.095) > 0.2,
          blowOffIntensity: blowOff
        }, dt);
      }
      raf = root.requestAnimationFrame(syncLoop);
    }

    function attach(eng) {
      if (!eng || engine3d) return;
      engine3d = eng;
      engine3d.enterPlayMode();
      if (engine3d.setTelemetryListener) {
        engine3d.setTelemetryListener(function (t) {
          if (!alive || !engineAudioArmed) return;
          if (t.blowOffIntensity > 0.15 && root.BernieAudio && root.BernieAudio.engineTriggerBlowOff) {
            root.BernieAudio.engineTriggerBlowOff(t.blowOffIntensity);
          }
        });
      }
    }
    if (root.Bernie3D) attach(root.Bernie3D);
    else root.addEventListener("bernie-3d-ready", function (event) {
      attach(event && event.detail ? event.detail : root.Bernie3D);
    });

    /* Big tactile Rev / Gas pedal button */
    var rev = iconButton("scoop rev-btn", "🏁", "Rev");
    function pressRev(e) {
      if (e && e.preventDefault) e.preventDefault();
      armEngineAudio();
      rev.classList.add("held");
      fallbackRevHeld = true;
      if (engine3d) engine3d.setRev(true);
    }
    function releaseRev() {
      rev.classList.remove("held");
      if (fallbackRevHeld && fallbackBoost >= 3.2 && engineAudioArmed && root.BernieAudio && !engine3d) {
        root.BernieAudio.engineTriggerBlowOff(Math.min(1, fallbackBoost / 14));
      }
      fallbackRevHeld = false;
      if (engine3d) engine3d.setRev(false);
    }
    rev.addEventListener("pointerdown", pressRev);
    rev.addEventListener("pointerup", releaseRev);
    rev.addEventListener("pointerleave", releaseRev);
    rev.addEventListener("pointercancel", releaseRev);
    rev.addEventListener("click", function (e) {
      /* Keyboard activation (Enter/Space) triggers a crisp throttle blip */
      if (e && e.detail === 0) {
        armEngineAudio();
        fallbackBlip = 0.34;
        if (engine3d && engine3d.blipRev) engine3d.blipRev();
        else revSound();
      }
    });

    /* Real heavy-equipment press-and-hold air horn (no longer calls revSound!) */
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
      if (root.BernieAudio && root.BernieAudio.hornStart) root.BernieAudio.hornStart();
    });
    horn.addEventListener("pointerup", stopHornHold);
    horn.addEventListener("pointerleave", stopHornHold);
    horn.addEventListener("pointercancel", stopHornHold);
    horn.addEventListener("click", function (e) {
      if (e && e.detail === 0) {
        if (engine3d) engine3d.triggerHorn();
        if (root.BernieAudio && root.BernieAudio.hornBlast) root.BernieAudio.hornBlast();
      }
    });

    /* Keyboard shortcuts for testing & desktop play */
    function onKeyDown(e) {
      if (!alive) return;
      if (e.repeat) return;
      var k = e.key;
      if (k === " " || k === "ArrowUp" || k === "w" || k === "W") {
        e.preventDefault();
        pressRev();
      } else if (k === "h" || k === "H") {
        e.preventDefault();
        if (engine3d) engine3d.triggerHorn();
        if (root.BernieAudio && root.BernieAudio.hornBlast) root.BernieAudio.hornBlast();
      }
    }
    function onKeyUp(e) {
      var k = e.key;
      if (k === " " || k === "ArrowUp" || k === "w" || k === "W") releaseRev();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    var speaker = el("button", "speaker");
    speaker.type = "button";
    speaker.textContent = "🔊";
    speaker.setAttribute("aria-label", "Hear it");
    speaker.addEventListener("click", function () {
      if (!speak) return;
      speak.arm();
      speak.speak("Rev the engine to the red line!");
    });

    function cleanup() {
      alive = false;
      if (raf && root.cancelAnimationFrame) root.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      if (engine3d && engine3d.setTelemetryListener) engine3d.setTelemetryListener(null);
      if (root.BernieAudio) {
        if (root.BernieAudio.engineStop) root.BernieAudio.engineStop();
        if (root.BernieAudio.hornStop) root.BernieAudio.hornStop();
      }
      document.body.classList.remove("is-driving");
    }

    window.addEventListener("pagehide", cleanup, { once: true });

    var again = iconButton("again", "↻", "Build again");
    again.addEventListener("click", function () {
      cleanup();
      if (opts.onAgain) opts.onAgain();
    });

    dock.appendChild(rev);
    dock.appendChild(horn);
    dock.appendChild(speaker);
    dock.appendChild(again);

    if (root.requestAnimationFrame) raf = root.requestAnimationFrame(syncLoop);
  }

  root.BernieEnginePlay = { start: start, revSound: revSound, redlineGoal: REDLINE_GOAL };
})(typeof window !== "undefined" ? window : global);
