const DIAGRAM_ICONS={
 printer:'<path d="M7 8V3h10v5M7 17H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-3"/><path d="M7 14h10v7H7zM17 11h2"/>',
 'wifi-printer':'<path d="M7 10h10v3m-9 8h8v-5H8zM8 18H4V12h16v6h-4"/><path d="M3 5a14 14 0 0 1 18 0M7 8a8 8 0 0 1 10 0"/>',
 scanner:'<path d="M4 14l3-7h10l3 7M2 14h20v6H2zM6 17h3m5 0h5"/>',
 nas:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m6-18v18M6 7h.1M12 7h.1M18 7h.1M6 17h.1M12 17h.1M18 17h.1"/>',
 phone:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M6 7c1 5 4 8 9 9l2-3-3-2-2 2-3-3 1-2-2-2z"/>',
 camera:'<rect x="2" y="5" width="15" height="12" rx="3"/><circle cx="9.5" cy="11" r="3"/><path d="M17 9l5-3v10l-5-3M9 17v4m-4 0h8"/>',
 laptop:'<rect x="4" y="3" width="16" height="13" rx="2"/><path d="M4 16l-3 4h22l-3-4M9 18h6"/>',
 tablet:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M9 5h6m-4 14h2"/>',
 modem:'<rect x="2" y="8" width="20" height="12" rx="3"/><path d="M5 8V3m14 5V3M6 15h.1M10 15h.1M14 15h.1m4-2v4"/>'
};
function diagramIcon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(DIAGRAM_ICONS[k]||DIAGRAM_ICONS.printer)+'</svg>'}
function peripheralIcon(model){return '<span class="network-glyph">'+diagramIcon(mdl(model).glyph)+'</span>'}
