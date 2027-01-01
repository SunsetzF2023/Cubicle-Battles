// Custom bold-ink comic SVG UI icons (replaces system emojis for cohesive game feel)

const UI_ICONS = {
  coin: `<svg viewBox="0 0 24 24" class="ui-ico"><circle cx="12" cy="12" r="10" fill="#facc15" stroke="#1e293b" stroke-width="2.4"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#b45309" stroke-width="1.5"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="900" fill="#78350f">¥</text></svg>`,
  trophy: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M6 4h12v5a6 6 0 0 1-12 0V4z" fill="#fbbf24" stroke="#1e293b" stroke-width="2.2"/><path d="M6 6H3v2a3 3 0 0 0 3 3M18 6h3v2a3 3 0 0 1-3 3" fill="none" stroke="#1e293b" stroke-width="2"/><path d="M12 15v4M8 20h8" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M7 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="#1e293b" stroke-width="2.6"/><rect x="5" y="11" width="14" height="10" rx="2.5" fill="#fbbf24" stroke="#1e293b" stroke-width="2.4"/><circle cx="12" cy="16" r="1.8" fill="#1e293b"/></svg>`,
  unlock: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M7 11V7a5 5 0 0 1 9.5-2" fill="none" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/><rect x="5" y="11" width="14" height="10" rx="2.5" fill="#cbd5e1" stroke="#1e293b" stroke-width="2.4"/><circle cx="12" cy="16" r="1.6" fill="#1e293b"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><polygon points="21,3 21,9.5 14.5,9.5" fill="#22c55e" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  zoom: `<svg viewBox="0 0 24 24" class="ui-ico"><circle cx="10.5" cy="10.5" r="6.5" fill="#bae6fd" stroke="#1e293b" stroke-width="2.5"/><line x1="15.5" y1="15.5" x2="21" y2="21" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/></svg>`,
  sword: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M4 20l5-5m11-11l-7 2-5 5 4 4 5-5 3-7z" fill="#e2e8f0" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/><path d="M7 13l4 4" stroke="#facc15" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  expand: `<svg viewBox="0 0 24 24" class="ui-ico"><rect x="3" y="3" width="18" height="18" rx="3" fill="#fef08a" stroke="#1e293b" stroke-width="2.2"/><path d="M12 7v10M7 12h10" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  rotate: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/><polygon points="21,3 21,9.5 14.5,9.5" fill="#38bdf8" stroke="#1e293b" stroke-width="1.8"/></svg>`,
  sell: `<svg viewBox="0 0 24 24" class="ui-ico"><rect x="3" y="7" width="18" height="13" rx="2.5" fill="#b45309" stroke="#1e293b" stroke-width="2.2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" fill="none" stroke="#1e293b" stroke-width="2.2"/><rect x="10" y="12" width="4" height="3" fill="#facc15" stroke="#1e293b" stroke-width="1.5"/></svg>`,
  book: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M4 5a2 2 0 0 1 2-2h13v17H6a2 2 0 0 0-2 2V5z" fill="#3b82f6" stroke="#1e293b" stroke-width="2.2"/><path d="M8 7h7M8 11h7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M12 20.5S4 14.8 4 9.2A4.5 4.5 0 0 1 12 6.5a4.5 4.5 0 0 1 8 2.7c0 5.6-8 11.3-8 11.3z" fill="#ef4444" stroke="#1e293b" stroke-width="2.2"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" class="ui-ico"><path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z" fill="#38bdf8" stroke="#1e293b" stroke-width="2.2"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" class="ui-ico"><polygon points="13,2 4,14 11,14 10,22 20,10 13,10" fill="#facc15" stroke="#1e293b" stroke-width="2" stroke-linejoin="round"/></svg>`,
  pan: `<svg viewBox="0 0 24 24" class="ui-ico"><circle cx="10" cy="13" r="6.5" fill="#334155" stroke="#1e293b" stroke-width="2.2"/><line x1="15.5" y1="8.5" x2="21" y2="4" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/></svg>`,
  pie: `<svg viewBox="0 0 24 24" class="ui-ico"><circle cx="12" cy="12" r="9" fill="#fbbf24" stroke="#1e293b" stroke-width="2.2"/><path d="M12 12V3a9 9 0 0 1 7.8 4.5L12 12z" fill="#f59e0b" stroke="#1e293b" stroke-width="1.8"/></svg>`,
  fish: `<svg viewBox="0 0 24 24" class="ui-ico"><ellipse cx="11" cy="12" rx="7" ry="5" fill="#38bdf8" stroke="#1e293b" stroke-width="2.2"/><polygon points="17,12 22,8 22,16" fill="#0284c7" stroke="#1e293b" stroke-width="2"/><circle cx="8" cy="11" r="1.3" fill="#1e293b"/></svg>`,
  pua: `<svg viewBox="0 0 24 24" class="ui-ico"><polygon points="12,2 15,8 22,7 17,12 21,18 14,16 11,22 9,16 2,17 6,12 3,6 9,8" fill="#c084fc" stroke="#1e293b" stroke-width="2"/></svg>`,
  next: `<svg viewBox="0 0 24 24" class="ui-ico"><polygon points="5,4 19,12 5,20" fill="#fde047" stroke="#1e293b" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" class="ui-ico"><polygon points="4,9 9,9 14,4 14,20 9,15 4,15" fill="#fde047" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/><path d="M17.5 8.5a5 5 0 0 1 0 7M20 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" class="ui-ico"><polygon points="4,9 9,9 14,4 14,20 9,15 4,15" fill="#94a3b8" stroke="#1e293b" stroke-width="2.2" stroke-linejoin="round"/><line x1="17" y1="9" x2="22" y2="15" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/><line x1="22" y1="9" x2="17" y2="15" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/></svg>`,
};

export function ico(name) {
  return UI_ICONS[name] || "";
}
