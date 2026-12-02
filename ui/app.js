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
  voices: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  speech: '<path d="M4 10v4M8 6v12M12 3v18M16 8v8M20 11v2"/>',
  dub: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  gear: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
  dl: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  up: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  wand: '<path d="M4 20L15 9M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 12l.7 1.3L21 14l-1.3.7L19 16l-.7-1.3L17 14l1.3-.7z"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  wave: '<path d="M3 12h2l2-6 4 12 3-9 2 3h5"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};
const icon = (n, size) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); if (size) { s.style.width = s.style.height = size + 'px'; } s.innerHTML = P[n] || ''; return s; }; // P is a static, trusted table
const btn = (label, o = {}) => h('button', { class: 'btn ' + (o.cls || ''), type: 'button', 'aria-label': o.aria || label || null, title: o.title || null, onclick: o.onclick, disabled: o.disabled }, o.icon ? icon(o.icon) : null, label);
const initials = n => (String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('') || '?').toUpperCase();
const srtT = s => { const ms = Math.round(Math.max(0, +s || 0) * 1000), p = (n, w = 2) => String(n).padStart(w, '0'); return p(Math.floor(ms / 3600000)) + ':' + p(Math.floor(ms / 60000) % 60) + ':' + p(Math.floor(ms / 1000) % 60) + ',' + p(ms % 1000, 3); };
const fmtT = s => { s = Math.max(0, +s || 0); const m = Math.floor(s / 60); return m + ':' + (s % 60).toFixed(1).padStart(4, '0'); };
const fmtDur = s => { s = Math.round(+s || 0); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };
const fmtSize = mb => mb >= 1024 ? (mb / 1024).toFixed(1) + ' GB' : Math.round(mb) + ' MB';
const fmtDate = v => { const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v); return isNaN(d) ? '' : d.toLocaleString('vi-VN'); };
const firstArray = (o, ...keys) => { if (Array.isArray(o)) return o; for (const k of keys) if (o && Array.isArray(o[k])) return o[k]; for (const k in o || {}) if (Array.isArray(o[k])) return o[k]; return []; };

function toast(msg, type) {
  const t = h('div', { class: 'toast ' + (type || ''), role: 'status' }, msg);
  $('#toasts').append(t); setTimeout(() => t.remove(), 4500);
}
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
const lockSeed = seed => { const p = getParams(); p.seed = +seed; setParams(p); toast('Đã khóa seed ' + seed + ' (Cài đặt → Tham số OmniVoice). Xóa ô Seed để quay lại ngẫu nhiên.', 'ok'); };
// several variants only make sense with different seeds: a locked seed is ignored when more than 1 is asked for
const variantParams = n => { const p = getParams(); if (n > 1) delete p.seed; return p; };

/* ---------- OmniVoice generation parameters (saved on this machine, used by every page) ---------- */
const PARAM_DEF = [
  ['num_step', 'Số bước khuếch tán', 'Trống = theo mức Chất lượng (16/32/48). Nhiều bước: kỹ hơn, chậm hơn', 'number', 4, 64, 1],
  ['guidance_scale', 'Guidance (CFG)', 'Mặc định 2.0. Cao: bám chữ và giọng mẫu hơn, quá cao dễ gắt', 'number', 0, 6, 0.1],
  ['t_shift', 't_shift', 'Mặc định 0.1. Nhỏ: dồn bước vào đoạn nhiễu cao', 'number', 0.01, 1, 0.01],
  ['class_temperature', 'Nhiệt độ token', 'Mặc định 0 (tham lam). Tăng: đa dạng hơn, kém ổn định hơn', 'number', 0, 2, 0.05],
  ['position_temperature', 'Nhiệt độ vị trí', 'Mặc định 5.0', 'number', 0, 20, 0.5],
  ['layer_penalty_factor', 'Phạt lớp codebook', 'Mặc định 5.0', 'number', 0, 20, 0.5],
  ['seed', 'Seed', 'Trống = ngẫu nhiên. Cùng seed + cùng chữ = cùng kết quả', 'number', 0, 2147483647, 1],
  ['denoise', 'Khử nhiễu (denoise token)', 'Mặc định bật', 'check'],
  ['normalize_numbers', 'Đọc số thành chữ', 'VD 2026 → hai nghìn… (num2words, không áp dụng tiếng Trung)', 'check'],
];
const getParams = () => { try { return JSON.parse(localStorage.getItem('vv.params') || '{}') || {}; } catch (e) { return {}; } };
const setParams = p => localStorage.setItem('vv.params', JSON.stringify(p));
function paramsPanel(onchange) {
  const box = h('div', { class: 'params' });
  function draw() {
    const cur = getParams(); box.replaceChildren();
    for (const [k, label, hint, type, min, max, step] of PARAM_DEF) {
      let ctl;
      if (type === 'check') {
        const def = k === 'denoise';
        ctl = h('input', { type: 'checkbox', checked: cur[k] === undefined ? def : !!cur[k] });
        ctl.addEventListener('change', () => { const p = getParams(); if (ctl.checked === def) delete p[k]; else p[k] = ctl.checked; setParams(p); onchange && onchange(); });
        box.append(h('div', { class: 'field' }, h('label', { class: 'switch', title: hint, style: 'margin:6px 0' }, ctl, label), h('div', { class: 'muted small' }, hint)));
      } else {
        ctl = h('input', { type: 'number', min: String(min), max: String(max), step: String(step), value: cur[k] ?? '', placeholder: 'mặc định' });
        ctl.addEventListener('change', () => { const p = getParams(); if (ctl.value === '') delete p[k]; else p[k] = +ctl.value; setParams(p); onchange && onchange(); });
        box.append(h('div', { class: 'field' }, h('label', null, label), ctl, h('div', { class: 'muted small' }, hint)));
      }
    }
    box.append(h('div', { class: 'row', style: 'grid-column:1/-1' }, btn('Về mặc định', { cls: 'sm', onclick: () => { setParams({}); draw(); onchange && onchange(); toast('Đã đặt lại tham số OmniVoice', 'ok'); } }),
      h('span', { class: 'muted small' }, Object.keys(getParams()).length ? 'Đang chỉnh ' + Object.keys(getParams()).length + ' tham số' : 'Đang dùng mặc định')));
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
  const rb = h('button', { class: 'recbtn', type: 'button', 'aria-label': 'Ghi âm', title: 'Ghi âm' }, icon('mic', 24));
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
  function stop() { clearInterval(timer); if (mr && mr.state !== 'inactive') mr.stop(); rb.classList.remove('rec'); rb.replaceChildren(icon('mic', 24)); rb.setAttribute('aria-label', 'Ghi âm'); status.textContent = 'Đã ghi xong'; }
  rb.addEventListener('click', () => (mr && mr.state === 'recording') ? stop() : start());
  listMics();
  return h('div', { class: 'card', style: 'display:flex;flex-direction:column;align-items:center;gap:10px' }, rb, h('div', { class: 'row' }, time, status), h('div', { style: 'width:100%' }, field('Thiết bị thu', mic)), prev);
}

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
function renderTopRight() {
  const hh = S.health; if (!hh) return;
  $('#topright').replaceChildren(
    h('span', { class: 'chip-top', title: 'Thiết bị tính toán' }, hh.device === 'cuda' ? 'GPU' : 'CPU'),
    h('span', { class: 'chip-top', title: 'Trọng số OmniVoice là CC-BY-NC: chỉ dùng cá nhân, phi thương mại' }, 'Cá nhân · phi thương mại'));
}

/* ---------- router ---------- */
const PAGES = {};
const NAV = [['home', 'Tổng quan', 'home'], ['voices', 'Giọng nói', 'voices'], ['speech', 'Đọc văn bản', 'speech'], ['dub', 'Lồng tiếng', 'dub'], ['audiobook', 'Sách nói', 'book'], ['transcribe', 'Chép lời', 'mic']];
function buildRail() {
  const r = $('#rail');
  r.append(h('img', { class: 'logo', src: 'logo-dark.png', alt: 'VVoice', title: 'VVoice' }));
  for (const [k, label, ic] of NAV) r.append(h('a', { href: '#/' + k, 'data-k': k }, icon(ic, 22), h('span', null, label)));
  r.append(h('div', { class: 'sp' }), h('div', { id: 'dot', class: 'dot', role: 'img', 'aria-label': 'Trạng thái engine' }),
    h('a', { href: '#/settings', 'data-k': 'settings' }, icon('gear', 22), h('span', null, 'Cài đặt')));
}
function route() {
  const k = (location.hash.match(/^#\/(\w+)/) || [])[1];
  const key = PAGES[k] ? k : 'home';
  const pg = PAGES[key];
  document.querySelectorAll('#rail a').forEach(a => { const on = a.dataset.k === key; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('#title').textContent = pg.title; document.title = pg.title + ' — VVoice';
  const panel = h('aside', { id: 'panel', class: 'panel', 'aria-label': 'Bảng bên' }), main = h('main', { id: 'main', class: 'main' });
  main.dataset.page = key; panel.hidden = !!pg.noPanel; $('.body').classList.toggle('nopanel', !!pg.noPanel);
  if (S.homeCleanup) { S.homeCleanup(); S.homeCleanup = null; }
  $('#panel').replaceWith(panel); $('#main').replaceWith(main);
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
    function drawMain() { main.replaceChildren(); const v = S.voices.find(x => x.id === S.voiceSel); if (v) detail(v); else tabsView(); }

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
          out.append(h('div', { class: 'card' }, h('div', { class: 'row', style: 'margin-bottom:6px' }, h('b', { class: 'grow' }, 'Bản ' + (k + 1)), h('span', { class: 'muted small' }, 'seed ' + seed), btn('Khóa seed', { cls: 'sm', onclick: () => lockSeed(seed) }), sv), au,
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
          h('details', { class: 'more' }, h('summary', null, 'Tham số OmniVoice (dùng chung mọi trang)'), paramsPanel()))));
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
            result.append(h('div', { class: 'card', style: 'margin-bottom:8px' }, n > 1 ? h('div', { class: 'lbl', style: 'margin-bottom:4px' }, 'Bản ' + (k + 1)) : null, au,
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
    const makeBox = h('div', { style: 'display:flex;flex-direction:column;gap:12px' }, h('div', { class: 'card' }, field('Tên sách', title), field('Tác giả', author), h('div', { class: 'grid2' }, field('Định dạng', fmt), field('Nghỉ giữa đoạn (ms)', gap)), h('div', { class: 'field' }, h('label', null, 'Ngôn ngữ đọc'), abLangBox)),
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
const SECS = [['general', 'Chung'], ['omni', 'Tham số OmniVoice'], ['models', 'Model'], ['ai', 'Dịch bằng AI'], ['storage', 'Bộ nhớ'], ['about', 'Giới thiệu']];
const ATTR = 'Built with Higgs Materials licensed from Boson AI USA, Inc., Copyright Boson AI USA, Inc., All Rights Reserved and Meta Llama 3 licensed under the Meta Llama 3 Community License, Copyright Meta Platforms, Inc., All Right Reserved. based on Meta Llama 3';
PAGES.settings = {
  title: 'Cài đặt',
  mount(panel, main) {
    const nav = h('nav', { class: 'setnav', 'aria-label': 'Mục cài đặt' }); panel.append(nav);
    const col = h('div', { class: 'setcol' }); main.append(col);
    const drawNav = () => nav.replaceChildren(...SECS.map(([k, l]) => h('a', { href: '#/settings', role: 'button', tabindex: '0', class: k === S.setSec ? 'on' : '', onclick: () => { S.setSec = k; drawNav(); draw(); }, onkeydown: e => { if (e.key === 'Enter') e.currentTarget.click(); } }, l)));
    const patch = async (obj, msg) => { S.settings = await api('/settings', { method: 'PATCH', json: obj }); toast(msg || 'Đã lưu', 'ok'); return S.settings; };
    async function draw() {
      col.replaceChildren(); let st = S.settings;
      try { st = S.settings = await api('/settings'); } catch (e) { toast(e.message, 'err'); return; }
      const sec = S.setSec; col.append(h('h2', { class: 'page-h' }, (SECS.find(s => s[0] === sec) || SECS[0])[1]));
      const sel = (opts, val, onch, aria) => { const s = h('select', { 'aria-label': aria }, opts.map(([v, l]) => h('option', { value: v }, l))); s.value = val; s.addEventListener('change', () => onch(s.value).catch(e => toast(e.message, 'err'))); return s; };
      if (sec === 'general') col.append(h('div', { class: 'card' },
        field('Thiết bị tính toán', sel([['auto', 'Tự động'], ['cuda', 'GPU (CUDA)'], ['cpu', 'CPU']], st.device, v => patch({ device: v }), 'Thiết bị')),
        field('Chất lượng mặc định', sel([['fast', 'Nhanh'], ['balanced', 'Cân bằng'], ['quality', 'Chất lượng']], st.quality, v => patch({ quality: v }), 'Chất lượng')),
        field('Model chép lời', sel([['large-v3', 'large-v3 (chính xác, nặng)'], ['small', 'small (nhanh, nhẹ)']], st.asr_model, v => patch({ asr_model: v }), 'Model chép lời'))));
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
      if (sec === 'omni') col.append(h('div', { class: 'card' }, h('p', { class: 'muted', style: 'margin-bottom:12px' }, 'Các tham số sinh giọng của OmniVoice. Lưu trên máy này và dùng cho Đọc văn bản, Thiết kế giọng, Lồng tiếng và Sách nói. Để trống = mặc định của model.'), paramsPanel()));
      if (sec === 'storage') col.append(h('div', { class: 'card' }, h('div', { class: 'lbl' }, 'Thư mục dữ liệu'), h('p', { style: 'word-break:break-all;margin:4px 0 12px' }, st.data_dir || ''),
        h('div', { class: 'row wrap' }, window.vc && window.vc.showItemInFolder ? btn('Mở thư mục', { icon: 'folder', onclick: () => window.vc.showItemInFolder(st.data_dir) }) : null, btn('Giải phóng bộ nhớ GPU', { onclick: e => busy(e.currentTarget, async () => { await api('/model/unload', { method: 'POST' }); toast('Đã giải phóng model khỏi GPU', 'ok'); }) }))));
      if (sec === 'about') col.append(h('div', { class: 'card' }, h('p', null, 'VVoice · phiên bản ' + ((S.health && S.health.version) || '?') + (window.vc && window.vc.version ? ' (ứng dụng ' + window.vc.version + ')' : '')),
          h('p', { class: 'muted', style: 'margin-top:8px' }, 'Bản cá nhân, phi thương mại: trọng số OmniVoice là CC-BY-NC. Không dùng cho việc kiếm tiền (kênh bật kiếm tiền, khách hàng, bán lại). Chỉ clone giọng khi có sự đồng ý của chủ giọng.')),
        h('div', { class: 'card' }, h('h3', null, 'Ghi công'), h('p', { class: 'attr' }, ATTR), h('p', { class: 'attr', style: 'margin-top:10px' }, 'OmniVoice (k2-fsa; mã nguồn Apache-2.0, trọng số model CC-BY-NC — chỉ dùng phi thương mại) · faster-whisper (MIT) · Demucs (MIT) · Argos Translate (MIT) · FFmpeg (LGPL)')));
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

/* ================= Tổng quan: feature mosaic (layout, sizes, colours and entrance follow the design prompt; content is live app data) ================= */
const SVGNS = 'http://www.w3.org/2000/svg';
const svg = (vb, inner, cls) => { const e = document.createElementNS(SVGNS, 'svg'); e.setAttribute('viewBox', vb); e.setAttribute('aria-hidden', 'true'); if (cls) e.setAttribute('class', cls); e.innerHTML = inner; return e; }; // static, trusted markup only
const STAR = (cx, cy, r, k) => { const q = r * (k || 0.18); return `M${cx} ${cy - r}C${cx + q} ${cy - q} ${cx + q} ${cy - q} ${cx + r} ${cy}C${cx + q} ${cy + q} ${cx + q} ${cy + q} ${cx} ${cy + r}C${cx - q} ${cy + q} ${cx - q} ${cy + q} ${cx - r} ${cy}C${cx - q} ${cy - q} ${cx - q} ${cy - q} ${cx} ${cy - r}Z`; };
const HOME_SVG = {
  sparkle: () => svg('0 0 24 24', `<defs><mask id="vvSpk"><rect width="24" height="24" fill="#fff"/><path d="${STAR(12, 12, 7.6, 0.16)}" fill="#000"/></mask></defs><circle cx="12" cy="12" r="12" fill="#000" mask="url(#vvSpk)"/><path d="${STAR(12, 12, 4.2, 0.16)}" fill="#000"/>`, 'spk'),
  check: () => svg('0 0 24 24', '<path d="M5 12.6l4.4 4.3L19 7.4" fill="none" stroke="#161616" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'),
  ai: () => svg('0 0 24 24', `<path d="${STAR(7, 6.2, 4.2, 0.2)}" fill="#eff4e6" stroke="#4f7433" stroke-width="2.2" stroke-linejoin="round"/><path d="${STAR(14.2, 14.4, 7.4, 0.2)}" fill="#eff4e6" stroke="#4f7433" stroke-width="2.25" stroke-linejoin="round"/>`),
  cursor: () => svg('0 0 24 28', '<path d="M3.2 1.8v20.6l5.3-4.9 3.5 7.9 3.6-1.6-3.4-7.7h7.2z" fill="#fff" stroke="#2b2b2b" stroke-width="1.3" stroke-linejoin="round"/>', 'mcursor'),
  mag: () => svg('0 0 24 24', '<circle cx="10.4" cy="10.4" r="7.1" fill="none" stroke="#121212" stroke-width="2.2"/><path d="M15.6 15.6l5.2 5.2" stroke="#121212" stroke-width="2.2" stroke-linecap="round"/>'),
  mic: () => svg('0 0 16 20', '<rect x="4.6" y="1" width="6.8" height="11" rx="3.4" fill="#141414"/><path d="M2 9.2a6 6 0 0 0 12 0" fill="none" stroke="#141414" stroke-width="1.7" stroke-linecap="round"/><path d="M8 15.3v3M4.8 18.9h6.4" stroke="#141414" stroke-width="1.7" stroke-linecap="round"/>'),
  // four coloured pods: the "design a voice" chip (the spec's floating chip)
  pods: () => svg('0 0 24 24', '<rect x="2" y="9.6" width="9.2" height="4.4" rx="2.2" fill="#E01E5A"/><rect x="9.6" y="2" width="4.4" height="9.2" rx="2.2" fill="#36C5F0"/><rect x="12.8" y="10" width="9.2" height="4.4" rx="2.2" fill="#2EB67D"/><rect x="10" y="12.8" width="4.4" height="9.2" rx="2.2" fill="#ECB22E"/>'),
  plus: () => svg('0 0 24 24', '<circle cx="12" cy="12" r="11" fill="#15201a"/><path d="M12 7v10M7 12h10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'),
};
const AV_BG = ['linear-gradient(145deg,#7b83eb,#4b53bc)', 'linear-gradient(145deg,#5f8b3e,#3d7a3e)', 'linear-gradient(145deg,#f2b705,#c98a06)', 'linear-gradient(145deg,#e46a8f,#c2416a)', 'linear-gradient(145deg,#36a5d6,#1f78a8)', 'linear-gradient(145deg,#8f6ad8,#6a45b5)'];
const hashStr = t => [...String(t)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const DAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const fmtMin = sec => sec >= 3600 ? (sec / 3600).toFixed(1).replace('.0', '') + ' giờ' : sec >= 60 ? Math.round(sec / 60) + ' phút' : Math.round(sec) + ' giây';
const fmtShort = sec => sec >= 3600 ? (sec / 3600).toFixed(1).replace('.0', '') + 'h' : sec >= 60 ? Math.round(sec / 60) + 'p' : Math.round(sec) + 's';
const tsMs = v => (typeof v === 'number' && v < 1e12 ? v * 1000 : +new Date(v));
const go = (hash, prep) => { if (prep) prep(); if (location.hash === hash) route(); else location.hash = hash; };

async function homeData() {
  const safe = (p, k) => api(p).then(r => r[k] || []).catch(() => []);
  const [voices, takes, batches, books] = await Promise.all([loadVoices(), safe('/takes?limit=1000', 'takes'), safe('/batches', 'batches'), safe('/audiobooks', 'audiobooks')]);
  const items = [...takes, ...batches, ...books].map(x => ({ t: tsMs(x.created), s: +x.seconds || 0 }));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = [...Array(7)].map((_, i) => { const d = new Date(today); d.setDate(d.getDate() - 6 + i); return { d, s: 0 }; });
  for (const it of items) { const i = Math.floor((it.t - +days[0].d) / 86400000); if (i >= 0 && i < 7) days[i].s += it.s; }
  return { voices, takes, days, week: days.reduce((a, d) => a + d.s, 0) };
}

function homeSearch(input, results) {
  let hits = [], cur = -1;
  const pages = [...NAV, ['settings', 'Cài đặt']].map(([k, l]) => ({ k: 'Trang', x: l, run: () => go('#/' + k) }));
  function find(q) {
    q = q.trim().toLowerCase(); if (!q) return [];
    const has = t => String(t || '').toLowerCase().includes(q);
    const out = pages.filter(p => has(p.x));
    for (const v of S.voices) if (has(v.name) || has(v.language)) out.push({ k: 'Giọng', x: v.name, run: () => go('#/voices', () => { S.voiceSel = v.id; }) });
    for (const t of S.homeTakes || []) if (has(t.text)) out.push({ k: 'Bản đọc', x: t.text, run: () => go('#/speech', () => { S.speechText = t.text; if (t.voice) S.speechVoice = t.voice; }) });
    for (const l of (S.langs && S.langs.tts) || []) if (has(l.name) || l.code.toLowerCase() === q) out.push({ k: 'Ngôn ngữ', x: l.name + ' · ' + l.code, run: () => go('#/speech', () => { S.speechLang = l.code; }) });
    return out.slice(0, 40);
  }
  function draw() {
    results.hidden = !input.value.trim();
    results.replaceChildren(...(hits.length ? hits.map((r, i) => h('button', { type: 'button', role: 'option', class: i === cur ? 'on' : '', 'aria-selected': String(i === cur), onmousedown: e => { e.preventDefault(); r.run(); } }, h('span', { class: 'k' }, r.k), h('span', { class: 'x' }, r.x)))
      : [h('div', { class: 'none' }, 'Không thấy kết quả cho "' + input.value.trim() + '"')]));
    const on = results.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  input.addEventListener('input', () => { hits = find(input.value); cur = hits.length ? 0 : -1; draw(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; draw(); } }
    else if (e.key === 'Enter' && hits[cur]) hits[cur].run();
    else if (e.key === 'Escape') { input.value = ''; hits = []; draw(); }
  });
  input.addEventListener('blur', () => setTimeout(() => { results.hidden = true; }, 120));
  input.addEventListener('focus', () => { if (input.value.trim()) draw(); });
  loadLangs();
}

PAGES.home = {
  title: 'Tổng quan', noPanel: true,
  async mount(panel, main) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, animate = !reduce && !window.__entrancePlayed;
    const root = h('div', { class: 'home' + (animate ? ' motion-pending' : '') });
    let failsafe = animate ? setTimeout(() => root.classList.remove('motion-pending'), 2400) : 0;
    main.append(root);
    // design units: the stage is authored at 1374 x 666 (or 1025 x 918 when the area is tall); --u scales it to the main area
    const fit = () => {
      const w = main.clientWidth, hh = main.clientHeight; if (!w || !hh) return;
      const desk = Math.min(w * 0.97 / 1374, hh * 0.95 / 666), tab = Math.min(w * 0.97 / 1025, hh * 0.95 / 918);
      root.classList.toggle('tab', tab > desk * 1.04); root.style.setProperty('--u', Math.max(tab > desk * 1.04 ? tab : desk, 0.3) + 'px');
    };
    const ro = new ResizeObserver(fit); ro.observe(main); fit();
    S.homeCleanup = () => { ro.disconnect(); clearTimeout(failsafe); };

    const data = await Promise.race([homeData(), sleep(1500).then(() => null)]) || { voices: S.voices, takes: [], days: [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { d, s: 0 }; }), week: 0 };
    S.homeTakes = data.takes;
    const open = (el, fn, label) => { el.tabIndex = 0; el.setAttribute('role', 'link'); el.setAttribute('aria-label', label); el.addEventListener('click', e => { if (!e.target.closest('button,input')) fn(); }); el.addEventListener('keydown', e => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fn(); } }); return el; };

    // card 1 — latest result (spec: notification toast)
    const last = data.takes[0];
    const notif = open(h('section', { class: 'mc notif', 'aria-label': 'Bản đọc mới nhất' },
      h('div', { class: 'toast-wrap' }, h('div', { class: 'toast-ledge' }), h('div', { class: 'mtoast' }, HOME_SVG.sparkle(),
        h('div', { class: 'tx' }, h('div', { class: 't1' }, last ? 'Đã tạo giọng đọc!' : 'Sẵn sàng đọc!'), h('div', { class: 't2' }, last ? last.text : 'Chưa có bản đọc nào. Bấm để đọc văn bản đầu tiên')),
        h('div', { class: 't3' }, last ? new Date(tsMs(last.created)).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '')))),
      () => go('#/speech'), 'Mở trang Đọc văn bản');

    // card 2 — saved voices as chips (spec: integrations)
    const vs = [...data.voices].sort((a, b) => a.name.length - b.name.length).slice(0, 5);
    const chip = v => h('button', { class: 'mchip', type: 'button', title: v.name, onclick: () => go('#/voices', () => { S.voiceSel = v.id; }) },
      h('span', null, v.name), h('i', { class: 'av', style: 'background:' + AV_BG[hashStr(v.id) % AV_BG.length] }, initials(v.name)));
    const add = () => h('button', { class: 'mchip', type: 'button', onclick: () => go('#/voices', () => { S.voiceSel = null; S.voiceTab = 'clone'; }) }, h('span', null, 'Nhân bản giọng'), HOME_SVG.plus());
    // two long names do not fit one row of pills: keep one per row rather than truncating both
    const pair = r => r.length === 2 && r[0].name.length + r[1].name.length > 20 ? r.slice(0, 1) : r;
    const rows = [vs.slice(0, 1), pair(vs.slice(1, 3)), pair(vs.slice(3, 5))].map(r => r.map(chip));
    if (vs.length < 5) rows[Math.min(2, Math.floor((vs.length + 1) / 2))].push(add());
    const connect = open(h('section', { class: 'mc connect', 'aria-label': 'Giọng nói đã lưu' },
      h('h2', null, 'Giọng của bạn', h('br'), 'sẵn sàng.'), h('p', { class: 'sub' }, data.voices.length + ' giọng đã lưu · 646 ngôn ngữ'),
      h('div', { class: 'chipset' }, rows.map((r, i) => h('div', { class: 'chip-row r' + (i + 1) }, r))),
      h('button', { class: 'mchip chip-float', type: 'button', onclick: () => go('#/voices', () => { S.voiceSel = null; S.voiceTab = 'design'; }) }, h('span', null, 'Thiết kế'), HOME_SVG.pods())),
      () => go('#/voices'), 'Mở trang Giọng nói');

    // card 3 — hero
    const bars = n => [...Array(n)].map((_, i) => h('i', { style: 'height:' + Math.round(18 + 78 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))) + '%' }));
    const win = (cls, extra) => h('div', { class: 'win ' + cls }, h('div', { class: 'tb' }, h('i'), h('i'), h('i')), h('div', { class: 'wb' }, h('div', { class: 'strip' }), extra));
    const automate = open(h('section', { class: 'mc automate', 'aria-label': 'Đọc văn bản' },
      h('div', { class: 'pad' }, h('h2', null, h('span', { class: 'g' }, 'Nhân bản'), ' giọng nói.', h('br'), 'Đọc mọi ngôn ngữ.'),
        h('p', { class: 'sub' }, 'OmniVoice chạy ngay trên máy bạn: đọc văn bản, lồng tiếng, sách nói.')),
      h('div', { class: 'illo', 'aria-hidden': 'true' },
        win('win-back', h('div', { class: 'wave' }, bars(26))),
        win('win-front', [h('div', { class: 'wave' }, bars(30)), h('div', { class: 'lines' }, h('i'), h('i'), h('i'))]),
        h('div', { class: 'pill-wf' }, h('span', { class: 'tick' }, HOME_SVG.check()), 'Đã đọc xong'),
        h('div', { class: 'pill-ai' }, h('div', { class: 'sk' }, h('i'), h('i')), HOME_SVG.ai()),
        HOME_SVG.cursor())),
      () => go('#/speech'), 'Mở trang Đọc văn bản');

    // card 4 — audio made over the last 7 days (spec: productivity insights); today is the gold bar
    const max = Math.max(...data.days.map(d => d.s), 1);
    const desc = data.days.map(d => DAY_VI[d.d.getDay()] + ' ' + fmtMin(d.s)).join(', ');
    const insights = open(h('section', { class: 'mc insights', 'aria-label': 'Thống kê' },
      h('span', { class: 'tag' }, 'Thống kê 7 ngày'), h('h2', null, fmtMin(data.week)), h('p', { class: 'sub' }, 'âm thanh đã tạo tuần này!'),
      h('div', { class: 'chart', role: 'img', 'aria-label': 'Âm thanh đã tạo mỗi ngày: ' + desc },
        data.days.map((d, i) => h('div', { class: 'col' }, h('div', { class: 'qbar' + (i === 6 ? ' top' : ''), style: 'height:calc(var(--u)*' + (43.2 + (265 - 43.2) * d.s / max).toFixed(1) + ')' }, d.s ? fmtShort(d.s) : '0'),
          h('div', { class: 'day' }, i === 6 ? 'NAY' : DAY_VI[d.d.getDay()]))))),
      () => go('#/speech'), 'Mở trang Đọc văn bản');

    // card 5 — search everything
    const input = h('input', { type: 'text', placeholder: 'Tìm giọng, bản đọc, ngôn ngữ, trang...', 'aria-label': 'Tìm kiếm', role: 'combobox', 'aria-autocomplete': 'list' });
    const results = h('div', { class: 'sresults', role: 'listbox', hidden: true });
    const search = h('section', { class: 'mc search', 'aria-label': 'Tìm kiếm' }, h('h2', null, 'Tìm mọi thứ', h('br'), 'tức thì'),
      h('div', { class: 'bar-search' }, h('span', { class: 'mag' }, HOME_SVG.mag()), input, h('button', { class: 'mic', type: 'button', title: 'Chép lời từ âm thanh', 'aria-label': 'Chép lời', onclick: () => go('#/transcribe') }, HOME_SVG.mic()), results));
    homeSearch(input, results);

    root.append(h('div', { class: 'stage', role: 'main', 'aria-label': 'Tổng quan VVoice' }, notif, connect, automate, insights, search));
    if (!animate) return;
    window.__entrancePlayed = true;
    await Promise.race([document.fonts ? document.fonts.ready : null, sleep(700)]);
    clearTimeout(failsafe); root.classList.replace('motion-pending', 'entrance-run');
    failsafe = setTimeout(() => root.classList.remove('entrance-run'), 1850);
  },
};

/* ---------- boot ---------- */
buildRail();
$('#retry').addEventListener('click', () => refreshHealth().then(route));
window.addEventListener('hashchange', route);
refreshHealth().then(() => api('/settings').then(s => { S.settings = s; }).catch(() => {})).finally(route);
setInterval(refreshHealth, 15000);
