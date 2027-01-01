// 100% unified bold-ink American humor comic card art + custom SVG battle projectiles

const ART_ALIAS = {
  summer_intern: "intern",
  temp_zhao: "outsource_team",
  front_desk: "hrbp",
  grad_slacker: "slacker",
  pantry_auntie: "coffee_machine",
  lucky_tree: "ergonomic_chair",
  credit_stealer: "overtime_coder",
  angry_slicer: "overtime_coder",
  sales_wang: "pie_director",
  telesales_bro: "gossip",
  cs_scapegoat: "old_fox",
  blame_doc: "pressure_cooker",
  at_all_assistant: "gossip",
  nagging_qa: "taichi_master",
  zen_wellness: "slacker",
  security_uncle: "outsource_team",
  pr_firefighter: "old_fox",
  ops_guardian: "fullstack_horse",
  ceo_secretary: "parachute_exec",
  ethics_auditor: "office_emperor",
  support_hero: "taichi_master",
  exec_assistant: "hrbp",
  hr_terminator: "hrbp",
};

export function getItemArtHtml(itemId, cls = "card-art-img") {
  const file = ART_ALIAS[itemId] || itemId;
  return `<img src="./assets/cards/${file}.jpg" alt="${itemId}" class="${cls}" draggable="false" />`;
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
  summer_intern: "folder",
  temp_zhao: "folder",
  front_desk: "paper",
  grad_slacker: "boba",
  pantry_auntie: "boba",
  lucky_tree: "boba",
  overtime_coder: "keyboard",
  credit_stealer: "keyboard",
  angry_slicer: "keyboard",
  pressure_cooker: "pan",
  blame_doc: "pan",
  nagging_qa: "pan",
  taichi_master: "pan",
  pie_director: "pie",
  sales_wang: "pie",
  telesales_bro: "paper",
  cs_scapegoat: "folder",
  ppt_weaver: "chart",
  slacker: "boba",
  zen_wellness: "boba",
  security_uncle: "folder",
  gossip: "paper",
  at_all_assistant: "paper",
  pr_firefighter: "boba",
  fullstack_horse: "keyboard",
  parachute_exec: "pie",
  invisible_slacker: "pan",
  coffee_machine: "boba",
  hrbp: "paper",
  old_fox: "pan",
  outsource_team: "folder",
  office_emperor: "pie",
  ops_guardian: "keyboard",
  ceo_secretary: "pie",
  ethics_auditor: "pan",
  support_hero: "boba",
  exec_assistant: "folder",
  hr_terminator: "paper",
};

export function getProjectileSvg(itemId) {
  return PROJ_SVGS[PROJ_MAP[itemId] || "folder"];
}
