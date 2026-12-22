/* Food: daily log, targets, built-in Indian food list with search, manual entry. */
const MEALS = [['b', 'Breakfast'], ['l', 'Lunch'], ['s', 'Snacks'], ['d', 'Dinner']];
const defaultMeal = () => { const h = new Date().getHours(); return h < 11 ? 'b' : h < 15 ? 'l' : h < 19 ? 's' : 'd'; };

function updateFood(date, fn) {
  const day = clone(S.food[date] || { date, entries: [] });
  fn(day);
  S.food[date] = day;
  saveDoc(DB.refs.food && DB.refs.food.doc(date), day);
  render();
}

function recentFoods() {
  const seen = new Map();
  Object.values(S.food).sort((a, b) => (a.date < b.date ? 1 : -1)).forEach(d => (d.entries || []).forEach(e => { if (!seen.has(e.name.toLowerCase())) seen.set(e.name.toLowerCase(), e); }));
  return [...seen.values()].slice(0, 8);
}

/* ---------- food search ---------- */
const r1 = n => Math.round(n * 10) / 10;
function pickCard() {
  const pk = S.ui.pick; if (!pk) return '';
  const f = FOODS[pk.i]; if (!f) return '';
  const q = pk.q > 0 ? pk.q : 0;
  const meal = (MEALS.find(m => m[0] === (S.ui.meal || defaultMeal())) || MEALS[0])[1];
  return `<div class="pick" aria-label="Selected food">
    <div class="row between"><div><b>${esc(f.name)}</b><p class="small mute">1 serving = ${esc(f.serving)}</p></div><button class="btn sm ghost" data-act="pickclear" aria-label="Cancel">Cancel</button></div>
    <div class="row" style="align-items:end">
      <label class="f" style="max-width:150px"><span>Servings</span><input id="pickq" type="number" inputmode="decimal" min="0.25" max="20" step="0.25" value="${q}" data-inp="pickq"></label>
      <div class="chips">${[0.5, 1, 1.5, 2, 3].map(n => `<button type="button" class="chip" data-act="pickset" data-q="${n}" aria-pressed="${q === n}">${n}</button>`).join('')}</div>
    </div>
    <p class="num" id="picksum">${pickSummary(f, q)}</p>
    <div class="row"><button class="btn primary" data-act="pickadd">Add to ${esc(meal)}</button></div></div>`;
}
const pickSummary = (f, q) => `<b>${Math.round(f.kcal * q)} kcal</b> &middot; P ${r1(f.p * q)} g &middot; C ${r1(f.c * q)} g &middot; F ${r1(f.f * q)} g`;
function foodResults() {
  const list = searchFoods(S.ui.fq, S.ui.fg);
  const shown = list.slice(0, 40);
  if (!shown.length) return `<p class="small mute">Nothing found for &ldquo;${esc(S.ui.fq)}&rdquo;. Try another spelling, or use Add manually below.</p>`;
  const label = (S.ui.fq || '').trim() ? `${list.length} found` : (S.ui.fg || 'Popular');
  return `<p class="small mute">${esc(label)}</p><div class="list">${shown.map(f => `<button type="button" class="li fres" data-act="pickfood" data-i="${f.id}"><div class="row between" style="flex-wrap:nowrap"><div style="text-align:left"><b>${esc(f.name)}</b><p class="small mute">${esc(f.serving)} &middot; P ${r1(f.p)} g</p></div><span class="num"><b>${f.kcal}</b> <span class="mute small">kcal</span></span></div></button>`).join('')}</div>${list.length > shown.length ? '<p class="small mute">Showing the first 40. Type more letters to narrow it down.</p>' : ''}`;
}
const foodGroupChips = () => `<div class="chips" role="group" aria-label="Food groups">${FOOD_GROUPS.map(g => `<button type="button" class="chip" data-act="fgroup" data-g="${esc(g)}" aria-pressed="${S.ui.fg === g}">${esc(g)}</button>`).join('')}</div>`;

VIEWS.food = () => {
  const P = S.profile, T = Logic.targets(P), date = S.foodDate, isToday = date === today();
  const day = S.food[date], tot = dayTotals(day);
  const burned = burnOn(date), budget = T.kcal + (P.eatBack ? burned : 0);
  const left = Math.round(budget - tot.kcal);
  const meal = S.ui.meal || defaultMeal();
  const macro = (label, v, tg, cls) => `<div class="macro"><div class="row between"><span>${label}</span><span class="mute num">${Math.round(v)} / ${tg} g</span></div>${bar(v, tg, cls)}</div>`;
  const sections = MEALS.map(([id, label]) => {
    const es = ((day && day.entries) || []).filter(e => e.meal === id);
    const k = es.reduce((s, e) => s + num(e.kcal), 0);
    return `<section class="card" aria-label="${label}"><div class="row between"><h2>${label}</h2><span class="mute num">${Math.round(k)} kcal</span></div>
      ${es.length ? `<div class="list">${es.map(e => `<div class="li"><div class="row between"><div><b>${esc(e.name)}</b><p class="small mute">${esc(e.qty || '')} &middot; P ${Math.round(num(e.p))} &middot; C ${Math.round(num(e.c))} &middot; F ${Math.round(num(e.f))}</p></div>
        <div class="row"><span class="num"><b>${Math.round(num(e.kcal))}</b></span><button class="btn sm ghost danger" data-act="delfood" data-id="${esc(e.id)}" aria-label="Delete ${esc(e.name)}">Delete</button></div></div></div>`).join('')}</div>` : '<p class="empty">Nothing logged.</p>'}</section>`;
  }).join('');
  const recent = recentFoods();
  return `
  <div class="head"><div><h3>${isToday ? 'Today' : esc(dayLabel(date))}</h3><h1>Food</h1></div>
    <div class="row"><button class="btn sm" data-act="foodday" data-n="-1" aria-label="Previous day">Prev</button><button class="btn sm" data-act="foodday" data-n="1" ${isToday ? 'disabled' : ''} aria-label="Next day">Next</button></div></div>
  <section class="card" aria-label="Day summary">
    <div class="row" style="flex-wrap:nowrap;gap:18px">
      ${ring(Math.round(tot.kcal), budget, Math.abs(left).toLocaleString('en-IN'), left >= 0 ? 'kcal left' : 'over target')}
      <div style="display:grid;gap:4px"><p class="num"><b>${Math.round(tot.kcal).toLocaleString('en-IN')}</b> eaten</p><p class="mute num">${budget.toLocaleString('en-IN')} target</p>${burned ? `<p class="mute small num">${burned} kcal burned</p>` : ''}</div></div>
    <div class="grid2">${macro('Protein', tot.p, T.protein, 'p')}${macro('Carbs', tot.c, T.carbs, 'c')}${macro('Fat', tot.f, T.fat, 'f')}${macro('Fibre', tot.fi, T.fiber, 'fi')}</div>
  </section>
  <section class="card" aria-label="Add food"><h2>Add food</h2>
    <label class="f"><span>Meal</span><select id="meal" data-chg="meal">${MEALS.map(([id, l]) => `<option value="${id}" ${id === meal ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f"><span>Search foods</span><input id="foodq" type="search" autocomplete="off" placeholder="roti, dal, paneer, idli, banana" value="${esc(S.ui.fq || '')}" data-inp="foodq"></label>
    ${foodGroupChips()}
    ${pickCard()}
    <div id="foodres">${foodResults()}</div>
    ${recent.length ? `<div><p class="small mute" style="margin-bottom:6px">Add again</p><div class="chips">${recent.map(e => `<button class="chip" data-act="readd" data-name="${esc(e.name)}">${esc(e.name)} &middot; ${Math.round(num(e.kcal))}</button>`).join('')}</div></div>` : ''}
  </section>
  <section class="card" aria-label="Manual entry"><h2>Add manually</h2><p class="small mute">Not in the list? Enter the numbers from the packet or your own estimate.</p>
    <label class="f"><span>Food</span><input id="mname" type="text" placeholder="Paneer paratha"></label>
    <div class="mini">${[['mk', 'kcal'], ['mp', 'Protein'], ['mc', 'Carbs'], ['mf', 'Fat']].map(([id, l]) => `<label>${l}<input id="${id}" type="number" inputmode="decimal" min="0"></label>`).join('')}</div>
    <label class="f" style="max-width:160px"><span>Fibre (g)</span><input id="mfi" type="number" inputmode="decimal" min="0"></label>
    <div class="row"><button class="btn" data-act="manual">Add</button></div></section>
  ${sections}`;
};

/* ---------- actions ---------- */
INP.foodq = el => { S.ui.fq = el.value; if (el.value.trim()) S.ui.fg = null; const r = $('#foodres'); if (r) r.innerHTML = foodResults(); document.querySelectorAll('[data-act=fgroup]').forEach(b => b.setAttribute('aria-pressed', 'false')); };
INP.pickq = el => { const pk = S.ui.pick; if (!pk) return; pk.q = Math.max(0, num(el.value)); const f = FOODS[pk.i]; const o = $('#picksum'); if (o) o.innerHTML = pickSummary(f, pk.q); document.querySelectorAll('[data-act=pickset]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.q === pk.q))); };
ACT.fgroup = el => { S.ui.fg = S.ui.fg === el.dataset.g ? null : el.dataset.g; S.ui.fq = ''; render(); };
ACT.pickfood = el => { S.ui.pick = { i: +el.dataset.i, q: 1 }; S.ui.keepTop = false; render(); requestAnimationFrame(() => { const c = $('.pick'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); };
ACT.pickclear = () => { S.ui.pick = null; render(); };
ACT.pickset = el => { if (!S.ui.pick) return; S.ui.pick.q = +el.dataset.q; render(); };
ACT.pickadd = () => {
  const pk = S.ui.pick; if (!pk) return;
  const f = FOODS[pk.i], q = pk.q;
  if (!(q > 0)) return flash('Enter how many servings.');
  const qty = `${q === 1 ? '' : q + ' x '}${f.serving}`;
  updateFood(S.foodDate, d => d.entries.push({ id: uid8(), meal: S.ui.meal || defaultMeal(), name: f.name, qty, kcal: Math.round(f.kcal * q), p: r1(f.p * q), c: r1(f.c * q), f: r1(f.f * q), fi: r1(f.fi * q) }));
  S.ui.pick = null; flash('Added.');
};
CHG.meal = el => { S.ui.meal = el.value; if (S.ui.pick) render(); };
ACT.foodday = el => { const n = +el.dataset.n; const next = Logic.addDays(S.foodDate, n); if (next > today()) return; S.foodDate = next; render(); };

ACT.manual = () => {
  const name = $('#mname').value.trim(), kcal = num($('#mk').value);
  if (!name || kcal <= 0) return flash('Add a name and calories.');
  updateFood(S.foodDate, d => d.entries.push({ id: uid8(), meal: S.ui.meal || defaultMeal(), name: name.slice(0, 80), qty: '', kcal, p: num($('#mp').value), c: num($('#mc').value), f: num($('#mf').value), fi: num($('#mfi').value) }));
  flash('Added.');
};
ACT.delfood = el => updateFood(S.foodDate, d => { d.entries = d.entries.filter(e => e.id !== el.dataset.id); });
ACT.readd = el => {
  const src = recentFoods().find(e => e.name === el.dataset.name); if (!src) return;
  updateFood(S.foodDate, d => d.entries.push({ ...src, id: uid8(), meal: S.ui.meal || defaultMeal() }));
  flash('Added again.');
};
