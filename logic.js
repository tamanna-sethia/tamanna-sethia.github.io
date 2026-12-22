/* Pure calculations: targets, loads, plan building, calories. No DOM access. */
const Logic = (() => {
  const round = (n, d = 0) => { const m = 10 ** d; return Math.round(n * m) / m; };
  const pad = n => String(n).padStart(2, '0');
  const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dateKey(new Date(y, m - 1, d + n)); };

  const ACTIVITY = { seated: 1.3, light: 1.45, active: 1.6 };
  const EXPERIENCE = { beginner: 0.7, intermediate: 1, advanced: 1.25 };
  const EFFORT_MET = { light: 3.5, moderate: 5, hard: 6 };
  const GOAL_ADJUST = { lose: -450, build: 250, maintain: 0 };
  const GOAL_PROTEIN = { lose: 2.0, build: 1.8, maintain: 1.6 };

  const defaultEffort = goal => (goal === 'lose' ? 'hard' : 'moderate');

  function bmr(p) {
    const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
    return base + (p.sex === 'male' ? 5 : p.sex === 'female' ? -161 : -78);
  }

  function burn(weightKg, minutes, met) { return Math.round(met * weightKg * minutes / 60); }

  /* Daily targets from the profile. Planned training is averaged over the week. */
  function targets(p) {
    const met = EFFORT_MET[defaultEffort(p.goal)];
    const weekly = p.daysPerWeek * burn(p.weightKg, p.sessionMin, met);
    const maintenance = bmr(p) * (ACTIVITY[p.activity] || 1.3) + weekly / 7;
    const kcal = Math.max(1200, Math.round((maintenance + (GOAL_ADJUST[p.goal] || 0)) / 10) * 10);
    const protein = Math.round(p.weightKg * (GOAL_PROTEIN[p.goal] || 1.6));
    const fat = Math.round(kcal * 0.25 / 9);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    const fiber = Math.round(kcal / 1000 * 14);
    const auto = { kcal, protein, carbs, fat, fiber, maintenance: Math.round(maintenance) };
    return p.customTargets && p.targets ? { ...auto, ...p.targets } : auto;
  }

  /* ---------- loads ---------- */
  function barLoads(p) {
    let sums = new Set([0]);
    for (const pl of p.plates || []) {
      const n = Math.floor((pl.count || 0) / 2);
      const next = new Set(sums);
      for (const s of sums) for (let i = 1; i <= n; i++) next.add(round(s + i * pl.kg, 2));
      sums = next;
    }
    return [...sums].map(s => round((p.barKg || 0) + 2 * s, 2)).sort((a, b) => a - b);
  }
  const dumbbellLoads = p => [...new Set((p.dumbbells || []).filter(n => n > 0))].sort((a, b) => a - b);

  function nearest(list, target) {
    if (!list.length) return 0;
    let best = list[0];
    for (const v of list) if (Math.abs(v - target) < Math.abs(best - target) - 1e-9) best = v;
    return best;
  }
  const nextLoad = (list, w) => list.find(v => v > w + 1e-9) ?? w;

  function loadsFor(ex, p) {
    if (ex.kind === 'bar') return barLoads(p);
    if (ex.kind === 'db' || ex.kind === 'single') return dumbbellLoads(p);
    return [];
  }

  function suggestLoad(ex, p) {
    if (!ex.ratio) return 0;
    const list = loadsFor(ex, p);
    if (!list.length) return 0;
    return nearest(list, ex.ratio * p.weightKg * (EXPERIENCE[p.experience] || 1));
  }

  /* Which plates go on each side of the bar for a total weight. Greedy, heaviest first. */
  function platesFor(total, p) {
    let side = (total - (p.barKg || 0)) / 2;
    if (side < -1e-9) return null;
    const out = [];
    for (const pl of [...(p.plates || [])].sort((a, b) => b.kg - a.kg)) {
      let n = Math.floor((pl.count || 0) / 2);
      while (n > 0 && side >= pl.kg - 1e-9) { out.push(pl.kg); side = round(side - pl.kg, 2); n--; }
    }
    return Math.abs(side) < 1e-6 ? out : null;
  }

  /* ---------- plan ---------- */
  const exById = id => EXERCISES.find(e => e.id === id);
  const isTimed = ex => ex.kind === 'time';

  function itemMinutes(it) {
    const ex = exById(it.exId);
    const work = ex && isTimed(ex) ? it.hi : 40;
    return it.sets * (work + it.rest) / 60;
  }
  const dayMinutes = day => Math.round(5 + day.items.reduce((s, it) => s + itemMinutes(it), 0));

  function buildPlan(p) {
    const have = new Set(p.equipment || []);
    const avail = ex => ex.req.every(r => have.has(r));
    const days = Math.min(6, Math.max(3, p.daysPerWeek || 4));
    const focus = new Set(p.focus || []);
    const lose = p.goal === 'lose';
    const out = [];
    for (const t of TEMPLATES[days]) {
      const used = new Set();
      let items = [];
      for (const slot of [...t.slots, ...(lose ? ['finisher'] : [])]) {
        const def = SLOTS[slot];
        const options = EXERCISES.filter(e => e.slot === slot && avail(e) && !used.has(e.id));
        if (!options.length) continue;
        const ex = options[Math.min(t.v, options.length - 1)] || options[0];
        used.add(ex.id);
        const lo = ex.lo || def.lo + (lose && !isTimed(ex) ? 2 : 0);
        const hi = ex.hi || def.hi + (lose && !isTimed(ex) ? 3 : 0);
        let sets = def.sets + (focus.has(def.muscle) && slot !== 'finisher' ? 1 : 0);
        sets = Math.min(5, sets);
        const rest = def.comp ? (lose ? 75 : 120) : (lose ? 45 : 75);
        items.push({ exId: ex.id, sets, lo, hi, rest, kg: suggestLoad(ex, p), slot });
      }
      const budget = (p.sessionMin || 50) + 3;
      const minutes = () => 5 + items.reduce((s, it) => s + itemMinutes(it), 0);
      while (minutes() > budget && items.filter(i => i.slot !== 'finisher').length > 4) {
        let idx = -1;
        items.forEach((it, i) => { if (it.slot !== 'finisher') idx = i; });
        items.splice(idx, 1);
      }
      out.push({ name: t.name, items: items.map(({ slot, ...rest }) => rest) });
    }
    const notes = [];
    if (have.has('barbell') && !have.has('rack')) notes.push('Without a squat rack, leg days use goblet squats and lunges. A rack unlocks barbell squats.');
    if (!have.has('pullup') && !have.has('bands')) notes.push('There is no pull-up bar or band, so vertical pulling uses dumbbell pullovers.');
    if (lose) notes.push('Add two or three 25 to 30 minute brisk walks or easy rides on rest days.');
    return { days: out, notes, source: 'suggested', schedule: null, builtAt: Date.now() };
  }

  /* A week laid out Monday to Sunday: which plan day falls on which weekday, null for rest. */
  const SPREAD = { 1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
  function suggestSchedule(trainDays, nDays) {
    const out = Array(7).fill(null);
    (SPREAD[Math.max(1, Math.min(7, trainDays))] || SPREAD[4]).forEach((dow, i) => { out[dow] = i % Math.max(1, nDays); });
    return out;
  }

  /* Double progression: all sets at the top of the range means the next load up. */
  function progressWeight(ex, p, lastSets, hi) {
    const done = (lastSets || []).filter(s => s && s.r > 0);
    if (!done.length) return null;
    const w = Math.max(...done.map(s => s.w || 0));
    const hitTop = done.every(s => s.r >= hi);
    if (hitTop && ex.ratio) return nextLoad(loadsFor(ex, p), w);
    return w;
  }

  /* Estimated one-rep max (Epley). Display only. */
  const e1rm = (w, r) => (r > 0 && w > 0 ? round(w * (1 + r / 30), 1) : 0);

  return { round, dateKey, addDays, bmr, burn, targets, barLoads, dumbbellLoads, nearest, nextLoad, loadsFor,
    suggestLoad, platesFor, buildPlan, dayMinutes, itemMinutes, progressWeight, e1rm, exById, isTimed, suggestSchedule,
    ACTIVITY, EXPERIENCE, EFFORT_MET, GOAL_ADJUST, defaultEffort };
})();

if (typeof module !== 'undefined') module.exports = Logic;
