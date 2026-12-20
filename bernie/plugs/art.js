/* Bold plug and port pictures for Bernie's plug-matching game.
   Shapes, prongs, and pins are drawn large so a 4-year-old can match them. */
(function (root) {
  function encodeSvg(markup) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(markup);
  }

  function wrap(body, bg) {
    return encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">' +
      '<rect x="4" y="4" width="152" height="152" rx="22" fill="' + (bg || "#fffdf5") + '" stroke="#8a5a12" stroke-width="5"/>' +
      body +
      "</svg>"
    );
  }

  var PLUGS = {
    "usb-c": wrap(
      '<rect x="28" y="48" width="104" height="44" rx="22" fill="#e5e7eb" stroke="#111827" stroke-width="6"/>' +
      '<rect x="42" y="60" width="76" height="20" rx="10" fill="#374151"/>' +
      '<rect x="54" y="92" width="52" height="34" rx="6" fill="#9ca3af" stroke="#1f2937" stroke-width="5"/>'
    ),
    "wall-120v": wrap(
      '<rect x="48" y="28" width="64" height="78" rx="10" fill="#f8fafc" stroke="#1f2937" stroke-width="5"/>' +
      '<rect x="62" y="46" width="10" height="28" rx="3" fill="#d1d5db" stroke="#111827" stroke-width="3"/>' +
      '<rect x="88" y="46" width="10" height="28" rx="3" fill="#d1d5db" stroke="#111827" stroke-width="3"/>' +
      '<circle cx="80" cy="88" r="8" fill="#d1d5db" stroke="#111827" stroke-width="3"/>' +
      '<rect x="70" y="106" width="20" height="26" rx="3" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    "usb-b": wrap(
      '<path d="M46 50 H114 V78 L102 98 H58 L46 78 Z" fill="#d1d5db" stroke="#111827" stroke-width="5"/>' +
      '<rect x="62" y="62" width="36" height="22" rx="3" fill="#4b5563"/>' +
      '<rect x="64" y="98" width="32" height="28" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    "usb-a": wrap(
      '<rect x="40" y="58" width="80" height="32" rx="4" fill="#d1d5db" stroke="#111827" stroke-width="5"/>' +
      '<rect x="50" y="68" width="60" height="12" fill="#4b5563"/>' +
      '<rect x="62" y="90" width="36" height="32" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    hdmi: wrap(
      '<path d="M36 58 H124 L112 96 H48 Z" fill="#d1d5db" stroke="#111827" stroke-width="5"/>' +
      '<rect x="54" y="70" width="52" height="14" fill="#4b5563"/>' +
      '<rect x="64" y="96" width="32" height="28" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    ethernet: wrap(
      '<rect x="42" y="48" width="76" height="52" rx="6" fill="#d1d5db" stroke="#111827" stroke-width="5"/>' +
      '<rect x="70" y="40" width="20" height="14" rx="3" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="52" y="62" width="8" height="22" fill="#f59e0b"/>' +
      '<rect x="64" y="62" width="8" height="22" fill="#f59e0b"/>' +
      '<rect x="76" y="62" width="8" height="22" fill="#f59e0b"/>' +
      '<rect x="88" y="62" width="8" height="22" fill="#f59e0b"/>' +
      '<rect x="100" y="62" width="8" height="22" fill="#f59e0b"/>' +
      '<rect x="64" y="100" width="32" height="26" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    headphone: wrap(
      '<rect x="70" y="28" width="20" height="78" rx="8" fill="#d1d5db" stroke="#111827" stroke-width="5"/>' +
      '<rect x="70" y="48" width="20" height="6" fill="#4b5563"/>' +
      '<rect x="70" y="64" width="20" height="6" fill="#4b5563"/>' +
      '<rect x="64" y="106" width="32" height="24" rx="6" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    "dryer-240v": wrap(
      '<rect x="40" y="24" width="80" height="86" rx="12" fill="#f8fafc" stroke="#1f2937" stroke-width="5"/>' +
      '<rect x="54" y="42" width="14" height="34" rx="3" fill="#d1d5db" stroke="#111827" stroke-width="3"/>' +
      '<rect x="92" y="42" width="14" height="34" rx="3" fill="#d1d5db" stroke="#111827" stroke-width="3"/>' +
      '<path d="M68 88 H92 V100 H68 Z" fill="#d1d5db" stroke="#111827" stroke-width="3"/>' +
      '<rect x="70" y="110" width="20" height="24" rx="3" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    "car-12v": wrap(
      '<circle cx="80" cy="70" r="34" fill="#d1d5db" stroke="#111827" stroke-width="5"/>' +
      '<circle cx="80" cy="70" r="16" fill="#4b5563"/>' +
      '<circle cx="80" cy="70" r="6" fill="#f59e0b"/>' +
      '<rect x="66" y="104" width="28" height="26" rx="6" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    barrel: wrap(
      '<rect x="58" y="28" width="44" height="78" rx="10" fill="#d1d5db" stroke="#111827" stroke-width="6"/>' +
      '<rect x="66" y="40" width="28" height="10" fill="#4b5563"/>' +
      '<circle cx="80" cy="72" r="10" fill="#111827"/>' +
      '<circle cx="80" cy="72" r="4" fill="#f8fafc"/>' +
      '<rect x="64" y="106" width="32" height="26" rx="5" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    coax: wrap(
      '<circle cx="80" cy="64" r="36" fill="#e5e7eb" stroke="#111827" stroke-width="6"/>' +
      '<circle cx="80" cy="64" r="24" fill="none" stroke="#6b7280" stroke-width="8"/>' +
      '<circle cx="80" cy="64" r="8" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>' +
      '<rect x="70" y="28" width="20" height="12" rx="2" fill="#9ca3af" stroke="#1f2937" stroke-width="3"/>' +
      '<rect x="64" y="100" width="32" height="28" rx="5" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    ),
    "trailer-4pin": wrap(
      '<circle cx="80" cy="70" r="36" fill="#d1d5db" stroke="#111827" stroke-width="5"/>' +
      '<circle cx="80" cy="52" r="7" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>' +
      '<circle cx="64" cy="78" r="7" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>' +
      '<circle cx="96" cy="78" r="7" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>' +
      '<circle cx="80" cy="90" r="7" fill="#f59e0b" stroke="#92400e" stroke-width="3"/>' +
      '<rect x="66" y="108" width="28" height="22" rx="4" fill="#9ca3af" stroke="#1f2937" stroke-width="4"/>'
    )
  };

  var PORTS = {
    "usb-c": wrap(
      '<rect x="24" y="52" width="112" height="56" rx="28" fill="#1f2937" stroke="#111827" stroke-width="6"/>' +
      '<rect x="40" y="68" width="80" height="24" rx="12" fill="#d1d5db"/>',
      "#e0f2fe"
    ),
    "wall-120v": wrap(
      '<rect x="40" y="28" width="80" height="104" rx="12" fill="#f8fafc" stroke="#1f2937" stroke-width="5"/>' +
      '<rect x="58" y="50" width="12" height="32" rx="3" fill="#111827"/>' +
      '<rect x="90" y="50" width="12" height="32" rx="3" fill="#111827"/>' +
      '<circle cx="80" cy="100" r="10" fill="#111827"/>',
      "#e0f2fe"
    ),
    "usb-b": wrap(
      '<path d="M40 38 H120 V86 L104 118 H56 L40 86 Z" fill="#1f2937" stroke="#111827" stroke-width="6"/>' +
      '<rect x="62" y="62" width="36" height="28" rx="3" fill="#d1d5db"/>',
      "#e0f2fe"
    ),
    "usb-a": wrap(
      '<rect x="34" y="58" width="92" height="40" rx="4" fill="#1f2937" stroke="#111827" stroke-width="5"/>' +
      '<rect x="46" y="70" width="68" height="16" fill="#9ca3af"/>',
      "#e0f2fe"
    ),
    hdmi: wrap(
      '<path d="M30 54 H130 L116 104 H44 Z" fill="#1f2937" stroke="#111827" stroke-width="5"/>' +
      '<rect x="52" y="70" width="56" height="16" fill="#9ca3af"/>',
      "#e0f2fe"
    ),
    ethernet: wrap(
      '<rect x="38" y="46" width="84" height="68" rx="8" fill="#1f2937" stroke="#111827" stroke-width="5"/>' +
      '<rect x="68" y="36" width="24" height="16" rx="3" fill="#4b5563"/>' +
      '<rect x="50" y="70" width="10" height="26" fill="#f59e0b"/>' +
      '<rect x="64" y="70" width="10" height="26" fill="#f59e0b"/>' +
      '<rect x="78" y="70" width="10" height="26" fill="#f59e0b"/>' +
      '<rect x="92" y="70" width="10" height="26" fill="#f59e0b"/>',
      "#e0f2fe"
    ),
    headphone: wrap(
      '<circle cx="80" cy="80" r="28" fill="#1f2937" stroke="#111827" stroke-width="5"/>' +
      '<circle cx="80" cy="80" r="12" fill="#9ca3af"/>',
      "#e0f2fe"
    ),
    "dryer-240v": wrap(
      '<rect x="30" y="22" width="100" height="116" rx="14" fill="#f8fafc" stroke="#1f2937" stroke-width="5"/>' +
      '<rect x="48" y="40" width="18" height="46" rx="4" fill="#111827"/>' +
      '<rect x="94" y="40" width="18" height="46" rx="4" fill="#111827"/>' +
      '<path d="M62 100 H78 V118 H98 V100 H114 V124 H62 Z" fill="#111827"/>',
      "#e0f2fe"
    ),
    "car-12v": wrap(
      '<circle cx="80" cy="80" r="42" fill="#1f2937" stroke="#111827" stroke-width="5"/>' +
      '<circle cx="80" cy="80" r="22" fill="#4b5563"/>' +
      '<circle cx="80" cy="80" r="8" fill="#f59e0b"/>',
      "#e0f2fe"
    ),
    barrel: wrap(
      '<rect x="52" y="36" width="56" height="88" rx="12" fill="#1f2937" stroke="#111827" stroke-width="6"/>' +
      '<circle cx="80" cy="80" r="16" fill="#4b5563"/>' +
      '<circle cx="80" cy="80" r="6" fill="#f8fafc"/>',
      "#e0f2fe"
    ),
    coax: wrap(
      '<circle cx="80" cy="80" r="42" fill="#1f2937" stroke="#111827" stroke-width="6"/>' +
      '<circle cx="80" cy="80" r="28" fill="none" stroke="#d1d5db" stroke-width="8"/>' +
      '<circle cx="80" cy="80" r="9" fill="#f59e0b"/>' +
      '<rect x="70" y="28" width="20" height="14" rx="2" fill="#9ca3af"/>',
      "#e0f2fe"
    ),
    "trailer-4pin": wrap(
      '<circle cx="80" cy="80" r="42" fill="#1f2937" stroke="#111827" stroke-width="5"/>' +
      '<circle cx="80" cy="58" r="8" fill="#f59e0b"/>' +
      '<circle cx="60" cy="88" r="8" fill="#f59e0b"/>' +
      '<circle cx="100" cy="88" r="8" fill="#f59e0b"/>' +
      '<circle cx="80" cy="102" r="8" fill="#f59e0b"/>',
      "#e0f2fe"
    )
  };

  var ITEMS = [
    { id: "usb-c", name: "USB-C", say: "Find the USB-C plug!" },
    { id: "wall-120v", name: "120V Wall Plug", say: "Find the 120V wall plug!" },
    { id: "usb-b", name: "USB-B", say: "Find the USB-B plug!" },
    { id: "usb-a", name: "USB-A", say: "Find the USB-A plug!" },
    { id: "hdmi", name: "HDMI", say: "Find the HDMI plug!" },
    { id: "ethernet", name: "Ethernet", say: "Find the Ethernet plug!" },
    { id: "headphone", name: "Headphone Jack", say: "Find the headphone plug!" },
    { id: "dryer-240v", name: "240V Shop Plug", say: "Find the 240V shop plug!" },
    { id: "car-12v", name: "12V Car Plug", say: "Find the 12V car plug!" },
    { id: "barrel", name: "Barrel Power Plug", say: "Find the barrel power plug!" },
    { id: "coax", name: "Coax TV Plug", say: "Find the coax TV plug!" },
    { id: "trailer-4pin", name: "Trailer 4-Pin Plug", say: "Find the trailer plug!" }
  ];

  ITEMS.forEach(function (item) {
    item.label = item.name;
    item.svg = PLUGS[item.id];
    item.portSvg = PORTS[item.id];
    item.category = "plugs";
  });

  var api = { items: ITEMS, plugs: PLUGS, ports: PORTS };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BerniePlugs = api;
})(typeof window !== "undefined" ? window : global);
