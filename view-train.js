/* Train: start a planned session, log sets, finish with calories, log cardio and sport. */
const availableExercises = P => EXERCISES.filter(e => e.req.every(r => (P.equipment || []).includes(r)));

function makeActiveItem(it, P) {
  const ex = Logic.exById(it.exId) || { kind: 'bw' };
  const last = lastSetsFor(it.exId);
  let w = it.kg || 0;
  if (ex.ratio) { const pw = Logic.progressWeight(ex, P, last, it.hi); if (pw !== null) w = pw; }
  const step = Logic.isTimed(ex) ? 5 : 1;
  const sets = [];
  for (let j = 0; j < it.sets; j++) {
    const prior = last && last[Math.min(j, last.length - 1)];
    let r = it.lo;
    if (prior && (prior.w || 0) === w) r = Math.min(it.hi, (prior.r || it.lo) + step);
    sets.push({ w, r, done: false });
  }
  return { exId: it.exId, rest: it.rest, lo: it.lo, hi: it.hi, sets };
}

function platesHint(it, P) {
  const ex = Logic.exById(it.exId);
  if (!ex || ex.kind !== 'bar') return '';
  const w = num(it.sets[0] && it.sets[0].w);
  if (w <= P.barKg + 1e-9) return `Empty bar, ${fmt(P.barKg)} kg`;
  const pl = Logic.platesFor(w, P);
  return pl ? `Bar ${fmt(P.barKg)} kg + ${pl.map(fmt).join(' + ')} on each side` : `You can't make ${fmt(w)} kg with your plates. Closest: ${fmt(Logic.nearest(Logic.barLoads(P), w))} kg`;
}

function exerciseCard(it, i, P) {
  const ex = Logic.exById(it.exId) || { name: it.exId, kind: 'bw', slot: 'core' };
  const timed = Logic.isTimed(ex);
  const noKg = ex.kind === 'band' || timed;
  const last = lastSetsFor(it.exId);
  const lastTxt = last ? `Last time: ${last.map(s => (noKg || !s.w ? '' : fmt(s.w) + ' kg x ') + s.r).join(', ')}` : 'First time with this exercise';
  const alts = availableExercises(P).filter(e => e.slot === ex.slot);
  const rows = it.sets.map((s, j) => `
    <div class="set ${noKg ? 'nokg' : ''} ${s.done ? 'done' : ''}">
      <span class="n">${j + 1}</span>
      ${noKg ? '' : `<label>${ex.kind === 'bw' ? 'Added kg' : 'kg'}<input type="number" inputmode="decimal" step="0.5" min="0" id="w-${i}-${j}" value="${s.w}" data-chg="setw" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1} weight"></label>`}
      <label>${timed ? 'Seconds' : 'Reps'}<input type="number" inputmode="numeric" min="0" id="r-${i}-${j}" value="${s.r}" data-chg="setr" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1} ${timed ? 'seconds' : 'reps'}"></label>
      <button class="tick" data-act="toggleset" data-i="${i}" data-j="${j}" aria-pressed="${s.done}" aria-label="Mark set ${j + 1} done">${icon.check}</button>
    </div>`).join('');
  return `<section class="card ex" id="ex-${i}" aria-label="${esc(ex.name)}">
    <div class="row between"><h2>${esc(ex.name)}</h2><span class="pill">${it.sets.length} x ${it.lo}-${it.hi}${timed ? ' s' : ''}</span></div>
    <p class="small mute">${esc(lastTxt)}${it.rest ? ` &middot; rest ${it.rest} s` : ''}</p>
    ${S.ui.noDemo ? (typeof DEMOS !== 'undefined' && DEMOS[it.exId] ? '<div class="row"><button class="btn sm ghost" data-act="demotoggle">Show demo</button></div>' : '') : Demo.html(it.exId)}
    ${ex.kind === 'band' ? '<p class="small mute">Use a band you can control for the full rep range.</p>' : ''}
    ${rows}
    ${ex.kind === 'bar' ? `<p class="small mute" id="ph-${i}">${esc(platesHint(it, P))}</p>` : ''}
    <div class="row">
      <button class="btn sm" data-act="addset" data-i="${i}">Add set</button>
      ${it.sets.length > 1 ? `<button class="btn sm ghost" data-act="dropset" data-i="${i}">Remove last set</button>` : ''}
      <select data-chg="swap" data-i="${i}" aria-label="Swap exercise" style="width:auto;min-height:34px;padding:4px 8px;font-size:13px"><option value="">Swap exercise</option>${alts.filter(a => a.id !== it.exId).map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select>
      <button class="btn sm ghost danger" data-act="dropex" data-i="${i}">Remove</button>
    </div></section>`;
}

function activeView() {
  const a = S.active, P = S.profile;
  const f = S.ui.finish;
  const setsDone = a.items.reduce((s, it) => s + it.sets.filter(x => x.done).length, 0);
  const all = a.items.reduce((s, it) => s + it.sets.length, 0);
  const rest = S.ui.rest;
  const addOpts = availableExercises(P).filter(e => !a.items.some(it => it.exId === e.id));
  const day = { items: a.items };
  const cur = Math.max(0, a.items.findIndex(it => it.sets.some(s => !s.done)));
  const queue = a.items.map((it, i) => {
    const d = it.sets.filter(s => s.done).length;
    return `<button class="q ${i === cur ? 'cur' : ''} ${d === it.sets.length ? 'done' : ''}" data-act="jump" data-i="${i}" aria-label="Go to ${esc(exName(it.exId))}"><span class="pill ${i === cur ? 'cyan' : ''}" style="align-self:flex-start">${d}/${it.sets.length} sets</span><b>${esc(exName(it.exId))}</b></button>`;
  }).join('');
  return `
  <div class="stick"><div class="timer"><div><h3>Elapsed</h3><div class="big" id="elapsed">0:00</div></div>
    ${rest ? `<div style="text-align:right"><h3>Rest</h3><div class="big" id="rest">0:00</div></div>` : '<span class="mute small" style="max-width:120px;text-align:right">Tick a set to start the rest timer</span>'}</div></div>
  <div class="cols">
    <div>
      ${hero({ idx: Math.max(0, a.dayIdx || 0), day, sm: true, tag: 'In progress', title: a.name, meta: `<span id="prog">${setsDone} of ${all} sets done</span>`, aria: 'Current workout' })}
      <div class="queue" aria-label="Exercises in this workout">${queue}</div>
      ${a.items.map((it, i) => exerciseCard(it, i, P)).join('')}
      <section class="card flat"><div class="row">
        <select data-chg="addex" aria-label="Add exercise" style="flex:1;min-width:160px"><option value="">Add an exercise</option>${addOpts.map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select>
      </div></section>
    </div>
    <div>
      ${f ? `<section class="card light" aria-label="Finish workout"><h2>Finish workout</h2>
        <div class="grid2"><label class="f"><span>Duration (min)</span><input id="fmin" type="number" inputmode="numeric" min="1" value="${f.min}" data-inp="fin" style="background:#EFEFF3;color:#111"></label>
        <label class="f"><span>Effort</span><select id="feffort" data-chg="fin" style="background-color:#EFEFF3;color:#111"><option value="light" ${f.effort === 'light' ? 'selected' : ''}>Light</option><option value="moderate" ${f.effort === 'moderate' ? 'selected' : ''}>Moderate</option><option value="hard" ${f.effort === 'hard' ? 'selected' : ''}>Hard, little rest</option></select></label></div>
        <p>Estimated burn: <b class="num" id="kc">${Logic.burn(P.weightKg, f.min, effortOf(f.effort))}</b> kcal</p>
        <p class="small mute">An estimate from time, effort and body weight, usually within 25 percent. It leaves out the extra burn after training.</p>
        <div class="row"><button class="btn" data-act="savework" style="background:#111">Save workout</button><button class="btn ghost" data-act="cancelfinish" style="color:#111;box-shadow:inset 0 0 0 1.5px #ccc">Keep training</button></div></section>`
      : `<section class="card"><h2>Done for today?</h2><p class="mute small">Save the session to log your sets and calories burned.</p><div class="row"><button class="btn primary" data-act="openfinish">Finish workout</button><button class="btn ghost danger" data-act="discard">Discard</button></div></section>`}
    </div>
  </div>`;
}

const TRAIN_TABS = [['plan', 'My plan'], ['routines', 'Routines'], ['log', 'Log']];
const favsOf = P => (P.favs || []).filter(id => Routines.byId(id));

function routineCard(r, P, i) {
  const st = Routines.stats(r, P), open = S.ui.openR === r.id, fav = (P.favs || []).includes(r.id);
  const art = artFor({ items: st.items }, i);
  const needs = Routines.needs(r);
  const detail = open ? `<div class="rdetail">
      <p class="mute small">${esc(r.blurb)}</p>
      ${needs.length ? `<p class="small"><span class="mute">Best with:</span> ${esc(needs.join(', '))}</p>` : '<p class="small mute">No equipment needed.</p>'}
      ${st.swapped ? `<p class="small mute">${st.swapped} move${st.swapped > 1 ? 's' : ''} swapped for ones you can do with your equipment.</p>` : ''}
      ${st.skipped.length ? `<p class="small warn">Skipped, needs equipment you have not added: ${esc(st.skipped.join(', '))}.</p>` : ''}
      <ul class="exlist">${st.items.map(it => { const ex = Logic.exById(it.exId); const t = Logic.isTimed(ex); return `<li><span>${esc(ex.name.replace(/ \(seconds\)/, ''))}</span><span class="mute num">${it.sets} x ${it.lo === it.hi ? it.lo : it.lo + '-' + it.hi}${t ? ' s' : ''}</span></li>`; }).join('')}</ul>
      <div class="row"><button class="btn sm" data-act="routineplan" data-id="${esc(r.id)}" ${st.usable ? '' : 'disabled'}>Add to my plan</button></div>
    </div>` : '';
  return `<article class="rcard ${open ? 'open' : ''}" aria-label="${esc(r.name)}">
    <div class="rrow">
      <div class="rthumb hero ${art.g} fig">${art.svg ? `<div class="art">${art.svg}</div>` : ''}</div>
      <div class="rbody">
        <div class="row between" style="flex-wrap:nowrap;align-items:start"><h2>${esc(r.name)}</h2>
          <button class="heart" data-act="fav" data-id="${esc(r.id)}" aria-pressed="${fav}" aria-label="${fav ? 'Remove from favourites' : 'Add to favourites'}">${fav ? ic.heartOn : ic.heart}</button></div>
        <p class="small mute">${esc(r.level)} &middot; ${st.minutes} min &middot; ${st.kcal} kcal &middot; ${st.items.length} exercises</p>
        <div class="row"><button class="btn primary sm" data-act="startroutine" data-id="${esc(r.id)}" ${st.usable ? '' : 'disabled'}>${st.usable ? 'Start' : 'Needs equipment'}</button>
          <button class="btn ghost sm" data-act="routineopen" data-id="${esc(r.id)}" aria-expanded="${open}">${open ? 'Hide' : 'Details'}</button></div>
      </div></div>${detail}</article>`;
}

VIEWS.train = () => {
  if (S.active) return activeView();
  const P = S.profile, plan = S.plan, tp = todayPlan(), idx = tp ? tp.idx : 0;
  const effort = effortOf(Logic.defaultEffort(P.goal));
  const tab = S.ui.tt || 'plan';
  const seg = `<div class="seg" role="tablist" aria-label="Train sections">${TRAIN_TABS.map(([id, l]) => `<button role="tab" aria-selected="${tab === id}" data-act="traintab" data-t="${id}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'plan') {
    const tiles = plan && plan.days.length ? plan.days.map((d, i) => {
      const min = Logic.dayMinutes(d);
      return hero({ idx: i, day: d, sm: true, tag: i === idx && !(tp && tp.rest) ? (tp && tp.scheduled ? 'Today' : 'Next up') : 'Workout', title: d.name, meta: metaOf(Logic.burn(P.weightKg, min, effort), min, `${d.items.length} exercises`), btns: `<button class="btn primary" data-act="startday" data-i="${i}">Start</button>` });
    }).join('') : '<section class="card"><p class="empty">No plan yet. Build one in the Plan tab.</p></section>';
    const favs = favsOf(P).map(id => Routines.byId(id));
    const favHtml = favs.length ? `<h2 class="sec">Favourites</h2><div class="rlist">${favs.map((r, i) => routineCard(r, P, i + 1)).join('')}</div>`
      : `<div class="note">Tap the heart on any routine in the Routines tab to keep it here and start it in one tap.</div>`;
    body = `<h2 class="sec">Your plan</h2><div class="tiles">${tiles}</div>${favHtml}`;
  } else if (tab === 'routines') {
    const g = S.ui.rg || 'All';
    const chips = ['All', ...ROUTINE_GROUPS].map(x => `<button type="button" class="chip" data-act="rgroup" data-g="${esc(x)}" aria-pressed="${g === x}">${esc(x)}</button>`).join('');
    const list = ROUTINES.filter(r => g === 'All' || r.group === g);
    body = `<div class="chips scrollx" role="group" aria-label="Routine groups">${chips}</div>
      <p class="small mute">${list.length} routines, matched to the equipment in your profile.</p>
      <div class="rlist">${list.map((r, i) => routineCard(r, P, i)).join('')}</div>`;
  } else {
    const history = S.workouts.slice(0, 12).map(w => {
      const sets = (w.exercises || []).reduce((s, e) => s + e.sets.length, 0);
      const detail = w.type === 'strength' ? `${(w.exercises || []).length} exercises, ${sets} sets${w.volume ? `, ${Math.round(w.volume).toLocaleString('en-IN')} kg lifted` : ''}` : 'Cardio or sport';
      return `<div class="li"><div class="row between" style="flex-wrap:nowrap"><div><b>${esc(w.name)}</b><p class="small mute">${esc(dayLabel(w.date))} &middot; ${w.minutes} min &middot; ${w.kcal} kcal &middot; ${esc(detail)}</p></div>
        <button class="btn sm ghost danger" data-act="delwork" data-id="${esc(w.id)}" aria-label="Delete ${esc(w.name)}">Delete</button></div></div>`;
    }).join('') || '<p class="empty">Nothing logged yet. Your sessions will show up here.</p>';
    const cardio = P.trackCardio === false ? '' : `
    <section class="card" aria-label="Log cardio or sport"><h2>Log cardio or sport</h2>
      <div class="grid2"><label class="f"><span>Activity</span><select id="cact">${CARDIO.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
      <label class="f"><span>Minutes</span><input id="cmin" type="number" inputmode="numeric" min="1" value="30"></label></div>
      <div class="row"><button class="btn primary" data-act="logcardio">Add to today</button></div></section>`;
    body = `<div class="cols"><div>${cardio}</div><div><section class="card"><h2>Recent sessions</h2><div class="list">${history}</div></section></div></div>`;
  }
  return `
  <div class="head"><div><h3>${plan ? plan.days.length + ' sessions in your plan' : 'Strength training'}</h3><h1>Train</h1></div></div>
  ${seg}${body}`;
};

/* ---------- actions ---------- */
ACT.traintab = el => { S.ui.tt = el.dataset.t; S.ui.keepTop = true; render(); };
ACT.rgroup = el => { S.ui.rg = el.dataset.g; S.ui.openR = null; render(); };
ACT.routineopen = el => { S.ui.openR = S.ui.openR === el.dataset.id ? null : el.dataset.id; render(); };
ACT.fav = el => {
  const id = el.dataset.id, cur = S.profile.favs || [];
  const favs = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id];
  S.profile = { ...S.profile, favs }; persist.profile();
  flash(favs.includes(id) ? 'Added to favourites.' : 'Removed from favourites.');
  render();
};
ACT.startroutine = el => {
  const r = Routines.byId(el.dataset.id); if (!r) return;
  if (S.active) return flash('Finish or discard the workout in progress first.');
  const res = Routines.resolve(r, S.profile);
  if (res.items.length < 3) return flash('Add more equipment in your profile to use this routine.');
  S.active = { id: uid8(), startedAt: Date.now(), dayIdx: -1, routineId: r.id, name: r.name, items: res.items.map(it => makeActiveItem(it, S.profile)) };
  S.ui.finish = null; S.ui.rest = null;
  location.hash = 'train';
  persist.active(); render();
};
ACT.routineplan = el => {
  const r = Routines.byId(el.dataset.id); if (!r || !S.plan) return;
  const res = Routines.resolve(r, S.profile);
  if (res.items.length < 3) return flash('Add more equipment in your profile to use this routine.');
  if (S.plan.days.some(d => d.routineId === r.id)) return flash('That routine is already in your plan.');
  S.plan.days.push({ name: r.name, routineId: r.id, items: res.items });
  planEdited(); flash(`${r.name} added to your plan.`); render();
};
ACT.startday = el => {
  const day = S.plan && S.plan.days[+el.dataset.i]; if (!day) return;
  if (S.active) return flash('Finish or discard the workout in progress first.');
  S.active = { id: uid8(), startedAt: Date.now(), dayIdx: +el.dataset.i, name: day.name, items: day.items.map(it => makeActiveItem(it, S.profile)) };
  S.ui.finish = null; S.ui.rest = null;
  location.hash = 'train';
  persist.active(); render();
};
CHG.setw = el => { const s = S.active.items[+el.dataset.i].sets[+el.dataset.j]; s.w = Math.max(0, num(el.value)); persist.active();
  if (+el.dataset.j === 0) { const h = $('#ph-' + el.dataset.i); if (h) h.textContent = platesHint(S.active.items[+el.dataset.i], S.profile); } };
CHG.setr = el => { S.active.items[+el.dataset.i].sets[+el.dataset.j].r = Math.max(0, Math.round(num(el.value))); persist.active(); };
ACT.toggleset = el => {
  const it = S.active.items[+el.dataset.i], s = it.sets[+el.dataset.j];
  s.done = !s.done;
  S.ui.rest = s.done && it.rest ? { end: Date.now() + it.rest * 1000, total: it.rest } : S.ui.rest;
  persist.active(); render();
};
ACT.demopause = el => Demo.toggle(el);
ACT.demotoggle = () => { S.ui.noDemo = !S.ui.noDemo; render(); };
ACT.jump = el => { const t = document.getElementById('ex-' + el.dataset.i); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
ACT.addset = el => { const it = S.active.items[+el.dataset.i]; const l = it.sets[it.sets.length - 1] || { w: 0, r: it.lo }; it.sets.push({ w: l.w, r: l.r, done: false }); persist.active(); render(); };
ACT.dropset = el => { const it = S.active.items[+el.dataset.i]; if (it.sets.length > 1) it.sets.pop(); persist.active(); render(); };
ACT.dropex = el => { S.active.items.splice(+el.dataset.i, 1); persist.active(); render(); };
CHG.swap = el => {
  if (!el.value) return;
  const it = S.active.items[+el.dataset.i], ex = Logic.exById(el.value);
  it.exId = ex.id;
  const w = Logic.suggestLoad(ex, S.profile);
  it.sets.forEach(s => { s.w = w; s.done = false; });
  persist.active(); render();
};
CHG.addex = el => {
  if (!el.value) return;
  const ex = Logic.exById(el.value), def = SLOTS[ex.slot];
  const lo = ex.lo || def.lo, hi = ex.hi || def.hi, w = Logic.suggestLoad(ex, S.profile);
  S.active.items.push({ exId: ex.id, rest: def.comp ? 90 : 60, lo, hi, sets: Array.from({ length: 3 }, () => ({ w, r: lo, done: false })) });
  persist.active(); render();
};
ACT.openfinish = () => {
  const min = Math.max(5, Math.round((Date.now() - S.active.startedAt) / 60000));
  S.ui.finish = { min, effort: Logic.defaultEffort(S.profile.goal) }; render();
};
ACT.cancelfinish = () => { S.ui.finish = null; render(); };
const finUpdate = () => {
  const f = S.ui.finish; if (!f) return;
  f.min = Math.max(1, Math.round(num($('#fmin').value, f.min))); f.effort = $('#feffort').value;
  $('#kc').textContent = Logic.burn(S.profile.weightKg, f.min, effortOf(f.effort));
};
INP.fin = finUpdate; CHG.fin = finUpdate;
ACT.discard = () => {
  S.ui.confirmDiscard ? (() => { wasRemoved('active'); S.active = null; S.ui.rest = null; S.ui.confirmDiscard = false; removeDoc(DB.refs.active); render(); })() : (S.ui.confirmDiscard = true, flash('Tap Discard again to delete this workout.'), setTimeout(() => { S.ui.confirmDiscard = false; }, 4000));
};
ACT.savework = () => {
  const a = S.active, P = S.profile, f = S.ui.finish;
  const exercises = a.items.map(it => ({ exId: it.exId, name: exName(it.exId), sets: it.sets.filter(s => s.done).map(s => ({ w: s.w, r: s.r })) })).filter(e => e.sets.length);
  if (!exercises.length) return flash('Tick at least one set before saving.');
  const volume = exercises.reduce((s, e) => s + e.sets.reduce((q, x) => q + (x.w || 0) * (x.r || 0), 0), 0);
  const doc = { ts: Date.now(), date: Logic.dateKey(new Date(a.startedAt)), type: 'strength', name: a.name, dayIdx: a.dayIdx, routineId: a.routineId || null, minutes: f.min, effort: f.effort, kcal: Logic.burn(P.weightKg, f.min, effortOf(f.effort)), exercises, volume: Math.round(volume) };
  const id = 'w' + uid8();
  S.workouts.unshift({ id, ...doc });
  saveDoc(DB.refs.workouts && DB.refs.workouts.doc(id), doc);
  wasRemoved('active'); S.active = null; S.ui.finish = null; S.ui.rest = null;
  removeDoc(DB.refs.active);
  flash(`Saved. About ${doc.kcal} kcal burned.`);
  render();
};
ACT.logcardio = () => {
  const c = CARDIO.find(x => x.id === $('#cact').value), min = Math.round(num($('#cmin').value));
  if (!c || min < 1) return flash('Enter the minutes you trained.');
  const doc = { ts: Date.now(), date: today(), type: 'cardio', name: c.name, minutes: min, met: c.met, kcal: Logic.burn(S.profile.weightKg, min, c.met) };
  const id = 'w' + uid8();
  S.workouts.unshift({ id, ...doc });
  saveDoc(DB.refs.workouts && DB.refs.workouts.doc(id), doc);
  flash(`${c.name}: about ${doc.kcal} kcal.`);
  render();
};
ACT.delwork = el => {
  const id = el.dataset.id;
  S.workouts = S.workouts.filter(w => w.id !== id);
  removeDoc(DB.refs.workouts && DB.refs.workouts.doc(id));
  render();
};
