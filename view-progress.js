/* Progress: body weight, calories, sessions, best lifts. All charts are plain SVG. */
function lineChart(points, unit) {
  const W = 640, H = 220, L = 44, R = 16, T = 14, B = 30;
  const ys = points.map(p => p.y);
  const lo = Math.floor(Math.min(...ys) - 1), hi = Math.ceil(Math.max(...ys) + 1);
  const x = i => L + (points.length === 1 ? (W - L - R) / 2 : (i / (points.length - 1)) * (W - L - R));
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const grid = [0, 1, 2, 3].map(g => { const v = lo + ((hi - lo) * g) / 3; return `<line class="gd" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${Logic.round(v, 1)}</text>`; }).join('');
  const pts = points.map((p, i) => `${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  const area = `${x(0).toFixed(1)},${H - B} ${pts} ${x(points.length - 1).toFixed(1)},${H - B}`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Body weight from ${esc(points[0].label)} to ${esc(last.label)}, now ${last.y} ${unit}">
    <defs><linearGradient id="cyanfade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7BE4F7" stop-opacity=".35"/><stop offset="1" stop-color="#7BE4F7" stop-opacity="0"/></linearGradient></defs>${grid}<polygon class="ar" points="${area}"/><polyline class="ln" points="${pts}"/>
    <circle class="dot" cx="${x(points.length - 1)}" cy="${y(last.y)}" r="5"/>
    <text x="${L}" y="${H - 8}">${esc(points[0].label)}</text><text x="${W - R}" y="${H - 8}" text-anchor="end">${esc(last.label)}</text></svg>`;
}

function barChart(items, target, unit, label) {
  const W = 640, H = 200, L = 44, R = 12, T = 14, B = 28;
  const max = Math.max(target || 0, ...items.map(i => i.v), 1) * 1.15;
  const bw = (W - L - R) / items.length;
  const y = v => T + (1 - v / max) * (H - T - B);
  const bars = items.map((it, i) => {
    const h = Math.max(0, (it.v / max) * (H - T - B));
    const over = target && it.v > target * 1.1;
    return `<rect class="bx ${over ? 'over' : ''}" x="${(L + i * bw + bw * 0.18).toFixed(1)}" y="${(H - B - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="3"/>
      <text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle">${esc(it.l)}</text>
      ${it.v ? `<text x="${(L + i * bw + bw / 2).toFixed(1)}" y="${(H - B - h - 5).toFixed(1)}" text-anchor="middle">${Math.round(it.v)}</text>` : ''}`;
  }).join('');
  const tg = target ? `<line class="tg" x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}"/><text x="${L - 6}" y="${y(target) + 4}" text-anchor="end">${Math.round(target)}</text>` : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${tg}${bars}</svg>`;
}

VIEWS.progress = () => {
  const P = S.profile, T = Logic.targets(P), t = today();
  const wpts = [...S.weights].sort((a, b) => (a.date > b.date ? 1 : -1)).slice(-60).map(w => ({ label: dayLabel(w.date), y: w.kg }));
  const weightCard = wpts.length >= 2
    ? `${lineChart(wpts, 'kg')}<p class="small mute">${wpts.length} weigh-ins. A steady trend over weeks matters more than any single day.</p>`
    : '<p class="empty">Log your weight on a few days to see the trend. Use the Today tab.</p>';

  const cal = Array.from({ length: 7 }, (_, i) => { const k = Logic.addDays(t, i - 6); return { l: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(k + 'T00:00:00').getDay()], v: dayTotals(S.food[k]).kcal }; });
  const logged = cal.filter(c => c.v > 0);
  const avg = logged.length ? Math.round(logged.reduce((s, c) => s + c.v, 0) / logged.length) : 0;
  const prot = (() => { const ds = Array.from({ length: 7 }, (_, i) => dayTotals(S.food[Logic.addDays(t, i - 6)]).p).filter(v => v > 0); return ds.length ? Math.round(ds.reduce((s, v) => s + v, 0) / ds.length) : 0; })();

  const dow = (new Date().getDay() + 6) % 7, wkStart = Logic.addDays(t, -dow);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const s = Logic.addDays(wkStart, (i - 7) * 7), e = Logic.addDays(s, 6);
    return { l: Number(s.slice(8)) + '/' + Number(s.slice(5, 7)), v: S.workouts.filter(w => w.date >= s && w.date <= e).length };
  });

  const best = new Map();
  S.workouts.filter(w => w.type === 'strength').forEach(w => (w.exercises || []).forEach(e => (e.sets || []).forEach(s => {
    const est = Logic.e1rm(s.w, s.r);
    const cur = best.get(e.exId);
    if (est > 0 && (!cur || est > cur.est)) best.set(e.exId, { est, w: s.w, r: s.r, date: w.date });
  })));
  const lifts = [...best.entries()].sort((a, b) => (a[1].date < b[1].date ? 1 : -1)).slice(0, 8)
    .map(([id, b]) => `<tr><td>${esc(exName(id))}</td><td class="num">${fmt(b.w)} kg x ${b.r}</td><td class="num">${fmt(b.est)} kg</td></tr>`).join('');

  return `
  <div class="head"><div><h3>Trends</h3><h1>Progress</h1></div></div>
  ${hero({ idx: 1, day: { name: '', items: [] }, tag: 'Last 7 days', title: `${weeks[weeks.length - 1].v} session${weeks[weeks.length - 1].v === 1 ? '' : 's'} this week`, meta: `<span>${avg ? avg + ' kcal average eaten' : 'No food logged yet'}</span>${wpts.length >= 2 ? `<span>Weight now ${wpts[wpts.length - 1].y} kg</span>` : ''}`, sm: true })}
  <section class="card"><h2>Body weight</h2>${weightCard}</section>
  <section class="card"><div class="row between"><h2>Calories, last 7 days</h2><span class="pill">${avg ? `avg ${avg} kcal` : 'no food logged'}</span></div>
    ${barChart(cal, T.kcal, 'kcal', 'Calories eaten each day for the last 7 days')}
    <p class="small mute">${prot ? `Average protein on logged days: ${prot} g against a ${T.protein} g target. ` : ''}The dashed line is your daily target of ${T.kcal} kcal.</p></section>
  <section class="card"><div class="row between"><h2>Sessions per week</h2><span class="pill">goal ${P.daysPerWeek}</span></div>
    ${barChart(weeks, P.daysPerWeek, 'sessions', 'Workouts per week for the last 8 weeks')}</section>
  <section class="card"><h2>Best lifts</h2>
    ${lifts ? `<table class="table"><thead><tr><th>Exercise</th><th>Best set</th><th>Est. max</th></tr></thead><tbody>${lifts}</tbody></table><p class="small mute">Estimated one-rep max uses a standard formula. Treat it as a guide, not a test.</p>` : '<p class="empty">Complete a few strength sessions to see your best sets.</p>'}</section>`;
};
