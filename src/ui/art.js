// Bold-ink American humor comic SVG art for every Colleague and Peripheral

const SVGS = {
  intern: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="8" width="68" height="64" rx="10" fill="#fef9c3" stroke="#1e293b" stroke-width="3"/>
    <circle cx="40" cy="34" r="16" fill="#fed7aa" stroke="#1e293b" stroke-width="3"/>
    <path d="M24 30 Q40 12 56 30" fill="#78350f" stroke="#1e293b" stroke-width="3"/>
    <circle cx="33" cy="34" r="5" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="47" cy="34" r="5" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="38" y1="34" x2="42" y2="34" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="33" cy="34" r="2" fill="#1e293b"/>
    <circle cx="47" cy="34" r="2" fill="#1e293b"/>
    <path d="M34 43 Q40 46 46 43" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M24 68 L28 50 L52 50 L56 68 Z" fill="#fff" stroke="#1e293b" stroke-width="3"/>
    <polygon points="38,50 42,50 44,64 40,68 36,64" fill="#ef4444" stroke="#1e293b" stroke-width="2"/>
    <rect x="54" y="48" width="14" height="16" rx="2" fill="#f8fafc" stroke="#1e293b" stroke-width="2.5"/>
  </svg>`,

  slacker: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="8" width="68" height="64" rx="10" fill="#ccfbf1" stroke="#1e293b" stroke-width="3"/>
    <ellipse cx="40" cy="40" rx="20" ry="15" fill="#5eead4" stroke="#1e293b" stroke-width="3"/>
    <path d="M28 36 Q33 32 37 36" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
    <path d="M43 36 Q48 32 52 36" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
    <circle cx="40" cy="44" r="4" fill="#0f766e" stroke="#1e293b" stroke-width="2"/>
    <text x="54" y="24" font-size="12" font-weight="900" fill="#0f766e">Zzz</text>
  </svg>`,

  gossip: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="8" width="68" height="64" rx="10" fill="#fce7f3" stroke="#1e293b" stroke-width="3"/>
    <circle cx="38" cy="38" r="16" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
    <circle cx="33" cy="35" r="3" fill="#1e293b"/>
    <circle cx="44" cy="35" r="3" fill="#1e293b"/>
    <ellipse cx="39" cy="44" rx="5" ry="3" fill="#ef4444" stroke="#1e293b" stroke-width="2"/>
    <path d="M52 24 L68 18 L66 32 Z" fill="#f472b6" stroke="#1e293b" stroke-width="2.5"/>
    <text x="14" y="66" font-size="11" font-weight="900" fill="#be185d">吃瓜!</text>
  </svg>`,

  pressure_cooker: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="8" width="68" height="64" rx="10" fill="#fee2e2" stroke="#1e293b" stroke-width="3"/>
    <rect x="20" y="34" width="40" height="28" rx="6" fill="#94a3b8" stroke="#1e293b" stroke-width="3"/>
    <rect x="14" y="40" width="8" height="6" fill="#1e293b"/>
    <rect x="58" y="40" width="8" height="6" fill="#1e293b"/>
    <rect x="24" y="28" width="32" height="6" rx="2" fill="#475569" stroke="#1e293b" stroke-width="2.5"/>
    <path d="M34 24 Q30 16 38 12 M46 24 Q50 16 42 12" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  overtime_coder: `<svg viewBox="0 0 80 120" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="6" width="68" height="108" rx="10" fill="#dbeafe" stroke="#1e293b" stroke-width="3"/>
    <circle cx="40" cy="36" r="17" fill="#fed7aa" stroke="#1e293b" stroke-width="3"/>
    <path d="M22 30 L28 16 L36 22 L44 12 L52 22 L58 28" fill="#1e293b"/>
    <circle cx="33" cy="36" r="6" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="47" cy="36" r="6" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="33" cy="36" r="2" fill="#dc2626"/>
    <circle cx="47" cy="36" r="2" fill="#dc2626"/>
    <path d="M32 46 L48 46" stroke="#1e293b" stroke-width="3"/>
    <rect x="16" y="66" width="48" height="28" rx="4" fill="#334155" stroke="#1e293b" stroke-width="3"/>
    <rect x="20" y="70" width="40" height="18" fill="#38bdf8"/>
    <path d="M56 18 L66 12 M58 26 L69 24" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  taichi_master: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="6" width="108" height="68" rx="10" fill="#ede9fe" stroke="#1e293b" stroke-width="3"/>
    <circle cx="42" cy="38" r="16" fill="#fed7aa" stroke="#1e293b" stroke-width="3"/>
    <path d="M26 34 Q42 18 58 34" fill="#cbd5e1" stroke="#1e293b" stroke-width="3"/>
    <circle cx="84" cy="40" r="16" fill="#1e293b" stroke="#1e293b" stroke-width="3"/>
    <path d="M84 24 A16 16 0 0 1 84 56 A8 8 0 0 1 84 40 A8 8 0 0 0 84 24" fill="#fff"/>
    <circle cx="84" cy="32" r="3" fill="#1e293b"/>
    <circle cx="84" cy="48" r="3" fill="#fff"/>
  </svg>`,

  pie_director: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="6" width="88" height="88" rx="12" fill="#fef3c7" stroke="#1e293b" stroke-width="3"/>
    <circle cx="40" cy="36" r="16" fill="#fed7aa" stroke="#1e293b" stroke-width="3"/>
    <path d="M24 30 Q40 16 56 30" fill="#475569" stroke="#1e293b" stroke-width="3"/>
    <path d="M32 42 Q40 50 48 42" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <circle cx="68" cy="56" r="18" fill="#fbbf24" stroke="#1e293b" stroke-width="3"/>
    <path d="M68 56 L68 38 A18 18 0 0 1 84 64 Z" fill="#f59e0b" stroke="#1e293b" stroke-width="2"/>
  </svg>`,

  ppt_weaver: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="6" width="88" height="88" rx="12" fill="#ffedd5" stroke="#1e293b" stroke-width="3"/>
    <rect x="18" y="20" width="64" height="44" rx="4" fill="#fff" stroke="#1e293b" stroke-width="3"/>
    <rect x="24" y="28" width="24" height="6" fill="#ea580c"/>
    <polyline points="24,54 38,40 52,48 74,30" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/>
    <text x="26" y="82" font-size="14" font-weight="900" fill="#c2410c">PPT+100</text>
  </svg>`,

  fullstack_horse: `<svg viewBox="0 0 80 120" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="6" width="68" height="108" rx="10" fill="#fde047" stroke="#1e293b" stroke-width="3"/>
    <circle cx="40" cy="40" r="18" fill="#fed7aa" stroke="#1e293b" stroke-width="3"/>
    <path d="M26 36 L34 36 M46 36 L54 36" stroke="#dc2626" stroke-width="4"/>
    <text x="14" y="90" font-size="14" font-weight="900" fill="#1e293b">全栈牛马</text>
  </svg>`,

  parachute_exec: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="6" width="88" height="88" rx="12" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
    <path d="M20 42 Q50 10 80 42 Z" fill="#ef4444" stroke="#1e293b" stroke-width="3"/>
    <line x1="25" y1="42" x2="45" y2="66" stroke="#1e293b" stroke-width="2"/>
    <line x1="75" y1="42" x2="55" y2="66" stroke="#1e293b" stroke-width="2"/>
    <circle cx="50" cy="70" r="12" fill="#1e293b"/>
  </svg>`,

  invisible_slacker: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="6" width="108" height="68" rx="10" fill="#e2e8f0" stroke="#1e293b" stroke-width="3" stroke-dasharray="6 4"/>
    <text x="24" y="46" font-size="16" font-weight="900" fill="#475569">隐形摸鱼王</text>
  </svg>`,

  iced_americano: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <polygon points="18,16 42,16 38,52 22,52" fill="#78350f" stroke="#1e293b" stroke-width="3"/>
    <rect x="16" y="12" width="28" height="6" rx="2" fill="#fff" stroke="#1e293b" stroke-width="2.5"/>
    <line x1="34" y1="4" x2="30" y2="16" stroke="#16a34a" stroke-width="3"/>
  </svg>`,

  mech_keyboard: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="18" width="48" height="24" rx="4" fill="#334155" stroke="#1e293b" stroke-width="3"/>
    <rect x="11" y="23" width="8" height="6" fill="#f43f5e"/>
    <rect x="22" y="23" width="8" height="6" fill="#38bdf8"/>
    <rect x="33" y="23" width="8" height="6" fill="#facc15"/>
    <rect x="14" y="33" width="32" height="5" fill="#e2e8f0"/>
  </svg>`,

  noise_canceling: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 34 A16 16 0 0 1 46 34" fill="none" stroke="#1e293b" stroke-width="4"/>
    <rect x="10" y="30" width="9" height="16" rx="4" fill="#3b82f6" stroke="#1e293b" stroke-width="2.5"/>
    <rect x="41" y="30" width="9" height="16" rx="4" fill="#3b82f6" stroke="#1e293b" stroke-width="2.5"/>
  </svg>`,

  ergonomic_chair: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="20" y="10" width="20" height="24" rx="6" fill="#0d9488" stroke="#1e293b" stroke-width="3"/>
    <rect x="16" y="34" width="28" height="8" rx="3" fill="#0f766e" stroke="#1e293b" stroke-width="3"/>
    <line x1="30" y1="42" x2="30" y2="52" stroke="#1e293b" stroke-width="3"/>
    <line x1="18" y1="52" x2="42" y2="52" stroke="#1e293b" stroke-width="3"/>
  </svg>`,

  blue_light_glasses: `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="8" y="22" width="18" height="14" rx="4" fill="#bae6fd" stroke="#1e293b" stroke-width="3"/>
    <rect x="34" y="22" width="18" height="14" rx="4" fill="#bae6fd" stroke="#1e293b" stroke-width="3"/>
    <line x1="26" y1="28" x2="34" y2="28" stroke="#1e293b" stroke-width="3"/>
  </svg>`,
};

export function getItemSvg(itemId) {
  return SVGS[itemId] || SVGS.intern;
}
