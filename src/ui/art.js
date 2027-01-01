// Bold-ink American humor comic art (generated JPGs + detailed multi-layer comic SVGs)

const IMAGE_CARDS = new Set([
  "intern",
  "overtime_coder",
  "pie_director",
  "ppt_weaver",
  "taichi_master",
  "gossip",
  "slacker",
  "pressure_cooker",
  "mech_keyboard",
  "outsource_team",
  "coffee_machine",
  "hrbp",
  "old_fox",
]);

const SVGS = {
  pressure_cooker: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bgCooker" cx="50%" cy="45%" r="60%">
        <stop offset="0%" stop-color="#fef2f2"/>
        <stop offset="100%" stop-color="#cbd5e1"/>
      </radialGradient>
    </defs>
    <rect width="120" height="120" fill="url(#bgCooker)"/>
    <path d="M10 95 L110 95 L120 120 L0 120 Z" fill="#94a3b8" stroke="#1e293b" stroke-width="3"/>
    <path d="M40 34 Q28 16 44 6 M60 30 Q62 12 72 5 M80 34 Q92 18 82 8" fill="none" stroke="#dc2626" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="38" cy="14" r="5" fill="#fecaca" stroke="#dc2626" stroke-width="2"/>
    <circle cx="84" cy="16" r="4" fill="#fecaca" stroke="#dc2626" stroke-width="2"/>
    <rect x="16" y="54" width="14" height="12" rx="3" fill="#334155" stroke="#1e293b" stroke-width="3"/>
    <rect x="90" y="54" width="14" height="12" rx="3" fill="#334155" stroke="#1e293b" stroke-width="3"/>
    <rect x="26" y="42" width="68" height="56" rx="12" fill="#cbd5e1" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="32" y="48" width="12" height="44" rx="4" fill="#f8fafc" opacity="0.6"/>
    <rect x="28" y="34" width="64" height="11" rx="4" fill="#475569" stroke="#1e293b" stroke-width="3"/>
    <rect x="52" y="25" width="16" height="9" rx="2" fill="#dc2626" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="46" cy="59" r="7" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="74" cy="59" r="7" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="47" cy="60" r="2.5" fill="#1e293b"/>
    <circle cx="73" cy="60" r="2.5" fill="#1e293b"/>
    <path d="M38 50 L53 54 M82 50 L67 54" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="60" cy="79" r="11" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <path d="M60 79 L68 72" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>
    <rect x="78" y="74" width="22" height="22" rx="2" fill="#fef08a" stroke="#1e293b" stroke-width="2.5" transform="rotate(-8 89 85)"/>
    <line x1="82" y1="81" x2="96" y2="81" stroke="#dc2626" stroke-width="2"/>
    <line x1="82" y1="87" x2="94" y2="87" stroke="#1e293b" stroke-width="2"/>
  </svg>`,

  iced_americano: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#fef3c7"/>
    <path d="M18 22 L28 16 M96 24 L106 16 M14 60 L26 60 M96 60 L108 60" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="60" cy="104" rx="30" ry="7" fill="#d97706" opacity="0.28"/>
    <line x1="68" y1="10" x2="58" y2="34" stroke="#16a34a" stroke-width="6" stroke-linecap="round"/>
    <line x1="68" y1="10" x2="58" y2="34" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
    <polygon points="34,34 86,34 76,102 44,102" fill="#451a03" stroke="#1e293b" stroke-width="3.5" stroke-linejoin="round"/>
    <polygon points="36,34 84,34 81,50 39,50" fill="#d6d3d1" opacity="0.5"/>
    <rect x="43" y="40" width="14" height="14" rx="2" fill="#e0f2fe" stroke="#1e293b" stroke-width="2.5" transform="rotate(-14 50 47)"/>
    <rect x="61" y="42" width="14" height="14" rx="2" fill="#e0f2fe" stroke="#1e293b" stroke-width="2.5" transform="rotate(12 68 49)"/>
    <polygon points="38,58 82,58 78,84 42,84" fill="#d97706" stroke="#1e293b" stroke-width="3"/>
    <path d="M29 30 Q60 16 91 30 Z" fill="#f8fafc" stroke="#1e293b" stroke-width="3"/>
    <rect x="28" y="29" width="64" height="8" rx="3" fill="#fff" stroke="#1e293b" stroke-width="3"/>
    <circle cx="88" cy="48" r="3" fill="#38bdf8" stroke="#1e293b" stroke-width="1.5"/>
    <circle cx="32" cy="72" r="2.5" fill="#38bdf8" stroke="#1e293b" stroke-width="1.5"/>
  </svg>`,

  mech_keyboard: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#e2e8f0"/>
    <path d="M60 10 L54 24 L64 24 L56 36" fill="none" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M28 22 L36 32 M92 22 L84 32" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>
    <polygon points="16,42 104,42 112,86 8,86" fill="#334155" stroke="#1e293b" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="8" y="84" width="104" height="10" rx="3" fill="#1e293b"/>
    <rect x="18" y="48" width="14" height="10" rx="2" fill="#f43f5e" stroke="#1e293b" stroke-width="2"/>
    <rect x="35" y="48" width="12" height="10" rx="2" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
    <rect x="50" y="48" width="12" height="10" rx="2" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
    <rect x="65" y="48" width="12" height="10" rx="2" fill="#38bdf8" stroke="#1e293b" stroke-width="2"/>
    <rect x="80" y="48" width="20" height="10" rx="2" fill="#facc15" stroke="#1e293b" stroke-width="2"/>
    <rect x="16" y="61" width="18" height="10" rx="2" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
    <rect x="37" y="61" width="12" height="10" rx="2" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
    <rect x="52" y="61" width="12" height="10" rx="2" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
    <rect x="67" y="61" width="12" height="10" rx="2" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
    <rect x="82" y="61" width="22" height="10" rx="2" fill="#fb923c" stroke="#1e293b" stroke-width="2"/>
    <rect x="14" y="74" width="16" height="9" rx="2" fill="#94a3b8" stroke="#1e293b" stroke-width="2"/>
    <rect x="33" y="74" width="52" height="9" rx="2" fill="#e2e8f0" stroke="#1e293b" stroke-width="2"/>
    <rect x="88" y="74" width="18" height="9" rx="2" fill="#94a3b8" stroke="#1e293b" stroke-width="2"/>
    <path d="M58 42 Q58 28 74 26" fill="none" stroke="#1e293b" stroke-width="3"/>
  </svg>`,

  noise_canceling: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#dbeafe"/>
    <circle cx="60" cy="62" r="46" fill="none" stroke="#3b82f6" stroke-width="3" stroke-dasharray="7 5"/>
    <path d="M26 64 A34 36 0 0 1 94 64" fill="none" stroke="#1e293b" stroke-width="11" stroke-linecap="round"/>
    <path d="M26 64 A34 36 0 0 1 94 64" fill="none" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
    <rect x="16" y="58" width="20" height="36" rx="8" fill="#2563eb" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="28" y="61" width="10" height="30" rx="5" fill="#1e293b"/>
    <rect x="84" y="58" width="20" height="36" rx="8" fill="#2563eb" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="82" y="61" width="10" height="30" rx="5" fill="#1e293b"/>
    <path d="M8 52 Q12 64 8 76 M112 52 Q108 64 112 76" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
    <line x1="6" y1="48" x2="14" y2="80" stroke="#ef4444" stroke-width="3"/>
    <line x1="114" y1="48" x2="106" y2="80" stroke="#ef4444" stroke-width="3"/>
  </svg>`,

  ergonomic_chair: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#ccfbf1"/>
    <circle cx="60" cy="58" r="44" fill="#99f6e4" opacity="0.5"/>
    <rect x="44" y="10" width="32" height="14" rx="6" fill="#0f766e" stroke="#1e293b" stroke-width="3"/>
    <rect x="56" y="24" width="8" height="6" fill="#334155" stroke="#1e293b" stroke-width="2"/>
    <path d="M36 30 Q60 26 84 30 L80 68 Q60 72 40 68 Z" fill="#14b8a6" stroke="#1e293b" stroke-width="3.5"/>
    <line x1="44" y1="38" x2="76" y2="38" stroke="#0f766e" stroke-width="2"/>
    <line x1="44" y1="48" x2="76" y2="48" stroke="#0f766e" stroke-width="2"/>
    <line x1="44" y1="58" x2="76" y2="58" stroke="#0f766e" stroke-width="2"/>
    <path d="M26 56 L36 56 L36 74 L26 74 Z" fill="#334155" stroke="#1e293b" stroke-width="2.5"/>
    <path d="M84 56 L94 56 L94 74 L84 74 Z" fill="#334155" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="30" y="70" width="60" height="12" rx="5" fill="#0f766e" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="55" y="82" width="10" height="16" fill="#64748b" stroke="#1e293b" stroke-width="3"/>
    <path d="M32 104 L60 96 L88 104" fill="none" stroke="#334155" stroke-width="5" stroke-linecap="round"/>
    <circle cx="32" cy="108" r="5" fill="#1e293b"/>
    <circle cx="60" cy="108" r="5" fill="#1e293b"/>
    <circle cx="88" cy="108" r="5" fill="#1e293b"/>
  </svg>`,

  blue_light_glasses: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#e0f2fe"/>
    <path d="M16 42 L34 26 M104 42 L86 26" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
    <rect x="12" y="42" width="40" height="32" rx="8" fill="#7dd3fc" stroke="#1e293b" stroke-width="4.5"/>
    <rect x="68" y="42" width="40" height="32" rx="8" fill="#7dd3fc" stroke="#1e293b" stroke-width="4.5"/>
    <path d="M52 52 Q60 46 68 52" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"/>
    <line x1="20" y1="64" x2="34" y2="48" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <line x1="30" y1="68" x2="40" y2="56" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="76" y1="64" x2="90" y2="48" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <line x1="86" y1="68" x2="96" y2="56" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M96 22 L99 28 L105 31 L99 34 L96 40 L93 34 L87 31 L93 28 Z" fill="#facc15" stroke="#1e293b" stroke-width="1.5"/>
  </svg>`,

  fullstack_horse: `<svg viewBox="0 0 100 150" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="150" fill="#fef08a"/>
    <path d="M10 20 L25 32 M90 20 L75 32 M10 70 L24 64 M90 70 L76 64" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>
    <circle cx="50" cy="48" r="24" fill="#fed7aa" stroke="#1e293b" stroke-width="3.5"/>
    <path d="M24 40 L34 16 L50 28 L66 16 L76 40" fill="#1e293b"/>
    <circle cx="40" cy="48" r="6" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="60" cy="48" r="6" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="40" cy="48" r="2.5" fill="#dc2626"/>
    <circle cx="60" cy="48" r="2.5" fill="#dc2626"/>
    <path d="M38 61 Q50 67 62 61" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="14" y="84" width="72" height="44" rx="6" fill="#334155" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="20" y="90" width="60" height="28" fill="#0f172a"/>
    <path d="M24 110 L40 96 L54 112 L74 94" fill="none" stroke="#facc15" stroke-width="3.5"/>
    <rect x="74" y="66" width="18" height="24" rx="2" fill="#78350f" stroke="#1e293b" stroke-width="2.5"/>
  </svg>`,

  parachute_exec: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#fef3c7"/>
    <path d="M16 48 Q60 6 104 48 Z" fill="#dc2626" stroke="#1e293b" stroke-width="3.5"/>
    <path d="M40 48 Q60 12 80 48 Z" fill="#facc15" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="24" y1="48" x2="50" y2="82" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="96" y1="48" x2="70" y2="82" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="60" y1="48" x2="60" y2="80" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="60" cy="82" r="14" fill="#fed7aa" stroke="#1e293b" stroke-width="3"/>
    <rect x="44" y="94" width="32" height="22" rx="4" fill="#1e293b"/>
    <polygon points="58,94 62,94 63,112 57,112" fill="#ef4444"/>
  </svg>`,

  invisible_slacker: `<svg viewBox="0 0 140 90" xmlns="http://www.w3.org/2000/svg">
    <rect width="140" height="90" fill="#e2e8f0"/>
    <rect x="10" y="10" width="120" height="70" rx="8" fill="#cbd5e1" stroke="#1e293b" stroke-width="3" stroke-dasharray="8 5"/>
    <circle cx="48" cy="45" r="17" fill="#fff" stroke="#1e293b" stroke-width="3" stroke-dasharray="5 3"/>
    <rect x="36" y="40" width="24" height="7" rx="2" fill="#1e293b"/>
    <circle cx="92" cy="45" r="17" fill="#1e293b" stroke="#1e293b" stroke-width="3"/>
    <path d="M92 28 A17 17 0 0 1 92 62 A8.5 8.5 0 0 1 92 45 A8.5 8.5 0 0 0 92 28" fill="#fff"/>
    <circle cx="92" cy="36.5" r="3" fill="#1e293b"/>
    <circle cx="92" cy="53.5" r="3" fill="#fff"/>
  </svg>`,

  coffee_machine: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#fef3c7"/>
    <rect x="24" y="18" width="72" height="86" rx="8" fill="#475569" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="32" y="26" width="56" height="16" rx="3" fill="#1e293b"/>
    <circle cx="44" cy="34" r="4" fill="#22c55e"/>
    <circle cx="58" cy="34" r="4" fill="#facc15"/>
    <circle cx="72" cy="34" r="4" fill="#ef4444"/>
    <rect x="34" y="50" width="52" height="44" rx="4" fill="#cbd5e1" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="60" y1="50" x2="60" y2="68" stroke="#78350f" stroke-width="5"/>
    <rect x="44" y="68" width="32" height="24" rx="3" fill="#fff" stroke="#1e293b" stroke-width="3"/>
    <path d="M76 74 Q86 74 86 81 Q86 88 76 88" fill="none" stroke="#1e293b" stroke-width="3"/>
  </svg>`,

  hrbp: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#f3e8ff"/>
    <circle cx="60" cy="44" r="22" fill="#fed7aa" stroke="#1e293b" stroke-width="3.5"/>
    <path d="M36 42 Q60 12 84 42" fill="#4c1d95" stroke="#1e293b" stroke-width="3"/>
    <rect x="42" y="40" width="14" height="8" rx="2" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="64" y="40" width="14" height="8" rx="2" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="56" y1="44" x2="64" y2="44" stroke="#1e293b" stroke-width="2.5"/>
    <path d="M50 56 Q60 63 70 56" fill="none" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="30" y="72" width="60" height="40" rx="6" fill="#7e22ce" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="74" y="64" width="24" height="30" rx="3" fill="#fef08a" stroke="#1e293b" stroke-width="2.5"/>
  </svg>`,

  old_fox: `<svg viewBox="0 0 100 150" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="150" fill="#e2e8f0"/>
    <circle cx="50" cy="48" r="22" fill="#fed7aa" stroke="#1e293b" stroke-width="3.5"/>
    <path d="M28 42 Q50 22 72 42" fill="#64748b" stroke="#1e293b" stroke-width="3"/>
    <path d="M38 46 Q43 42 47 46 M53 46 Q58 42 62 46" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 58 Q50 64 60 58" fill="none" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="20" y="78" width="60" height="58" rx="8" fill="#334155" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="64" y="88" width="22" height="30" rx="4" fill="#d97706" stroke="#1e293b" stroke-width="3"/>
    <path d="M70 84 Q75 74 80 84" fill="none" stroke="#ef4444" stroke-width="2.5"/>
  </svg>`,

  outsource_team: `<svg viewBox="0 0 140 90" xmlns="http://www.w3.org/2000/svg">
    <rect width="140" height="90" fill="#dbeafe"/>
    <circle cx="44" cy="36" r="14" fill="#fed7aa" stroke="#1e293b" stroke-width="3"/>
    <circle cx="96" cy="36" r="14" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
    <path d="M28 32 Q44 16 60 32" fill="#facc15" stroke="#1e293b" stroke-width="2.5"/>
    <path d="M80 32 Q96 16 112 32" fill="#facc15" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="22" y="54" width="44" height="28" rx="5" fill="#2563eb" stroke="#1e293b" stroke-width="3"/>
    <rect x="74" y="54" width="44" height="28" rx="5" fill="#1d4ed8" stroke="#1e293b" stroke-width="3"/>
  </svg>`,

  office_emperor: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="120" fill="#fef08a"/>
    <polygon points="32,36 42,14 60,28 78,14 88,36" fill="#f59e0b" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="60" cy="54" r="22" fill="#fed7aa" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="44" y="48" width="32" height="9" rx="2" fill="#1e293b"/>
    <path d="M48 66 Q60 74 72 66" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="24" y="82" width="72" height="34" rx="8" fill="#7c2d12" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="52" y="82" width="16" height="34" fill="#facc15" stroke="#1e293b" stroke-width="2.5"/>
  </svg>`,
};

export function getItemArtHtml(itemId, cls = "card-art-img") {
  if (IMAGE_CARDS.has(itemId)) {
    return `<img src="./assets/cards/${itemId}.jpg" alt="${itemId}" class="${cls}" draggable="false" />`;
  }
  return SVGS[itemId] || SVGS.pressure_cooker;
}

const PROJ_SVGS = {
  folder: `<svg viewBox="0 0 36 36"><path d="M4 10h10l3 4h15v16H4z" fill="#facc15" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/><rect x="8" y="16" width="18" height="4" fill="#ef4444"/></svg>`,
  keyboard: `<svg viewBox="0 0 36 36"><rect x="3" y="10" width="30" height="16" rx="3" fill="#334155" stroke="#1e293b" stroke-width="2.8"/><rect x="7" y="14" width="5" height="4" fill="#f43f5e"/><rect x="14" y="14" width="5" height="4" fill="#38bdf8"/><rect x="21" y="14" width="8" height="4" fill="#facc15"/><rect x="9" y="20" width="18" height="3" fill="#e2e8f0"/></svg>`,
  pan: `<svg viewBox="0 0 36 36"><circle cx="15" cy="20" r="10" fill="#334155" stroke="#1e293b" stroke-width="3"/><circle cx="15" cy="20" r="6" fill="#475569"/><line x1="23" y1="12" x2="33" y2="4" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/></svg>`,
  pie: `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="13" fill="#fde047" stroke="#1e293b" stroke-width="3"/><path d="M18 18V5a13 13 0 0 1 11 6.5z" fill="#f59e0b" stroke="#1e293b" stroke-width="2"/></svg>`,
  chart: `<svg viewBox="0 0 36 36"><rect x="4" y="6" width="28" height="24" rx="3" fill="#fff" stroke="#1e293b" stroke-width="2.8"/><polyline points="8,24 15,16 21,20 28,11" fill="none" stroke="#16a34a" stroke-width="3.2" stroke-linecap="round"/></svg>`,
  boba: `<svg viewBox="0 0 36 36"><polygon points="10,11 26,11 23,31 13,31" fill="#fde68a" stroke="#1e293b" stroke-width="2.6"/><rect x="9" y="8" width="18" height="4" rx="1" fill="#fff" stroke="#1e293b" stroke-width="2.2"/><line x1="21" y1="2" x2="18" y2="11" stroke="#16a34a" stroke-width="3"/><circle cx="16" cy="26" r="1.8" fill="#1e293b"/><circle cx="20" cy="26" r="1.8" fill="#1e293b"/></svg>`,
  paper: `<svg viewBox="0 0 36 36"><polygon points="10,6 24,4 31,15 26,29 12,31 5,19" fill="#f8fafc" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/><path d="M12 14l10 3M11 21l9-2" stroke="#94a3b8" stroke-width="2"/></svg>`,
};

const PROJ_MAP = {
  intern: "folder",
  overtime_coder: "keyboard",
  pressure_cooker: "pan",
  taichi_master: "pan",
  pie_director: "pie",
  ppt_weaver: "chart",
  slacker: "boba",
  gossip: "paper",
  fullstack_horse: "keyboard",
  parachute_exec: "pie",
  invisible_slacker: "pan",
  coffee_machine: "boba",
  hrbp: "paper",
  old_fox: "pan",
  outsource_team: "folder",
  office_emperor: "pie",
};

export function getProjectileSvg(itemId) {
  return PROJ_SVGS[PROJ_MAP[itemId] || "folder"];
}
