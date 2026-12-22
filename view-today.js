/* Today: next workout, calories left, week, body weight. */
function weekStrip() {
  const t = today();
  const dow = (new Date().getDay() + 6) % 7;
  const start = Logic.addDays(t, -dow);
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  let hits = 0;
  const cells = names.map((n, i) => {
    const k = Logic.addDays(start, i);
    const hit = S.workouts.some(w => w.date === k);
    if (hit) hits++;
    const planned = S.plan && S.plan.schedule && S.plan.schedule[i] != null;
    return `<div>${n}<b class="${hit ? 'hit' : planned ? 'plan' : ''} ${k === t ? 'now' : ''}">${Number(k.slice(8))}</b></div>`;
  }).join('');
  return { html: `<div class="week" aria-label="This week">${cells}</div>`, hits };
}

VIEWS.today = () => {
  const P = S.profile, T = Logic.targets(P), t = today();
  const tot = dayTotals(S.food[t]);
  const burned = burnOn(t);
  const budget = T.kcal + (P.eatBack ? burned : 0);
  const left = Math.round(budget - tot.kcal);
  const wk = weekStrip();
  const plan = S.plan, tp = todayPlan();
  const nextDay = tp && plan.days[tp.idx];
  const latest = S.weights[0];
  const prev = S.weights.find(w => w.date <= Logic.addDays(t, -28));
  const delta = latest && prev ? Logic.round(latest.kg - prev.kg, 1) : null;
  const trainedToday = S.workouts.filter(w => w.date === t);
  const eff = effortOf(Logic.defaultEffort(P.goal));
  const target = plan && plan.schedule ? plan.schedule.filter(x => x != null).length : P.daysPerWeek;
  const first = (P.name || '').trim().split(/\s+/)[0];

  let card;
  if (S.active) {
    const all = S.active.items.reduce((s, it) => s + it.sets.length, 0), done = S.active.items.reduce((s, it) => s + it.sets.filter(x => x.done).length, 0);
    card = hero({ idx: Math.max(0, S.active.dayIdx || 0), day: { items: S.active.items }, tag: 'In progress', title: S.active.name, meta: `<span>${done} of ${all} sets done</span>`, btns: '<a class="btn primary" href="#train">Resume workout</a>', aria: 'Workout in progress' });
  } else if (nextDay && tp.rest) {
    const nk = tp.nextKey;
    card = hero({ idx: tp.idx, day: nextDay, tag: 'Rest day', title: 'Rest and recover', meta: nk ? `<span>Next: ${DOW_LONG[dowOf(nk)]}, ${esc(nextDay.name)}</span>` : '<span>No training days set</span>',
      btns: `<button class="btn" data-act="startday" data-i="${tp.idx}">Train anyway</button>`, aria: 'Rest day' });
  } else if (nextDay) {
    const min = Logic.dayMinutes(nextDay);
    card = hero({ idx: tp.idx, day: nextDay, tag: tp.done ? 'Done today' : trainedToday.length ? 'Next session' : tp.scheduled ? 'Today' : 'Up next', title: nextDay.name, meta: metaOf(Logic.burn(P.weightKg, min, eff), min, `${nextDay.items.length} exercises`),
      btns: `<button class="btn primary" data-act="startday" data-i="${tp.idx}">${tp.done ? 'Train again' : 'Start workout'}</button>`, aria: 'Next workout' });
  } else {
    card = `<section class="card"><h2>No plan yet</h2><p class="mute">Build one from your goal and equipment.</p><div class="row"><a class="btn primary" href="#plan">Open plan</a></div></section>`;
  }
  const done = trainedToday.length
    ? `<p class="small mute" style="padding:0 4px">Logged today: ${trainedToday.map(w => `${esc(w.name)} (${w.minutes} min, ${w.kcal} kcal)`).join(', ')}</p>` : '';
  const macro = (label, v, tg, cls) => `<div class="macro"><div class="row between"><span>${label}</span><span class="mute num">${Math.round(v)} / ${tg} g</span></div>${bar(v, tg, cls)}</div>`;

  return `
  <div class="head"><div><h3>${esc(dayLabel(t))}</h3><h1>${first ? 'Hi, ' + esc(first) : 'Today'}</h1></div></div>
  <div class="cols">
    <div>
      <section class="card" aria-label="Calories">
        <div class="row between"><h2>Calories</h2><a class="pill cyan" href="#food">Log food</a></div>
        <div class="row" style="flex-wrap:nowrap;gap:18px">
          ${ring(Math.round(tot.kcal), budget, Math.abs(left).toLocaleString('en-IN'), left >= 0 ? 'kcal left' : 'over target')}
          <div style="display:grid;gap:4px;min-width:0"><p class="num"><b>${Math.round(tot.kcal).toLocaleString('en-IN')}</b> eaten</p><p class="mute num">${budget.toLocaleString('en-IN')} target</p>${burned ? `<p class="mute small num">${burned} kcal burned</p>` : ''}</div>
        </div>
        <div class="grid2">${macro('Protein', tot.p, T.protein, 'p')}${macro('Carbs', tot.c, T.carbs, 'c')}${macro('Fat', tot.f, T.fat, 'f')}${macro('Fibre', tot.fi, T.fiber, 'fi')}</div>
      </section>
      ${card}${done}
    </div>
    <div>
      <a class="card weekcard" href="#week" aria-label="This week, see each day">
        <div class="row between"><div><h3>This week</h3><h2>${wk.hits} of ${target} sessions</h2></div><span class="pill">Each day &rsaquo;</span></div>
        ${wk.html}
      </a>
      <section class="card" aria-label="Body weight">
        <div class="row between"><div><h3>Body weight</h3><div class="big" style="font-size:40px">${latest ? fmt(latest.kg) : fmt(P.weightKg)}<span class="mute" style="font-size:18px"> kg</span></div></div>
          ${delta !== null ? `<span class="pill">${delta > 0 ? '+' : ''}${delta} kg in 4 weeks</span>` : ''}</div>
        <div class="row" style="flex-wrap:nowrap;align-items:end"><label class="f" style="flex:1"><span>Today's weight (kg)</span><input id="wlog" type="number" inputmode="decimal" step="0.1" placeholder="${fmt(P.weightKg)}"></label>
          <button class="btn primary" data-act="logweight">Save</button></div>
      </section>
    </div>
  </div>`;
};

ACT.logweight = () => {
  const v = num($('#wlog') && $('#wlog').value);
  if (v < 30 || v > 250) return flash('Enter a weight between 30 and 250 kg.');
  const t = today();
  const doc = { date: t, kg: Logic.round(v, 1) };
  S.weights = [{ id: t, ...doc }, ...S.weights.filter(w => w.id !== t)].sort((a, b) => (a.date < b.date ? 1 : -1));
  saveDoc(DB.refs.weights && DB.refs.weights.doc(t), doc);
  S.profile = { ...S.profile, weightKg: doc.kg };
  persist.profile();
  flash('Weight saved. Targets updated.');
  render();
};
