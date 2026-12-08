/* Run: node --test tests/logic.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const CS = require('../logic.js');

const clone = o => JSON.parse(JSON.stringify(o));

test('every exercise in the programme exists, has a video, cues and swaps that start with itself', () => {
  const ids = new Set();
  for (const ph of Object.values(CS.PHASES)) for (const w of Object.values(ph.plan)) for (const v of ['A', 'B']) w[v].forEach(g => g.forEach(x => ids.add(x)));
  Object.entries(CS.SWAPS).forEach(([k, v]) => { ids.add(k); v.forEach(x => ids.add(x)); assert.equal(v[0], k); });
  for (const id of ids) {
    assert.ok(CS.EX[id], id);
    assert.match(CS.EX[id].video.id, /^[\w-]{11}$/);
    assert.ok(CS.EX[id].cues.length >= 2, id);
    assert.ok(CS.SWAPS[id], 'swap list for ' + id);
  }
});

test('phase and A/B variant follow calendar weeks from the start Monday', () => {
  const S = CS.freshState('2026-01-07'); // a Wednesday
  assert.deepEqual([CS.progress(S, '2026-01-05').week, CS.progress(S, '2026-01-05').variant], [1, 'A']);
  assert.equal(CS.progress(S, '2026-01-12').variant, 'B');
  assert.equal(CS.progress(S, '2026-02-23').phase, 'p1');   // week 8
  assert.equal(CS.progress(S, '2026-03-02').phase, 'p2');   // week 9
  S.overrides.variant = 'B';
  assert.equal(CS.progress(S, '2026-01-05').variant, 'B');
});

test('rotation: finishing advances, picking another keeps the order going from it, empty lift sessions do not count', () => {
  const S = CS.freshState('2026-01-05');
  assert.equal(S.order[S.next], 'push_legs');
  CS.startSession(S);
  assert.equal(CS.finishSession(S), null);              // nothing logged
  assert.equal(S.next, 0);
  CS.startSession(S); S.active.entries[0].sets.push({ w: 0, r: 10 }); CS.finishSession(S);
  assert.equal(S.order[S.next], 'ruck');
  CS.startSession(S, 'climb_hard');                    // jump ahead
  const s = CS.finishSession(S);                       // simple session saves without sets
  assert.ok(s);
  assert.equal(S.order[S.next], 'legs_cond');
  CS.startSession(S, 'climb_vol'); CS.finishSession(S); // not in the order: no change
  assert.equal(S.order[S.next], 'legs_cond');
});

test('ruck session has a single ruck card; climb sessions have none', () => {
  const S = CS.freshState();
  CS.startSession(S, 'ruck');
  assert.deepEqual(S.active.entries.map(e => e.ex), ['ruck_ex']);
  S.active = null;
  CS.startSession(S, 'climb_hard');
  assert.equal(S.active.entries.length, 0);
});

test('suggestions: top of range on every set → heavier; mixed → stay; form broke → hold', () => {
  const R = [6, 10];
  const t = { sets: [{ w: 12, r: 10 }, { w: 12, r: 10 }, { w: 12, r: 11 }], effort: 'ok' };
  const up = CS.suggest('goblet', t, R);
  assert.equal(up.kind, 'up'); assert.equal(up.weight, 14);
  assert.equal(CS.suggest('goblet', { sets: [{ w: 12, r: 9 }, { w: 12, r: 8 }], effort: 'ok' }, R).kind, 'same');
  assert.equal(CS.suggest('goblet', { ...t, effort: 'form' }, R).kind, 'hold');
  assert.equal(CS.suggest('goblet', { sets: [{ w: 12, r: 4 }, { w: 12, r: 5 }], effort: 'form' }, R).kind, 'down');
  assert.equal(CS.suggest('goblet', { sets: [{ w: 12, r: 8 }, { w: 12, r: 7 }], effort: 'easy' }, R).kind, 'up');
  const bw = CS.suggest('pullup', { sets: [{ w: 0, r: 6 }, { w: 0, r: 6 }], effort: null }, [4, 6]);
  assert.equal(bw.kind, 'up'); assert.equal(bw.weight, 2.5); assert.ok(bw.needsCheck);
  assert.equal(CS.suggest('plank', { sets: [{ w: 0, r: 45 }] }, null).title, 'Beat 45s');
  assert.equal(CS.rangeFor('p2', 'row'), CS.PHASES.p2.range);
  assert.equal(CS.rangeFor('p1', 'deadbug'), null);
});

test('permanent swap changes the plan, keeps its own history, and survives sanitize', () => {
  const S = CS.freshState();
  S.swaps.goblet = 'front_squat';
  S.swaps.row = 'goblet'; // not a valid swap: dropped
  const c = CS.sanitizeState(clone(S));
  assert.equal(c.swaps.goblet, 'front_squat');
  assert.equal(c.swaps.row, undefined);
  CS.startSession(c, 'push_legs');
  const e = c.active.entries.find(x => x.base === 'goblet');
  assert.ok(e);
  if (c.active.variant === 'A') assert.equal(e.ex, 'front_squat');
  e.sets.push({ w: 14, r: 8 }); CS.finishSession(c);
  assert.equal(CS.lastResult(c, e.ex).sets[0].w, 14);
  assert.equal(CS.lastResult(c, 'goblet') && e.ex !== 'goblet' ? 1 : null, null);
});

test('migrates the old cs2_store: sessions, durations, order, next and today’s unfinished work', () => {
  const old = {
    v: 2, startDate: '2026-11-02',
    schedule: ['push_legs', 'ruck', 'pull_core', 'rest', 'climb_hard', 'legs_cond', 'climb_cali'],
    overrides: { phase: null, variant: null },
    liftLogs: [
      { d: '2026-11-02', ex: 'goblet', sets: [{ w: 16, r: 10 }, { w: 16, r: 9 }], ts: 1762100000000 },
      { d: '2026-11-02', ex: 'pushup_w', sets: [{ w: 5, r: 10 }], ts: 1762099000000 },
      { d: '2026-11-03', ex: 'ruck_ex', sets: [{ w: 10, r: 23, mi: 1.56, mph: 4.1 }], ts: 1762190000000 },
      { d: '2026-12-08', ex: 'row', sets: [{ w: 20, r: 8 }], ts: Date.now() },
      { d: '2026-11-04', ex: 'nonsense', sets: [{ w: 1, r: 1 }] }
    ],
    completions: { '2026-11-02': { w: 'push_legs', dur: 1800 }, '2026-11-03': { w: 'ruck', dur: null }, '2026-11-06': { w: 'rest', dur: null } },
    lastExport: '2026-11-20'
  };
  const S = CS.sanitizeState(clone(CS.migrateV2(old, '2026-12-08')));
  assert.ok(S);
  assert.deepEqual(S.order, ['push_legs', 'ruck', 'pull_core', 'climb_hard', 'legs_cond', 'climb_cali']);
  assert.equal(S.sessions.length, 3);
  const pl = S.sessions[0];
  assert.equal(pl.w, 'push_legs'); assert.equal(pl.dur, 1800);
  assert.deepEqual(pl.entries.map(e => e.ex), ['pushup_w', 'goblet']); // programme order
  assert.equal(S.sessions[1].entries[0].sets[0].mi, 1.56);
  assert.equal(S.sessions[2].w, 'rest');
  assert.equal(S.order[S.next], 'pull_core');
  assert.ok(S.active, 'today’s unfinished logs become the active session');
  assert.equal(S.active.w, 'pull_core');
  assert.equal(S.active.entries.find(e => e.ex === 'row').sets[0].w, 20);
  assert.ok(S.active.entries.length > 1);
  assert.equal(S.lastExport, '2026-11-20');
  assert.equal(CS.lastResult(S, 'goblet').sets.length, 2);
});

test('backups: v3 round-trips, v2 and legacy exports are converted, junk is rejected', () => {
  const S = CS.freshState('2026-01-05');
  CS.startSession(S); S.active.entries[0].sets.push({ w: 10, r: 8, t: 1 }); CS.finishSession(S);
  const back = CS.readBackup(clone({ app: 'ClimberSys', ...S }));
  assert.equal(back.kind, 'backup'); assert.equal(back.state.sessions.length, 1);
  assert.equal(CS.readBackup({ v: 2, liftLogs: [{ d: '2026-01-05', ex: 'row', sets: [{ w: 9, r: 9 }] }], completions: {} }, '2026-02-01').state.sessions.length, 1);
  const leg = CS.readBackup({ workoutLogs: [{ type: 'lift', exercise: 'DB Rows', date: '2026-01-05T10:00:00', sets: [{ weight: 8, reps: 10 }] }, { type: 'lift', exercise: 'Mystery', date: '2026-01-05', sets: [] }] }, '2026-02-01');
  assert.equal(leg.kind, 'legacy'); assert.equal(leg.skipped, 1);
  assert.equal(leg.state.sessions[0].entries[0].ex, 'row');
  assert.equal(CS.readBackup({ hello: 1 }), null);
  assert.equal(CS.readBackup(null), null);
});

test('in-progress session round-trips through JSON (reload) and junk sets are dropped', () => {
  const S = CS.freshState();
  CS.startSession(S, 'pull_core');
  S.active.entries[0].sets.push({ w: 20, r: 8, t: 5 }, { w: -3, r: 8 }, { w: 20, r: 0 });
  S.active.restEnd = 123;
  const b = CS.sanitizeState(clone(S));
  assert.equal(b.active.entries[0].sets.length, 1);
  assert.equal(b.active.restEnd, 123);
  assert.equal(CS.sanitizeState({ v: 2 }), null);
});

test('number parsing and set text', () => {
  assert.equal(CS.parseNum('12,5'), 12.5);
  assert.ok(Number.isNaN(CS.parseNum('abc')));
  assert.ok(Number.isNaN(CS.parseNum('')));
  assert.equal(CS.setsText('goblet', [{ w: 16, r: 10 }, { w: 16, r: 9 }]), '16 kg × 10, 9');
  assert.equal(CS.setsText('pullup', [{ w: 0, r: 6 }, { w: 0, r: 5 }]), '6, 5 reps');
  assert.equal(CS.setText('ruck_ex', { w: 10, r: 23, mi: 1.56, mph: 4.1 }), '10 kg · 1.56 mi · 23 min · 4.1 mph');
  assert.equal(CS.setText('plank', { w: 0, r: 75 }), '1:15');
});

test('logging a past session marks it done and moves the order on only if it was next', () => {
  const S = CS.freshState('2026-01-05');
  CS.logPast(S, 'push_legs', '2026-01-06');
  assert.equal(S.order[S.next], 'ruck');
  CS.logPast(S, 'climb_vol', '2026-01-07');
  assert.equal(S.order[S.next], 'ruck');
  assert.equal(S.sessions.length, 2);
});
