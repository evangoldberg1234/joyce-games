/* Shaded realistic engine part tiles. Inline SVG, zero external files. */
(function (root) {
  function encodeSvg(markup) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(markup);
  }
  function wrap(body, defs) {
    return encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      "<defs>" +
      '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffef9"/><stop offset="1" stop-color="#f7ecd0"/></linearGradient>' +
      '<linearGradient id="ir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b7280"/><stop offset="0.5" stop-color="#3f4650"/><stop offset="1" stop-color="#1f242b"/></linearGradient>' +
      '<linearGradient id="al" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="0.45" stop-color="#b6c0cc"/><stop offset="1" stop-color="#5d6673"/></linearGradient>' +
      '<linearGradient id="rd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ef4444"/><stop offset="0.55" stop-color="#b91c1c"/><stop offset="1" stop-color="#7f1d1d"/></linearGradient>' +
      '<linearGradient id="or" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a3412"/><stop offset="0.5" stop-color="#fb923c"/><stop offset="1" stop-color="#9a3412"/></linearGradient>' +
      '<linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d69e2e"/><stop offset="0.5" stop-color="#92602a"/><stop offset="1" stop-color="#4a311e"/></linearGradient>' +
      (defs || "") +
      "</defs>" +
      '<rect x="3" y="3" width="114" height="114" rx="18" fill="url(#bg)" stroke="#c78a14" stroke-width="3.5"/>' +
      body +
      "</svg>"
    );
  }

  var ART = {
    block: wrap(
      '<ellipse cx="60" cy="95" rx="42" ry="6" fill="rgba(25,18,8,0.16)"/>' +
      '<rect x="20" y="32" width="80" height="52" rx="7" fill="url(#ir)" stroke="#111827" stroke-width="3.2"/>' +
      '<rect x="20" y="76" width="80" height="16" rx="5" fill="#1f2937" stroke="#111827" stroke-width="2.5"/>' +
      '<circle cx="38" cy="54" r="9" fill="#d9a04a" stroke="#111827" stroke-width="2"/>' +
      '<circle cx="60" cy="54" r="9" fill="#d9a04a" stroke="#111827" stroke-width="2"/>' +
      '<circle cx="82" cy="54" r="9" fill="#d9a04a" stroke="#111827" stroke-width="2"/>' +
      '<rect x="26" y="38" width="68" height="4" rx="2" fill="rgba(255,255,255,0.2)"/>' +
      '<rect x="26" y="68" width="68" height="3" rx="1.5" fill="rgba(0,0,0,0.35)"/>'
    ),
    pistons: wrap(
      '<rect x="24" y="24" width="22" height="28" rx="4" fill="url(#al)" stroke="#1f2937" stroke-width="2.8"/>' +
      '<rect x="49" y="18" width="22" height="28" rx="4" fill="url(#al)" stroke="#1f2937" stroke-width="2.8"/>' +
      '<rect x="74" y="24" width="22" height="28" rx="4" fill="url(#al)" stroke="#1f2937" stroke-width="2.8"/>' +
      '<path d="M25 32 H45 M25 38 H45 M50 26 H70 M50 32 H70 M75 32 H95 M75 38 H95" stroke="#374151" stroke-width="2"/>' +
      '<rect x="31" y="52" width="8" height="32" rx="2" fill="url(#ir)" stroke="#111827" stroke-width="1.8"/>' +
      '<rect x="56" y="46" width="8" height="36" rx="2" fill="url(#ir)" stroke="#111827" stroke-width="1.8"/>' +
      '<rect x="81" y="52" width="8" height="32" rx="2" fill="url(#ir)" stroke="#111827" stroke-width="1.8"/>' +
      '<circle cx="35" cy="88" r="9" fill="url(#ir)" stroke="#111827" stroke-width="2.4"/><circle cx="35" cy="88" r="4" fill="#d1d5db"/>' +
      '<circle cx="60" cy="88" r="9" fill="url(#ir)" stroke="#111827" stroke-width="2.4"/><circle cx="60" cy="88" r="4" fill="#d1d5db"/>' +
      '<circle cx="85" cy="88" r="9" fill="url(#ir)" stroke="#111827" stroke-width="2.4"/><circle cx="85" cy="88" r="4" fill="#d1d5db"/>'
    ),
    head: wrap(
      '<ellipse cx="60" cy="88" rx="44" ry="6" fill="rgba(25,18,8,0.16)"/>' +
      '<rect x="18" y="52" width="84" height="30" rx="5" fill="url(#al)" stroke="#1e293b" stroke-width="3"/>' +
      '<rect x="22" y="34" width="76" height="22" rx="7" fill="url(#rd)" stroke="#450a0a" stroke-width="3"/>' +
      '<rect x="28" y="42" width="64" height="4" rx="2" fill="#f1f5f9"/>' +
      '<rect x="31" y="25" width="9" height="12" rx="3" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.8"/>' +
      '<rect x="49" y="25" width="9" height="12" rx="3" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.8"/>' +
      '<rect x="67" y="25" width="9" height="12" rx="3" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.8"/>' +
      '<rect x="85" y="27" width="11" height="9" rx="3" fill="url(#al)" stroke="#1f2937" stroke-width="1.6"/>'
    ),
    intake: wrap(
      '<ellipse cx="60" cy="96" rx="30" ry="6" fill="rgba(25,18,8,0.16)"/>' +
      '<rect x="46" y="18" width="28" height="14" rx="3" fill="url(#al)" stroke="#1f2937" stroke-width="2.5"/>' +
      '<path d="M44 32 H76 L88 90 H32 Z" fill="url(#or)" stroke="#7c2d12" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M48 34 L40 88 M54 34 L50 88 M60 34 V88 M66 34 L70 88 M72 34 L80 88" stroke="#7c2d12" stroke-width="2.2" opacity="0.65"/>' +
      '<rect x="30" y="88" width="60" height="8" rx="4" fill="url(#al)" stroke="#1f2937" stroke-width="2.2"/>'
    ),
    turbo: wrap(
      '<ellipse cx="60" cy="92" rx="38" ry="6" fill="rgba(25,18,8,0.16)"/>' +
      '<path d="M62 34 C96 26 106 60 80 78 L98 86 L86 94 L66 80" fill="url(#br)" stroke="#2c1c12" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<circle cx="48" cy="58" r="28" fill="url(#al)" stroke="#1e293b" stroke-width="3.2"/>' +
      '<circle cx="48" cy="58" r="15" fill="#1e293b"/>' +
      '<circle cx="48" cy="58" r="5" fill="#f1f5f9"/>' +
      '<path d="M48 45 L51 56 M60 52 L51 58 M58 66 L49 60 M46 71 L47 61 M36 63 L46 58 M38 50 L47 56" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round"/>' +
      '<rect x="44" y="20" width="12" height="14" rx="3" fill="url(#al)" stroke="#1e293b" stroke-width="2.4"/>'
    ),
    alternator: wrap(
      '<ellipse cx="60" cy="90" rx="38" ry="6" fill="rgba(25,18,8,0.16)"/>' +
      '<path d="M44 40 Q68 28 90 48 L90 74 Q68 88 44 78 Z" fill="none" stroke="#181b1f" stroke-width="6.5" stroke-linejoin="round"/>' +
      '<circle cx="44" cy="60" r="23" fill="url(#al)" stroke="#1e293b" stroke-width="3.2"/>' +
      '<circle cx="44" cy="60" r="14" fill="#c87137" stroke="#1e293b" stroke-width="2"/>' +
      '<circle cx="44" cy="60" r="7" fill="url(#ir)"/>' +
      '<circle cx="88" cy="60" r="14" fill="url(#al)" stroke="#1e293b" stroke-width="3"/><circle cx="88" cy="60" r="5" fill="#1e293b"/>'
    ),
    exhaust: wrap(
      '<rect x="18" y="30" width="84" height="12" rx="3" fill="url(#ir)" stroke="#111827" stroke-width="2.6"/>' +
      '<path d="M28 42 C28 66 56 68 86 68" fill="none" stroke="url(#br)" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M48 42 C48 64 66 68 86 68" fill="none" stroke="url(#al)" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M68 42 C68 62 76 68 86 68" fill="none" stroke="url(#br)" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M84 68 H96 Q104 68 104 80 V92" fill="none" stroke="url(#ir)" stroke-width="11" stroke-linecap="round"/>'
    )
  };

  var PARTS = [
    { id: "block", name: "Engine Block", svg: ART.block },
    { id: "pistons", name: "Pistons", svg: ART.pistons },
    { id: "head", name: "Cylinder Head", svg: ART.head },
    { id: "intake", name: "Air Filter", svg: ART.intake },
    { id: "turbo", name: "Turbocharger", svg: ART.turbo },
    { id: "alternator", name: "Alternator", svg: ART.alternator },
    { id: "exhaust", name: "Exhaust", svg: ART.exhaust }
  ];
  var api = { parts: PARTS, art: ART };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BernieEngineParts = api;
})(typeof window !== "undefined" ? window : global);
