/* Shared state, storage, helpers and rendering. */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const fmt = n => String(Math.round(n * 100) / 100);
const clone = o => JSON.parse(JSON.stringify(o));
const sameJSON = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const uid8 = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => Logic.dateKey();
const dayLabel = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }); };
const pct = (v, t) => (t > 0 ? Math.max(0, Math.min(100, (v / t) * 100)) : 0);

const S = {
  route: 'today', mode: 'loading', slow: false, uid: null, sample: null, dbError: null,
  ready: {}, profile: null, plan: null, active: null, workouts: [], food: {}, weights: [],
  foodDate: today(), ui: {}
};
const VIEWS = {}, ACT = {}, CHG = {}, INP = {};

/* ---------- storage ---------- */
const DB = { db: null, refs: {}, queues: new Map(), timers: new Map() };

function enqueue(path, fn) {
  const prev = DB.queues.get(path) || Promise.resolve();
  const p = prev.then(fn).catch(e => flash(e && e.code === 'quota_exceeded' ? 'Storage is full. Delete old entries to save new ones.' : 'Could not save that. Check your connection.'));
  DB.queues.set(path, p);
  return p;
}
function saveDoc(ref, data) { if (!ref) return Promise.resolve(); const d = clone(data); return enqueue(ref.path, () => ref.set(d)); }
function removeDoc(ref) { if (!ref) return Promise.resolve(); return enqueue(ref.path, () => ref.delete()); }
function debounce(key, fn, ms = 500) { clearTimeout(DB.timers.get(key)); DB.timers.set(key, setTimeout(fn, ms)); }
function cancelDebounce(key) { clearTimeout(DB.timers.get(key)); DB.timers.delete(key); }

const touched = {};
const stamp = key => { touched[key] = Date.now(); if (S[key]) S[key].rev = Date.now(); };
const persist = {
  profile: () => { stamp('profile'); return saveDoc(DB.refs.profile, S.profile); },
  plan: now => { stamp('plan'); if (now) { cancelDebounce('plan'); return saveDoc(DB.refs.plan, S.plan); } debounce('plan', () => saveDoc(DB.refs.plan, S.plan)); },
  active: () => { stamp('active'); debounce('active', () => saveDoc(DB.refs.active, S.active), 400); }
};
const wasRemoved = key => { touched[key] = Date.now(); cancelDebounce(key); };

async function connect() {
  const use = n => (window.claude && window.claude.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
  const [db, user, sample] = await Promise.all([use('db'), use('user'), use('sample')]);
  const id = user ? await user.id().catch(() => null) : null;
  if (!db || !id) {
    S.mode = 'offline';
    for (const k of ['profile', 'plan', 'active', 'workouts', 'food', 'weights']) S.ready[k] = true;
    render();
    return;
  }
  S.uid = id; DB.db = db;
  const base = `data/users/${id}`;
  const profileRef = db.doc(base + '/profile');
  DB.refs = {
    profile: profileRef, plan: db.doc(base + '/plan'), active: db.doc(base + '/active'),
    workouts: profileRef.collection('workouts'), food: profileRef.collection('foodlog'), weights: profileRef.collection('weights')
  };
  const err = e => { S.dbError = e && e.code; render(); };
  const docSub = (key, ref) => ref.onSnapshot(snap => {
    if (!snap.exists && snap.metadata.fromCache) return;
    if (snap.metadata.hasPendingWrites) return;
    const d = snap.exists ? clone(snap.data()) : null;
    S.ready[key] = true;
    /* Ignore echoes of our own older writes, and deletions while we still have unsaved changes. */
    if (d && S[key] && (d.rev || 0) < (S[key].rev || 0)) return;
    if (!d && S[key] && (DB.timers.has(key) || Date.now() - (touched[key] || 0) < 4000)) return;
    if (!sameJSON(d, S[key])) { S[key] = d; render(); } else if (S.mode === 'loading') render();
    if (S.mode === 'loading' && S.ready.profile) { S.mode = 'ready'; render(); }
  }, err);
  docSub('profile', DB.refs.profile);
  docSub('plan', DB.refs.plan);
  docSub('active', DB.refs.active);
  DB.refs.workouts.orderBy('ts', 'desc').limit(120).onSnapshot(snap => {
    S.workouts = snap.docs.map(d => ({ id: d.id, ...clone(d.data()) })); S.ready.workouts = true; render();
  }, err);
  DB.refs.food.orderBy('date', 'desc').limit(60).onSnapshot(snap => {
    const o = {}; snap.docs.forEach(d => { o[d.id] = clone(d.data()); }); S.food = o; S.ready.food = true; render();
  }, err);
  DB.refs.weights.orderBy('date', 'desc').limit(200).onSnapshot(snap => {
    S.weights = snap.docs.map(d => ({ id: d.id, ...clone(d.data()) })); S.ready.weights = true; render();
  }, err);
}

/* ---------- derived data ---------- */
const exName = id => (Logic.exById(id) || {}).name || id;
const dayTotals = day => (day && day.entries ? day.entries : []).reduce((t, e) => ({
  kcal: t.kcal + num(e.kcal), p: t.p + num(e.p), c: t.c + num(e.c), f: t.f + num(e.f), fi: t.fi + num(e.fi)
}), { kcal: 0, p: 0, c: 0, f: 0, fi: 0 });
const burnOn = date => S.workouts.filter(w => w.date === date).reduce((s, w) => s + num(w.kcal), 0);
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOW_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dowOf = key => { const [y, m, d] = key.split('-').map(Number); return (new Date(y, m - 1, d).getDay() + 6) % 7; };
/* What the plan says for today: a scheduled day, a rest day, or (without a weekly schedule) the next one in rotation. */
function todayPlan() {
  const pl = S.plan; if (!pl || !pl.days.length) return null;
  if (!pl.schedule) return { idx: nextDayIdx(), rest: false, scheduled: false };
  const t = today(), v = pl.schedule[dowOf(t)];
  if (v != null && v < pl.days.length) return { idx: v, rest: false, scheduled: true, done: S.workouts.some(w => w.date === t && w.type === 'strength' && w.dayIdx === v) };
  for (let n = 1; n <= 7; n++) {
    const k = Logic.addDays(t, n), x = pl.schedule[dowOf(k)];
    if (x != null && x < pl.days.length) return { idx: x, rest: true, scheduled: true, nextKey: k };
  }
  return { idx: 0, rest: true, scheduled: true, nextKey: null };
}
function nextDayIdx() {
  if (!S.plan || !S.plan.days.length) return 0;
  const last = S.workouts.find(w => w.type === 'strength' && typeof w.dayIdx === 'number' && w.dayIdx >= 0);
  return last ? (last.dayIdx + 1) % S.plan.days.length : 0;
}
function lastSetsFor(exId) {
  for (const w of S.workouts) {
    if (w.type !== 'strength') continue;
    const ex = (w.exercises || []).find(e => e.exId === exId);
    if (ex && ex.sets && ex.sets.length) return ex.sets;
  }
  return null;
}
const effortOf = key => Logic.EFFORT_MET[key] || 5;

/* ---------- small ui helpers ---------- */
let toastTimer;
function flash(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
const bar = (v, t, cls = '') => `<div class="bar" role="img" aria-label="${Math.round(pct(v, t))} percent"><i class="${cls}${v > t * 1.1 && t > 0 && cls === '' ? ' over' : ''}" style="width:${pct(v, t)}%"></i></div>`;
const icon = {
  check: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  today: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>',
  train: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9v6M6 6.5v11M18 6.5v11M21 9v6M6 12h12"/></svg>',
  food: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8a2 2 0 0 1-2 2M17 21V3c-2.2 1.5-3 4-3 7s1 3 3 3"/></svg>',
  plan: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  progress: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6"/></svg>'
};
const ic = {
  flame: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12.6 2.5s1 3.4-1.5 6C9.2 10.5 7 12 7 15a5 5 0 0 0 10 0c0-2.1-1.1-3.5-2.1-4.6-.4 1.3-1.2 2-2.1 2.1.7-3.2.1-6-.2-10z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="7.2"/><path d="M12 9v4.4l2.6 1.6M4.5 5.2l2.8-2M19.5 5.2l-2.8-2"/></svg>',
  heart: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.500 15.400 12 20 12 20z"/></svg>',
  heartOn: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.500 15.400 12 20 12 20z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
};
function ring(v, t, big, small) {
  const r = 56, c = 2 * Math.PI * r, f = Math.min(1, t > 0 ? v / t : 0), over = t > 0 && v > t * 1.1;
  return `<div class="ring" role="img" aria-label="${esc(big)} ${esc(small)}"><svg viewBox="0 0 132 132" aria-hidden="true"><circle class="trk" cx="66" cy="66" r="${r}" fill="none" stroke-width="12"/><circle class="val ${over ? 'over' : ''}" cx="66" cy="66" r="${r}" fill="none" stroke-width="12" stroke-dasharray="${(f * c).toFixed(1)} ${c.toFixed(1)}"/></svg><div class="mid"><b>${esc(big)}</b><span>${esc(small)}</span></div></div>`;
}
/* Gradient workout card with a drawn illustration. */
function hero(o) {
  const a = artFor(o.day || { items: [] }, o.idx || 0);
  return `<section class="hero ${a.g} ${a.fig ? 'fig' : ''} ${o.sm ? 'sm' : ''} ${o.cls || ''}" ${o.aria ? `aria-label="${esc(o.aria)}"` : ''}><div class="art">${a.svg}</div>
    <span class="tag">${esc(o.tag)}</span>
    <div style="display:grid;gap:12px">${o.sub ? `<h3>${esc(o.sub)}</h3>` : ''}<h2>${esc(o.title)}</h2><div class="meta">${o.meta || ''}</div>${o.btns ? `<div class="row">${o.btns}</div>` : ''}</div></section>`;
}
const metaOf = (kcal, min, extra) => `<span>${ic.flame}${kcal} kcal</span><span>${ic.clock}${min} min</span>${extra ? `<span>${extra}</span>` : ''}`;
const TABS = [['today', 'Today'], ['train', 'Train'], ['food', 'Food'], ['plan', 'Plan'], ['progress', 'Progress']];

/* ---------- render ---------- */
let renderQueued = false;
function render() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; paint(); });
}
function paint() {
  const root = $('#view'); if (!root) return;
  /* Never wipe a form that is being filled in because other data arrived. */
  const force = S.ui.force; S.ui.force = false;
  if (!force && !S.profile && S.mode !== 'loading' && $('#p-h')) return;
  if (!force && S.route === 'profile' && S.profile && $('#p-h') && /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '') && root.contains(document.activeElement)) return;
  let html;
  if (S.mode === 'loading') {
    html = `<div class="loading"><div><span class="spin"></span>Loading your data</div>${S.slow ? '<p class="small">Still trying to reach your saved data. Check your connection and reload the page.</p>' : ''}</div>`;
  } else if (!S.profile) {
    html = VIEWS.profile(true);
  } else {
    html = (VIEWS[S.route] || VIEWS.today)();
  }
  const y = window.scrollY;
  const ae = document.activeElement, keep = ae && ae.id && root.contains(ae) && /^(INPUT|TEXTAREA)$/.test(ae.tagName) ? { id: ae.id, a: ae.selectionStart, b: ae.selectionEnd } : null;
  root.innerHTML = html;
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(keep.a, keep.b); } catch (e) { /* number inputs have no selection */ } } }
  if (typeof Demo !== 'undefined') Demo.mount();
  if (S.ui.keepTop) { window.scrollTo(0, 0); S.ui.keepTop = false; } else window.scrollTo(0, y);
  const cur = id => ((S.route === id || (id === 'today' && S.route === 'week')) && S.profile ? 'aria-current="page"' : '');
  $('#tabs').innerHTML = `<div class="in">${TABS.map(([id, label]) => `<a href="#${id}" ${cur(id)}>${icon[id]}<span>${label}</span></a>`).join('')}</div>`;
  $('#topnav').innerHTML = S.profile ? TABS.map(([id, label]) => `<a href="#${id}" ${cur(id)}>${label}</a>`).join('') : '';
  const banner = $('#banner');
  let note = '';
  if (S.mode === 'offline') note = 'Your data is not being saved right now. Reload the page to sign in again.';
  else if (S.dbError) note = 'Saving is paused because storage could not be reached. Reload the page to reconnect.';
  banner.innerHTML = note ? `<div class="note">${esc(note)}</div>` : '';
  if (typeof afterPaint === 'function') afterPaint();
}

/* ---------- events ---------- */
function bindEvents() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const f = ACT[el.dataset.act]; if (!f) return;
    if (el.tagName === 'A' || el.tagName === 'BUTTON') e.preventDefault();
    f(el, e);
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-chg]'); if (!el) return;
    const f = CHG[el.dataset.chg]; if (f) f(el, e);
  });
  document.addEventListener('input', e => {
    const el = e.target.closest('[data-inp]'); if (!el) return;
    const f = INP[el.dataset.inp]; if (f) f(el, e);
  });
  window.addEventListener('hashchange', route);
}
function route() {
  const h = location.hash.slice(1);
  const next = ['today', 'train', 'food', 'plan', 'progress', 'profile', 'week'].includes(h) ? h : 'today';
  if (next !== S.route) { S.ui.keepTop = true; S.ui.draft = null; S.ui.eq = null; }
  S.route = next;
  render();
}
