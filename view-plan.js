/* Plan: suggested routine, fully editable. */
function exerciseSelect(P, current, attrs) {
  const list = availableExercises(P);
  if (current && !list.some(e => e.id === current)) { const c = Logic.exById(current); if (c) list.push(c); }
  const slots = [...new Set(list.map(e => e.slot))];
  const labels = { hpush: 'Chest and push', vpush: 'Shoulders', chest_acc: 'Chest accessory', lateral: 'Side delts', rear: 'Rear delts', tricep: 'Triceps', hpull: 'Rows', vpull: 'Pulldowns and pull-ups', bicep: 'Biceps', squat: 'Squats', hinge: 'Hinge and deadlifts', lunge: 'Lunges and single leg', glute: 'Glutes', calf: 'Calves', core: 'Core', finisher: 'Conditioning' };
  return `<select ${attrs}>${current ? '' : '<option value="">Add an exercise</option>'}${slots.map(s => `<optgroup label="${labels[s] || s}">${list.filter(e => e.slot === s).map(e => `<option value="${e.id}" ${e.id === current ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;
}

VIEWS.plan = () => {
  const P = S.profile, plan = S.plan;
  const goalLabel = { lose: 'Lose fat', build: 'Build muscle', maintain: 'Maintain' }[P.goal];
  const effort = effortOf(Logic.defaultEffort(P.goal));
  if (!plan || !plan.days.length) {
    return `<div class="head"><div><h3>${esc(goalLabel)}</h3><h1>Plan</h1></div></div>
      <section class="card"><p>No plan yet. Build one from your goal, equipment and weights.</p><div class="row"><button class="btn primary" data-act="rebuild">Build my plan</button></div></section>`;
  }
  const open = S.ui.openDay;
  const sched = plan.schedule;
  const favs = favsOf(P);
  const opts = v => `<option value="rest" ${v == null ? 'selected' : ''}>Rest</option>
      <optgroup label="Your plan">${plan.days.map((d, i) => `<option value="d:${i}" ${v === i ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</optgroup>
      ${favs.length ? `<optgroup label="Favourite routines">${favs.map(id => `<option value="r:${esc(id)}">${esc(Routines.byId(id).name)}</option>`).join('')}</optgroup>` : ''}`;
  const weekCard = sched ? `<section class="card" aria-label="Weekly schedule"><div class="row between"><h2>Your week</h2><span class="pill">${sched.filter(x => x != null).length} training days</span></div>
      <p class="small mute">Choose what you do on each day. Pick a favourite routine and it is added to your plan.</p>
      <div class="sched">${DOW_LONG.map((n, i) => `<label class="srow"><span>${n}</span><select data-chg="sched" data-d="${i}" aria-label="${n}">${opts(sched[i])}</select></label>`).join('')}</div>
      <div class="row"><button class="btn sm ghost" data-act="suggestweek">Suggest a week for me</button><button class="btn sm ghost" data-act="clearweek">Back to automatic order</button></div></section>`
    : `<section class="card" aria-label="Weekly schedule"><h2>Your week</h2>
      <p class="small mute">Right now the app offers the next session in order, whenever you train. You can also fix which workout falls on which day.</p>
      <div class="row"><button class="btn primary sm" data-act="suggestweek">Suggest a week for me</button><button class="btn sm" data-act="ownweek">Set my own days</button></div></section>`;
  const days = plan.days.map((d, di) => {
    const min = Logic.dayMinutes(d);
    const tile = hero({ idx: di, day: d, sm: true, tag: open === di ? 'Editing' : 'Workout', title: d.name,
      meta: `<span id="dm-${di}">${d.items.length} ex &middot; ${min} min &middot; ${Logic.burn(P.weightKg, min, effort)} kcal</span>`,
      btns: `<button class="btn primary" data-act="openday" data-d="${di}" aria-expanded="${open === di}">${open === di ? 'Close' : 'Edit day'}</button>` });
    const body = open === di ? `<section class="card span" aria-label="Edit ${esc(d.name)}">
      <label class="f"><span>Day name</span><input type="text" value="${esc(d.name)}" data-chg="dayname" data-d="${di}" maxlength="40"></label>
      ${d.items.map((it, ii) => {
        const ex = Logic.exById(it.exId) || { kind: 'bw' };
        const loadable = ['bar', 'db', 'single'].includes(ex.kind);
        const timed = Logic.isTimed(ex);
        return `<div class="item">
          ${exerciseSelect(P, it.exId, `data-chg="planex" data-d="${di}" data-i="${ii}" aria-label="Exercise ${ii + 1}"`)}
          <div class="mini">
            <label>Sets<input type="number" inputmode="numeric" min="1" max="10" value="${it.sets}" data-chg="planf" data-d="${di}" data-i="${ii}" data-k="sets"></label>
            <label>${timed ? 'Min s' : 'Min reps'}<input type="number" inputmode="numeric" min="1" value="${it.lo}" data-chg="planf" data-d="${di}" data-i="${ii}" data-k="lo"></label>
            <label>${timed ? 'Max s' : 'Max reps'}<input type="number" inputmode="numeric" min="1" value="${it.hi}" data-chg="planf" data-d="${di}" data-i="${ii}" data-k="hi"></label>
            <label>Rest (s)<input type="number" inputmode="numeric" min="0" step="15" value="${it.rest}" data-chg="planf" data-d="${di}" data-i="${ii}" data-k="rest"></label>
          </div>
          <div class="row">
            ${loadable ? `<label class="f" style="width:140px"><span>Start kg${ex.kind === 'db' ? ' per hand' : ''}</span><input type="number" inputmode="decimal" step="0.5" min="0" value="${it.kg || 0}" data-chg="planf" data-d="${di}" data-i="${ii}" data-k="kg"></label>` : ''}
            <button class="btn sm ghost" data-act="planmove" data-d="${di}" data-i="${ii}" data-n="-1" ${ii === 0 ? 'disabled' : ''} aria-label="Move up">&uarr;</button>
            <button class="btn sm ghost" data-act="planmove" data-d="${di}" data-i="${ii}" data-n="1" ${ii === d.items.length - 1 ? 'disabled' : ''} aria-label="Move down">&darr;</button>
            <button class="btn sm ghost danger" data-act="plandrop" data-d="${di}" data-i="${ii}">Remove</button>
          </div></div>`;
      }).join('')}
      <div class="row">${exerciseSelect(P, '', `data-chg="planadd" data-d="${di}" aria-label="Add exercise to ${esc(d.name)}"`)}</div>
      <div class="row"><button class="btn sm ghost danger" data-act="dayremove" data-d="${di}">Delete this day</button></div></section>` : '';
    return tile + body;
  }).join('');
  const notes = (plan.notes || []).map(n => `<div class="note">${esc(n)}</div>`).join('');
  return `
  <div class="head"><div><h3>${esc(goalLabel)} &middot; ${plan.days.length} days</h3><h1>Plan</h1></div></div>
  ${plan.source === 'custom' ? '<div class="note">You have edited this plan.</div>' : ''}${notes}
  ${weekCard}
  <h2 class="sec">Workouts in your plan</h2>
  <div class="tiles">${days}</div>
  <div class="row"><button class="btn" data-act="addday">Add a day</button>
    ${S.ui.confirmRebuild ? '<button class="btn primary" data-act="rebuild">Replace with a new suggestion</button><button class="btn ghost" data-act="cancelrebuild">Keep mine</button>' : '<button class="btn ghost" data-act="askrebuild">Suggest a new plan</button>'}</div>
  <p class="small mute">Starting weights come from your body weight and the plates and dumbbells you listed. Progress them in the Train tab, which suggests the next weight once you reach the top of the rep range.</p>`;
};

const planEdited = () => { S.plan.source = 'custom'; persist.plan(); };
const refreshDay = di => {
  const d = S.plan.days[di], el = $('#dm-' + di); if (!el) return;
  const min = Logic.dayMinutes(d);
  el.innerHTML = `${d.items.length} ex &middot; ${min} min &middot; ${Logic.burn(S.profile.weightKg, min, effortOf(Logic.defaultEffort(S.profile.goal)))} kcal`;
};

ACT.openday = el => { const d = +el.dataset.d; S.ui.openDay = S.ui.openDay === d ? -1 : d; render(); };
CHG.dayname = el => { S.plan.days[+el.dataset.d].name = el.value.trim().slice(0, 40) || 'Workout'; planEdited(); };
CHG.planf = el => {
  const it = S.plan.days[+el.dataset.d].items[+el.dataset.i], k = el.dataset.k;
  it[k] = k === 'kg' ? Math.max(0, num(el.value)) : Math.max(k === 'rest' ? 0 : 1, Math.round(num(el.value, 1)));
  if (it.hi < it.lo) it.hi = it.lo;
  planEdited(); refreshDay(+el.dataset.d);
};
CHG.planex = el => {
  const it = S.plan.days[+el.dataset.d].items[+el.dataset.i], ex = Logic.exById(el.value); if (!ex) return;
  const def = SLOTS[ex.slot];
  Object.assign(it, { exId: ex.id, lo: ex.lo || def.lo, hi: ex.hi || def.hi, kg: Logic.suggestLoad(ex, S.profile) });
  planEdited(); render();
};
CHG.planadd = el => {
  const ex = Logic.exById(el.value); if (!ex) return;
  const def = SLOTS[ex.slot];
  S.plan.days[+el.dataset.d].items.push({ exId: ex.id, sets: def.sets, lo: ex.lo || def.lo, hi: ex.hi || def.hi, rest: def.comp ? 90 : 60, kg: Logic.suggestLoad(ex, S.profile) });
  planEdited(); render();
};
ACT.planmove = el => {
  const items = S.plan.days[+el.dataset.d].items, i = +el.dataset.i, j = i + +el.dataset.n;
  if (j < 0 || j >= items.length) return;
  [items[i], items[j]] = [items[j], items[i]]; planEdited(); render();
};
ACT.plandrop = el => { S.plan.days[+el.dataset.d].items.splice(+el.dataset.i, 1); planEdited(); render(); };
ACT.dayremove = el => { if (S.plan.days.length <= 1) return flash('A plan needs at least one day.'); const rm = +el.dataset.d; S.plan.days.splice(rm, 1); if (S.plan.schedule) S.plan.schedule = S.plan.schedule.map(v => (v == null || v === rm ? null : v > rm ? v - 1 : v)); S.ui.openDay = -1; planEdited(); render(); };
ACT.addday = () => { S.plan.days.push({ name: `Day ${S.plan.days.length + 1}`, items: [] }); S.ui.openDay = S.plan.days.length - 1; planEdited(); render(); };
ACT.askrebuild = () => { S.ui.confirmRebuild = true; render(); };
ACT.cancelrebuild = () => { S.ui.confirmRebuild = false; render(); };
ACT.rebuild = () => {
  S.plan = Logic.buildPlan(S.profile);
  S.ui.confirmRebuild = false; S.ui.openDay = 0;
  persist.plan(true);
  flash('New plan built from your profile.');
  location.hash = 'plan'; render();
};

CHG.sched = el => {
  const dow = +el.dataset.d, v = el.value;
  if (!S.plan.schedule) S.plan.schedule = Array(7).fill(null);
  if (v === 'rest') S.plan.schedule[dow] = null;
  else if (v.startsWith('d:')) S.plan.schedule[dow] = +v.slice(2);
  else if (v.startsWith('r:')) {
    const r = Routines.byId(v.slice(2)); if (!r) return;
    let i = S.plan.days.findIndex(d => d.routineId === r.id);
    if (i < 0) { S.plan.days.push({ name: r.name, routineId: r.id, items: Routines.resolve(r, S.profile).items }); i = S.plan.days.length - 1; }
    S.plan.schedule[dow] = i;
  }
  planEdited(); render();
};
ACT.suggestweek = () => { S.plan.schedule = Logic.suggestSchedule(S.profile.daysPerWeek, S.plan.days.length); planEdited(); flash('Week set. Change any day below.'); render(); };
ACT.ownweek = () => { S.plan.schedule = Array(7).fill(null); planEdited(); render(); };
ACT.clearweek = () => { S.plan.schedule = null; planEdited(); flash('Back to automatic order.'); render(); };
