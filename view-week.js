/* Week: each day of the week with what was planned, what was done, and what was eaten. */
VIEWS.week = () => {
  const P = S.profile, T = Logic.targets(P), t = today();
  const off = S.ui.weekOff || 0;
  const start = Logic.addDays(t, -dowOf(t) + off * 7);
  const days = Array.from({ length: 7 }, (_, i) => Logic.addDays(start, i));
  const plan = S.plan, sched = plan && plan.schedule;
  const range = `${dayLabel(days[0]).replace(/^\w+,? /, '')} to ${dayLabel(days[6]).replace(/^\w+,? /, '')}`;
  const wk = S.workouts.filter(w => w.date >= days[0] && w.date <= days[6]);
  const sessions = wk.length, mins = wk.reduce((s, w) => s + num(w.minutes), 0), kc = wk.reduce((s, w) => s + num(w.kcal), 0);
  const vol = wk.reduce((s, w) => s + num(w.volume), 0);
  const target = sched ? sched.filter(x => x != null).length : P.daysPerWeek;

  const cards = days.map((k, i) => {
    const done = S.workouts.filter(w => w.date === k);
    const idx = sched ? sched[i] : null;
    const planned = idx != null && plan.days[idx];
    const isToday = k === t, past = k < t;
    const hasStrength = done.some(w => w.type === 'strength');
    let state, cls = '';
    if (done.length) { state = 'Done'; cls = 'ok'; }
    else if (planned && isToday) { state = 'Today'; cls = 'now'; }
    else if (planned && past) { state = 'Missed'; cls = 'miss'; }
    else if (planned) state = 'Planned';
    else if (sched) state = 'Rest';
    else state = isToday ? 'Today' : past ? 'No session' : '';
    const food = S.food[k], tot = dayTotals(food), ate = food && (food.entries || []).length;
    const w = S.weights.find(x => x.date === k);
    const plannedLine = planned ? `<p class="small">${hasStrength ? 'Planned' : 'Planned'}: <b>${esc(planned.name)}</b> <span class="mute">&middot; ${Logic.dayMinutes(planned)} min &middot; ${planned.items.length} exercises</span></p>` : (sched ? '<p class="small mute">Rest day</p>' : '');
    const log = done.map(x => {
      const ex = (x.exercises || []);
      const sets = ex.reduce((s, e) => s + e.sets.length, 0);
      const head = `<div class="row between" style="flex-wrap:nowrap"><b>${esc(x.name)}</b><span class="small mute num">${x.minutes} min &middot; ${x.kcal} kcal</span></div>`;
      if (x.type !== 'strength') return `<div class="done">${head}</div>`;
      const lines = ex.map(e => `<li><span>${esc(e.name || exName(e.exId))}</span><span class="mute num">${e.sets.map(s => (s.w ? fmt(s.w) + ' x ' : '') + s.r).join(', ')}</span></li>`).join('');
      return `<div class="done">${head}<p class="small mute">${ex.length} exercises, ${sets} sets${x.volume ? `, ${Math.round(x.volume).toLocaleString('en-IN')} kg lifted` : ''}</p><ul class="exlist">${lines}</ul></div>`;
    }).join('');
    const eaten = ate ? `<p class="small">Eaten <b class="num">${Math.round(tot.kcal).toLocaleString('en-IN')}</b> of ${T.kcal.toLocaleString('en-IN')} kcal <span class="mute">&middot; P ${Math.round(tot.p)} g</span></p>` : (past || isToday ? '<p class="small mute">No food logged</p>' : '');
    const start = planned && (isToday || (!past && k === t)) && !S.active ? `<div class="row"><button class="btn primary sm" data-act="startday" data-i="${idx}">Start ${esc(planned.name)}</button></div>` : '';
    return `<section class="card dcard ${isToday ? 'today' : ''}" aria-label="${DOW_LONG[i]}">
      <div class="row between"><div><h3>${DOW_LONG[i]}</h3><h2>${esc(dayLabel(k).replace(/^\w+,? /, ''))}</h2></div>${state ? `<span class="pill ${cls}">${state}</span>` : ''}</div>
      ${plannedLine}${log}${eaten}${w ? `<p class="small">Weight <b class="num">${fmt(w.kg)} kg</b></p>` : ''}${start}</section>`;
  }).join('');

  return `
  <div class="head"><div><h3><a href="#today" class="back">&lsaquo; Today</a></h3><h1>${off === 0 ? 'This week' : off === -1 ? 'Last week' : off === 1 ? 'Next week' : 'Week'}</h1></div>
    <div class="row"><button class="btn sm" data-act="weekmove" data-n="-1" aria-label="Previous week">Prev</button><button class="btn sm" data-act="weekmove" data-n="1" ${off >= 1 ? 'disabled' : ''} aria-label="Next week">Next</button></div></div>
  <section class="card" aria-label="Week summary"><p class="small mute">${esc(range)}</p>
    <div class="stats"><div><b class="num">${sessions}<span class="mute"> / ${target}</span></b><span>Sessions</span></div><div><b class="num">${mins}</b><span>Minutes</span></div><div><b class="num">${kc}</b><span>kcal burned</span></div><div><b class="num">${vol ? Math.round(vol / 1000 * 10) / 10 : 0}</b><span>Tonnes lifted</span></div></div>
    ${sched ? '' : '<p class="small mute">No fixed weekly schedule yet. Set one in the Plan tab to see what is planned each day.</p>'}</section>
  <div class="dgrid">${cards}</div>`;
};
ACT.weekmove = el => { const n = (S.ui.weekOff || 0) + +el.dataset.n; if (n > 1) return; S.ui.weekOff = n; S.ui.keepTop = true; render(); };
