/* Shaded realistic excavator part tiles. Inline SVG, zero external files. */
(function (root) {
  function encodeSvg(markup) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(markup);
  }
  function wrap(body, defs) {
    return encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      "<defs>" +
      '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffef9"/><stop offset="1" stop-color="#f7ecd0"/></linearGradient>' +
      '<linearGradient id="yl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd54a"/><stop offset="0.52" stop-color="#f2b016"/><stop offset="1" stop-color="#c47f0a"/></linearGradient>' +
      '<linearGradient id="dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5563"/><stop offset="0.55" stop-color="#282f37"/><stop offset="1" stop-color="#14181e"/></linearGradient>' +
      '<linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5e9f0"/><stop offset="0.45" stop-color="#9aa3af"/><stop offset="1" stop-color="#4b5563"/></linearGradient>' +
      '<linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7f3ff"/><stop offset="0.5" stop-color="#6cc2f0"/><stop offset="1" stop-color="#2b6cb0"/></linearGradient>' +
      (defs || "") +
      "</defs>" +
      '<rect x="3" y="3" width="114" height="114" rx="18" fill="url(#bg)" stroke="#c78a14" stroke-width="3.5"/>' +
      body +
      "</svg>"
    );
  }

  var ART = {
    tracks: wrap(
      '<ellipse cx="60" cy="83" rx="45" ry="7" fill="rgba(25,18,8,0.16)"/>' +
      '<rect x="13" y="42" width="94" height="38" rx="19" fill="url(#dk)" stroke="#111827" stroke-width="3"/>' +
      '<rect x="18" y="47" width="84" height="28" rx="14" fill="#1b1f25"/>' +
      '<rect x="28" y="54" width="64" height="14" rx="5" fill="url(#st)" stroke="#111827" stroke-width="2"/>' +
      '<circle cx="31" cy="61" r="10.5" fill="url(#yl)" stroke="#111827" stroke-width="2.5"/>' +
      '<circle cx="31" cy="61" r="4.5" fill="#2c3138"/>' +
      '<circle cx="89" cy="61" r="10.5" fill="url(#st)" stroke="#111827" stroke-width="2.5"/>' +
      '<circle cx="89" cy="61" r="4" fill="#2c3138"/>' +
      '<circle cx="48" cy="70" r="4.5" fill="#d1d5db" stroke="#111827" stroke-width="1.5"/>' +
      '<circle cx="60" cy="70" r="4.5" fill="#d1d5db" stroke="#111827" stroke-width="1.5"/>' +
      '<circle cx="72" cy="70" r="4.5" fill="#d1d5db" stroke="#111827" stroke-width="1.5"/>' +
      '<rect x="22" y="38" width="9" height="5" rx="1" fill="#374151"/><rect x="38" y="38" width="9" height="5" rx="1" fill="#374151"/>' +
      '<rect x="54" y="38" width="9" height="5" rx="1" fill="#374151"/><rect x="70" y="38" width="9" height="5" rx="1" fill="#374151"/>' +
      '<rect x="86" y="38" width="9" height="5" rx="1" fill="#374151"/>' +
      '<rect x="22" y="79" width="9" height="5" rx="1" fill="#374151"/><rect x="38" y="79" width="9" height="5" rx="1" fill="#374151"/>' +
      '<rect x="54" y="79" width="9" height="5" rx="1" fill="#374151"/><rect x="70" y="79" width="9" height="5" rx="1" fill="#374151"/>' +
      '<rect x="86" y="79" width="9" height="5" rx="1" fill="#374151"/>'
    ),
    cab: wrap(
      '<ellipse cx="60" cy="94" rx="34" ry="6" fill="rgba(25,18,8,0.16)"/>' +
      '<path d="M26 88 V34 Q26 24 38 24 H76 Q84 24 88 34 L95 62 V88 Z" fill="url(#yl)" stroke="#7c4706" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M35 32 H73 L82 60 H35 Z" fill="url(#gl)" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M40 36 L54 36 L44 56 H38 Z" fill="rgba(255,255,255,0.45)"/>' +
      '<line x1="56" y1="32" x2="56" y2="60" stroke="#1e293b" stroke-width="3.5"/>' +
      '<rect x="44" y="69" width="12" height="4" rx="2" fill="#1f2937"/>' +
      '<rect x="26" y="80" width="69" height="10" rx="3" fill="url(#dk)"/>' +
      '<rect x="44" y="17" width="10" height="8" rx="3" fill="#ff9f1c" stroke="#92400e" stroke-width="1.5"/>'
    ),
    counterweight: wrap(
      '<ellipse cx="60" cy="88" rx="40" ry="6" fill="rgba(25,18,8,0.16)"/>' +
      '<rect x="19" y="34" width="82" height="50" rx="14" fill="url(#dk)" stroke="#111827" stroke-width="3.5"/>' +
      '<path d="M22 44 Q22 36 33 36 H87 Q98 36 98 44 V50 H22 Z" fill="url(#yl)"/>' +
      '<rect x="26" y="66" width="68" height="10" rx="2" fill="#f5bc1a"/>' +
      '<path d="M32 66 L26 76 H34 L40 66 Z M48 66 L42 76 H50 L56 66 Z M64 66 L58 76 H66 L72 66 Z M80 66 L74 76 H82 L88 66 Z" fill="#1f2937"/>' +
      '<rect x="24" y="53" width="10" height="10" rx="2" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/>' +
      '<rect x="86" y="53" width="10" height="10" rx="2" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/>'
    ),
    boom: wrap(
      '<path d="M20 88 L56 38 Q66 26 84 26 L102 30 L100 42 L82 40 Q72 40 64 50 L36 92 Z" fill="url(#yl)" stroke="#7c4706" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M26 72 L52 38" stroke="url(#st)" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M26 72 L40 53" stroke="#282f37" stroke-width="10" stroke-linecap="round"/>' +
      '<circle cx="26" cy="86" r="8" fill="url(#dk)" stroke="#111827" stroke-width="2"/><circle cx="26" cy="86" r="3.5" fill="#d9a04a"/>' +
      '<circle cx="98" cy="36" r="6.5" fill="url(#dk)" stroke="#111827" stroke-width="2"/><circle cx="98" cy="36" r="2.8" fill="#d9a04a"/>'
    ),
    stick: wrap(
      '<path d="M36 22 L52 20 L84 94 L72 98 Z" fill="url(#yl)" stroke="#7c4706" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M56 32 L78 82" stroke="url(#st)" stroke-width="6.5" stroke-linecap="round"/>' +
      '<path d="M56 32 L68 58" stroke="#282f37" stroke-width="9.5" stroke-linecap="round"/>' +
      '<circle cx="44" cy="24" r="7.5" fill="url(#dk)" stroke="#111827" stroke-width="2"/><circle cx="44" cy="24" r="3.2" fill="#d9a04a"/>' +
      '<circle cx="78" cy="94" r="6.5" fill="url(#dk)" stroke="#111827" stroke-width="2"/><circle cx="78" cy="94" r="2.8" fill="#d9a04a"/>'
    ),
    bucket: wrap(
      '<ellipse cx="60" cy="94" rx="36" ry="6" fill="rgba(25,18,8,0.16)"/>' +
      '<path d="M32 30 H64 Q82 30 92 54 Q96 76 74 84 H26 L36 68 Q62 72 68 54 L60 44 H32 Z" fill="url(#dk)" stroke="#111827" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M34 32 H62 Q78 32 86 52" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="3" stroke-linecap="round"/>' +
      '<polygon points="28,84 18,93 34,90" fill="url(#st)" stroke="#111827" stroke-width="1.5"/>' +
      '<polygon points="44,84 36,95 50,90" fill="url(#st)" stroke="#111827" stroke-width="1.5"/>' +
      '<polygon points="60,84 54,95 66,90" fill="url(#st)" stroke="#111827" stroke-width="1.5"/>' +
      '<circle cx="46" cy="37" r="5" fill="#d9a04a" stroke="#111827" stroke-width="2"/>'
    )
  };

  var PARTS = [
    { id: "tracks", name: "Tracks", svg: ART.tracks },
    { id: "cab", name: "Cab", svg: ART.cab },
    { id: "counterweight", name: "Counterweight", svg: ART.counterweight },
    { id: "boom", name: "Boom", svg: ART.boom },
    { id: "stick", name: "Stick", svg: ART.stick },
    { id: "bucket", name: "Bucket", svg: ART.bucket }
  ];
  var api = { parts: PARTS, art: ART };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BernieExcavatorParts = api;
})(typeof window !== "undefined" ? window : global);
