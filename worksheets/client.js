/* Math Worksheets submission client.
   Posts through KidsStars.postJson("/kid-worksheets", body) so the device
   token, renewed token, and error mapping match the star ledger and homework.
   Supports { action: "submit" } and { action: "list" }.
   ?starsmock=1 simulates the contract locally with zero network calls.
   Never sends a star amount, price, balance, or score. */
(function () {
  var MOCK_LIST_KEY = "joyceWorksheets.mockList";

  function mockOn() {
    if (window.KidsStars && KidsStars.mockOn) return KidsStars.mockOn();
    try {
      return /(?:^|[?&])starsmock=1(?:&|$)/.test(window.location.search);
    } catch (err) {
      return false;
    }
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function readMockList() {
    try {
      var parsed = JSON.parse(sessionStorage.getItem(MOCK_LIST_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function writeMockList(items) {
    try {
      sessionStorage.setItem(MOCK_LIST_KEY, JSON.stringify(items));
    } catch (err) { /* ignore quota in mock */ }
  }

  function mockSubmit(body) {
    var now = new Date().toISOString();
    var id = "ws-mock-" + Date.now().toString(36);
    var items = readMockList().filter(function (entry) {
      return !(entry.worksheet_id === body.worksheet_id && entry.section_id === body.section_id);
    });
    items.push({
      submission_id: id,
      worksheet_id: String(body.worksheet_id || ""),
      worksheet_title: String(body.worksheet_title || ""),
      section_id: String(body.section_id || ""),
      section_title: String(body.section_title || ""),
      answered_count: Number(body.answered_count) || 0,
      total_count: Number(body.total_count) || 0,
      submitted_at: now,
      status: "submitted",
      mock: true
    });
    writeMockList(items);
    return Promise.resolve({
      ok: true,
      submission_id: id,
      status: "submitted",
      submitted_at: now,
      page_count: Array.isArray(body.page_images) ? body.page_images.length : 0,
      mock: true
    });
  }

  function mockList() {
    return Promise.resolve({
      ok: true,
      submissions: readMockList(),
      mock: true
    });
  }

  function send(body) {
    if (!window.KidsStars || !KidsStars.postJson) {
      return Promise.resolve({ ok: false, error: "asleep" });
    }
    return KidsStars.postJson("/kid-worksheets", body).then(function (res) {
      if (!res || res.error !== "slow_down") return res;
      var seconds = Number(res.retry_after);
      if (!(seconds >= 0)) seconds = 2;
      return wait(seconds * 1000).then(function () {
        return KidsStars.postJson("/kid-worksheets", body);
      });
    });
  }

  function cleanAnswers(answers) {
    if (!Array.isArray(answers)) return [];
    return answers.map(function (item) {
      return {
        number: Number(item.number),
        question: String(item.question || ""),
        typed_answer: String(item.typed_answer || ""),
        typed_work: String(item.typed_work || ""),
        has_drawing: !!item.has_drawing
      };
    });
  }

  function cleanImages(images) {
    if (!Array.isArray(images)) return [];
    return images.map(function (img, idx) {
      return {
        page: typeof img.page === "number" ? img.page : idx + 1,
        mime: String(img.mime || "image/jpeg"),
        data_url: String(img.data_url || "")
      };
    });
  }

  window.WorksheetsClient = {
    mockOn: mockOn,
    submit: function (opts) {
      opts = opts || {};
      var body = {
        action: "submit",
        worksheet_id: String(opts.worksheet_id || ""),
        worksheet_title: String(opts.worksheet_title || ""),
        section_id: String(opts.section_id || ""),
        section_title: String(opts.section_title || ""),
        answered_count: Number(opts.answered_count) || 0,
        total_count: Number(opts.total_count) || 0,
        answers: cleanAnswers(opts.answers),
        page_images: cleanImages(opts.page_images)
      };
      if (mockOn()) return mockSubmit(body);
      return send(body);
    },
    list: function () {
      if (mockOn()) return mockList();
      return send({ action: "list" });
    }
  };
})();
