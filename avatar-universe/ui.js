/* Small DOM helpers shared by the four Avatar Universe modes. */
(function (root) {
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function btn(className, text) {
    var node = el("button", className, text);
    node.type = "button";
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function editor(rootNode) {
    var stage = el("div", "au-stage");
    var frame = el("div", "au-frame");
    var art = el("div", "au-art");
    frame.appendChild(art);
    stage.appendChild(frame);
    var mid = el("div", "au-mid");
    var hint = el("p", "au-hint");
    hint.setAttribute("aria-live", "polite");
    var cats = el("div", "au-row");
    var opts = el("div", "au-row");
    var gallery = el("div", "au-gallery");
    var bar = el("div", "au-bar");
    var name = el("input", "au-name");
    name.type = "text";
    name.maxLength = 18;
    name.autocomplete = "off";
    name.autocapitalize = "words";
    name.spellcheck = false;
    name.setAttribute("enterkeyhint", "done");
    name.setAttribute("aria-label", "Name");
    var actions = el("div", "au-actions");
    bar.appendChild(name);
    bar.appendChild(actions);
    mid.appendChild(hint);
    mid.appendChild(cats);
    mid.appendChild(opts);
    mid.appendChild(gallery);
    rootNode.appendChild(stage);
    rootNode.appendChild(mid);
    rootNode.appendChild(bar);
    return {
      stage: stage,
      frame: frame,
      art: art,
      hint: hint,
      cats: cats,
      opts: opts,
      gallery: gallery,
      bar: bar,
      name: name,
      actions: actions
    };
  }

  function fillCats(row, list, current, onPick) {
    clear(row);
    var i;
    for (i = 0; i < list.length; i++) {
      (function (item) {
        var on = item.id === current;
        var b = btn("au-pick au-cat" + (on ? " is-on" : ""), item.label);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.addEventListener("click", function () { onPick(item.id); });
        row.appendChild(b);
      })(list[i]);
    }
  }

  function fillPicks(row, list, isOn, onPick) {
    clear(row);
    var i;
    for (i = 0; i < list.length; i++) {
      (function (item) {
        var on = isOn(item);
        var b = btn("au-pick" + (on ? " is-on" : ""));
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.setAttribute("aria-label", item.label);
        if (item.color) {
          var swatch = el("span", "au-swatch");
          swatch.style.background = item.color;
          swatch.setAttribute("aria-hidden", "true");
          b.appendChild(swatch);
        }
        b.appendChild(el("span", "au-pick-label", item.label));
        b.addEventListener("click", function () { onPick(item); });
        row.appendChild(b);
      })(list[i]);
    }
  }

  function fillCards(gallery, items, selectedId, svgFor, nameFor, onPick, badgeFor) {
    clear(gallery);
    if (!items.length) {
      gallery.appendChild(el("p", "au-empty", "Nothing saved yet."));
      return;
    }
    var i;
    for (i = 0; i < items.length; i++) {
      (function (item) {
        var on = item.id === selectedId;
        var b = btn("au-card" + (on ? " is-on" : ""));
        var label = nameFor(item);
        b.setAttribute("aria-label", label);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        var art = el("span", "au-card-art");
        art.setAttribute("aria-hidden", "true");
        art.innerHTML = svgFor(item);
        b.appendChild(art);
        b.appendChild(el("span", "au-card-name", label));
        if (badgeFor) {
          var badge = badgeFor(item);
          if (badge) b.appendChild(el("span", "au-card-badge", badge));
        }
        b.addEventListener("click", function () { onPick(item); });
        gallery.appendChild(b);
      })(items[i]);
    }
  }

  var jobs = [];

  function fit() {
    var i;
    for (i = 0; i < jobs.length; i++) {
      var job = jobs[i];
      if (!job.stage.clientWidth || !job.stage.clientHeight) continue;
      var w = job.stage.clientWidth;
      var h = job.stage.clientHeight;
      var fw = w;
      var fh = fw / job.ratio;
      if (fh > h) {
        fh = h;
        fw = fh * job.ratio;
      }
      job.frame.style.width = Math.max(1, Math.floor(fw)) + "px";
      job.frame.style.height = Math.max(1, Math.floor(fh)) + "px";
    }
  }

  function watch(stage, frame, ratio) {
    jobs.push({ stage: stage, frame: frame, ratio: ratio });
    fit();
  }

  window.addEventListener("resize", fit);

  root.AUUI = {
    el: el,
    btn: btn,
    clear: clear,
    editor: editor,
    fillCats: fillCats,
    fillPicks: fillPicks,
    fillCards: fillCards,
    watch: watch,
    fit: fit
  };
})(typeof window !== "undefined" ? window : this);
