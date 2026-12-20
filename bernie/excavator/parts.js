/* Excavator part tiles. Inline SVG, no external files. */
(function (root) {
  function encodeSvg(markup) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(markup);
  }
  function wrap(body) {
    return encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      '<rect x="3" y="3" width="114" height="114" rx="18" fill="#fffdf5" stroke="#e0b034" stroke-width="4"/>' +
      body + "</svg>"
    );
  }
  var ART = {
    tracks: wrap(
      '<rect x="18" y="48" width="84" height="28" rx="14" fill="#374151" stroke="#111827" stroke-width="4"/>' +
      '<circle cx="34" cy="62" r="8" fill="#9ca3af"/>' +
      '<circle cx="60" cy="62" r="8" fill="#9ca3af"/>' +
      '<circle cx="86" cy="62" r="8" fill="#9ca3af"/>'
    ),
    cab: wrap(
      '<rect x="32" y="34" width="56" height="52" rx="8" fill="#f59e0b" stroke="#92400e" stroke-width="4"/>' +
      '<rect x="40" y="42" width="40" height="24" rx="4" fill="#7dd3fc" stroke="#0369a1" stroke-width="3"/>'
    ),
    counterweight: wrap(
      '<rect x="28" y="40" width="64" height="44" rx="8" fill="#4b5563" stroke="#111827" stroke-width="4"/>' +
      '<rect x="36" y="50" width="48" height="8" fill="#9ca3af"/>' +
      '<rect x="36" y="66" width="48" height="8" fill="#9ca3af"/>'
    ),
    boom: wrap(
      '<path d="M28 88 L78 28" stroke="#f59e0b" stroke-width="16" stroke-linecap="round"/>' +
      '<circle cx="28" cy="88" r="8" fill="#92400e"/>' +
      '<circle cx="78" cy="28" r="8" fill="#92400e"/>'
    ),
    stick: wrap(
      '<path d="M34 30 L86 86" stroke="#d97706" stroke-width="14" stroke-linecap="round"/>' +
      '<circle cx="34" cy="30" r="8" fill="#92400e"/>' +
      '<circle cx="86" cy="86" r="8" fill="#92400e"/>'
    ),
    bucket: wrap(
      '<path d="M28 40 H78 L92 78 H40 Z" fill="#6b7280" stroke="#111827" stroke-width="4"/>' +
      '<path d="M40 78 L46 92 M56 78 L60 94 M72 78 L74 92" stroke="#111827" stroke-width="4"/>'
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
