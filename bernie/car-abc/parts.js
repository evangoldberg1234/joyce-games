/* Concrete car and shop part pictures for Bernie's ABC Find game.
   Inline SVG only. Zero external URLs. */
(function (root) {
  function encodeSvg(markup) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(markup);
  }

  function wrap(body) {
    return encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      '<rect x="3" y="3" width="114" height="114" rx="18" fill="#fffdf5" stroke="#e0b034" stroke-width="4"/>' +
      body +
      "</svg>"
    );
  }

  var ART = {
    alternator: wrap(
      '<rect x="28" y="38" width="64" height="48" rx="10" fill="#6b7280" stroke="#1f2937" stroke-width="4"/>' +
      '<circle cx="60" cy="62" r="16" fill="#d1d5db" stroke="#111827" stroke-width="3"/>' +
      '<circle cx="60" cy="62" r="6" fill="#374151"/>' +
      '<rect x="86" y="52" width="14" height="20" rx="3" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>' +
      '<rect x="40" y="28" width="12" height="14" rx="2" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="68" y="28" width="12" height="14" rx="2" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>'
    ),
    battery: wrap(
      '<rect x="24" y="36" width="72" height="52" rx="8" fill="#1f2937" stroke="#111827" stroke-width="4"/>' +
      '<rect x="34" y="26" width="16" height="14" rx="3" fill="#ef4444" stroke="#7f1d1d" stroke-width="3"/>' +
      '<rect x="70" y="26" width="16" height="14" rx="3" fill="#3b82f6" stroke="#1e3a8a" stroke-width="3"/>' +
      '<text x="42" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="#fef3c7">+</text>' +
      '<text x="78" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="#dbeafe">−</text>'
    ),
    clutch: wrap(
      '<circle cx="60" cy="60" r="34" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>' +
      '<circle cx="60" cy="60" r="18" fill="#e5e7eb" stroke="#374151" stroke-width="3"/>' +
      '<circle cx="60" cy="60" r="7" fill="#4b5563"/>' +
      '<rect x="56" y="22" width="8" height="16" fill="#6b7280"/>' +
      '<rect x="56" y="82" width="8" height="16" fill="#6b7280"/>' +
      '<rect x="22" y="56" width="16" height="8" fill="#6b7280"/>' +
      '<rect x="82" y="56" width="16" height="8" fill="#6b7280"/>'
    ),
    "drive-shaft": wrap(
      '<rect x="18" y="52" width="84" height="16" rx="8" fill="#6b7280" stroke="#111827" stroke-width="4"/>' +
      '<circle cx="28" cy="60" r="14" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>' +
      '<circle cx="92" cy="60" r="14" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>' +
      '<circle cx="28" cy="60" r="5" fill="#374151"/>' +
      '<circle cx="92" cy="60" r="5" fill="#374151"/>'
    ),
    engine: wrap(
      '<rect x="26" y="40" width="68" height="46" rx="6" fill="#4b5563" stroke="#111827" stroke-width="4"/>' +
      '<rect x="34" y="28" width="14" height="16" rx="3" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="53" y="24" width="14" height="20" rx="3" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="72" y="28" width="14" height="16" rx="3" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="22" y="58" width="12" height="18" rx="3" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>' +
      '<circle cx="48" cy="64" r="6" fill="#d1d5db"/>' +
      '<circle cx="72" cy="64" r="6" fill="#d1d5db"/>'
    ),
    filter: wrap(
      '<rect x="38" y="28" width="44" height="68" rx="10" fill="#f97316" stroke="#9a3412" stroke-width="4"/>' +
      '<rect x="44" y="38" width="32" height="8" rx="2" fill="#fdba74"/>' +
      '<rect x="44" y="52" width="32" height="8" rx="2" fill="#fdba74"/>' +
      '<rect x="44" y="66" width="32" height="8" rx="2" fill="#fdba74"/>' +
      '<rect x="50" y="20" width="20" height="12" rx="3" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>'
    ),
    "gas-tank": wrap(
      '<rect x="18" y="42" width="84" height="40" rx="18" fill="#dc2626" stroke="#7f1d1d" stroke-width="4"/>' +
      '<rect x="48" y="26" width="24" height="18" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<circle cx="60" cy="35" r="5" fill="#374151"/>' +
      '<rect x="28" y="54" width="18" height="16" rx="3" fill="#fecaca"/>' +
      '<path d="M86 50 h16 v10 h-10 v16" fill="none" stroke="#7f1d1d" stroke-width="4" stroke-linecap="round"/>'
    ),
    hood: wrap(
      '<path d="M18 78 L30 38 H90 L102 78 Z" fill="#2563eb" stroke="#1e3a8a" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M34 46 H86 L80 70 H40 Z" fill="#93c5fd"/>' +
      '<rect x="52" y="72" width="16" height="8" rx="2" fill="#1e3a8a"/>'
    ),
    intercooler: wrap(
      '<rect x="22" y="34" width="76" height="52" rx="6" fill="#94a3b8" stroke="#1e293b" stroke-width="4"/>' +
      '<rect x="30" y="42" width="60" height="6" fill="#e2e8f0"/>' +
      '<rect x="30" y="54" width="60" height="6" fill="#e2e8f0"/>' +
      '<rect x="30" y="66" width="60" height="6" fill="#e2e8f0"/>' +
      '<rect x="14" y="52" width="12" height="16" rx="3" fill="#64748b" stroke="#1e293b" stroke-width="3"/>' +
      '<rect x="94" y="52" width="12" height="16" rx="3" fill="#64748b" stroke="#1e293b" stroke-width="3"/>'
    ),
    jack: wrap(
      '<rect x="22" y="86" width="76" height="12" rx="3" fill="#374151" stroke="#111827" stroke-width="3"/>' +
      '<path d="M34 86 L60 46 L86 86" fill="none" stroke="#f59e0b" stroke-width="8" stroke-linejoin="round"/>' +
      '<rect x="50" y="28" width="20" height="20" rx="3" fill="#6b7280" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="70" y="34" width="22" height="8" rx="2" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<circle cx="60" cy="66" r="6" fill="#92400e"/>'
    ),
    key: wrap(
      '<circle cx="40" cy="60" r="18" fill="#fbbf24" stroke="#92400e" stroke-width="4"/>' +
      '<circle cx="40" cy="60" r="7" fill="#fff7ed" stroke="#92400e" stroke-width="3"/>' +
      '<rect x="54" y="54" width="42" height="12" rx="3" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>' +
      '<rect x="78" y="66" width="8" height="12" fill="#d97706"/>' +
      '<rect x="90" y="66" width="8" height="16" fill="#d97706"/>'
    ),
    "lug-nut": wrap(
      '<polygon points="60,22 90,38 90,82 60,98 30,82 30,38" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>' +
      '<circle cx="60" cy="60" r="16" fill="#e5e7eb" stroke="#374151" stroke-width="3"/>' +
      '<circle cx="60" cy="60" r="7" fill="#4b5563"/>'
    ),
    muffler: wrap(
      '<rect x="28" y="42" width="64" height="36" rx="18" fill="#6b7280" stroke="#111827" stroke-width="4"/>' +
      '<rect x="14" y="54" width="18" height="12" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="88" y="54" width="18" height="12" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<ellipse cx="60" cy="60" rx="10" ry="8" fill="#d1d5db"/>'
    ),
    "nut-bolt": wrap(
      '<polygon points="40,28 58,28 66,42 58,56 40,56 32,42" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="44" y="54" width="12" height="40" rx="2" fill="#6b7280" stroke="#1f2937" stroke-width="3"/>' +
      '<polygon points="78,48 96,48 104,62 96,76 78,76 70,62" fill="#d1d5db" stroke="#1f2937" stroke-width="3"/>'
    ),
    "oil-can": wrap(
      '<rect x="34" y="40" width="44" height="52" rx="8" fill="#eab308" stroke="#854d0e" stroke-width="4"/>' +
      '<path d="M78 50 L102 38 L102 50 L78 62 Z" fill="#ca8a04" stroke="#854d0e" stroke-width="3"/>' +
      '<rect x="46" y="28" width="20" height="14" rx="3" fill="#a16207"/>' +
      '<circle cx="56" cy="66" r="8" fill="#fef08a"/>'
    ),
    piston: wrap(
      '<rect x="34" y="18" width="52" height="40" rx="6" fill="#e5e7eb" stroke="#1f2937" stroke-width="4"/>' +
      '<rect x="40" y="26" width="40" height="6" fill="#6b7280"/>' +
      '<rect x="40" y="38" width="40" height="6" fill="#6b7280"/>' +
      '<rect x="52" y="58" width="16" height="26" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<circle cx="60" cy="94" r="14" fill="#6b7280" stroke="#1f2937" stroke-width="4"/>' +
      '<circle cx="60" cy="94" r="5" fill="#d1d5db"/>'
    ),
    "quarter-panel": wrap(
      '<path d="M22 78 C22 40 50 28 78 34 C98 38 104 58 98 78 Z" fill="#2563eb" stroke="#1e3a8a" stroke-width="4"/>' +
      '<circle cx="78" cy="78" r="16" fill="#111827"/>' +
      '<circle cx="78" cy="78" r="8" fill="#9ca3af"/>' +
      '<path d="M30 50 H62" stroke="#93c5fd" stroke-width="5" stroke-linecap="round"/>'
    ),
    radiator: wrap(
      '<rect x="26" y="28" width="68" height="64" rx="6" fill="#64748b" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="34" y="36" width="8" height="48" fill="#cbd5e1"/>' +
      '<rect x="48" y="36" width="8" height="48" fill="#cbd5e1"/>' +
      '<rect x="62" y="36" width="8" height="48" fill="#cbd5e1"/>' +
      '<rect x="76" y="36" width="8" height="48" fill="#cbd5e1"/>' +
      '<rect x="50" y="18" width="20" height="12" rx="3" fill="#94a3b8" stroke="#0f172a" stroke-width="3"/>'
    ),
    "steering-wheel": wrap(
      '<circle cx="60" cy="60" r="34" fill="none" stroke="#1f2937" stroke-width="10"/>' +
      '<circle cx="60" cy="60" r="12" fill="#374151" stroke="#111827" stroke-width="3"/>' +
      '<rect x="56" y="28" width="8" height="24" fill="#1f2937"/>' +
      '<rect x="32" y="56" width="24" height="8" fill="#1f2937"/>' +
      '<rect x="64" y="56" width="24" height="8" fill="#1f2937"/>'
    ),
    tire: wrap(
      '<circle cx="60" cy="60" r="38" fill="#1f2937" stroke="#111827" stroke-width="4"/>' +
      '<circle cx="60" cy="60" r="22" fill="#9ca3af" stroke="#374151" stroke-width="4"/>' +
      '<circle cx="60" cy="60" r="8" fill="#4b5563"/>' +
      '<circle cx="60" cy="42" r="3" fill="#e5e7eb"/>' +
      '<circle cx="76" cy="54" r="3" fill="#e5e7eb"/>' +
      '<circle cx="70" cy="74" r="3" fill="#e5e7eb"/>' +
      '<circle cx="50" cy="74" r="3" fill="#e5e7eb"/>' +
      '<circle cx="44" cy="54" r="3" fill="#e5e7eb"/>'
    ),
    turbo: wrap(
      '<circle cx="52" cy="62" r="28" fill="#6b7280" stroke="#111827" stroke-width="4"/>' +
      '<circle cx="52" cy="62" r="12" fill="#d1d5db" stroke="#374151" stroke-width="3"/>' +
      '<path d="M74 40 C98 36 104 58 86 70" fill="none" stroke="#f59e0b" stroke-width="10" stroke-linecap="round"/>' +
      '<rect x="78" y="66" width="22" height="12" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>'
    ),
    "u-joint": wrap(
      '<rect x="22" y="50" width="28" height="20" rx="4" fill="#6b7280" stroke="#111827" stroke-width="3"/>' +
      '<rect x="70" y="50" width="28" height="20" rx="4" fill="#6b7280" stroke="#111827" stroke-width="3"/>' +
      '<rect x="46" y="34" width="28" height="52" rx="6" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>' +
      '<circle cx="60" cy="60" r="8" fill="#374151"/>'
    ),
    valve: wrap(
      '<rect x="54" y="22" width="12" height="50" rx="3" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<ellipse cx="60" cy="82" rx="26" ry="12" fill="#6b7280" stroke="#111827" stroke-width="4"/>' +
      '<rect x="46" y="18" width="28" height="10" rx="3" fill="#4b5563"/>'
    ),
    wrench: wrap(
      '<path d="M34 86 L70 50" stroke="#6b7280" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M62 28 A18 18 0 1 1 86 52 L74 50 L70 38 Z" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<circle cx="32" cy="90" r="10" fill="#4b5563" stroke="#111827" stroke-width="3"/>'
    ),
    "x-pipe": wrap(
      '<path d="M28 32 L92 88" stroke="#6b7280" stroke-width="14" stroke-linecap="round"/>' +
      '<path d="M92 32 L28 88" stroke="#9ca3af" stroke-width="14" stroke-linecap="round"/>' +
      '<circle cx="60" cy="60" r="10" fill="#374151" stroke="#111827" stroke-width="3"/>'
    ),
    yoke: wrap(
      '<path d="M30 86 V50 C30 30 90 30 90 50 V86" fill="none" stroke="#6b7280" stroke-width="12" stroke-linecap="round"/>' +
      '<circle cx="30" cy="90" r="10" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<circle cx="90" cy="90" r="10" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="52" y="28" width="16" height="18" rx="3" fill="#4b5563"/>'
    ),
    "zip-tie": wrap(
      '<rect x="22" y="54" width="76" height="12" rx="4" fill="#f8fafc" stroke="#334155" stroke-width="3"/>' +
      '<rect x="70" y="42" width="22" height="36" rx="4" fill="#e2e8f0" stroke="#334155" stroke-width="3"/>' +
      '<rect x="76" y="52" width="10" height="16" rx="2" fill="#64748b"/>' +
      '<path d="M22 60 H18" stroke="#334155" stroke-width="4"/>'
    )
  };

  var ITEMS = [
    { id: "alternator", letter: "A", name: "Alternator", say: "Find A — Alternator!" },
    { id: "battery", letter: "B", name: "Battery", say: "Find B — Battery!" },
    { id: "clutch", letter: "C", name: "Clutch", say: "Find C — Clutch!" },
    { id: "drive-shaft", letter: "D", name: "Drive Shaft", say: "Find D — Drive Shaft!" },
    { id: "engine", letter: "E", name: "Engine", say: "Find E — Engine!" },
    { id: "filter", letter: "F", name: "Filter", say: "Find F — Filter!" },
    { id: "gas-tank", letter: "G", name: "Gas Tank", say: "Find G — Gas Tank!" },
    { id: "hood", letter: "H", name: "Hood", say: "Find H — Hood!" },
    { id: "intercooler", letter: "I", name: "Intercooler", say: "Find I — Intercooler!" },
    { id: "jack", letter: "J", name: "Jack", say: "Find J — Jack!" },
    { id: "key", letter: "K", name: "Key", say: "Find K — Key!" },
    { id: "lug-nut", letter: "L", name: "Lug Nut", say: "Find L — Lug Nut!" },
    { id: "muffler", letter: "M", name: "Muffler", say: "Find M — Muffler!" },
    { id: "nut-bolt", letter: "N", name: "Nut and Bolt", say: "Find N — Nut and Bolt!" },
    { id: "oil-can", letter: "O", name: "Oil Can", say: "Find O — Oil Can!" },
    { id: "piston", letter: "P", name: "Piston", say: "Find P — Piston!" },
    { id: "quarter-panel", letter: "Q", name: "Quarter Panel", say: "Find Q — Quarter Panel!" },
    { id: "radiator", letter: "R", name: "Radiator", say: "Find R — Radiator!" },
    { id: "steering-wheel", letter: "S", name: "Steering Wheel", say: "Find S — Steering Wheel!" },
    { id: "tire", letter: "T", name: "Tire", say: "Find T — Tire!" },
    { id: "u-joint", letter: "U", name: "U-Joint", say: "Find U — U-Joint!" },
    { id: "valve", letter: "V", name: "Valve", say: "Find V — Valve!" },
    { id: "wrench", letter: "W", name: "Wrench", say: "Find W — Wrench!" },
    { id: "x-pipe", letter: "X", name: "X-Pipe", say: "Find X — X-Pipe!" },
    { id: "yoke", letter: "Y", name: "Yoke", say: "Find Y — Yoke!" },
    { id: "zip-tie", letter: "Z", name: "Zip Tie", say: "Find Z — Zip Tie!" },
    { id: "turbo", letter: "", name: "Turbo", say: "Find the Turbo!" }
  ];

  ITEMS.forEach(function (item) {
    item.label = item.name;
    item.svg = ART[item.id];
    item.category = "car-abc";
  });

  var api = { items: ITEMS, art: ART };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BernieCarAbc = api;
})(typeof window !== "undefined" ? window : global);
