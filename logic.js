/* ClimberSys — programme data and pure logic (no DOM).
   Loaded by the app in the browser (window.CS) and by the Node tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STORE_KEY = 'cs3';
  const OLD_KEY = 'cs2_store';        // the previous app's data; read once, never written
  const VERSION = 3;

  /* =========================================================
     Exercises
     kind: db (dumbbell), body (bodyweight, optional added load),
           core (reps, optional load), band, hold (seconds), ruck
     ========================================================= */
  function E(name, kind, vid, by, cues, extra) {
    return Object.assign({ name, kind, unit: kind === 'hold' ? 'secs' : kind === 'ruck' ? 'mins' : 'reps', video: { id: vid, by }, cues }, extra || {});
  }

  const EX = {
    /* ---- push ---- */
    pushup_w: E('Weighted Push-Up', 'body', 'SYZ7ktqfL2Q', 'Marcus Filly', [
      'Load sits high on the back (plate or loaded backpack), not on the lower back.',
      'Hands just outside shoulders, body one straight line from head to heels.',
      'Elbows about 45° from the body; chest touches down, then press the floor away.'
    ], { loadLabel: 'Added kg' }),
    deficit_pushup: E('Deficit Push-Up', 'body', 'gmNlqsE3Onc', 'Renaissance Periodization', [
      'Hands on dumbbells, plates or blocks so the chest can sink below hand level.',
      'Lower slowly into the deep stretch; keep ribs down and glutes tight.',
      'Drive back up to locked elbows without the hips sagging.'
    ], { loadLabel: 'Added kg' }),
    floor_press: E('DB Floor Press', 'db', 'uUGDRwge4F8', 'Scott Herman Fitness', [
      'Lie on the floor, knees bent, dumbbells over the chest.',
      'Lower until the upper arms touch the floor, elbows about 45°.',
      'Pause on the floor for a beat, then press without bouncing.'
    ]),
    ohp: E('DB Overhead Press', 'db', 'HzIiNhHhhtA', 'Renaissance Periodization', [
      'Brace hard: squeeze glutes, ribs down, no leaning back.',
      'Start at shoulder height, palms forward or slightly in.',
      'Press straight up until the biceps are by the ears, then lower under control.'
    ]),
    arnold: E('Arnold Press', 'db', 'ris9tKqMwgU', 'ATHLEAN-X', [
      'Start with dumbbells at chin height, palms facing you.',
      'Rotate the palms forward as you press up and out.',
      'Reverse the rotation on the way down; keep the ribs down throughout.'
    ]),
    pike_pushup: E('Pike Push-Up', 'body', 'XckEEwa1BPI', 'NASM', [
      'Hips high so the body makes an upside-down V; feet closer = harder.',
      'Lower the top of the head towards a point just in front of the hands.',
      'Press back up through the shoulders. Elevate the feet to progress.'
    ], { loadLabel: 'Added kg' }),
    dip: E('Dip', 'body', 'yN6Q1UI_xkE', 'Jeff Nippard', [
      'Start locked out on the bars, shoulders pushed down away from the ears.',
      'Lean slightly forward and lower until the shoulders are just below the elbows.',
      'Press back up to lockout; stop short if the front of the shoulder complains.'
    ], { loadLabel: 'Added kg' }),

    /* ---- legs ---- */
    goblet: E('Goblet Squat', 'db', 'nfX7IFK9UNI', 'NASM', [
      'Hold one dumbbell vertically against the chest, elbows tucked.',
      'Sit down between the heels, knees tracking over the toes.',
      'Chest stays tall; drive up through the whole foot.'
    ]),
    squat_db: E('DB Squat', 'db', 'v_c67Omje48', 'Bodybuilding.com', [
      'Dumbbells at your sides or on the shoulders, feet about shoulder width.',
      'Sit down and back as deep as you can keep a neutral back.',
      'Stand up hard, knees following the toes.'
    ]),
    front_squat: E('DB Front Squat', 'db', 'MJao9o7ROs0', 'Bodybuilding.com', [
      'Rest the dumbbell heads on the front of the shoulders, elbows high.',
      'Squat straight down, keeping the torso upright.',
      'Push the floor away; don’t let the elbows drop.'
    ]),
    split_squat: E('Split Squat', 'db', 'Wcmg-3iHwjQ', 'OPEX Fitness', [
      'Long stance; the back heel stays up.',
      'Drop the back knee straight down towards the floor.',
      'Drive through the front foot. Do all reps on one side, then switch.'
    ], { note: 'Reps are per leg.' }),
    bss: E('Bulgarian Split Squat', 'db', 'SkNsa3eBwLA', 'Max Euceda', [
      'Back foot laces-down on a bench or step, front foot far enough forward.',
      'Lower straight down until the back knee nearly touches the floor.',
      'Slight forward lean for more glute; drive through the front heel.'
    ], { note: 'Reps are per leg.' }),
    lunge_walk: E('Walking Lunges', 'db', 'eFWCn5iEbTU', 'Renaissance Periodization', [
      'Step long enough that the front shin stays fairly vertical.',
      'Back knee lightly kisses the floor each step.',
      'Push through the front foot and step straight into the next lunge.'
    ], { note: 'Count each leg as a rep.' }),
    lunge_rev: E('Reverse Lunge', 'db', 'sjlsISvHyZs', 'Scott Herman Fitness', [
      'Step back, not sideways; drop the back knee towards the floor.',
      'Most of the weight stays on the front foot.',
      'Drive through the front heel to step back to standing.'
    ], { note: 'Reps are per leg.' }),
    stepup: E('Step-Up', 'db', '7AtIjR-QqVA', 'Bodybuilding.com', [
      'Whole foot on a sturdy box or step, about knee height.',
      'Lean in slightly and drive up through the top foot; don’t push off the bottom one.',
      'Lower slowly on the way down.'
    ], { note: 'Reps are per leg.' }),
    rdl: E('DB Romanian Deadlift', 'db', 'xgusDooVfKU', 'NASM', [
      'Soft knees; push the hips back while the dumbbells slide down the thighs.',
      'Back stays flat; stop when the hamstrings are fully stretched.',
      'Squeeze the glutes to stand tall. (Video shows a barbell; same movement.)'
    ]),
    sl_rdl: E('Single-Leg RDL', 'db', 'Zfr6wizR8rs', 'Squat University', [
      'Hinge on one leg; the free leg goes straight back like a lever.',
      'Hips stay square to the floor, back flat.',
      'Stand tall by driving the standing hip forward.'
    ], { note: 'Reps are per leg.' }),
    ham_slider: E('Hamstring Slider', 'core', 'HaR-vvFwb7A', 'Onnit Academy', [
      'Lie on your back, heels on sliders or a towel, hips lifted.',
      'Slide the heels out slowly, keeping the hips up.',
      'Pull the heels back in with the hamstrings.'
    ]),
    glute_bridge: E('Glute Bridge', 'db', '8bbE64NuDTU', 'Scott Herman Fitness', [
      'Feet flat, heels close enough to touch with the fingertips.',
      'Tuck the ribs down and drive through the heels.',
      'Squeeze the glutes hard at the top for a second.'
    ]),
    calf_stand: E('Standing Calf Raise', 'db', 'CtyIVeJH6lI', 'Rehab and Revive (physical therapist)', [
      'Balls of the feet on a step, heels hanging off.',
      'Lower slowly into a full stretch.',
      'Rise all the way onto the big toe and pause at the top.'
    ]),
    calf_seat: E('Seated Calf Raise', 'db', 'BxfKOyI8sUg', 'Hinge Health', [
      'Sit with the balls of the feet raised; dumbbells on the knees.',
      'Lower the heels into a full stretch.',
      'Press up as high as possible and hold a beat.'
    ]),
    ruck_ex: E('Ruck', 'ruck', 'haa_Nx9XOCo', 'GORUCK', [
      'Pack sits high and tight on the back.',
      'Short, quick steps; stand tall, don’t lean forward.',
      'Zone 2: you should still be able to hold a conversation.'
    ]),

    /* ---- pull ---- */
    row: E('DB Row', 'db', '5PoEksoJNaw', 'Renaissance Periodization', [
      'Hinge forward with a flat back, dumbbells hanging under the shoulders.',
      'Pull the elbows back towards the hips.',
      'Squeeze the shoulder blades, then lower all the way.'
    ]),
    row_1arm: E('One-Arm DB Row', 'db', 'pYcpY20QaE8', 'Scott Herman Fitness', [
      'Hand and knee on a bench, back flat.',
      'Pull the dumbbell to the hip, not the chest.',
      'Full stretch at the bottom each rep.'
    ], { note: 'Reps are per arm.' }),
    pullup: E('Pull-Up', 'body', '9yVGh3XbJ34', 'NASM', [
      'Overhand grip just outside the shoulders; start from a dead hang.',
      'Pull the elbows down to the ribs until the chin clears the bar.',
      'Lower all the way under control.'
    ], { loadLabel: 'Added kg' }),
    chinup: E('Chin-Up', 'body', 'mRy9m2Q9_1I', 'KILO Strength Society', [
      'Palms facing you, shoulder-width grip, start from a dead hang.',
      'Pull the chest towards the bar.',
      'Lower slowly to straight arms.'
    ], { loadLabel: 'Added kg' }),
    curl: E('DB Curl', 'db', 'sAq_ocpRh_I', 'Scott Herman Fitness', [
      'Elbows pinned by the sides.',
      'Curl up, turning the palms to the ceiling.',
      'Lower slowly; no swinging.'
    ]),
    hammer: E('Hammer Curl', 'db', 'CFBZ4jN1CMI', 'NASM', [
      'Palms face each other the whole time.',
      'Elbows stay by the sides.',
      'Squeeze at the top and lower under control.'
    ]),
    pullapart: E('Banded Pull-Apart', 'band', 'bYsgk9SrJ48', 'Hinge Health', [
      'Arms straight out in front at shoulder height.',
      'Pull the band apart until it touches the chest.',
      'Shoulders stay down; return slowly.'
    ]),
    facepull: E('Banded Face Pull', 'band', 'uX5W2kynMIo', 'Tom Morrison', [
      'Anchor the band at face height.',
      'Pull towards the eyes, elbows high and wide.',
      'Finish with the hands beside the head, thumbs back.'
    ]),
    superman: E('Superman', 'core', 'J9zXkxUAfUA', 'Children’s Hospital Colorado', [
      'Lie face down, arms overhead.',
      'Lift the arms, chest and legs together a few centimetres.',
      'Hold briefly; keep the neck long, eyes on the floor.'
    ]),

    /* ---- core ---- */
    plank: E('Plank', 'hold', 'A2b2EmIg0dA', 'E3 Rehab', [
      'Elbows under the shoulders, body in one straight line.',
      'Squeeze the glutes and pull the elbows towards the toes.',
      'Stop when the hips sag or the lower back takes over.'
    ]),
    hollow: E('Hollow Body Hold', 'hold', 'jLxtFNO0r50', 'Hinge Health', [
      'Lower back pressed into the floor the whole time.',
      'Arms and legs extended and hovering.',
      'Bend the knees to make it easier.'
    ]),
    lsit: E('L-Sit Hold', 'hold', 'cu0fHp8HCDo', 'FitnessFAQs', [
      'Hands on parallettes, dumbbells or the floor; push the shoulders down.',
      'Legs straight out in front, toes pointed.',
      'Tuck one or both knees to make it easier.'
    ]),
    pullthrough: E('Plank DB Pull-Through', 'core', 'Zko5x2SoQmo', 'Functional Bodybuilding', [
      'High plank with a dumbbell beside one hand.',
      'Reach under and drag it to the other side without the hips rocking.',
      'Feet wider = easier.'
    ], { note: 'Each drag counts as a rep.' }),
    leg_raise: E('Lying Leg Raise', 'core', '3oIpxsn6FxQ', 'Mobility Doc', [
      'Lower back flat on the floor; hands under the hips if needed.',
      'Raise straight legs to vertical.',
      'Lower slowly, stopping before the back arches.'
    ]),
    ab_walkout: E('Ab Walkout', 'core', 'JVm-y2uY9I0', 'Bodybuilding.com', [
      'From standing, hinge and walk the hands out.',
      'Go as far as you can without the hips sagging.',
      'Walk back and stand up.'
    ]),
    ab_wheel: E('Ab Wheel Rollout', 'core', 'uYBOBBv9GzY', 'FitnessFAQs', [
      'Start on the knees, hips slightly tucked.',
      'Roll out only as far as you can keep the lower back from arching.',
      'Pull back with the abs, not the hips.'
    ]),
    deadbug: E('Deadbug', 'core', 'GbSC02oU3To', 'Hinge Health', [
      'Lower back pressed down; arms up, knees over hips.',
      'Lower the opposite arm and leg slowly.',
      'Return and switch sides. Breathe out as you reach.'
    ]),
    twist: E('Russian Twist', 'core', '99T1EfpMwPA', 'PureGym', [
      'Lean back with a straight spine; feet down for easier.',
      'Rotate the ribs, not just the arms.',
      'Touch beside each hip; each side counts as a rep.'
    ]),
    bicycle: E('Bicycle Crunch', 'core', 'eqg47ZuGZXQ', 'UCLA Health', [
      'Lower back down, hands lightly by the head.',
      'Bring the shoulder towards the opposite knee.',
      'Slow and controlled; each side counts as a rep.'
    ]),
    vup: E('V-Up', 'core', '7UVgs18Y1P4', 'CrossFit', [
      'Lie flat, arms overhead.',
      'Lift arms and legs together to meet over the hips.',
      'Lower with control. Tuck the knees to make it easier.'
    ]),
    ttb: E('Strict Toes-to-Bar', 'core', 'UdJYY1Ilk_o', 'OPEX Fitness', [
      'Dead hang, shoulders active.',
      'Lift the toes to the bar without swinging.',
      'Lower slowly. Knees-to-chest is the easier version.'
    ])
  };

  /* Alternatives for the same muscles. First entry is the exercise itself. */
  const SWAPS = {
    pushup_w: ['pushup_w', 'deficit_pushup', 'floor_press', 'dip'],
    deficit_pushup: ['deficit_pushup', 'pushup_w', 'floor_press', 'dip'],
    floor_press: ['floor_press', 'pushup_w', 'deficit_pushup'],
    ohp: ['ohp', 'arnold', 'pike_pushup'],
    arnold: ['arnold', 'ohp', 'pike_pushup'],
    pike_pushup: ['pike_pushup', 'ohp', 'arnold'],
    dip: ['dip', 'deficit_pushup', 'pushup_w'],
    goblet: ['goblet', 'squat_db', 'front_squat'],
    squat_db: ['squat_db', 'goblet', 'front_squat'],
    front_squat: ['front_squat', 'goblet', 'squat_db'],
    split_squat: ['split_squat', 'bss', 'lunge_rev'],
    bss: ['bss', 'split_squat', 'lunge_rev', 'stepup'],
    lunge_walk: ['lunge_walk', 'lunge_rev', 'split_squat'],
    lunge_rev: ['lunge_rev', 'lunge_walk', 'split_squat'],
    stepup: ['stepup', 'lunge_rev', 'bss'],
    rdl: ['rdl', 'sl_rdl', 'ham_slider'],
    sl_rdl: ['sl_rdl', 'rdl', 'ham_slider'],
    ham_slider: ['ham_slider', 'sl_rdl', 'rdl'],
    glute_bridge: ['glute_bridge', 'ham_slider', 'sl_rdl'],
    calf_stand: ['calf_stand', 'calf_seat'],
    calf_seat: ['calf_seat', 'calf_stand'],
    ruck_ex: ['ruck_ex'],
    row: ['row', 'row_1arm'],
    row_1arm: ['row_1arm', 'row'],
    pullup: ['pullup', 'chinup'],
    chinup: ['chinup', 'pullup'],
    curl: ['curl', 'hammer'],
    hammer: ['hammer', 'curl'],
    pullapart: ['pullapart', 'facepull'],
    facepull: ['facepull', 'pullapart'],
    superman: ['superman', 'glute_bridge'],
    plank: ['plank', 'hollow', 'deadbug', 'ab_walkout'],
    hollow: ['hollow', 'plank', 'deadbug'],
    lsit: ['lsit', 'hollow', 'leg_raise'],
    pullthrough: ['pullthrough', 'plank', 'deadbug'],
    leg_raise: ['leg_raise', 'vup', 'deadbug', 'ttb'],
    ab_walkout: ['ab_walkout', 'ab_wheel', 'plank'],
    ab_wheel: ['ab_wheel', 'ab_walkout', 'plank'],
    deadbug: ['deadbug', 'hollow', 'leg_raise'],
    twist: ['twist', 'bicycle'],
    bicycle: ['bicycle', 'twist'],
    vup: ['vup', 'leg_raise', 'hollow'],
    ttb: ['ttb', 'leg_raise', 'vup']
  };

  /* =========================================================
     Programme (unchanged from the original ClimberSys)
     ========================================================= */
  const PHASES = {
    p1: {
      id: 'p1', title: 'Phase 1 · Base Builder', weeks: 'Weeks 1–8', range: [6, 10], rest: { mid: 30, end: 60 },
      blurb: 'Hypertrophy, metabolic burn, tendon prep. Moderate loads, 4s negatives, 1s pause. 30s rest inside a superset, 60s after the pair.',
      plan: {
        push_legs: { A: [['pushup_w', 'goblet'], ['floor_press', 'rdl'], ['ohp', 'split_squat']], B: [['deficit_pushup', 'front_squat'], ['pike_pushup', 'sl_rdl'], ['arnold', 'lunge_walk']] },
        pull_core: { A: [['row', 'plank'], ['pullthrough', 'hollow'], ['curl', 'leg_raise']], B: [['row_1arm', 'ab_walkout'], ['pullapart', 'deadbug'], ['hammer', 'twist']] },
        legs_cond: { A: [['squat_db', 'calf_stand'], ['rdl', 'lunge_rev'], ['ruck_ex', 'plank']], B: [['bss', 'calf_seat'], ['stepup', 'deadbug'], ['ruck_ex']] },
        climb_cali: { A: [['pullup', 'superman'], ['dip', 'leg_raise']], B: [['chinup', 'glute_bridge'], ['dip', 'bicycle']] }
      }
    },
    p2: {
      id: 'p2', title: 'Phase 2 · Strength & Power', weeks: 'Weeks 9–16+', range: [4, 6], rest: { mid: 45, end: 90 },
      blurb: 'Heavy loads, maximum force. Joints were prepped in Phase 1 — now load them. 45s rest inside a superset, 90s after the pair.',
      plan: {
        push_legs: { A: [['pushup_w', 'goblet'], ['ohp', 'bss']], B: [['floor_press', 'front_squat'], ['arnold', 'lunge_walk']] },
        pull_core: { A: [['row', 'plank'], ['pullthrough', 'hollow'], ['curl', 'leg_raise']], B: [['row_1arm', 'ab_wheel'], ['facepull', 'deadbug'], ['hammer', 'vup']] },
        legs_cond: { A: [['squat_db', 'calf_stand'], ['rdl', 'lunge_rev'], ['ruck_ex', 'plank']], B: [['bss', 'glute_bridge'], ['stepup', 'calf_stand'], ['ruck_ex', 'vup']] },
        climb_cali: { A: [['pullup', 'superman'], ['dip', 'lsit']], B: [['chinup', 'glute_bridge'], ['dip', 'ttb']] }
      }
    }
  };
  const PROGRAMME_WEEKS = 16;

  /* type: lift (supersets), ruck (one ruck card), simple (just mark it done), rest */
  const WORKOUTS = {
    push_legs: { name: 'Push + Legs', icon: 'dumbbell', type: 'lift', desc: 'Home dumbbell antagonist supersets.' },
    ruck: { name: 'Zone 2 Ruck', icon: 'walk', type: 'ruck', desc: 'Zone 2 cardio, 30–45 min. Conversational pace. Fat oxidation, lactate flush, CNS untouched.' },
    pull_core: { name: 'Pull + Core', icon: 'dumbbell', type: 'lift', desc: 'Heavy pulls paired with static core holds.' },
    climb_hard: { name: 'Climb — Limit', icon: 'climb', type: 'simple', desc: 'Limit bouldering. Raw power, short session. Rest 3–5 min between attempts.' },
    climb_vol: { name: 'Climb — Volume', icon: 'climb', type: 'simple', desc: 'Sub-max grades, perfect footwork. Rest 1–2 min.' },
    legs_cond: { name: 'Legs + Conditioning', icon: 'dumbbell', type: 'lift', desc: 'Optional 15–20 min lower body and stability work.' },
    climb_cali: { name: 'Climb + Calisthenics', icon: 'climb', type: 'lift', desc: 'Volume climbing, then grip-sparing bodyweight supersets.' },
    rest: { name: 'Rest Day', icon: 'moon', type: 'rest', desc: 'True recovery. Finger tendons heal today.' }
  };
  const DEFAULT_ORDER = ['push_legs', 'ruck', 'pull_core', 'climb_hard', 'legs_cond', 'climb_cali'];
  const OLD_DEFAULT_SCHEDULE = ['push_legs', 'ruck', 'pull_core', 'rest', 'climb_hard', 'legs_cond', 'climb_cali'];
  const QUICK_TIMERS = [30, 45, 60, 90];

  /* =========================================================
     Small utilities
     ========================================================= */
  const pad = n => String(n).padStart(2, '0');
  function isoDay(d) { d = d ? new Date(d) : new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function parseIso(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); }
  function addDays(iso, n) { const d = parseIso(iso); d.setDate(d.getDate() + n); return isoDay(d); }
  function daysBetween(a, b) { return Math.round((parseIso(b) - parseIso(a)) / 864e5); }
  function mondayOf(iso) { const d = parseIso(iso); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return isoDay(d); }
  const isIso = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parseIso(s));
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function parseNum(s) {
    if (typeof s === 'number') return s;
    s = String(s == null ? '' : s).trim().replace(',', '.');
    if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return NaN;
    return parseFloat(s);
  }
  const validWeight = w => typeof w === 'number' && isFinite(w) && w >= 0 && w <= 500;
  function validAmount(exId, r) {
    if (typeof r !== 'number' || !isFinite(r) || r <= 0) return false;
    const u = EX[exId] ? EX[exId].unit : 'reps';
    if (u === 'reps') return Number.isInteger(r) && r <= 200;
    if (u === 'secs') return Number.isInteger(r) && r <= 3600;
    return r <= 600; // mins
  }
  function fmtKg(w) { return (Math.round(w * 100) / 100).toString(); }
  function fmtNum(n, dp) { return (Math.round(n * Math.pow(10, dp)) / Math.pow(10, dp)).toString(); }
  function fmtSecs(s) { s = Math.round(s); return s >= 60 ? `${Math.floor(s / 60)}:${pad(s % 60)}` : `${s}s`; }
  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  }
  function ruckPace(set) {
    const mi = Number(set.mi) || 0, mins = Number(set.r) || 0;
    return Number(set.mph) || (mi > 0 && mins > 0 ? mi / (mins / 60) : 0);
  }

  /* One logged set as text, in the exercise's own terms. */
  function setText(exId, s) {
    const ex = EX[exId];
    if (!ex) return `${fmtKg(s.w)} kg × ${s.r}`;
    if (ex.kind === 'ruck') {
      const mph = ruckPace(s);
      return `${fmtKg(s.w || 0)} kg · ${s.mi ? fmtNum(s.mi, 2) : 0} mi · ${fmtNum(s.r, 1)} min${mph ? ' · ' + mph.toFixed(1) + ' mph' : ''}`;
    }
    if (ex.kind === 'hold') return (s.w ? `${fmtKg(s.w)} kg · ` : '') + fmtSecs(s.r);
    if (!s.w) return `${s.r} reps`;
    return `${fmtKg(s.w)} kg × ${s.r}`;
  }
  function setsText(exId, sets) {
    if (!sets || !sets.length) return '–';
    const ex = EX[exId];
    if (ex && (ex.kind === 'ruck' || ex.kind === 'hold')) return sets.map(s => setText(exId, s)).join(', ');
    const w = sets[0].w;
    if (sets.every(s => s.w === w)) return w ? `${fmtKg(w)} kg × ${sets.map(s => s.r).join(', ')}` : `${sets.map(s => s.r).join(', ')} reps`;
    return sets.map(s => setText(exId, s)).join(', ');
  }

  /* =========================================================
     Programme position (by calendar week, as before)
     ========================================================= */
  function progress(S, iso) {
    iso = iso || isoDay();
    const days = Math.max(0, daysBetween(mondayOf(S.startDate), iso));
    const i = Math.floor(days / 7);
    const autoVariant = i % 2 === 0 ? 'A' : 'B';
    const autoPhase = i < 8 ? 'p1' : 'p2';
    return {
      week: i + 1, autoPhase, autoVariant,
      phase: S.overrides.phase || autoPhase,
      variant: S.overrides.variant || autoVariant,
      overridden: !!(S.overrides.phase || S.overrides.variant)
    };
  }

  /* Supersets for a workout, with permanent swaps applied. */
  function plan(S, wId, phase, variant) {
    const w = WORKOUTS[wId];
    if (!w) return [];
    if (w.type === 'ruck') return [[swapFor(S, 'ruck_ex')]];
    if (w.type !== 'lift') return [];
    const p = PHASES[phase].plan[wId];
    return p ? p[variant].map(g => g.map(ex => swapFor(S, ex))) : [];
  }
  function basePlan(wId, phase, variant) {
    const w = WORKOUTS[wId];
    if (!w) return [];
    if (w.type === 'ruck') return [['ruck_ex']];
    if (w.type !== 'lift') return [];
    const p = PHASES[phase].plan[wId];
    return p ? p[variant] : [];
  }
  function swapFor(S, exId) { return S.swaps && S.swaps[exId] ? S.swaps[exId] : exId; }

  function rangeFor(phase, exId) {
    const k = EX[exId] && EX[exId].kind;
    return k === 'db' || k === 'body' ? PHASES[phase].range : null;
  }
  function restFor(phase, isLastInGroup) { return isLastInGroup ? PHASES[phase].rest.end : PHASES[phase].rest.mid; }

  /* =========================================================
     State
     ========================================================= */
  function freshState(today) {
    return {
      v: VERSION, startDate: today || isoDay(), overrides: { phase: null, variant: null },
      order: DEFAULT_ORDER.slice(), next: 0, swaps: {}, sessions: [], active: null, lastExport: null
    };
  }

  function cleanSet(exId, s) {
    if (!s || typeof s !== 'object') return null;
    const w = Number(s.w) || 0, r = Number(s.r);
    if (!validWeight(w)) return null;
    const ex = EX[exId];
    const out = { w, r };
    if (ex && ex.kind === 'ruck') {
      if (!(r > 0 && r <= 600)) return null;
      const mi = Number(s.mi), mph = Number(s.mph);
      if (mi > 0 && mi <= 100) out.mi = Math.round(mi * 100) / 100;
      if (mph > 0 && mph <= 20) out.mph = Math.round(mph * 10) / 10;
    } else if (!validAmount(exId, r)) {
      if (!(Number.isFinite(r) && r > 0 && r <= 3600)) return null;
      out.r = Math.round(r);
    }
    if (Number.isFinite(s.t)) out.t = s.t;
    return out;
  }
  function cleanEntries(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const e of list) {
      if (!e || !EX[e.ex]) continue;
      out.push({
        g: Number.isInteger(e.g) && e.g >= 0 ? e.g : 0,
        ex: e.ex,
        base: EX[e.base] ? e.base : e.ex,
        sets: (Array.isArray(e.sets) ? e.sets : []).map(s => cleanSet(e.ex, s)).filter(Boolean),
        effort: ['easy', 'ok', 'form'].includes(e.effort) ? e.effort : null
      });
    }
    return out;
  }
  function cleanSession(s, isActive) {
    if (!s || typeof s !== 'object' || !WORKOUTS[s.w] || !isIso(s.date)) return null;
    const entries = cleanEntries(s.entries);
    if (!entries) return null;
    const out = {
      id: typeof s.id === 'string' && s.id ? s.id : uid(),
      w: s.w, date: s.date,
      start: Number.isFinite(s.start) ? s.start : null,
      phase: PHASES[s.phase] ? s.phase : 'p1',
      variant: s.variant === 'B' ? 'B' : 'A',
      entries,
      note: typeof s.note === 'string' ? s.note.slice(0, 500) : ''
    };
    if (isActive) {
      out.start = out.start || Date.now();
      out.oi = Number.isInteger(s.oi) ? s.oi : -1;
      out.restEnd = Number.isFinite(s.restEnd) ? s.restEnd : null;
      out.restTotal = Number.isFinite(s.restTotal) ? s.restTotal : 0;
      out.sw = s.sw && Number.isInteger(s.sw.i) && Number.isFinite(s.sw.start) ? { i: s.sw.i, start: s.sw.start } : null;
    } else {
      out.end = Number.isFinite(s.end) ? s.end : null;
      out.dur = Number.isFinite(s.dur) && s.dur >= 0 ? Math.round(s.dur) : null;
    }
    return out;
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== 'object' || raw.v !== VERSION) return null;
    const S = freshState();
    if (isIso(raw.startDate)) S.startDate = raw.startDate;
    const ov = raw.overrides || {};
    S.overrides.phase = PHASES[ov.phase] ? ov.phase : null;
    S.overrides.variant = ov.variant === 'A' || ov.variant === 'B' ? ov.variant : null;
    if (Array.isArray(raw.order)) {
      const o = raw.order.filter(id => WORKOUTS[id] && WORKOUTS[id].type !== 'rest');
      if (o.length) S.order = o.slice(0, 14);
    }
    S.next = Number.isInteger(raw.next) && raw.next >= 0 && raw.next < S.order.length ? raw.next : 0;
    if (raw.swaps && typeof raw.swaps === 'object') {
      for (const [k, v] of Object.entries(raw.swaps)) if (SWAPS[k] && SWAPS[k].includes(v) && v !== k) S.swaps[k] = v;
    }
    S.sessions = (Array.isArray(raw.sessions) ? raw.sessions : []).map(s => cleanSession(s, false)).filter(Boolean);
    S.sessions.sort(bySessionOrder);
    S.active = raw.active ? cleanSession(raw.active, true) : null;
    if (S.active && WORKOUTS[S.active.w].type === 'rest') S.active = null;
    S.lastExport = isIso(raw.lastExport) ? raw.lastExport : null;
    if (raw.migratedFrom) S.migratedFrom = String(raw.migratedFrom).slice(0, 40);
    if (raw.seenWelcome) S.seenWelcome = true;
    return S;
  }
  function bySessionOrder(a, b) {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return (a.end || a.start || 0) - (b.end || b.start || 0);
  }

  /* =========================================================
     Migration from the previous ClimberSys (cs2_store, v2)
     { v:2, startDate, schedule[7], overrides, liftLogs:[{d,ex,sets,ts}], completions:{date:{w,dur}}, lastExport }
     ========================================================= */
  function guessWorkout(exIds, fallback) {
    let best = null, bestN = 0;
    for (const wId of Object.keys(WORKOUTS)) {
      const all = new Set();
      for (const ph of Object.keys(PHASES)) for (const v of ['A', 'B']) basePlan(wId, ph, v).forEach(g => g.forEach(x => all.add(x)));
      const n = exIds.filter(x => all.has(x)).length;
      if (n > bestN) { best = wId; bestN = n; }
    }
    if (fallback && WORKOUTS[fallback]) {
      const fb = new Set();
      for (const ph of Object.keys(PHASES)) for (const v of ['A', 'B']) basePlan(fallback, ph, v).forEach(g => g.forEach(x => fb.add(x)));
      if (exIds.filter(x => fb.has(x)).length === bestN && bestN > 0) return fallback;
    }
    return best || (fallback && WORKOUTS[fallback] && WORKOUTS[fallback].type !== 'rest' ? fallback : 'push_legs');
  }

  function migrateV2(old, today) {
    today = today || isoDay();
    const S = freshState(today);
    if (!old || typeof old !== 'object') return S;
    if (isIso(old.startDate)) S.startDate = old.startDate;
    const ov = old.overrides || {};
    S.overrides.phase = PHASES[ov.phase] ? ov.phase : null;
    S.overrides.variant = ov.variant === 'A' || ov.variant === 'B' ? ov.variant : null;
    const sched = Array.isArray(old.schedule) && old.schedule.length === 7 && old.schedule.every(x => WORKOUTS[x]) ? old.schedule : OLD_DEFAULT_SCHEDULE;
    const order = sched.filter(x => WORKOUTS[x].type !== 'rest');
    S.order = order.length ? order : DEFAULT_ORDER.slice();
    if (isIso(old.lastExport)) S.lastExport = old.lastExport;

    const logs = (Array.isArray(old.liftLogs) ? old.liftLogs : []).filter(l => l && isIso(l.d) && EX[l.ex] && Array.isArray(l.sets));
    const comps = old.completions && typeof old.completions === 'object' ? old.completions : {};
    const dates = new Set(logs.map(l => l.d));
    Object.keys(comps).forEach(d => { if (isIso(d)) dates.add(d); });

    for (const d of [...dates].sort()) {
      const dayLogs = logs.filter(l => l.d === d);
      const comp = comps[d] || null;
      const weekday = sched[(parseIso(d).getDay() + 6) % 7];
      let wId = comp && WORKOUTS[comp.w] ? comp.w : null;
      if (dayLogs.length && (!wId || WORKOUTS[wId].type === 'rest' || WORKOUTS[wId].type === 'simple')) {
        wId = guessWorkout(dayLogs.map(l => l.ex), wId && WORKOUTS[wId].type === 'lift' ? wId : weekday);
      }
      if (!wId) wId = WORKOUTS[weekday] && WORKOUTS[weekday].type !== 'rest' ? weekday : 'rest';
      const pr = progress(S, d);
      // Keep programme order for the entries where possible.
      const pl = basePlan(wId, pr.phase, pr.variant);
      const pos = {}; pl.forEach((g, gi) => g.forEach((x, k) => { if (!(x in pos)) pos[x] = gi * 10 + k; }));
      const entries = dayLogs
        .map(l => ({ g: pos[l.ex] != null ? Math.floor(pos[l.ex] / 10) : 0, ex: l.ex, base: l.ex, sets: l.sets.map(s => cleanSet(l.ex, s)).filter(Boolean), effort: null, _p: pos[l.ex] != null ? pos[l.ex] : 999, _ts: Number(l.ts) || 0 }))
        .filter(e => e.sets.length)
        .sort((a, b) => a._p - b._p || a._ts - b._ts)
        .map(({ _p, _ts, ...e }) => e);
      const endTs = Math.max(0, ...dayLogs.map(l => Number(l.ts) || 0)) || null;
      const dur = comp && Number.isFinite(comp.dur) && comp.dur > 0 ? Math.round(comp.dur) : null;

      if (d === today && !comp && entries.length) {
        // Unfinished session from today in the old app: carry it on.
        S.active = { id: uid(), w: wId, date: d, start: endTs ? endTs - 60e3 : Date.now(), phase: pr.phase, variant: pr.variant, entries: entries, note: '', oi: S.order.indexOf(wId), restEnd: null, restTotal: 0, sw: null };
        // Lay out the full plan so the unlogged exercises appear too.
        const full = buildEntries(S, wId, pr.phase, pr.variant);
        for (const e of full) if (!entries.some(x => x.ex === e.ex)) S.active.entries.push(e);
        S.active.entries.sort((a, b) => a.g - b.g);
        continue;
      }
      if (!comp && !entries.length) continue;
      S.sessions.push({ id: uid(), w: wId, date: d, start: dur && endTs ? endTs - dur * 1000 : null, end: endTs, dur, phase: pr.phase, variant: pr.variant, entries, note: '' });
    }
    S.sessions.sort(bySessionOrder);
    // Next in order: the one after the most recent non-rest session that's in the order.
    const lastReal = [...S.sessions].reverse().find(s => S.order.includes(s.w));
    S.next = lastReal ? (S.order.indexOf(lastReal.w) + 1) % S.order.length : 0;
    if (S.active && S.active.oi < 0) S.active.oi = -1;
    S.migratedFrom = 'cs2_store';
    return S;
  }

  /* The pre-ClimberSys app's JSON export: { workoutLogs, completedDates, programStartDate, scheduleIds } */
  const LEGACY_NAMES = {
    'Weighted Push-ups': 'pushup_w', 'Heavy Weighted Push-ups': 'pushup_w', 'Goblet Squat': 'goblet', 'Heavy Goblet Squat': 'goblet', 'DB Floor Press': 'floor_press', 'Heavy DB Floor Press': 'floor_press', RDL: 'rdl', 'DB RDL': 'rdl', 'Heavy DB RDL': 'rdl', 'DB OHP': 'ohp', 'Heavy DB OHP': 'ohp', 'Split Squat': 'split_squat', 'Deficit Push-ups': 'deficit_pushup', 'DB Front Squat': 'front_squat', 'Heavy DB Front Squat': 'front_squat', 'Pike Push-ups': 'pike_pushup', 'Single-Leg RDL': 'sl_rdl', 'Arnold Press': 'arnold', 'Heavy Arnold Press': 'arnold', 'Walking Lunges': 'lunge_walk', 'Heavy Walking Lunges': 'lunge_walk', 'DB Rows': 'row', 'Heavy DB Rows': 'row', 'Plank (Secs)': 'plank', 'Core Plank (Secs)': 'plank', 'Weighted Plank (Secs)': 'plank', 'Plank DB Pull-Throughs': 'pullthrough', 'Heavy DB Pull-Throughs': 'pullthrough', 'Hollow Body Hold (Secs)': 'hollow', 'DB Curls': 'curl', 'Heavy DB Curls': 'curl', 'Lying Leg Raises': 'leg_raise', 'Weighted Leg Raises': 'leg_raise', 'One-Arm DB Rows': 'row_1arm', 'Heavy One-Arm Rows': 'row_1arm', 'Ab Walkouts': 'ab_walkout', 'Banded Pull-aparts': 'pullapart', 'Banded Face Pulls': 'facepull', 'Heavy Banded Face Pulls': 'facepull', Deadbugs: 'deadbug', 'Weighted Deadbugs': 'deadbug', 'Hammer Curls': 'hammer', 'Heavy Hammer Curls': 'hammer', 'Russian Twists': 'twist', 'DB Squats': 'squat_db', 'Heavy DB Squats': 'squat_db', 'Standing Calf Raises': 'calf_stand', 'Heavy Calf Raises': 'calf_stand', 'Seated Calf Raises': 'calf_seat', 'Reverse Lunges': 'lunge_rev', 'Heavy Reverse Lunges': 'lunge_rev', 'Ruck (Mins)': 'ruck_ex', 'Heavy Ruck (Mins)': 'ruck_ex', 'Bulgarian Split Squats': 'bss', 'Heavy Bulgarian Split Squats': 'bss', 'Heavy Bulgarian Split Squat': 'bss', 'Hamstring Sliders': 'ham_slider', 'Step-Ups': 'stepup', 'Pull-ups': 'pullup', 'Weighted Pull-ups': 'pullup', 'Heavy Weighted Pull-ups': 'pullup', Supermans: 'superman', Dips: 'dip', 'Weighted Dips': 'dip', 'Heavy Weighted Dips': 'dip', 'Chin-ups': 'chinup', 'Weighted Chin-ups': 'chinup', 'Heavy Weighted Chin-ups': 'chinup', 'Glute Bridges': 'glute_bridge', 'Bicycle Crunches': 'bicycle', 'Ab Wheel Rollouts': 'ab_wheel', 'V-Ups': 'vup', 'L-Sit Holds (Secs)': 'lsit', 'Strict Toes-to-Bar': 'ttb'
  };
  function legacyToV2(raw) {
    const out = { v: 2, startDate: isIso(raw.programStartDate) ? raw.programStartDate : undefined, schedule: Array.isArray(raw.scheduleIds) ? raw.scheduleIds : undefined, liftLogs: [], completions: {} };
    let skipped = 0;
    for (const l of Array.isArray(raw.workoutLogs) ? raw.workoutLogs : []) {
      if (!l || l.type !== 'lift' || !l.exercise || !Array.isArray(l.sets)) continue;
      const ex = LEGACY_NAMES[l.exercise];
      if (!ex) { skipped++; continue; }
      const t = new Date(l.date);
      if (isNaN(t)) continue;
      const d = isoDay(t);
      const sets = l.sets.map(s => ({ w: Number(s.weight) || 0, r: Number(s.reps) || 0 }));
      const hit = out.liftLogs.find(x => x.d === d && x.ex === ex);
      if (hit) hit.sets.push(...sets); else out.liftLogs.push({ d, ex, sets, ts: t.getTime() });
    }
    for (const d of Array.isArray(raw.completedDates) ? raw.completedDates : []) if (isIso(d)) out.completions[d] = { w: null, dur: null };
    return { v2: out, skipped };
  }

  /* Any backup file → { state, kind } or null. */
  function readBackup(raw, today) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.v === VERSION) { const s = sanitizeState(raw); return s ? { state: s, kind: 'backup' } : null; }
    if (raw.v === 2 && Array.isArray(raw.liftLogs)) {
      const s = migrateV2(raw, today); s.migratedFrom = 'backup-v2';
      return { state: sanitizeState(JSON.parse(JSON.stringify(s))), kind: 'old' };
    }
    if (Array.isArray(raw.workoutLogs) || Array.isArray(raw.completedDates)) {
      const { v2, skipped } = legacyToV2(raw);
      const s = migrateV2(v2, today); s.migratedFrom = 'legacy';
      return { state: sanitizeState(JSON.parse(JSON.stringify(s))), kind: 'legacy', skipped };
    }
    return null;
  }

  /* =========================================================
     Sessions
     ========================================================= */
  function buildEntries(S, wId, phase, variant) {
    const out = [];
    basePlan(wId, phase, variant).forEach((g, gi) => g.forEach(base => {
      out.push({ g: gi, ex: swapFor(S, base), base, sets: [], effort: null });
    }));
    return out;
  }

  /* Start a workout. wId defaults to the next one in the order. */
  function startSession(S, wId, now) {
    now = now || Date.now();
    let oi = S.next;
    if (wId && S.order[S.next] !== wId) oi = S.order.indexOf(wId);
    if (!wId) wId = S.order[S.next];
    if (!WORKOUTS[wId] || WORKOUTS[wId].type === 'rest') return null;
    const date = isoDay(now);
    const pr = progress(S, date);
    S.active = { id: uid(), w: wId, date, start: now, phase: pr.phase, variant: pr.variant, entries: buildEntries(S, wId, pr.phase, pr.variant), note: '', oi, restEnd: null, restTotal: 0, sw: null };
    return S.active;
  }

  function loggedCount(a) { return a.entries.reduce((n, e) => n + e.sets.length, 0); }
  function needsSets(a) { const t = WORKOUTS[a.w].type; return t === 'lift' || t === 'ruck'; }

  /* Returns the saved session, or null if there was nothing to save. */
  function finishSession(S, now) {
    const a = S.active;
    if (!a) return null;
    now = now || Date.now();
    if (needsSets(a) && !loggedCount(a)) { S.active = null; return null; }
    let dur = now - a.start;
    if (dur > 4 * 3600e3) {
      const ts = a.entries.flatMap(e => e.sets.map(s => s.t || 0)).filter(Boolean);
      dur = ts.length ? Math.max(...ts) - a.start : NaN;
      if (!(dur > 0 && dur < 4 * 3600e3)) dur = NaN;
    }
    const s = {
      id: a.id, w: a.w, date: a.date, start: a.start, end: now, dur: Number.isFinite(dur) ? Math.round(dur / 1000) : null,
      phase: a.phase, variant: a.variant, entries: a.entries.map(e => ({ g: e.g, ex: e.ex, base: e.base, sets: e.sets, effort: e.effort })), note: a.note || ''
    };
    S.sessions.push(s);
    S.sessions.sort(bySessionOrder);
    if (S.order.length && a.oi >= 0) {
      // The order may have been edited mid-session: fall back to where this workout now sits.
      const oi = S.order[a.oi] === a.w ? a.oi : S.order.indexOf(a.w);
      if (oi >= 0) S.next = (oi + 1) % S.order.length;
    }
    S.active = null;
    return s;
  }

  /* Record a session done without the app (e.g. forgot to log it). */
  function logPast(S, wId, date, opts) {
    if (!WORKOUTS[wId]) return null;
    const pr = progress(S, date);
    const s = { id: uid(), w: wId, date, start: null, end: null, dur: opts && opts.mins ? Math.round(opts.mins * 60) : null, phase: pr.phase, variant: pr.variant, entries: [], note: (opts && opts.note) || '' };
    S.sessions.push(s);
    S.sessions.sort(bySessionOrder);
    if (S.order[S.next] === wId) S.next = (S.next + 1) % S.order.length;
    return s;
  }

  function deleteSession(S, id) { S.sessions = S.sessions.filter(s => s.id !== id); }

  /* =========================================================
     History & suggestions
     ========================================================= */
  function history(S, exId) {
    const out = [];
    for (let i = S.sessions.length - 1; i >= 0; i--) {
      const s = S.sessions[i];
      const es = s.entries.filter(e => e.ex === exId && e.sets.length);
      if (!es.length) continue;
      out.push({ date: s.date, sid: s.id, phase: s.phase, sets: es.flatMap(e => e.sets), effort: es.map(e => e.effort).filter(Boolean).pop() || null });
    }
    return out;
  }
  function lastResult(S, exId) { return history(S, exId)[0] || null; }

  function nextWeight(kind, w) {
    if (kind === 'db') return w < 10 ? w + 1 : w + 2;
    return w + 2.5;
  }
  const topSet = sets => sets.reduce((b, s) => (!b || s.w > b.w || (s.w === b.w && s.r > b.r) ? s : b), null);

  /* What to aim for this time, based on the last time. */
  function suggest(exId, last, range) {
    const ex = EX[exId];
    if (ex.kind === 'ruck') {
      if (!last) return { kind: 'start', title: 'First ruck', detail: 'Start light and keep it conversational. Log weight, distance and time when you’re back.' };
      const s = last.sets[last.sets.length - 1];
      return { kind: 'same', title: 'Keep it Zone 2', detail: 'Same pace or a touch further. You should still be able to talk.' };
    }
    if (ex.kind === 'hold') {
      if (!last) return { kind: 'start', title: 'First time', detail: 'Hold with perfect form and stop as soon as it breaks. Log the seconds.' };
      const best = Math.max(...last.sets.map(s => s.r));
      return { kind: 'same', title: `Beat ${fmtSecs(best)}`, detail: `Aim for about ${fmtSecs(best + 5)} on your best hold, form first.` };
    }
    if (!range) {
      // core / band: no rep range in the programme, just beat last time.
      if (!last) return { kind: 'start', title: 'First time', detail: ex.kind === 'band' ? 'Pick a band that makes the last reps slow and hard.' : 'Slow, controlled reps. Stop when the form goes.' };
      const reps = last.sets.map(s => s.r);
      if (last.effort === 'easy') return { kind: 'up', title: 'Make it harder', detail: ex.kind === 'band' ? 'It felt easy: use a stronger band or step further from the anchor.' : 'It felt easy: slow it down, add a pause, or hold a light weight.' };
      return { kind: 'same', title: 'Beat last time', detail: `Last: ${reps.join(', ')}. Add a rep where you can.` };
    }

    const [lo, hi] = range;
    if (!last) {
      return ex.kind === 'db'
        ? { kind: 'start', title: 'First time', detail: `Pick a weight you can lift for ${lo}–${hi} reps with 0–1 left in the tank.` }
        : { kind: 'start', title: 'First time', detail: `Do clean reps, up to ${hi}. Add weight once you hit ${hi} on every set.` };
    }
    const top = topSet(last.sets);
    const w = top.w;
    const work = last.sets.filter(s => s.w === w);
    const reps = work.map(s => s.r);
    const allTop = work.length >= 2 && reps.every(r => r >= hi);
    const lowN = reps.filter(r => r < lo).length;
    const loadTxt = v => ex.kind === 'body' ? (v ? `+${fmtKg(v)} kg` : 'bodyweight') : `${fmtKg(v)} kg`;

    if (last.effort === 'form') {
      if (lowN * 2 > reps.length) {
        const dw = ex.kind === 'db' ? Math.max(0, w - (w <= 10 ? 1 : 2)) : Math.max(0, w - 2.5);
        return { kind: 'down', title: w ? `Drop to ${loadTxt(dw)}` : 'Own every rep', detail: `Form broke down and reps fell below ${lo}. Go a little lighter and get clean reps in the ${lo}–${hi} range.`, weight: w ? dw : null };
      }
      return { kind: 'hold', title: `Stay at ${loadTxt(w)}`, detail: 'Form broke down last time. Repeat the weight and own every rep before going heavier.', weight: w };
    }
    if (allTop || (last.effort === 'easy' && lowN === 0 && work.length >= 2)) {
      const nw = nextWeight(ex.kind === 'db' ? 'db' : 'load', w);
      const how = ex.kind === 'body'
        ? (w ? `add load: about +${fmtKg(nw)} kg` : 'add load: a backpack or vest with about 2.5 kg')
        : `go up to about ${fmtKg(nw)} kg`;
      const why = allTop ? `You hit ${hi}+ on every set.` : 'Last time felt easy.';
      return { kind: 'up', title: 'Go heavier', detail: `${why} ${how[0].toUpperCase() + how.slice(1)}. Reps will drop back down; that’s normal.`, weight: ex.kind === 'body' && !w ? 2.5 : nw, needsCheck: allTop && !last.effort };
    }
    if (lowN * 2 > reps.length) {
      return { kind: 'down', title: `Stay at ${loadTxt(w)}`, detail: `Last time most sets fell below ${lo}. Repeat it and build back up, or drop a step if the form changed.`, weight: w };
    }
    return { kind: 'same', title: `Stay at ${loadTxt(w)}`, detail: `Beat ${reps.join(', ')}. When every set hits ${hi}, go heavier.`, weight: w };
  }

  /* =========================================================
     Exports
     ========================================================= */
  return {
    STORE_KEY, OLD_KEY, VERSION, EX, SWAPS, PHASES, PROGRAMME_WEEKS, WORKOUTS, DEFAULT_ORDER, QUICK_TIMERS,
    isoDay, parseIso, addDays, daysBetween, mondayOf, isIso, uid, parseNum, validWeight, validAmount,
    fmtKg, fmtNum, fmtSecs, fmtDur, ruckPace, setText, setsText,
    progress, plan, basePlan, swapFor, rangeFor, restFor,
    freshState, sanitizeState, migrateV2, legacyToV2, readBackup, bySessionOrder,
    buildEntries, startSession, finishSession, logPast, deleteSession, loggedCount, needsSets,
    history, lastResult, nextWeight, suggest
  };
});
