/* Auto-save store for Math Worksheets (localStorage: joyceWorksheets.v1).
   Stores compact stroke vectors, typed answers/work, scratchpad toggles,
   tool preferences, and submission records. Never stores or awards stars. */
(function (root) {
  var STORAGE_KEY = "joyceWorksheets.v1";

  function defaultData() {
    return {
      version: 1,
      prefs: {
        tool: "pencil",
        pencilOnly: false,
        typeAll: false
      },
      sheets: {}
    };
  }

  function safeParse(raw) {
    if (!raw) return defaultData();
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return defaultData();
      if (!parsed.prefs || typeof parsed.prefs !== "object") parsed.prefs = defaultData().prefs;
      if (!parsed.sheets || typeof parsed.sheets !== "object") parsed.sheets = {};
      parsed.version = 1;
      return parsed;
    } catch (err) {
      return defaultData();
    }
  }

  var cache = null;
  var lastSaveError = "";

  function load() {
    if (cache) return cache;
    try {
      cache = safeParse(root.localStorage && root.localStorage.getItem(STORAGE_KEY));
    } catch (err) {
      cache = defaultData();
    }
    return cache;
  }

  function save() {
    if (!cache) return true;
    try {
      if (root.localStorage) {
        root.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
      }
      lastSaveError = "";
      return true;
    } catch (err) {
      lastSaveError = (err && err.name === "QuotaExceededError")
        ? "Storage is nearly full. Turn in finished sections to save them."
        : "Could not save draft right now.";
      return false;
    }
  }

  function getSaveError() {
    return lastSaveError;
  }

  function sheetKey(worksheetId, sectionId) {
    return String(worksheetId || "") + ":" + String(sectionId || "");
  }

  function getPrefs() {
    var d = load();
    return {
      tool: d.prefs.tool === "fine" || d.prefs.tool === "eraser" ? d.prefs.tool : "pencil",
      pencilOnly: !!d.prefs.pencilOnly,
      typeAll: !!d.prefs.typeAll
    };
  }

  function setPref(key, value) {
    var d = load();
    d.prefs[key] = value;
    save();
  }

  function getSheet(worksheetId, sectionId) {
    var d = load();
    var key = sheetKey(worksheetId, sectionId);
    if (!d.sheets[key] || typeof d.sheets[key] !== "object") {
      d.sheets[key] = { updatedAt: "", answers: {}, submission: null };
    }
    var sheet = d.sheets[key];
    if (!sheet.answers || typeof sheet.answers !== "object") sheet.answers = {};
    return sheet;
  }

  function peekSheet(worksheetId, sectionId) {
    var d = load();
    var key = sheetKey(worksheetId, sectionId);
    var sheet = d.sheets[key];
    if (!sheet || typeof sheet !== "object") return null;
    return sheet;
  }

  function getEntry(worksheetId, sectionId, number) {
    var sheet = getSheet(worksheetId, sectionId);
    var nKey = String(number);
    if (!sheet.answers[nKey] || typeof sheet.answers[nKey] !== "object") {
      sheet.answers[nKey] = {
        typedAnswer: "",
        typedWork: "",
        scratchOpen: false,
        typeOpen: false,
        ansPad: null,
        workPad: null
      };
    }
    return sheet.answers[nKey];
  }

  function touchSheet(worksheetId, sectionId) {
    var sheet = getSheet(worksheetId, sectionId);
    sheet.updatedAt = new Date().toISOString();
    return save();
  }

  function padHasDrawing(pad) {
    if (!pad || !Array.isArray(pad.strokes)) return false;
    var i;
    for (i = 0; i < pad.strokes.length; i += 1) {
      var st = pad.strokes[i];
      if (st && st.t !== "e" && Array.isArray(st.pts) && st.pts.length > 0) return true;
    }
    return false;
  }

  function entryHasDrawing(entry) {
    if (!entry) return false;
    return padHasDrawing(entry.ansPad) || padHasDrawing(entry.workPad);
  }

  function entryStarted(entry) {
    if (!entry) return false;
    if (String(entry.typedAnswer || "").trim()) return true;
    if (String(entry.typedWork || "").trim()) return true;
    return entryHasDrawing(entry);
  }

  function getSectionProgress(worksheetId, section) {
    var sheet = peekSheet(worksheetId, section.id);
    var questions = section.questions || [];
    var started = 0;
    var i;
    if (sheet && sheet.answers) {
      for (i = 0; i < questions.length; i += 1) {
        var entry = sheet.answers[String(questions[i].number)];
        if (entryStarted(entry)) started += 1;
      }
    }
    return {
      started: started,
      total: questions.length,
      updatedAt: (sheet && sheet.updatedAt) || "",
      submission: (sheet && sheet.submission) || null,
      dirtyAfterSubmit: !!(
        sheet &&
        sheet.submission &&
        sheet.submission.submittedAt &&
        sheet.updatedAt &&
        sheet.updatedAt > sheet.submission.submittedAt
      )
    };
  }

  function recordSubmission(worksheetId, sectionId, meta) {
    var sheet = getSheet(worksheetId, sectionId);
    var submittedAt = (meta && meta.submittedAt) || new Date().toISOString();
    sheet.submission = {
      submittedAt: submittedAt,
      submissionId: (meta && meta.submissionId) || "",
      answeredCount: typeof (meta && meta.answeredCount) === "number" ? meta.answeredCount : 0,
      totalCount: typeof (meta && meta.totalCount) === "number" ? meta.totalCount : 0,
      mock: !!(meta && meta.mock)
    };
    sheet.updatedAt = submittedAt;
    save();
    return sheet.submission;
  }

  function mergeRemoteList(items) {
    if (!Array.isArray(items) || !items.length) return;
    var changed = false;
    items.forEach(function (item) {
      if (!item || !item.worksheet_id || !item.section_id) return;
      var sheet = getSheet(item.worksheet_id, item.section_id);
      var remoteAt = item.submitted_at || item.created_at || "";
      if (!sheet.submission || (remoteAt && remoteAt > (sheet.submission.submittedAt || ""))) {
        sheet.submission = {
          submittedAt: remoteAt || new Date().toISOString(),
          submissionId: item.submission_id || item.id || "",
          answeredCount: typeof item.answered_count === "number" ? item.answered_count : 0,
          totalCount: typeof item.total_count === "number" ? item.total_count : 0,
          mock: !!item.mock
        };
        changed = true;
      }
    });
    if (changed) save();
  }

  function formatStamp(iso) {
    if (!iso) return "";
    var ts = Date.parse(iso);
    if (isNaN(ts)) return "";
    try {
      var d = new Date(ts);
      var datePart = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      var timePart = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      return datePart + " at " + timePart;
    } catch (err) {
      return iso.slice(0, 10);
    }
  }

  root.WorksheetStore = {
    STORAGE_KEY: STORAGE_KEY,
    load: load,
    save: save,
    getSaveError: getSaveError,
    sheetKey: sheetKey,
    getPrefs: getPrefs,
    setPref: setPref,
    getSheet: getSheet,
    peekSheet: peekSheet,
    getEntry: getEntry,
    touchSheet: touchSheet,
    padHasDrawing: padHasDrawing,
    entryHasDrawing: entryHasDrawing,
    entryStarted: entryStarted,
    getSectionProgress: getSectionProgress,
    recordSubmission: recordSubmission,
    mergeRemoteList: mergeRemoteList,
    formatStamp: formatStamp
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
