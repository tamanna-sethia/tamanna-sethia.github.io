/* Exercise library and plan templates.
   kind: bar = loaded barbell, db = dumbbell (ratio is per hand), single = one dumbbell,
         bw = bodyweight, band = resistance band, time = hold or timed set (reps field = seconds)
   ratio: starting working weight as a fraction of bodyweight for an intermediate lifter. */

const EQUIPMENT = [
  { id: 'barbell', label: 'Barbell and plates' },
  { id: 'dumbbell', label: 'Dumbbells' },
  { id: 'bench', label: 'Bench' },
  { id: 'bands', label: 'Resistance bands' },
  { id: 'rack', label: 'Squat rack' },
  { id: 'pullup', label: 'Pull-up bar' }
];

const MUSCLES = [
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'biceps', label: 'Biceps' },
  { id: 'triceps', label: 'Triceps' },
  { id: 'legs', label: 'Legs and glutes' },
  { id: 'core', label: 'Core' }
];

/* Slots: what each position in a workout is for. Order inside the library is preference order. */
const SLOTS = {
  hpush:     { sets: 4, lo: 6,  hi: 10, comp: true,  muscle: 'chest' },
  vpush:     { sets: 3, lo: 8,  hi: 12, comp: true,  muscle: 'shoulders' },
  chest_acc: { sets: 3, lo: 10, hi: 15, comp: false, muscle: 'chest' },
  lateral:   { sets: 3, lo: 12, hi: 20, comp: false, muscle: 'shoulders' },
  rear:      { sets: 3, lo: 12, hi: 20, comp: false, muscle: 'shoulders' },
  tricep:    { sets: 3, lo: 10, hi: 15, comp: false, muscle: 'triceps' },
  hpull:     { sets: 4, lo: 6,  hi: 10, comp: true,  muscle: 'back' },
  vpull:     { sets: 3, lo: 8,  hi: 12, comp: true,  muscle: 'back' },
  bicep:     { sets: 3, lo: 8,  hi: 12, comp: false, muscle: 'biceps' },
  squat:     { sets: 4, lo: 8,  hi: 12, comp: true,  muscle: 'legs' },
  hinge:     { sets: 3, lo: 6,  hi: 10, comp: true,  muscle: 'legs' },
  lunge:     { sets: 3, lo: 10, hi: 15, comp: false, muscle: 'legs' },
  glute:     { sets: 3, lo: 10, hi: 15, comp: false, muscle: 'legs' },
  calf:      { sets: 4, lo: 12, hi: 20, comp: false, muscle: 'legs' },
  core:      { sets: 3, lo: 12, hi: 20, comp: false, muscle: 'core' },
  finisher:  { sets: 3, lo: 30, hi: 45, comp: false, muscle: 'core' }
};

const EXERCISES = [
  // horizontal push
  { id: 'bb_bench',      name: 'Barbell bench press',        slot: 'hpush', req: ['barbell', 'bench'],  kind: 'bar',    ratio: 0.55 },
  { id: 'db_bench',      name: 'Dumbbell bench press',       slot: 'hpush', req: ['dumbbell', 'bench'], kind: 'db',     ratio: 0.20 },
  { id: 'bb_floor',      name: 'Barbell floor press',        slot: 'hpush', req: ['barbell'],           kind: 'bar',    ratio: 0.45 },
  { id: 'db_floor',      name: 'Dumbbell floor press',       slot: 'hpush', req: ['dumbbell'],          kind: 'db',     ratio: 0.18 },
  { id: 'pushup',        name: 'Push-up',                    slot: 'hpush', req: [],                    kind: 'bw' },
  { id: 'band_press',    name: 'Band chest press',           slot: 'hpush', req: ['bands'],             kind: 'band' },
  // vertical push
  { id: 'bb_ohp',        name: 'Standing barbell overhead press', slot: 'vpush', req: ['barbell'],      kind: 'bar',    ratio: 0.33 },
  { id: 'db_ohp',        name: 'Dumbbell shoulder press',    slot: 'vpush', req: ['dumbbell'],          kind: 'db',     ratio: 0.15 },
  { id: 'pike_pushup',   name: 'Pike push-up',               slot: 'vpush', req: [],                    kind: 'bw' },
  { id: 'band_ohp',      name: 'Band overhead press',        slot: 'vpush', req: ['bands'],             kind: 'band' },
  // chest accessory
  { id: 'db_fly',        name: 'Dumbbell fly',               slot: 'chest_acc', req: ['dumbbell', 'bench'], kind: 'db', ratio: 0.08 },
  { id: 'feet_pushup',   name: 'Feet-elevated push-up',      slot: 'chest_acc', req: [],                kind: 'bw' },
  { id: 'band_fly',      name: 'Band chest fly',             slot: 'chest_acc', req: ['bands'],         kind: 'band' },
  // lateral and rear delts
  { id: 'db_lateral',    name: 'Dumbbell lateral raise',     slot: 'lateral', req: ['dumbbell'],        kind: 'db',     ratio: 0.06 },
  { id: 'band_lateral',  name: 'Band lateral raise',         slot: 'lateral', req: ['bands'],           kind: 'band' },
  { id: 'db_rear',       name: 'Bent-over rear delt raise',  slot: 'rear',    req: ['dumbbell'],        kind: 'db',     ratio: 0.05 },
  { id: 'band_face',     name: 'Band face pull',             slot: 'rear',    req: ['bands'],           kind: 'band' },
  // triceps
  { id: 'bb_skull',      name: 'Lying triceps extension (bar)', slot: 'tricep', req: ['barbell', 'bench'], kind: 'bar', ratio: 0.2 },
  { id: 'db_ohext',      name: 'Overhead dumbbell extension', slot: 'tricep', req: ['dumbbell'],       kind: 'single', ratio: 0.13 },
  { id: 'band_pushdown', name: 'Band triceps pushdown',      slot: 'tricep',  req: ['bands'],           kind: 'band' },
  { id: 'bench_dip',     name: 'Bench dip',                  slot: 'tricep',  req: ['bench'],           kind: 'bw' },
  { id: 'cg_pushup',     name: 'Close-grip push-up',         slot: 'tricep',  req: [],                  kind: 'bw' },
  // horizontal pull
  { id: 'bb_row',        name: 'Barbell bent-over row',      slot: 'hpull', req: ['barbell'],           kind: 'bar',    ratio: 0.45 },
  { id: 'db_row',        name: 'One-arm dumbbell row',       slot: 'hpull', req: ['dumbbell'],          kind: 'db',     ratio: 0.2 },
  { id: 'band_row',      name: 'Band row',                   slot: 'hpull', req: ['bands'],             kind: 'band' },
  // vertical pull
  { id: 'pullup',        name: 'Pull-up',                    slot: 'vpull', req: ['pullup'],            kind: 'bw' },
  { id: 'band_pulldown', name: 'Band lat pulldown',          slot: 'vpull', req: ['bands'],             kind: 'band' },
  { id: 'db_pullover',   name: 'Dumbbell pullover',          slot: 'vpull', req: ['dumbbell', 'bench'], kind: 'single', ratio: 0.2 },
  // biceps
  { id: 'bb_curl',       name: 'Barbell or EZ-bar curl',     slot: 'bicep', req: ['barbell'],           kind: 'bar',    ratio: 0.2 },
  { id: 'db_hammer',     name: 'Hammer curl',                slot: 'bicep', req: ['dumbbell'],          kind: 'db',     ratio: 0.1 },
  { id: 'db_curl',       name: 'Dumbbell curl',              slot: 'bicep', req: ['dumbbell'],          kind: 'db',     ratio: 0.1 },
  { id: 'db_conc',       name: 'Concentration curl',         slot: 'bicep', req: ['dumbbell', 'bench'], kind: 'db',     ratio: 0.08 },
  { id: 'band_curl',     name: 'Band curl',                  slot: 'bicep', req: ['bands'],             kind: 'band' },
  // squat pattern
  { id: 'bb_squat',      name: 'Barbell back squat',         slot: 'squat', req: ['barbell', 'rack'],   kind: 'bar',    ratio: 0.6 },
  { id: 'goblet',        name: 'Goblet squat',               slot: 'squat', req: ['dumbbell'],          kind: 'single', ratio: 0.25 },
  { id: 'band_squat',    name: 'Band squat',                 slot: 'squat', req: ['bands'],             kind: 'band' },
  { id: 'bw_squat',      name: 'Bodyweight squat',           slot: 'squat', req: [],                    kind: 'bw' },
  // hinge
  { id: 'bb_dl',         name: 'Barbell deadlift',           slot: 'hinge', req: ['barbell'],           kind: 'bar',    ratio: 0.8 },
  { id: 'bb_rdl',        name: 'Barbell Romanian deadlift',  slot: 'hinge', req: ['barbell'],           kind: 'bar',    ratio: 0.6 },
  { id: 'db_rdl',        name: 'Dumbbell Romanian deadlift', slot: 'hinge', req: ['dumbbell'],          kind: 'db',     ratio: 0.22 },
  { id: 'good_morning',  name: 'Bodyweight good morning',    slot: 'hinge', req: [],                    kind: 'bw' },
  // lunge pattern
  { id: 'db_split',      name: 'Bulgarian split squat',      slot: 'lunge', req: ['dumbbell', 'bench'], kind: 'db',     ratio: 0.14 },
  { id: 'db_lunge',      name: 'Dumbbell reverse lunge',     slot: 'lunge', req: ['dumbbell'],          kind: 'db',     ratio: 0.14 },
  { id: 'db_stepup',     name: 'Dumbbell step-up',           slot: 'lunge', req: ['dumbbell', 'bench'], kind: 'db',     ratio: 0.14 },
  { id: 'bw_lunge',      name: 'Bodyweight reverse lunge',   slot: 'lunge', req: [],                    kind: 'bw' },
  // glutes
  { id: 'bb_thrust',     name: 'Barbell hip thrust',         slot: 'glute', req: ['barbell', 'bench'],  kind: 'bar',    ratio: 0.6 },
  { id: 'db_thrust',     name: 'Dumbbell hip thrust',        slot: 'glute', req: ['dumbbell', 'bench'], kind: 'single', ratio: 0.25 },
  { id: 'bridge',        name: 'Glute bridge',               slot: 'glute', req: [],                    kind: 'bw' },
  // calves
  { id: 'db_calf',       name: 'Dumbbell calf raise',        slot: 'calf',  req: ['dumbbell'],          kind: 'db',     ratio: 0.2 },
  { id: 'bb_calf',       name: 'Barbell calf raise',         slot: 'calf',  req: ['barbell'],           kind: 'bar',    ratio: 0.5 },
  { id: 'bw_calf',       name: 'Single-leg calf raise',      slot: 'calf',  req: [],                    kind: 'bw' },
  // core
  { id: 'plank',         name: 'Plank (seconds)',            slot: 'core',  req: [],                    kind: 'time', lo: 30, hi: 60 },
  { id: 'crunch',        name: 'Crunch',                     slot: 'core',  req: [],                    kind: 'bw' },
  { id: 'leg_raise',     name: 'Lying leg raise',            slot: 'core',  req: [],                    kind: 'bw' },
  { id: 'twist',         name: 'Russian twist',              slot: 'core',  req: [],                    kind: 'bw' },
  // fat-loss finishers
  { id: 'climbers',      name: 'Mountain climbers (seconds)', slot: 'finisher', req: [],               kind: 'time', lo: 30, hi: 45 },
  { id: 'burpee',        name: 'Burpees',                    slot: 'finisher', req: [],                kind: 'bw', lo: 8, hi: 15 },
  // interval moves used by the HIIT routines (seconds)
  { id: 'high_knees',    name: 'High knees (seconds)',       slot: 'finisher', req: [],                kind: 'time', lo: 30, hi: 45 },
  { id: 'butt_kicks',    name: 'Butt kicks (seconds)',       slot: 'finisher', req: [],                kind: 'time', lo: 30, hi: 45 },
  { id: 'squat_jump',    name: 'Squat jumps (seconds)',      slot: 'finisher', req: [],                kind: 'time', lo: 30, hi: 45 },
  { id: 'shadow_box',    name: 'Shadow boxing (seconds)',    slot: 'finisher', req: [],                kind: 'time', lo: 30, hi: 60 },
  { id: 'jump_rope',     name: 'Jump rope, no rope (seconds)', slot: 'finisher', req: [],              kind: 'time', lo: 30, hi: 60 }
];

/* A day is a list of slots in priority order. Later slots are dropped first when a session
   is longer than the time the person has. `v` picks which of several options is used. */
const TEMPLATES = {
  3: [
    { name: 'Full body A', slots: ['squat', 'hpush', 'hpull', 'bicep', 'core'], v: 0 },
    { name: 'Full body B', slots: ['hinge', 'vpush', 'vpull', 'tricep', 'calf'], v: 0 },
    { name: 'Full body C', slots: ['lunge', 'hpush', 'hpull', 'lateral', 'bicep'], v: 1 }
  ],
  4: [
    { name: 'Upper A', slots: ['hpush', 'hpull', 'vpush', 'vpull', 'bicep', 'tricep'], v: 0 },
    { name: 'Lower A', slots: ['squat', 'hinge', 'lunge', 'calf', 'core'], v: 0 },
    { name: 'Upper B', slots: ['vpush', 'vpull', 'hpush', 'hpull', 'lateral', 'bicep'], v: 1 },
    { name: 'Lower B', slots: ['hinge', 'glute', 'lunge', 'calf', 'core'], v: 1 }
  ],
  5: [
    { name: 'Push', slots: ['hpush', 'vpush', 'chest_acc', 'lateral', 'tricep'], v: 0 },
    { name: 'Pull', slots: ['hpull', 'vpull', 'rear', 'bicep', 'bicep'], v: 0 },
    { name: 'Legs', slots: ['squat', 'hinge', 'lunge', 'calf', 'core'], v: 0 },
    { name: 'Upper', slots: ['hpush', 'hpull', 'vpush', 'vpull', 'bicep', 'tricep'], v: 1 },
    { name: 'Lower and arms', slots: ['hinge', 'glute', 'calf', 'bicep', 'tricep'], v: 1 }
  ],
  6: [
    { name: 'Push A', slots: ['hpush', 'vpush', 'chest_acc', 'lateral', 'tricep'], v: 0 },
    { name: 'Pull A', slots: ['hpull', 'vpull', 'rear', 'bicep', 'bicep'], v: 0 },
    { name: 'Legs A', slots: ['squat', 'hinge', 'lunge', 'calf', 'core'], v: 0 },
    { name: 'Push B', slots: ['vpush', 'hpush', 'chest_acc', 'lateral', 'tricep'], v: 1 },
    { name: 'Pull B', slots: ['vpull', 'hpull', 'rear', 'bicep', 'bicep'], v: 1 },
    { name: 'Legs B', slots: ['hinge', 'glute', 'lunge', 'calf', 'core'], v: 1 }
  ]
};

const CARDIO = [
  { id: 'walk',     name: 'Brisk walk',          met: 4.3 },
  { id: 'jog',      name: 'Jog',                 met: 7.0 },
  { id: 'run',      name: 'Run',                 met: 9.8 },
  { id: 'cycle',    name: 'Cycling',             met: 8.0 },
  { id: 'ride',     name: 'Easy cycling',        met: 5.8 },
  { id: 'skip',     name: 'Skipping rope',       met: 10.0 },
  { id: 'hiit',     name: 'HIIT or circuit',     met: 8.0 },
  { id: 'stairs',   name: 'Stair climbing',      met: 8.8 },
  { id: 'football', name: 'Football',            met: 7.0 },
  { id: 'cricket',  name: 'Cricket',             met: 4.8 },
  { id: 'badminton', name: 'Badminton',          met: 5.5 },
  { id: 'swim',     name: 'Swimming',            met: 6.0 },
  { id: 'wrestle',  name: 'Wrestling or grappling', met: 6.0 },
  { id: 'yoga',     name: 'Yoga',                met: 2.5 },
  { id: 'hike',     name: 'Hiking',              met: 6.0 }
];

if (typeof module !== 'undefined') module.exports = { EQUIPMENT, MUSCLES, SLOTS, EXERCISES, TEMPLATES, CARDIO };
