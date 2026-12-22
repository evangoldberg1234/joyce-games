/* Realistic #2 graphite pencil engine + procedural paper grain generator.
   - PointerEvent with pointerType, pressure, and getCoalescedEvents()
   - Palm-rejection "Apple Pencil Only" mode (finger scrolls, pen draws)
   - Smooth quadratic Bezier curves with paper-tooth graphite grain pattern
   - Transparent ink canvas so the pink eraser never touches paper/ruled lines
   - Shared stroke renderer used by both live pads and JPEG sheet exporter. */
(function (root) {
  var paperGrainUrlCache = "";
  var graphiteTileCache = null;

  function seededRandom(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function getPaperGrainDataUrl() {
    if (paperGrainUrlCache) return paperGrainUrlCache;
    var size = 180;
    var canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext("2d");
    var img = ctx.createImageData(size, size);
    var data = img.data;
    var rand = seededRandom(4219);
    var i;
    for (i = 0; i < data.length; i += 4) {
      var n = rand();
      var tone;
      if (n < 0.08) {
        tone = 206 + Math.floor(rand() * 24);
        data[i] = tone;
        data[i + 1] = tone - 6;
        data[i + 2] = tone - 18;
        data[i + 3] = 32;
      } else if (n > 0.92) {
        data[i] = 255;
        data[i + 1] = 253;
        data[i + 2] = 247;
        data[i + 3] = 34;
      } else {
        tone = 216 + Math.floor(rand() * 26);
        data[i] = tone;
        data[i + 1] = tone - 4;
        data[i + 2] = tone - 14;
        data[i + 3] = 11;
      }
    }
    ctx.putImageData(img, 0, 0);
    /* Subtle faint cotton paper fibers */
    ctx.lineWidth = 0.6;
    for (i = 0; i < 42; i += 1) {
      var fx = rand() * size;
      var fy = rand() * size;
      var len = 3 + rand() * 8;
      var ang = rand() * Math.PI * 2;
      ctx.strokeStyle = rand() > 0.5 ? "rgba(170, 152, 122, 0.09)" : "rgba(255, 255, 255, 0.16)";
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      ctx.stroke();
    }
    try {
      paperGrainUrlCache = canvas.toDataURL("image/png");
    } catch (err) {
      paperGrainUrlCache = "";
    }
    return paperGrainUrlCache;
  }

  function getGraphiteTile() {
    if (graphiteTileCache) return graphiteTileCache;
    var size = 96;
    var canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext("2d");
    var img = ctx.createImageData(size, size);
    var data = img.data;
    var rand = seededRandom(8831);
    var i;
    for (i = 0; i < data.length; i += 4) {
      var v = rand();
      /* Charcoal #2c2f36 with subtle paper-tooth stipple gaps */
      var jitter = Math.floor((rand() - 0.5) * 26);
      data[i] = Math.max(24, Math.min(82, 44 + jitter));
      data[i + 1] = Math.max(26, Math.min(86, 47 + jitter));
      data[i + 2] = Math.max(32, Math.min(96, 54 + jitter));
      if (v < 0.12) {
        data[i + 3] = 95 + Math.floor(rand() * 75);
      } else if (v < 0.3) {
        data[i + 3] = 175 + Math.floor(rand() * 50);
      } else {
        data[i + 3] = 225 + Math.floor(rand() * 30);
      }
    }
    ctx.putImageData(img, 0, 0);
    graphiteTileCache = canvas;
    return canvas;
  }

  function getGraphitePattern(ctx) {
    try {
      return ctx.createPattern(getGraphiteTile(), "repeat") || "#2c2f36";
    } catch (err) {
      return "#2c2f36";
    }
  }

  function cloneStrokes(strokes) {
    if (!Array.isArray(strokes)) return [];
    return strokes.map(function (st) {
      return {
        t: st.t,
        pts: (st.pts || []).map(function (pt) {
          return [pt[0], pt[1], pt[2]];
        })
      };
    });
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function baseWidthFor(tool) {
    if (tool === "fine") return 1.55;
    if (tool === "eraser") return 20;
    return 2.65;
  }

  function pressureWidth(tool, p) {
    var base = baseWidthFor(tool);
    if (tool === "eraser") return base;
    var clamped = typeof p === "number" && isFinite(p) ? Math.max(0.15, Math.min(1, p)) : 0.52;
    return base * (0.68 + clamped * 0.72);
  }

  function pressureAlpha(tool, p) {
    if (tool === "eraser") return 1;
    var clamped = typeof p === "number" && isFinite(p) ? Math.max(0.15, Math.min(1, p)) : 0.52;
    if (tool === "fine") return 0.72 + clamped * 0.24;
    return 0.68 + clamped * 0.27;
  }

  function drawStrokeSegment(ctx, pattern, tool, x0, y0, cx, cy, x1, y1, p, scale) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    var w = pressureWidth(tool, p) * scale;
    if (tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
      ctx.globalAlpha = 1;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      ctx.restore();
      return;
    }
    var alpha = pressureAlpha(tool, p);
    /* Soft outer graphite tooth pass */
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "#3c4049";
    ctx.globalAlpha = alpha * 0.22;
    ctx.lineWidth = w * 1.24;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    /* Crisp textured #2 graphite core pass */
    ctx.strokeStyle = pattern;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
    ctx.restore();
  }

  function drawStroke(ctx, pattern, stroke, scale, offsetX, offsetY) {
    if (!stroke || !Array.isArray(stroke.pts) || !stroke.pts.length) return;
    var pts = stroke.pts;
    var tool = stroke.t === "f" ? "fine" : stroke.t === "e" ? "eraser" : "pencil";

    if (pts.length === 1) {
      var sx = offsetX + pts[0][0] * scale;
      var sy = offsetY + pts[0][1] * scale;
      var r = (pressureWidth(tool, pts[0][2]) * scale) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.75 * scale, r), 0, Math.PI * 2);
      if (tool === "eraser") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "rgba(0,0,0,1)";
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = pressureAlpha(tool, pts[0][2]);
        ctx.fillStyle = pattern;
      }
      ctx.fill();
      ctx.restore();
      return;
    }

    var x0 = offsetX + pts[0][0] * scale;
    var y0 = offsetY + pts[0][1] * scale;
    var i;
    for (i = 1; i < pts.length; i += 1) {
      var px = offsetX + pts[i][0] * scale;
      var py = offsetY + pts[i][1] * scale;
      var prevX = offsetX + pts[i - 1][0] * scale;
      var prevY = offsetY + pts[i - 1][1] * scale;
      var mx = (prevX + px) / 2;
      var my = (prevY + py) / 2;
      var p = pts[i][2];
      drawStrokeSegment(ctx, pattern, tool, x0, y0, prevX, prevY, mx, my, p, scale);
      x0 = mx;
      y0 = my;
    }
    var last = pts[pts.length - 1];
    drawStrokeSegment(
      ctx,
      pattern,
      tool,
      x0,
      y0,
      x0,
      y0,
      offsetX + last[0] * scale,
      offsetY + last[1] * scale,
      last[2],
      scale
    );
  }

  /* Renders a saved pad object { w, h, strokes } into target rectangle on ctx
     preserving aspect ratio so handwriting never distorts or clips. */
  function renderPadToCtx(ctx, padData, rectX, rectY, rectW, rectH, options) {
    if (!padData || !Array.isArray(padData.strokes) || !padData.strokes.length) return;
    options = options || {};
    var srcW = Number(padData.w) || rectW || 1;
    var srcH = Number(padData.h) || rectH || 1;
    var scale = Math.min(rectW / srcW, rectH / srcH);
    var offsetX = rectX + (options.align === "center" ? (rectW - srcW * scale) / 2 : 0);
    var offsetY = rectY + (options.align === "center" ? (rectH - srcH * scale) / 2 : 0);

    /* Render strokes onto a scratch canvas so eraser (destination-out)
       never punches through the paper background underneath. */
    var dpr = options.dpr || 1;
    var off = document.createElement("canvas");
    off.width = Math.max(1, Math.round(rectW * dpr));
    off.height = Math.max(1, Math.round(rectH * dpr));
    var octx = off.getContext("2d");
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var pattern = getGraphitePattern(octx);
    var i;
    for (i = 0; i < padData.strokes.length; i += 1) {
      drawStroke(octx, pattern, padData.strokes[i], scale, offsetX - rectX, offsetY - rectY);
    }
    ctx.drawImage(off, rectX, rectY, rectW, rectH);
  }

  function applyGrainToElement(el) {
    if (!el) return;
    var url = getPaperGrainDataUrl();
    if (url) {
      el.style.setProperty("--ws-paper-grain", "url(\"" + url + "\")");
    }
  }

  function toolCode(tool) {
    if (tool === "fine") return "f";
    if (tool === "eraser") return "e";
    return "p";
  }

  function createPad(opts) {
    var canvas = opts.canvas;
    var ctx = canvas.getContext("2d");
    var pattern = getGraphitePattern(ctx);
    var getTool = opts.getTool;
    var getPencilOnly = opts.getPencilOnly;
    var onStrokeEnd = opts.onStrokeEnd || function () {};
    var onDrawingState = opts.onDrawingState || function () {};

    var padData = opts.initial && typeof opts.initial === "object"
      ? {
        w: Number(opts.initial.w) || 0,
        h: Number(opts.initial.h) || 0,
        strokes: cloneStrokes(opts.initial.strokes || [])
      }
      : { w: 0, h: 0, strokes: [] };

    var cssW = 0;
    var cssH = 0;
    var dpr = 1;
    var activePointerId = null;
    var currentStroke = null;
    var prevPts = null;
    var lastPoint = null;
    var lastTime = 0;

    function updateTouchAction() {
      canvas.style.touchAction = getPencilOnly() ? "pan-y" : "none";
      canvas.dataset.pencilOnly = getPencilOnly() ? "1" : "0";
      canvas.dataset.tool = getTool();
    }

    function measureAndRedraw() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.round(rect.width);
      var h = Math.round(rect.height);
      if (w <= 0 || h <= 0) return;
      var nextDpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (w !== cssW || h !== cssH || nextDpr !== dpr) {
        cssW = w;
        cssH = h;
        dpr = nextDpr;
        canvas.width = Math.max(1, Math.round(cssW * dpr));
        canvas.height = Math.max(1, Math.round(cssH * dpr));
      }
      if (!padData.w || !padData.h) {
        padData.w = cssW;
        padData.h = cssH;
      }
      redraw();
    }

    function redraw() {
      if (!cssW || !cssH) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      pattern = getGraphitePattern(ctx);
      var srcW = padData.w || cssW;
      var srcH = padData.h || cssH;
      var scale = Math.min(cssW / srcW, cssH / srcH);
      var i;
      for (i = 0; i < padData.strokes.length; i += 1) {
        drawStroke(ctx, pattern, padData.strokes[i], scale, 0, 0);
      }
      if (currentStroke) {
        drawStroke(ctx, pattern, currentStroke, scale, 0, 0);
      }
    }

    function canvasToPadCoords(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var localX = clientX - rect.left;
      var localY = clientY - rect.top;
      if (!padData.w || !padData.h) {
        padData.w = Math.max(1, Math.round(rect.width));
        padData.h = Math.max(1, Math.round(rect.height));
      }
      var scale = Math.min(rect.width / padData.w, rect.height / padData.h) || 1;
      return {
        x: round1(Math.max(0, Math.min(padData.w, localX / scale))),
        y: round1(Math.max(0, Math.min(padData.h, localY / scale)))
      };
    }

    function computePressure(e, x, y, now) {
      if (e.pointerType === "pen" && typeof e.pressure === "number" && e.pressure > 0) {
        return round2(Math.max(0.15, Math.min(1, e.pressure)));
      }
      /* Gentle velocity-based modulation so touch & mouse feel organic too */
      if (lastPoint && now > lastTime) {
        var dist = Math.hypot(x - lastPoint.x, y - lastPoint.y);
        var speed = dist / Math.max(8, now - lastTime);
        var felt = 0.62 - Math.min(0.28, speed * 0.12);
        return round2(Math.max(0.32, Math.min(0.76, felt)));
      }
      return 0.54;
    }

    function onPointerDown(e) {
      if (e.button != null && e.button !== 0 && e.pointerType === "mouse") return;
      if (getPencilOnly() && e.pointerType !== "pen") {
        /* Let finger / palm scroll smoothly */
        return;
      }
      if (activePointerId !== null) return;
      e.preventDefault();
      if (!cssW || !cssH) measureAndRedraw();
      activePointerId = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      prevPts = cloneStrokes(padData.strokes);
      var tool = getTool();
      var coords = canvasToPadCoords(e.clientX, e.clientY);
      var now = performance.now ? performance.now() : Date.now();
      var p = computePressure(e, coords.x, coords.y, now);
      currentStroke = {
        t: toolCode(tool),
        pts: [[coords.x, coords.y, p]]
      };
      lastPoint = coords;
      lastTime = now;
      onDrawingState(true);
      redraw();
    }

    function onPointerMove(e) {
      if (e.pointerId !== activePointerId || !currentStroke) return;
      e.preventDefault();
      var events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : null;
      if (!events || !events.length) events = [e];
      var i;
      var added = false;
      for (i = 0; i < events.length; i += 1) {
        var ev = events[i];
        var coords = canvasToPadCoords(ev.clientX, ev.clientY);
        var now = performance.now ? performance.now() : Date.now();
        if (lastPoint && Math.hypot(coords.x - lastPoint.x, coords.y - lastPoint.y) < 0.7) {
          continue;
        }
        var p = computePressure(ev, coords.x, coords.y, now);
        currentStroke.pts.push([coords.x, coords.y, p]);
        lastPoint = coords;
        lastTime = now;
        added = true;
      }
      if (added) redraw();
    }

    function finishStroke(e) {
      if (e.pointerId !== activePointerId || !currentStroke) return;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      activePointerId = null;
      var finished = currentStroke;
      currentStroke = null;
      lastPoint = null;
      onDrawingState(false);

      var tool = finished.t;
      /* Don't push a pure eraser stroke onto an empty pad */
      if (tool === "e" && !padData.strokes.some(function (s) { return s.t !== "e"; })) {
        prevPts = null;
        redraw();
        return;
      }

      padData.strokes.push(finished);
      var snapshotPrev = { w: padData.w, h: padData.h, strokes: prevPts || [] };
      var snapshotNext = getData();
      prevPts = null;
      redraw();
      onStrokeEnd(snapshotPrev, snapshotNext);
    }

    canvas.addEventListener("pointerdown", onPointerDown, { passive: false });
    canvas.addEventListener("pointermove", onPointerMove, { passive: false });
    canvas.addEventListener("pointerup", finishStroke);
    canvas.addEventListener("pointercancel", finishStroke);
    canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    updateTouchAction();

    var resizeObserver = null;
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(function () {
        measureAndRedraw();
      });
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener("resize", measureAndRedraw);
    }

    function getData() {
      return {
        w: padData.w || cssW || 0,
        h: padData.h || cssH || 0,
        strokes: cloneStrokes(padData.strokes)
      };
    }

    function setData(next) {
      if (next && typeof next === "object") {
        padData = {
          w: Number(next.w) || cssW || 0,
          h: Number(next.h) || cssH || 0,
          strokes: cloneStrokes(next.strokes || [])
        };
      } else {
        padData = { w: cssW || 0, h: cssH || 0, strokes: [] };
      }
      redraw();
    }

    function hasDrawing() {
      return padData.strokes.some(function (s) {
        return s && s.t !== "e" && Array.isArray(s.pts) && s.pts.length > 0;
      });
    }

    function clearWithHistory() {
      if (!padData.strokes.length) return null;
      var prev = getData();
      padData.strokes = [];
      var next = getData();
      redraw();
      onStrokeEnd(prev, next);
      return { prev: prev, next: next };
    }

    function destroy() {
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener("resize", measureAndRedraw);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", finishStroke);
      canvas.removeEventListener("pointercancel", finishStroke);
    }

    /* Defer first measurement until attached to layout */
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(measureAndRedraw);
    }

    return {
      measure: measureAndRedraw,
      redraw: redraw,
      updatePrefs: updateTouchAction,
      getData: getData,
      setData: setData,
      hasDrawing: hasDrawing,
      clear: clearWithHistory,
      destroy: destroy
    };
  }

  root.WorksheetPencil = {
    getPaperGrainDataUrl: getPaperGrainDataUrl,
    getGraphitePattern: getGraphitePattern,
    applyGrainToElement: applyGrainToElement,
    renderPadToCtx: renderPadToCtx,
    createPad: createPad
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
