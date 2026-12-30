/* Recurrence, the day/week/month calendar and calendar stickers. */
const REC = [['', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Every weekday'], ['weekly', 'Weekly on chosen days'], ['biweekly', 'Every two weeks'], ['monthly', 'Every month'], ['yearly', 'Every year']];
const recF = [['rec', 'Repeats', 'pick', { o: REC, w: 1 }], ['until', 'Until (optional)', 'date', { w: 1 }], ['days', 'On these days (weekly only)', 'days']];
const catF = ['cat', 'Colour category', 'pick', { o: () => S().cats, def: () => S().cats[0][0], w: 1 }];
FORMS.task = { t: 'Task', f: [['title', 'What needs doing?', 'text', { req: 1 }], ['date', 'Date', 'date', { w: 1 }], ['time', 'Time', 'time', { w: 1 }], catF, ['pri', 'Priority', 'pick', { o: [['', 'Normal'], ['top', 'Top priority'], ['low', 'Whenever']], w: 1 }], ...recF, ['notes', 'Notes', 'area']], save: o => { if (o.rec && !o.date) o.date = today(); } };
FORMS.event = { t: 'Appointment', f: [['title', 'Title', 'text', { req: 1 }], ['date', 'Date', 'date', { req: 1, def: () => today(), w: 1 }], catF, ['start', 'Starts', 'time', { w: 1 }], ['end', 'Ends', 'time', { w: 1 }], ['place', 'Place', 'text'], ...recF, ['notes', 'Notes', 'area']], save: o => { if (o.start && (!o.end || o.end <= o.start)) { const [h, m] = o.start.split(':'); o.end = h < 23 ? p2(+h + 1) + ':' + m : '23:59'; } } };

function occurs(o, d) {
  if (!o.date || d < o.date || (o.until && d > o.until) || o.skip?.[d]) return false; if (d === o.date && o.rec !== 'weekly' && o.rec !== 'weekdays') return true;
  const w = D(d).getDay(), n = days(o.date, d);
  switch (o.rec) {
    case 'daily': return true; case 'weekdays': return w > 0 && w < 6;
    case 'weekly': return o.days?.length ? o.days.includes(w) : n % 7 === 0;
    case 'biweekly': return n % 14 === 0;
    case 'monthly': { const s = D(o.date).getDate(), x = D(d), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); return x.getDate() === Math.min(s, last); }
    case 'yearly': return d.slice(5) === o.date.slice(5) || (o.date.slice(5) === '02-29' && d.slice(5) === '02-28' && D(d.slice(0, 4) + '-02-29').getMonth() !== 1);
  } return false;
}
const isDone = (o, d) => !!o.done?.[o.rec ? d : 'x'];
ACT.done = t => { const { id, d } = t.dataset; const o = patch(id, o => { const k = o.rec ? d || today() : 'x'; o.done = { ...o.done }; o.done[k] ? delete o.done[k] : o.done[k] = 1; }); if (isDone(o, d)) petTalk(['Lovely.', 'One less thing to carry.', 'Nicely done.'][Math.random() * 3 | 0]); render(); };
const tasksOn = d => Store.all('task').filter(o => occurs(o, d)).sort(by(o => (o.pri === 'top' ? 0 : o.pri === 'low' ? 2 : 1) + (o.time || '99')));
const subOn = (o, d) => { if (!o.next) return false; const c = { weekly: 'weekly', monthly: 'monthly', yearly: 'yearly', quarterly: 'monthly' }[o.cycle || 'monthly']; if (!occurs({ date: o.next, rec: c }, d)) return false; return o.cycle !== 'quarterly' || (D(d).getMonth() - D(o.next).getMonth() + 12) % 3 === 0; };
const hols = d => { const y = +d.slice(0, 4), s = S(); return [...new Set(s.hsets.flatMap(h => holidaySet(h, y).filter(x => x[0] === d).map(x => x[1])))].concat(Store.all('holiday').filter(o => o.date === d || (o.yearly && o.date <= d && o.date.slice(5) === d.slice(5))).map(o => o.title)); };

/* everything that happens on a date, gathered from every section */
function dayItems(d) {
  const out = [], ad = (o, t, c, x = {}) => out.push({ id: o.id, t, c, ...x });
  Store.all('event').forEach(o => occurs(o, d) && ad(o, o.title, catC(o.cat), { a: o.start, b: o.end, s: o.place, ev: 1, rec: o.rec }));
  Store.all('doctor').forEach(o => o.date === d && ad(o, o.title, catC('health'), { a: o.start, b: o.start && p2(Math.min(23, +o.start.slice(0, 2) + 1)) + o.start.slice(2), s: o.who, ev: 1 }));
  clsOn(d).forEach(o => ad(o, cName(o), cCol(o), { a: o.start, b: o.end, s: o.place, ev: 1, rec: 1 }));
  Store.all('work').forEach(o => o.due === d && ad(o, `${open1(o) ? 'Due' : 'Done'}: ${o.title}`, cCol(o), { s: o.type }));
  Store.all('proj').forEach(o => o.due === d && o.stage !== 'Finished' && ad(o, `Project due: ${o.title}`, catC('project')));
  Store.all('app').forEach(o => o.due === d && (o.stage || 'Saved') === 'Saved' && ad(o, `Apply by today: ${o.title}`, '#b8782a'));
  Store.all('count').forEach(o => o.date === d && ad(o, o.title, catC('personal')));
  Store.all('member').forEach(o => o.bday && o.bday.slice(5) === d.slice(5) && ad(o, `${o.title}'s birthday`, catC('family')));
  Store.all('sub').forEach(o => subOn(o, d) && ad(o, `${o.title} renews`, catC('money'), { s: cash(o.amt) }));
  Store.all('content').forEach(o => o.date === d && ad(o, `${o.platform}: ${o.title}`, catC('social')));
  Store.all('goal').forEach(o => o.due === d && ad(o, `Goal: ${o.title}`, catC('personal')));
  return out.sort(by(o => o.a || '00'));
}
const chip = (x, d) => `<button class="chip" style="--c:${x.c}" data-a="edit" data-id="${esc(x.id)}" data-d="${d}">${x.a ? `<i>${x.a}</i> ` : ''}${esc(x.t)}</button>`;

const calD = () => st.day ||= today();
VIEW.calendar = () => {
  const v = st.cal ||= innerWidth < 700 ? 'day' : 'month', d = calD(), lab = v === 'month' ? fmt(d, { month: 'long', year: 'numeric' }) : v === 'day' ? fmt(d, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : v === 'year' ? d.slice(0, 4) + ' holidays' : (w => `${fmt(w[0])} to ${fmt(w[6], { day: 'numeric', month: 'short', year: 'numeric' })}`)(weekOf(d));
  const pic = Store.url(S().months[D(d).getMonth() + 1] || PHOTOS[D(d).getMonth()]);
  return `<header class="calh"><img src="${esc(pic)}" alt=""><div class="plate"><h1>${lab}</h1></div><div class="shx">${ib('photo', 'Change this month’s photograph', 'mpic')}</div></header>
<div class="tool"><div class="tabs">${[['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Holidays']].map(([k, l]) => `<button aria-pressed="${k === v}" data-a="set" data-k="cal" data-v="${k}">${l}</button>`).join('')}</div><div class="grp">${ib('left', 'Earlier', 'step', { n: -1 })}${btn('Today', 'step', { n: 0 })}${ib('right', 'Later', 'step', { n: 1 })}</div><div class="grp">${btn('Stickers', 'stray', {}, st.stick ? 'pri' : '')}${btn(ic('plus') + ' Appointment', 'add', { k: 'event', date: d }, 'pri')}</div></div>${st.stick ? tray() : ''}
${v === 'month' ? month(d) : v === 'week' ? grid(innerWidth < 700 ? [d, plus(d, 1), plus(d, 2)] : weekOf(d)) : v === 'day' ? dayView(d) : holidays(d)}`;
};
ACT.step = t => { const n = +t.dataset.n, v = st.cal; st.day = !n ? today() : v === 'month' ? addM(calD(), n) : v === 'year' ? addM(calD(), 12 * n) : plus(calD(), n * (v === 'week' ? innerWidth < 700 ? 3 : 7 : 1)); render(); };
ACT.today = t => { if (st.pick) return place(t.dataset.d); st.day = t.dataset.d; st.cal = 'day'; route === 'calendar' ? render() : location.hash = 'calendar'; };
const stk = d => Store.all('cs').filter(o => o.date === d);
const stkRow = d => { const a = stk(d); return a.length ? `<span class="cst">${a.map(o => st.stick ? `<button data-a="unstick" data-id="${esc(o.id)}" aria-label="Remove sticker">${stImg(o.s)}</button>` : stImg(o.s)).join('')}</span>` : ''; };
function month(d) {
  const first = d.slice(0, 8) + '01', s = weekOf(first)[0], n = Math.ceil((((D(first).getDay() + 6) % 7) + new Date(D(d).getFullYear(), D(d).getMonth() + 1, 0).getDate()) / 7) * 7, max = innerWidth < 700 ? 2 : 3;
  return `<div class="mon ${st.pick ? 'placing' : ''}"><div class="wkh">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('')}</div><div class="cells">${Array.from({ length: n }, (_, i) => {
    const x = plus(s, i), h = hols(x), it = dayItems(x), ts = tasksOn(x), all = [...it.map(i => chip(i, x)), ...ts.map(o => `<button class="chip t ${isDone(o, x) ? 'dn' : ''}" style="--c:${catC(o.cat)}" data-a="edit" data-id="${esc(o.id)}">${esc(o.title)}</button>`)];
    return `<div class="cell ${x.slice(0, 7) !== d.slice(0, 7) ? 'out' : ''} ${x === today() ? 'now' : ''} ${h.length ? 'hol' : ''}" data-a="today" data-d="${x}"><button class="dn" data-a="today" data-d="${x}" aria-label="${long(x)}">${+x.slice(8)}</button>${h[0] ? `<em title="${esc(h.join(', '))}">${esc(h[0])}</em>` : ''}${stkRow(x)}${all.slice(0, max).join('')}${all.length > max ? `<small>${all.length - max} more</small>` : ''}</div>`; }).join('')}</div></div>`;
}
const HH = 52;
function grid(ds) {
  const now = new Date(), nm = now.getHours() + now.getMinutes() / 60, H = t => { const [h, m] = t.split(':'); return +h + m / 60; };
  return `<div class="tgw ${st.pick ? "placing" : ""}" style="--n:${ds.length}"><div class="tgh"><span></span>${ds.map(d => `<div class="${d === today() ? 'now' : ''}"><button data-a="today" data-d="${d}">${fmt(d, { weekday: 'short' })} <b>${+d.slice(8)}</b></button>${hols(d).map(h => `<em>${esc(h)}</em>`).join('')}${stkRow(d)}${dayItems(d).filter(x => !x.a).map(x => chip(x, d)).join('')}${tasksOn(d).filter(o => !o.time).slice(0, 3).map(o => `<span class="tgt">${tick(isDone(o, d), 'done', { id: o.id, d }, o.title)}<button data-a="edit" data-id="${esc(o.id)}">${esc(o.title)}</button></span>`).join('')}</div>`).join('')}</div><div class="tgb" data-keep="tg" id="tg"><div class="hrs">${Array.from({ length: 24 }, (_, h) => `<span style="top:${h * HH}px">${h ? p2(h) + ':00' : ''}</span>`).join('')}</div>${ds.map(d => {
    const ev = [...dayItems(d).filter(x => x.a), ...tasksOn(d).filter(o => o.time).map(o => ({ id: o.id, t: o.title, c: catC(o.cat), a: o.time, b: '', k: 1, dn: isDone(o, d), rec: o.rec }))].sort(by(x => x.a)), lanes = [];
    ev.forEach(x => { x.y = H(x.a); x.z = Math.max(x.y + .55, x.b ? H(x.b) : x.y + .55); let l = lanes.findIndex(e => e <= x.y); if (l < 0) l = lanes.length; lanes[l] = x.z; x.l = l; }); const n = Math.max(1, lanes.length);
    return `<div class="tgc" data-a="slot" data-d="${d}">${d === today() ? `<hr style="top:${nm * HH}px">` : ''}${ev.map(x => `<button class="tge ${x.k ? 'tk' : ''} ${x.dn ? 'dn' : ''}" ${x.rec || !x.ev && !x.k ? '' : 'data-mv="1"'} data-a="edit" data-id="${esc(x.id)}" data-d="${d}" style="--c:${x.c};top:${x.y * HH}px;height:${(x.z - x.y) * HH - 2}px;left:${x.l / n * 100}%;width:${100 / n}%"><b>${esc(x.t)}</b><i>${x.a}${x.b ? ' to ' + x.b : ''}${x.s ? ' · ' + esc(x.s) : ''}</i></button>`).join('')}</div>`; }).join('')}</div></div>`;
}
const dayView = d => { const ts = tasksOn(d); return `<div class="dayv"><div>${grid([d])}</div><div class="col">${card('Tasks', `<ul class="list">${ts.map(o => taskRow(o, d)).join('') || none('Nothing to do yet.')}</ul>`, { n: ts.length ? `${ts.filter(o => isDone(o, d)).length} of ${ts.length}` : '', add: { k: 'task', date: d } })}${card('Day notes', `<textarea class="note" id="dn" rows="6" placeholder="How did it go?" data-c="dnote" data-d="${d}">${esc(Store.get('day-' + d)?.note)}</textarea>`)}</div></div>`; };
CHG.dnote = t => dayPut(t.dataset.d, o => o.note = t.value);
const dayGet = d => Store.get('day-' + d) || {};
const dayPut = (d, f) => { const o = { ...dayGet(d), id: 'day-' + d, k: 'day', date: d }; f(o); Store.put(o); };
const recS = o => o.rec ? REC.find(r => r[0] === o.rec)[1] : '';
const taskRow = (o, d = today()) => row(o, { on: isDone(o, d), tick: tick(isDone(o, d), 'done', { id: o.id, d }, o.title), s: [o.pri === 'top' ? '<mark>Top priority</mark>' : '', o.time && clock(o.time), !o.rec && o.date && o.date !== d ? `<span class="${o.date < today() ? 'late' : ''}">${rel(o.date)}</span>` : '', recS(o)].filter(Boolean).join(' · '), x: `<i class="dotc" style="background:${catC(o.cat)}" title="${esc(cat(o.cat)[1])}"></i>` });
ACT.slot = (t, e) => { if (st.pick) return place(t.dataset.d); const h = clamp((e.clientY - t.getBoundingClientRect().top) / HH, 0, 23); const m = Math.floor(h * 2) / 2; openForm('event', { date: t.dataset.d, start: p2(m | 0) + ':' + (m % 1 ? '30' : '00') }); };
let moved = 0;
AFTER.calendar = () => {
  const g = $('#tg'); if (!g) return; if (!st.scr) { st.scr = 1; } if (!g.scrollTop) g.scrollTop = HH * 7;
  g.onpointerdown = e => { const b = e.target.closest('[data-mv]'); if (!b || e.pointerType === 'touch') return;
    drag(e, (dx, dy, v, p) => { if (p === 'move') { b.classList.add('drag'); b.style.transform = `translate(${dx}px,${dy}px)`; return; } if (p !== 'end') return; moved = Date.now();
      const c = document.elementsFromPoint(v.clientX, v.clientY).find(x => x.classList.contains('tgc')); patch(b.dataset.id, o => { const k = o.k === 'task' ? 'time' : 'start', mn = t => { const [h, m] = t.split(':'); return h * 60 + +m; }, ts = m => p2(m / 60 | 0) + ':' + p2(m % 60), a = mn(o[k]), n = clamp(Math.round((a + dy / HH * 60) / 15) * 15, 0, 1425), len = o.end ? mn(o.end) - a : 0; o[k] = ts(n); if (len) o.end = ts(Math.min(1439, n + len)); if (c) o.date = c.dataset.d; }); render(); toast('Moved'); }); };
};
VIEW1.event = VIEW1.task = (o, t) => {
  if (Date.now() - moved < 400) return; const d = t.dataset.d || calD();
  openForm(o.k, o, o.rec ? `<p class="hint">This repeats. Saving changes the whole series.</p>${occurs(o, d) ? btn(`Skip only ${fmt(d)}`, 'skip', { id: o.id, d }) : ''}` : '');
};
ACT.skip = t => { patch(t.dataset.id, o => o.skip = { ...o.skip, [t.dataset.d]: 1 }); shut(); render(); toast('Skipped for that day'); };

/* stickers */
const tray = () => { const g = st.sg ||= 'Planner labels'; return `<div class="card tray"><div class="tool">${`<div class="tabs">${['Planner labels', 'Objects', 'Drawings and tape'].map(x => `<button aria-pressed="${x === g}" data-a="set" data-k="sg" data-v="${x}">${x}</button>`).join('')}</div>`}<span class="hint">${st.pick ? 'Tap a day to place it. Tap a placed sticker to remove it.' : `Choose from ${STK.size} stickers, then tap a day.`}</span></div><div class="shelf" data-keep="tray">${[...STK].filter(([, s]) => s.g === g).map(([id, s]) => `<button aria-pressed="${st.pick === id}" title="${esc(s.n)}" data-a="pick" data-v="${id}">${stImg(id)}</button>`).join('')}</div></div>`; };
ACT.stray = () => { st.stick = !st.stick; st.pick = ''; render(); };
ACT.pick = t => { st.pick = st.pick === t.dataset.v ? '' : t.dataset.v; render(); };
const place = d => { Store.put({ k: 'cs', date: d, s: st.pick }); render(); };
ACT.unstick = t => { Store.del(t.dataset.id); render(); };

/* holidays and monthly photograph */
FORMS.holiday = { t: 'Special day', f: [['title', 'Name', 'text', { req: 1 }], ['date', 'Date', 'date', { req: 1, def: () => today() }], ['yearly', 'Repeat every year', 'check', { def: true }], ['notes', 'How we keep it', 'area']] };
const holSets = () => `<div class="pills">${Object.entries(HSETS).map(([k, n]) => `<button aria-pressed="${S().hsets.includes(k)}" data-a="hset" data-v="${k}">${n}</button>`).join('')}</div>`;
ACT.hset = t => { setS(s => s.hsets = s.hsets.includes(t.dataset.v) ? s.hsets.filter(x => x !== t.dataset.v) : [...s.hsets, t.dataset.v]); render(); };
function holidays(d) {
  const y = d.slice(0, 4); let list = []; for (let x = `${y}-01-01`; x.slice(0, 4) === y; x = plus(x, 1)) hols(x).forEach(n => list.push([x, n]));
  return card('Which calendars to show', holSets() + `<p class="hint">Islamic and Jewish dates are calculated and can shift by a day where a sighting decides. Add or adjust any day yourself.</p>`, { add: 'holiday', addl: 'Add your own special day' }) + `<div class="hgrid">${MONTHS.map((m, i) => { const l = list.filter(x => +x[0].slice(5, 7) === i + 1); return `<section class="card"><h2>${m}</h2><ul class="list">${l.map(([x, n]) => { const own = Store.all('holiday').find(o => o.title === n); return `<li class="row"><b class="hd">${+x.slice(8)}</b><button class="rt" data-a="${own ? 'edit' : 'today'}" data-id="${esc(own?.id || '')}" data-d="${x}"><b>${esc(n)}</b><small>${fmt(x, { weekday: 'long' })}</small></button></li>`; }).join('') || none('No holidays.')}</ul></section>`; }).join('')}</div>`;
}
ACT.mpic = () => { const m = D(calD()).getMonth(); modal(`<header class="mh"><h2>${MONTHS[m]}’s photograph</h2>${ib('x', 'Close', 'shut')}</header><div class="pics">${PHOTOS.map(p => `<button data-a="mset" data-v="${p}" aria-label="Use this photograph"><img src="${p}" alt="" loading="lazy"></button>`).join('')}</div><label class="btn pri">${ic('photo')} Upload your own<input type="file" accept="image/*" hidden data-c="mup"></label>`); };
const mput = v => { setS(s => s.months = { ...s.months, [D(calD()).getMonth() + 1]: v }); shut(); render(); };
ACT.mset = t => mput(t.dataset.v); CHG.mup = async t => { if (t.files[0]) mput(await Store.addPhoto(t.files[0])); };
