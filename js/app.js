/* App shell: settings, theme, navigation, welcome, search, AI helper. */
const DEF = { id: 'settings', k: 'settings', name: '', theme: 'slate', custom: {}, av: 2, pic: '', pet: 'cat', petName: 'Coco', petOn: true, currency: 'KES', waterGoal: 8, kcal: true, hsets: ['kenya', 'world'], months: {}, layout: null, cats: CATS0, readGoal: 12, treats: 0 };
const S = () => {
  const s = { ...DEF, ...(Store.get('settings') || {}) };
  if (!s.v2) { // planners made with the first release take the new cool grey look until another theme is chosen
    if (s.theme === 'burgundy' && !Object.keys(s.custom).length) s.theme = 'slate';
    if (JSON.stringify(s.cats) === JSON.stringify(CATS1)) s.cats = CATS0;
  }
  return s;
};
const setS = f => { const s = JSON.parse(JSON.stringify(S())); f(s); Store.put(s); return s; };
const cat = id => (S().cats.find(c => c[0] === id) || S().cats[0]);
const catC = id => col(cat(id)[2]);
const today = () => iso();

const theme = () => { const s = S(), own = Store.get(s.theme); const t = own?.k === 'theme' ? { ...THEMES[0], ...own.t, n: own.title } : THEMES.find(t => t.id === s.theme) || THEMES[0]; return { ...t, ...s.custom }; };
const lum = h => { const f = i => { const v = parseInt(col(h).slice(i, i + 2), 16) / 255; return v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(1) + .7152 * f(3) + .0722 * f(5); };
const onC = h => lum(h) > .4 ? '#1b242d' : '#f7fafc';
function applyTheme() {
  const t = theme(), g = Store.url(t.bg), F = k => `'${(FONTS[k] || FONTS.bodoni)[0]}'`;
  $('#theme').textContent = `:root{--paper:${col(t.paper)};--ink:${col(t.ink)};--soft:${col(t.soft)};--acc:${col(t.acc)};--on:${onC(t.acc)};--pop:${col(t.pop)};--onpop:${onC(t.pop)};--fd:${F(t.fd)},Georgia,serif;--fb:${F(t.fb)},system-ui,sans-serif;--line:color-mix(in srgb,${col(t.ink)} 15%,transparent);--tint:color-mix(in srgb,${col(t.pop)} 34%,${col(t.paper)});--sidec:${col(t.s[1])};color-scheme:${t.dark ? 'dark' : 'light'}}
#ground{${g ? `background:url(${g}) center/cover` : surf(t.g)}}.side,.bot{${surf(t.s).replace('background-image:', `background-image:linear-gradient(${col(t.s[1])}b8,${col(t.s[1])}b8),`).replace(/background-size:/, 'background-size:auto,').replace(/blend-mode:/, 'blend-mode:normal,')};color:${lum(t.s[1]) > .4 && !TEX[t.s[0]]?.[2] ? '#1b242d' : '#f5f8fa'}}`;
  $('meta[name=theme-color]').content = col(t.s[1]);
}
const folderFace = (m, c = '') => `<span class="fface ${c}"><i class="fx"></i><i class="fs" style="${folderStyle(m)}"></i></span>`;
const folderStyle = m => surf(m, .62).replace('background-image:', 'background-image:url(img/folder-shade.webp),').replace(/background-size:[^;]+/, x => 'background-size:100% 100%,' + x.split(':')[1]).replace(/blend-mode:.*/, x => 'blend-mode:hard-light,' + x.split(':')[1]);
const noteFace = (m, w = '') => `<span class="nface" ${w ? `style="width:${w}"` : ''}><i class="fs" style="${folderStyle(m).replace('folder-shade', 'note-shade')}"></i><i class="fx"></i></span>`;

/* views */
const VIEW = {}, AFTER = {}; let route = 'home', st = {}; // st holds per-view choices such as the open tab
const title = id => SECT.find(s => s[0] === id);
const mat = id => { const t = theme(), i = SECT.findIndex(s => s[0] === id); return t.fo[i % t.fo.length]; };
const head = (id, sub, x = '') => { const s = title(id); return `<header class="shead"><div class="shb" style="${surf(mat(id))}"></div>${obj(s[2])}<div class="plate"><h1>${s[1]}</h1><p>${sub}</p></div>${x ? `<div class="shx">${x}</div>` : ''}</header>`; };
const face = () => { const s = S(), u = Store.url(s.pic); return u ? `<img src="${esc(u)}" alt="">` : avatar(s.av); };
function nav() {
  const s = S(), groups = [...new Set(SECT.map(x => x[3]))];
  $('.side').innerHTML = `<button class="brand" data-a="go" data-v="atelier"><span class="face">${face()}</span><span><b>RayHan</b><small>${esc(s.name || 'Your life, kept beautifully')}</small></span></button><nav>${groups.map(g => `<h3>${g}</h3>${SECT.filter(x => x[3] === g).map(x => `<a href="#${x[0]}" ${x[0] === route ? 'aria-current="page"' : ''}>${obj(x[2])}${x[1]}</a>`).join('')}`).join('')}</nav><p class="savestate">${Store.status()}</p>`;
  $('.bot').innerHTML = [['home', 'Home', 'candle'], ['calendar', 'Calendar', 'calendar'], ['+'], ['journal', 'Journal', 'journal']].map(x => x[0] === '+' ? `<button class="plusb" aria-label="Quick add" data-a="quick">${ic('plus')}</button>` : `<a href="#${x[0]}" ${x[0] === route ? 'aria-current="page"' : ''}>${obj(x[2])}${x[1]}</a>`).join('') + `<button data-a="menu" aria-label="Open all sections">${obj('library')}Menu</button>`;
}
function render() {
  const m = $('main'), a = document.activeElement, id = m.contains(a) && a.id, y = scrollY, sel = id && a.selectionStart, inner = $$('[data-keep]', m).map(e => [e.dataset.keep, e.scrollTop, e.scrollLeft]);
  m.dataset.v = route; try { m.innerHTML = (VIEW[route] || VIEW.home)(); } catch (e) { console.error(e); m.innerHTML = card('This page could not be drawn', `<p>${esc(e.message)}</p>`); }
  AFTER[route]?.(); inner.forEach(([k, t, l]) => { const e = $(`[data-keep="${k}"]`, m); if (e) { e.scrollTop = t; e.scrollLeft = l; } });
  if (id && $('#' + CSS.escape(id))) { const e = $('#' + CSS.escape(id)); e.focus({ preventScroll: true }); try { e.setSelectionRange(sel, sel); } catch {} }
  scrollTo(0, y); nav(); petDraw();
}
function go() {
  const [r, sub] = (location.hash.slice(1) || 'home').split('--'); const was = route; route = VIEW[r] ? r : 'home'; if (sub) st[route + 'Sub'] = sub;
  document.body.classList.remove('open'); render(); if (was !== route) scrollTo(0, 0); document.title = `${title(route)?.[1] || 'RayHan'} · RayHan life planner`;
}
ACT.go = t => { shut(); location.hash = t.dataset.v; };
ACT.menu = () => document.body.classList.toggle('open');
ACT.set = t => { st[t.dataset.k] = t.dataset.v; render(); };
const stab = (k, list, d) => (st[k] ||= d || list[0][0], `<div class="tabs">${list.map(([v, l]) => `<button aria-pressed="${v === st[k]}" data-a="set" data-k="${k}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`);

const QUICK = [['task', 'Task', 'goals'], ['event', 'Appointment', 'calendar'], ['tx', 'Expense', 'money'], ['thought', 'Thought', 'candle'], ['groc', 'Grocery', 'strawberry'], ['idea', 'Project idea', 'idea'], ['work', 'Deadline', 'studies'], ['log', 'Logbook', 'career'], ['spirit', 'Gratitude', 'rose'], ['content', 'Content idea', 'studio']];
ACT.quick = () => modal(`<header class="mh"><h2>Add something</h2>${ib('x', 'Close', 'shut')}</header><div class="quick">${QUICK.map(([k, l, o]) => `<button data-a="add" data-k="${k}" ${/task|event/.test(k) ? `data-date="${today()}"` : ''}>${obj(o)}${l}</button>`).join('')}</div>`, 'small');

/* search everything */
ACT.search = () => { modal(`<div class="find"><label for="q">Search everything</label><input id="q" type="search" placeholder="Exam, sensor, rent" autocomplete="off"><ul id="qr" class="list"></ul></div>`); const q = $('#q'); q.focus(); q.oninput = () => {
  const s = q.value.trim().toLowerCase(), home = { task: 'home', event: 'calendar', goal: 'goals', vision: 'goals', tx: 'money', sub: 'money', debt: 'money', saving: 'money', med: 'health', doctor: 'health', recipe: 'kitchen', groc: 'kitchen', bucket: 'bucket', course: 'studies', work: 'studies', cls: 'studies', proj: 'projects', idea: 'projects', log: 'career', app: 'career', win: 'career', acct: 'money', member: 'family', book: 'library', spirit: 'spirit', content: 'studio', page: 'journal', habit: 'home', thought: 'home' };
  const hit = s.length < 2 ? [] : [...Object.keys(home).flatMap(k => Store.all(k)).filter(o => !o.gone && JSON.stringify([o.title, o.notes, o.text, o.author, o.place, o.org, o.goal, o.learned, o.body, o.caption]).toLowerCase().includes(s)), ...RECIPES.filter(r => r.title.toLowerCase().includes(s)), ...SECT.filter(x => x[1].toLowerCase().includes(s)).map(x => ({ sec: x[0], title: x[1] }))].slice(0, 30);
  $('#qr').innerHTML = hit.map(o => `<li class="row"><button class="rt" data-a="${o.sec ? 'go' : o.ing && !o.k ? 'recipe' : o.k === 'page' ? 'openPage' : 'edit'}" data-v="${esc(o.sec || '')}" data-id="${esc(o.id || '')}"><b>${esc(o.title || o.caption || 'Untitled')}</b><small>${esc(title(o.sec || (o.ing ? 'kitchen' : home[o.k]))?.[1] || '')}${o.date ? ' · ' + fmt(o.date) : ''}</small></button></li>`).join('') || (s.length > 1 ? '<li class="none">Nothing matches yet.</li>' : ''); }; };

/* AI helper: Claude inside the artifact, ChatGPT through server.js on your PC, or the prompt handed to ChatGPT in a new tab */
let aiMode = null;
async function aiKind() {
  if (aiMode !== null) return aiMode;
  if (window.claude?.use) { const s = await claude.use('sample').catch(() => null); if (s) return aiMode = 'claude'; }
  if (/^http/.test(location.protocol) && !window.claude?.use) try { const r = await fetch('/api/ai'); if (r.ok && (await r.json()).ready) return aiMode = 'gpt'; } catch {}
  return aiMode = '';
}
async function ask(prompt, onText) {
  const m = await aiKind();
  if (m === 'claude') { const s = await claude.use('sample'), r = await s(prompt, { onText: ({ text }) => onText(text) }); onText(r.text); return r.text; }
  if (m === 'gpt') { const r = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt }) }), j = await r.json(); if (!r.ok) throw Error(j.error); onText(j.text); return j.text; }
  throw Error('none');
}
const gptLink = p => 'https://chatgpt.com/?q=' + encodeURIComponent(p.slice(0, 1800));

/* pet */
let petSay = 0;
function petDraw() { const s = S(), e = $('#pet'), k = s.pet + s.petOn; if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = s.petOn ? `<button data-a="pat" aria-label="Pat ${esc(s.petName)}">${pet(s.pet)}</button><p></p>` : ''; } }
function petTalk(t) { const p = $('#pet p'); if (!p) return; p.textContent = t; p.className = 'on'; clearTimeout(petSay); petSay = setTimeout(() => p.className = '', 3800); const v = $('#pet .pet'); v.classList.remove('hop'); void v.getBoundingClientRect(); v.classList.add('hop'); }
ACT.pat = () => { const p = dayProgress(today()), n = p.total - p.done, s = S(); petTalk([n ? `${n} little ${n === 1 ? 'thing' : 'things'} left today.` : 'Everything is done. Nap time.', `${s.petName} is proud of you.`, 'Have you had some water?', 'More of that, please.', LINES[D(today()).getDate() % LINES.length]][Math.random() * 5 | 0]); };

/* welcome */
function welcome() {
  let th = 'slate', pt = 'cat';
  modal(`<form id="wel"><div class="welp"><img src="img/photo-hero.webp" alt=""></div><h2>Welcome to RayHan</h2><p>Your days, studies, projects and money in one calm place. Everything here can be changed later.</p>
<div class="fd"><label for="w-n">What should we call you?</label><input id="w-n" type="text" autocomplete="given-name" maxlength="30" value="${esc(S().name)}"></div>
<span class="lb">Pick your opening look</span><div class="thp" id="w-t">${THEMES.map(t => themeChip(t, t.id === th, 'wt')).join('')}</div>
<span class="lb">And a little companion</span><div class="petp">${Object.keys(PETS).map(p => `<button type="button" aria-label="${PETS[p][0]}" aria-pressed="${p === pt}" data-a="wp" data-v="${p}">${pet(p)}</button>`).join('')}</div>
<label class="chk"><input type="checkbox" id="w-s"> Fill it with sample entries so I can look around first</label><footer class="mf"><button class="btn pri">Open my planner</button></footer></form>`, 'wel');
  ACT.wt = t => { th = t.dataset.v; $$('#w-t button').forEach(b => b.setAttribute('aria-pressed', b === t)); }; ACT.wp = t => { pt = t.dataset.v; $$('.petp button').forEach(b => b.setAttribute('aria-pressed', b === t)); };
  $('#wel').onsubmit = e => { e.preventDefault(); const smp = $('#w-s').checked; setS(s => { s.name = $('#w-n').value.trim(); s.theme = th; s.pet = pt; s.welcomed = 1; s.v2 = 1; }); if (smp) sample(); shut(); applyTheme(); render(); petTalk(`Hello${S().name ? ', ' + S().name : ''}. I'm ${S().petName}.`); };
}
const themeChip = (t, on, a) => `<button type="button" class="thc" aria-pressed="${on}" data-a="${a}" data-v="${esc(t.id)}"><span style="${surf(t.g, .4)}"><i style="${surf(t.s, .4)}"></i><i style="${surf(t.fo[0], .4)}"></i><i style="${surf(t.fo[1], .4)}"></i></span>${esc(t.n)}</button>`;

const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night'; };

async function boot() {
  await Store.open(); applyTheme(); go();
  $('#modal').addEventListener('close', () => { const f = onClose; onClose = null; f?.(); if (pend) { pend = 0; applyTheme(); render(); } });
  addEventListener('hashchange', go);
  let pend = 0;
  Store.onChange(() => { const a = document.activeElement; if ($('#modal').open || window.inkBusy?.() || (a && $('main').contains(a) && /INPUT|TEXTAREA/.test(a.tagName))) { pend = 1; if ($('.wel') && S().welcomed) shut(); return; } applyTheme(); render(); });
  addEventListener('focusout', () => setTimeout(() => { if (pend && !$('#modal').open && !window.inkBusy?.()) { pend = 0; applyTheme(); render(); } }, 60));
  // greeting and date roll over while the planner stays open
  let mark = greet() + today(); setInterval(() => { const n = greet() + today(); if (n !== mark && !$('#modal').open && route === 'home') { mark = n; render(); } }, 30000);
  Store.connect(); if (window.claude?.use) await new Promise(r => setTimeout(r, 1800)); if (!S().welcomed && !$('#modal').open) welcome();
}
