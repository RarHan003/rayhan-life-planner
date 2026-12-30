/* Digital journal: notebooks, handwriting (Apple Pencil, finger or mouse), photographs, text and stickers. */
const PW = 1000, PH = 1414;
const PAPERS = { lined: 'Lined', dotted: 'Dotted', grid: 'Grid', plain: 'Plain', cornell: 'Cornell', daily: 'Day plan', letter: 'Letter' };
const PCOL = { cream: ['Cream', '#fbf3e4', '#d9c3a5'], white: ['White', '#ffffff', '#d3dbe6'], blush: ['Blush', '#fde9ee', '#efb9c8'], sage: ['Sage', '#e9f0e4', '#b5c9ac'], kraft: ['Kraft', '#d9bb92', '#b18d5e'], night: ['Night', '#221a26', '#4b3d52'] };
/* typed text sits on the ruled lines: left, right, top, bottom, line height, letter size (in page units, 1000 wide) */
const TYP = { lined: [138, 66, 112, 60, 44, 31], cornell: [292, 66, 112, 266, 44, 30], dotted: [70, 66, 72, 60, 44, 31], grid: [70, 66, 72, 60, 44, 31], plain: [80, 80, 90, 80, 46, 32], daily: [164, 446, 124, 100, 74, 31], letter: [124, 124, 286, 120, 62, 34] };
const typBox = p => TYP[p.paper] || TYP.lined;
const TFS = { sans: .86, serif: .86, hand: 1.12, script: .74, formal: 1.1 };
const INKS = ['#1d171a', '#2f4c68', '#22437a', '#2f7d84', '#1f4632', '#a3173f', '#6a4a8c', '#b8782a', '#fff6ea'];
const HL = ['#f6d743', '#f7a8c0', '#9fdcc0', '#a9d0f5', '#f8b57a'];
FORMS.nb = { t: 'Notebook', f: [['title', 'Name on the cover', 'text', { req: 1 }], ['tex', 'Cover material', 'mat'], ['color', 'Cover colour', 'color'], ['paper', 'Paper', 'pick', { o: Object.entries(PAPERS), w: 1 }], ['pc', 'Paper colour', 'pick', { o: Object.entries(PCOL).map(([k, v]) => [k, v[0]]), w: 1 }]], save: (o, n) => { if (n) { o.id = uid('n'); newPage(o); } } };
const J = { page: null, nb: null, strokes: [], objs: [], hist: [], redo: [], tool: 'pen', c: INKS[1], hc: HL[3], w: 3, sel: -1, finger: true, tray: '', chunks: [] };
const pagesOf = n => Store.all('page').filter(p => p.nb === n).sort(by(p => p.n));
const newPage = nb => Store.put({ k: 'page', nb: nb.id, n: Date.now(), title: '', date: today(), paper: nb.paper || 'lined', pc: nb.pc || 'cream', objs: [] });
window.inkBusy = () => route === 'journal' && !!J.page;

VIEW.journal = () => {
  if (J.page && !Store.get(J.page)) J.page = null;
  if (J.page) return editor();
  const N = Store.all('nb'), rec = Store.all('page').filter(p => Store.get(p.nb)).sort((a, b) => b.u - a.u).slice(0, 4);
  return head('journal', 'Write by hand or type, then decorate', btn(ic('plus') + ' Notebook', 'add', { k: 'nb' }, 'pri')) + `<div class="nbs">${N.map(n => `<div class="nb"><button data-a="openNb" data-id="${esc(n.id)}" aria-label="Open ${esc(n.title)}">${noteFace([n.tex || 'leather', n.color])}<span class="lab">${esc(n.title)}</span></button><small>${pl(pagesOf(n.id).length, 'page')}</small>${ib('edit', 'Change the cover', 'nbed', { id: n.id })}</div>`).join('')}${N.length < 3 ? [['Daily journal', 'croc', '#3d5468'], ['Study notes', 'pinstripe', '#7f93a5'], ['Dream book', 'leather', '#26313d']].filter(([t]) => !N.some(n => n.title === t)).slice(0, 3 - N.length).map(([t, x, c]) => `<div class="nb sug"><button data-a="nbq" data-t="${t}" data-x="${x}" data-v="${c}">${noteFace([x, c])}<span class="lab">${t}</span></button><small>Tap to start</small></div>`).join('') : ''}</div>${rec.length ? card('Recent pages', `<ul class="list">${rec.map(p => row(p, { t: p.title || (p.body || '').slice(0, 50) || 'Untitled page', s: `${esc(Store.get(p.nb).title)} · ${fmt(p.date)}` })).join('').replace(/data-a="edit"/g, 'data-a="openPage"')}</ul>`) : ''}`;
};
ACT.nbq = t => { const nb = Store.put({ k: 'nb', id: uid('n'), title: t.dataset.t, tex: t.dataset.x, color: t.dataset.v, paper: 'lined', pc: 'cream' }); openPage(newPage(nb).id); };
ACT.nbed = t => { const n = Store.get(t.dataset.id); openForm('nb', n); };
ACT.openNb = t => { const p = pagesOf(t.dataset.id); openPage((p[p.length - 1] || newPage(Store.get(t.dataset.id))).id); };
ACT.openPage = t => { shut(); openPage(t.dataset.id); };
VIEW1.page = o => openPage(o.id); VIEW1.nb = o => openForm('nb', o);
function openPage(id) {
  flushInk(); const p = Store.get(id); J.page = id; J.nb = p.nb; J.objs = JSON.parse(JSON.stringify(p.objs || [])); J.hist = []; J.redo = []; J.sel = -1;
  const ch = Store.all('ink').filter(c => c.page === id).sort((a, b) => a.i - b.i); J.strokes = ch.flatMap(c => c.s); J.chunks = ch.map(c => JSON.stringify(c.s));
  route === 'journal' ? render() : location.hash = 'journal'; scrollTo(0, 0);
}
ACT.closeNb = () => { flushInk(); J.page = null; render(); };

function editor() {
  const p = Store.get(J.page), L = pagesOf(p.nb), i = L.findIndex(x => x.id === p.id), t = J.tool, tb = (k, icon, l) => `<button class="ib ${t === k ? 'act' : ''}" aria-pressed="${t === k}" data-a="jt" data-v="${k}" aria-label="${l}" title="${l}">${ic(icon)}</button>`;
  return `<div class="jed"><div class="tool jtop">${btn(ic('left') + ' Notebooks', 'closeNb')}<input id="jti" type="text" value="${esc(p.title)}" placeholder="Page title" aria-label="Page title" data-c="jtitle"><div class="grp">${ib('left', 'Previous page', 'jgo', { n: -1 })}<b>${i + 1} / ${L.length}</b>${ib('right', 'Next page', 'jgo', { n: 1 })}${ib('plus', 'Add a page', 'jnew')}</div></div>
<div class="tabs jmode" role="group" aria-label="How to fill this page"><button aria-pressed="${t !== 'type'}" data-a="jt" data-v="pen">${ic('pen')} Write by hand</button><button aria-pressed="${t === 'type'}" data-a="jt" data-v="type">${ic('text')} Type</button></div>
<div class="card jbar" role="toolbar" aria-label="Writing tools"><div class="grp">${t === 'type' ? `<label class="vh" for="tyf">Lettering</label><select id="tyf" data-c="jtyf">${[['sans', 'Clean'], ['serif', 'Editorial'], ['hand', 'Handwritten'], ['script', 'Signature'], ['formal', 'Calligraphy']].map(([v, l]) => opt(v, l, v === (p.tf || 'sans'))).join('')}</select>` + tb('sel', 'hand', 'Move and resize') : `${tb('pen', 'pen', 'Pen')}${tb('ink', 'brush', 'Fountain pen')}${tb('hl', 'mark', 'Highlighter')}${tb('er', 'erase', 'Eraser')}${tb('sel', 'hand', 'Move and resize')}${ib('text', 'Add a text box', 'jtext')}`}<label class="ib" title="Add a photograph" aria-label="Add a photograph">${ic('photo')}<input type="file" accept="image/*" hidden data-c="jphoto"></label>${ib('star', 'Stickers', 'jtray', { v: 'Planner labels' }, J.tray ? 'act' : '')}</div>
<div class="grp inks">${(t === 'hl' ? HL : INKS).map(c => `<button class="inkd" style="background:${c}" aria-label="Ink ${c}" aria-pressed="${(t === 'hl' ? J.hc : t === 'type' ? p.tc || INKS[0] : J.c) === c}" data-a="jc" data-v="${c}"></button>`).join('')}<input type="color" value="${t === 'hl' ? J.hc : J.c}" aria-label="Custom ink" data-c="jcc"><input type="range" min="1" max="14" step=".5" value="${J.w}" aria-label="Line thickness" data-c="jw" id="jw"></div>
<div class="grp">${ib('undo', 'Undo', 'jundo')}${ib('redo', 'Redo', 'jredo')}${ib('dots', 'Page options', 'jopt')}</div></div>
${J.tray ? `<div class="card tray"><div class="tabs">${['Planner labels', 'Objects', 'Drawings and tape'].map(g => `<button aria-pressed="${g === J.tray}" data-a="jtray" data-v="${g}">${g}</button>`).join('')}</div><div class="shelf" data-keep="jtray">${[...STK].filter(([, s]) => s.g === J.tray).map(([id, s]) => `<button title="${esc(s.n)}" data-a="jstk" data-v="${id}">${stImg(id)}</button>`).join('')}</div></div>` : ''}
<div class="selbar card" id="selbar" hidden>${btn('Edit', 'jsed', {}, 'sted')}${btn('Copy', 'jscp')}${btn('Bring forward', 'jsfw')}${btn('Remove', 'jsdl')}</div>
<div class="jpage tool-${t}" id="jp"><canvas id="cp"></canvas>${typArea(p)}<div id="ob"></div><canvas id="ci"></canvas></div><p class="hint cent">${t === 'type' ? 'Tap the page and type. When a page fills up, your writing carries on to the next one.' : J.finger ? 'Draw with a pencil, finger or mouse. Once you use an Apple Pencil, your fingers and palm only scroll.' : 'Apple Pencil mode. Fingers scroll the page.'} ${t === 'type' ? '' : `<button class="lk" data-a="jfing">${J.finger ? 'Use pencil only' : 'Draw with my finger'}</button>`}</p></div>`;
}
function typArea(p) { const [l, r, t, b, lh, fs] = typBox(p), f = p.tf || 'sans'; if (J.tool !== 'type' && !p.body) return ''; return `<textarea id="ty" ${J.tool === 'type' ? '' : 'readonly tabindex="-1"'} aria-label="Type on this page" placeholder="${J.tool === 'type' ? 'Start typing' : ''}" style="left:${l / 10}%;right:${r / 10}%;top:${t / PH * 100}%;height:${Math.floor((PH - t - b) / lh) * lh / PH * 100}%;line-height:${lh / 10}cqw;font-size:${fs * TFS[f] / 10}cqw;font-family:'${TF[f]}',sans-serif;color:${col(p.tc || (p.pc === 'night' ? '#fff6ea' : INKS[0]))}">${esc(p.body)}</textarea>`; }
let tyT, tyP = null; // the page and text still waiting to be saved
const saveTy = () => { clearTimeout(tyT); if (tyP && Store.get(tyP[0]) && (Store.get(tyP[0]).body || '') !== tyP[1]) { const [id, v] = tyP; patch(id, p => p.body = v); } tyP = null; };
/* text that no longer fits moves to a new page straight after this one */
function flow(e) {
  if (e.scrollHeight <= e.clientHeight + 4) return; const v = e.value, end = e.selectionStart >= v.length; let a = 0, b = v.length; while (a < b) { const m = (a + b + 1) >> 1; e.value = v.slice(0, m); e.scrollHeight <= e.clientHeight + 4 ? a = m : b = m - 1; }
  const sp = Math.max(v.lastIndexOf(' ', a), v.lastIndexOf('\n', a)); if (sp > a - 60 && sp > 0) a = sp; const rest = v.slice(a).replace(/^[ \n]/, ''), at = Math.min(e.selectionStart, a); e.value = v.slice(0, a); e.scrollTop = 0; tyP = [J.page, e.value]; saveTy(); if (!rest) return;
  const p = Store.get(J.page), L = pagesOf(p.nb), i = L.findIndex(x => x.id === p.id), nx = L[i + 1], n = Store.put({ k: 'page', nb: p.nb, n: nx ? (p.n + nx.n) / 2 : Date.now(), title: p.title, date: today(), paper: p.paper, pc: p.pc, tf: p.tf, tc: p.tc, body: rest, objs: [] });
  if (end) { openPage(n.id); const t = $('#ty'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); } else { e.setSelectionRange(at, at); toast('The end of this page moved to a new one'); render(); }
}
CHG.jtyf = t => { saveTy(); patch(J.page, p => p.tf = t.value); render(); };
CHG.jtitle = t => { patch(J.page, p => p.title = t.value.trim()); };
ACT.jt = t => { saveTy(); J.tool = t.dataset.v; J.sel = -1; if (J.tool === 'type') J.tray = ''; render(); if (J.tool === 'type') { const e = $('#ty'); e.focus({ preventScroll: true }); e.setSelectionRange(e.value.length, e.value.length); } }; ACT.jc = t => { if (J.tool === 'type') { saveTy(); patch(J.page, p => p.tc = t.dataset.v); return render(); } J.tool === 'hl' ? J.hc = t.dataset.v : J.c = t.dataset.v; if (J.tool === 'er' || J.tool === 'sel') J.tool = 'pen'; render(); };
CHG.jcc = t => { if (J.tool === 'type') { saveTy(); patch(J.page, p => p.tc = t.value); return render(); } J.tool === 'hl' ? J.hc = t.value : J.c = t.value; render(); }; CHG.jw = t => { J.w = +t.value; };
ACT.jtray = t => { J.tray = J.tray === t.dataset.v ? '' : t.dataset.v; render(); };
ACT.jfing = () => { J.finger = !J.finger; render(); };
ACT.jgo = t => { const L = pagesOf(J.nb), i = L.findIndex(x => x.id === J.page) + +t.dataset.n; if (L[i]) openPage(L[i].id); };
ACT.jnew = () => { const p = Store.get(J.page); openPage(Store.put({ k: 'page', nb: J.nb, n: Date.now(), title: '', date: today(), paper: p.paper, pc: p.pc, objs: [] }).id); };
ACT.jopt = () => { const p = Store.get(J.page); modal(`<header class="mh"><h2>This page</h2>${ib('x', 'Close', 'shut')}</header><span class="lb">Paper</span><div class="papers">${Object.entries(PAPERS).map(([k, n]) => `<button aria-pressed="${p.paper === k}" data-a="jpap" data-f="paper" data-v="${k}"><canvas width="100" height="141" data-p="${k}"></canvas>${n}</button>`).join('')}</div><span class="lb">Colour</span><div class="sw">${Object.entries(PCOL).map(([k, v]) => `<button style="background:${v[1]}" aria-label="${v[0]}" title="${v[0]}" aria-pressed="${p.pc === k}" data-a="jpap" data-f="pc" data-v="${k}"></button>`).join('')}</div><footer class="mf">${btn('Delete page', 'jdel', {}, 'ghost')}${btn('Save as a picture', 'jpng', {}, 'pri')}</footer>`); $$('#modal canvas').forEach(c => drawPaper(c.getContext('2d'), 100, 141, c.dataset.p, p.pc)); };
ACT.jpap = t => { patch(J.page, p => p[t.dataset.f] = t.dataset.v); render(); ACT.jopt(); };
ACT.jdel = () => { const id = J.page, p = Store.get(id), ink = Store.all('ink').filter(c => c.page === id); J.page = null; ink.forEach(c => Store.del(c.id)); Store.del(id); shut(); render(); toast('Page removed', () => { Store.put(p); ink.forEach(c => Store.put(c)); }); };

function drawPaper(g, W, H, type, pc) {
  const [, bg, ln] = PCOL[pc] || PCOL.cream, k = W / PW; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.save(); g.scale(k, k); g.strokeStyle = g.fillStyle = ln; g.lineWidth = Math.max(1.3, .7 / k);
  const l = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }, S = W < 200 ? 84 : 44;
  if (type === 'lined' || type === 'cornell') { for (let y = 150; y < PH - 40; y += S) l(type === 'cornell' ? 290 : 60, y, PW - 60, y); if (type === 'lined') { g.strokeStyle = pc === 'night' ? '#8a4a62' : '#e59aac'; l(120, 0, 120, PH); } }
  if (type === 'cornell') { g.lineWidth *= 2; l(270, 110, 270, PH - 260); l(60, PH - 260, PW - 60, PH - 260); g.clearRect; g.fillStyle = bg; g.fillRect(50, PH - 256, PW - 100, 250); }
  if (type === 'dotted') for (let y = 60; y < PH; y += S * .9) for (let x = 60; x < PW; x += S * .9) { g.beginPath(); g.arc(x, y, W < 200 ? 9 : 2.6, 0, 7); g.fill(); }
  if (type === 'grid') { for (let y = 0; y < PH; y += S) l(0, y, PW, y); for (let x = 0; x < PW; x += S) l(x, 0, x, PH); }
  if (type === 'daily') { g.font = '600 26px ' + getComputedStyle(document.body).fontFamily; for (let h = 7; h < 23; h++) { const y = 170 + (h - 7) * 74; W > 200 && g.fillText(p2(h) + ':00', 60, y + 8); l(150, y, 560, y); } g.strokeRect(610, 140, 330, 420); g.strokeRect(610, 600, 330, 320); g.strokeRect(610, 960, 330, 330); if (W > 200) { g.fillText('Top three', 632, 182); g.fillText('To do', 632, 642); g.fillText('Notes', 632, 1002); } }
  if (type === 'letter') { g.lineWidth = 3; g.strokeRect(46, 46, PW - 92, PH - 92); g.lineWidth = 1.2; g.strokeRect(58, 58, PW - 116, PH - 116); for (let y = 330; y < PH - 170; y += 62) l(120, y, PW - 120, y); }
  g.restore();
}
function drawStroke(g, s, k) {
  const p = s.p, n = p.length / 3; if (!n) return; const X = i => p[i * 3] / 10 * k, Y = i => p[i * 3 + 1] / 10 * k; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = s.c;
  if (s.t === 'hl') { g.save(); g.globalAlpha = .38; g.lineWidth = s.w * 7 * k; g.beginPath(); g.moveTo(X(0), Y(0)); for (let i = 1; i < n; i++) g.quadraticCurveTo(X(i - 1), Y(i - 1), (X(i - 1) + X(i)) / 2, (Y(i - 1) + Y(i)) / 2); if (n === 1) g.lineTo(X(0) + .1, Y(0)); g.stroke(); g.restore(); return; }
  const wd = i => { const q = p[i * 3 + 2] / 100; return Math.max(.4, s.w * k * (s.t === 'ink' ? .25 + q * 1.9 : .7 + q * .6)); };
  if (n === 1) { g.beginPath(); g.arc(X(0), Y(0), wd(0) / 2, 0, 7); g.fill(); return; }
  let x = X(0), y = Y(0); for (let i = 1; i < n; i++) { const mx = (X(i - 1) + X(i)) / 2, my = (Y(i - 1) + Y(i)) / 2; g.lineWidth = (wd(i - 1) + wd(i)) / 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(X(i - 1), Y(i - 1), mx, my); g.stroke(); x = mx; y = my; } g.beginPath(); g.moveTo(x, y); g.lineTo(X(n - 1), Y(n - 1)); g.stroke();
}
let cache, inkT, live = null;
const snap = () => { J.hist.push([J.strokes, JSON.stringify(J.objs)]); if (J.hist.length > 60) J.hist.shift(); J.redo = []; };
const swapH = (a, b) => { if (!a.length) return; b.push([J.strokes, JSON.stringify(J.objs)]); const [s, o] = a.pop(); J.strokes = s; J.objs = JSON.parse(o); J.sel = -1; paint(); objs(); saveInk(); };
ACT.jundo = () => swapH(J.hist, J.redo); ACT.jredo = () => swapH(J.redo, J.hist);
addEventListener('keydown', e => { if (!inkBusy() || $('#modal').open || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? ACT.jredo() : ACT.jundo(); } if ((e.key === 'Delete' || e.key === 'Backspace') && J.sel >= 0) { e.preventDefault(); ACT.jsdl(); } });
function saveInk() { clearTimeout(inkT); inkT = setTimeout(flushInk, 900); }
function flushInk() {
  saveTy(); clearTimeout(inkT); if (!J.page || !Store.get(J.page)) return; const p = Store.get(J.page);
  if (JSON.stringify(p.objs || []) !== JSON.stringify(J.objs)) patch(J.page, p => p.objs = JSON.parse(JSON.stringify(J.objs)));
  const out = []; let c = [], n = 0; for (const s of J.strokes) { const l = s.p.length * 4 + 40; if (n + l > 70000 && c.length) { out.push(c); c = []; n = 0; } c.push(s); n += l; } if (c.length) out.push(c);
  out.forEach((s, i) => { const j = JSON.stringify(s); if (j !== J.chunks[i]) Store.put({ k: 'ink', id: `ink-${J.page}-${i}`, page: J.page, i, s: JSON.parse(j) }); }); for (let i = out.length; i < J.chunks.length; i++) Store.del(`ink-${J.page}-${i}`);
  const was = J.chunks.length + J.chunks.join().length; J.chunks = out.map(s => JSON.stringify(s)); if (was !== J.chunks.length + J.chunks.join().length) patch(J.page, p => p.t = Date.now());
}
addEventListener('pagehide', flushInk); document.addEventListener('visibilitychange', () => document.hidden && flushInk());
function paint(full = true) {
  const c = $('#ci'); if (!c) return; const g = c.getContext('2d'), k = c.width / PW;
  if (full) { cache ||= document.createElement('canvas'); cache.width = c.width; cache.height = c.height; const q = cache.getContext('2d'); J.strokes.forEach(s => drawStroke(q, s, k)); }
  g.clearRect(0, 0, c.width, c.height); g.drawImage(cache, 0, 0); if (live) drawStroke(g, live, k);
}
const TF = { hand: 'Caveat', script: 'Homemade Apple', formal: 'Pinyon Script', serif: 'Bodoni Moda', sans: 'Jost' };
function objs() {
  const b = $('#ob'); if (!b) return; b.innerHTML = J.objs.map((o, i) => `<div class="jo ${i === J.sel ? 'sel' : ''}" data-i="${i}" style="left:${o.x / 10}%;top:${o.y / PH * 100}%;width:${o.w / 10}%;transform:rotate(${+o.r || 0}deg)">${o.t === 'stk' ? stImg(o.s) : o.t === 'img' ? `<img class="pho" src="${esc(Store.url(o.s))}" alt="" draggable="false">` : `<p style="color:${col(o.c)};font-family:'${TF[o.f] || 'Caveat'}';font-size:${o.z / 10}cqw">${esc(o.s)}</p>`}${i === J.sel ? '<span class="pz"></span>' : ''}</div>`).join('');
  const s = $('#selbar'); s.hidden = J.sel < 0; if (J.sel >= 0) $('.sted', s).hidden = J.objs[J.sel].t !== 'txt';
}
const addObj = o => { snap(); J.objs.push(o); J.sel = J.objs.length - 1; J.tool = 'sel'; saveInk(); render(); };
const spot = () => { const r = $('#jp').getBoundingClientRect(); return clamp((innerHeight * .45 - r.top) / r.width * 1000, 60, PH - 300); };
ACT.jstk = t => { const s = STK.get(t.dataset.v); addObj({ t: 'stk', s: t.dataset.v, x: 330 + Math.random() * 160, y: spot(), w: s.w > 3.5 ? 420 : s.w > 1.2 ? 230 : 180, r: Math.round(Math.random() * 10 - 5) }); };
CHG.jphoto = async t => { const f = t.files[0]; if (!f) return; try { const s = await Store.addPhoto(f); addObj({ t: 'img', s, x: 260, y: spot(), w: 460, r: -2 }); } catch { toast('That picture could not be opened'); } };
function textBox(o, done) { modal(`<form id="tf"><h2>Text</h2><div class="fd"><label for="tfs">Write</label><textarea id="tfs" rows="4" required>${esc(o.s)}</textarea></div><div class="fds"><div class="fd half"><label for="tff">Lettering</label><select id="tff">${[['hand', 'Handwritten'], ['script', 'Signature'], ['formal', 'Calligraphy'], ['serif', 'Editorial'], ['sans', 'Clean']].map(([v, l]) => opt(v, l, v === o.f)).join('')}</select></div><div class="fd half"><label for="tfz">Size</label><input id="tfz" type="range" min="22" max="140" value="${o.z}"></div></div>${field(['tc', 'Colour', 'color', { o: INKS }], o.c)}<footer class="mf"><button class="btn pri">Place it</button></footer></form>`, 'small'); $('#tf').onsubmit = e => { e.preventDefault(); const n = { ...o, s: $('#tfs').value, f: $('#tff').value, z: +$('#tfz').value, c: $('#f-tc').dataset.v }; shut(); done(n); }; }
ACT.jtext = () => textBox({ t: 'txt', s: '', f: 'hand', z: 52, c: J.c, x: 200, y: spot(), w: 600, r: 0 }, addObj);
ACT.jsed = () => { const i = J.sel; textBox(J.objs[i], n => { snap(); J.objs[i] = n; saveInk(); render(); }); };
ACT.jscp = () => { const o = J.objs[J.sel]; addObj({ ...o, x: o.x + 40, y: o.y + 40 }); }; ACT.jsfw = () => { snap(); J.objs.push(J.objs.splice(J.sel, 1)[0]); J.sel = J.objs.length - 1; objs(); saveInk(); }; ACT.jsdl = () => { snap(); J.objs.splice(J.sel, 1); J.sel = -1; objs(); saveInk(); };

AFTER.journal = () => {
  const box = $('#jp'); if (!box) return; const cp = $('#cp'), ci = $('#ci'), p = Store.get(J.page);
  const W = Math.round(box.clientWidth * Math.min(2, devicePixelRatio || 1)), H = Math.round(W * PH / PW); for (const c of [cp, ci]) { c.width = W; c.height = H; } drawPaper(cp.getContext('2d'), W, H, p.paper, p.pc); paint(); objs();
  const ty = $('#ty'); if (ty && J.tool === 'type') { ty.oninput = () => { tyP = [J.page, ty.value]; clearTimeout(tyT); tyT = setTimeout(saveTy, 700); flow(ty); }; ty.onblur = saveTy; if (ty.scrollHeight > ty.clientHeight + 4) setTimeout(() => $('#ty') === ty && flow(ty), 0); }
  ci.style.touchAction = J.finger ? 'none' : 'pan-x pan-y pinch-zoom';
  const pos = e => { const r = ci.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * PW, (e.clientY - r.top) / r.width * PW]; };
  const stylus = e => { if ([...e.touches].some(t => t.touchType === 'stylus')) e.preventDefault(); }; ci.addEventListener('touchstart', stylus, { passive: false }); ci.addEventListener('touchmove', stylus, { passive: false });
  let id = null, raf = 0, erased = false, lt = 0, lp = null;
  const erase = e => { const [x, y] = pos(e), keep = J.strokes.filter(s => { const r = 14 + s.w * (s.t === 'hl' ? 3.5 : .5); for (let i = 0; i < s.p.length; i += 3) if (Math.hypot(s.p[i] / 10 - x, s.p[i + 1] / 10 - y) < r) return false; return true; }); if (keep.length !== J.strokes.length) { if (!erased) { snap(); erased = true; } J.strokes = keep; paint(); } };
  const add = e => { const [x, y] = pos(e); let q = e.pressure || .5; if (e.pointerType !== 'pen') { const d = lp ? Math.hypot(x - lp[0], y - lp[1]) / Math.max(1, e.timeStamp - lt) : 0; q = clamp(.72 - d * .16, .22, .72); const L = live.p; if (L.length) q = q * .3 + L[L.length - 1] / 100 * .7; } if (lp && Math.hypot(x - lp[0], y - lp[1]) < .7) return; lp = [x, y]; lt = e.timeStamp; live.p.push(Math.round(x * 10), Math.round(y * 10), Math.round(q * 100)); };
  ci.onpointerdown = e => { if (id !== null || e.button > 0 || J.tool === 'sel' || J.tool === 'type') return; if (e.pointerType === 'pen' && J.finger && navigator.maxTouchPoints > 1) { J.finger = false; ci.style.touchAction = 'pan-x pan-y pinch-zoom'; toast('Pencil detected. Fingers now scroll.'); } if (e.pointerType === 'touch' && !J.finger) return; e.preventDefault(); id = e.pointerId; try { ci.setPointerCapture(id); } catch {} erased = false;
    if (J.tool === 'er' || e.buttons === 32) return erase(e); live = { t: J.tool, c: J.tool === 'hl' ? J.hc : J.c, w: J.w, p: [] }; lp = null; add(e); paint(false); };
  ci.onpointermove = e => { if (e.pointerId !== id) return; if (!live) return erase(e); const ev = e.getCoalescedEvents?.() || []; (ev.length ? ev : [e]).forEach(add); raf ||= requestAnimationFrame(() => { raf = 0; paint(false); }); };
  ci.onpointerup = ci.onpointercancel = e => { if (e.pointerId !== id) return; id = null; if (live) { const s = live; live = null; if (e.type === 'pointerup' || s.p.length > 30) { snap(); J.strokes = [...J.strokes, s]; drawStroke(cache.getContext('2d'), s, ci.width / PW); } paint(false); } saveInk(); };
  $('#ob').onpointerdown = e => { const el = e.target.closest('.jo'), R = box.getBoundingClientRect(); if (!el) { if (J.sel >= 0) { J.sel = -1; objs(); } return; } e.preventDefault(); const i = +el.dataset.i, o = J.objs[i], z = e.target.closest('.pz'), s0 = { ...o }, r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, a0 = Math.atan2(e.clientY - cy, e.clientX - cx), d0 = Math.hypot(e.clientX - cx, e.clientY - cy); if (J.sel !== i) { J.sel = i; objs(); } let done = false;
    drag(e, (dx, dy, v, ph) => { if (ph === 'tap') return; if (!done) { snap(); done = true; } const n = $(`.jo[data-i="${i}"]`); if (z) { const f = Math.hypot(v.clientX - cx, v.clientY - cy) / d0; o.w = clamp(s0.w * f, 40, 1200); o.x = s0.x - (o.w - s0.w) / 2; let a = s0.r + (Math.atan2(v.clientY - cy, v.clientX - cx) - a0) * 57.3; if (Math.abs(a) < 4) a = 0; o.r = Math.round(a); if (o.t === 'txt') o.z = clamp(s0.z * f, 14, 260); } else { o.x = s0.x + dx / R.width * 1000; o.y = s0.y + dy / R.width * 1000; }
      if (n) { n.style.left = o.x / 10 + '%'; n.style.top = o.y / PH * 100 + '%'; n.style.width = o.w / 10 + '%'; n.style.transform = `rotate(${o.r || 0}deg)`; if (o.t === 'txt' && z) $('p', n).style.fontSize = o.z / 10 + 'cqw'; } if (ph === 'end') saveInk(); }, 3); };
};
let rsT, rsW = innerWidth; addEventListener('resize', () => { if (innerWidth === rsW) return; rsW = innerWidth; clearTimeout(rsT); rsT = setTimeout(() => { if (inkBusy() && !$('#modal').open) render(); }, 200); });
ACT.jpng = async () => {
  shut();
  const p = Store.get(J.page), c = document.createElement('canvas'), k = 1.6; c.width = PW * k; c.height = PH * k; const g = c.getContext('2d'); drawPaper(g, c.width, c.height, p.paper, p.pc);
  saveTy(); const B = Store.get(J.page).body;
  if (B) { const [l, r, t, b, lh, fs] = typBox(p), f = p.tf || 'sans', w = (PW - l - r) * k; g.font = `${fs * TFS[f] * k}px "${TF[f]}"`; g.fillStyle = p.tc || (p.pc === 'night' ? '#fff6ea' : INKS[0]); g.textBaseline = 'middle'; const ls = []; B.split('\n').forEach(q => { let s = ''; q.split(' ').forEach(x => { if (s && g.measureText(s + ' ' + x).width > w) { ls.push(s); s = x; } else s = s ? s + ' ' + x : x; }); ls.push(s); }); ls.forEach((s, i) => g.fillText(s, l * k, (t + (i + .5) * lh) * k)); g.textBaseline = 'alphabetic'; }
  try {
    for (const o of J.objs) { g.save(); const w = o.w * k; let im = null, h; if (o.t === 'txt') { g.font = `${o.z * k}px "${TF[o.f] || 'Caveat'}"`; const ls = []; o.s.split('\n').forEach(t => { let l = ''; t.split(' ').forEach(x => { if (l && g.measureText(l + ' ' + x).width > w) { ls.push(l); l = x; } else l = l ? l + ' ' + x : x; }); ls.push(l); }); h = ls.length * o.z * 1.25 * k; g.translate(o.x * k + w / 2, o.y * k + h / 2); g.rotate(o.r * Math.PI / 180); g.fillStyle = o.c; g.textBaseline = 'middle'; ls.forEach((l, i) => g.fillText(l, -w / 2, -h / 2 + (i + .5) * o.z * 1.25 * k)); }
      else { im = new Image(); im.src = o.t === 'stk' ? STK.get(o.s).src : Store.url(o.s); await im.decode(); const b = o.t === 'img' ? w * .035 : 0; h = (w - 2 * b) * im.naturalHeight / im.naturalWidth + 2 * b; g.translate(o.x * k + w / 2, o.y * k + h / 2); g.rotate(o.r * Math.PI / 180); if (b) { g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 14; g.fillRect(-w / 2, -h / 2, w, h); g.shadowBlur = 0; } g.drawImage(im, -w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b); } g.restore(); }
    const ink = document.createElement('canvas'); ink.width = c.width; ink.height = c.height; J.strokes.forEach(s => drawStroke(ink.getContext('2d'), s, k)); g.drawImage(ink, 0, 0);
    const b = await new Promise((ok, no) => { try { c.toBlob(x => x ? ok(x) : no(), 'image/png'); } catch (e) { no(e); } }); await saveFile(`${(p.title || 'Journal page').replace(/[^\w -]/g, '')} ${p.date}.png`, b);
  } catch { toast('The picture could not be made. If you opened the file directly, start it with npm start instead.'); }
};
