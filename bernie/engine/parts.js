/* Engine part tiles. Inline SVG, no external files. */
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
    block: wrap(
      '<rect x="24" y="40" width="72" height="48" rx="6" fill="#4b5563" stroke="#111827" stroke-width="4"/>' +
      '<circle cx="42" cy="64" r="8" fill="#9ca3af"/>' +
      '<circle cx="60" cy="64" r="8" fill="#9ca3af"/>' +
      '<circle cx="78" cy="64" r="8" fill="#9ca3af"/>'
    ),
    pistons: wrap(
      '<rect x="30" y="24" width="18" height="28" rx="3" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="51" y="24" width="18" height="28" rx="3" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="72" y="24" width="18" height="28" rx="3" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="36" y="52" width="6" height="28" fill="#6b7280"/>' +
      '<rect x="57" y="52" width="6" height="28" fill="#6b7280"/>' +
      '<rect x="78" y="52" width="6" height="28" fill="#6b7280"/>' +
      '<circle cx="39" cy="88" r="8" fill="#4b5563"/>' +
      '<circle cx="60" cy="88" r="8" fill="#4b5563"/>' +
      '<circle cx="81" cy="88" r="8" fill="#4b5563"/>'
    ),
    head: wrap(
      '<rect x="22" y="42" width="76" height="28" rx="6" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>' +
      '<rect x="32" y="30" width="10" height="16" fill="#6b7280"/>' +
      '<rect x="55" y="30" width="10" height="16" fill="#6b7280"/>' +
      '<rect x="78" y="30" width="10" height="16" fill="#6b7280"/>'
    ),
    intake: wrap(
      '<rect x="36" y="28" width="48" height="64" rx="12" fill="#f97316" stroke="#9a3412" stroke-width="4"/>' +
      '<rect x="44" y="40" width="32" height="8" fill="#fdba74"/>' +
      '<rect x="44" y="54" width="32" height="8" fill="#fdba74"/>' +
      '<rect x="44" y="68" width="32" height="8" fill="#fdba74"/>'
    ),
    turbo: wrap(
      '<circle cx="52" cy="62" r="26" fill="#6b7280" stroke="#111827" stroke-width="4"/>' +
      '<circle cx="52" cy="62" r="10" fill="#d1d5db"/>' +
      '<path d="M72 42 C96 38 102 60 84 72" fill="none" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"/>'
    ),
    alternator: wrap(
      '<circle cx="48" cy="60" r="22" fill="#6b7280" stroke="#111827" stroke-width="4"/>' +
      '<circle cx="48" cy="60" r="8" fill="#d1d5db"/>' +
      '<circle cx="84" cy="60" r="14" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<path d="M48 38 Q66 28 84 46" fill="none" stroke="#111827" stroke-width="5"/>'
    ),
    exhaust: wrap(
      '<path d="M24 70 H70 Q92 70 92 50" fill="none" stroke="#6b7280" stroke-width="12" stroke-linecap="round"/>' +
      '<rect x="28" y="36" width="10" height="22" rx="2" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="46" y="36" width="10" height="22" rx="2" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="64" y="36" width="10" height="22" rx="2" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>'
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
