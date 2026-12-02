'use strict';
// VVoice — rounded dropdowns. Chromium draws the open list of a native <select> itself (square corners, blue highlight, can't be styled),
// so every <select> in the page gets a styled button + popup list. The native <select> stays in the DOM (hidden) as the source of truth:
// app code keeps reading/writing .value and listening for 'change', which this file mirrors in both directions.
(function () {
  const desc = (k) => Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, k);
  const VALUE = desc('value'), INDEX = desc('selectedIndex');
  let open = null; // { sel, list, close }

  function enhance(sel) {
    if (sel.__vsel || sel.multiple || sel.size > 1) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'vsel-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    const label = document.createElement('span'); label.className = 'vsel-label'; btn.append(label);
    const wrap = document.createElement('span'); wrap.className = 'vsel';
    if (sel.getAttribute('style')) wrap.setAttribute('style', sel.getAttribute('style'));
    sel.parentNode.insertBefore(wrap, sel); wrap.append(sel, btn);
    sel.classList.add('vsel-native'); sel.tabIndex = -1;
    sel.__vsel = { btn, sync };

    function sync() {
      const o = sel.options[sel.selectedIndex];
      label.textContent = o ? o.textContent : '';
      btn.disabled = sel.disabled;
      btn.setAttribute('aria-label', (sel.getAttribute('aria-label') || '') + (o ? ': ' + o.textContent : ''));
      btn.title = o ? o.textContent : '';
    }
    // programmatic sel.value = … / sel.selectedIndex = … must update the button too
    Object.defineProperty(sel, 'value', { configurable: true, get() { return VALUE.get.call(this); }, set(v) { VALUE.set.call(this, v); sync(); } });
    Object.defineProperty(sel, 'selectedIndex', { configurable: true, get() { return INDEX.get.call(this); }, set(v) { INDEX.set.call(this, v); sync(); } });
    sel.addEventListener('change', sync);
    new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label'] });
    // a <label for=id> click should open the dropdown, not focus the hidden select
    if (sel.id) for (const l of document.querySelectorAll('label[for="' + CSS.escape(sel.id) + '"]')) l.addEventListener('click', e => { e.preventDefault(); btn.focus(); });

    btn.addEventListener('click', () => (open && open.sel === sel ? closeOpen() : show(sel)));
    btn.addEventListener('keydown', e => {
      if (open && open.sel === sel) return; // the open list handles keys itself
      if (['ArrowDown', 'ArrowUp', 'Enter', ' ', 'F4'].includes(e.key) || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); show(sel); }
    });
    sync();
  }

  function choose(sel, i) {
    if (i !== INDEX.get.call(sel)) { INDEX.set.call(sel, i); sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    sel.__vsel.sync();
  }

  function show(sel) {
    closeOpen();
    const { btn } = sel.__vsel;
    const list = document.createElement('div');
    list.className = 'vsel-list'; list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', sel.getAttribute('aria-label') || '');
    const items = [];
    let group = null;
    [...sel.options].forEach((o, i) => {
      const g = o.parentNode.tagName === 'OPTGROUP' ? o.parentNode : null;
      if (g && g !== group) { const gh = document.createElement('div'); gh.className = 'vsel-group'; gh.textContent = g.label; list.append(gh); }
      group = g;
      const it = document.createElement('div');
      it.className = 'vsel-opt'; it.setAttribute('role', 'option'); it.textContent = o.textContent; it.dataset.i = i;
      if (o.disabled) it.setAttribute('aria-disabled', 'true');
      if (i === sel.selectedIndex) { it.classList.add('sel'); it.setAttribute('aria-selected', 'true'); }
      list.append(it); items.push(it);
    });
    document.body.append(list);
    // place under the button (or above when there is no room), same width
    const r = btn.getBoundingClientRect(), gap = 6;
    list.style.minWidth = r.width + 'px'; list.style.left = Math.min(r.left, innerWidth - Math.max(r.width, list.offsetWidth) - 8) + 'px';
    const below = innerHeight - r.bottom - gap - 10, above = r.top - gap - 10;
    const down = below >= Math.min(list.scrollHeight, 320) || below >= above;
    list.style.maxHeight = Math.max(120, Math.min(360, down ? below : above)) + 'px';
    list.style.top = down ? (r.bottom + gap) + 'px' : Math.max(8, r.top - gap - list.offsetHeight) + 'px';
    list.classList.add(down ? 'down' : 'up');
    let cur = Math.max(0, sel.selectedIndex);
    const mark = (i, scroll) => { items.forEach(x => x.classList.remove('cur')); cur = i; if (items[i]) { items[i].classList.add('cur'); if (scroll) items[i].scrollIntoView({ block: 'nearest' }); } };
    mark(cur, true);
    list.addEventListener('mousemove', e => { const it = e.target.closest('.vsel-opt'); if (it && +it.dataset.i !== cur) mark(+it.dataset.i, false); });
    list.addEventListener('mousedown', e => e.preventDefault()); // keep focus on the button
    list.addEventListener('click', e => { const it = e.target.closest('.vsel-opt'); if (it && !it.hasAttribute('aria-disabled')) { choose(sel, +it.dataset.i); closeOpen(); btn.focus(); } });
    let typed = '', typedAt = 0;
    const key = e => {
      // handled here only: stop the same key reaching the button (which would reopen the list)
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', 'Enter', ' '].includes(e.key)) e.stopPropagation();
      const step = d => { let i = cur; do { i = Math.min(items.length - 1, Math.max(0, i + d)); } while (items[i] && items[i].hasAttribute('aria-disabled') && i > 0 && i < items.length - 1); mark(i, true); };
      if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
      else if (e.key === 'PageDown') { e.preventDefault(); step(8); }
      else if (e.key === 'PageUp') { e.preventDefault(); step(-8); }
      else if (e.key === 'Home') { e.preventDefault(); mark(0, true); }
      else if (e.key === 'End') { e.preventDefault(); mark(items.length - 1, true); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(sel, cur); closeOpen(); btn.focus(); }
      else if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } closeOpen(); }
      else if (e.key.length === 1) { // type to jump
        const now = Date.now(); typed = (now - typedAt > 700 ? '' : typed) + e.key.toLowerCase(); typedAt = now;
        const hit = items.findIndex(x => x.textContent.toLowerCase().startsWith(typed)); if (hit >= 0) mark(hit, true);
      }
    };
    const outside = e => { if (!list.contains(e.target) && !btn.contains(e.target)) closeOpen(); };
    const away = e => { if (!list.contains(e.target)) closeOpen(); };
    document.addEventListener('keydown', key, true);
    document.addEventListener('mousedown', outside, true);
    window.addEventListener('resize', closeOpen); document.addEventListener('scroll', away, true);
    btn.setAttribute('aria-expanded', 'true'); btn.classList.add('open');
    open = { sel, list, close() {
      document.removeEventListener('keydown', key, true); document.removeEventListener('mousedown', outside, true);
      window.removeEventListener('resize', closeOpen); document.removeEventListener('scroll', away, true);
      list.remove(); btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('open');
    } };
  }
  function closeOpen() { if (open) { const o = open; open = null; o.close(); } }

  const scan = root => { if (root.tagName === 'SELECT') enhance(root); else if (root.querySelectorAll) root.querySelectorAll('select').forEach(enhance); };
  const start = () => {
    scan(document.body);
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n); }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.vvSelect = { close: closeOpen };
})();
