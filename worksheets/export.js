/* Renders a worksheet section into crisp, legible JPEG composite sheet image(s)
   for grading. Splits sections into max 10 questions per page so handwriting
   stays sharp (~1280px wide, JPEG quality ~0.82, ~120-280 KB per page). */
(function (root) {
  var PAGE_W = 1280;
  var QUESTIONS_PER_PAGE = 10;
  var MARGIN_LEFT = 106;
  var MARGIN_RIGHT = 58;
  var CONTENT_W = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT;
  var HEADER_H = 152;
  var FOOTER_H = 52;
  var JPEG_QUALITY = 0.82;

  function wrapText(ctx, text, maxWidth) {
    var words = String(text || "").replace(/\s+/g, " ").trim().split(" ");
    var lines = [];
    var line = "";
    var i;
    for (i = 0; i < words.length; i += 1) {
      var word = words[i];
      var test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }

  function wrapMultiline(ctx, text, maxWidth) {
    var rawLines = String(text || "").split(/\r?\n/);
    var out = [];
    rawLines.forEach(function (rl) {
      if (!rl.trim()) {
        out.push("");
        return;
      }
      wrapText(ctx, rl, maxWidth).forEach(function (w) { out.push(w); });
    });
    return out;
  }

  function drawPaperBackground(ctx, height) {
    ctx.fillStyle = "#fbf8f0";
    ctx.fillRect(0, 0, PAGE_W, height);

    /* Subtle warm procedural paper grain */
    var grainUrl = root.WorksheetPencil && root.WorksheetPencil.getPaperGrainDataUrl
      ? root.WorksheetPencil.getPaperGrainDataUrl()
      : "";
    if (grainUrl) {
      try {
        var img = new Image();
        img.src = grainUrl;
        if (img.complete && img.width > 0) {
          var pat = ctx.createPattern(img, "repeat");
          if (pat) {
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, PAGE_W, height);
          }
        }
      } catch (err) { /* solid warm paper still looks great */ }
    }

    /* Classic faint red/pink left margin rule */
    ctx.strokeStyle = "rgba(218, 128, 134, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(82, 0);
    ctx.lineTo(82, height);
    ctx.stroke();

    /* Three subtle binder hole punches */
    var holeY = [Math.round(height * 0.14), Math.round(height * 0.5), Math.round(height * 0.86)];
    holeY.forEach(function (y) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(38, y, 16, 0, Math.PI * 2);
      ctx.fillStyle = "#d9cdb9";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(120, 102, 82, 0.35)";
      ctx.stroke();
      ctx.restore();
    });

    /* Subtle page border */
    ctx.strokeStyle = "rgba(120, 108, 92, 0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, PAGE_W - 2, height - 2);
  }

  function formatDateShort() {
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

  function drawHeader(ctx, ws, sec, pageNum, totalPages, answeredCount, totalCount) {
    var x = MARGIN_LEFT;
    var right = PAGE_W - MARGIN_RIGHT;

    /* Name & Date line */
    ctx.fillStyle = "#2b2f38";
    ctx.font = "600 18px Georgia, 'Times New Roman', serif";
    ctx.fillText("Name:", x, 42);
    ctx.fillStyle = "#2c2f36";
    ctx.font = "italic 22px Georgia, 'Times New Roman', serif";
    ctx.fillText("Joyce Goldberg", x + 64, 41);
    ctx.strokeStyle = "rgba(56, 62, 74, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 60, 48);
    ctx.lineTo(x + 390, 48);
    ctx.stroke();

    ctx.fillStyle = "#2b2f38";
    ctx.font = "600 18px Georgia, 'Times New Roman', serif";
    ctx.fillText("Date:", right - 260, 42);
    ctx.font = "20px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
    ctx.fillText(formatDateShort(), right - 202, 41);
    ctx.beginPath();
    ctx.moveTo(right - 208, 48);
    ctx.lineTo(right, 48);
    ctx.stroke();

    /* Worksheet Title */
    ctx.fillStyle = "#1c2430";
    ctx.font = "700 32px Georgia, 'Times New Roman', serif";
    ctx.fillText(String(ws.title || "Math Worksheet"), x, 92);

    ctx.fillStyle = "#485263";
    ctx.font = "600 20px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
    ctx.fillText(String(sec.title || "") + (sec.subtitle ? "  —  " + sec.subtitle : ""), x, 122);

    /* Right pill: Page X of Y + Answered */
    var badgeText = "Page " + pageNum + " of " + totalPages + "  ·  " + answeredCount + "/" + totalCount + " started";
    ctx.font = "600 16px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
    var bw = ctx.measureText(badgeText).width + 26;
    ctx.fillStyle = "#efe9db";
    ctx.strokeStyle = "#b8ab92";
    ctx.lineWidth = 1.5;
    roundRect(ctx, right - bw, 76, bw, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3a404c";
    ctx.fillText(badgeText, right - bw + 13, 99);

    /* Double printed divider */
    ctx.strokeStyle = "#2f3745";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, HEADER_H - 12);
    ctx.lineTo(right, HEADER_H - 12);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, HEADER_H - 6);
    ctx.lineTo(right, HEADER_H - 6);
    ctx.stroke();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function measureQuestionBlock(ctx, q, entry) {
    var hasWorkBox = !!q.needsWork ||
      !!(entry && root.WorksheetStore.padHasDrawing(entry.workPad)) ||
      !!(entry && String(entry.typedWork || "").trim());

    ctx.font = "600 24px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
    var numColW = 54;
    var ansW = 248;
    var qMaxW = CONTENT_W - numColW - ansW - 36;
    var lines = wrapText(ctx, q.question, qMaxW);
    var headH = Math.max(82, lines.length * 32 + 28);
    if (q.prompt) headH += 22;

    var workH = hasWorkBox ? 168 : 0;
    var totalH = headH + workH + 22;
    return {
      lines: lines,
      headH: headH,
      workH: workH,
      hasWorkBox: hasWorkBox,
      totalH: totalH
    };
  }

  function renderPage(ws, sec, questionsSlice, sheetAnswers, pageNum, totalPages, answeredCount, totalCount) {
    var measureCanvas = document.createElement("canvas");
    var mctx = measureCanvas.getContext("2d");
    var layouts = questionsSlice.map(function (q) {
      return measureQuestionBlock(mctx, q, sheetAnswers[String(q.number)]);
    });

    var bodyH = layouts.reduce(function (acc, l) { return acc + l.totalH; }, 0);
    var height = Math.max(920, HEADER_H + 18 + bodyH + FOOTER_H);

    var canvas = document.createElement("canvas");
    canvas.width = PAGE_W;
    canvas.height = height;
    var ctx = canvas.getContext("2d");

    drawPaperBackground(ctx, height);
    drawHeader(ctx, ws, sec, pageNum, totalPages, answeredCount, totalCount);

    var y = HEADER_H + 16;
    var i;
    for (i = 0; i < questionsSlice.length; i += 1) {
      var q = questionsSlice[i];
      var entry = sheetAnswers[String(q.number)] || {};
      var lay = layouts[i];
      var x = MARGIN_LEFT;
      var right = PAGE_W - MARGIN_RIGHT;

      /* Subtle separator between rows */
      if (i > 0) {
        ctx.strokeStyle = "rgba(110, 126, 150, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y - 8);
        ctx.lineTo(right, y - 8);
        ctx.stroke();
      }

      /* Question number */
      ctx.fillStyle = "#1d3557";
      ctx.font = "700 24px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
      var numText = String(q.number) + ".";
      ctx.fillText(numText, x, y + 30);

      /* Stretch stamp if stretch: true */
      var numColW = 54;
      var textX = x + numColW;
      ctx.fillStyle = "#1b2029";
      ctx.font = "600 24px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
      lay.lines.forEach(function (ln, li) {
        ctx.fillText(ln, textX, y + 30 + li * 32);
      });

      var metaY = y + 30 + (lay.lines.length - 1) * 32 + 24;
      if (q.prompt) {
        ctx.fillStyle = "#5c6778";
        ctx.font = "italic 16px Georgia, 'Times New Roman', serif";
        ctx.fillText(q.prompt, textX, metaY);
      }
      if (q.stretch) {
        ctx.save();
        var stampX = textX + (q.prompt ? 260 : 0);
        ctx.translate(Math.min(stampX, right - 360), metaY - 6);
        ctx.rotate(-0.04);
        ctx.strokeStyle = "#b84532";
        ctx.fillStyle = "#b84532";
        ctx.lineWidth = 1.5;
        roundRect(ctx, 0, -14, 92, 22, 4);
        ctx.stroke();
        ctx.font = "700 13px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
        ctx.fillText("STRETCH ★", 9, 2);
        ctx.restore();
      }

      /* Answer box on the right */
      var ansW = 248;
      var ansH = 74;
      var ansX = right - ansW;
      var ansY = y + 4;
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      ctx.strokeStyle = "#52637a";
      ctx.lineWidth = 2;
      roundRect(ctx, ansX, ansY, ansW, ansH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#7a8799";
      ctx.font = "600 11px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
      ctx.fillText("ANSWER", ansX + 8, ansY + 14);

      if (entry.typedAnswer && String(entry.typedAnswer).trim()) {
        ctx.fillStyle = "#2c2f36";
        ctx.font = "600 26px 'Trebuchet MS', 'Avenir Next', sans-serif";
        var taLines = wrapText(ctx, entry.typedAnswer, ansW - 20);
        ctx.fillText(taLines[0] || "", ansX + 10, ansY + 48);
      }

      if (entry.ansPad && root.WorksheetPencil.renderPadToCtx) {
        root.WorksheetPencil.renderPadToCtx(ctx, entry.ansPad, ansX + 4, ansY + 4, ansW - 8, ansH - 8, { dpr: 1 });
      }

      /* Work / scratch box with faint notebook lines */
      if (lay.hasWorkBox) {
        var wx = textX;
        var ww = right - textX;
        var wy = y + lay.headH;
        var wh = lay.workH;

        ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
        ctx.strokeStyle = "rgba(82, 99, 122, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeRect(wx, wy, ww, wh);
        ctx.setLineDash([]);

        /* Subtle notebook ruled lines */
        ctx.strokeStyle = "rgba(122, 162, 214, 0.34)";
        ctx.lineWidth = 1;
        var lineY;
        for (lineY = wy + 34; lineY < wy + wh - 8; lineY += 32) {
          ctx.beginPath();
          ctx.moveTo(wx + 8, lineY);
          ctx.lineTo(wx + ww - 8, lineY);
          ctx.stroke();
        }

        ctx.fillStyle = "#8a96a6";
        ctx.font = "600 11px 'Avenir Next', 'Trebuchet MS', Arial, sans-serif";
        ctx.fillText(q.needsWork ? "WORK / EXPLANATION" : "SCRATCHPAD", wx + 10, wy + 15);

        if (entry.typedWork && String(entry.typedWork).trim()) {
          ctx.fillStyle = "#2c2f36";
          ctx.font = "500 20px 'Trebuchet MS', 'Avenir Next', sans-serif";
          var twLines = wrapMultiline(ctx, entry.typedWork, ww - 24);
          twLines.slice(0, 5).forEach(function (ln, li) {
            ctx.fillText(ln, wx + 12, wy + 34 + li * 30);
          });
        }

        if (entry.workPad && root.WorksheetPencil.renderPadToCtx) {
          root.WorksheetPencil.renderPadToCtx(ctx, entry.workPad, wx + 4, wy + 4, ww - 8, wh - 8, { dpr: 1 });
        }
      }

      y += lay.totalH;
    }

    /* Printed Footer */
    ctx.fillStyle = "#7a828f";
    ctx.font = "500 14px Georgia, 'Times New Roman', serif";
    ctx.fillText("Joyce's Math Worksheets  ·  " + ws.title + "  ·  " + sec.title, MARGIN_LEFT, height - 20);
    ctx.fillText("Page " + pageNum + " of " + totalPages, PAGE_W - MARGIN_RIGHT - 90, height - 20);

    return {
      page: pageNum,
      mime: "image/jpeg",
      data_url: canvas.toDataURL("image/jpeg", JPEG_QUALITY)
    };
  }

  function renderSectionImages(ws, sec, sheetAnswers, answeredCount) {
    var questions = sec.questions || [];
    var pages = [];
    var i;
    for (i = 0; i < questions.length; i += QUESTIONS_PER_PAGE) {
      pages.push(questions.slice(i, i + QUESTIONS_PER_PAGE));
    }
    if (!pages.length) pages.push([]);
    var totalPages = pages.length;
    return pages.map(function (slice, idx) {
      return renderPage(
        ws,
        sec,
        slice,
        sheetAnswers || {},
        idx + 1,
        totalPages,
        answeredCount,
        questions.length
      );
    });
  }

  root.WorksheetExport = {
    PAGE_W: PAGE_W,
    QUESTIONS_PER_PAGE: QUESTIONS_PER_PAGE,
    JPEG_QUALITY: JPEG_QUALITY,
    renderSectionImages: renderSectionImages
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
