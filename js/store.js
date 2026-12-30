/* Storage. Everything is saved on this device (IndexedDB) the moment it changes.
   When the page runs as a claude.ai artifact it also syncs to your private space there. */
const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const Store = (() => {
  const items = new Map(), kinds = new Map(), photos = new Map(), dirty = new Map(), acked = new Map();
  const listeners = new Set();
  let idb = null, col = null, assets = null, status = 'Saved on this device', busy = false, wait = 0;
  let cloudReady; const cloud = new Promise(r => cloudReady = r);

  const rq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = (s, m = 'readwrite') => idb.transaction(s, m).objectStore(s);
  const quiet = f => { try { const p = f(); p?.catch?.(() => {}); } catch {} };

  async function open() {
    try {
      const r = indexedDB.open('maison', 1);
      r.onupgradeneeded = () => ['items', 'photos', 'meta', 'dirty'].forEach(s => r.result.createObjectStore(s));
      idb = await rq(r);
      (await rq(tx('items', 'readonly').getAll())).forEach(keep);
      const dk = await rq(tx('dirty', 'readonly').getAllKeys()), dv = await rq(tx('dirty', 'readonly').getAll());
      dk.forEach((k, i) => dirty.set(k, dv[i]));
      const keys = await rq(tx('photos', 'readonly').getAllKeys()), vals = await rq(tx('photos', 'readonly').getAll());
      keys.forEach((k, i) => photos.set(k, URL.createObjectURL(vals[i])));
    } catch { idb = null; status = 'This browser is not letting the page save'; }
  }
  function keep(o) {
    const old = items.get(o.id); if (old && old.k !== o.k) kinds.get(old.k)?.delete(o.id);
    items.set(o.id, o); if (!kinds.has(o.k)) kinds.set(o.k, new Map()); kinds.get(o.k).set(o.id, o);
  }
  function drop(id) { const o = items.get(id); if (o) { items.delete(id); kinds.get(o.k).delete(id); } }
  function mark(id, op) { dirty.set(id, op); if (idb) quiet(() => rq(tx('dirty').put(op, id))); clearTimeout(wait); wait = setTimeout(flush, 700); }

  function put(o) {
    o.id ||= uid(o.k[0]); o.u = Date.now(); keep(o);
    if (idb) quiet(() => rq(tx('items').put(JSON.parse(JSON.stringify(o)), o.id)));
    mark(o.id, 'put'); return o;
  }
  function del(id) { drop(id); if (idb) quiet(() => rq(tx('items').delete(id))); mark(id, 'del'); }
  const all = k => [...(kinds.get(k)?.values() || [])];
  const list = () => [...items.values()];
  const get = id => items.get(id);
  const tell = () => listeners.forEach(f => f());

  /* --- cloud sync (artifact only) --- */
  async function flush() {
    if (!col || busy) return; busy = true; let again = 0;
    for (const [id, op] of [...dirty]) {
      const o = items.get(id), stamp = o?.u;
      try {
        if (op === 'del' || !o) await col.doc(id).delete();
        else await col.doc(id).set(JSON.parse(JSON.stringify(o)));
        acked.set(id, Date.now());
        if (items.get(id)?.u === stamp) { dirty.delete(id); if (idb) quiet(() => rq(tx('dirty').delete(id))); }
        status = 'Saved to your account';
      } catch (e) {
        if (e.code === 'quota_exceeded') { status = 'Your planner storage is full'; break; }
        if (e.code === 'invalid_argument') { status = 'Saved on this device only'; dirty.delete(id); continue; }
        status = 'Saved here, syncing shortly'; again = 8000; break;
      }
    }
    busy = false; badge(); if (dirty.size) { clearTimeout(wait); wait = setTimeout(flush, again || 400); }
  }
  const badge = () => document.querySelectorAll('.savestate').forEach(e => e.textContent = status);

  async function connect() {
    if (!window.claude?.use) return cloudReady();
    try {
      const [db, user, as] = await Promise.all(['db', 'user', 'assets'].map(n => claude.use(n).catch(() => null)));
      assets = as; cloudReady();
      const me = await user?.id(); if (!db || !me) return;
      if (idb) {
        const was = await rq(tx('meta', 'readonly').get('me'));
        if (was && was !== me) { // someone else used this browser before: start from their own planner
          for (const id of [...items.keys()]) drop(id); dirty.clear();
          await rq(tx('items').clear()); await rq(tx('dirty').clear()); tell();
        }
        await rq(tx('meta').put(me, 'me'));
      }
      const c = db.collection('data/users/' + me);
      c.onSnapshot(s => {
        if (s.metadata.fromCache) return;
        const first = !col; col = c; let n = 0; const seen = new Set(), now = Date.now();
        const recent = id => now - (acked.get(id) || 0) < 10000;
        for (const d of s.docs) {
          seen.add(d.id); const v = d.data(), l = items.get(d.id);
          if (dirty.has(d.id) || recent(d.id) || l?.u === v.u) continue;
          const o = JSON.parse(JSON.stringify(v)); keep(o); n++; if (idb) quiet(() => rq(tx('items').put(o, o.id)));
        }
        for (const id of [...items.keys()]) if (!seen.has(id) && !dirty.has(id) && !recent(id)) { drop(id); n++; if (idb) quiet(() => rq(tx('items').delete(id))); }
        status = 'Saved to your account'; badge(); if (n) tell(); if (first || dirty.size) flush();
      }, () => { col = null; status = 'Saved on this device'; badge(); });
    } catch { cloudReady(); }
  }

  /* --- photos --- */
  async function shrink(file, max = 1500) {
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = im.naturalWidth * s; c.height = im.naturalHeight * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const type = /png|webp/.test(file.type) ? 'image/webp' : 'image/jpeg';
      return await new Promise(r => c.toBlob(r, type, .86)) || file;
    } finally { URL.revokeObjectURL(url); }
  }
  async function addPhoto(file) {
    const b = await shrink(file); await Promise.race([cloud, new Promise(r => setTimeout(r, 4000))]);
    if (assets) try { return '/_blob/' + (await assets.upload(b)).id; } catch {}
    const ref = 'idb:' + uid(); photos.set(ref, URL.createObjectURL(b)); if (idb) await rq(tx('photos').put(b, ref)); return ref;
  }
  const url = r => !r ? '' : r.startsWith('idb:') ? photos.get(r) || '' : /^(\/_blob\/[\w-]+|img\/[\w.-]+)$/.test(r) ? r : '';

  /* --- backup --- */
  const toData = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  function toBlob(d) { const [h, b] = d.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: h.match(/data:([^;]+)/)[1] }); }
  async function backup() {
    const list = [...items.values()], text = JSON.stringify(list), pics = {};
    for (const r of new Set(text.match(/idb:\w+|\/_blob\/[\w-]+/g) || [])) try { pics[r] = await toData(await (await fetch(url(r))).blob()); } catch {}
    return JSON.stringify({ app: 'maison', v: 1, at: new Date().toISOString(), items: list, photos: pics });
  }
  async function restore(json) {
    const d = JSON.parse(json); if (d.app !== 'maison' || !Array.isArray(d.items)) throw Error('That file is not a RayHan backup.');
    let text = JSON.stringify(d.items);
    for (const [r, data] of Object.entries(d.photos || {})) if (/^data:image\//.test(data)) text = text.split(r).join(await addPhoto(toBlob(data)));
    JSON.parse(text).forEach(o => o && typeof o.id === 'string' && typeof o.k === 'string' && put(o)); return d.items.length;
  }
  return { open, connect, put, del, all, list, get, addPhoto, url, backup, restore, onChange: f => listeners.add(f), status: () => status };
})();
