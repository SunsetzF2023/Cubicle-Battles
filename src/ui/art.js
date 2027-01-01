// Bold-ink American humor comic art (generated JPGs + rich comic SVGs)

const IMAGE_CARDS = new Set([
  "intern",
  "overtime_coder",
  "pie_director",
  "ppt_weaver",
  "taichi_master",
  "gossip",
  "slacker",
]);

const SVGS = {
  slacker: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" fill="#d9ece8"/>
    <rect x="6" y="10" width="88" height="84" rx="4" fill="#b8d8d0" stroke="#1e293b" stroke-width="3"/>
    <rect x="16" y="42" width="68" height="44" rx="4" fill="#475569" stroke="#1e293b" stroke-width="3"/>
    <rect x="22" y="48" width="56" height="30" fill="#0f172a"/>
    <circle cx="50" cy="30" r="16" fill="#fed7aa" stroke="#1e293b" stroke-width="3"/>
    <rect x="34" y="24" width="14" height="9" rx="2" fill="#1e293b"/>
    <rect x="52" y="24" width="14" height="9" rx="2" fill="#1e293b"/>
    <line x1="48" y1="27" x2="52" y2="27" stroke="#1e293b" stroke-width="3"/>
    <path d="M44 37 Q50 41 56 37" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="68" y="56" width="16" height="24" rx="3" fill="#fde68a" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="76" y1="44" x2="76" y2="56" stroke="#16a34a" stroke-width="3"/>
    <text x="12" y="24" font-size="13" font-weight="900" fill="#0f766e">Zzz</text>
  </svg>`,

  gossip: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" fill="#f5e1ea"/>
    <rect x="8" y="14" width="26" height="76" rx="4" fill="#cbd5e1" stroke="#1e293b" stroke-width="3"/>
    <rect x="12" y="18" width="18" height="26" rx="3" fill="#7dd3fc" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="58" cy="40" r="18" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
    <path d="M40 36 Q58 14 76 36" fill="#7c2d12" stroke="#1e293b" stroke-width="3"/>
    <circle cx="52" cy="40" r="3.5" fill="#1e293b"/>
    <circle cx="65" cy="40" r="3.5" fill="#1e293b"/>
    <ellipse cx="59" cy="50" rx="6" ry="4" fill="#ef4444" stroke="#1e293b" stroke-width="2"/>
    <path d="M74 26 L94 16 L90 36 Z" fill="#ec4899" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="48" cy="76" r="10" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
  </svg>`,

  pressure_cooker: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" fill="#f3dede"/>
    <path d="M36 28 Q26 14 40 8 M62 28 Q72 14 58 8" fill="none" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
    <rect x="22" y="38" width="56" height="44" rx="8" fill="#94a3b8" stroke="#1e293b" stroke-width="3.5"/>
    <rect x="12" y="48" width="12" height="10" rx="2" fill="#1e293b"/>
    <rect x="76" y="48" width="12" height="10" rx="2" fill="#1e293b"/>
    <rect x="26" y="30" width="48" height="9" rx="3" fill="#475569" stroke="#1e293b" stroke-width="3"/>
    <circle cx="50" cy="60" r="12" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="50" y1="60" x2="58" y2="52" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>
    <rect x="66" y="64" width="18" height="18" fill="#fef08a" stroke="#1e293b" stroke-width="2"/>
  </svg>`,

  fullstack_horse: `<svg viewBox="0 0 100 140" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="140" fill="#fef08a"/>
    <circle cx="50" cy="48" r="24" fill="#fed7aa" stroke="#1e293b" stroke-width="3.5"/>
    <path d="M26 42 L34 18 L50 28 L66 18 L74 42" fill="#1e293b"/>
    <path d="M35 46 L45 48 M65 46 L55 48" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
    <rect x="16" y="84" width="68" height="40" rx="6" fill="#334155" stroke="#1e293b" stroke-width="3.5"/>
    <path d="M26 104 L42 94 L56 112 L74 92" fill="none" stroke="#facc15" stroke-width="4"/>
  </svg>`,

  parachute_exec: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" fill="#fde68a"/>
    <path d="M14 44 Q50 4 86 44 Z" fill="#dc2626" stroke="#1e293b" stroke-width="3.5"/>
    <line x1="22" y1="44" x2="44" y2="72" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="78" y1="44" x2="56" y2="72" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="50" cy="72" r="14" fill="#1e293b" stroke="#fde047" stroke-width="3"/>
  </svg>`,

  invisible_slacker: `<svg viewBox="0 0 140 90" xmlns="http://www.w3.org/2000/svg">
    <rect width="140" height="90" fill="#e2e8f0"/>
    <rect x="10" y="10" width="120" height="70" rx="8" fill="#cbd5e1" stroke="#1e293b" stroke-width="3" stroke-dasharray="8 5"/>
    <circle cx="50" cy="45" r="16" fill="#fff" stroke="#1e293b" stroke-width="3" stroke-dasharray="5 3"/>
    <circle cx="92" cy="45" r="16" fill="#1e293b" stroke="#1e293b" stroke-width="3"/>
    <path d="M92 29 A16 16 0 0 1 92 61 A8 8 0 0 1 92 45 A8 8 0 0 0 92 29" fill="#fff"/>
  </svg>`,

  iced_americano: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <polygon points="16,16 44,16 39,54 21,54" fill="#78350f" stroke="#1e293b" stroke-width="3"/>
    <rect x="14" y="11" width="32" height="7" rx="2" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="36" y1="3" x2="30" y2="16" stroke="#16a34a" stroke-width="3.5"/>
  </svg>`,

  mech_keyboard: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="18" width="52" height="24" rx="4" fill="#334155" stroke="#1e293b" stroke-width="3"/>
    <rect x="10" y="23" width="8" height="6" fill="#f43f5e"/>
    <rect x="21" y="23" width="8" height="6" fill="#38bdf8"/>
    <rect x="32" y="23" width="8" height="6" fill="#facc15"/>
    <rect x="13" y="33" width="34" height="5" fill="#e2e8f0"/>
  </svg>`,

  noise_canceling: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <path d="M13 35 A17 17 0 0 1 47 35" fill="none" stroke="#1e293b" stroke-width="4.5"/>
    <rect x="9" y="30" width="10" height="17" rx="4" fill="#3b82f6" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="41" y="30" width="10" height="17" rx="4" fill="#3b82f6" stroke="#1e293b" stroke-width="2.5"/>
  </svg>`,

  ergonomic_chair: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="19" y="9" width="22" height="25" rx="6" fill="#0d9488" stroke="#1e293b" stroke-width="3"/>
    <rect x="15" y="34" width="30" height="8" rx="3" fill="#0f766e" stroke="#1e293b" stroke-width="3"/>
    <line x1="30" y1="42" x2="30" y2="53" stroke="#1e293b" stroke-width="3.5"/>
    <line x1="17" y1="53" x2="43" y2="53" stroke="#1e293b" stroke-width="3.5"/>
  </svg>`,

  blue_light_glasses: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="7" y="21" width="19" height="15" rx="4" fill="#bae6fd" stroke="#1e293b" stroke-width="3"/>
    <rect x="34" y="21" width="19" height="15" rx="4" fill="#bae6fd" stroke="#1e293b" stroke-width="3"/>
    <line x1="26" y1="28" x2="34" y2="28" stroke="#1e293b" stroke-width="3"/>
  </svg>`,
};

export function getItemArtHtml(itemId, cls = "card-art-img") {
  if (IMAGE_CARDS.has(itemId)) {
    return `<img src="./assets/cards/${itemId}.jpg" alt="${itemId}" class="${cls}" draggable="false" />`;
  }
  return SVGS[itemId] || SVGS.slacker;
}

export const PROJECTILES = {
  intern: "📁",
  overtime_coder: "⌨️",
  pressure_cooker: "🍳",
  taichi_master: "🍳",
  pie_director: "🥧",
  ppt_weaver: "📊",
  slacker: "🧋",
  gossip: "🗞️",
  fullstack_horse: "💻",
  parachute_exec: "🪂",
  invisible_slacker: "💨",
};
