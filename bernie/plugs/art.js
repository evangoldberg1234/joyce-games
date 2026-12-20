/* Realistic 3D-shaded plug and port illustrations for Bernie's plug-matching game.
   Distinct metallic sleeves, brass/gold pins, recessed cavities, molded boots, and strain reliefs
   so a 4-year-old can unmistakably match each real connector to its port. */
(function (root) {
  function encodeSvg(markup) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(markup);
  }

  var SHARED_DEFS =
    '<linearGradient id="bgP" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fffef9"/><stop offset="1" stop-color="#f7ecd0"/>' +
    "</linearGradient>" +
    '<linearGradient id="bgR" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#e8f6ff"/><stop offset="1" stop-color="#cde6fb"/>' +
    "</linearGradient>" +
    '<linearGradient id="ni" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#f8fafc"/><stop offset="0.32" stop-color="#cbd5e1"/><stop offset="0.72" stop-color="#94a3b8"/><stop offset="1" stop-color="#475569"/>' +
    "</linearGradient>" +
    '<linearGradient id="niH" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#64748b"/><stop offset="0.3" stop-color="#f1f5f9"/><stop offset="0.65" stop-color="#94a3b8"/><stop offset="1" stop-color="#334155"/>' +
    "</linearGradient>" +
    '<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fef08a"/><stop offset="0.4" stop-color="#eab308"/><stop offset="1" stop-color="#854d0e"/>' +
    "</linearGradient>" +
    '<linearGradient id="gdH" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#854d0e"/><stop offset="0.35" stop-color="#fde047"/><stop offset="1" stop-color="#713f12"/>' +
    "</linearGradient>" +
    '<linearGradient id="cu" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#7c2d12"/><stop offset="0.45" stop-color="#fb923c"/><stop offset="1" stop-color="#7c2d12"/>' +
    "</linearGradient>" +
    '<linearGradient id="bt" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#475569"/><stop offset="0.5" stop-color="#272f3a"/><stop offset="1" stop-color="#0f172a"/>' +
    "</linearGradient>" +
    '<linearGradient id="pl" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffffff"/><stop offset="0.7" stop-color="#e8edf2"/><stop offset="1" stop-color="#cbd5e1"/>' +
    "</linearGradient>" +
    '<linearGradient id="cv" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#090d12"/><stop offset="1" stop-color="#252c36"/>' +
    "</linearGradient>" +
    '<linearGradient id="cl" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="rgba(255,255,255,0.82)"/><stop offset="0.55" stop-color="rgba(203,213,225,0.68)"/><stop offset="1" stop-color="rgba(100,116,139,0.75)"/>' +
    "</linearGradient>" +
    '<linearGradient id="bl" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#60a5fa"/><stop offset="1" stop-color="#1d4ed8"/>' +
    "</linearGradient>";

  function wrap(body, isPort) {
    return encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">' +
      "<defs>" + SHARED_DEFS + "</defs>" +
      '<rect x="4" y="4" width="152" height="152" rx="22" fill="url(' + (isPort ? "#bgR" : "#bgP") + ')" stroke="' + (isPort ? "#2b6cb0" : "#8a5a12") + '" stroke-width="5"/>' +
      body +
      "</svg>"
    );
  }

  function cableBoot(x, y, w, h) {
    return (
      '<rect x="' + (x + 6) + '" y="' + (y + h - 4) + '" width="' + (w - 12) + '" height="18" rx="4" fill="url(#bt)" stroke="#0f172a" stroke-width="3"/>' +
      '<line x1="' + (x + 8) + '" y1="' + (y + h + 3) + '" x2="' + (x + w - 8) + '" y2="' + (y + h + 3) + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<line x1="' + (x + 10) + '" y1="' + (y + h + 9) + '" x2="' + (x + w - 10) + '" y2="' + (y + h + 9) + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="url(#bt)" stroke="#0f172a" stroke-width="4"/>' +
      '<line x1="' + (x + 8) + '" y1="' + (y + 6) + '" x2="' + (x + w - 8) + '" y2="' + (y + 6) + '" stroke="rgba(255,255,255,0.2)" stroke-width="3" stroke-linecap="round"/>'
    );
  }

  var PLUGS = {
    "usb-c": wrap(
      '<ellipse cx="80" cy="136" rx="34" ry="6" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(54, 92, 52, 34) +
      '<rect x="26" y="42" width="108" height="48" rx="24" fill="url(#ni)" stroke="#1e293b" stroke-width="5"/>' +
      '<rect x="34" y="50" width="92" height="32" rx="16" fill="url(#cv)" stroke="#475569" stroke-width="2"/>' +
      '<rect x="44" y="63" width="72" height="6" rx="3" fill="#e2e8f0"/>' +
      '<line x1="48" y1="66" x2="112" y2="66" stroke="#eab308" stroke-width="2.5" stroke-dasharray="4 3"/>' +
      '<path d="M40 46 H120" stroke="rgba(255,255,255,0.75)" stroke-width="3" stroke-linecap="round"/>',
      false
    ),
    "wall-120v": wrap(
      '<ellipse cx="80" cy="138" rx="34" ry="6" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(64, 108, 32, 22) +
      '<rect x="42" y="46" width="76" height="64" rx="16" fill="url(#pl)" stroke="#334155" stroke-width="4.5"/>' +
      '<rect x="52" y="66" width="56" height="10" rx="4" fill="#cbd5e1" opacity="0.6"/>' +
      // Left tall neutral blade & right hot blade in brushed brass
      '<rect x="56" y="20" width="11" height="34" rx="2.5" fill="url(#gdH)" stroke="#451a03" stroke-width="2.6"/>' +
      '<circle cx="61.5" cy="30" r="2.2" fill="#451a03"/>' +
      '<rect x="93" y="20" width="11" height="34" rx="2.5" fill="url(#gdH)" stroke="#451a03" stroke-width="2.6"/>' +
      '<circle cx="98.5" cy="30" r="2.2" fill="#451a03"/>' +
      // U-shaped ground pin
      '<path d="M72 82 A8 8 0 0 1 88 82 V98 H72 Z" fill="url(#niH)" stroke="#1e293b" stroke-width="2.8"/>' +
      '<rect x="77" y="88" width="6" height="8" rx="2" fill="#334155"/>',
      false
    ),
    "usb-b": wrap(
      '<ellipse cx="80" cy="136" rx="32" ry="6" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(56, 98, 48, 28) +
      '<path d="M44 40 H116 V76 L100 98 H60 L44 76 Z" fill="url(#ni)" stroke="#1e293b" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M52 48 H108 V73 L96 89 H64 L52 73 Z" fill="url(#cv)" stroke="#475569" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="64" y="60" width="32" height="16" rx="3" fill="#e2e8f0" stroke="#64748b" stroke-width="1.8"/>' +
      '<circle cx="71" cy="68" r="2.6" fill="url(#gd)"/><circle cx="89" cy="68" r="2.6" fill="url(#gd)"/>' +
      '<rect x="67" y="54" width="6" height="5" fill="url(#gd)"/><rect x="87" y="54" width="6" height="5" fill="url(#gd)"/>',
      false
    ),
    "usb-a": wrap(
      '<ellipse cx="80" cy="136" rx="34" ry="6" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(52, 92, 56, 34) +
      '<rect x="34" y="48" width="92" height="44" rx="5" fill="url(#ni)" stroke="#1e293b" stroke-width="5"/>' +
      '<rect x="42" y="56" width="76" height="28" rx="2" fill="url(#cv)" stroke="#475569" stroke-width="2"/>' +
      '<rect x="44" y="57" width="72" height="12" rx="2" fill="url(#bl)"/>' +
      '<rect x="52" y="66" width="7" height="5" fill="url(#gd)"/>' +
      '<rect x="67" y="66" width="7" height="5" fill="url(#gd)"/>' +
      '<rect x="86" y="66" width="7" height="5" fill="url(#gd)"/>' +
      '<rect x="101" y="66" width="7" height="5" fill="url(#gd)"/>' +
      '<rect x="52" y="50" width="14" height="5" fill="#1e293b"/>' +
      '<rect x="94" y="50" width="14" height="5" fill="#1e293b"/>',
      false
    ),
    hdmi: wrap(
      '<ellipse cx="80" cy="136" rx="34" ry="6" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(52, 96, 56, 30) +
      '<path d="M26 48 H134 V74 L118 96 H42 L26 74 Z" fill="url(#gd)" stroke="#451a03" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M35 55 H125 V71 L113 87 H47 L35 71 Z" fill="url(#cv)" stroke="#713f12" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="47" y="65" width="66" height="10" rx="2" fill="#1f2937" stroke="#eab308" stroke-width="2"/>' +
      '<line x1="52" y1="70" x2="108" y2="70" stroke="#fde047" stroke-width="2.5" stroke-dasharray="3 3"/>',
      false
    ),
    ethernet: wrap(
      '<ellipse cx="80" cy="136" rx="34" ry="6" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(56, 100, 48, 26) +
      // Clear locking latch tab at top
      '<path d="M64 26 H96 L92 48 H68 Z" fill="url(#cl)" stroke="#475569" stroke-width="3.2" stroke-linejoin="round"/>' +
      // Translucent RJ45 plug housing with color wire stripes inside
      '<rect x="38" y="46" width="84" height="54" rx="7" fill="url(#cl)" stroke="#334155" stroke-width="4.5"/>' +
      '<rect x="49" y="76" width="6" height="18" fill="#fb923c" opacity="0.75"/>' +
      '<rect x="59" y="76" width="6" height="18" fill="#22c55e" opacity="0.75"/>' +
      '<rect x="69" y="76" width="6" height="18" fill="#3b82f6" opacity="0.75"/>' +
      '<rect x="79" y="76" width="6" height="18" fill="#a16207" opacity="0.75"/>' +
      '<rect x="89" y="76" width="6" height="18" fill="#f97316" opacity="0.75"/>' +
      '<rect x="99" y="76" width="6" height="18" fill="#16a34a" opacity="0.75"/>' +
      // 8 gleaming gold contact fingers
      '<rect x="46" y="51" width="6" height="22" rx="1.5" fill="url(#gd)" stroke="#713f12" stroke-width="0.9"/>' +
      '<rect x="55" y="51" width="6" height="22" rx="1.5" fill="url(#gd)" stroke="#713f12" stroke-width="0.9"/>' +
      '<rect x="64" y="51" width="6" height="22" rx="1.5" fill="url(#gd)" stroke="#713f12" stroke-width="0.9"/>' +
      '<rect x="73" y="51" width="6" height="22" rx="1.5" fill="url(#gd)" stroke="#713f12" stroke-width="0.9"/>' +
      '<rect x="82" y="51" width="6" height="22" rx="1.5" fill="url(#gd)" stroke="#713f12" stroke-width="0.9"/>' +
      '<rect x="91" y="51" width="6" height="22" rx="1.5" fill="url(#gd)" stroke="#713f12" stroke-width="0.9"/>' +
      '<rect x="100" y="51" width="6" height="22" rx="1.5" fill="url(#gd)" stroke="#713f12" stroke-width="0.9"/>' +
      '<rect x="109" y="51" width="6" height="22" rx="1.5" fill="url(#gd)" stroke="#713f12" stroke-width="0.9"/>',
      false
    ),
    headphone: wrap(
      '<ellipse cx="80" cy="138" rx="28" ry="5" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(60, 102, 40, 26) +
      // Knurled metallic collar
      '<rect x="65" y="88" width="30" height="16" rx="3" fill="url(#niH)" stroke="#1e293b" stroke-width="3"/>' +
      // 3.5mm TRS shaft + tapered tip + black insulator rings
      '<rect x="71" y="34" width="18" height="54" rx="2" fill="url(#niH)" stroke="#1e293b" stroke-width="3"/>' +
      '<path d="M71 35 L76 19 Q80 14 84 19 L89 35 Z" fill="url(#niH)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<rect x="70.5" y="36" width="19" height="5" fill="#0f172a"/>' +
      '<rect x="70.5" y="56" width="19" height="5" fill="#0f172a"/>',
      false
    ),
    "dryer-240v": wrap(
      '<ellipse cx="80" cy="138" rx="38" ry="6" fill="rgba(15,23,42,0.18)"/>' +
      cableBoot(62, 112, 36, 18) +
      '<rect x="34" y="34" width="92" height="80" rx="18" fill="url(#bt)" stroke="#0f172a" stroke-width="4.5"/>' +
      '<rect x="44" y="20" width="18" height="36" rx="3" fill="url(#gdH)" stroke="#451a03" stroke-width="2.8"/>' +
      '<rect x="98" y="20" width="18" height="36" rx="3" fill="url(#gdH)" stroke="#451a03" stroke-width="2.8"/>' +
      // Heavy L-shaped neutral/ground blade
      '<path d="M66 64 H79 V84 H96 V97 H66 Z" fill="url(#gdH)" stroke="#451a03" stroke-width="2.8" stroke-linejoin="round"/>',
      false
    ),
    "car-12v": wrap(
      '<ellipse cx="80" cy="138" rx="34" ry="6" fill="rgba(15,23,42,0.18)"/>' +
      cableBoot(58, 108, 44, 22) +
      '<rect x="52" y="42" width="56" height="68" rx="16" fill="url(#bt)" stroke="#0f172a" stroke-width="4.5"/>' +
      // Spring retention clips on sides
      '<path d="M52 58 Q36 72 52 88" fill="none" stroke="url(#ni)" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M108 58 Q124 72 108 88" fill="none" stroke="url(#ni)" stroke-width="6" stroke-linecap="round"/>' +
      // Red collar accent + gleaming brass tip
      '<rect x="58" y="40" width="44" height="10" rx="4" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>' +
      '<rect x="71" y="22" width="18" height="20" rx="6" fill="url(#gdH)" stroke="#451a03" stroke-width="2.8"/>',
      false
    ),
    barrel: wrap(
      '<ellipse cx="80" cy="136" rx="32" ry="6" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(56, 102, 48, 24) +
      '<rect x="54" y="34" width="52" height="68" rx="14" fill="url(#niH)" stroke="#1e293b" stroke-width="4.5"/>' +
      '<ellipse cx="80" cy="36" rx="26" ry="12" fill="url(#ni)" stroke="#1e293b" stroke-width="3.5"/>' +
      '<ellipse cx="80" cy="36" rx="16" ry="7.5" fill="#fde047" stroke="#713f12" stroke-width="2"/>' +
      '<ellipse cx="80" cy="36" rx="9" ry="4.5" fill="url(#cv)"/>' +
      '<rect x="54" y="54" width="52" height="7" fill="#0f172a"/>',
      false
    ),
    coax: wrap(
      '<ellipse cx="80" cy="136" rx="34" ry="6" fill="rgba(15,23,42,0.16)"/>' +
      cableBoot(58, 102, 44, 24) +
      // Hex knurled threaded F-connector nut
      '<polygon points="48,48 64,40 96,40 112,48 112,86 96,96 64,96 48,86" fill="url(#niH)" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="80" cy="68" r="24" fill="url(#cv)" stroke="#475569" stroke-width="3"/>' +
      '<circle cx="80" cy="68" r="14" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>' +
      '<circle cx="80" cy="68" r="5.5" fill="url(#cu)" stroke="#7c2d12" stroke-width="2"/>' +
      '<rect x="75" y="18" width="10" height="26" rx="3" fill="url(#cu)" stroke="#7c2d12" stroke-width="2.2"/>',
      false
    ),
    "trailer-4pin": wrap(
      '<ellipse cx="80" cy="136" rx="36" ry="6" fill="rgba(15,23,42,0.18)"/>' +
      cableBoot(58, 106, 44, 22) +
      '<circle cx="80" cy="68" r="40" fill="url(#bt)" stroke="#0f172a" stroke-width="4.5"/>' +
      '<circle cx="80" cy="68" r="32" fill="#1e293b" stroke="#475569" stroke-width="2.5"/>' +
      '<rect x="74" y="25" width="12" height="10" rx="3" fill="#475569" stroke="#0f172a" stroke-width="2"/>' +
      // 4 rugged round brass pins
      '<circle cx="80" cy="48" r="8" fill="url(#gd)" stroke="#451a03" stroke-width="2.8"/>' +
      '<circle cx="58" cy="74" r="8" fill="url(#gd)" stroke="#451a03" stroke-width="2.8"/>' +
      '<circle cx="102" cy="74" r="8" fill="url(#gd)" stroke="#451a03" stroke-width="2.8"/>' +
      '<circle cx="80" cy="89" r="8" fill="url(#gd)" stroke="#451a03" stroke-width="2.8"/>',
      false
    )
  };

  var PORTS = {
    "usb-c": wrap(
      '<rect x="20" y="48" width="120" height="64" rx="32" fill="url(#ni)" stroke="#1e293b" stroke-width="5"/>' +
      '<rect x="30" y="58" width="100" height="44" rx="22" fill="url(#cv)" stroke="#475569" stroke-width="2.5"/>' +
      '<rect x="44" y="76" width="72" height="8" rx="4" fill="#cbd5e1"/>' +
      '<line x1="48" y1="80" x2="112" y2="80" stroke="#eab308" stroke-width="3" stroke-dasharray="4 3"/>',
      true
    ),
    "wall-120v": wrap(
      // Realistic Decora wall plate with top/bottom screws
      '<rect x="34" y="18" width="92" height="124" rx="14" fill="url(#pl)" stroke="#64748b" stroke-width="4.5"/>' +
      '<circle cx="80" cy="30" r="4" fill="url(#ni)" stroke="#475569" stroke-width="1.5"/>' +
      '<circle cx="80" cy="130" r="4" fill="url(#ni)" stroke="#475569" stroke-width="1.5"/>' +
      '<rect x="46" y="40" width="68" height="80" rx="14" fill="#f8fafc" stroke="#94a3b8" stroke-width="3"/>' +
      '<rect x="57" y="52" width="11" height="32" rx="2" fill="url(#cv)"/>' +
      '<rect x="92" y="52" width="11" height="30" rx="2" fill="url(#cv)"/>' +
      '<path d="M70 98 A10 10 0 0 1 90 98 V112 H70 Z" fill="url(#cv)"/>',
      true
    ),
    "usb-b": wrap(
      '<path d="M36 32 H124 V88 L104 124 H56 L36 88 Z" fill="url(#ni)" stroke="#1e293b" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M46 42 H114 V84 L98 114 H62 L46 84 Z" fill="url(#cv)" stroke="#475569" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="64" y="64" width="32" height="24" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>' +
      '<circle cx="72" cy="76" r="3" fill="#eab308"/><circle cx="88" cy="76" r="3" fill="#eab308"/>',
      true
    ),
    "usb-a": wrap(
      '<rect x="26" y="50" width="108" height="60" rx="6" fill="url(#ni)" stroke="#1e293b" stroke-width="5"/>' +
      '<rect x="36" y="60" width="88" height="40" rx="2" fill="url(#cv)" stroke="#475569" stroke-width="2.5"/>' +
      '<rect x="40" y="62" width="80" height="15" rx="2" fill="url(#bl)"/>' +
      '<rect x="49" y="75" width="9" height="5" fill="url(#gd)"/>' +
      '<rect x="66" y="75" width="9" height="5" fill="url(#gd)"/>' +
      '<rect x="85" y="75" width="9" height="5" fill="url(#gd)"/>' +
      '<rect x="102" y="75" width="9" height="5" fill="url(#gd)"/>',
      true
    ),
    hdmi: wrap(
      '<path d="M22 50 H138 V82 L120 112 H40 L22 82 Z" fill="url(#ni)" stroke="#1e293b" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M32 58 H128 V78 L114 102 H46 L32 78 Z" fill="url(#cv)" stroke="#475569" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="46" y="73" width="68" height="12" rx="2" fill="#1e293b" stroke="#eab308" stroke-width="2.2"/>' +
      '<line x1="52" y1="79" x2="108" y2="79" stroke="#fde047" stroke-width="2.5" stroke-dasharray="3 3"/>',
      true
    ),
    ethernet: wrap(
      '<rect x="32" y="42" width="96" height="80" rx="8" fill="url(#ni)" stroke="#1e293b" stroke-width="5"/>' +
      '<path d="M62 30 H98 V46 H118 V112 H42 V46 H62 Z" fill="url(#cv)" stroke="#475569" stroke-width="2.5" stroke-linejoin="round"/>' +
      // 8 diagonal spring gold pins inside jack
      '<line x1="50" y1="108" x2="50" y2="76" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="58.5" y1="108" x2="58.5" y2="76" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="67" y1="108" x2="67" y2="76" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="75.5" y1="108" x2="75.5" y2="76" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="84" y1="108" x2="84" y2="76" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="92.5" y1="108" x2="92.5" y2="76" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="101" y1="108" x2="101" y2="76" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="109.5" y1="108" x2="109.5" y2="76" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>',
      true
    ),
    headphone: wrap(
      '<circle cx="80" cy="80" r="38" fill="url(#ni)" stroke="#1e293b" stroke-width="5"/>' +
      '<circle cx="80" cy="80" r="24" fill="url(#niH)" stroke="#334155" stroke-width="3"/>' +
      '<circle cx="80" cy="80" r="15" fill="url(#cv)" stroke="#0f172a" stroke-width="2.5"/>',
      true
    ),
    "dryer-240v": wrap(
      '<rect x="26" y="18" width="108" height="124" rx="16" fill="url(#bt)" stroke="#0f172a" stroke-width="5"/>' +
      '<circle cx="80" cy="80" r="46" fill="#334155" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="50" y="42" width="16" height="36" rx="3" fill="url(#cv)"/>' +
      '<rect x="94" y="42" width="16" height="36" rx="3" fill="url(#cv)"/>' +
      '<path d="M62 92 H76 V110 H96 V122 H62 Z" fill="url(#cv)"/>',
      true
    ),
    "car-12v": wrap(
      '<circle cx="80" cy="80" r="46" fill="url(#ni)" stroke="#1e293b" stroke-width="5"/>' +
      '<circle cx="80" cy="80" r="34" fill="url(#cv)" stroke="#475569" stroke-width="3"/>' +
      '<circle cx="80" cy="80" r="22" fill="#1e293b" stroke="#64748b" stroke-width="2"/>' +
      '<circle cx="80" cy="80" r="9" fill="url(#gd)" stroke="#713f12" stroke-width="2.5"/>',
      true
    ),
    barrel: wrap(
      '<polygon points="44,58 62,36 98,36 116,58 116,102 98,124 62,124 44,102" fill="url(#ni)" stroke="#1e293b" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="80" cy="80" r="25" fill="url(#cv)" stroke="#475569" stroke-width="3"/>' +
      '<circle cx="80" cy="80" r="9" fill="url(#gd)" stroke="#713f12" stroke-width="2"/>',
      true
    ),
    coax: wrap(
      '<polygon points="40,56 60,34 100,34 120,56 120,104 100,126 60,126 40,104" fill="url(#ni)" stroke="#1e293b" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="80" cy="80" r="32" fill="url(#niH)" stroke="#334155" stroke-width="3"/>' +
      '<circle cx="80" cy="80" r="22" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>' +
      '<circle cx="80" cy="80" r="9" fill="url(#cv)" stroke="#b45309" stroke-width="3"/>',
      true
    ),
    "trailer-4pin": wrap(
      '<circle cx="80" cy="80" r="46" fill="url(#bt)" stroke="#0f172a" stroke-width="5"/>' +
      '<circle cx="80" cy="80" r="35" fill="#1e293b" stroke="#475569" stroke-width="3"/>' +
      '<rect x="73" y="34" width="14" height="10" rx="2" fill="url(#cv)"/>' +
      '<circle cx="80" cy="58" r="9" fill="url(#cv)" stroke="#eab308" stroke-width="3"/>' +
      '<circle cx="56" cy="86" r="9" fill="url(#cv)" stroke="#eab308" stroke-width="3"/>' +
      '<circle cx="104" cy="86" r="9" fill="url(#cv)" stroke="#eab308" stroke-width="3"/>' +
      '<circle cx="80" cy="103" r="9" fill="url(#cv)" stroke="#eab308" stroke-width="3"/>',
      true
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
