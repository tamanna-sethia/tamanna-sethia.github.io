/* Ready-made routines. Each line is [exercise or slot-mate, sets, min reps (or seconds), max, rest seconds].
   When the person lacks the equipment for an exercise, it is swapped for the best move in the same slot
   that they can do. Moves with no possible swap are skipped, and the routine says so. */
const ROUTINE_GROUPS = ['Full body', 'Upper body', 'Lower body', 'Arms', 'Back', 'Glutes and thighs', 'HIIT'];

const ROUTINES = [
  /* Full body */
  { id: 'fb-starter', name: 'Full Body Starter', group: 'Full body', level: 'Beginner', blurb: 'Six simple moves that train everything. A good first routine, three times a week.',
    items: [['goblet', 3, 10, 12, 60], ['db_floor', 3, 8, 12, 60], ['db_row', 3, 10, 12, 60], ['db_rdl', 3, 10, 12, 60], ['db_ohp', 2, 10, 12, 60], ['plank', 3, 30, 45, 45]] },
  { id: 'fb-strength', name: 'Full Body Strength', group: 'Full body', level: 'Intermediate', blurb: 'Heavy compound lifts for steady strength gains. Rest well between sets.',
    items: [['bb_squat', 4, 5, 8, 120], ['bb_bench', 4, 5, 8, 120], ['bb_row', 4, 6, 8, 120], ['bb_ohp', 3, 6, 8, 90], ['bb_rdl', 3, 8, 10, 90], ['pullup', 3, 6, 10, 90], ['plank', 3, 45, 60, 45]] },
  { id: 'fb-circuit', name: 'Full Body Dumbbell Circuit', group: 'Full body', level: 'All levels', blurb: 'Dumbbells only, short rests, a good sweat in about 40 minutes.',
    items: [['goblet', 3, 12, 15, 45], ['db_bench', 3, 10, 15, 45], ['db_row', 3, 12, 15, 45], ['db_lunge', 3, 10, 12, 45], ['db_ohp', 3, 10, 15, 45], ['db_curl', 2, 12, 15, 30], ['crunch', 3, 15, 20, 30]] },

  /* Upper body */
  { id: 'ub-push', name: 'Upper Body Push', group: 'Upper body', level: 'All levels', blurb: 'Chest, shoulders and triceps in one session.',
    items: [['bb_bench', 4, 6, 10, 90], ['db_ohp', 3, 8, 12, 75], ['db_fly', 3, 10, 15, 60], ['db_lateral', 3, 12, 20, 45], ['band_pushdown', 3, 10, 15, 45]] },
  { id: 'ub-balanced', name: 'Upper Body Balanced', group: 'Upper body', level: 'Intermediate', blurb: 'Push and pull in equal measure for shoulders that look and feel good.',
    items: [['db_bench', 4, 8, 12, 90], ['bb_row', 4, 8, 12, 90], ['db_ohp', 3, 8, 12, 75], ['pullup', 3, 6, 10, 90], ['db_curl', 3, 10, 12, 45], ['db_ohext', 3, 10, 15, 45]] },
  { id: 'ub-home', name: 'Upper Body at Home', group: 'Upper body', level: 'Beginner', blurb: 'Bodyweight and bands. No gym needed.',
    items: [['pushup', 4, 8, 15, 60], ['pike_pushup', 3, 6, 12, 60], ['band_row', 4, 12, 15, 45], ['band_pulldown', 3, 12, 15, 45], ['cg_pushup', 3, 8, 15, 45], ['band_curl', 3, 12, 15, 30]] },

  /* Lower body */
  { id: 'lb-strength', name: 'Lower Body Strength', group: 'Lower body', level: 'Intermediate', blurb: 'Squat, hinge and lunge for strong, stable legs.',
    items: [['bb_squat', 4, 6, 10, 120], ['bb_rdl', 3, 8, 10, 90], ['db_lunge', 3, 10, 12, 60], ['bb_thrust', 3, 10, 15, 75], ['bb_calf', 4, 12, 20, 45]] },
  { id: 'lb-home', name: 'Lower Body at Home', group: 'Lower body', level: 'Beginner', blurb: 'Leg day with almost no equipment.',
    items: [['goblet', 4, 12, 15, 60], ['bw_lunge', 3, 10, 15, 45], ['good_morning', 3, 12, 15, 45], ['bridge', 3, 15, 20, 45], ['bw_calf', 4, 12, 20, 30], ['leg_raise', 3, 12, 15, 30]] },
  { id: 'lb-endurance', name: 'Lower Body Endurance', group: 'Lower body', level: 'All levels', blurb: 'Lighter loads, higher reps, short rests. Legs will burn.',
    items: [['goblet', 3, 15, 20, 45], ['db_lunge', 3, 12, 15, 45], ['db_rdl', 3, 15, 20, 45], ['bridge', 3, 15, 25, 30], ['bw_calf', 4, 15, 25, 30], ['plank', 3, 30, 45, 30]] },

  /* Arms */
  { id: 'arm-builder', name: 'Arm Builder', group: 'Arms', level: 'Intermediate', blurb: 'Biceps and triceps, paired for a proper pump.',
    items: [['bb_curl', 4, 8, 12, 60], ['bb_skull', 4, 8, 12, 60], ['db_hammer', 3, 10, 12, 45], ['db_ohext', 3, 10, 15, 45], ['db_conc', 2, 12, 15, 30], ['bench_dip', 3, 10, 15, 45]] },
  { id: 'arm-pump', name: 'Arm Pump at Home', group: 'Arms', level: 'Beginner', blurb: 'Bands, a pair of dumbbells and close-grip push-ups.',
    items: [['db_curl', 3, 10, 15, 45], ['band_pushdown', 3, 12, 15, 45], ['db_hammer', 3, 10, 15, 45], ['cg_pushup', 3, 8, 15, 45], ['band_curl', 2, 15, 20, 30]] },

  /* Back */
  { id: 'back-builder', name: 'Back Builder', group: 'Back', level: 'Intermediate', blurb: 'Rows, pull-ups and hinges for a wide, strong back.',
    items: [['bb_row', 4, 6, 10, 90], ['pullup', 3, 6, 10, 90], ['db_row', 3, 10, 12, 60], ['db_rear', 3, 12, 15, 45], ['bb_rdl', 3, 8, 10, 90], ['db_curl', 2, 10, 12, 45]] },
  { id: 'back-posture', name: 'Back and Posture', group: 'Back', level: 'Beginner', blurb: 'Gentle pulling work to undo desk slouch. Bands are enough.',
    items: [['band_row', 4, 12, 15, 45], ['band_pulldown', 3, 12, 15, 45], ['band_face', 3, 15, 20, 30], ['db_pullover', 3, 10, 12, 45], ['bridge', 3, 15, 20, 30], ['plank', 3, 30, 45, 30]] },

  /* Glutes and thighs */
  { id: 'gl-focus', name: 'Glute Focus', group: 'Glutes and thighs', level: 'All levels', blurb: 'Hip thrusts, hinges and split squats for glute strength and shape.',
    items: [['bb_thrust', 4, 8, 12, 90], ['db_rdl', 3, 10, 12, 75], ['db_split', 3, 10, 12, 60], ['bridge', 3, 15, 20, 45], ['bw_calf', 3, 15, 20, 30]] },
  { id: 'gl-thigh', name: 'Thigh Toner', group: 'Glutes and thighs', level: 'All levels', blurb: 'Quad and hamstring work with lunges, squats and step-ups.',
    items: [['goblet', 4, 10, 15, 60], ['db_lunge', 3, 10, 12, 60], ['db_stepup', 3, 10, 12, 60], ['db_rdl', 3, 12, 15, 60], ['bw_squat', 2, 15, 25, 30], ['bw_calf', 3, 15, 20, 30]] },
  { id: 'gl-home', name: 'Glutes and Thighs at Home', group: 'Glutes and thighs', level: 'Beginner', blurb: 'Bodyweight only. Slow reps, and squeeze at the top.',
    items: [['bw_squat', 4, 15, 20, 45], ['bw_lunge', 3, 12, 15, 45], ['bridge', 4, 15, 25, 30], ['good_morning', 3, 12, 15, 30], ['bw_calf', 3, 15, 25, 30], ['leg_raise', 3, 12, 15, 30]] },

  /* HIIT: work intervals in seconds, short rests */
  { id: 'hiit-starter', name: 'HIIT Starter', group: 'HIIT', level: 'Beginner', blurb: 'About 20 minutes. 30 seconds on, 30 seconds off.',
    items: [['high_knees', 4, 30, 30, 30], ['butt_kicks', 4, 30, 30, 30], ['climbers', 4, 30, 30, 30], ['squat_jump', 3, 20, 30, 40], ['plank', 3, 30, 30, 30]] },
  { id: 'hiit-burn', name: 'HIIT Fat Burn', group: 'HIIT', level: 'Intermediate', blurb: 'Full-body intervals. 40 seconds on, 20 seconds off.',
    items: [['burpee', 4, 10, 12, 30], ['squat_jump', 4, 40, 40, 20], ['climbers', 4, 40, 40, 20], ['high_knees', 4, 40, 40, 20], ['shadow_box', 3, 40, 40, 20]] },
  { id: 'hiit-legs', name: 'HIIT Legs and Glutes', group: 'HIIT', level: 'Intermediate', blurb: 'Lower-body intervals that raise your heart rate fast.',
    items: [['squat_jump', 4, 40, 40, 20], ['bw_lunge', 3, 15, 20, 30], ['high_knees', 4, 40, 40, 20], ['bridge', 3, 20, 25, 20], ['butt_kicks', 3, 40, 40, 20], ['bw_calf', 3, 20, 25, 20]] },
  { id: 'hiit-core', name: 'HIIT Core Blast', group: 'HIIT', level: 'All levels', blurb: 'Fast core work and cardio bursts, about 20 minutes.',
    items: [['climbers', 4, 40, 40, 20], ['twist', 3, 20, 30, 20], ['leg_raise', 3, 12, 20, 20], ['jump_rope', 3, 40, 40, 20], ['crunch', 3, 20, 30, 20], ['plank', 3, 40, 40, 20]] }
];

const Routines = (() => {
  const byId = id => ROUTINES.find(r => r.id === id);
  const EQ_LABEL = Object.fromEntries(EQUIPMENT.map(e => [e.id, e.label]));

  /* Turn a routine into plan-day items that fit this person's equipment. */
  function resolve(r, P) {
    const have = new Set((P && P.equipment) || []);
    const ok = ex => ex.req.every(q => have.has(q));
    const used = new Set(), items = [], skipped = [];
    let swapped = 0;
    for (const [id, sets, lo, hi, rest] of r.items) {
      const ex = Logic.exById(id); if (!ex) continue;
      let pick = ok(ex) && !used.has(ex.id) ? ex : null;
      if (!pick) { pick = EXERCISES.find(e => e.slot === ex.slot && ok(e) && !used.has(e.id)) || null; if (pick) swapped++; }
      if (!pick) { skipped.push(ex.name.replace(/ \(seconds\)/, '')); continue; }
      used.add(pick.id);
      const same = Logic.isTimed(pick) === Logic.isTimed(ex) && (pick.kind === 'time') === (ex.kind === 'time');
      const def = SLOTS[pick.slot];
      items.push({ exId: pick.id, sets, lo: same ? lo : (pick.lo || def.lo), hi: same ? hi : (pick.hi || def.hi), rest, kg: P ? Logic.suggestLoad(pick, P) : 0 });
    }
    return { items, swapped, skipped };
  }
  /* Equipment the routine is written for. */
  function needs(r) {
    const s = new Set();
    r.items.forEach(([id]) => { const ex = Logic.exById(id); if (ex) ex.req.forEach(q => s.add(q)); });
    return [...s].map(q => EQ_LABEL[q] || q);
  }
  function stats(r, P) {
    const res = resolve(r, P);
    const day = { name: r.name, items: res.items };
    const min = Logic.dayMinutes(day);
    const eff = effortOf(r.group === 'HIIT' ? 'hard' : Logic.defaultEffort(P.goal));
    return { ...res, minutes: min, kcal: Logic.burn(P.weightKg, min, eff), usable: res.items.length >= 3 };
  }
  return { byId, resolve, needs, stats };
})();
