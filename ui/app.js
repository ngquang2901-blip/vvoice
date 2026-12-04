'use strict';
// VVoice — renderer (personal, non-commercial OmniVoice studio). Vanilla JS, no deps. All server text goes through textContent (h()).
const API = (window.vc && window.vc.engineUrl) || location.origin;
window.__errors = [];
window.addEventListener('error', e => window.__errors.push(String(e.message)));
window.addEventListener('unhandledrejection', e => window.__errors.push('rej: ' + (e.reason && e.reason.message || JSON.stringify(e.reason))));

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
const P = {
  voices: '<g mask="url(#vv-hood-cut)"><g class="vv-ring"><circle cx="12" cy="9.4" r="6.8" stroke-width="1.5"/><path d="M11.00 2.27L12.00 0.10L13.00 2.27ZM14.70 2.72L16.65 1.35L16.43 3.73ZM17.67 4.97L20.05 4.75L18.68 6.70ZM19.13 8.40L21.30 9.40L19.13 10.40ZM18.68 12.10L20.05 14.05L17.67 13.83ZM16.43 15.07L16.65 17.45L14.70 16.08ZM13.00 16.53L12.00 18.70L11.00 16.53ZM9.30 16.08L7.35 17.45L7.57 15.07ZM6.33 13.83L3.95 14.05L5.32 12.10ZM4.87 10.40L2.70 9.40L4.87 8.40ZM5.32 6.70L3.95 4.75L6.33 4.97ZM7.57 3.73L7.35 1.35L9.30 2.72Z" fill="currentColor" stroke="none"/></g></g><path d="M12 4.4C10.3 5.1 9.3 7 9.3 9.4L9.2 11.8C7.6 12.6 6.3 13.6 5.7 15.2L3.4 23.2H20.6L18.3 15.2C17.7 13.6 16.4 12.6 14.8 11.8L14.7 9.4C14.7 7 13.7 5.1 12 4.4ZM12 6.8C11.1 7.2 10.6 8.2 10.6 9.4L10.9 11.1 12 12 13.1 11.1 13.4 9.4C13.4 8.2 12.9 7.2 12 6.8ZM12 13.6 10.9 23.2H13.1Z" fill="currentColor" stroke="none" fill-rule="evenodd"/>',
  speech: '<circle cx="12" cy="12" r="8.4" stroke-width="1.6"/><path class="vv-sr-rays" d="M12 .4v1.8M12 21.8v1.8M.4 12h1.8M21.8 12h1.8" stroke-width="1.4"/><rect class="vv-sr-bar b0" style="transform-origin:7.6px 12px" x="6.8999999999999995" y="10.5" width="1.4" height="3" rx=".7" fill="currentColor" stroke="none"/><rect class="vv-sr-bar b1" style="transform-origin:10px 12px" x="9.3" y="8.8" width="1.4" height="6.4" rx=".7" fill="currentColor" stroke="none"/><rect class="vv-sr-bar b2" style="transform-origin:12.4px 12px" x="11.700000000000001" y="7.7" width="1.4" height="8.6" rx=".7" fill="currentColor" stroke="none"/><rect class="vv-sr-bar b3" style="transform-origin:14.8px 12px" x="14.100000000000001" y="9.3" width="1.4" height="5.4" rx=".7" fill="currentColor" stroke="none"/><rect class="vv-sr-bar b4" style="transform-origin:17.2px 12px" x="16.5" y="10.7" width="1.4" height="2.6" rx=".7" fill="currentColor" stroke="none"/><path class="vv-spark" style="transform-origin:20.6px 3.4px" d="M20.6 2.0Q20.992 3.008 22.0 3.4Q20.992 3.792 20.6 4.8Q20.208000000000002 3.792 19.200000000000003 3.4Q20.208000000000002 3.008 20.6 2.0Z" fill="currentColor" stroke="none"/>',
  dub: '<ellipse class="vv-halo" cx="12" cy="3" rx="4.2" ry="1.3" stroke-width="1.5"/><g class="vv-clap"><path class="vv-arm" d="M3 7.6h18v2.8H3z M6.3 7.6h2.3l-1.7 2.8H4.6z M11.3 7.6h2.3l-1.7 2.8H9.6z M16.3 7.6h2.3l-1.7 2.8h-2.3z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" fill-rule="evenodd"/><rect x="3.6" y="11.6" width="16.8" height="10" rx="1.8" stroke-width="1.8"/><rect class="vv-bar b0" style="transform-origin:6.8px 16.6px" x="6.1" y="15.400000000000002" width="1.4" height="2.4" rx=".7" fill="currentColor" stroke="none"/><rect class="vv-bar b1" style="transform-origin:9.299999999999999px 16.6px" x="8.6" y="14.400000000000002" width="1.4" height="4.4" rx=".7" fill="currentColor" stroke="none"/><rect class="vv-bar b2" style="transform-origin:11.799999999999999px 16.6px" x="11.1" y="13.600000000000001" width="1.4" height="6.0" rx=".7" fill="currentColor" stroke="none"/><rect class="vv-bar b3" style="transform-origin:14.299999999999999px 16.6px" x="13.6" y="14.600000000000001" width="1.4" height="4.0" rx=".7" fill="currentColor" stroke="none"/><rect class="vv-bar b4" style="transform-origin:16.8px 16.6px" x="16.1" y="15.200000000000001" width="1.4" height="2.8" rx=".7" fill="currentColor" stroke="none"/></g><path class="vv-spark" style="transform-origin:21.6px 3.6px" d="M21.6 2.0Q22.048000000000002 3.152 23.200000000000003 3.6Q22.048000000000002 4.048 21.6 5.2Q21.152 4.048 20.0 3.6Q21.152 3.152 21.6 2.0Z" fill="currentColor" stroke="none"/><path class="vv-spark s2" style="transform-origin:2.4px 4.4px" d="M2.4 3.3000000000000003Q2.708 4.0920000000000005 3.5 4.4Q2.708 4.708 2.4 5.5Q2.0919999999999996 4.708 1.2999999999999998 4.4Q2.0919999999999996 4.0920000000000005 2.4 3.3000000000000003Z" fill="currentColor" stroke="none"/>',
  book: '<path class="vv-note n1" style="transform-origin:6.4px 7.6px" d="M7.6000000000000005 3.3999999999999995v4.1a1.5 1.2 0 1 1-1-1.1V3.0l3 1v1.4Z" fill="currentColor" stroke="none"/><path class="vv-note n2" style="transform-origin:15.4px 5.4px" d="M16.6 1.2000000000000002v4.1a1.5 1.2 0 1 1-1-1.1V0.8000000000000007l3 1v1.4Z" fill="currentColor" stroke="none"/><path class="vv-spark" style="transform-origin:11.4px 3px" d="M11.4 1.5Q11.82 2.58 12.9 3Q11.82 3.42 11.4 4.5Q10.98 3.42 9.9 3Q10.98 2.58 11.4 1.5Z" fill="currentColor" stroke="none"/><path d="M11.3 11.3C9.2 9.9 6.2 9.5 2.6 10v11.2c3.6-.5 6.6-.1 8.7 1.3zM4.4 13.4c1.8-.1 3.4.2 4.9.9v.7c-1.5-.7-3.1-1-4.9-.9zM4.4 16.2c1.8-.1 3.4.2 4.9.9v.7c-1.5-.7-3.1-1-4.9-.9z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" fill-rule="evenodd"/><path d="M12.7 11.3c2.1-1.4 5.1-1.8 8.7-1.3v11.2c-3.6-.5-6.6-.1-8.7 1.3zM19.6 13.4c-1.8-.1-3.4.2-4.9.9v.7c1.5-.7 3.1-1 4.9-.9zM19.6 16.2c-1.8-.1-3.4.2-4.9.9v.7c1.5-.7 3.1-1 4.9-.9z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" fill-rule="evenodd"/><path class="vv-page" d="M12.7 11.3c2.1-1.4 5.1-1.8 8.7-1.3v11.2c-3.6-.5-6.6-.1-8.7 1.3z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><path d="M12 22.4v1.6l.8-.6.8.6v-1.9" fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round"/>',
  mic: '<g class="vv-quill"><path d="M21.5 1.8C15.5 2.4 11.6 6 10.2 11.6c3.6-.2 7.4-2.8 8.8-6-1.2.4-2.3.5-3.1.2 1.9-.7 4.1-1.9 5.6-4z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><path d="M10.7 11.1 5.2 16.8" stroke-width="1.7"/></g><path d="M3.6 14.2h3.6v1.2c1.6.5 2.6 1.9 2.6 3.6v1.3a1.5 1.5 0 0 1-1.5 1.5H2.5A1.5 1.5 0 0 1 1 20.3V19c0-1.7 1-3.1 2.6-3.6zM2.4 18.3h6.4v1.1H2.4z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" fill-rule="evenodd"/><path class="vv-ink" d="M11.4 20.4c.9-1.8 1.9-1.8 2.4 0s1.6 1.8 2.4 0 1.6-1.8 2.4 0 1.5 1.6 2.4-.2" stroke-width="1.5"/><path class="vv-spark" style="transform-origin:3.6px 4.4px" d="M3.6 2.5000000000000004Q4.132 3.8680000000000003 5.5 4.4Q4.132 4.932 3.6 6.300000000000001Q3.068 4.932 1.7000000000000002 4.4Q3.068 3.8680000000000003 3.6 2.5000000000000004Z" fill="currentColor" stroke="none"/><path class="vv-spark s2" style="transform-origin:7.6px 1.8px" d="M7.6 0.8Q7.88 1.52 8.6 1.8Q7.88 2.08 7.6 2.8Q7.319999999999999 2.08 6.6 1.8Q7.319999999999999 1.52 7.6 0.8Z" fill="currentColor" stroke="none"/>',
  gear: '<g class="vv-gear"><path d="M9.65 4.98L10.81 4.49L10.76 1.88L13.24 1.88L13.19 4.49L14.35 4.98L15.30 5.38L16.47 5.85L18.28 3.96L20.04 5.72L18.15 7.53L18.62 8.70L19.02 9.65L19.51 10.81L22.12 10.76L22.12 13.24L19.51 13.19L19.02 14.35L18.62 15.30L18.15 16.47L20.04 18.28L18.28 20.04L16.47 18.15L15.30 18.62L14.35 19.02L13.19 19.51L13.24 22.12L10.76 22.12L10.81 19.51L9.65 19.02L8.70 18.62L7.53 18.15L5.72 20.04L3.96 18.28L5.85 16.47L5.38 15.30L4.98 14.35L4.49 13.19L1.88 13.24L1.88 10.76L4.49 10.81L4.98 9.65L5.38 8.70L5.85 7.53L3.96 5.72L5.72 3.96L7.53 5.85L8.70 5.38ZM8.60 12a3.4 3.4 0 1 0 6.80 0a3.4 3.4 0 1 0 -6.80 0Z" fill="currentColor" stroke="currentColor" stroke-width=".7" stroke-linejoin="round" fill-rule="evenodd"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/></g>',
  micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
  dl: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  up: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  wand: '<path d="M4 20L15 9M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 12l.7 1.3L21 14l-1.3.7L19 16l-.7-1.3L17 14l1.3-.7z"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  wave: '<path d="M3 12h2l2-6 4 12 3-9 2 3h5"/>', sun: '<path d="M12 2.5c.7 6.2 3.3 8.8 9.5 9.5-6.2.7-8.8 3.3-9.5 9.5-.7-6.2-3.3-8.8-9.5-9.5 6.2-.7 8.8-3.3 9.5-9.5z"/>', moon: '<path d="M18.5 15.2A7.8 7.8 0 1 1 10.3 4a6.3 6.3 0 0 0 8.2 11.2z"/><path d="M18 3.5l.5 1.6 1.6.5-1.6.5-.5 1.6-.5-1.6-1.6-.5 1.6-.5z"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};
const P_DARK = { // fallen-angel versions of the navigation icons (broken halo, jagged wave, cracked film, moon book, falling feather, thorn ring)
  voices: '<g mask="url(#vv-hood-cut)"><g class="vv-shard s0"><path d="M5.30 8.22A6.8 6.8 0 0 1 11.05 2.67" stroke-width="1.7"/><path d="M4.93 8.03L2.96 6.46L5.47 6.36ZM6.10 5.27L4.94 3.04L7.28 3.97ZM8.29 3.23L8.14 0.72L9.89 2.51Z" fill="currentColor" stroke="none"/></g><g class="vv-shard s1"><path d="M12.71 2.64A6.8 6.8 0 0 1 18.65 7.99" stroke-width="1.7"/><path d="M14.11 2.51L15.86 0.72L15.71 3.23ZM16.72 3.97L19.06 3.04L17.90 5.27ZM18.53 6.36L21.04 6.46L19.07 8.03Z" fill="currentColor" stroke="none"/></g><g class="vv-shard s2"><path d="M18.80 9.64A6.8 6.8 0 0 1 14.33 15.79" stroke-width="1.7"/><path d="M18.63 12.21L20.23 14.15L17.75 13.73ZM16.91 14.67L17.58 17.09L15.49 15.70Z" fill="currentColor" stroke="none"/></g><g class="vv-shard s3"><path d="M9.67 15.79A6.8 6.8 0 0 1 5.20 9.64" stroke-width="1.7"/><path d="M8.51 15.70L6.42 17.09L7.09 14.67ZM6.25 13.73L3.77 14.15L5.37 12.21Z" fill="currentColor" stroke="none"/></g></g><path d="M12 4.4C10.3 5.1 9.3 7 9.3 9.4L9.2 11.8C7.6 12.6 6.3 13.6 5.7 15.2L3.4 23.2H20.6L18.3 15.2C17.7 13.6 16.4 12.6 14.8 11.8L14.7 9.4C14.7 7 13.7 5.1 12 4.4ZM12 6.8C11.1 7.2 10.6 8.2 10.6 9.4L10.9 11.1 12 12 13.1 11.1 13.4 9.4C13.4 8.2 12.9 7.2 12 6.8ZM12 13.6 10.9 23.2H13.1Z" fill="currentColor" stroke="none" fill-rule="evenodd"/>',
  speech: '<g class="vv-sr-thorn"><circle cx="12" cy="12" r="8" stroke-width="1.7"/><path d="M10.98 3.66L12.00 1.00L13.02 3.66ZM15.28 4.27L17.50 2.47L17.06 5.29ZM18.71 6.94L21.53 6.50L19.73 8.72ZM20.34 10.98L23.00 12.00L20.34 13.02ZM19.73 15.28L21.53 17.50L18.71 17.06ZM17.06 18.71L17.50 21.53L15.28 19.73ZM13.02 20.34L12.00 23.00L10.98 20.34ZM8.72 19.73L6.50 21.53L6.94 18.71ZM5.29 17.06L2.47 17.50L4.27 15.28ZM3.66 13.02L1.00 12.00L3.66 10.98ZM4.27 8.72L2.47 6.50L5.29 6.94ZM6.94 5.29L6.50 2.47L8.72 4.27Z" fill="currentColor" stroke="none"/></g><path class="vv-sr-wf" pathLength="1" d="M6 12h1.4l1.2-3 1.6 6.4 1.8-9 1.8 10.4 1.6-7.6 1.2 2.8H18" stroke-width="1.5"/><circle class="vv-ember e1" cx="21.8" cy="2.6" r=".6" fill="currentColor" stroke="none"/>',
  dub: '<g class="vv-clap"><g class="vv-arm"><path d="M3 7.6h18v2.8H3z M6.3 7.6h2.3l-1.7 2.8H4.6z M11.3 7.6h2.3l-1.7 2.8H9.6z M16.3 7.6h2.3l-1.7 2.8h-2.3z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" fill-rule="evenodd"/><path d="M4.2 7.6C3.4 6 3.6 4.4 5 3.2c-.2 1.4.2 2.8 1.4 4.4ZM19.8 7.6c.8-1.6.6-3.2-.8-4.4.2 1.4-.2 2.8-1.4 4.4Z" fill="currentColor" stroke="none"/></g><path class="vv-half hl" d="M11.6 11.6H5.4a1.8 1.8 0 0 0-1.8 1.8v6.4a1.8 1.8 0 0 0 1.8 1.8h5.4" stroke-width="1.8"/><path class="vv-half hl" d="M11.6 11.6l-1.4 3 1.8 2.8-1.2 4" stroke-width="1"/><path class="vv-half hr" d="M12.6 11.6h6a1.8 1.8 0 0 1 1.8 1.8v6.4a1.8 1.8 0 0 1-1.8 1.8h-7.6" stroke-width="1.8"/><path class="vv-half hr" d="M12.6 11.6l-1.4 3 1.8 2.8-1.2 4" stroke-width="1"/><path class="vv-bar b0" style="transform-origin:6.8px 16.6px" d="M6.1 16.000000000000004l.7-.6.7.6V17.2l-.7.6-.7-.6Z" fill="currentColor" stroke="none"/><path class="vv-bar b1" style="transform-origin:9.299999999999999px 16.6px" d="M8.6 15.000000000000002l.7-.6.7.6V18.2l-.7.6-.7-.6Z" fill="currentColor" stroke="none"/><path class="vv-bar b2" style="transform-origin:11.799999999999999px 16.6px" d="M11.1 14.200000000000001l.7-.6.7.6V19.0l-.7.6-.7-.6Z" fill="currentColor" stroke="none"/><path class="vv-bar b3" style="transform-origin:14.299999999999999px 16.6px" d="M13.6 15.200000000000001l.7-.6.7.6V18.0l-.7.6-.7-.6Z" fill="currentColor" stroke="none"/><path class="vv-bar b4" style="transform-origin:16.8px 16.6px" d="M16.1 15.8l.7-.6.7.6V17.4l-.7.6-.7-.6Z" fill="currentColor" stroke="none"/></g><circle class="vv-ember e1" cx="21.4" cy="4.2" r="0.8" fill="currentColor" stroke="none"/><circle class="vv-ember e2" cx="2.4" cy="5.6" r="0.6" fill="currentColor" stroke="none"/><circle class="vv-ember e3" cx="22.6" cy="9" r="0.5" fill="currentColor" stroke="none"/>',
  book: '<path class="vv-glow" d="M6.2 4.2h13v13.4h-13z" stroke-width="1.1"/><path class="vv-glow vv-rune" d="M8.6 7.6l1.2 1.6 1.2-1.6M12.4 7.6v2.2M14 7.8h1.8M8.6 11.2h7.8M9 13.6l1-1 1 1 1-1 1 1" stroke-width="1.2"/><path d="M4 4.6a1.4 1.4 0 0 1 1.4-1.4v15H4z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><path class="vv-cover" d="M5.4 3.4h13a1.4 1.4 0 0 1 1.4 1.4v13.4H5.4zM14.4 6a4.4 4.4 0 1 0 2.2 8.2 3.6 3.6 0 0 1-2.2-8.2zM17.6 4.4h1.2v1.2zM17.6 17.2h1.2V16z" fill="currentColor" stroke="none" fill-rule="evenodd"/><path class="vv-strap" d="M19.8 9.4h1.6a.8.8 0 0 1 .8.8v2.4a.8.8 0 0 1-.8.8h-1.6" stroke-width="1.5"/><circle class="vv-strap" cx="21.6" cy="11.4" r=".55" fill="currentColor" stroke="none"/><path d="M5 20.6h14.8M5 18.4a1.1 1.1 0 0 0 0 2.2" stroke-width="1.6"/><path class="vv-spark s3" style="transform-origin:2.2px 2.6px" d="M2.2 1.4000000000000001Q2.536 2.2640000000000002 3.4000000000000004 2.6Q2.536 2.936 2.2 3.8Q1.864 2.936 1.0000000000000002 2.6Q1.864 2.2640000000000002 2.2 1.4000000000000001Z" fill="currentColor" stroke="none"/><circle class="vv-ember e1" cx="22.4" cy="2.6" r="0.7" fill="currentColor" stroke="none"/><circle class="vv-ember e2" cx="21.6" cy="19.6" r="0.5" fill="currentColor" stroke="none"/>',
  mic: '<g class="vv-quill"><path d="M21.5 1.8C15.5 2.4 11.6 6 10.2 11.6l1.3-1.1.4 1.1 1.2-1.4.6 1 1.3-1.6.8.6 1.1-1.8 1 .2.9-1.9c-.9-.1-1.7 0-2.4.1l1.8-1.4-1.1-.3 2.3-1-.9-.6c1.7-.7 3-1.8 4-3.6z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><path d="M10.7 11.1 5.2 16.8" stroke-width="1.7"/></g><path d="M3.6 14.2h3.6v1.2c1.6.5 2.6 1.9 2.6 3.6v1.3a1.5 1.5 0 0 1-1.5 1.5H2.5A1.5 1.5 0 0 1 1 20.3V19c0-1.7 1-3.1 2.6-3.6zM5 16.2l.9 1.5-.9 1.3 1 1.4-.4 1.1-.6-1.2-1-1.3.9-1.4z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" fill-rule="evenodd"/><path class="vv-drip d1" d="M2.6 21.4c0 1 .2 1.6.6 1.6s.6-.6.6-1.6z" fill="currentColor" stroke="none"/><path class="vv-drip d2" d="M7.4 21.4c0 .6.2 1 .5 1s.5-.4.5-1z" fill="currentColor" stroke="none"/><circle class="vv-drop" cx="3.2" cy="23.4" r=".6" fill="currentColor" stroke="none"/><path class="vv-ink" d="M11.2 21l1.4-1.6 1.2 1.8 1.4-2 1.2 2 1.4-2 1.2 1.8 1.4-1.6" stroke-width="1.4"/><circle class="vv-ember e1" cx="3.4" cy="5.4" r="0.8" fill="currentColor" stroke="none"/><circle class="vv-ember e2" cx="6.8" cy="2.6" r="0.55" fill="currentColor" stroke="none"/><circle class="vv-ember e3" cx="1.6" cy="9" r="0.5" fill="currentColor" stroke="none"/>',
  gear: '<g class="vv-gear"><path d="M10.50 4.96L13.17 0.86L13.50 4.96ZM14.93 5.42L19.49 3.68L17.35 7.18ZM18.24 8.40L22.96 9.67L19.16 11.25ZM19.16 12.75L22.23 16.56L18.24 15.60ZM17.35 16.82L17.60 21.70L14.93 18.58ZM13.50 19.04L10.83 23.14L10.50 19.04ZM9.07 18.58L4.51 20.32L6.65 16.82ZM5.76 15.60L1.04 14.33L4.84 12.75ZM4.84 11.25L1.77 7.44L5.76 8.40ZM6.65 7.18L6.40 2.30L9.07 5.42Z" fill="currentColor" stroke="none"/><path d="M4.10 12a7.9 7.9 0 1 0 15.80 0a7.9 7.9 0 1 0 -15.80 0ZM8.50 12a3.5 3.5 0 1 0 7.00 0a3.5 3.5 0 1 0 -7.00 0Z" fill="currentColor" stroke="none" fill-rule="evenodd"/><path d="M12.00 10.10L12.49 11.51L13.90 12.00L12.49 12.49L12.00 13.90L11.51 12.49L10.10 12.00L11.51 11.51Z" fill="currentColor" stroke="none"/></g>',
};
const icon = (n, size) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); if (size) { s.style.width = s.style.height = size + 'px'; } s.innerHTML = P_DARK[n] ? '<g class="ic-l">' + P[n] + '</g><g class="ic-d">' + P_DARK[n] + '</g>' : (P[n] || ''); return s; }; // P is a static, trusted table
const btn = (label, o = {}) => h('button', { class: 'btn ' + (o.cls || ''), type: 'button', 'aria-label': o.aria || label || null, title: o.title || null, onclick: o.onclick, disabled: o.disabled }, o.icon ? icon(o.icon) : null, label);
const initials = n => (String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('') || '?').toUpperCase();
const srtT = s => { const ms = Math.round(Math.max(0, +s || 0) * 1000), p = (n, w = 2) => String(n).padStart(w, '0'); return p(Math.floor(ms / 3600000)) + ':' + p(Math.floor(ms / 60000) % 60) + ':' + p(Math.floor(ms / 1000) % 60) + ',' + p(ms % 1000, 3); };
const fmtT = s => { s = Math.max(0, +s || 0); const m = Math.floor(s / 60); return m + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
const fmtDur = s => { s = Math.round(+s || 0); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };
const fmtSize = mb => mb >= 1024 ? (mb / 1024).toFixed(1) + ' GB' : Math.round(mb) + ' MB';
const fmtDate = v => { const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v); return isNaN(d) ? '' : d.toLocaleString('vi-VN'); };
const firstArray = (o, ...keys) => { if (Array.isArray(o)) return o; for (const k of keys) if (o && Array.isArray(o[k])) return o[k]; for (const k in o || {}) if (Array.isArray(o[k])) return o[k]; return []; };

function toast(msg, type, onclick) {
  const t = h('div', { class: 'toast ' + (type || '') + (onclick ? ' click' : ''), role: 'status', onclick: onclick ? () => { t.remove(); onclick(); } : null }, msg);
  $('#toasts').append(t); setTimeout(() => leave(t), onclick ? 9000 : 4500);
}
/* ---------- motion helpers (styles + timings per theme live in app.css; prefers-reduced-motion turns them off) ---------- */
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// staggered rise of an element's children (page change, settings section, voice detail)
function enter(el) { if (!el) return; el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); clearTimeout(el.__enterT); el.__enterT = setTimeout(() => el.classList.remove('enter'), 1400); }
// fade an element out before removing it
function leave(el) { if (!el.isConnected) return; if (reduceMotion()) { el.remove(); return; } el.classList.add('leaving'); setTimeout(() => el.remove(), 260); }

function modal(title, bodyNodes, actions, onclose) {
  const bg = h('div', { class: 'modal-bg', onmousedown: e => { if (e.target === bg) close(); } });
  const close = () => { bg.remove(); document.removeEventListener('keydown', esc); if (onclose) onclose(); };
  const esc = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc);
  bg.append(h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('h2', null, title), bodyNodes, h('div', { class: 'row' }, actions(close))));
  $('#modal-root').append(bg);
  const f = bg.querySelector('input,button'); if (f) f.focus();
  return close;
}
const confirmBox = (title, msg) => new Promise(res => {
  let done = false; const fin = v => { if (!done) { done = true; res(v); } };
  modal(title, h('p', null, msg), close => [btn('Hủy', { onclick: close }), btn('Xóa', { cls: 'danger', onclick: () => { fin(true); close(); } })], () => fin(false));
});

/* ---------- api + jobs ---------- */
async function api(path, o = {}) {
  const init = { method: o.method || 'GET', headers: {} };
  if (o.json !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(o.json); }
  if (o.form) init.body = o.form;
  let r;
  try { r = await fetch(API + path, init); } catch (e) { refreshHealth(); throw { error: 'network', message: 'Không kết nối được engine' }; }
  if (!r.ok) {
    let b = {}; try { b = await r.json(); } catch (e) { /* non-json */ }
    const err = { status: r.status, error: b.error || 'http_' + r.status, message: b.message || 'Lỗi ' + r.status };
    throw err;
  }
  if (o.raw) return r;
  return (r.headers.get('content-type') || '').includes('json') ? r.json() : r;
}
function progressBox() {
  const fill = h('i'), msg = h('div', { class: 'pmsg' });
  const el = h('div', { class: 'progress', role: 'status' }, h('div', { class: 'bar' }, fill), msg);
  el.set = (p, m) => { const n = Math.round((p || 0) * 100); fill.style.width = n + '%'; msg.textContent = n + '% · ' + (m || ''); };
  el.set(0, 'Đang chờ…');
  return el;
}
async function runJob(path, opts, prog) {
  const { job_id } = await api(path, opts);
  for (;;) {
    const j = await api('/jobs/' + job_id);
    if (prog) prog.set(j.progress, j.message);
    if (j.status === 'done') return j.result;
    if (j.status === 'error') {
      const e = j.error || {}; const err = { error: e.error || 'job_error', message: e.message || 'Tác vụ thất bại' };
      throw err;
    }
    await sleep(700);
  }
}
// Runs fn with the button disabled; shows an error toast.
async function busy(b, fn) {
  b.disabled = true;
  try { return await fn(); } catch (e) { toast((e && e.message) || String(e), 'err'); } finally { b.disabled = false; }
}
function withProgress(host, fn) { const p = progressBox(); host.append(p); return fn(p).finally(() => p.remove()); }

/* ---------- state ---------- */
const S = { health: null, voices: [], langs: null, settings: null, attrs: null, speechText: '', speechVoice: null, speechLang: '', speechInstruct: '', dub: null, abScript: '', abVoice: null, abLang: '', setSec: 'general', voiceSel: null, voiceTab: 'clone', tUrls: {} };
async function loadVoices() { try { S.voices = (await api('/voices')).voices || []; } catch (e) { /* toast already via caller */ } return S.voices; }
async function loadLangs() {
  if (!S.langs) { try { S.langs = await api('/languages'); } catch (e) { S.langs = { tts: [{ code: 'vi', name: 'Tiếng Việt' }, { code: 'en', name: 'English' }], translation: [] }; } }
  return S.langs;
}
const voiceName = id => (S.voices.find(v => v.id === id) || {}).name || id;
// 646 OmniVoice languages: common ones first (optgroup), then all the rest alphabetically.
function langSelect(list, value, extra) {
  const s = h('select', { 'aria-label': 'Ngôn ngữ' });
  if (extra) s.append(h('option', { value: extra[0] }, extra[1]));
  const common = (list || []).filter(l => l.common), rest = (list || []).filter(l => !l.common);
  const opt = l => h('option', { value: l.code, selected: l.code === value }, l.name);
  if (common.length && rest.length) s.append(h('optgroup', { label: 'Thường dùng' }, common.map(opt)), h('optgroup', { label: 'Tất cả ngôn ngữ (' + rest.length + ')' }, rest.map(opt)));
  else s.append(...(list || []).map(opt));
  if (value != null) s.value = value;
  return s;
}
// A select plus a filter box: typing narrows the 646 languages.
function langPicker(list, value, extra) {
  const sel = langSelect(list, value, extra);
  const q = h('input', { type: 'search', placeholder: 'Lọc ngôn ngữ…', 'aria-label': 'Lọc ngôn ngữ', style: 'margin-bottom:6px' });
  q.addEventListener('input', () => {
    const t = q.value.trim().toLowerCase(); const cur = sel.value;
    const f = t ? (list || []).filter(l => l.name.toLowerCase().includes(t) || l.code.toLowerCase() === t).map(l => ({ ...l, common: false })) : list;
    const fresh = langSelect(f, cur, extra); sel.replaceChildren(...fresh.childNodes);
    if ([...sel.options].some(o => o.value === cur)) sel.value = cur; else if (t && sel.options.length > (extra ? 1 : 0)) sel.selectedIndex = extra ? 1 : 0;
    sel.dispatchEvent(new Event('change'));
  });
  const box = h('div', null, q, sel); box.select = sel; return box;
}
async function loadAttrs() { if (!S.attrs) { try { S.attrs = await api('/design/attributes'); } catch (e) { S.attrs = { groups: [], tags: [], params: {} }; } } return S.attrs; }

const variantsSelect = () => h('select', { 'aria-label': 'Số bản', title: 'Mỗi bản dùng một seed khác để chọn bản ưng nhất' }, [1, 2, 3, 4].map(n => h('option', { value: String(n) }, n === 1 ? '1 bản' : n + ' bản (so sánh)')));
const lockSeed = seed => { const p = getParams(); p.seed = +seed; setParams(p); toast('Đã khóa seed ' + seed + '. Bỏ khóa ở Cài đặt → Cách đọc.', 'ok'); };
// several variants only make sense with different seeds: a locked seed is ignored when more than 1 is asked for
const variantParams = n => { const p = getParams(); if (n > 1) delete p.seed; return p; };

/* ---------- OmniVoice generation parameters (saved on this machine, used by every page) ---------- */
// Plain-language controls over OmniVoice's generation fields. Absent key = model default.
const P_NAMES = { num_step: 'Độ kỹ', guidance_scale: 'Giống giọng mẫu', class_temperature: 'Độ biến tấu', seed: 'Khóa seed', denoise: 'Lọc nhiễu', normalize_numbers: 'Đọc số thành chữ', t_shift: 't_shift', position_temperature: 'Nhiệt độ vị trí', layer_penalty_factor: 'Phạt lớp codebook' };
const P_SLIDERS = [
  ['guidance_scale', 'Giống giọng mẫu', 'Bám theo giọng mẫu và văn bản đến đâu. Kéo cao quá giọng dễ gắt, rè.', 2.0, 1, 4, 0.1, 'Tự nhiên', 'Bám sát'],
  ['class_temperature', 'Độ biến tấu', 'Mỗi lần đọc khác nhau nhiều hay ít. Để ở Ổn định thì lần nào đọc cũng gần giống nhau.', 0, 0, 1, 0.05, 'Ổn định', 'Phong phú'],
];
const P_ADVANCED = [
  ['t_shift', 't_shift', 'Phân bổ các bước khuếch tán', 0.1, 0.01, 1, 0.01],
  ['position_temperature', 'Nhiệt độ vị trí', 'Thứ tự sinh token', 5, 0, 20, 0.5],
  ['layer_penalty_factor', 'Phạt lớp codebook', 'Ưu tiên lớp âm thô trước lớp chi tiết', 5, 0, 20, 0.5],
];
const getParams = () => { try { return JSON.parse(localStorage.getItem('vv.params') || '{}') || {}; } catch (e) { return {}; } };
const setParams = p => localStorage.setItem('vv.params', JSON.stringify(p));
function paramsPanel(onchange) {
  const box = h('div', { class: 'pp' });
  const put = (k, v, def) => { const p = getParams(); if (v === undefined || v === '' || v === def) delete p[k]; else p[k] = v; setParams(p); onchange && onchange(); summary(); };
  const sumEl = h('span', { class: 'muted small grow' });
  function summary() { const ks = Object.keys(getParams()); sumEl.textContent = ks.length ? 'Đang khác mặc định: ' + ks.map(k => P_NAMES[k] || k).join(', ') : 'Đang dùng toàn bộ mặc định.'; }
  const group = (title, desc, ...kids) => h('section', { class: 'pgroup' }, h('div', { class: 'pg-h' }, title), desc ? h('p', { class: 'muted small pg-d' }, desc) : null, kids);
  function draw() {
    const cur = getParams(); box.replaceChildren();
    // 1) how it reads
    const steps = h('select', { 'aria-label': 'Độ kỹ' }, [['', 'Theo "Chất lượng" ở Cài đặt → Chung'], ['16', 'Nhanh (16 bước)'], ['32', 'Cân bằng (32 bước)'], ['48', 'Kỹ (48 bước)'], ['64', 'Rất kỹ (64 bước, chậm)']].map(([v, l]) => h('option', { value: v }, l)));
    steps.value = cur.num_step != null ? String(cur.num_step) : '';
    if (steps.value !== String(cur.num_step ?? '')) steps.value = '';
    steps.addEventListener('change', () => put('num_step', steps.value ? +steps.value : undefined));
    const sliders = P_SLIDERS.map(([k, label, hint, def, min, max, step, lo, hi]) => {
      const v = cur[k] ?? def, val = h('span', { class: 'pv' });
      const r = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(v), 'aria-label': label });
      const show = () => { const x = +r.value; val.textContent = x.toFixed(step < 0.1 ? 2 : 1) + (Math.abs(x - def) < 1e-9 ? ' · mặc định' : ''); };
      r.addEventListener('input', show); r.addEventListener('change', () => put(k, Math.abs(+r.value - def) < 1e-9 ? undefined : +r.value)); show();
      return h('div', { class: 'pslider' }, h('div', { class: 'row' }, h('span', { class: 'pl grow' }, label), val), r,
        h('div', { class: 'pends' }, h('span', null, lo), h('span', null, hi)), h('div', { class: 'muted small' }, hint));
    });
    box.append(group('Giọng đọc', null,
      h('div', { class: 'pslider' }, h('div', { class: 'row' }, h('span', { class: 'pl grow' }, 'Độ kỹ')), steps, h('div', { class: 'muted small', style: 'margin-top:6px' }, 'Càng kỹ giọng càng mượt nhưng tạo càng lâu.')),
      sliders));
    // 2) options
    const sw = (k, def, label, hint) => { const c = h('input', { type: 'checkbox', checked: cur[k] === undefined ? def : !!cur[k] }); c.addEventListener('change', () => put(k, c.checked === def ? undefined : c.checked));
      return h('div', { class: 'pswitch' }, h('label', { class: 'switch' }, c, label), h('div', { class: 'muted small' }, hint)); };
    box.append(group('Tùy chọn', null,
      sw('normalize_numbers', false, 'Đọc số thành chữ', 'Đổi 2026 thành "hai nghìn không trăm hai mươi sáu" trước khi đọc. Bật nếu model đọc số kiểu từng chữ số. Không áp dụng cho tiếng Trung.'),
      sw('denoise', true, 'Lọc nhiễu khi tạo giọng', 'Nên để bật.')));
    // 3) seed
    const seedIn = h('input', { type: 'number', min: '0', max: '2147483647', placeholder: 'Nhập số seed', style: 'width:200px' });
    box.append(group('Lặp lại đúng một bản đọc', 'Mỗi lần tạo, model dùng một số ngẫu nhiên gọi là seed, nên mỗi lần đọc ra hơi khác nhau. Khóa một seed thì cùng văn bản và cùng giọng sẽ ra y hệt.',
      cur.seed != null
        ? h('div', { class: 'row wrap' }, h('span', { class: 'pl grow' }, 'Đang khóa seed ' + cur.seed), btn('Bỏ khóa', { cls: 'sm', onclick: () => { put('seed'); draw(); } }))
        : h('div', null, h('div', { class: 'row wrap' }, h('span', { class: 'pl grow' }, 'Đang ngẫu nhiên'), seedIn, btn('Khóa', { cls: 'sm', onclick: () => { if (seedIn.value === '') { toast('Nhập số seed', 'err'); return; } put('seed', Math.max(0, Math.floor(+seedIn.value))); draw(); } })),
          h('div', { class: 'muted small', style: 'margin-top:6px' }, 'Cách dễ nhất: nghe bản nào ưng ở trang Đọc văn bản thì bấm "Khóa seed" cạnh bản đó.'))));
    // 4) advanced
    const adv = h('details', { class: 'more' }, h('summary', null, 'Nâng cao: tham số kỹ thuật của model (thường không cần đụng)'),
      h('div', { class: 'params' }, P_ADVANCED.map(([k, label, hint, def, min, max, step]) => {
        const c = h('input', { type: 'number', min: String(min), max: String(max), step: String(step), value: cur[k] ?? '', placeholder: 'mặc định ' + def });
        c.addEventListener('change', () => put(k, c.value === '' ? undefined : +c.value, def));
        return h('div', { class: 'field' }, h('label', null, label), c, h('div', { class: 'muted small' }, hint));
      })));
    if (P_ADVANCED.some(([k]) => cur[k] != null)) adv.open = true;
    box.append(adv, h('div', { class: 'row pfoot' }, sumEl, btn('Đặt lại tất cả', { cls: 'sm', onclick: () => { setParams({}); draw(); onchange && onchange(); toast('Đã về mặc định', 'ok'); } })));
    summary();
  }
  draw(); return box;
}
// Non-verbal tags and pronunciation hints, inserted at the caret of a textarea.
function tagBar(ta, after) {
  const box = h('div', { class: 'row wrap', style: 'gap:4px' }, h('span', { class: 'muted small' }, 'Chèn:'));
  loadAttrs().then(a => {
    for (const t of a.tags || []) box.append(btn(t, { cls: 'sm', title: 'Chèn ' + t, onclick: () => { const x = ta.selectionStart, y = ta.selectionEnd; ta.setRangeText(t + ' ', x, y, 'end'); ta.focus(); after && after(); } }));
    box.append(h('span', { class: 'muted small', title: 'Tiếng Anh: phiên âm CMU trong ngoặc vuông, viết hoa. Tiếng Trung: pinyin + số thanh, viết hoa.' }, ' · Sửa phát âm: [B EY1 S] (Anh), ZHE2 (Trung)'));
  });
  return box;
}
// Voice design: one choice per attribute group, combined into OmniVoice's comma-separated instruct.
const GROUP_VI = { gender: 'Giới tính', age: 'Tuổi', pitch: 'Cao độ', style: 'Kiểu', accent: 'Giọng tiếng Anh (accent)', dialect: 'Phương ngữ tiếng Trung' };
const ITEM_VI = { male: 'Nam', female: 'Nữ', child: 'Trẻ em', teenager: 'Thiếu niên', 'young adult': 'Thanh niên', 'middle-aged': 'Trung niên', elderly: 'Người già',
  'very low pitch': 'Rất trầm', 'low pitch': 'Trầm', 'moderate pitch': 'Vừa', 'high pitch': 'Cao', 'very high pitch': 'Rất cao', whisper: 'Thì thầm' };
function designBuilder(initial, onchange) {
  const box = h('div', { class: 'grid2' }); const sels = {};
  const preset = (initial || '').split(/\s*[,，]\s*/).filter(Boolean);
  loadAttrs().then(a => {
    for (const g of a.groups || []) {
      const s = h('select', { 'aria-label': GROUP_VI[g.id] || g.id }, h('option', { value: '' }, '— không chọn —'), g.items.map(it => h('option', { value: it }, ITEM_VI[it] ? ITEM_VI[it] + ' (' + it + ')' : it)));
      const hit = g.items.find(it => preset.includes(it)); if (hit) s.value = hit;
      s.addEventListener('change', () => {
        if (g.id === 'accent' && s.value && sels.dialect) sels.dialect.value = ''; // OmniVoice refuses accent + dialect together
        if (g.id === 'dialect' && s.value && sels.accent) sels.accent.value = '';
        onchange && onchange(box.get());
      });
      sels[g.id] = s; box.append(field(GROUP_VI[g.id] || g.id, s));
    }
    onchange && onchange(box.get());
  });
  box.get = () => Object.values(sels).map(s => s.value).filter(Boolean).join(', ');
  return box;
}
function voiceSelect(value, extra) {
  const s = h('select', { 'aria-label': 'Chọn giọng' });
  if (extra) s.append(h('option', { value: extra[0] }, extra[1]));
  for (const v of S.voices) s.append(h('option', { value: v.id }, v.name));
  if (value != null) s.value = value;
  return s;
}
function field(label, ctl) { const id = 'f' + Math.random().toString(36).slice(2, 8); ctl.id = id; return h('div', { class: 'field' }, h('label', { for: id }, label), ctl); }
function dropzone(label, accept, onFile) {
  const input = h('input', { type: 'file', accept, hidden: true, 'aria-label': label });
  const name = h('span', null, label);
  const el = h('div', { class: 'drop', role: 'button', tabindex: '0', 'aria-label': label }, icon('up', 24), name, input);
  const pick = f => { if (!f) return; name.replaceChildren(h('b', null, f.name)); onFile(f); };
  el.addEventListener('click', () => input.click());
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => pick(input.files[0]));
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); pick(e.dataTransfer.files[0]); });
  return el;
}
// Mic recorder widget. onFile(File) is called when a recording is stopped.
function recorder(onFile) {
  let mr = null, chunks = [], t0 = 0, timer = null, stream = null;
  const mic = h('select', { 'aria-label': 'Chọn micro' }, h('option', { value: '' }, 'Micro mặc định'));
  const time = h('span', { class: 'tm' }, '0:00');
  const prev = h('audio', { controls: true, hidden: true });
  const status = h('span', { class: 'muted small' });
  const rb = h('button', { class: 'recbtn', type: 'button', 'aria-label': 'Ghi âm', title: 'Ghi âm' }, icon('micro', 24));
  async function listMics() {
    try { const ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput'); const cur = mic.value; mic.replaceChildren(h('option', { value: '' }, 'Micro mặc định'), ds.map(d => h('option', { value: d.deviceId }, d.label || 'Micro ' + d.deviceId.slice(0, 4)))); mic.value = cur; } catch (e) { /* no devices api */ }
  }
  async function start() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Máy này không hỗ trợ ghi âm', 'err'); return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: mic.value ? { deviceId: { exact: mic.value } } : true }); }
    catch (e) { toast('Không mở được micro: ' + (e.message || e.name), 'err'); return; }
    listMics(); chunks = []; mr = new MediaRecorder(stream);
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: 'audio/webm' });
      prev.src = URL.createObjectURL(blob); prev.hidden = false;
      onFile(new File([blob], 'ghi-am-' + Date.now() + '.webm', { type: 'audio/webm' }));
    };
    mr.start(); t0 = Date.now(); rb.classList.add('rec'); rb.replaceChildren(icon('stop', 24)); rb.setAttribute('aria-label', 'Dừng ghi'); status.textContent = 'Đang ghi…';
    timer = setInterval(() => { time.textContent = fmtDur((Date.now() - t0) / 1000); }, 250);
  }
  function stop() { clearInterval(timer); if (mr && mr.state !== 'inactive') mr.stop(); rb.classList.remove('rec'); rb.replaceChildren(icon('micro', 24)); rb.setAttribute('aria-label', 'Ghi âm'); status.textContent = 'Đã ghi xong'; }
  rb.addEventListener('click', () => (mr && mr.state === 'recording') ? stop() : start());
  listMics();
  return h('div', { class: 'card', style: 'display:flex;flex-direction:column;align-items:center;gap:10px' }, rb, h('div', { class: 'row' }, time, status), h('div', { style: 'width:100%' }, field('Thiết bị thu', mic)), prev);
}

/* ---------- theme: light / dark / follow Windows ---------- */
const THEME_VI = { system: 'Theo Windows', light: 'Sáng', dark: 'Tối' };
const themeMode = () => localStorage.getItem('vv.theme') || 'system';
function applyTheme() {
  const t = window.vvTheme ? window.vvTheme.pick() : 'light';
  document.documentElement.dataset.theme = t;
  const b = $('#themeBtn');
  if (b) {
    // Quang's drawn sun / dripping moon, in layers (ui/theme-icons, tools/make_theme_icons.py) so they can move separately
    const kind = t === 'dark' ? 'moon' : 'sun', prev = b.firstElementChild;
    if (!prev || !prev.classList.contains(kind)) {
      const ic = h('span', { class: 'tb-ic ' + kind + (prev ? ' swap' : ''), 'aria-hidden': 'true' }, h('i', { class: 'l1' }), h('i', { class: 'l2' }));
      if (kind === 'moon') ic.append(h('i', { class: 'tb-drop' }));
      b.replaceChildren(ic);
    }
    b.title = 'Giao diện: ' + THEME_VI[themeMode()] + ' (bấm để đổi)'; b.setAttribute('aria-label', b.title);
  }
  if (window.vc && window.vc.setTheme) { const cs = getComputedStyle(document.documentElement); window.vc.setTheme({ theme: t, color: cs.getPropertyValue('--bg').trim(), symbol: cs.getPropertyValue('--text').trim() }); }
}
function setTheme(mode, from) {
  localStorage.setItem('vv.theme', mode);
  if (!document.startViewTransition || reduceMotion()) { applyTheme(); return; }
  const r = (from || $('#themeBtn')).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const root = document.documentElement.style;
  root.setProperty('--vt-x', x + 'px'); root.setProperty('--vt-y', y + 'px');
  root.setProperty('--vt-r', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px');
  document.startViewTransition(() => applyTheme());
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (themeMode() === 'system') applyTheme(); });

/* ---------- health ---------- */
let failCount = 0;
async function refreshHealth() {
  const dot = $('#dot');
  try {
    const hh = await api('/health'); S.health = hh; failCount = 0; $('#offline').hidden = true;
    if (dot) { dot.className = 'dot ' + (hh.device === 'cuda' ? 'ok' : 'cpu'); dot.title = 'Engine ' + hh.status + ' · ' + hh.device + (hh.gpu ? ' · ' + hh.gpu.name + ' (' + hh.gpu.free_mb + '/' + hh.gpu.total_mb + ' MB trống)' : '') + (hh.warning ? ' · ' + hh.warning : ''); dot.setAttribute('aria-label', dot.title); }
    const b = $('#banner');
    if (!hh.models_ready) { b.hidden = false; b.replaceChildren('Chưa tải đủ model giọng nói. ', h('a', { href: '#/settings', onclick: () => { S.setSec = 'models'; } }, 'Mở Cài đặt → Model')); }
    else if (hh.warning) { b.hidden = false; b.textContent = hh.warning; } else b.hidden = true;
    renderTopRight();
  } catch (e) {
    failCount++; if (dot) { dot.className = 'dot'; dot.title = 'Engine không phản hồi'; }
    if (failCount >= 1) $('#offline').hidden = false;
  }
}
// The title bar keeps only the theme button (next to the window buttons); GPU/CPU is on the status dot, the licence note in Settings.
function renderTopRight() {}

/* ---------- router ---------- */
const PAGES = {};
const NAV = [['voices', 'Giọng nói', 'voices'], ['speech', 'Đọc văn bản', 'speech'], ['dub', 'Lồng tiếng', 'dub'], ['audiobook', 'Sách nói', 'book'], ['transcribe', 'Chép lời', 'mic']];
function buildRail() {
  const r = $('#rail');
  r.append(h('div', { class: 'logo vv-logo', role: 'img', 'aria-label': 'VVoice', title: 'VVoice' }, ...['rays', 'body', 'pupil'].map(c => h('i', { class: c }))));
  for (const [k, label, ic] of NAV) r.append(h('a', { href: '#/' + k, 'data-k': k }, icon(ic, 22), h('span', null, label)));
  r.append(h('div', { class: 'sp' }), h('div', { id: 'dot', class: 'dot', role: 'img', 'aria-label': 'Trạng thái engine' }),
    h('a', { href: '#/settings', 'data-k': 'settings' }, icon('gear', 22), h('span', null, 'Cài đặt')));
  r.prepend(h('div', { class: 'rail-ind', 'aria-hidden': 'true' }));
  new ResizeObserver(() => moveRailInd(false)).observe(r);
}
// the highlight glides between rail items instead of jumping
function moveRailInd(animate = true) {
  const ind = $('.rail-ind'), a = $('#rail a.on'); if (!ind) return;
  if (!a) { ind.style.opacity = '0'; return; }
  ind.classList.toggle('glide', animate && ind.style.opacity === '1');
  ind.style.transform = 'translateY(' + a.offsetTop + 'px)'; ind.style.height = a.offsetHeight + 'px'; ind.style.opacity = '1';
}
function route() {
  const k = (location.hash.match(/^#\/(\w+)/) || [])[1];
  const key = PAGES[k] ? k : 'speech';
  const pg = PAGES[key];
  document.querySelectorAll('#rail a').forEach(a => { const on = a.dataset.k === key; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('#title').textContent = pg.title; document.title = pg.title + ' — VVoice';
  const panel = h('aside', { id: 'panel', class: 'panel', 'aria-label': 'Bảng bên' }), main = h('main', { id: 'main', class: 'main' });
  main.dataset.page = key; panel.hidden = !!pg.noPanel; $('.body').classList.toggle('nopanel', !!pg.noPanel);
  $('#panel').replaceWith(panel); $('#main').replaceWith(main);
  moveRailInd(); enter(panel); enter(main);
  pg.mount(panel, main);
}

/* ---------- import voices from VoiceClone Studio / VoiceStudio ---------- */
async function importVoices(done) {
  let r; try { r = await api('/import/voices'); } catch (e) { toast(e.message, 'err'); return; }
  const checks = [];
  const body = h('div', { style: 'max-height:55vh;overflow:auto;display:flex;flex-direction:column;gap:12px' }, r.sources.map(src => h('div', null,
    h('div', { class: 'lbl', style: 'margin-bottom:4px' }, src.name + ' · ' + src.voices.length + ' giọng'),
    src.voices.length ? src.voices.map(v => { const c = h('input', { type: 'checkbox', checked: !v.imported, disabled: v.imported, style: 'width:auto' }); c.dataset.key = v.key; checks.push(c);
      return h('label', { class: 'row', style: 'gap:8px;padding:3px 0;cursor:pointer' }, c, h('span', { class: 'grow' }, v.name), h('span', { class: 'muted small' }, [v.language, v.kind === 'design' ? 'thiết kế' : null, v.imported ? 'đã nhập' : null].filter(Boolean).join(' · '))); })
      : h('div', { class: 'muted small' }, 'Không tìm thấy (' + src.path + ')'))));
  const prog = h('div');
  modal('Nhập giọng từ app khác', [h('p', { class: 'muted small', style: 'margin-bottom:10px' }, 'Chỉ đọc từ app nguồn, không sửa gì bên đó. Giọng VoiceClone Studio được chép nguyên (giữ phần mã hóa sẵn); giọng VoiceStudio được làm sạch lại.'), body, prog], close => [
    btn('Đóng', { onclick: close }),
    btn('Nhập các giọng đã chọn', { cls: 'primary', onclick: ev => busy(ev.currentTarget, async () => {
      const keys = checks.filter(c => c.checked && !c.disabled).map(c => c.dataset.key);
      if (!keys.length) { toast('Chưa chọn giọng nào', 'err'); return; }
      const res = await withProgress(prog, p => runJob('/import/voices', { method: 'POST', json: { keys } }, p));
      toast('Đã nhập ' + res.imported.length + ' giọng' + (res.failed.length ? ', lỗi ' + res.failed.length + ': ' + res.failed.map(f => (f.name || f.key) + ' (' + f.message + ')').join('; ') : ''), res.failed.length ? 'err' : 'ok');
      close(); done && done(res.imported[0] && res.imported[0].id);
    }) })]);
}

/* ================= Giọng nói ================= */
PAGES.voices = {
  title: 'Giọng nói',
  mount(panel, main) {
    let q = '';
    const list = h('div', { style: 'display:flex;flex-direction:column;gap:2px' });
    const search = h('input', { type: 'text', placeholder: 'Tìm giọng…', 'aria-label': 'Tìm giọng', oninput: e => { q = e.target.value.toLowerCase(); drawList(); } });
    const importBtn = btn('Nhập giọng từ app khác', { cls: 'sm', icon: 'up', onclick: () => importVoices(id => reload(id)) });
    panel.append(importBtn, search, list);
    function drawList() {
      const vs = S.voices.filter(v => v.name.toLowerCase().includes(q));
      list.replaceChildren(...(vs.length ? vs.map(v => h('button', { class: 'vitem' + (v.id === S.voiceSel ? ' on' : ''), type: 'button', onclick: () => { S.voiceSel = v.id; drawList(); drawMain(); } },
        h('span', { class: 'avatar' }, initials(v.name)), h('span', { class: 'grow' }, h('div', { class: 'nm' }, v.name), h('div', { class: 'muted small' }, (v.language || '') + (v.seconds ? ' · ' + Math.round(v.seconds) + 's' : '')))))
        : [h('div', { class: 'empty' }, S.voices.length ? 'Không có giọng phù hợp' : 'Chưa có giọng nào. Hãy clone giọng đầu tiên.')]));
    }
    async function reload(selectId) { await loadVoices(); if (selectId !== undefined) S.voiceSel = selectId; drawList(); drawMain(); }
    function drawMain() { main.replaceChildren(); const v = S.voices.find(x => x.id === S.voiceSel); if (v) detail(v); else tabsView(); enter(main); }

    function detail(v) {
      const name = h('input', { type: 'text', value: v.name, 'aria-label': 'Tên giọng' });
      main.append(h('div', { class: 'setcol' },
        btn('Thêm giọng mới', { icon: 'plus', cls: 'sm', onclick: () => { S.voiceSel = null; drawList(); drawMain(); }, aria: 'Thêm giọng mới' }),
        h('div', { class: 'card' },
          h('div', { class: 'row', style: 'margin-bottom:12px' }, h('span', { class: 'avatar' }, initials(v.name)), h('div', { class: 'grow' }, h('h2', { class: 'page-h', style: 'margin:0' }, v.name), h('div', { class: 'muted small' }, ({ design: 'Giọng thiết kế', auto: 'Giọng gốc từ video' }[v.kind] || 'Giọng clone') + ' · ' + (v.language || '') + ' · ' + fmtDate(v.created)))),
          h('audio', { controls: true, preload: 'none', src: API + '/voices/' + encodeURIComponent(v.id) + '/sample', 'aria-label': 'Nghe mẫu' }),
          v.instruct ? h('p', { class: 'muted', style: 'margin-top:10px' }, 'Mô tả: ' + v.instruct) : null,
          v.ref_text ? h('p', { class: 'muted', style: 'margin-top:10px' }, 'Lời trong mẫu: ' + v.ref_text) : null,
          h('div', { style: 'margin-top:14px' }, field('Đổi tên', name)),
          h('div', { class: 'row wrap' },
            btn('Lưu tên', { onclick: e => busy(e.currentTarget, async () => { await api('/voices/' + encodeURIComponent(v.id), { method: 'PATCH', json: { name: name.value.trim() } }); toast('Đã đổi tên', 'ok'); await reload(v.id); }) }),
            btn('Dùng giọng này', { cls: 'primary', icon: 'check', onclick: () => { S.speechVoice = v.id; location.hash = '#/speech'; } }),
            h('span', { class: 'grow' }),
            btn('Xóa giọng', { cls: 'danger', icon: 'trash', onclick: async e => { if (!await confirmBox('Xóa giọng này?', 'Giọng "' + v.name + '" sẽ bị xóa vĩnh viễn.')) return; await busy(e.currentTarget, async () => { await api('/voices/' + encodeURIComponent(v.id), { method: 'DELETE' }); toast('Đã xóa giọng', 'ok'); await reload(null); }); } })))));
    }

    function tabsView() {
      const body = h('div');
      const tabs = h('div', { class: 'tabs', role: 'tablist', style: 'margin-bottom:14px' }, [['clone', 'Clone giọng'], ['design', 'Thiết kế giọng']].map(([k, l]) =>
        h('button', { type: 'button', role: 'tab', class: k === S.voiceTab ? 'on' : '', onclick: () => { S.voiceTab = k; drawMain(); } }, l)));
      main.append(h('div', { class: 'setcol' }, tabs, body));
      if (S.voiceTab === 'design') designForm(body); else cloneForm(body);
    }

    // Voice design: describe the speaker (OmniVoice attributes), listen, keep the take as a reusable voice.
    async function designForm(root) {
      const langs = await loadLangs();
      const instructOut = h('code', { style: 'display:block;margin:4px 0 12px;word-break:break-word' }, '(chưa chọn thuộc tính: model tự chọn giọng)');
      const builder = designBuilder('', v => { instructOut.textContent = v || '(chưa chọn thuộc tính: model tự chọn giọng)'; });
      const text = h('textarea', { rows: '3', 'aria-label': 'Câu nghe thử', value: 'Xin chào, đây là giọng nói được thiết kế bằng OmniVoice. Bạn thấy giọng này thế nào?' });
      const lang = langPicker(langs.tts, '', ['', 'Tự nhận diện']);
      const name = h('input', { type: 'text', placeholder: 'Ví dụ: Nữ trầm Anh-Anh', 'aria-label': 'Tên giọng' });
      const play = btn('Nghe thử', { cls: 'primary', icon: 'play' }), nvar = variantsSelect(); nvar.value = '3';
      const out = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
      const saveDesign = (id, b) => busy(b, async () => {
        const v = await api('/design/save', { method: 'POST', json: { design_id: id, name: name.value.trim() || ('Thiết kế · ' + (builder.get() || 'tự động')) } });
        toast('Đã lưu giọng "' + v.name + '"', 'ok'); await reload(v.id);
      });
      play.addEventListener('click', () => busy(play, async () => {
        if (!text.value.trim()) { toast('Nhập câu để nghe thử', 'err'); return; }
        const n = +nvar.value; out.replaceChildren();
        for (let k = 0; k < n; k++) {
          const body = { text: text.value.trim(), instruct: builder.get(), params: variantParams(n) }; if (lang.select.value) body.language = lang.select.value;
          const r = await api('/design/preview', { method: 'POST', json: body, raw: true });
          const id = r.headers.get('x-design-id'), seed = r.headers.get('x-seed'), url = URL.createObjectURL(await r.blob());
          const au = h('audio', { controls: true, src: url }), sv = btn('Lưu bản này', { cls: 'sm primary', icon: 'check' });
          sv.addEventListener('click', () => saveDesign(id, sv));
          out.append(h('div', { class: 'card pop' }, h('div', { class: 'row', style: 'margin-bottom:6px' }, h('b', { class: 'grow' }, 'Bản ' + (k + 1)), h('span', { class: 'muted small' }, 'seed ' + seed), btn('Khóa seed', { cls: 'sm', onclick: () => lockSeed(seed) }), sv), au,
            h('div', { class: 'muted small', style: 'margin-top:6px' }, (+r.headers.get('x-audio-seconds') || 0).toFixed(1) + 's · tạo trong ' + (+r.headers.get('x-gen-time') || 0).toFixed(1) + 's')));
          if (k === 0) au.play().catch(() => {});
        }
      }));
      root.append(h('p', { class: 'page-s' }, 'Chọn thuộc tính, nghe vài bản, lưu bản ưng nhất thành giọng dùng lại được ở mọi trang. Thiết kế giọng được huấn luyện trên tiếng Trung và tiếng Anh; ngôn ngữ khác vẫn đọc được nhưng có thể kém ổn định.'),
        h('div', { class: 'card' }, builder, h('div', { class: 'lbl' }, 'Mô tả gửi cho model'), instructOut),
        field('Câu nghe thử', text), field('Ngôn ngữ', lang), field('Tên giọng khi lưu', name),
        h('div', { class: 'row', style: 'margin:6px 0 12px' }, play, h('div', { style: 'width:190px' }, nvar)), out);
    }

    async function cloneForm(root) {
      const langs = await loadLangs(); let file = null;
      const name = h('input', { type: 'text', placeholder: 'Ví dụ: Giọng của tôi', 'aria-label': 'Tên giọng' });
      const lang = langSelect(langs.tts, '', ['', 'Tự nhận diện']);
      const refText = h('textarea', { rows: '2', 'aria-label': 'Lời trong mẫu', placeholder: 'Để trống để engine tự chép' });
      const save = btn('Lưu giọng', { cls: 'primary', disabled: true });
      const prog = h('div');
      const setFile = f => { file = f; save.disabled = false; };
      save.addEventListener('click', () => {
        if (!name.value.trim()) { toast('Hãy đặt tên cho giọng', 'err'); return; }
        busy(save, async () => {
          const fd = new FormData(); fd.append('name', name.value.trim()); fd.append('audio', file, file.name); if (lang.value) fd.append('language', lang.value); if (refText.value.trim()) fd.append('ref_text', refText.value.trim());
          const v = await api('/voices', { method: 'POST', form: fd }); toast('Đã lưu giọng "' + v.name + '"', 'ok'); await reload(v.id);
        });
      });
      root.append(h('p', { class: 'page-s' }, 'Dùng 5–15 giây giọng nói rõ, ít tạp âm'),
        field('Tên giọng', name),
        h('div', { class: 'grid2', style: 'margin-bottom:12px' }, dropzone('Kéo thả hoặc bấm để chọn file (wav, mp3, m4a, mp4)', '.wav,.mp3,.m4a,.mp4,.webm,audio/*,video/mp4', setFile), recorder(setFile)),
        save, prog,
        h('details', { class: 'more' }, h('summary', null, 'Tuỳ chọn thêm'), field('Ngôn ngữ trong mẫu', lang), field('Lời trong mẫu (để trống: tự chép)', refText)));
    }

    loadVoices().then(() => { drawList(); drawMain(); });
  },
};

/* ================= Đọc văn bản ================= */
PAGES.speech = {
  title: 'Đọc văn bản',
  mount(panel, main) {
    main.classList.add('flex');
    const ta = h('textarea', { class: 'editor', placeholder: 'Nhập hoặc dán văn bản cần đọc…', 'aria-label': 'Văn bản cần đọc', value: S.speechText });
    const cnt = h('span', { class: 'muted small' });
    const upd = () => { S.speechText = ta.value; cnt.textContent = ta.value.length + ' ký tự'; }; ta.addEventListener('input', upd); upd();
    const speed = h('input', { type: 'range', min: '0.5', max: '2', step: '0.05', value: '1', 'aria-label': 'Tốc độ' });
    const speedL = h('span', { class: 'tm' }, '1.00×'); speed.addEventListener('input', () => { speedL.textContent = (+speed.value).toFixed(2) + '×'; });
    const quality = h('select', { 'aria-label': 'Chất lượng' }, [['fast', 'Nhanh'], ['balanced', 'Cân bằng'], ['quality', 'Chất lượng']].map(([v, l]) => h('option', { value: v }, l)));
    quality.value = (S.settings && S.settings.quality) || 'balanced';
    const voiceSel = voiceSelect(null); let langBox = h('div'), lang = { value: '' };
    const designOut = h('code', { class: 'small' });
    const designBox = h('div', { class: 'card', hidden: true, style: 'width:100%' }, h('div', { class: 'lbl', style: 'margin-bottom:6px' }, 'Thiết kế giọng ngay (không cần mẫu)'),
      designBuilder(S.speechInstruct, v => { S.speechInstruct = v; designOut.textContent = v ? 'instruct: ' + v : 'Chưa chọn thuộc tính: model tự chọn giọng'; }), designOut);
    const syncMode = () => { designBox.hidden = voiceSel.value !== '__design'; };
    const gen = btn('Tạo giọng đọc', { cls: 'primary', icon: 'play', title: 'Ctrl+Enter' });
    const result = h('div'); const takesBox = h('div', { style: 'display:flex;flex-direction:column;gap:8px' }); let optRow;
    panel.append(h('h3', { style: 'font-size:14px' }, 'Bản đã tạo'), takesBox);
    main.append(h('div', { class: 'row' }, h('div', { class: 'grow' }, h('h2', { class: 'page-h' }, 'Đọc văn bản'), h('p', { class: 'muted' }, 'Dán văn bản, chọn giọng (đã lưu, tự động, hoặc thiết kế ngay) rồi bấm Tạo giọng đọc. 646 ngôn ngữ.')), cnt),
      tagBar(ta, upd), ta, result,
      h('div', { class: 'bar-bottom' }, h('div', { class: 'field', style: 'width:260px' }, h('label', null, 'Giọng'), voiceSel),
        h('div', { class: 'field', style: 'width:190px' }, h('label', null, 'Tốc độ ', speedL), speed), h('span', { class: 'grow' }), gen, designBox,
        h('details', { class: 'more', style: 'width:100%;margin:0' }, h('summary', null, 'Tuỳ chọn thêm'),
          optRow = h('div', { class: 'row wrap', style: 'align-items:flex-start' }, h('div', { class: 'field', style: 'width:300px' }, h('label', null, 'Ngôn ngữ'), langBox), h('div', { class: 'field', style: 'width:160px' }, h('label', null, 'Chất lượng'), quality)),
          h('details', { class: 'more' }, h('summary', null, 'Cách đọc: độ kỹ, giống giọng mẫu, seed… (dùng chung mọi trang)'), paramsPanel()))));
    Promise.all([loadVoices(), loadLangs()]).then(([vs, langs]) => {
      voiceSel.replaceChildren(h('optgroup', { label: 'Không cần giọng mẫu' }, h('option', { value: '__auto' }, 'Tự động (model chọn giọng)'), h('option', { value: '__design' }, 'Thiết kế giọng ngay…')),
        vs.length ? h('optgroup', { label: 'Giọng đã lưu' }, vs.map(v => h('option', { value: v.id }, v.name))) : null);
      const want = S.speechVoice;
      voiceSel.value = (want === '__auto' || want === '__design' || vs.find(v => v.id === want)) ? want : (vs[0] ? vs[0].id : '__auto');
      syncMode();
      const lp = langPicker(langs.tts, S.speechLang, ['', 'Tự nhận diện']); lang = lp.select; langBox.replaceWith(lp); langBox = lp;
      lang.addEventListener('change', () => { S.speechLang = lang.value; });
    });
    voiceSel.addEventListener('change', () => { S.speechVoice = voiceSel.value; syncMode(); });
    const player = new Audio(); let playingId = null;
    async function loadTakes() {
      let takes = []; try { takes = (await api('/takes?limit=50')).takes || []; } catch (e) { return; }
      takesBox.replaceChildren(...(takes.length ? takes.map(t => {
        const pb = btn('', { icon: 'play', cls: 'icon sm', aria: 'Phát', onclick: () => { if (playingId === t.id && !player.paused) { player.pause(); return; } player.src = API + '/takes/' + encodeURIComponent(t.id) + '/audio'; playingId = t.id; player.play().catch(() => {}); } });
        return h('div', { class: 'take' }, h('p', null, t.text), h('div', { class: 'muted small' }, (t.voice_name || '') + ' · ' + (+t.seconds || 0).toFixed(1) + 's' + (t.seed != null ? ' · seed ' + t.seed : '') + ' · ' + fmtDate(t.created)),
          h('div', { class: 'acts' }, pb, t.seed != null ? btn('', { icon: 'hash', cls: 'icon sm', aria: 'Khóa seed của bản này', title: 'Khóa seed ' + t.seed + ' để đọc lại đúng như bản này', onclick: () => lockSeed(t.seed) }) : null,
            h('a', { class: 'btn icon sm', href: API + '/takes/' + encodeURIComponent(t.id) + '/audio', download: 'giong-doc-' + t.id + '.wav', 'aria-label': 'Tải xuống', title: 'Tải xuống' }, icon('dl')),
            btn('', { icon: 'copy', cls: 'icon sm', aria: 'Chép văn bản về ô soạn thảo', title: 'Chép văn bản về ô soạn thảo', onclick: () => { ta.value = t.text; upd(); toast('Đã chép văn bản về ô soạn thảo'); } }),
            btn('', { icon: 'trash', cls: 'icon sm danger', aria: 'Xóa bản này', title: 'Xóa', onclick: async () => { if (!await confirmBox('Xóa bản này?', 'Bản đọc sẽ bị xóa vĩnh viễn.')) return; try { await api('/takes/' + encodeURIComponent(t.id), { method: 'DELETE' }); loadTakes(); } catch (e) { toast(e.message, 'err'); } } })));
      }) : [h('div', { class: 'empty small' }, 'Chưa có bản nào')]));
    }
    loadTakes();
    const nvar = variantsSelect(); const perLine = h('input', { type: 'checkbox' });
    const requestBody = () => {
      const mode = voiceSel.value;
      const body = { voice: mode.startsWith('__') ? 'auto' : mode, speed: +speed.value, quality: quality.value };
      if (mode === '__design' && S.speechInstruct) body.instruct = S.speechInstruct;
      if (lang.value) body.language = lang.value;
      return body;
    };
    async function runBatch() {
      const lines = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
      const prog = progressBox(); result.replaceChildren(prog);
      try {
        const r = await runJob('/speech/batch', { method: 'POST', json: { ...requestBody(), lines, params: getParams() } }, prog);
        result.replaceChildren(h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, r.lines + ' file · ' + fmtDur(r.seconds) + ' · ' + r.voice_name + ' · seed ' + r.seed),
          h('a', { class: 'btn sm primary', href: API + r.download, download: '' }, icon('dl'), 'Tải .zip')), h('div', { class: 'muted small', style: 'margin-top:6px' }, 'Mỗi dòng một file 001_…wav, kèm danh-sach.tsv (tên file, số giây, câu).')));
        loadBatches();
      } catch (e) { result.replaceChildren(); throw e; }
    }
    gen.addEventListener('click', () => {
      if (!ta.value.trim()) { toast('Hãy nhập văn bản', 'err'); return; }
      busy(gen, async () => {
        gen.lastChild.textContent = ' Đang tạo…';
        try {
          if (perLine.checked) { await runBatch(); return; }
          const n = +nvar.value; result.replaceChildren();
          for (let k = 0; k < n; k++) {
            const body = { ...requestBody(), text: ta.value.trim(), params: variantParams(n) };
            const r = await api('/speech', { method: 'POST', json: body, raw: true }); const id = r.headers.get('x-take-id'), seed = r.headers.get('x-seed'); const url = URL.createObjectURL(await r.blob());
            const au = h('audio', { controls: true, src: url, 'aria-label': 'Kết quả ' + (k + 1) });
            result.append(h('div', { class: 'card pop', style: 'margin-bottom:8px' }, n > 1 ? h('div', { class: 'lbl', style: 'margin-bottom:4px' }, 'Bản ' + (k + 1)) : null, au,
              h('div', { class: 'row', style: 'margin-top:8px' }, h('span', { class: 'muted small grow' }, (+r.headers.get('x-audio-seconds') || 0).toFixed(1) + 's âm thanh · tạo trong ' + (+r.headers.get('x-gen-time') || 0).toFixed(1) + 's · seed ' + seed),
                btn('Khóa seed', { cls: 'sm', title: 'Lần sau đọc ra đúng giọng/nhịp này', onclick: () => lockSeed(seed) }),
                h('a', { class: 'btn sm', href: url, download: 'giong-doc' + (id ? '-' + id : '') + '.wav' }, icon('dl'), 'Tải xuống'))));
            if (k === 0) au.play().catch(() => {});
          }
          loadTakes();
        } finally { gen.lastChild.textContent = 'Tạo giọng đọc'; }
      });
    });
    const batchBox = h('div', { style: 'display:flex;flex-direction:column;gap:6px' });
    async function loadBatches() {
      let bs = []; try { bs = (await api('/batches')).batches || []; } catch (e) { return; }
      batchBox.replaceChildren(...bs.slice(0, 20).map(b => h('div', { class: 'take' }, h('div', { style: 'font-weight:600' }, b.lines + ' dòng · ' + fmtDur(b.seconds)), h('div', { class: 'muted small' }, b.first + ' · ' + fmtDate(b.created)),
        h('div', { class: 'acts' }, h('a', { class: 'btn icon sm', href: API + b.download, download: '', 'aria-label': 'Tải zip', title: 'Tải zip' }, icon('dl')),
          btn('', { icon: 'trash', cls: 'icon sm danger', aria: 'Xóa gói', onclick: async () => { if (!await confirmBox('Xóa gói zip?', 'Gói ' + b.lines + ' file sẽ bị xóa.')) return; await api('/batches/' + encodeURIComponent(b.id), { method: 'DELETE' }); loadBatches(); } })))));
      batchHead.hidden = !bs.length;
    }
    const batchHead = h('h3', { style: 'font-size:14px;margin-top:14px', hidden: true }, 'Gói mỗi dòng một file');
    panel.append(batchHead, batchBox); loadBatches();
    optRow.append(h('div', { class: 'field', style: 'width:200px' }, h('label', null, 'Số bản'), nvar),
      h('label', { class: 'switch', style: 'margin-top:22px', title: 'Mỗi dòng của văn bản thành một file wav riêng, tải về một .zip' }, perLine, 'Mỗi dòng một file (.zip)'));
    ta.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); gen.click(); } });
  },
};

/* ================= Lồng tiếng ================= */
const STRATS = [['smart_fit', 'Vừa khít thông minh'], ['strict_slot', 'Giữ đúng độ dài video'], ['stretch', 'Kéo dài video']];
PAGES.dub = {
  title: 'Lồng tiếng',
  mount(panel, main) {
    let tab = 'new', file = null;
    const tabs = h('div', { class: 'tabs', role: 'tablist' }, [['new', 'Lồng tiếng'], ['projects', 'Dự án']].map(([k, l]) => h('button', { type: 'button', role: 'tab', 'data-k': k, class: k === tab ? 'on' : '', onclick: () => { tab = k; tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); drawPanel(); } }, l)));
    const body = h('div', { style: 'display:flex;flex-direction:column;gap:12px' });
    panel.append(tabs, body);
    const projectsBox = h('div', { style: 'display:flex;flex-direction:column;gap:6px' });

    async function drawPanel() {
      body.replaceChildren(); const langs = await loadLangs();
      if (tab === 'projects') {
        body.append(projectsBox); let ps = []; try { ps = firstArray(await api('/dub'), 'projects'); } catch (e) { return; }
        projectsBox.replaceChildren(...(ps.length ? ps.map(p => h('div', { class: 'vitem' + (S.dub && S.dub.id === p.id ? ' on' : '') },
          h('button', { class: 'grow vitem', type: 'button', style: 'padding:0', onclick: async () => { try { open(await api('/dub/' + encodeURIComponent(p.id))); } catch (e) { toast(e.message, 'err'); } } },
            h('span', { class: 'grow' }, h('div', { class: 'nm' }, p.name), h('div', { class: 'muted small' }, (p.source_lang || 'auto') + ' → ' + p.target_lang + ' · ' + p.status))),
          btn('', { icon: 'trash', cls: 'icon sm danger', aria: 'Xóa dự án', onclick: async () => { if (!await confirmBox('Xóa dự án?', 'Dự án "' + p.name + '" sẽ bị xóa.')) return; try { await api('/dub/' + encodeURIComponent(p.id), { method: 'DELETE' }); if (S.dub && S.dub.id === p.id) { S.dub = null; drawMain(); } drawPanel(); } catch (e) { toast(e.message, 'err'); } } })))
          : [h('div', { class: 'empty small' }, 'Chưa có dự án nào')]));
        return;
      }
      const src = langSelect(langs.translation.length ? langs.translation : langs.tts, 'auto', ['auto', 'Tự nhận diện']); src.value = 'auto';
      const tgt = langSelect(langs.translation.length ? langs.translation : langs.tts, 'vi');
      const go = btn('Tải lên & chép lời', { cls: 'primary block', disabled: true }); const holder = h('div');
      go.addEventListener('click', () => busy(go, async () => {
        const fd = new FormData(); fd.append('file', file, file.name); if (src.value !== 'auto') fd.append('source_lang', src.value); fd.append('target_lang', tgt.value);
        open(await withProgress(holder, p => runJob('/dub', { method: 'POST', form: fd }, p))); toast('Đã chép lời xong, hãy dịch và lồng tiếng', 'ok');
      }));
      body.append(h('div', { class: 'card' }, h('h3', null, h('span', { class: 'step' }, '1'), 'Tải lên & chép lời'),
        dropzone('Chọn hoặc kéo thả video / âm thanh', '.mp4,.mov,.mkv,.webm,.mp3,.wav,.flac,.m4a,video/*,audio/*', f => { file = f; go.disabled = false; }),
        h('div', { style: 'height:10px' }), field('Lồng sang tiếng', tgt), go, holder,
        h('details', { class: 'more' }, h('summary', null, 'Tuỳ chọn thêm'), field('Ngôn ngữ nói trong file', src))));
    }

    // ----- main -----
    function open(p) { S.dub = p; drawMain(); }
    function drawMain() {
      main.replaceChildren(); const p = S.dub;
      if (!p) { main.append(h('div', { class: 'empty', style: 'margin-top:80px' }, icon('dub', 40), h('h2', { class: 'page-h', style: 'margin-top:10px' }, 'Xưởng lồng tiếng video'), h('p', null, 'Tải video hoặc âm thanh ở bảng bên trái để chép lời, dịch và lồng tiếng.'))); return; }
      const warnBox = h('div'), actProg = h('div'); const taMap = new Map();
      const media = (cls, src, hasVideo) => hasVideo ? h('video', { controls: true, src, 'aria-label': cls }) : h('audio', { controls: true, src, 'aria-label': cls });
      const outBox = h('div', { class: 'card' }, h('div', { class: 'lbl', style: 'margin-bottom:6px' }, 'Bản lồng tiếng'));
      if (p.output) outBox.append(media('Bản lồng tiếng', API + p.output, p.has_video), h('div', { style: 'margin-top:8px' }, h('a', { class: 'btn sm', href: API + p.output, download: p.name + (p.has_video ? '.mp4' : '.m4a') }, icon('dl'), 'Tải xuống')));
      else outBox.append(h('div', { class: 'empty small' }, 'Chưa có. Bấm "Lồng tiếng" bên dưới.'));
      const engine = h('select', { 'aria-label': 'Công cụ dịch' }, h('option', { value: 'llm' }, 'AI (chất lượng cao)'), h('option', { value: 'argos' }, 'Argos (offline)'));
      engine.value = S.settings && S.settings.llm && S.settings.llm.has_key ? 'llm' : 'argos';
      const srt = key => p.segments.filter(s => (s[key] || '').trim()).map((s, i) => (i + 1) + '\n' + srtT(s.start) + ' --> ' + srtT(s.end) + '\n' + s[key].trim() + '\n').join('\n');
      const subBtn = (key, label) => btn(label, { icon: 'dl', cls: 'sm', onclick: () => { const t = srt(key); if (!t) { toast('Chưa có câu nào', 'err'); return; } const a = h('a', { href: URL.createObjectURL(new Blob([t], { type: 'text/plain' })), download: p.name + (key === 'text' ? '.goc' : '.' + p.target_lang) + '.srt' }); a.click(); } });
      const voice = voiceSelect(p.voice || '', ['', 'Giữ giọng người nói gốc']); voice.value = p.voice || '';
      const bg = h('input', { type: 'checkbox', checked: !!p.keep_background, 'aria-label': 'Giữ nhạc nền' });
      const strat = h('select', { 'aria-label': 'Cách khớp thời lượng' }, STRATS.map(([v, l]) => h('option', { value: v }, l)));
      const collect = () => [...taMap].map(([id, t]) => ({ id, translation: t.value }));
      const tbtn = btn('Dịch tự động', { icon: 'wand' }), rbtn = btn('Lồng tiếng', { cls: 'primary', icon: 'play' }), sbtn = btn('Lưu bản dịch');
      const doTranslate = () => busy(tbtn, async () => {
        warnBox.replaceChildren();
        try { open(await withProgress(actProg, pr => runJob('/dub/' + encodeURIComponent(p.id) + '/translate', { method: 'POST', json: { engine: engine.value } }, pr))); toast('Đã dịch xong', 'ok'); }
        catch (e) {
          if (e.error !== 'argos_pack_missing') throw e;
          const fix = btn('Cài gói dịch rồi thử lại', { cls: 'primary', onclick: ev => busy(ev.currentTarget, async () => {
            await withProgress(actProg, pr => runJob('/translation/packs', { method: 'POST', json: { from: p.source_lang && p.source_lang !== 'auto' ? p.source_lang : 'en', to: p.target_lang } }, pr)); await doTranslate(); }) });
          warnBox.replaceChildren(h('div', { class: 'card' }, h('p', null, e.message), h('div', { style: 'margin-top:8px' }, fix)));
        }
      });
      tbtn.addEventListener('click', doTranslate);
      sbtn.addEventListener('click', () => busy(sbtn, async () => { open(await api('/dub/' + encodeURIComponent(p.id), { method: 'PATCH', json: { segments: collect() } })); toast('Đã lưu', 'ok'); }));
      rbtn.addEventListener('click', () => busy(rbtn, async () => {
        await api('/dub/' + encodeURIComponent(p.id), { method: 'PATCH', json: { segments: collect(), voice: voice.value || null, keep_background: bg.checked } });
        open(await withProgress(actProg, pr => runJob('/dub/' + encodeURIComponent(p.id) + '/render', { method: 'POST', json: { strategy: strat.value, params: getParams() } }, pr))); toast('Đã lồng tiếng xong', 'ok');
      }));
      const rows = p.segments.map(s => {
        const t = h('textarea', { rows: '2', 'aria-label': 'Bản dịch dòng ' + s.id, value: s.translation || '' }); taMap.set(s.id, t);
        return h('tr', null, h('td', { class: 'tm' }, fmtT(s.start) + ' – ' + fmtT(s.end)), h('td', { style: 'width:34%' }, s.text), h('td', null, t),
          h('td', null, s.fit ? h('span', { class: 'badge ' + s.fit }, { fits: 'Vừa khít', sped_up: 'Đã tăng tốc', overflow: 'Quá dài' }[s.fit] || s.fit) : ''));
      });
      main.append(h('div', { style: 'display:flex;flex-direction:column;gap:14px' },
        h('div', null, h('h2', { class: 'page-h' }, p.name), h('div', { class: 'muted small' }, (p.source_lang || 'auto') + ' → ' + p.target_lang + ' · ' + fmtDur(p.duration) + ' · trạng thái: ' + p.status)),
        h('div', { class: 'grid2' }, h('div', { class: 'card' }, h('div', { class: 'lbl', style: 'margin-bottom:6px' }, 'Bản gốc'), media('Bản gốc', API + '/dub/' + encodeURIComponent(p.id) + '/source', p.has_video)), outBox),
        h('div', { class: 'card' }, h('div', { class: 'row wrap', style: 'align-items:flex-end' },
          h('div', { style: 'width:170px' }, field('Công cụ dịch', engine)), tbtn, h('span', { style: 'width:12px' }),
          h('div', { style: 'width:200px' }, field('Giọng lồng', voice)), h('div', { style: 'width:200px' }, field('Cách khớp thời lượng', strat)),
          h('label', { class: 'switch', style: 'margin-bottom:14px' }, bg, 'Giữ nhạc nền'), h('span', { class: 'grow' }), h('div', { class: 'row', style: 'margin-bottom:10px' }, sbtn, rbtn)), actProg, warnBox),
        h('div', { class: 'row wrap' }, h('span', { class: 'muted small' }, 'Phụ đề:'), subBtn('text', 'Lời gốc (.srt)'), subBtn('translation', 'Bản dịch (.srt)'),
          btn('Chép lời gốc', { icon: 'copy', cls: 'sm', onclick: () => navigator.clipboard.writeText(p.segments.map(s => s.text).join('\n')).then(() => toast('Đã chép vào bộ nhớ tạm', 'ok'), () => toast('Không chép được', 'err')) })),
        h('div', { class: 'card', style: 'padding:6px' }, h('table', { class: 'seg' }, h('thead', null, h('tr', null, h('th', null, 'Thời gian'), h('th', null, 'Lời gốc'), h('th', null, 'Bản dịch'), h('th', null, 'Khớp'))), h('tbody', null, rows)))));
    }
    drawPanel(); drawMain();
  },
};

/* ================= Sách nói ================= */
const SAMPLE_BOOK = '# Chương 1: Buổi sáng ở làng\n\nTrời vừa hửng sáng, sương còn đọng trên những mái nhà thấp. Tiếng gà gáy vọng lại từ cuối xóm.\n[pause 800ms]\nBà Tư mở cửa, hít một hơi thật sâu rồi mỉm cười.\n\n# Chương 2: Người khách lạ\n\nĐến trưa, một người đàn ông lạ mặt xuất hiện ở đầu ngõ. Anh mang theo một chiếc va-li cũ và một nụ cười mệt mỏi.\n[pause 0.5s]\nCả xóm im lặng nhìn theo.\n';
PAGES.audiobook = {
  title: 'Sách nói',
  mount(panel, main) {
    main.classList.add('flex'); let tab = 'make', planTimer = null, planSeq = 0;
    const tabs = h('div', { class: 'tabs', role: 'tablist' }, [['make', 'Sách nói'], ['done', 'Đã tạo']].map(([k, l]) => h('button', { type: 'button', role: 'tab', 'data-k': k, class: k === tab ? 'on' : '', onclick: () => { tab = k; tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); drawPanel(); } }, l)));
    const title = h('input', { type: 'text', placeholder: 'Tên sách', 'aria-label': 'Tên sách' }), author = h('input', { type: 'text', placeholder: 'Tác giả', 'aria-label': 'Tác giả' });
    const fmt = h('select', { 'aria-label': 'Định dạng' }, ['m4b', 'mp3', 'wav'].map(v => h('option', { value: v }, v)));
    const gap = h('input', { type: 'number', min: '0', max: '5000', step: '100', value: '600', 'aria-label': 'Khoảng nghỉ giữa đoạn (ms)' });
    let abLang = { value: S.abLang || '' }; const abLangBox = h('div');
    loadLangs().then(langs => { const lp = langPicker(langs.tts, S.abLang || '', ['', 'Tự nhận diện']); abLang = lp.select; abLang.addEventListener('change', () => { S.abLang = abLang.value; }); abLangBox.replaceChildren(lp); });
    const voiceList = h('div', { role: 'radiogroup', 'aria-label': 'Giọng mặc định', style: 'display:flex;flex-direction:column;gap:2px' });
    const create = btn('Tạo sách nói', { cls: 'primary block' }), cprog = h('div'); const doneBox = h('div', { style: 'display:flex;flex-direction:column;gap:8px' });
    const makeBox = h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, h('div', { class: 'card' }, field('Tên sách', title), field('Tác giả', author), h('div', { class: 'grid2' }, field('Định dạng', fmt), field('Nghỉ đoạn (ms)', gap)), h('div', { class: 'field' }, h('label', null, 'Ngôn ngữ đọc'), abLangBox)),
      h('div', { class: 'card' }, h('h3', null, 'Giọng mặc định'), voiceList), create, cprog);
    panel.append(tabs, makeBox, doneBox);
    function drawPanel() { makeBox.hidden = tab !== 'make'; doneBox.hidden = tab !== 'done'; if (tab === 'done') loadDone(); }
    function drawVoices() {
      if (!S.abVoice || !S.voices.find(v => v.id === S.abVoice)) S.abVoice = S.voices[0] && S.voices[0].id;
      voiceList.replaceChildren(...(S.voices.length ? S.voices.map(v => h('label', { class: 'vitem' + (v.id === S.abVoice ? ' on' : ''), style: 'cursor:pointer' }, h('input', { type: 'radio', name: 'abv', value: v.id, checked: v.id === S.abVoice, style: 'width:auto', onchange: () => { S.abVoice = v.id; drawVoices(); schedulePlan(); } }), h('span', { class: 'nm' }, v.name)))
        : [h('div', { class: 'empty small' }, 'Chưa có giọng nào. Hãy tạo ở mục Giọng nói.')]));
    }
    // ----- main editor -----
    const ta = h('textarea', { class: 'editor', style: 'resize:none;min-height:0;height:100%', 'aria-label': 'Kịch bản sách nói', placeholder: 'Viết hoặc dán kịch bản. Dòng bắt đầu bằng "# " là tên chương.', value: S.abScript });
    const outline = h('div', { class: 'card outline' }), stats = h('div', { class: 'stats' }), warnE = h('span', { class: 'warn' });
    const insert = text => { const a = ta.selectionStart, b = ta.selectionEnd; ta.setRangeText(text, a, b, 'end'); ta.focus(); onEdit(); };
    const vp = h('select', { 'aria-label': 'Giọng sẽ đổi sang' });
    const tbar = h('div', { class: 'toolbar' },
      btn('Chương', { icon: 'hash', cls: 'sm', onclick: () => { const pre = ta.selectionStart && ta.value[ta.selectionStart - 1] !== '\n' ? '\n' : ''; insert(pre + '# Tên chương\n'); } }),
      btn('Nghỉ', { icon: 'pause', cls: 'sm', title: 'Chèn [pause 800ms]', onclick: () => insert('[pause 800ms]') }),
      btn('Đổi giọng', { icon: 'voices', cls: 'sm', onclick: () => { if (vp.value) insert('[voice:' + vp.value + ']'); else toast('Chưa có giọng để chọn', 'err'); } }), vp,
      btn('Âm thanh', { cls: 'sm', title: 'Chèn [laughter] (các tag khác ở trang Đọc văn bản)', onclick: () => insert('[laughter] ') }),
      h('span', { class: 'grow' }), btn('Tải mẫu', { cls: 'sm', icon: 'wand', onclick: () => { ta.value = SAMPLE_BOOK; if (!title.value) title.value = 'Làng nhỏ ven sông'; onEdit(); } }),
      btn('Xóa kịch bản', { cls: 'sm', icon: 'trash', onclick: () => { ta.value = ''; onEdit(); } }));
    main.append(h('div', null, h('h2', { class: 'page-h' }, 'Kịch bản'), h('p', { class: 'muted' }, 'Viết hoặc nhập truyện, chèn giọng và quãng nghỉ rồi xuất thành sách nói có chương.')), tbar, h('div', { class: 'split' }, outline, ta), h('div', { class: 'row' }, stats, warnE));
    function chapters() { const out = []; let pos = 0; for (const ln of ta.value.split('\n')) { const m = ln.match(/^#\s+(.*)/); if (m) out.push({ t: m[1] || '(không tên)', pos }); pos += ln.length + 1; } return out; }
    function jump(pos) { // mirror div measures wrapped height up to pos
      const cs = getComputedStyle(ta), m = h('div'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:pre-wrap;word-wrap:break-word;width:' + ta.clientWidth + 'px;font:' + cs.font + ';line-height:' + cs.lineHeight + ';padding:' + cs.padding + ';';
      m.textContent = ta.value.slice(0, pos); document.body.append(m); const y = m.scrollHeight; m.remove();
      ta.focus(); ta.setSelectionRange(pos, pos); ta.scrollTop = Math.max(0, y - 40);
    }
    function drawOutline() { const cs = chapters(); outline.replaceChildren(h('div', { class: 'lbl', style: 'margin-bottom:6px' }, 'Mục lục'), ...(cs.length ? cs.map(c => h('button', { type: 'button', title: c.t, onclick: () => jump(c.pos) }, c.t)) : [h('div', { class: 'muted small' }, 'Thêm dòng "# Tên chương" để có mục lục.')])); }
    function onEdit() { S.abScript = ta.value; drawOutline(); schedulePlan(); }
    function schedulePlan() { clearTimeout(planTimer); planTimer = setTimeout(plan, 500); }
    async function plan() {
      const seq = ++planSeq;
      if (!ta.value.trim()) { stats.textContent = '0 chương · 0 từ · 0:00'; warnE.textContent = ''; return; }
      try {
        const r = await api('/audiobook/plan', { method: 'POST', json: { script: ta.value, voice: S.abVoice || '' } }); if (seq !== planSeq) return;
        stats.textContent = r.chapters.length + ' chương · ' + r.words + ' từ · ~' + fmtDur(r.est_seconds);
        warnE.textContent = r.missing_voices && r.missing_voices.length ? '⚠ Thiếu giọng: ' + r.missing_voices.join(', ') : '';
      } catch (e) { if (seq === planSeq) { stats.textContent = ''; warnE.textContent = e.status === 402 ? '' : e.message; } }
    }
    ta.addEventListener('input', onEdit);
    create.addEventListener('click', () => {
      if (!ta.value.trim()) { toast('Kịch bản đang trống', 'err'); return; } if (!S.abVoice) { toast('Hãy chọn giọng mặc định', 'err'); return; }
      busy(create, async () => {
        const r = await withProgress(cprog, p => runJob('/audiobook', { method: 'POST', json: { script: ta.value, voice: S.abVoice, title: title.value.trim(), author: author.value.trim(), format: fmt.value, paragraph_gap_ms: +gap.value || 0, language: abLang.value || null, params: getParams() } }, p));
        toast('Đã tạo sách nói: ' + r.file_name, 'ok'); tab = 'done'; tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === 'done')); drawPanel();
      });
    });
    async function loadDone() {
      let items = []; try { items = firstArray(await api('/audiobooks'), 'items', 'audiobooks'); } catch (e) { return; }
      doneBox.replaceChildren(...(items.length ? items.map(a => h('div', { class: 'take' }, h('div', { style: 'font-weight:600;word-break:break-all' }, a.file_name || a.title || a.id), h('div', { class: 'muted small' }, fmtDur(a.seconds) + (a.created ? ' · ' + fmtDate(a.created) : '')),
        h('audio', { controls: true, preload: 'none', src: API + '/audiobooks/' + encodeURIComponent(a.id) + '/download', 'aria-label': 'Nghe ' + (a.file_name || '') }),
        h('div', { class: 'acts' }, h('a', { class: 'btn sm', href: API + '/audiobooks/' + encodeURIComponent(a.id) + '/download', download: a.file_name || 'sach-noi' }, icon('dl'), 'Tải xuống'),
          btn('Xóa', { cls: 'sm danger', icon: 'trash', onclick: async () => { if (!await confirmBox('Xóa sách nói?', 'File sẽ bị xóa vĩnh viễn.')) return; try { await api('/audiobooks/' + encodeURIComponent(a.id), { method: 'DELETE' }); loadDone(); } catch (e) { toast(e.message, 'err'); } } }))))
        : [h('div', { class: 'empty small' }, 'Chưa có sách nói nào')]));
    }
    loadVoices().then(() => { drawVoices(); vp.replaceChildren(...S.voices.map(v => h('option', { value: v.name }, v.name))); plan(); });
    drawOutline(); drawPanel();
  },
};

/* ================= Chép lời ================= */
PAGES.transcribe = {
  title: 'Chép lời',
  mount(panel, main) {
    let file = null, cur = null;
    const listBox = h('div', { style: 'display:flex;flex-direction:column;gap:6px' });
    panel.append(h('h3', { style: 'font-size:14px' }, 'Đã chép'), listBox);
    async function loadList() {
      let items = []; try { items = (await api('/transcriptions')).items || []; } catch (e) { return; }
      listBox.replaceChildren(...(items.length ? items.map(t => h('div', { class: 'vitem' + (cur && cur.id === t.id ? ' on' : '') },
        h('button', { class: 'grow vitem', type: 'button', style: 'padding:0', onclick: async () => { try { show(await api('/transcriptions/' + encodeURIComponent(t.id))); } catch (e) { toast(e.message, 'err'); } } },
          h('span', { class: 'grow' }, h('div', { class: 'nm' }, t.file_name), h('div', { class: 'muted small' }, (t.language || '?') + ' · ' + fmtDur(t.seconds) + ' · ' + fmtDate(t.created)))),
        btn('', { icon: 'trash', cls: 'icon sm danger', aria: 'Xóa', onclick: async () => { if (!await confirmBox('Xóa bản chép lời?', '"' + t.file_name + '" sẽ bị xóa.')) return; try { await api('/transcriptions/' + encodeURIComponent(t.id), { method: 'DELETE' }); if (cur && cur.id === t.id) { cur = null; draw(); } loadList(); } catch (e) { toast(e.message, 'err'); } } })))
        : [h('div', { class: 'empty small' }, 'Chưa có bản nào')]));
    }
    const out = h('div');
    function show(rec) { cur = rec; loadList(); draw(); }
    function draw() {
      out.replaceChildren(); if (!cur) return;
      const ex = f => h('a', { class: 'btn sm', href: API + '/transcriptions/' + encodeURIComponent(cur.id) + '/export?format=' + f, download: '' }, icon('dl'), f.toUpperCase());
      out.append(h('div', { class: 'card' }, h('div', { class: 'row wrap', style: 'margin-bottom:10px' }, h('h3', { class: 'grow', style: 'margin:0' }, cur.file_name), ex('txt'), ex('srt'), ex('vtt'),
        btn('Chép', { icon: 'copy', cls: 'sm', onclick: () => navigator.clipboard.writeText(cur.text).then(() => toast('Đã chép', 'ok')) })),
        h('div', { class: 'muted small', style: 'margin-bottom:8px' }, 'Ngôn ngữ: ' + (cur.language || '?') + ' · ' + fmtDur(cur.seconds) + ' · ' + cur.segments.length + ' câu'),
        h('table', { class: 'seg' }, h('tbody', null, cur.segments.map(sg => h('tr', null, h('td', { class: 'tm' }, fmtT(sg.start) + ' – ' + fmtT(sg.end)), h('td', null, sg.text)))))));
    }
    loadLangs().then(langs => {
      const lang = langSelect(langs.tts.filter(l => l.common), '', ['', 'Tự nhận diện']);
      const go = btn('Chép lời', { cls: 'primary', icon: 'mic', disabled: true }); const prog = h('div');
      go.addEventListener('click', () => busy(go, async () => {
        const fd = new FormData(); fd.append('file', file, file.name); if (lang.value) fd.append('language', lang.value);
        show(await withProgress(prog, pr => runJob('/transcriptions', { method: 'POST', form: fd }, pr))); toast('Đã chép lời xong', 'ok');
      }));
      main.append(h('div', { class: 'setcol' }, h('h2', { class: 'page-h' }, 'Chép lời'), h('p', { class: 'page-s' }, 'Whisper chạy trên máy: ra văn bản và phụ đề TXT / SRT / VTT.'),
        h('div', { class: 'card' }, dropzone('Chọn hoặc kéo thả âm thanh / video', '.mp3,.wav,.m4a,.flac,.ogg,.webm,.mp4,.mov,.mkv,audio/*,video/*', f => { file = f; go.disabled = false; }),
          h('div', { style: 'height:10px' }), h('details', { class: 'more' }, h('summary', null, 'Tuỳ chọn thêm'), field('Ngôn ngữ nói', lang)), go, prog), out));
    });
    loadList();
  },
};

/* ================= Cài đặt ================= */
const SECS = [['general', 'Chung'], ['update', 'Cập nhật'], ['omni', 'Cách đọc (OmniVoice)'], ['models', 'Model'], ['ai', 'Dịch bằng AI'], ['mcp', 'Điều khiển bằng AI'], ['storage', 'Bộ nhớ']];
PAGES.settings = {
  title: 'Cài đặt',
  mount(panel, main) {
    const nav = h('nav', { class: 'setnav', 'aria-label': 'Mục cài đặt' }); panel.append(nav);
    const col = h('div', { class: 'setcol' }); main.append(col);
    const drawNav = () => nav.replaceChildren(...SECS.map(([k, l]) => h('a', { href: '#/settings', role: 'button', tabindex: '0', class: k === S.setSec ? 'on' : '', onclick: () => { S.setSec = k; drawNav(); draw().then(() => enter(col)); }, onkeydown: e => { if (e.key === 'Enter') e.currentTarget.click(); } }, l)));
    const patch = async (obj, msg) => { S.settings = await api('/settings', { method: 'PATCH', json: obj }); toast(msg || 'Đã lưu', 'ok'); return S.settings; };
    async function draw() {
      col.replaceChildren(); let st = S.settings;
      try { st = S.settings = await api('/settings'); } catch (e) { toast(e.message, 'err'); return; }
      const sec = S.setSec; col.append(h('h2', { class: 'page-h' }, (SECS.find(s => s[0] === sec) || SECS[0])[1]));
      const sel = (opts, val, onch, aria) => { const s = h('select', { 'aria-label': aria }, opts.map(([v, l]) => h('option', { value: v }, l))); s.value = val; s.addEventListener('change', () => onch(s.value).catch(e => toast(e.message, 'err'))); return s; };
      if (sec === 'general') col.append(h('div', { class: 'card' },
        field('Giao diện', sel(Object.entries(THEME_VI), themeMode(), async v => setTheme(v), 'Giao diện')),
        field('Thiết bị tính toán', sel([['auto', 'Tự động'], ['cuda', 'GPU (CUDA)'], ['cpu', 'CPU']], st.device, v => patch({ device: v }), 'Thiết bị')),
        field('Chất lượng mặc định', sel([['fast', 'Nhanh'], ['balanced', 'Cân bằng'], ['quality', 'Chất lượng']], st.quality, v => patch({ quality: v }), 'Chất lượng')),
        field('Model chép lời', sel([['large-v3', 'large-v3 (chính xác, nặng)'], ['small', 'small (nhanh, nhẹ)']], st.asr_model, v => patch({ asr_model: v }), 'Model chép lời')),
        h('p', { class: 'muted small', style: 'margin-top:4px' }, 'Bản cá nhân, phi thương mại: trọng số OmniVoice theo giấy phép CC-BY-NC.' + (S.health ? ' Đang chạy trên ' + (S.health.device === 'cuda' ? 'GPU' + (S.health.gpu ? ' (' + S.health.gpu.name + ')' : '') : 'CPU') + '.' : ''))));
      if (sec === 'models') await modelsSection();
      if (sec === 'ai') {
        const llm = st.llm || {};
        const key = h('input', { type: 'password', autocomplete: 'off', placeholder: llm.has_key ? 'Đã lưu khóa — dán khóa mới để thay' : 'Dán API key vào đây' });
        const url = h('input', { type: 'text', value: llm.base_url || '', placeholder: 'Để trống: tự nhận theo key' }); let urlTyped = false;
        url.addEventListener('input', () => { urlTyped = true; });
        const mdl = h('select', { 'aria-label': 'Model', disabled: true }, h('option', { value: llm.model || '' }, llm.model || '(dán key để tải danh sách)')); mdl.value = llm.model || '';
        const status = h('span', { class: 'muted small' }, llm.has_key ? '✓ Đã có API key' : 'Chưa có API key');
        const load = btn('Tải danh sách model', { icon: 'dl' });
        // check the key by listing its models; only a key that works is saved
        const fetchModels = () => busy(load, async () => {
          status.textContent = 'Đang kiểm tra key…';
          // a typed URL wins; otherwise a new key picks its own provider (Gemini, OpenAI, Claude, DeepSeek…)
          const body = { base_url: urlTyped ? url.value.trim() : '' }; if (key.value.trim()) body.api_key = key.value.trim();
          let r; try { r = await api('/llm/models', { method: 'POST', json: body }); } catch (e) { status.textContent = '✗ ' + e.message; throw e; }
          if (!r.models.length) { status.textContent = '✗ Key đúng nhưng không có model chat nào'; return; }
          const keep = r.models.includes(mdl.value) ? mdl.value : r.models[0];
          mdl.replaceChildren(...r.models.map(m => h('option', { value: m }, m))); mdl.value = keep; mdl.disabled = false;
          const l = { base_url: r.base_url, model: keep }; url.value = r.base_url; urlTyped = false; if (body.api_key) l.api_key = body.api_key;
          if (body.api_key || l.model !== llm.model || l.base_url !== llm.base_url) await patch({ llm: l }, 'Đã lưu cài đặt AI');
          key.value = ''; if (body.api_key) await testModel(); key.placeholder = 'Đã lưu khóa — dán khóa mới để thay';
          status.textContent = '✓ ' + r.provider + ' · ' + r.models.length + ' model';
        });
        load.addEventListener('click', fetchModels);
        key.addEventListener('paste', () => setTimeout(fetchModels, 0));
        const testNote = h('div', { class: 'muted small', style: 'margin-top:-6px;margin-bottom:10px' });
        async function testModel() {
          testNote.textContent = 'Đang thử ' + mdl.value + '…';
          try { const t = await api('/llm/test', { method: 'POST', json: { model: mdl.value } }); testNote.textContent = (t.ok ? '✓ ' : '✗ ') + t.message; testNote.style.color = t.ok ? '' : 'var(--danger, #f87171)'; }
          catch (e) { testNote.textContent = '✗ ' + e.message; }
        }
        mdl.addEventListener('change', () => patch({ llm: { model: mdl.value } }, 'Đã chọn ' + mdl.value).then(testModel).catch(e => toast(e.message, 'err')));
        col.append(h('div', { class: 'card' }, h('p', { class: 'muted', style: 'margin-bottom:10px' }, 'Dán API key của Gemini, OpenAI (GPT), Claude, DeepSeek, Grok, Groq hoặc OpenRouter: app tự nhận ra dịch vụ, kiểm tra key và tải các model dùng được, rồi chọn model. Khóa chỉ lưu trên máy này.'),
          field('API key', key), h('div', { class: 'row', style: 'margin-bottom:12px' }, load, status), field('Model', mdl), testNote,
          h('details', { class: 'more' }, h('summary', null, 'Tuỳ chọn thêm'), field('Base URL (dịch vụ khác tương thích OpenAI)', url))));
        if (llm.has_key) fetchModels().catch(() => {});
      }
      if (sec === 'omni') col.append(h('p', { class: 'page-s', style: 'margin-top:0' }, 'Chỉnh cách OmniVoice đọc. Áp dụng cho mọi trang: Đọc văn bản, Thiết kế giọng, Lồng tiếng, Sách nói. Không chắc thì cứ để mặc định.'), h('div', { class: 'card' }, paramsPanel()));
      if (sec === 'storage') col.append(h('div', { class: 'card' },
        field('Tự giải phóng GPU khi không dùng', sel([['5', 'Sau 5 phút'], ['10', 'Sau 10 phút'], ['30', 'Sau 30 phút'], ['0', 'Không, luôn giữ sẵn']], String(st.idle_unload_min ?? 10), v => patch({ idle_unload_min: +v }), 'Tự giải phóng GPU')),
        h('p', { class: 'muted small', style: 'margin:-4px 0 14px' }, 'Model giọng nói chiếm khoảng 2 GB bộ nhớ GPU và 1 GB RAM. Giải phóng khi không dùng giúp máy nhẹ hơn (chơi game, dựng video…); lần đọc tiếp theo chờ thêm khoảng 20 giây để tải lại.'),
        h('div', { class: 'lbl' }, 'Thư mục dữ liệu'), h('p', { style: 'word-break:break-all;margin:4px 0 12px' }, st.data_dir || ''),
        h('div', { class: 'row wrap' }, window.vc && window.vc.showItemInFolder ? btn('Mở thư mục', { icon: 'folder', onclick: () => window.vc.showItemInFolder(st.data_dir) }) : null, btn('Giải phóng bộ nhớ GPU', { onclick: e => busy(e.currentTarget, async () => { await api('/model/unload', { method: 'POST' }); toast('Đã giải phóng model khỏi GPU', 'ok'); }) }))));
      if (sec === 'update') col.append(updateCard());
      if (sec === 'mcp') col.append(await mcpCard());
    }
    async function modelsSection() {
      let m; try { m = await api('/models'); } catch (e) { toast(e.message, 'err'); return; }
      const card = h('div', { class: 'card' }); card.append(h('h3', null, 'Model giọng nói'));
      for (const x of m.models) {
        const holder = h('div'); const b = x.installed ? h('span', { class: 'badge fits' }, 'Đã cài') : btn('Tải xuống', { icon: 'dl', cls: 'sm', onclick: e => busy(e.currentTarget, async () => { await withProgress(holder, p => runJob('/models/' + encodeURIComponent(x.id) + '/download', { method: 'POST' }, p)); toast('Đã tải ' + x.name, 'ok'); refreshHealth(); draw(); }) });
        card.append(h('div', { class: 'mrow', style: 'flex-wrap:wrap' }, h('div', { class: 'grow' }, h('div', { style: 'font-weight:600' }, x.name + (x.required ? ' *' : '')), h('div', { class: 'muted small' }, fmtSize(x.size_mb) + (x.license ? ' · ' + x.license : ''))), b, h('div', { style: 'width:100%' }, holder)));
      }
      const langs = await loadLangs(); const tl = langs.translation.length ? langs.translation : langs.tts; const from = langSelect(tl, 'en'), to = langSelect(tl, 'vi'); const ph = h('div');
      const pk = h('div', { class: 'card' }, h('h3', null, 'Gói dịch offline (Argos)'), (m.translation_packs || []).length ? h('div', { class: 'chips', style: 'margin-bottom:12px' }, m.translation_packs.map(p => h('span', { class: 'badge' + (p.installed ? ' fits' : '') }, p.from + ' → ' + p.to + (p.installed ? ' ✓' : '')))) : h('p', { class: 'muted small' }, 'Chưa có gói nào.'),
        h('div', { class: 'row', style: 'align-items:flex-end' }, h('div', { class: 'grow' }, field('Từ', from)), h('div', { class: 'grow' }, field('Sang', to)), h('div', { style: 'margin-bottom:10px' }, btn('Cài gói', { onclick: e => busy(e.currentTarget, async () => { await withProgress(ph, p => runJob('/translation/packs', { method: 'POST', json: { from: from.value, to: to.value } }, p)); toast('Đã cài gói dịch', 'ok'); draw(); }) }))), ph);
      col.append(card, pk);
    }
    drawNav(); draw();
  },
};

/* ---------- updates (releases of the private GitHub repo, read with this machine's GitHub login) ---------- */
const ipcMsg = e => String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
function markUpdate(u) { S.update = u; const a = $('#rail a[data-k=settings]'); if (a) a.classList.toggle('has-update', !!(u && u.newer)); }
function updateCard() {
  const box = h('div', { class: 'card' });
  if (!window.vc || !window.vc.checkUpdate) { box.append(h('p', { class: 'muted' }, 'Chỉ cập nhật được trong app VVoice (không phải trình duyệt).')); return box; }
  const status = h('div', { class: 'upd-status' }), extra = h('div');
  const checkBtn = btn('Kiểm tra lại', { cls: 'sm', icon: 'search' });
  const show = u => {
    markUpdate(u); extra.replaceChildren();
    if (!u.latest) { status.replaceChildren(h('b', null, 'Chưa có bản phát hành nào'), h('div', { class: 'muted small' }, 'Bạn đang dùng ' + u.current + '.')); return; }
    if (!u.newer) { status.replaceChildren(h('b', null, 'Bạn đang dùng bản mới nhất'), h('div', { class: 'muted small' }, 'Phiên bản ' + u.current + '.')); return; }
    status.replaceChildren(h('b', null, 'Có bản mới: ' + u.latest), h('div', { class: 'muted small' }, 'Đang dùng ' + u.current + (u.date ? ' · phát hành ' + fmtDate(u.date) : '') + (u.size ? ' · tải ' + fmtSize(u.size / 1048576) : '')));
    const go = btn('Cập nhật ngay', { cls: 'primary', icon: 'dl' }), prog = h('div');
    go.addEventListener('click', () => busy(go, async () => {
      checkBtn.disabled = true; const p = progressBox(); prog.replaceChildren(p);
      try {
        await window.vc.installUpdate(f => p.set(f, f < 1 ? 'Đang tải bản ' + u.latest + '…' : 'Đang cài…'));
        p.set(1, 'Đang cài, VVoice sẽ tự đóng và mở lại sau ít giây…');
      } catch (e) { prog.replaceChildren(); checkBtn.disabled = false; throw { message: ipcMsg(e) }; }
    }));
    extra.append(u.notes ? h('div', { class: 'upd-notes' }, h('div', { class: 'lbl' }, 'Có gì mới'), h('p', null, u.notes)) : null, h('div', { class: 'row', style: 'margin-top:12px' }, go), prog,
      h('p', { class: 'muted small', style: 'margin-top:10px' }, 'Giọng, bản đọc và cài đặt của bạn được giữ nguyên.'));
  };
  const check = () => busy(checkBtn, async () => {
    status.replaceChildren(h('span', { class: 'muted' }, 'Đang kiểm tra…')); extra.replaceChildren();
    try { show(await window.vc.checkUpdate()); } catch (e) { status.replaceChildren(h('b', null, 'Không kiểm tra được'), h('div', { class: 'muted small' }, ipcMsg(e))); }
  });
  checkBtn.addEventListener('click', check);
  box.append(h('div', { class: 'row', style: 'align-items:flex-start' }, h('div', { class: 'grow' }, status), checkBtn), extra);
  if (S.update) show(S.update); else check();
  return box;
}
async function checkUpdateQuietly() {
  if (!window.vc || !window.vc.checkUpdate) return;
  try { const u = await window.vc.checkUpdate(); markUpdate(u); if (u.newer) toast('Có bản mới ' + u.latest + '. Bấm để cập nhật.', 'ok', () => { S.setSec = 'update'; location.hash = '#/settings'; route(); }); } catch (e) { /* offline or not logged in: the Settings page says why */ }
}

/* ---------- MCP: let an AI assistant drive the app ---------- */
async function mcpCard() {
  const m = await api('/mcp');
  const copy = (text, what) => navigator.clipboard.writeText(text).then(() => toast('Đã chép ' + what, 'ok'), () => toast('Không chép được', 'err'));
  const json = JSON.stringify(m.config, null, 2);
  const block = (title, text, what, note) => h('div', { class: 'mcp-block' },
    h('div', { class: 'row', style: 'margin-bottom:6px' }, h('b', { class: 'grow' }, title), btn('Chép', { icon: 'copy', cls: 'sm', onclick: () => copy(text, what) })),
    h('pre', { class: 'mcp-code' }, text), note ? h('p', { class: 'muted small', style: 'margin:6px 0 0' }, note) : null);
  const TOOLS = [['speak / speak_lines', 'đọc văn bản, mỗi dòng một file'], ['design_voice / clone_voice', 'thiết kế giọng từ mô tả, nhân bản từ file ghi âm'],
    ['transcribe', 'chép lời, xuất txt/srt/vtt'], ['dub_start → dub_update → dub_render', 'lồng tiếng video, sửa bản dịch'],
    ['make_audiobook', 'sách nói m4b/mp3 nhiều chương'], ['list_voices, history, settings, free_gpu…', 'xem giọng, lịch sử, đổi cài đặt']];
  return h('div', { class: 'card' },
    h('p', { style: 'margin-top:0' }, 'Cho trợ lý AI (Claude, Cursor, Hermes…) tự dùng VVoice thay bạn: chỉ cần nhắn kiểu "đọc đoạn này bằng giọng Nam trầm rồi lưu vào Desktop" hay "lồng tiếng video này sang tiếng Việt". AI gọi VVoice qua MCP, file kết quả lưu trong Documents\\VVoice và cũng hiện trong lịch sử của app. App chưa mở thì AI tự mở.'),
    block('Claude Desktop, Cursor, Hermes… (dán vào phần mcpServers của file cấu hình)', json, 'cấu hình MCP'),
    block('Claude Code (chạy trong terminal)', m.claude_code, 'lệnh'),
    h('div', { class: 'lbl', style: 'margin-top:14px' }, 'AI làm được'),
    h('ul', { class: 'mcp-tools' }, ...TOOLS.map(([n, d]) => h('li', null, h('code', null, n), ' — ' + d))),
    h('p', { class: 'muted small', style: 'margin-bottom:0' }, m.ready ? 'Máy chủ MCP đã sẵn sàng ở ' + m.script : 'Chưa chép được máy chủ MCP vào thư mục dữ liệu, hãy mở lại app.'));
}

/* ---------- boot ---------- */
buildRail();
$('#themeBtn').addEventListener('click', e => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', e.currentTarget));
applyTheme();
$('#retry').addEventListener('click', () => refreshHealth().then(route));
window.addEventListener('hashchange', route);
// rest the always-on decorations (logo, theme button) while another window has the focus
window.addEventListener('blur', () => document.documentElement.classList.add('away'));
window.addEventListener('focus', () => document.documentElement.classList.remove('away'));
refreshHealth().then(() => api('/settings').then(s => { S.settings = s; }).catch(() => {})).finally(route);
setTimeout(checkUpdateQuietly, 5000);
setInterval(refreshHealth, 15000);
