/* Math Worksheets controller.
   Loads clean answer-free datasets from worksheets/data/, renders the
   overview and real-paper worksheet views with realistic #2 graphite
   pencil pads, auto-saves to localStorage, and submits rendered JPEG
   sheet images + structured answers through WorksheetsClient. */
(function () {
  var app = document.getElementById("ws-app");
  var store = window.WorksheetStore;
  var pencil = window.WorksheetPencil;
  var exporter = window.WorksheetExport;
  var client = window.WorksheetsClient;

  var DATA_FILES = [
    "data/placement-owed.json",
    "data/week-01-owed.json"
  ];

  var datasets = [];
  var currentWs = null;
  var currentSec = null;
  var activePads = {};
  var undoStack = [];
  var redoStack = [];
  var prefs = store.getPrefs();
  var savePillEl = null;
  var footerInfoEl = null;
  var undoBtn = null;
  var redoBtn = null;
  var turnInBusy = false;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function svgEl(markup, className) {
    var wrap = document.createElement("span");
    wrap.className = className || "ws-tool-icon";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = markup;
    return wrap;
  }

  var ICONS = {
    pencil: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M4 20l4.2-1 9.9-9.9a2.1 2.1 0 0 0 0-3l-.2-.2a2.1 2.1 0 0 0-3 0L5 15.8 4 20z" fill="#f4c44e" stroke="#2f3745" stroke-width="1.6" stroke-linejoin="round"/><path d="M13.5 7.3l3.2 3.2" stroke="#2f3745" stroke-width="1.4"/><path d="M15.6 5.2l3.2 3.2" stroke="#d9778b" stroke-width="2.6" stroke-linecap="round"/><path d="M4 20l2.2-.5L4.5 17.8 4 20z" fill="#2c2f36"/></svg>',
    fine: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M5 19l2.4-.7L18.5 7.2a1.4 1.4 0 0 0-2-2L5.4 16.3 5 19z" fill="#e9ecf2" stroke="#2f3745" stroke-width="1.5" stroke-linejoin="round"/><path d="M14.8 6.9l2.3 2.3" stroke="#3d5a80" stroke-width="1.5"/><path d="M5 19l1.3-.3-.9-.9L5 19z" fill="#1e2228"/></svg>',
    eraser: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M16.2 4.6l3.6 3.6a2 2 0 0 1 0 2.8l-7.4 7.4a2 2 0 0 1-1.4.6H6.2a2 2 0 0 1-1.4-.6L3.4 17a2 2 0 0 1 0-2.8L13.4 4.6a2 2 0 0 1 2.8 0z" fill="#f2a1b3" stroke="#6c3947" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.8 9.2l6 6" stroke="#fff" stroke-width="1.5" stroke-opacity="0.8"/><path d="M12.2 18.6H20" stroke="#2f3745" stroke-width="1.6" stroke-linecap="round"/></svg>',
    undo: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M9 14L4 9l5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10a6 6 0 1 1 0 12h-3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    redo: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M15 14l5-5-5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 9H10a6 6 0 1 0 0 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    stylus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><path d="M4 20l1.5-5L16.8 3.7a1.8 1.8 0 0 1 2.5 2.5L8 17.5 4 20z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 6.5l3.5 3.5" stroke="currentColor" stroke-width="1.6"/></svg>'
  };

  function destroyPads() {
    Object.keys(activePads).forEach(function (k) {
      if (activePads[k] && activePads[k].destroy) activePads[k].destroy();
    });
    activePads = {};
  }

  function formatDateDisplay() {
    try {
      return new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
    } catch (err) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function updateHash(wsId, secId) {
    try {
      var next = wsId && secId ? "#" + encodeURIComponent(wsId) + "/" + encodeURIComponent(secId) : "";
      if (window.location.hash !== next) {
        if (next) window.history.replaceState(null, "", next);
        else window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    } catch (err) { /* ignore history restrictions */ }
  }

  function readHash() {
    var raw = String(window.location.hash || "").replace(/^#/, "");
    if (!raw) return null;
    var parts = raw.split("/");
    if (parts.length < 2) return null;
    return {
      wsId: decodeURIComponent(parts[0] || ""),
      secId: decodeURIComponent(parts[1] || "")
    };
  }

  function findSection(wsId, secId) {
    var i;
    var j;
    for (i = 0; i < datasets.length; i += 1) {
      var ws = datasets[i];
      if (ws.id !== wsId) continue;
      for (j = 0; j < (ws.sections || []).length; j += 1) {
        if (ws.sections[j].id === secId) return { ws: ws, sec: ws.sections[j] };
      }
    }
    return null;
  }

  function refreshSaveIndicator(customText) {
    if (!savePillEl) return;
    var err = store.getSaveError();
    if (err) {
      savePillEl.textContent = err;
      savePillEl.className = "ws-save-pill is-warn";
      return;
    }
    savePillEl.textContent = customText || "Draft saved";
    savePillEl.className = "ws-save-pill is-saved";
  }

  function refreshUndoRedo() {
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
  }

  function refreshFooterProgress() {
    if (!footerInfoEl || !currentWs || !currentSec) return;
    var prog = store.getSectionProgress(currentWs.id, currentSec);
    footerInfoEl.textContent = prog.started + " / " + prog.total + " started";
    var pill = document.getElementById("ws-sheet-pill");
    if (pill) pill.textContent = prog.started + " / " + prog.total + " started";
  }

  function applyPrefsToPads() {
    Object.keys(activePads).forEach(function (k) {
      if (activePads[k] && activePads[k].updatePrefs) activePads[k].updatePrefs();
    });
  }

  function setTool(nextTool) {
    prefs.tool = nextTool;
    store.setPref("tool", nextTool);
    document.querySelectorAll("[data-ws-tool]").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-ws-tool") === nextTool);
      btn.setAttribute("aria-pressed", btn.getAttribute("data-ws-tool") === nextTool ? "true" : "false");
    });
    applyPrefsToPads();
  }

  function setPencilOnly(on) {
    prefs.pencilOnly = !!on;
    store.setPref("pencilOnly", prefs.pencilOnly);
    var btn = document.getElementById("ws-pencil-only");
    if (btn) {
      btn.classList.toggle("is-active", prefs.pencilOnly);
      btn.setAttribute("aria-pressed", prefs.pencilOnly ? "true" : "false");
    }
    applyPrefsToPads();
    refreshSaveIndicator(prefs.pencilOnly ? "Apple Pencil mode on" : "Touch + Pencil on");
  }

  function savePadData(number, field, padData) {
    if (!currentWs || !currentSec) return;
    var entry = store.getEntry(currentWs.id, currentSec.id, number);
    entry[field] = padData && padData.strokes && padData.strokes.length ? padData : null;
    store.touchSheet(currentWs.id, currentSec.id);
    refreshSaveIndicator("Draft saved");
    refreshFooterProgress();
  }

  function doUndo() {
    if (!undoStack.length) return;
    var item = undoStack.pop();
    redoStack.push(item);
    var pad = activePads[item.key];
    if (pad) pad.setData(item.prev);
    savePadData(item.number, item.field, item.prev);
    refreshUndoRedo();
  }

  function doRedo() {
    if (!redoStack.length) return;
    var item = redoStack.pop();
    undoStack.push(item);
    var pad = activePads[item.key];
    if (pad) pad.setData(item.next);
    savePadData(item.number, item.field, item.next);
    refreshUndoRedo();
  }

  function applyGrain() {
    pencil.applyGrainToElement(document.documentElement);
  }

  function renderOverview() {
    destroyPads();
    currentWs = null;
    currentSec = null;
    updateHash("", "");
    app.innerHTML = "";
    app.scrollTop = 0;

    var wrap = el("div", "ws-overview");

    var hero = el("section", "ws-overview-hero");
    hero.appendChild(el("p", "ws-hero-kicker", "Joyce Goldberg · Math Desk"));
    hero.appendChild(el("h1", "ws-hero-title", "Math Worksheets"));
    hero.appendChild(el(
      "p",
      "ws-hero-note",
      "Pick a sheet below. Write right on the paper with your Apple Pencil or finger (or tap Aa to type). Everything saves automatically."
    ));
    wrap.appendChild(hero);

    datasets.forEach(function (ws) {
      var group = el("section", "ws-group" + (ws.priority ? " ws-priority" : ""));
      var head = el("div", "ws-group-head");
      var titles = el("div", "ws-group-titles");
      var titleRow = el("div", "ws-group-title-row");
      titleRow.appendChild(el("h2", "ws-group-title", ws.title));
      if (ws.priority) {
        titleRow.appendChild(el("span", "ws-stamp-badge", "★ Top Priority"));
      }
      titles.appendChild(titleRow);
      if (ws.subtitle) titles.appendChild(el("p", "ws-group-sub", ws.subtitle));
      head.appendChild(titles);

      var totalWs = 0;
      var startedWs = 0;
      (ws.sections || []).forEach(function (sec) {
        var p = store.getSectionProgress(ws.id, sec);
        totalWs += p.total;
        startedWs += p.started;
      });
      head.appendChild(el("span", "ws-group-count", startedWs + " / " + totalWs + " started"));
      group.appendChild(head);

      if (ws.alreadyCompletedNote) {
        group.appendChild(el("p", "ws-cheer-banner", ws.alreadyCompletedNote));
      }

      var grid = el("div", "ws-card-grid" + ((ws.sections || []).length === 4 ? " is-cols-2" : ""));
      (ws.sections || []).forEach(function (sec) {
        var prog = store.getSectionProgress(ws.id, sec);
        var card = document.createElement("button");
        card.type = "button";
        card.className = "ws-sec-card" + (prog.submission ? " is-submitted" : "");
        card.setAttribute("data-ws-id", ws.id);
        card.setAttribute("data-sec-id", sec.id);

        var top = el("div", "ws-sec-card-top");
        var tagText = sec.day ? sec.day : ("Section " + (sec.section || ""));
        top.appendChild(el("span", "ws-sec-tag", tagText));

        var statusBadge = el("span", "ws-sec-status");
        if (prog.submission && !prog.dirtyAfterSubmit) {
          statusBadge.textContent = "✓ Sent for grading";
          statusBadge.className += " is-sent";
        } else if (prog.submission && prog.dirtyAfterSubmit) {
          statusBadge.textContent = "Draft edited";
          statusBadge.className += " is-draft";
        } else if (prog.started > 0 || prog.updatedAt) {
          statusBadge.textContent = "Draft saved";
          statusBadge.className += " is-draft";
        } else {
          statusBadge.textContent = "Ready";
        }
        top.appendChild(statusBadge);
        card.appendChild(top);

        card.appendChild(el("h3", "ws-sec-title", sec.title));
        card.appendChild(el("p", "ws-sec-sub", sec.subtitle || (prog.total + " problems")));

        var pw = el("div", "ws-progress-wrap");
        var pm = el("div", "ws-progress-meta");
        pm.appendChild(el("span", "", prog.started + " / " + prog.total + " started"));
        var pct = prog.total > 0 ? Math.round((prog.started / prog.total) * 100) : 0;
        pm.appendChild(el("span", "", pct + "%"));
        pw.appendChild(pm);

        var track = el("div", "ws-progress-track");
        var fill = el("div", "ws-progress-fill");
        fill.style.width = pct + "%";
        track.appendChild(fill);
        pw.appendChild(track);

        if (prog.submission && prog.submission.submittedAt) {
          pw.appendChild(el(
            "p",
            "ws-sec-stamp",
            "Turned in " + store.formatStamp(prog.submission.submittedAt)
          ));
        } else if (prog.updatedAt) {
          pw.appendChild(el(
            "p",
            "ws-sec-stamp",
            "Last worked " + store.formatStamp(prog.updatedAt)
          ));
        }

        card.appendChild(pw);
        card.addEventListener("click", function () {
          renderSheet(ws, sec);
        });
        grid.appendChild(card);
      });

      group.appendChild(grid);
      wrap.appendChild(group);
    });

    app.appendChild(wrap);
  }

  function makePadBox(opts) {
    var shell = el("div", "ws-pad-shell " + opts.shellClass);
    shell.appendChild(el("span", "ws-pad-label", opts.label));
    var canvas = document.createElement("canvas");
    canvas.className = "ws-pad-canvas";
    canvas.setAttribute("aria-label", opts.ariaLabel);
    shell.appendChild(canvas);

    var padKey = opts.number + ":" + opts.field;
    var pad = pencil.createPad({
      canvas: canvas,
      initial: opts.initial,
      getTool: function () { return prefs.tool; },
      getPencilOnly: function () { return prefs.pencilOnly; },
      onStrokeEnd: function (prev, next) {
        undoStack.push({
          key: padKey,
          number: opts.number,
          field: opts.field,
          prev: prev,
          next: next
        });
        if (undoStack.length > 120) undoStack.shift();
        redoStack = [];
        savePadData(opts.number, opts.field, next);
        refreshUndoRedo();
      }
    });
    activePads[padKey] = pad;
    return { shell: shell, pad: pad, key: padKey };
  }

  function renderQuestion(ws, sec, q) {
    var entry = store.getEntry(ws.id, sec.id, q.number);
    var isWork = !!q.needsWork;
    var row = el("article", "ws-q" + (isWork ? " is-work" : ""));
    row.setAttribute("data-q-number", String(q.number));

    var head = el("div", "ws-q-head");
    var left = el("div", "ws-q-left");
    left.appendChild(el("span", "ws-q-num", String(q.number) + "."));

    var textWrap = el("div", "ws-q-text-wrap");
    textWrap.appendChild(el("p", "ws-q-text", q.question));

    var meta = el("div", "ws-q-meta");
    if (q.stretch) {
      meta.appendChild(el("span", "ws-stretch-stamp", "Stretch ★"));
    }
    if (q.prompt) {
      meta.appendChild(el("span", "ws-q-prompt", q.prompt));
    }
    if (q.strand) {
      meta.appendChild(el("span", "ws-q-strand", q.strand));
    }
    if (meta.childNodes.length) textWrap.appendChild(meta);
    left.appendChild(textWrap);
    head.appendChild(left);

    /* Right column: Answer box + controls */
    var ansCol = el("div", "ws-q-answer-col");
    var ansPadObj = makePadBox({
      number: q.number,
      field: "ansPad",
      shellClass: "is-answer",
      label: "Answer",
      ariaLabel: "Handwritten answer for question " + q.number,
      initial: entry.ansPad
    });
    ansCol.appendChild(ansPadObj.shell);

    var typedAns = document.createElement("input");
    typedAns.type = "text";
    typedAns.className = "ws-type-answer";
    typedAns.placeholder = "Type answer…";
    typedAns.setAttribute("aria-label", "Typed answer for question " + q.number);
    typedAns.value = entry.typedAnswer || "";
    var showType = !!(prefs.typeAll || entry.typeOpen || String(entry.typedAnswer || "").trim() || String(entry.typedWork || "").trim());
    typedAns.hidden = !showType;
    typedAns.addEventListener("input", function () {
      entry.typedAnswer = typedAns.value;
      store.touchSheet(ws.id, sec.id);
      refreshSaveIndicator("Draft saved");
      refreshFooterProgress();
    });
    ansCol.appendChild(typedAns);

    var actions = el("div", "ws-q-actions");
    var scratchWrap = null;
    var typedWorkEl = null;

    if (!isWork) {
      var scratchBtn = el("button", "ws-mini-btn", "");
      scratchBtn.type = "button";
      var hasWorkSaved = store.padHasDrawing(entry.workPad) || !!String(entry.typedWork || "").trim();
      var scratchOpen = !!(entry.scratchOpen || hasWorkSaved);
      scratchBtn.textContent = scratchOpen ? "− Hide work" : "+ Work space";
      scratchBtn.classList.toggle("is-active", scratchOpen);
      scratchBtn.addEventListener("click", function () {
        scratchOpen = !scratchOpen;
        entry.scratchOpen = scratchOpen;
        store.touchSheet(ws.id, sec.id);
        scratchBtn.textContent = scratchOpen ? "− Hide work" : "+ Work space";
        scratchBtn.classList.toggle("is-active", scratchOpen);
        if (scratchWrap) {
          scratchWrap.hidden = !scratchOpen;
          if (scratchOpen) {
            var wp = activePads[q.number + ":workPad"];
            if (wp) requestAnimationFrame(function () { wp.measure(); });
          }
        }
      });
      actions.appendChild(scratchBtn);
    }

    var typeBtn = el("button", "ws-mini-btn", "Aa");
    typeBtn.type = "button";
    typeBtn.title = "Toggle typing for question " + q.number;
    typeBtn.classList.toggle("is-active", showType);
    typeBtn.setAttribute("aria-pressed", showType ? "true" : "false");
    typeBtn.addEventListener("click", function () {
      showType = !showType;
      entry.typeOpen = showType;
      store.touchSheet(ws.id, sec.id);
      typeBtn.classList.toggle("is-active", showType);
      typeBtn.setAttribute("aria-pressed", showType ? "true" : "false");
      typedAns.hidden = !showType;
      if (typedWorkEl) typedWorkEl.hidden = !showType;
      if (showType) typedAns.focus();
    });
    actions.appendChild(typeBtn);

    var clearBtn = el("button", "ws-mini-btn", "Clear");
    clearBtn.type = "button";
    clearBtn.title = "Clear question " + q.number;
    clearBtn.addEventListener("click", function () {
      var ap = activePads[q.number + ":ansPad"];
      var wp = activePads[q.number + ":workPad"];
      if (ap) ap.clear();
      if (wp) wp.clear();
      if (typedAns.value || (typedWorkEl && typedWorkEl.value)) {
        typedAns.value = "";
        entry.typedAnswer = "";
        if (typedWorkEl) {
          typedWorkEl.value = "";
          entry.typedWork = "";
        }
        store.touchSheet(ws.id, sec.id);
        refreshSaveIndicator("Cleared (Undo restores ink)");
        refreshFooterProgress();
      }
    });
    actions.appendChild(clearBtn);
    ansCol.appendChild(actions);

    head.appendChild(ansCol);
    row.appendChild(head);

    /* Work box (always open for needsWork: true, expandable scratchpad otherwise) */
    scratchWrap = el("div", "ws-work-area");
    var workPadObj = makePadBox({
      number: q.number,
      field: "workPad",
      shellClass: isWork ? "is-work" : "is-scratch",
      label: isWork ? "Show your work" : "Scratchpad",
      ariaLabel: (isWork ? "Work area" : "Scratchpad") + " for question " + q.number,
      initial: entry.workPad
    });
    scratchWrap.appendChild(workPadObj.shell);

    typedWorkEl = document.createElement("textarea");
    typedWorkEl.className = "ws-type-work";
    typedWorkEl.rows = 3;
    typedWorkEl.placeholder = isWork ? "Type your work or explanation here (optional)…" : "Type scratch work (optional)…";
    typedWorkEl.setAttribute("aria-label", "Typed work for question " + q.number);
    typedWorkEl.value = entry.typedWork || "";
    typedWorkEl.hidden = !showType;
    typedWorkEl.addEventListener("input", function () {
      entry.typedWork = typedWorkEl.value;
      store.touchSheet(ws.id, sec.id);
      refreshSaveIndicator("Draft saved");
      refreshFooterProgress();
    });
    scratchWrap.appendChild(typedWorkEl);

    if (!isWork) {
      var openNow = !!(entry.scratchOpen || store.padHasDrawing(entry.workPad) || String(entry.typedWork || "").trim());
      scratchWrap.hidden = !openNow;
    }

    row.appendChild(scratchWrap);
    return row;
  }

  function buildToolbar(ws, sec) {
    var bar = el("div", "ws-toolbar");
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Pencil case tools");

    var leftGroup = el("div", "ws-tb-group");
    var backBtn = el("button", "ws-tool-btn ws-back-btn", "← Sheets");
    backBtn.type = "button";
    backBtn.addEventListener("click", renderOverview);
    leftGroup.appendChild(backBtn);

    function toolButton(id, label, iconMarkup) {
      var btn = el("button", "ws-tool-btn");
      btn.type = "button";
      btn.setAttribute("data-ws-tool", id);
      var active = prefs.tool === id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.appendChild(svgEl(iconMarkup));
      var span = el("span", id === "fine" ? "ws-tool-label-hide-sm" : "", label);
      if (span.textContent) btn.appendChild(span);
      btn.addEventListener("click", function () { setTool(id); });
      return btn;
    }

    leftGroup.appendChild(toolButton("pencil", "#2", ICONS.pencil));
    leftGroup.appendChild(toolButton("fine", "Fine", ICONS.fine));
    leftGroup.appendChild(toolButton("eraser", "Eraser", ICONS.eraser));

    var rightGroup = el("div", "ws-tb-group");

    undoBtn = el("button", "ws-tool-btn");
    undoBtn.type = "button";
    undoBtn.title = "Undo";
    undoBtn.setAttribute("aria-label", "Undo");
    undoBtn.appendChild(svgEl(ICONS.undo));
    undoBtn.addEventListener("click", doUndo);
    rightGroup.appendChild(undoBtn);

    redoBtn = el("button", "ws-tool-btn");
    redoBtn.type = "button";
    redoBtn.title = "Redo";
    redoBtn.setAttribute("aria-label", "Redo");
    redoBtn.appendChild(svgEl(ICONS.redo));
    redoBtn.addEventListener("click", doRedo);
    rightGroup.appendChild(redoBtn);

    var penOnlyBtn = el("button", "ws-tool-btn is-pencil-only");
    penOnlyBtn.id = "ws-pencil-only";
    penOnlyBtn.type = "button";
    penOnlyBtn.title = "When on, finger scrolls the sheet and Apple Pencil writes.";
    penOnlyBtn.classList.toggle("is-active", prefs.pencilOnly);
    penOnlyBtn.setAttribute("aria-pressed", prefs.pencilOnly ? "true" : "false");
    penOnlyBtn.appendChild(svgEl(ICONS.stylus));
    var penLabel = el("span", "ws-tool-label-hide-sm", "Pencil Only");
    penOnlyBtn.appendChild(penLabel);
    penOnlyBtn.addEventListener("click", function () {
      setPencilOnly(!prefs.pencilOnly);
    });
    rightGroup.appendChild(penOnlyBtn);

    var typeAllBtn = el("button", "ws-tool-btn is-type", "Aa");
    typeAllBtn.type = "button";
    typeAllBtn.title = "Show typing boxes on all questions";
    typeAllBtn.classList.toggle("is-active", !!prefs.typeAll);
    typeAllBtn.setAttribute("aria-pressed", prefs.typeAll ? "true" : "false");
    typeAllBtn.addEventListener("click", function () {
      prefs.typeAll = !prefs.typeAll;
      store.setPref("typeAll", prefs.typeAll);
      typeAllBtn.classList.toggle("is-active", prefs.typeAll);
      typeAllBtn.setAttribute("aria-pressed", prefs.typeAll ? "true" : "false");
      document.querySelectorAll(".ws-type-answer, .ws-type-work").forEach(function (input) {
        if (prefs.typeAll) {
          input.hidden = false;
        } else if (!String(input.value || "").trim()) {
          input.hidden = true;
        }
      });
    });
    rightGroup.appendChild(typeAllBtn);

    savePillEl = el("span", "ws-save-pill is-saved", "Draft saved");
    rightGroup.appendChild(savePillEl);

    bar.appendChild(leftGroup);
    bar.appendChild(rightGroup);
    refreshUndoRedo();
    return bar;
  }

  function renderSheet(ws, sec) {
    destroyPads();
    currentWs = ws;
    currentSec = sec;
    undoStack = [];
    redoStack = [];
    prefs = store.getPrefs();
    updateHash(ws.id, sec.id);

    app.innerHTML = "";
    app.scrollTop = 0;

    var stage = el("div", "ws-sheet-stage");
    stage.appendChild(buildToolbar(ws, sec));

    var paper = el("section", "ws-paper");
    var holes = el("div", "ws-holes");
    holes.setAttribute("aria-hidden", "true");
    holes.appendChild(el("span", "ws-hole"));
    holes.appendChild(el("span", "ws-hole"));
    holes.appendChild(el("span", "ws-hole"));
    paper.appendChild(holes);

    var header = el("header", "ws-sheet-header");
    var nameRow = el("div", "ws-name-row");
    var nameField = el("div", "ws-line-field");
    nameField.appendChild(el("span", "ws-line-label", "Name:"));
    nameField.appendChild(el("span", "ws-line-val", "Joyce Goldberg"));
    var dateField = el("div", "ws-line-field ws-date-field");
    dateField.appendChild(el("span", "ws-line-label", "Date:"));
    dateField.appendChild(el("span", "ws-line-val", formatDateDisplay()));
    nameRow.appendChild(nameField);
    nameRow.appendChild(dateField);
    header.appendChild(nameRow);

    var titleRow = el("div", "ws-sheet-title-row");
    var titleBox = el("div", "");
    titleBox.appendChild(el("h1", "ws-sheet-title", ws.title + " — " + sec.title));
    if (sec.subtitle) titleBox.appendChild(el("p", "ws-sheet-sub", sec.subtitle));
    titleRow.appendChild(titleBox);

    var prog = store.getSectionProgress(ws.id, sec);
    var pill = el("span", "ws-sheet-pill", prog.started + " / " + prog.total + " started");
    pill.id = "ws-sheet-pill";
    titleRow.appendChild(pill);
    header.appendChild(titleRow);

    if (prog.submission && prog.submission.submittedAt) {
      var strip = el("div", "ws-submitted-strip");
      strip.appendChild(el(
        "span",
        "",
        "✓ Turned in " + store.formatStamp(prog.submission.submittedAt) +
        (prog.dirtyAfterSubmit ? " — you have new edits ready to re-turn in." : "")
      ));
      header.appendChild(strip);
    }

    paper.appendChild(header);

    paper.appendChild(el(
      "p",
      "ws-tip-strip",
      "Write right inside each box with your pencil or finger. Turn on “Pencil Only” to rest your palm while writing."
    ));

    var qList = el("div", "ws-questions");
    (sec.questions || []).forEach(function (q) {
      qList.appendChild(renderQuestion(ws, sec, q));
    });
    paper.appendChild(qList);

    /* Footer / Turn In Section */
    var footer = el("div", "ws-sheet-footer");
    var infoBox = el("div", "");
    footerInfoEl = el("div", "ws-turnin-info", prog.started + " / " + prog.total + " started");
    infoBox.appendChild(footerInfoEl);
    infoBox.appendChild(el(
      "p",
      "ws-turnin-sub",
      "Turns your paper sheet into crisp page images and sends them to Johannes for grading."
    ));
    footer.appendChild(infoBox);

    var turnInBtn = el("button", "ws-turnin-btn", prog.submission ? "Re-turn In Section" : "Turn In Section");
    turnInBtn.type = "button";
    turnInBtn.id = "ws-turnin-btn";
    var errorHost = el("div", "");
    turnInBtn.addEventListener("click", function () {
      handleTurnIn(ws, sec, turnInBtn, errorHost);
    });
    footer.appendChild(turnInBtn);

    paper.appendChild(footer);
    paper.appendChild(errorHost);
    stage.appendChild(paper);
    app.appendChild(stage);
  }

  function handleTurnIn(ws, sec, btn, errorHost) {
    if (turnInBusy) return;
    turnInBusy = true;
    errorHost.innerHTML = "";
    var origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Preparing sheet images…";

    /* Small frame yield so button state renders smoothly before offscreen canvas work */
    requestAnimationFrame(function () {
      setTimeout(function () {
        try {
          var sheet = store.getSheet(ws.id, sec.id);
          var sheetAnswers = sheet.answers || {};
          var answersPayload = [];
          var answeredCount = 0;

          (sec.questions || []).forEach(function (q) {
            var entry = sheetAnswers[String(q.number)] || {};
            var hasDrawing = store.entryHasDrawing(entry);
            var typedAnswer = String(entry.typedAnswer || "").trim();
            var typedWork = String(entry.typedWork || "").trim();
            if (hasDrawing || typedAnswer || typedWork) answeredCount += 1;
            answersPayload.push({
              number: q.number,
              question: q.question,
              typed_answer: typedAnswer,
              typed_work: typedWork,
              has_drawing: hasDrawing
            });
          });

          var pageImages = exporter.renderSectionImages(ws, sec, sheetAnswers, answeredCount);
          btn.textContent = "Sending to Johannes…";

          client.submit({
            worksheet_id: ws.id,
            worksheet_title: ws.title,
            section_id: sec.id,
            section_title: sec.title,
            answered_count: answeredCount,
            total_count: (sec.questions || []).length,
            answers: answersPayload,
            page_images: pageImages
          }).then(function (res) {
            turnInBusy = false;
            btn.disabled = false;
            btn.textContent = origText;

            if (!res || res.ok === false) {
              var msg = (res && res.message) ||
                (window.KidsStars && KidsStars.messageFor && KidsStars.messageFor(res)) ||
                "Could not turn in right now. Your work is safely saved as a draft — try again soon.";
              errorHost.appendChild(el("p", "ws-error-banner", msg));
              return;
            }

            var sub = store.recordSubmission(ws.id, sec.id, {
              submittedAt: res.submitted_at || new Date().toISOString(),
              submissionId: res.submission_id || "",
              answeredCount: answeredCount,
              totalCount: (sec.questions || []).length,
              mock: !!res.mock
            });
            renderConfirmation(ws, sec, sub, pageImages);
          }, function () {
            turnInBusy = false;
            btn.disabled = false;
            btn.textContent = origText;
            errorHost.appendChild(el(
              "p",
              "ws-error-banner",
              "Could not reach the server. Your work is safely saved as a draft — try again soon."
            ));
          });
        } catch (err) {
          turnInBusy = false;
          btn.disabled = false;
          btn.textContent = origText;
          errorHost.appendChild(el(
            "p",
            "ws-error-banner",
            "Something went wrong creating the page image. Your draft is still saved."
          ));
        }
      }, 20);
    });
  }

  function renderConfirmation(ws, sec, sub, pageImages) {
    destroyPads();
    app.innerHTML = "";
    app.scrollTop = 0;

    var card = el("section", "ws-confirm");
    card.setAttribute("data-screen", "turned-in");
    card.appendChild(el("div", "ws-confirm-stamp", "✓ Turned In"));
    card.appendChild(el("h1", "ws-confirm-title", "Turned in! Sent to Johannes for grading."));
    card.appendChild(el(
      "p",
      "ws-confirm-lead",
      "Great work, Joyce! Your handwritten sheet images and answers are saved and ready for Johannes to check." +
      (sub.mock ? " (Offline preview mode)" : "")
    ));

    var meta = el("div", "ws-confirm-meta");
    var m1 = el("div", "");
    m1.appendChild(el("strong", "", "Worksheet"));
    m1.appendChild(el("span", "", ws.title + " · " + sec.title));
    var m2 = el("div", "");
    m2.appendChild(el("strong", "", "Problems Started"));
    m2.appendChild(el("span", "", sub.answeredCount + " of " + sub.totalCount));
    var m3 = el("div", "");
    m3.appendChild(el("strong", "", "Sent At"));
    m3.appendChild(el("span", "", store.formatStamp(sub.submittedAt)));
    meta.appendChild(m1);
    meta.appendChild(m2);
    meta.appendChild(m3);
    card.appendChild(meta);

    var actions = el("div", "ws-confirm-actions");
    var backBtn = el("button", "ws-btn-primary", "← Back to All Worksheets");
    backBtn.type = "button";
    backBtn.addEventListener("click", renderOverview);
    var editBtn = el("button", "ws-btn-secondary", "Keep Editing / Re-turn In");
    editBtn.type = "button";
    editBtn.addEventListener("click", function () {
      renderSheet(ws, sec);
    });
    actions.appendChild(backBtn);
    actions.appendChild(editBtn);
    card.appendChild(actions);

    if (pageImages && pageImages.length) {
      var prev = el("div", "ws-previews");
      prev.appendChild(el(
        "p",
        "ws-previews-label",
        "Sent Sheet Preview (" + pageImages.length + (pageImages.length === 1 ? " page" : " pages") + ")"
      ));
      var grid = el("div", "ws-preview-grid");
      pageImages.forEach(function (imgInfo) {
        var fig = document.createElement("figure");
        fig.className = "ws-preview-card";
        var img = document.createElement("img");
        img.src = imgInfo.data_url;
        img.alt = ws.title + " " + sec.title + " page " + imgInfo.page;
        fig.appendChild(img);
        fig.appendChild(el(
          "figcaption",
          "",
          "Page " + imgInfo.page + " of " + pageImages.length +
          " · ~" + Math.max(1, Math.round((imgInfo.data_url.length * 0.75) / 1024)) + " KB JPEG"
        ));
        grid.appendChild(fig);
      });
      prev.appendChild(grid);
      card.appendChild(prev);
    }

    app.appendChild(card);
  }

  function boot() {
    applyGrain();
    app.innerHTML = "";
    app.appendChild(el("p", "ws-loading", "Setting out your worksheets…"));

    Promise.all(DATA_FILES.map(function (url) {
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error("Failed to load " + url);
        return r.json();
      });
    })).then(function (loaded) {
      datasets = loaded.sort(function (a, b) {
        return (b.priority ? 1 : 0) - (a.priority ? 1 : 0);
      });

      /* Sync server submission list without blocking initial render */
      client.list().then(function (res) {
        if (res && res.ok && Array.isArray(res.submissions)) {
          store.mergeRemoteList(res.submissions);
          if (!currentWs && !currentSec) renderOverview();
        }
      }, function () { /* offline draft mode still works */ });

      var target = readHash();
      var match = target && findSection(target.wsId, target.secId);
      if (match) renderSheet(match.ws, match.sec);
      else renderOverview();
    }).catch(function () {
      app.innerHTML = "";
      app.appendChild(el("p", "ws-loading", "Could not load the worksheets right now. Please refresh."));
    });
  }

  window.addEventListener("keydown", function (e) {
    if (!currentWs || !currentSec) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      e.preventDefault();
      if (e.shiftKey) doRedo();
      else doUndo();
    }
  });

  boot();
})();
