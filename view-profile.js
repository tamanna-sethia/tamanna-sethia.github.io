/* Profile and equipment. Doubles as onboarding when no profile exists yet. */
const EMPTY_PROFILE = {
  name: '', favs: [], heightCm: '', weightKg: '', age: '', sex: 'male', goal: 'build', experience: 'beginner', daysPerWeek: 4, sessionMin: 50,
  activity: 'light', focus: [], equipment: [], barKg: 20, plates: [], dumbbells: [], trackStrength: true, trackCardio: true,
  eatBack: false, customTargets: false, targets: null
};

VIEWS.profile = onboarding => {
  const P = S.ui.draft || (onboarding ? EMPTY_PROFILE : S.profile);
  if (!S.ui.eq) S.ui.eq = [...(P.equipment || [])];
  const T = onboarding || !S.profile ? null : Logic.targets(S.profile);
  const sel = (v, cur) => (v === cur ? 'selected' : '');
  const field = (id, label, val, extra = '') => `<label class="f"><span>${label}</span><input id="${id}" type="number" inputmode="decimal" value="${val === '' || val == null ? '' : val}" ${extra}></label>`;
  return `
  <div class="head"><div><h3>${onboarding ? 'Set up in two minutes' : 'Your details'}</h3><h1>${onboarding ? 'Welcome' : 'Profile'}</h1></div></div>
  ${onboarding ? '<div class="note">This builds a training plan and daily calorie targets from your body, goal and the equipment you own. Everything stays editable. The app is for adults and gives estimates, not medical advice.</div>' : ''}
  <section class="card"><h2>About you</h2>
    <label class="f"><span>Your name</span><input id="p-name" type="text" autocomplete="given-name" maxlength="30" placeholder="What should we call you?" value="${esc(P.name || '')}"></label>
    <div class="grid3">${field('p-h', 'Height (cm)', P.heightCm, 'min="120" max="230"')}${field('p-w', 'Weight (kg)', P.weightKg, 'min="30" max="250" step="0.1"')}${field('p-a', 'Age', P.age, 'min="18" max="90"')}</div>
    <div class="grid2">
      <label class="f"><span>Sex, for calorie maths</span><select id="p-sex"><option value="male" ${sel('male', P.sex)}>Male</option><option value="female" ${sel('female', P.sex)}>Female</option><option value="other" ${sel('other', P.sex)}>Prefer not to say</option></select></label>
      <label class="f"><span>Outside workouts, my day is</span><select id="p-act"><option value="seated" ${sel('seated', P.activity)}>Mostly seated</option><option value="light" ${sel('light', P.activity)}>Lightly active</option><option value="active" ${sel('active', P.activity)}>On my feet most of the day</option></select></label>
    </div></section>
  <section class="card"><h2>Goal</h2>
    <div class="grid2">
      <label class="f"><span>I want to</span><select id="p-goal"><option value="build" ${sel('build', P.goal)}>Build muscle</option><option value="lose" ${sel('lose', P.goal)}>Lose fat</option><option value="maintain" ${sel('maintain', P.goal)}>Maintain</option></select></label>
      <label class="f"><span>Days per week</span><select id="p-days">${[3, 4, 5, 6].map(n => `<option value="${n}" ${n === P.daysPerWeek ? 'selected' : ''}>${n} days</option>`).join('')}</select></label>
    </div>
    <div><p class="small mute" style="margin-bottom:6px;font-weight:600">Lifting experience</p><div style="display:grid;gap:2px" id="p-exp">
      ${[['beginner', 'Beginner or returning'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']].map(([v, l]) => `<label class="check"><input type="radio" name="exp" value="${v}" ${v === P.experience ? 'checked' : ''}>${l}</label>`).join('')}</div></div>
    <div><div class="row between"><p class="small mute" style="font-weight:600">Minutes per session</p><b class="num" id="p-min-out">${P.sessionMin} min</b></div>
      <input id="p-min" type="range" min="20" max="80" step="5" value="${P.sessionMin}" data-inp="dur" style="--fill:${(P.sessionMin - 20) / 60 * 100}%" aria-label="Minutes per session">
      <div class="ticks mute"><span>20</span><span>35</span><span>50</span><span>65</span><span>80</span></div></div>
    <div><p class="small mute" style="margin-bottom:6px">Give extra attention to</p><div class="chips" id="p-focus">${MUSCLES.map(m => `<button type="button" class="chip" data-act="focus" data-m="${m.id}" aria-pressed="${(P.focus || []).includes(m.id)}">${m.label}</button>`).join('')}</div></div>
  </section>
  <section class="card" aria-label="Equipment and weights"><h2>Equipment and weights</h2>
    <p class="small mute">Add what you own. Plans only use this, and starting weights snap to loads you can actually make.</p>
    ${S.ui.eq.length ? S.ui.eq.map(id => equipmentItem(id, P)).join('') : '<p class="small mute">Nothing added yet. With no equipment you get bodyweight workouts.</p>'}
    <label class="f"><span>Add equipment</span><select id="eq-add" data-chg="eqadd" aria-label="Add equipment"><option value="">Choose from the list</option>${EQUIPMENT.filter(e => !S.ui.eq.includes(e.id)).map(e => `<option value="${e.id}">${e.label}</option>`).join('')}</select></label></section>
  <section class="card"><h2>Tracking</h2>
    <label class="check"><input type="checkbox" id="p-tc" ${P.trackCardio !== false ? 'checked' : ''}>Show cardio and sport logging</label>
    <label class="check"><input type="checkbox" id="p-eat" ${P.eatBack ? 'checked' : ''}>Add workout calories to my daily food budget</label>
    ${T ? `<div class="note">Targets from your details: <b class="mono">${T.kcal} kcal</b>, ${T.protein} g protein, ${T.carbs} g carbs, ${T.fat} g fat. Estimated maintenance is about ${T.maintenance} kcal.</div>
    <label class="check"><input type="checkbox" id="p-ct" data-chg="ctoggle" ${P.customTargets ? 'checked' : ''}>Use my own targets</label>
    <div class="mini" ${P.customTargets ? '' : 'hidden'} id="ct-box">${[['kcal', 'kcal'], ['protein', 'Protein'], ['carbs', 'Carbs'], ['fat', 'Fat']].map(([k, l]) => `<label>${l}<input type="number" inputmode="decimal" id="ct-${k}" value="${(P.targets && P.targets[k]) || T[k]}"></label>`).join('')}</div>` : ''}
  </section>
  <div class="row"><button class="btn primary" data-act="saveprofile">${onboarding ? 'Build my plan' : 'Save changes'}</button></div>
  ${onboarding ? '' : '<p class="small mute">After changing goal, days, equipment or weights, open the Plan tab and choose Suggest a new plan to apply them.</p>'}
  ${accountCard()}`;
};

const EQ_HELP = { barbell: 'Bar weight, then each size of plate you own.', dumbbell: 'List the weight of each dumbbell you have, in kg.', bench: 'Used for presses, step-ups and hip thrusts.', bands: 'Used for pulls, presses and curls.', rack: 'Lets you squat with a barbell safely.', pullup: 'Used for pull-ups and chin-ups.' };
function equipmentItem(id, P) {
  const e = EQUIPMENT.find(x => x.id === id); if (!e) return '';
  let detail = `<p class="small mute">${EQ_HELP[id] || ''}</p>`;
  if (id === 'barbell') {
    const plates = (P.plates && P.plates.length ? P.plates : [{ kg: '', count: '' }]);
    detail = `<div class="grid2"><label class="f"><span>Bar weight (kg)</span><input id="p-bar" type="number" inputmode="decimal" step="0.5" min="0" value="${P.barKg == null || P.barKg === '' ? 20 : P.barKg}"></label></div>
      <div><p class="small mute" style="margin-bottom:6px">Plates you own: size in kg and how many in total</p>
      ${plates.map((pl, i) => `<div class="prow"><input type="number" inputmode="decimal" step="0.25" min="0" id="pl-kg-${i}" value="${pl.kg}" placeholder="Plate kg" aria-label="Plate ${i + 1} size in kg"><input type="number" inputmode="numeric" min="0" id="pl-n-${i}" value="${pl.count}" placeholder="How many" aria-label="Plate ${i + 1} count"><button type="button" class="btn sm ghost" data-act="platedel" data-i="${i}" aria-label="Remove plate ${i + 1}">&times;</button></div>`).join('')}
      <button type="button" class="btn sm ghost" data-act="plateadd">+ Add a plate size</button></div>`;
  } else if (id === 'dumbbell') {
    detail = `<label class="f"><span>Dumbbell weights (kg each, comma separated)</span><input id="p-db" type="text" value="${esc((P.dumbbells || []).join(', '))}" placeholder="6, 10, 14"></label>`;
  }
  return `<div class="eqi"><div class="row between"><b>${e.label}</b><button type="button" class="btn sm ghost danger" data-act="eqdel" data-id="${id}" aria-label="Remove ${e.label}">Remove</button></div>${detail}</div>`;
}

/* Read the whole form. With raw = true, half-filled rows are kept so a redraw does not lose them. */
function readProfile(raw) {
  const eq = [...(S.ui.eq || [])];
  const plates = [];
  for (let i = 0; $('#pl-kg-' + i); i++) {
    const kgv = $('#pl-kg-' + i).value, nv = $('#pl-n-' + i).value;
    const kg = num(kgv), count = Math.round(num(nv));
    if (raw) plates.push({ kg: kgv === '' ? '' : kg, count: nv === '' ? '' : count }); else if (kg > 0 && count > 0) plates.push({ kg, count });
  }
  const focus = [...document.querySelectorAll('#p-focus .chip[aria-pressed=true]')].map(b => b.dataset.m);
  const dumbbells = $('#p-db') ? $('#p-db').value.split(/[,\s]+/).map(Number).filter(n => n > 0 && n < 100) : ((S.ui.draft || S.profile || {}).dumbbells || []);
  const old = S.profile || {};
  const P = {
    name: $('#p-name').value.trim().slice(0, 30), favs: old.favs || [],
    heightCm: num($('#p-h').value), weightKg: Logic.round(num($('#p-w').value), 1), age: Math.round(num($('#p-a').value)), sex: $('#p-sex').value,
    activity: $('#p-act').value, goal: $('#p-goal').value, experience: ($('input[name=exp]:checked') || {}).value || 'beginner', daysPerWeek: +$('#p-days').value,
    sessionMin: Math.round(num($('#p-min').value, 50)), focus, equipment: eq, barKg: $('#p-bar') ? num($('#p-bar').value) : ((S.ui.draft || S.profile || {}).barKg ?? 20), plates: $('#pl-kg-0') || !eq.includes('barbell') ? plates : ((S.ui.draft || S.profile || {}).plates || []), dumbbells,
    trackStrength: true, trackCardio: $('#p-tc').checked, eatBack: $('#p-eat').checked,
    customTargets: $('#p-ct') ? $('#p-ct').checked : !!old.customTargets, targets: old.targets || null
  };
  if (P.customTargets && $('#ct-kcal')) P.targets = { kcal: num($('#ct-kcal').value), protein: num($('#ct-protein').value), carbs: num($('#ct-carbs').value), fat: num($('#ct-fat').value) };
  return P;
}
/* Keep what has been typed, then redraw. */
const stashAnd = fn => { S.ui.draft = readProfile(true); fn(S.ui.draft); S.ui.force = true; render(); };
CHG.eqadd = el => {
  const id = el.value; if (!id) return;
  stashAnd(d => { if (!S.ui.eq.includes(id)) S.ui.eq.push(id); d.equipment = [...S.ui.eq]; if (id === 'barbell' && !(d.plates || []).length) d.plates = [{ kg: '', count: '' }]; if (id === 'barbell' && !d.barKg) d.barKg = 20; });
};
ACT.eqdel = el => stashAnd(d => { S.ui.eq = S.ui.eq.filter(x => x !== el.dataset.id); d.equipment = [...S.ui.eq]; });
ACT.plateadd = () => stashAnd(d => { d.plates = [...(d.plates || []), { kg: '', count: '' }]; });
ACT.platedel = el => stashAnd(d => { d.plates = (d.plates || []).filter((_, i) => i !== +el.dataset.i); });

INP.dur = el => { $('#p-min-out').textContent = el.value + ' min'; el.style.setProperty('--fill', ((el.value - 20) / 60 * 100) + '%'); };
ACT.focus = el => { el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'); };
CHG.ctoggle = el => { const b = $('#ct-box'); if (b) b.hidden = !el.checked; };
ACT.saveprofile = () => {
  const P = readProfile(), onboarding = !S.profile;
  if (!(P.heightCm >= 120 && P.heightCm <= 230)) return flash('Enter your height in cm, between 120 and 230.');
  if (!(P.weightKg >= 30 && P.weightKg <= 250)) return flash('Enter your weight in kg, between 30 and 250.');
  if (!(P.age >= 18 && P.age <= 90)) return flash('This app is for adults. Enter an age from 18 to 90.');
  if (P.sessionMin < 20 || P.sessionMin > 120) return flash('Session length should be between 20 and 120 minutes.');
  if (P.equipment.includes('dumbbell') && !P.dumbbells.length) return flash('Add the weight of each dumbbell you own, for example 6, 10.');
  if (P.equipment.includes('barbell') && !P.plates.length) return flash('Add at least one pair of plates, or untick the barbell.');
  if (P.customTargets && P.targets && !(P.targets.kcal >= 1000)) return flash('Custom calories should be at least 1000.');
  const prev = S.profile;
  S.profile = P; S.ui.draft = null; S.ui.eq = null;
  persist.profile();
  if (onboarding) {
    S.plan = Logic.buildPlan(P); S.ui.openDay = null; S.ui.draft = null;
    persist.plan(true);
    location.hash = 'today';
    flash('Your plan is ready.');
  } else {
    const changed = ['goal', 'daysPerWeek', 'sessionMin', 'experience', 'equipment', 'plates', 'dumbbells', 'barKg', 'focus'].some(k => !sameJSON(prev[k], P[k]));
    flash(changed ? 'Saved. Open Plan and choose Suggest a new plan to apply the changes.' : 'Saved.');
  }
  render();
};

/* ---------- account: sign out, export, delete ---------- */
function accountCard() {
  const u = window.RepAuth && window.RepAuth.user;
  if (!u) return '';
  return `<section class="card" aria-label="Account"><h2>Account</h2>
    <p class="small mute">Signed in as <b>${esc(u.email || 'your account')}</b>. Only you can see your data.</p>
    <div class="row"><button class="btn" data-act="export">Download my data</button><button class="btn ghost" data-act="signout">Sign out</button></div>
    <div class="row"><button class="btn ghost danger" data-act="wipe">Delete all my data</button></div></section>`;
}
ACT.signout = () => window.RepAuth.signOut();
ACT.export = async () => {
  try {
    const { data, error } = await window.RepAuth.sb.from('docs').select('path,data,updated_at').order('path');
    if (error) throw error;
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), docs: data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'rep-and-plate-data.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { flash('Could not download your data. Check your connection.'); }
};
ACT.wipe = async () => {
  if (!confirm('Delete your profile, plan, workouts, food log and weights? This cannot be undone.')) return;
  try {
    const { error } = await window.RepAuth.sb.from('docs').delete().eq('user_id', window.RepAuth.user.id);
    if (error) throw error;
    location.hash = '';
    location.reload();
  } catch (e) { flash('Could not delete. Check your connection and try again.'); }
};
