/* Realistic shaded car and shop part illustrations for Bernie's ABC Find game.
   Inline SVG only with gradients, highlights, shadows, and textures. Zero external URLs. */
(function (root) {
  function encodeSvg(markup) {
    return "data:image/svg+xml;utf8," + encodeURIComponent(markup);
  }

  var SHARED_DEFS =
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fffef9"/><stop offset="1" stop-color="#f7ecd0"/>' +
    "</linearGradient>" +
    '<linearGradient id="st" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#f1f5f9"/><stop offset="0.45" stop-color="#a8b2be"/><stop offset="1" stop-color="#4b5563"/>' +
    "</linearGradient>" +
    '<linearGradient id="ir" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#6b7280"/><stop offset="0.5" stop-color="#3c434d"/><stop offset="1" stop-color="#191e24"/>' +
    "</linearGradient>" +
    '<linearGradient id="rb" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#434850"/><stop offset="0.55" stop-color="#20242a"/><stop offset="1" stop-color="#0f1216"/>' +
    "</linearGradient>" +
    '<linearGradient id="rd" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#f87171"/><stop offset="0.42" stop-color="#dc2626"/><stop offset="1" stop-color="#7f1d1d"/>' +
    "</linearGradient>" +
    '<linearGradient id="bl" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#60a5fa"/><stop offset="0.48" stop-color="#2563eb"/><stop offset="1" stop-color="#1e3a8a"/>' +
    "</linearGradient>" +
    '<linearGradient id="yl" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fde047"/><stop offset="0.5" stop-color="#eab308"/><stop offset="1" stop-color="#854d0e"/>' +
    "</linearGradient>" +
    '<linearGradient id="or" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#9a3412"/><stop offset="0.5" stop-color="#fb923c"/><stop offset="1" stop-color="#7c2d12"/>' +
    "</linearGradient>" +
    '<linearGradient id="br" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#d69e2e"/><stop offset="0.5" stop-color="#92602a"/><stop offset="1" stop-color="#4a311e"/>' +
    "</linearGradient>" +
    '<linearGradient id="ny" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/>' +
    "</linearGradient>" +
    '<radialGradient id="gl" cx="38%" cy="32%" r="68%">' +
      '<stop offset="0" stop-color="#f8fafc"/><stop offset="0.5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#475569"/>' +
    "</radialGradient>";

  function wrap(body, extraDefs) {
    return encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
      "<defs>" + SHARED_DEFS + (extraDefs || "") + "</defs>" +
      '<rect x="3" y="3" width="114" height="114" rx="18" fill="url(#bg)" stroke="#c78a14" stroke-width="3.5"/>' +
      body +
      "</svg>"
    );
  }

  var ART = {
    alternator: wrap(
      '<ellipse cx="58" cy="94" rx="38" ry="6" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="34" y="25" width="12" height="16" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2.4"/>' +
      '<rect x="64" y="25" width="12" height="16" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2.4"/>' +
      '<circle cx="40" cy="31" r="2.8" fill="#1e293b"/><circle cx="70" cy="31" r="2.8" fill="#1e293b"/>' +
      '<rect x="24" y="38" width="60" height="48" rx="14" fill="url(#st)" stroke="#1e293b" stroke-width="3"/>' +
      '<rect x="36" y="45" width="10" height="34" rx="3" fill="#c87137" stroke="#451a03" stroke-width="1.2"/>' +
      '<rect x="52" y="45" width="10" height="34" rx="3" fill="#c87137" stroke="#451a03" stroke-width="1.2"/>' +
      '<rect x="68" y="45" width="8" height="34" rx="3" fill="#c87137" stroke="#451a03" stroke-width="1.2"/>' +
      '<ellipse cx="54" cy="62" rx="17" ry="17" fill="url(#gl)" stroke="#1e293b" stroke-width="2.5"/>' +
      '<circle cx="54" cy="62" r="6" fill="url(#ir)"/>' +
      '<rect x="83" y="49" width="16" height="26" rx="4" fill="url(#ir)" stroke="#0f172a" stroke-width="2.5"/>' +
      '<line x1="87" y1="53" x2="95" y2="53" stroke="#94a3b8" stroke-width="2"/>' +
      '<line x1="87" y1="60" x2="95" y2="60" stroke="#94a3b8" stroke-width="2"/>' +
      '<line x1="87" y1="67" x2="95" y2="67" stroke="#94a3b8" stroke-width="2"/>'
    ),
    battery: wrap(
      '<ellipse cx="60" cy="95" rx="40" ry="6" fill="rgba(20,14,6,0.18)"/>' +
      '<rect x="28" y="24" width="18" height="14" rx="3" fill="url(#rd)" stroke="#450a0a" stroke-width="2.4"/>' +
      '<rect x="74" y="24" width="18" height="14" rx="3" fill="url(#bl)" stroke="#1e3a8a" stroke-width="2.4"/>' +
      '<circle cx="37" cy="24" r="4" fill="url(#st)" stroke="#1e293b" stroke-width="1.5"/>' +
      '<circle cx="83" cy="24" r="4" fill="url(#st)" stroke="#1e293b" stroke-width="1.5"/>' +
      '<rect x="19" y="34" width="82" height="58" rx="8" fill="url(#rb)" stroke="#0f172a" stroke-width="3.2"/>' +
      '<rect x="19" y="34" width="82" height="13" rx="6" fill="#334155" stroke="#0f172a" stroke-width="2.4"/>' +
      '<rect x="27" y="54" width="66" height="28" rx="4" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>' +
      '<rect x="44" y="58" width="32" height="6" rx="2" fill="#facc15"/>' +
      '<rect x="48" y="68" width="24" height="5" rx="2" fill="#94a3b8"/>' +
      '<text x="36" y="75" text-anchor="middle" font-size="22" font-weight="900" fill="#fca5a5">+</text>' +
      '<text x="84" y="75" text-anchor="middle" font-size="22" font-weight="900" fill="#93c5fd">−</text>'
    ),
    clutch: wrap(
      '<ellipse cx="60" cy="97" rx="34" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<circle cx="60" cy="60" r="36" fill="url(#ir)" stroke="#0f172a" stroke-width="3.2"/>' +
      '<circle cx="60" cy="60" r="31" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="6 4"/>' +
      '<circle cx="60" cy="60" r="24" fill="url(#st)" stroke="#1e293b" stroke-width="2.5"/>' +
      '<rect x="55" y="39" width="10" height="8" rx="2" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>' +
      '<rect x="55" y="73" width="10" height="8" rx="2" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>' +
      '<rect x="39" y="55" width="8" height="10" rx="2" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>' +
      '<rect x="73" y="55" width="8" height="10" rx="2" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>' +
      '<circle cx="60" cy="60" r="10" fill="url(#ir)" stroke="#0f172a" stroke-width="2"/>' +
      '<circle cx="60" cy="60" r="5" fill="#111827"/>'
    ),
    "drive-shaft": wrap(
      '<ellipse cx="60" cy="86" rx="44" ry="5" fill="rgba(20,14,6,0.14)"/>' +
      '<rect x="18" y="50" width="84" height="20" rx="7" fill="url(#st)" stroke="#1e293b" stroke-width="2.8"/>' +
      '<line x1="28" y1="54" x2="92" y2="54" stroke="rgba(255,255,255,0.65)" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M16 44 H32 V76 H16 Q10 60 16 44 Z" fill="url(#ir)" stroke="#0f172a" stroke-width="2.5"/>' +
      '<path d="M88 44 H104 Q110 60 104 76 H88 Z" fill="url(#ir)" stroke="#0f172a" stroke-width="2.5"/>' +
      '<circle cx="26" cy="60" r="6" fill="url(#st)" stroke="#0f172a" stroke-width="2"/>' +
      '<circle cx="94" cy="60" r="6" fill="url(#st)" stroke="#0f172a" stroke-width="2"/>'
    ),
    engine: wrap(
      '<ellipse cx="60" cy="94" rx="42" ry="6" fill="rgba(20,14,6,0.18)"/>' +
      '<rect x="24" y="42" width="72" height="40" rx="6" fill="url(#ir)" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="28" y="76" width="64" height="14" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="2.4"/>' +
      '<rect x="26" y="26" width="68" height="18" rx="6" fill="url(#rd)" stroke="#450a0a" stroke-width="2.8"/>' +
      '<rect x="33" y="33" width="54" height="3.5" rx="1.5" fill="#f1f5f9"/>' +
      '<rect x="34" y="19" width="8" height="8" rx="2" fill="url(#bl)" stroke="#1e3a8a" stroke-width="1.5"/>' +
      '<rect x="56" y="19" width="8" height="8" rx="2" fill="url(#bl)" stroke="#1e3a8a" stroke-width="1.5"/>' +
      '<rect x="78" y="19" width="8" height="8" rx="2" fill="url(#bl)" stroke="#1e3a8a" stroke-width="1.5"/>' +
      '<circle cx="38" cy="62" r="10" fill="url(#st)" stroke="#0f172a" stroke-width="2.4"/><circle cx="38" cy="62" r="4" fill="#1f2937"/>' +
      '<circle cx="76" cy="62" r="7" fill="url(#st)" stroke="#0f172a" stroke-width="2"/>' +
      '<path d="M38 52 L76 55 L76 69 L38 72 Z" fill="none" stroke="#111827" stroke-width="4" stroke-linejoin="round"/>'
    ),
    filter: wrap(
      '<ellipse cx="60" cy="96" rx="28" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="44" y="18" width="32" height="14" rx="4" fill="url(#st)" stroke="#1e293b" stroke-width="2.5"/>' +
      '<path d="M41 32 H79 L90 90 H30 Z" fill="url(#or)" stroke="#7c2d12" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M47 34 L38 88 M53 34 L49 88 M60 34 V88 M67 34 L71 88 M73 34 L82 88" stroke="#7c2d12" stroke-width="2.4" opacity="0.65"/>' +
      '<rect x="28" y="88" width="64" height="8" rx="4" fill="url(#st)" stroke="#1e293b" stroke-width="2.2"/>'
    ),
    "gas-tank": wrap(
      '<ellipse cx="60" cy="91" rx="44" ry="6" fill="rgba(20,14,6,0.18)"/>' +
      '<path d="M84 44 C98 44 102 32 94 24" fill="none" stroke="url(#st)" stroke-width="8" stroke-linecap="round"/>' +
      '<rect x="86" y="18" width="16" height="9" rx="3" fill="url(#ir)" stroke="#0f172a" stroke-width="2"/>' +
      '<rect x="16" y="40" width="88" height="46" rx="18" fill="url(#rd)" stroke="#450a0a" stroke-width="3.2"/>' +
      '<line x1="28" y1="50" x2="92" y2="50" stroke="rgba(255,255,255,0.45)" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="34" y="40" width="8" height="46" fill="url(#ir)" opacity="0.8"/>' +
      '<rect x="78" y="40" width="8" height="46" fill="url(#ir)" opacity="0.8"/>' +
      '<line x1="48" y1="62" x2="72" y2="62" stroke="#7f1d1d" stroke-width="3.5" stroke-linecap="round"/>' +
      '<line x1="48" y1="71" x2="72" y2="71" stroke="#7f1d1d" stroke-width="3.5" stroke-linecap="round"/>'
    ),
    hood: wrap(
      '<ellipse cx="60" cy="89" rx="44" ry="6" fill="rgba(20,14,6,0.16)"/>' +
      '<path d="M16 80 L30 34 Q60 28 90 34 L104 80 Q60 88 16 80 Z" fill="url(#bl)" stroke="#1e3a8a" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M36 42 L42 74 M84 42 L78 74" stroke="#93c5fd" stroke-width="3" stroke-linecap="round" opacity="0.85"/>' +
      '<path d="M46 46 Q60 40 74 46 L70 58 Q60 54 50 58 Z" fill="#1e3a8a" opacity="0.55"/>' +
      '<path d="M24 72 Q60 79 96 72" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3"/>'
    ),
    intercooler: wrap(
      '<ellipse cx="60" cy="91" rx="42" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="11" y="50" width="16" height="20" rx="4" fill="url(#st)" stroke="#1e293b" stroke-width="2.5"/>' +
      '<rect x="93" y="50" width="16" height="20" rx="4" fill="url(#st)" stroke="#1e293b" stroke-width="2.5"/>' +
      '<path d="M22 32 H34 V88 H22 Q18 60 22 32 Z" fill="url(#st)" stroke="#1e293b" stroke-width="2.6"/>' +
      '<path d="M86 32 H98 Q102 60 98 88 H86 Z" fill="url(#st)" stroke="#1e293b" stroke-width="2.6"/>' +
      '<rect x="32" y="34" width="56" height="52" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/>' +
      '<path d="M32 42 H88 M32 50 H88 M32 58 H88 M32 66 H88 M32 74 H88 M32 82 H88" stroke="#475569" stroke-width="2"/>' +
      '<path d="M34 38 H86 M34 46 H86 M34 54 H86 M34 62 H86 M34 70 H86 M34 78 H86" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2 2"/>'
    ),
    jack: wrap(
      '<ellipse cx="60" cy="97" rx="42" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="20" y="84" width="80" height="12" rx="4" fill="url(#ir)" stroke="#0f172a" stroke-width="2.8"/>' +
      '<path d="M34 84 L58 34 L86 84" fill="none" stroke="url(#yl)" stroke-width="9" stroke-linejoin="round"/>' +
      '<rect x="44" y="24" width="32" height="14" rx="4" fill="url(#ir)" stroke="#0f172a" stroke-width="2.5"/>' +
      '<rect x="74" y="34" width="26" height="7" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2"/>' +
      '<circle cx="58" cy="54" r="7" fill="url(#st)" stroke="#0f172a" stroke-width="2.2"/>'
    ),
    key: wrap(
      '<ellipse cx="60" cy="88" rx="38" ry="5" fill="rgba(20,14,6,0.14)"/>' +
      '<path d="M54 54 H98 L104 60 L98 66 H90 L86 74 H80 L76 66 H68 L64 74 H58 L54 66 Z" fill="url(#st)" stroke="#1e293b" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="18" y="38" width="40" height="44" rx="12" fill="url(#rb)" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="30" cy="50" r="4" fill="#64748b"/>' +
      '<rect x="34" y="54" width="16" height="6" rx="2" fill="#475569"/>' +
      '<rect x="34" y="65" width="16" height="6" rx="2" fill="#dc2626"/>' +
      '<circle cx="31" cy="70" r="4" fill="#475569"/>'
    ),
    "lug-nut": wrap(
      '<ellipse cx="60" cy="98" rx="32" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<polygon points="60,20 94,39 94,81 60,100 26,81 26,39" fill="url(#st)" stroke="#1e293b" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<polygon points="60,27 87,43 87,77 60,93 33,77 33,43" fill="url(#gl)" opacity="0.65"/>' +
      '<circle cx="60" cy="60" r="19" fill="url(#ir)" stroke="#0f172a" stroke-width="2.8"/>' +
      '<path d="M46 56 H74 M46 62 H74 M47 68 H73" stroke="#94a3b8" stroke-width="2" opacity="0.7"/>'
    ),
    muffler: wrap(
      '<ellipse cx="60" cy="88" rx="44" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="10" y="53" width="22" height="14" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2.6"/>' +
      '<rect x="88" y="53" width="22" height="14" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2.6"/>' +
      '<rect x="28" y="38" width="64" height="44" rx="18" fill="url(#st)" stroke="#1e293b" stroke-width="3.2"/>' +
      '<line x1="38" y1="45" x2="82" y2="45" stroke="rgba(255,255,255,0.7)" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="40" y1="38" x2="40" y2="82" stroke="#475569" stroke-width="2.5"/>' +
      '<line x1="80" y1="38" x2="80" y2="82" stroke="#475569" stroke-width="2.5"/>'
    ),
    "nut-bolt": wrap(
      '<ellipse cx="60" cy="98" rx="34" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="38" y="42" width="16" height="52" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2.6"/>' +
      '<path d="M38 52 L54 57 M38 61 L54 66 M38 70 L54 75 M38 79 L54 84 M38 88 L54 91" stroke="#334155" stroke-width="2.2"/>' +
      '<polygon points="46,20 68,30 68,44 46,50 24,44 24,30" fill="url(#st)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<polygon points="84,48 100,57 100,77 84,86 68,77 68,57" fill="url(#st)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<circle cx="84" cy="67" r="7" fill="url(#ir)" stroke="#0f172a" stroke-width="2"/>'
    ),
    "oil-can": wrap(
      '<ellipse cx="52" cy="97" rx="32" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<path d="M70 50 L102 31 L104 37 L74 60 Z" fill="url(#yl)" stroke="#713f12" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M104 35 Q107 43 102 47 Q97 43 104 35 Z" fill="#f59e0b" stroke="#78350f" stroke-width="1.4"/>' +
      '<path d="M24 48 H74 L70 92 H28 Z" fill="url(#rd)" stroke="#450a0a" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M24 56 Q10 56 12 72 Q14 84 28 82" fill="none" stroke="url(#rd)" stroke-width="7" stroke-linecap="round"/>' +
      '<rect x="38" y="34" width="22" height="14" rx="4" fill="url(#st)" stroke="#1e293b" stroke-width="2.5"/>' +
      '<circle cx="49" cy="70" r="10" fill="url(#yl)" stroke="#713f12" stroke-width="2"/>'
    ),
    piston: wrap(
      '<ellipse cx="60" cy="104" rx="22" ry="4" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="33" y="16" width="54" height="40" rx="6" fill="url(#st)" stroke="#1e293b" stroke-width="3"/>' +
      '<path d="M34 25 H86 M34 32 H86 M34 39 H86" stroke="#334155" stroke-width="2.8"/>' +
      '<circle cx="60" cy="48" r="6" fill="url(#ir)" stroke="#0f172a" stroke-width="2"/>' +
      '<rect x="52" y="54" width="16" height="32" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2.8"/>' +
      '<rect x="56" y="59" width="8" height="22" rx="2" fill="#64748b"/>' +
      '<circle cx="60" cy="91" r="14" fill="url(#ir)" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="60" cy="91" r="7" fill="url(#bg)" stroke="#0f172a" stroke-width="2"/>'
    ),
    "quarter-panel": wrap(
      '<ellipse cx="60" cy="90" rx="44" ry="5" fill="rgba(20,14,6,0.14)"/>' +
      '<path d="M18 82 C16 42 46 28 84 32 C98 34 104 52 102 82 H90 A19 19 0 0 0 54 82 Z" fill="url(#bl)" stroke="#1e3a8a" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M26 52 Q58 46 92 52" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M52 82 A20 20 0 0 1 92 82" fill="none" stroke="#1e293b" stroke-width="4.5"/>' +
      '<rect x="92" y="42" width="10" height="14" rx="2" fill="url(#rd)" stroke="#450a0a" stroke-width="1.8"/>'
    ),
    radiator: wrap(
      '<ellipse cx="60" cy="96" rx="40" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="48" y="18" width="24" height="12" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2.5"/>' +
      '<rect x="20" y="28" width="80" height="14" rx="4" fill="url(#ir)" stroke="#0f172a" stroke-width="2.8"/>' +
      '<rect x="20" y="80" width="80" height="14" rx="4" fill="url(#ir)" stroke="#0f172a" stroke-width="2.8"/>' +
      '<rect x="24" y="42" width="72" height="38" fill="#cbd5e1" stroke="#334155" stroke-width="2.5"/>' +
      '<path d="M34 42 V80 M44 42 V80 M54 42 V80 M64 42 V80 M74 42 V80 M84 42 V80" stroke="#475569" stroke-width="2.8"/>' +
      '<path d="M24 50 H96 M24 60 H96 M24 70 H96" stroke="#94a3b8" stroke-width="1.5"/>'
    ),
    "steering-wheel": wrap(
      '<circle cx="60" cy="60" r="36" fill="none" stroke="url(#rb)" stroke-width="12"/>' +
      '<circle cx="60" cy="60" r="36" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" stroke-dasharray="30 120"/>' +
      '<path d="M28 58 H92 L84 68 H36 Z" fill="url(#st)" stroke="#1e293b" stroke-width="2"/>' +
      '<rect x="53" y="62" width="14" height="30" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2"/>' +
      '<circle cx="60" cy="60" r="14" fill="url(#rb)" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="60" cy="60" r="6" fill="url(#rd)"/>' +
      '<rect x="55" y="21" width="10" height="8" rx="2" fill="#dc2626"/>'
    ),
    tire: wrap(
      '<ellipse cx="60" cy="100" rx="34" ry="5" fill="rgba(20,14,6,0.2)"/>' +
      '<circle cx="60" cy="59" r="39" fill="url(#rb)" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="60" cy="59" r="35" fill="none" stroke="#3f4650" stroke-width="3.5" stroke-dasharray="6 5"/>' +
      '<circle cx="60" cy="59" r="24" fill="url(#st)" stroke="#1e293b" stroke-width="2.8"/>' +
      '<circle cx="60" cy="59" r="19" fill="#1e293b"/>' +
      '<path d="M60 39 L63 59 L57 59 Z M79 53 L62 60 L59 55 Z M71 76 L59 61 L63 57 Z M49 76 L57 57 L61 61 Z M41 53 L61 55 L58 60 Z" fill="url(#st)"/>' +
      '<circle cx="60" cy="59" r="7.5" fill="url(#st)" stroke="#0f172a" stroke-width="2"/>' +
      '<circle cx="60" cy="59" r="2.8" fill="#1e293b"/>'
    ),
    turbo: wrap(
      '<ellipse cx="60" cy="95" rx="38" ry="6" fill="rgba(20,14,6,0.18)"/>' +
      '<path d="M62 34 C96 26 106 60 80 78 L98 86 L86 94 L66 80" fill="url(#br)" stroke="#2c1c12" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<circle cx="48" cy="58" r="29" fill="url(#st)" stroke="#1e293b" stroke-width="3.2"/>' +
      '<circle cx="48" cy="58" r="16" fill="#1e293b"/>' +
      '<path d="M48 44 L51 56 M61 52 L51 58 M58 67 L49 60 M46 72 L47 61 M35 63 L46 58 M38 49 L47 56" stroke="#cbd5e1" stroke-width="2.8" stroke-linecap="round"/>' +
      '<circle cx="48" cy="58" r="5" fill="#f8fafc"/>' +
      '<rect x="42" y="19" width="12" height="14" rx="3" fill="url(#st)" stroke="#1e293b" stroke-width="2.4"/>'
    ),
    "u-joint": wrap(
      '<ellipse cx="60" cy="92" rx="34" ry="5" fill="rgba(20,14,6,0.14)"/>' +
      '<rect x="18" y="48" width="84" height="24" rx="7" fill="url(#st)" stroke="#1e293b" stroke-width="3"/>' +
      '<rect x="48" y="18" width="24" height="84" rx="7" fill="url(#st)" stroke="#1e293b" stroke-width="3"/>' +
      '<circle cx="60" cy="60" r="12" fill="url(#ir)" stroke="#0f172a" stroke-width="2.5"/>' +
      '<circle cx="24" cy="60" r="7" fill="url(#gl)" stroke="#1e293b" stroke-width="2"/>' +
      '<circle cx="96" cy="60" r="7" fill="url(#gl)" stroke="#1e293b" stroke-width="2"/>' +
      '<circle cx="60" cy="24" r="7" fill="url(#gl)" stroke="#1e293b" stroke-width="2"/>' +
      '<circle cx="60" cy="96" r="7" fill="url(#gl)" stroke="#1e293b" stroke-width="2"/>'
    ),
    valve: wrap(
      '<ellipse cx="60" cy="96" rx="30" ry="5" fill="rgba(20,14,6,0.16)"/>' +
      '<rect x="53" y="18" width="14" height="60" rx="4" fill="url(#st)" stroke="#1e293b" stroke-width="2.8"/>' +
      '<rect x="45" y="18" width="30" height="8" rx="3" fill="url(#ir)" stroke="#0f172a" stroke-width="2"/>' +
      '<path d="M53 68 Q34 74 28 84 H92 Q86 74 67 68 Z" fill="url(#st)" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="60" cy="86" rx="32" ry="7" fill="url(#ir)" stroke="#0f172a" stroke-width="2.8"/>'
    ),
    wrench: wrap(
      '<path d="M30 90 L76 44" stroke="#1e293b" stroke-width="17" stroke-linecap="round"/>' +
      '<path d="M30 90 L76 44" stroke="url(#st)" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M36 84 L68 52" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M72 26 A17 17 0 1 1 94 48 L82 46 L74 38 Z" fill="url(#st)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<circle cx="28" cy="92" r="13" fill="url(#st)" stroke="#1e293b" stroke-width="2.8"/>' +
      '<circle cx="28" cy="92" r="6" fill="url(#bg)" stroke="#1e293b" stroke-width="2"/>'
    ),
    "x-pipe": wrap(
      '<path d="M22 28 L98 92" stroke="#1e293b" stroke-width="19" stroke-linecap="round"/>' +
      '<path d="M22 28 L98 92" stroke="url(#st)" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M98 28 L22 92" stroke="#1e293b" stroke-width="19" stroke-linecap="round"/>' +
      '<path d="M98 28 L22 92" stroke="url(#st)" stroke-width="13" stroke-linecap="round"/>' +
      '<circle cx="60" cy="60" r="11" fill="url(#br)" stroke="#1e293b" stroke-width="2.5"/>' +
      '<rect x="52" y="48" width="16" height="24" rx="4" fill="url(#ir)" opacity="0.28"/>'
    ),
    yoke: wrap(
      '<ellipse cx="60" cy="96" rx="34" ry="5" fill="rgba(20,14,6,0.14)"/>' +
      '<path d="M28 84 V52 C28 30 92 30 92 52 V84" fill="none" stroke="#1e293b" stroke-width="18" stroke-linecap="round"/>' +
      '<path d="M28 84 V52 C28 30 92 30 92 52 V84" fill="none" stroke="url(#st)" stroke-width="12" stroke-linecap="round"/>' +
      '<rect x="49" y="18" width="22" height="24" rx="4" fill="url(#ir)" stroke="#0f172a" stroke-width="2.6"/>' +
      '<circle cx="28" cy="84" r="11" fill="url(#st)" stroke="#1e293b" stroke-width="2.8"/><circle cx="28" cy="84" r="4.5" fill="#1e293b"/>' +
      '<circle cx="92" cy="84" r="11" fill="url(#st)" stroke="#1e293b" stroke-width="2.8"/><circle cx="92" cy="84" r="4.5" fill="#1e293b"/>'
    ),
    "zip-tie": wrap(
      '<ellipse cx="60" cy="86" rx="44" ry="5" fill="rgba(20,14,6,0.12)"/>' +
      '<path d="M16 56 L78 55 L78 65 L16 64 L10 60 Z" fill="url(#ny)" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M24 56 V64 M29 56 V64 M34 56 V64 M39 56 V64 M44 56 V64 M49 56 V64 M54 56 V64 M59 56 V64 M64 56 V64 M69 56 V64" stroke="#64748b" stroke-width="1.5"/>' +
      '<rect x="74" y="42" width="28" height="36" rx="6" fill="url(#ny)" stroke="#334155" stroke-width="3"/>' +
      '<rect x="81" y="51" width="14" height="18" rx="2.5" fill="#475569" stroke="#1e293b" stroke-width="1.8"/>' +
      '<line x1="82" y1="60" x2="94" y2="60" stroke="#e2e8f0" stroke-width="2"/>'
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
