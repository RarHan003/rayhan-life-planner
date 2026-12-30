/* Small helpers, dialogs and the form builder that every section uses. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (a, f = x => x) => a.reduce((t, x) => t + (+f(x) || 0), 0);
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const by = f => (a, b) => { const x = f(a) ?? '\uffff', y = f(b) ?? '\uffff'; return x < y ? -1 : x > y ? 1 : 0; };
const col = c => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : '#34506b';

/* dates are plain local yyyy-mm-dd strings */
const p2 = n => String(n).padStart(2, '0');
const iso = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const plus = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
const addM = (s, n) => { const d = D(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
const days = (a, b) => Math.round((D(b) - D(a)) / 864e5);
const fmt = (s, o = { day: 'numeric', month: 'short' }) => s ? D(s).toLocaleDateString('en-GB', o) : '';
const long = s => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });
const weekOf = s => { const d = (D(s).getDay() + 6) % 7, m = plus(s, -d); return Array.from({ length: 7 }, (_, i) => plus(m, i)); };
const clock = t => { if (!t) return ''; const [h, m] = t.split(':'); return `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`; };
const rel = s => { const n = days(iso(), s); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? `${-n} days ago` : n < 14 ? `in ${n} days` : fmt(s); };
const cash = n => { const c = S().currency || 'KES'; try { return new Intl.NumberFormat('en', { style: 'currency', currency: c, currencyDisplay: 'code', maximumFractionDigits: n % 1 ? 2 : 0 }).format(+n || 0).replace(/\u00a0/g, ' '); } catch { return c + ' ' + n; } };

/* icons: one line set, drawn at 24 */
const IC = { plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', dots: 'M5 12h.01M12 12h.01M19 12h.01', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', check: 'M5 12.5l4.5 4.5L19 7.5', menu: 'M4 7h16M4 12h16M4 17h16', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4.5 4.5', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', off: 'M3 3l18 18M10 5.2A10 10 0 0112 5c6 0 10 7 10 7a18 18 0 01-3 3.7M6 6.5A18 18 0 002 12s4 7 10 7a10 10 0 004-.9', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', undo: 'M8 5L4 9l4 4M4 9h10a6 6 0 010 12h-3', redo: 'M16 5l4 4-4 4M20 9H10a6 6 0 000 12h3', brush: 'M4 20c3 0 5-1 5-4M9 16L19 5l1 1L11 17z', photo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01', edit: 'M4 20l1-4L16 5l3 3L8 19z', wide: 'M4 12h16M7 8l-4 4 4 4M17 8l4 4-4 4', pen: 'M4 20l2-6L17 3l4 4L10 18z', mark: 'M5 20h14M8 15l8-10 4 3-8 10H8z', erase: 'M8 19h12M4 14l9-9 7 7-7 7H8z', text: 'M5 6h14M12 6v13', hand: 'M5 3l5 16 2.500-6.500L19 10z', star: 'M12 3l2.600 6 6.400.500-4.900 4.200 1.500 6.300L12 16.500 6.400 20l1.500-6.300L3 9.500l6.400-.500z', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', save: 'M12 4v11M7 11l5 5 5-5M5 20h14', bag: 'M6 8h12l1 12H5zM9 8a3 3 0 016 0', copy: 'M8 8h12v12H8zM4 16V4h12' };
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const obj = (n, c = '') => `<img class="obj ${c}" src="img/${n}.webp" alt="" loading="lazy">`;

/* click and change routing: data-a="name" runs ACT.name(element, event) */
const ACT = {}, CHG = {};
addEventListener('click', e => { const t = e.target.closest?.('[data-a]'); if (t && ACT[t.dataset.a]) ACT[t.dataset.a](t, e); });
addEventListener('change', e => { const t = e.target.closest?.('[data-c]'); if (t && CHG[t.dataset.c]) CHG[t.dataset.c](t, e); });
addEventListener('submit', e => e.preventDefault());

const btn = (label, a, d = {}, c = '') => `<button type="button" class="btn ${c}" data-a="${a}" ${data(d)}>${label}</button>`;
const data = d => Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
const ib = (icon, label, a, d = {}, c = '') => `<button type="button" class="ib ${c}" aria-label="${esc(label)}" title="${esc(label)}" data-a="${a}" ${data(d)}>${ic(icon)}</button>`;
const card = (title, body, o = {}) => `<section class="card ${o.c || ''}" ${o.s ? `style="${o.s}"` : ''}><header><h2>${title}</h2>${o.n ? `<span class="n">${o.n}</span>` : ''}${o.add ? ib('plus', o.addl || 'Add', 'add', typeof o.add === 'string' ? { k: o.add } : o.add, 'go') : ''}${o.x || ''}</header>${body}</section>`;
const none = (t, a) => `<p class="none">${t}</p>${a || ''}`;
const bar = (v, c) => `<div class="bar"><i style="width:${clamp(v * 100 || 0, 0, 100)}%${c ? `;background:${col(c)}` : ''}"></i></div>`;
const tabs = (list, on, a) => `<div class="tabs" role="tablist">${list.map(([v, l]) => `<button role="tab" aria-selected="${v === on}" data-a="${a}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
const tick = (on, a, d, label) => `<button class="tick" role="checkbox" aria-checked="${!!on}" aria-label="${esc(label)}" data-a="${a}" ${data(d)}>${ic('check')}</button>`;
const row = (o, r = {}) => `<li class="row ${r.on ? 'on' : ''}">${r.tick || ''}${r.pic ? `<img class="th" src="${esc(r.pic)}" alt="">` : ''}<button class="rt" data-a="edit" data-id="${esc(o.id)}"><b>${esc(r.t || o.title)}</b>${r.s ? `<small>${r.s}</small>` : ''}</button>${r.x || ''}</li>`;
const photoBox = (ref, alt = '', c = '') => { const u = Store.url(ref); return u ? `<img class="ph ${c}" src="${esc(u)}" alt="${esc(alt)}" loading="lazy">` : ''; };

let toastT;
function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`; t.classList.add('show');
  if (undo) $('button', t).onclick = () => { undo(); t.classList.remove('show'); render(); };
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), undo ? 6000 : 2600);
}
function remove(id) { const o = Store.get(id); if (!o) return; const c = JSON.parse(JSON.stringify(o)); Store.del(id); render(); toast('Removed', () => Store.put(c)); }

/* dialogs */
let onClose = null;
function modal(html, c = '', closed) { const m = $('#modal'); m.className = c; m.innerHTML = `<div class="mbody">${html}</div>`; onClose = closed; if (!m.open) m.showModal(); m.scrollTop = 0; return m; }
const shut = () => $('#modal').open && $('#modal').close();
ACT.shut = shut;
addEventListener('click', e => { if (e.target.id === 'modal') shut(); });

/* forms: FORMS[kind] = {t, f:[[key, label, type, options]]} */
const FORMS = {};
const opt = (v, l, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(l)}</option>`;
function field([k, l, t = 'text', o = {}], v) {
  const id = 'f-' + k, q = o.req ? 'required' : '', ph = o.ph ? `placeholder="${esc(o.ph)}"` : '', w = (c, h) => `<div class="fd ${c} ${o.w ? 'half' : ''}">${h}</div>`, L = `<label for="${id}">${l}</label>`;
  if (typeof o.def === 'function') v ??= o.def(); else v ??= o.def;
  switch (t) {
    case 'area': return w('', `${L}<textarea id="${id}" rows="${o.rows || 3}" ${ph}>${esc(v)}</textarea>`);
    case 'pick': { const list = typeof o.o === 'function' ? o.o() : o.o; return w('', `${L}<select id="${id}">${list.map(x => Array.isArray(x) ? opt(x[0], x[1], x[0] === v) : opt(x, x, x === v)).join('')}</select>`); }
    case 'color': return w('', `<span class="lb">${l}</span><div class="sw" id="${id}" data-v="${col(v)}">${(o.o || SWATCH).map(c => `<button type="button" style="background:${c}" aria-label="${c}" aria-pressed="${c === v}" data-a="sw" data-v="${c}"></button>`).join('')}<input type="color" aria-label="Custom colour" value="${col(v)}" data-c="swc"></div>`);
    case 'mat': return w('', `<span class="lb">${l}</span><div class="mats" id="${id}" data-v="${esc(v || 'leather')}">${Object.entries(TEX).map(([m, x]) => `<button type="button" aria-pressed="${m === (v || 'leather')}" title="${x[0]}" aria-label="${x[0]}" data-a="mt" data-v="${m}" style="${surf([m, o.c || '#8c1230'], .5)}"></button>`).join('')}</div>`);
    case 'days': return w('', `<span class="lb">${l}</span><div class="dys" id="${id}">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((n, i) => { const d = (i + 1) % 7; return `<button type="button" aria-label="${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d]}" aria-pressed="${(v || []).includes(d)}" data-a="tog" data-v="${d}">${n}</button>`; }).join('')}</div>`);
    case 'photo': return w('', `<span class="lb">${l}</span><div class="upl" id="${id}" data-v="${esc(v || '')}">${Store.url(v) ? `<img src="${esc(Store.url(v))}" alt="">` : ''}<label class="btn">${ic('photo')} ${v ? 'Change photo' : 'Choose a photo'}<input type="file" accept="image/*" data-c="upl" hidden></label>${v ? '<button type="button" class="btn ghost" data-a="uplx">Remove</button>' : ''}</div>`);
    case 'check': return w('', `<label class="chk"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}> ${l}</label>`);
    case 'stars': return w('', `<span class="lb">${l}</span><div class="stars" id="${id}" data-v="${v || 0}">${[1, 2, 3, 4, 5].map(n => `<button type="button" aria-label="${n} stars" class="${n <= v ? 'on' : ''}" data-a="star" data-v="${n}">${ic('star')}</button>`).join('')}</div>`);
    case 'lines': return w('', `${L}<textarea id="${id}" rows="${o.rows || 4}" ${ph}>${esc((v || []).map(x => x.t).join('\n'))}</textarea><small>One per line</small>`);
    case 'money': case 'num': return w('', `${L}<input id="${id}" type="number" inputmode="decimal" step="any" min="0" value="${esc(v)}" ${q} ${ph}>`);
    default: return w('', `${L}<input id="${id}" type="${t}" value="${esc(v)}" ${q} ${ph} ${o.list ? `list="${id}-l"` : ''}>${o.list ? `<datalist id="${id}-l">${o.list.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}`);
  }
}
const NOTE = ['#dbe6ee', '#e9ecef', '#cfe3df', '#f3ecd2', '#dcd9ec', '#f1dede'];
const SWATCH = ['#34506b', '#6d8ba6', '#a9bfd0', '#2f7d84', '#2f6b4a', '#8a97a3', '#c9822b', '#d8b45c', '#6a4a8c', '#a3173f', '#e36a8e', '#1d232b'];
ACT.sw = t => { const s = t.parentNode; s.dataset.v = t.dataset.v; $$('button', s).forEach(b => b.setAttribute('aria-pressed', b === t)); $('input', s).value = t.dataset.v; };
CHG.swc = t => { t.parentNode.dataset.v = t.value; $$('button', t.parentNode).forEach(b => b.setAttribute('aria-pressed', false)); };
ACT.mt = t => { const s = t.parentNode; s.dataset.v = t.dataset.v; $$('button', s).forEach(b => b.setAttribute('aria-pressed', b === t)); };
ACT.tog = t => t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') !== 'true');
ACT.star = t => { const s = t.parentNode, v = +t.dataset.v; s.dataset.v = v; $$('button', s).forEach((b, i) => b.classList.toggle('on', i < v)); };
ACT.uplx = t => { const s = t.parentNode; s.dataset.v = ''; $('img', s)?.remove(); t.remove(); };
CHG.upl = async t => {
  const f = t.files[0]; if (!f) return; const s = t.closest('.upl'), l = t.parentNode; l.classList.add('wait');
  try { const r = await Store.addPhoto(f); s.dataset.v = r; $('img', s)?.remove(); s.insertAdjacentHTML('afterbegin', `<img src="${esc(Store.url(r))}" alt="">`); } catch { toast('That picture could not be opened. Try a JPEG or PNG.'); }
  l.classList.remove('wait'); t.value = '';
};
function read(f, old) {
  const [k, , t = 'text'] = f, e = $('#f-' + k); if (!e) return old;
  switch (t) {
    case 'color': case 'photo': case 'mat': return e.dataset.v; case 'stars': return +e.dataset.v; case 'check': return e.checked;
    case 'days': return $$('[aria-pressed=true]', e).map(b => +b.dataset.v);
    case 'lines': return e.value.split('\n').map(s => s.trim()).filter(Boolean).map(s => (old || []).find(x => x.t === s) || { t: s });
    case 'num': case 'money': return e.value === '' ? '' : +e.value; default: return e.value.trim();
  }
}
const OPEN = {}; // kinds with their own editor
function openForm(k, o = {}, extra = '') {
  if (OPEN[k]) return OPEN[k](o);
  const F = FORMS[k], isNew = !o.id;
  const m = modal(`<form id="form"><header class="mh"><h2>${isNew ? 'New ' + F.t.toLowerCase() : 'Edit ' + F.t.toLowerCase()}</h2>${ib('x', 'Close', 'shut')}</header><div class="fds">${F.f.map(f => field(f, o[f[0]])).join('')}</div>${extra}<footer class="mf">${isNew ? '' : btn('Delete', 'fdel', { id: o.id }, 'ghost')}<button class="btn pri" type="submit">Save</button></footer></form>`);
  $('#form', m).onsubmit = e => {
    e.preventDefault(); const n = isNew ? { ...o, k } : JSON.parse(JSON.stringify(o)); F.f.forEach(f => n[f[0]] = read(f, o[f[0]])); F.save?.(n, isNew); Store.put(n); shut(); render(); toast('Saved');
  };
  if (isNew && matchMedia('(pointer:fine)').matches) $('input[type=text],textarea', m)?.focus();
}
ACT.add = t => { const { k, a, ...d } = t.dataset; shut(); openForm(k, { ...d }); };
ACT.edit = t => { const o = Store.get(t.dataset.id); if (o) (VIEW1[o.k] || (x => openForm(x.k, x)))(o, t); };
ACT.fdel = t => { shut(); remove(t.dataset.id); };
const VIEW1 = {}; // kinds that open something richer than a form
const patch = (id, f) => { const o = Store.get(id); if (!o) return; const c = JSON.parse(JSON.stringify(o)); f(c); Store.put(c); return c; };

/* drag anything: cb(dx, dy, event, phase) */
function drag(e, cb, th = 5) {
  const x = e.clientX, y = e.clientY; let on = false; const id = e.pointerId;
  const mv = v => { if (v.pointerId !== id) return; const dx = v.clientX - x, dy = v.clientY - y; if (!on && Math.hypot(dx, dy) < th) return; on = true; v.preventDefault(); cb(dx, dy, v, 'move'); };
  const up = v => { if (v.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); cb(v.clientX - x, v.clientY - y, v, on ? 'end' : 'tap'); };
  addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
async function saveFile(name, blob) {
  const d = window.claude?.use ? await claude.use('downloads').catch(() => null) : null;
  if (d) { try { await d.save({ filename: name, data: blob }); } catch { toast('The download was cancelled'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
