/* ClimberSys — UI. Depends on logic.js (window.CS). */
(function () {
  'use strict';
  const C = window.CS;
  const $app = document.getElementById('app');

  /* =========================================================
     Storage — every change is saved the moment it happens.
     ========================================================= */
  let S = null;
  let storageBroken = false;

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(C.STORE_KEY); } catch (e) { storageBroken = true; }
    if (raw) {
      try { S = C.sanitizeState(JSON.parse(raw)); } catch (e) { S = null; }
      if (!S) { try { localStorage.setItem(C.STORE_KEY + '_unreadable_' + Date.now(), raw); } catch (e) { /* ignore */ } }
    }
    if (!S) {
      // First run of this version: bring over the old app's data (left untouched as a fallback).
      let old = null;
      try { old = JSON.parse(localStorage.getItem(C.OLD_KEY) || 'null'); } catch (e) { old = null; }
      S = old ? C.sanitizeState(JSON.parse(JSON.stringify(C.migrateV2(old)))) : null;
      if (!S) S = C.freshState();
      save();
    }
  }
  function save() {
    try { localStorage.setItem(C.STORE_KEY, JSON.stringify(S)); storageBroken = false; }
    catch (e) { storageBroken = true; toast('Couldn’t save. Storage may be full.', null, 'err'); }
  }

  /* =========================================================
     UI state (not persisted; the workout itself lives in S.active)
     ========================================================= */
  const ui = { view: 'home', exId: null, doneId: null, sheet: null, drafts: {}, tips: {}, chimedFor: null, histN: 30 };

  /* =========================================================
     Helpers
     ========================================================= */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, w, pl) => `${n} ${n === 1 ? w : (pl || w + 's')}`;
  const kg = w => C.fmtKg(w);
  const exName = id => (C.EX[id] ? C.EX[id].name : id);
  const wName = id => (C.WORKOUTS[id] ? C.WORKOUTS[id].name : id);
  const videoUrl = id => 'https://www.youtube.com/watch?v=' + encodeURIComponent(C.EX[id].video.id);
  const listJoin = xs => xs.length <= 1 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  const today = () => C.isoDay();

  function fmtDate(iso, long) {
    const diff = C.daysBetween(iso, today());
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return C.parseIso(iso).toLocaleDateString('en-GB', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' });
  }
  const shortDate = iso => C.parseIso(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const mmss = sec => { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
  function weightStep(exId, w) {
    const k = C.EX[exId].kind;
    if (k === 'db') return (w || 0) < 10 ? 1 : 2;
    if (k === 'ruck' || k === 'core' || k === 'band') return 1;
    return 2.5;
  }
  function haptic(p) { try { if (navigator.vibrate) navigator.vibrate(p || 15); } catch (e) { /* ignore */ } }
  function sessionSets(s) { return s.entries.reduce((n, e) => n + e.sets.length, 0); }
  function wKind(wId) {
    const w = C.WORKOUTS[wId];
    if (!w) return 'lift';
    return w.type === 'rest' ? 'rest' : w.icon === 'climb' ? 'climb' : w.type === 'ruck' ? 'ruck' : 'lift';
  }

  /* =========================================================
     Icons (Lucide paths, as in the original app)
     ========================================================= */
  const I = (d, cls) => `<svg class="${cls || 'ic'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ic = {
    dumbbell: I('<path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l1.768-1.768a2 2 0 1 1 2.828 2.828z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/>'),
    climb: I('<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>'),
    walk: I('<circle cx="13" cy="4" r="2"/><path d="m9 20 3-6 3 2v5"/><path d="M7 11l3-3 4 1 2 3"/><path d="M10 8l-1 5"/>'),
    moon: I('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
    clock: I('<path d="M12 6v6l4 2"/><circle cx="12" cy="12" r="10"/>'),
    calendar: I('<path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/><rect x="3" y="4" width="18" height="18" rx="2"/>'),
    check: I('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    x: I('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    map: I('<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>'),
    chart: I('<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'),
    play: I('<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z" fill="currentColor"/>'),
    plus: I('<path d="M5 12h14"/><path d="M12 5v14"/>'),
    swap: I('<path d="M7 4 3 8l4 4"/><path d="M3 8h13a4 4 0 0 1 4 4"/><path d="m17 20 4-4-4-4"/><path d="M21 16H8a4 4 0 0 1-4-4"/>'),
    info: I('<circle cx="12" cy="12" r="10"/><path d="M12 11v6"/><path d="M12 7.5v.01"/>'),
    right: I('<path d="m9 5 7 7-7 7"/>', 'ic chev'),
    left: I('<path d="m15 5-7 7 7 7"/>'),
    up: I('<path d="m6 15 6-6 6 6"/>'),
    down: I('<path d="m6 9 6 6 6-6"/>'),
    flag: I('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
    flame: I('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5"/>'),
    timer: I('<path d="M10 2h4"/><path d="M12 14l3-3"/><circle cx="12" cy="14" r="8"/>')
  };
  const wIcon = id => ic[(C.WORKOUTS[id] || {}).icon] || ic.dumbbell;

  /* =========================================================
     Navigation & the back button
     One "trap" history entry means the phone's back gesture
     never leaves the app or loses a workout.
     ========================================================= */
  let gestureArmed = false;
  function pushTrap() { try { history.pushState({ cs: 'trap' }, ''); } catch (e) { /* ignore */ } }
  window.addEventListener('popstate', () => { handleBack(); pushTrap(); gestureArmed = false; });

  function handleBack() {
    if (ui.sheet) { closeSheet(); return; }
    if (ui.view === 'exercise') { go('progress'); return; }
    if (ui.view === 'workout') { leaveWorkout(); return; }
    if (ui.view !== 'home') go('home');
  }
  function go(view, opts) {
    hideToast();
    ui.view = view;
    ui.sheet = null;
    if (opts && opts.exId) ui.exId = opts.exId;
    render();
    window.scrollTo(0, 0);
    syncWakeLock();
  }
  function leaveWorkout() { go('home'); if (S.active) toast('Session saved. Tap Resume to carry on.'); }

  /* =========================================================
     Toasts & sheets
     ========================================================= */
  let toastTimer = null;
  function toast(msg, action, kind) {
    clearTimeout(toastTimer);
    let el = document.getElementById('toast');
    if (el) el.remove();
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast' + (kind === 'err' ? ' err' : '');
    el.setAttribute('role', 'status');
    el.innerHTML = `<span>${esc(msg)}</span>` + (action ? `<button type="button">${esc(action.label)}</button>` : '');
    if (action) el.querySelector('button').addEventListener('click', () => { el.remove(); action.fn(); });
    document.body.appendChild(el);
    toastTimer = setTimeout(() => el.remove(), action ? 6000 : 3000);
  }
  function hideToast() { clearTimeout(toastTimer); const el = document.getElementById('toast'); if (el) el.remove(); }
  function openSheet(sh) { ui.sheet = sh; render(); }
  function closeSheet() { ui.sheet = null; render(); }
  function confirmSheet(o) { openSheet(Object.assign({ type: 'confirm', yesClass: 'primary', no: 'Cancel' }, o)); }

  /* =========================================================
     Sound, vibration, wake lock
     ========================================================= */
  let actx = null;
  function unlockAudio() {
    try {
      if (!actx) { const A = window.AudioContext || window.webkitAudioContext; if (A) actx = new A(); }
      if (actx && actx.state === 'suspended') actx.resume();
    } catch (e) { /* ignore */ }
  }
  function chime() {
    if (!actx || actx.state !== 'running') return;
    try {
      const t = actx.currentTime;
      [880, 660].forEach((f, n) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.connect(g); g.connect(actx.destination); o.type = 'sine';
        o.frequency.setValueAtTime(f, t + n * 0.18);
        g.gain.setValueAtTime(1e-4, t + n * 0.18);
        g.gain.exponentialRampToValueAtTime(0.4, t + n * 0.18 + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-4, t + n * 0.18 + 0.5);
        o.start(t + n * 0.18); o.stop(t + n * 0.18 + 0.55);
      });
    } catch (e) { /* ignore */ }
  }
  let wakeLock = null;
  async function syncWakeLock() {
    const want = ui.view === 'workout' && document.visibilityState === 'visible';
    try {
      if (want && !wakeLock && navigator.wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; }
  }

  /* =========================================================
     Workout helpers
     ========================================================= */
  function groupOf(a, i) { return a.entries.filter(e => e.g === a.entries[i].g); }
  function isLastInGroup(a, i) { const g = groupOf(a, i); return g[g.length - 1] === a.entries[i]; }

  function prefill(e) {
    const ex = C.EX[e.ex];
    const src = e.sets.length ? e.sets[e.sets.length - 1] : (C.lastResult(S, e.ex) || { sets: [] }).sets[0];
    if (!src) { const rg = C.rangeFor(S.active.phase, e.ex); return { w: ex.kind === 'db' ? '' : '0', r: rg ? String(rg[0]) : '', mi: '', mph: '' }; }
    return {
      w: src.w ? kg(src.w) : (ex.kind === 'db' ? '' : '0'),
      r: String(src.r),
      mi: src.mi ? String(src.mi) : '',
      mph: ''
    };
  }
  function draft(i) {
    const a = S.active, e = a.entries[i];
    const key = `${a.id}:${i}:${e.ex}:${e.sets.length}`;
    let d = ui.drafts[i];
    if (!d || d.key !== key) { d = ui.drafts[i] = Object.assign({ key, err: null }, prefill(e)); }
    return d;
  }
  function resetDrafts() { ui.drafts = {}; }

  function startRest(sec) {
    const a = S.active;
    a.restTotal = sec;
    a.restEnd = Date.now() + sec * 1000;
    ui.chimedFor = null;
  }
  function swElapsed(a, i) { return a.sw && a.sw.i === i ? Math.max(0, Math.floor((Date.now() - a.sw.start) / 1000)) : 0; }

  /* =========================================================
     Actions (data-a="name" on any element)
     ========================================================= */
  let lastLogAt = 0;
  const A = {
    tab(d) { go(d.v); },
    back() { handleBack(); },

    start() {
      if (S.active) { go('workout'); return; }
      if (!C.startSession(S)) return;
      resetDrafts(); save(); go('workout');
    },
    pickOpen() { if (S.active) { go('workout'); return; } openSheet({ type: 'pickstart', pick: S.order[S.next] }); },
    pickSet(d) { ui.sheet.pick = d.w; render(); },
    pickStart() {
      if (S.active) { go('workout'); return; }
      if (!C.startSession(S, ui.sheet.pick)) return;
      resetDrafts(); save(); go('workout');
    },
    resume() { go('workout'); },
    closeWorkout() { leaveWorkout(); },
    staleFinish() { askFinish(); },
    staleDiscard() {
      confirmSheet({
        title: 'Discard this session?', body: 'Anything logged in it will be deleted. Your next session stays the same.',
        yes: 'Discard session', yesClass: 'danger',
        onYes() { S.active = null; save(); closeSheet(); toast('Session discarded.'); }
      });
    },

    bump(d) {
      const a = S.active; if (!a) return;
      const i = Number(d.i), e = a.entries[i], dr = draft(i);
      const f = d.f, dir = Number(d.d);
      const cur = C.parseNum(dr[f]);
      const base = isNaN(cur) ? 0 : cur;
      let nv;
      if (f === 'w') nv = Math.max(0, Math.min(500, Math.round((base + weightStep(e.ex, dir > 0 ? base : base - 0.01) * dir) * 100) / 100));
      else if (f === 'r') {
        const unit = C.EX[e.ex].unit;
        const step = unit === 'secs' ? 5 : 1;
        nv = Math.max(unit === 'reps' ? 1 : step, Math.round(base) + step * dir);
      }
      dr[f] = f === 'w' ? kg(nv) : String(nv);
      dr.err = null;
      render();
    },
    useWeight(d) {
      const dr = draft(Number(d.i));
      dr.w = d.w; dr.err = null; render();
      toast(`Weight set to ${d.w} kg.`);
    },

    log(d) {
      const a = S.active; if (!a) return;
      const now = Date.now();
      if (now - lastLogAt < 700) return;               // ignore accidental double taps
      const i = Number(d.i), e = a.entries[i], ex = C.EX[e.ex], dr = draft(i);
      const w = dr.w.trim() === '' ? (ex.kind === 'db' ? NaN : 0) : C.parseNum(dr.w);
      const r = C.parseNum(dr.r);
      if (!C.validWeight(w)) {
        dr.errF = 'w'; dr.err = dr.w.trim() === '' ? 'Enter the weight you used (0 for bodyweight).' : 'That weight doesn’t look right. Numbers only, e.g. 12.5';
        render(); return;
      }
      const set = { w, r, t: now };
      if (ex.kind === 'ruck') {
        const mi = dr.mi.trim() === '' ? NaN : C.parseNum(dr.mi);
        const mph = dr.mph.trim() === '' ? NaN : C.parseNum(dr.mph);
        if (!(r > 0 && r <= 600)) { dr.errF = 'r'; dr.err = 'Enter how many minutes you rucked.'; render(); return; }
        if (!(mi > 0 && mi <= 100)) { dr.errF = 'mi'; dr.err = 'Enter the distance in miles, e.g. 1.56'; render(); return; }
        if (dr.mph.trim() !== '' && !(mph > 0 && mph <= 20)) { dr.errF = 'mph'; dr.err = 'That pace doesn’t look right.'; render(); return; }
        set.r = Math.round(r * 10) / 10;
        set.mi = Math.round(mi * 100) / 100;
        set.mph = Math.round((mph > 0 ? mph : mi / (r / 60)) * 10) / 10;
      } else if (!C.validAmount(e.ex, r)) {
        dr.errF = 'r'; dr.err = ex.unit === 'secs' ? 'Enter how many seconds you held it (whole number).' : 'Enter how many reps you did (whole number).';
        render(); return;
      }
      lastLogAt = now;
      e.sets.push(set);
      if (a.sw && a.sw.i === i) a.sw = null;
      if (ex.kind !== 'ruck') startRest(C.restFor(a.phase, isLastInGroup(a, i)));
      save(); haptic(20); render();
      toast(`${exName(e.ex)} · set ${e.sets.length}: ${C.setText(e.ex, set)}`, {
        label: 'Undo', fn() {
          const k = e.sets.indexOf(set);
          if (k >= 0) { e.sets.splice(k, 1); a.restEnd = null; if (!e.sets.length) e.effort = null; save(); delete ui.drafts[i]; render(); }
        }
      });
    },

    effort(d) {
      const e = S.active.entries[Number(d.i)];
      e.effort = e.effort === d.v ? null : d.v;
      save(); render();
    },
    tips(d) { ui.tips[d.ex] = !tipsOpen(d.ex); render(); },

    swTog(d) {
      const a = S.active, i = Number(d.i);
      if (a.sw && a.sw.i === i) {
        const secs = swElapsed(a, i);
        const ex = C.EX[a.entries[i].ex];
        const dr = draft(i);
        dr.r = ex.unit === 'mins' ? String(Math.max(1, Math.round(secs / 6) / 10)) : String(Math.max(1, secs));
        a.sw = null;
      } else {
        a.sw = { i, start: Date.now() };
        a.restEnd = null;
      }
      save(); render();
    },

    quick(d) { const a = S.active; if (!a) return; startRest(Number(d.s)); save(); renderDock(); haptic(15); },
    restAdd() { const a = S.active; if (!a || !a.restEnd) return; a.restEnd = Math.max(a.restEnd, Date.now()) + 30000; a.restTotal = (a.restTotal || 0) + 30; ui.chimedFor = null; save(); renderDock(); },
    restSkip() { const a = S.active; if (!a) return; a.restEnd = null; save(); renderDock(); },

    editSet(d) {
      const e = S.active.entries[Number(d.i)];
      const st = e.sets[Number(d.k)]; if (!st) return;
      openSheet({ type: 'editset', i: Number(d.i), k: Number(d.k), ex: e.ex, w: kg(st.w), r: String(st.r), mi: st.mi != null ? String(st.mi) : '', mph: st.mph != null ? String(st.mph) : '', err: null });
    },
    saveSet() {
      const sh = ui.sheet, e = S.active.entries[sh.i], ex = C.EX[e.ex];
      const w = sh.w.trim() === '' ? 0 : C.parseNum(sh.w), r = C.parseNum(sh.r);
      const st = e.sets[sh.k];
      if (!C.validWeight(w)) { sh.err = 'Check the weight. Numbers only.'; render(); return; }
      if (ex.kind === 'ruck') {
        const mi = C.parseNum(sh.mi), mph = sh.mph.trim() === '' ? NaN : C.parseNum(sh.mph);
        if (!(r > 0 && r <= 600) || !(mi > 0 && mi <= 100)) { sh.err = 'Check the minutes and miles.'; render(); return; }
        st.w = w; st.r = Math.round(r * 10) / 10; st.mi = Math.round(mi * 100) / 100;
        st.mph = Math.round((mph > 0 && mph <= 20 ? mph : mi / (r / 60)) * 10) / 10;
      } else {
        if (!C.validAmount(e.ex, r)) { sh.err = ex.unit === 'secs' ? 'Check the seconds (whole number).' : 'Check the reps (whole number).'; render(); return; }
        st.w = w; st.r = r;
      }
      save(); delete ui.drafts[sh.i]; closeSheet(); toast('Set updated.');
    },
    deleteSet() {
      const sh = ui.sheet, e = S.active.entries[sh.i];
      e.sets.splice(sh.k, 1);
      if (!e.sets.length) e.effort = null;
      save(); delete ui.drafts[sh.i]; closeSheet(); toast('Set deleted.');
    },

    swapOpen(d) {
      const i = Number(d.i), e = S.active.entries[i];
      openSheet({ type: 'swap', i, base: e.base, pick: e.ex, keep: S.swaps[e.base] === e.ex && e.ex !== e.base });
    },
    swapPick(d) { ui.sheet.pick = d.ex; if (d.ex === ui.sheet.base) ui.sheet.keep = false; render(); },
    swapKeep() { ui.sheet.keep = !ui.sheet.keep; render(); },
    swapApply() {
      const sh = ui.sheet, e = S.active.entries[sh.i];
      if (e.sets.length && e.ex !== sh.pick) { closeSheet(); return; }
      e.ex = sh.pick;
      e.effort = null;
      if (sh.keep && sh.pick !== sh.base) S.swaps[sh.base] = sh.pick;
      else delete S.swaps[sh.base];
      // Same base elsewhere in this session follows along.
      S.active.entries.forEach(x => { if (x.base === sh.base && !x.sets.length) x.ex = sh.pick; });
      delete ui.drafts[sh.i];
      save(); closeSheet();
      toast(sh.pick === sh.base ? `Back to ${exName(sh.pick)}.` : sh.keep ? `Swapped to ${exName(sh.pick)} for good.` : `Swapped to ${exName(sh.pick)} for today.`);
    },
    unswap(d) { delete S.swaps[d.k]; save(); render(); toast(`Back to ${exName(d.k)}.`); },

    finish() { askFinish(); },

    session(d) { openSheet({ type: 'session', id: d.id }); },
    deleteSession(d) {
      const s = S.sessions.find(x => x.id === d.id); if (!s) return;
      confirmSheet({
        title: 'Delete this session?', body: sessionSets(s) ? 'Its sets will be removed from your history and charts.' : 'It will be removed from your history.',
        yes: 'Delete', yesClass: 'danger',
        onYes() { C.deleteSession(S, d.id); save(); closeSheet(); toast('Deleted.'); }
      });
    },

    pastOpen() { openSheet({ type: 'past', w: S.order[S.next], when: 0, mins: null }); },
    pastSet(d) {
      const sh = ui.sheet;
      if (d.k === 'w') sh.w = d.v;
      if (d.k === 'when') sh.when = Number(d.v);
      if (d.k === 'mins') sh.mins = d.v === '' ? null : Number(d.v);
      render();
    },
    pastSave() {
      const sh = ui.sheet;
      const wasNext = S.order[S.next] === sh.w;
      C.logPast(S, sh.w, C.addDays(today(), -sh.when), { mins: sh.mins });
      save(); closeSheet(); haptic(20);
      toast(`${wName(sh.w)} logged${wasNext ? `. Next up: ${wName(S.order[S.next])}` : ''}.`);
    },

    exercise(d) { go('exercise', { exId: d.ex }); },

    /* ---- plan & settings ---- */
    ordUp(d) { moveOrder(Number(d.i), -1); },
    ordDown(d) { moveOrder(Number(d.i), 1); },
    ordDel(d) {
      const i = Number(d.i);
      if (S.order.length <= 1) return;
      S.order.splice(i, 1);
      if (i < S.next) S.next--;
      if (S.next >= S.order.length) S.next = 0;
      save(); render();
    },
    ordAdd(d) { S.order.push(d.w); save(); render(); toast(`${wName(d.w)} added to the end.`); },
    ordNext(d) { S.next = Number(d.i); save(); render(); toast(`Next up: ${wName(S.order[S.next])}.`); },
    ordReset() {
      confirmSheet({
        title: 'Reset the order?', body: 'Back to Push + Legs → Ruck → Pull + Core → Climb Limit → Legs + Conditioning → Climb + Calisthenics, starting from Push + Legs.',
        yes: 'Reset order', onYes() { S.order = C.DEFAULT_ORDER.slice(); S.next = 0; save(); closeSheet(); }
      });
    },
    override(d) {
      const v = d.v === '' ? null : d.v;
      S.overrides[d.k] = v; save(); render();
    },
    autoResume() { S.overrides = { phase: null, variant: null }; save(); render(); toast('Back on the automatic schedule.'); },
    lastMonday() {
      const lm = C.addDays(C.mondayOf(today()), -7);
      confirmSheet({
        title: 'Start the programme last Monday?', body: `Week 1 becomes the week of ${fmtDate(lm, true)}, so this week is week 2. History is kept.`,
        yes: 'Set start date', onYes() { S.startDate = lm; S.overrides = { phase: null, variant: null }; save(); closeSheet(); toast(`Programme starts ${shortDate(lm)}.`); }
      });
    },
    restart() {
      confirmSheet({
        title: 'Restart from week 1?', body: 'Week 1 begins this week. Your history and charts are kept.', yes: 'Restart programme', yesClass: 'danger',
        onYes() { S.startDate = today(); S.overrides = { phase: null, variant: null }; S.next = 0; save(); closeSheet(); toast('Restarted. Week 1 begins today.'); }
      });
    },
    exportData() { exportData(); },
    importData() { const f = document.getElementById('importFile'); if (f) { f.value = ''; f.click(); } },
    wipe() {
      confirmSheet({
        title: 'Wipe everything?', body: 'All sessions, history and settings on this phone are deleted. Export first if in doubt.',
        yes: 'Wipe everything', yesClass: 'danger',
        onYes() {
          confirmSheet({
            title: 'Are you sure?', body: 'This can’t be undone.', yes: 'Yes, wipe it all', yesClass: 'danger', no: 'No, keep my data',
            onYes() {
              try { ['cs2_store', 'cs2_timers', 'cs2_day'].forEach(k => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
              S = C.freshState(); resetDrafts(); save(); go('home'); toast('Everything has been wiped.');
            }
          });
        }
      });
    },

    sheetYes() { const sh = ui.sheet; if (sh && sh.onYes) sh.onYes(); },
    sheetAlt() { const sh = ui.sheet; if (sh && sh.onAlt) sh.onAlt(); },
    sheetClose() { closeSheet(); },
    more() { ui.histN += 30; render(); },
    noop() {}
  };

  function moveOrder(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= S.order.length) return;
    [S.order[i], S.order[j]] = [S.order[j], S.order[i]];
    if (S.next === i) S.next = j; else if (S.next === j) S.next = i;
    save(); render();
  }

  function tipsOpen(exId) { return !!ui.tips[exId]; }

  function askFinish() {
    const a = S.active; if (!a) return;
    const total = C.loggedCount(a);
    if (C.needsSets(a) && !total) {
      confirmSheet({
        title: 'Nothing logged yet', body: 'There are no sets in this session, so there’s nothing to save. Your next session stays the same.',
        yes: 'Keep going', no: 'Not now', alt: 'Leave without saving', altClass: 'danger',
        onYes() { closeSheet(); if (ui.view !== 'workout') go('workout'); },
        onAlt() { S.active = null; save(); go('home'); }
      });
      return;
    }
    const missing = [...new Set(a.entries.filter(e => !e.sets.length).map(e => exName(e.ex)))];
    if (missing.length) {
      confirmSheet({
        title: 'Finish session?',
        body: `${listJoin(missing)} ${missing.length === 1 ? 'has' : 'have'} no sets and will show as skipped. Everything you logged is saved.`,
        yes: 'Finish session', no: 'Go back', onYes() { doFinish(); }
      });
      return;
    }
    doFinish();
  }
  function doFinish() {
    const done = C.finishSession(S);
    save(); resetDrafts();
    if (!done) { go('home'); return; }
    ui.doneId = done.id;
    haptic([40, 80, 40]);
    go('done');
  }

  /* =========================================================
     Backup
     ========================================================= */
  function markExported() { S.lastExport = today(); save(); render(); }
  function exportData() {
    const json = JSON.stringify(Object.assign({ app: 'ClimberSys', exported: new Date().toISOString() }, S), null, 1);
    const name = `climbersys_${today()}.json`;
    const download = () => {
      try {
        const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        const el = document.createElement('a');
        el.href = url; el.download = name; document.body.appendChild(el); el.click(); el.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        markExported(); toast('Backup saved to your downloads.');
      } catch (e) { toast('Couldn’t create the backup file.', null, 'err'); }
    };
    let file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'ClimberSys backup' })
        .then(() => { markExported(); toast('Backup shared.'); })
        .catch(err => { if (!err || err.name !== 'AbortError') download(); });
    } else download();
  }
  function onImportFile(file) {
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      let res = null;
      try { res = C.readBackup(JSON.parse(String(rd.result))); } catch (e) { res = null; }
      if (!res || !res.state) { toast('That file isn’t a ClimberSys backup.', null, 'err'); return; }
      const n = res.state.sessions.length;
      const extra = res.kind === 'legacy' && res.skipped ? ` ${res.skipped} unrecognised exercise log${res.skipped === 1 ? ' was' : 's were'} skipped.` : '';
      confirmSheet({
        title: 'Restore this backup?',
        body: `It has ${plural(n, 'session')}${res.kind !== 'backup' ? ' (converted from an older version)' : ''}. It replaces what’s on this phone now.${extra}`,
        yes: 'Restore backup',
        onYes() { S = res.state; resetDrafts(); save(); go('home'); toast('Backup restored.'); }
      });
    };
    rd.onerror = () => toast('Couldn’t read that file.', null, 'err');
    rd.readAsText(file);
  }

  /* =========================================================
     Shared bits
     ========================================================= */
  function header() {
    const pr = C.progress(S);
    const mon = C.mondayOf(today());
    const wk = S.sessions.filter(s => s.date >= mon && s.w !== 'rest').length;
    return `<header class="hdr"><div class="hdr-in">
      <h1 class="logo">CLIMBER<span>SYS</span></h1>
      <div class="hdr-right"><span class="chip mono">WK ${pr.week} · ${pr.variant}${pr.overridden ? ' · MANUAL' : ''}</span>
      ${wk ? `<span class="streak">${ic.flame}<b class="mono">${wk}</b><small>this wk</small></span>` : ''}</div>
    </div></header>`;
  }
  function tabbar() {
    const on = v => ui.view === v || (v === 'progress' && ui.view === 'exercise');
    const t = (v, label, icon) => `<button class="tab ${on(v) ? 'on' : ''}" data-a="tab" data-v="${v}">${icon}<span>${label}</span></button>`;
    return `<nav class="tabbar" aria-label="Main"><div class="tabbar-in">${t('home', 'Train', ic.dumbbell)}${t('progress', 'Progress', ic.chart)}${t('history', 'History', ic.calendar)}${t('plan', 'Plan', ic.map)}</div></nav>`;
  }
  function banners() {
    return storageBroken ? `<div class="banner err">This browser isn’t letting the app save. If you’re in private browsing, switch to a normal tab or install the app.</div>` : '';
  }
  function sessionRow(s) {
    const n = sessionSets(s);
    const bits = [fmtDate(s.date)];
    if (s.w !== 'rest' && C.WORKOUTS[s.w].type === 'lift') bits.push(`${s.variant}`);
    if (n) bits.push(plural(n, 'set'));
    if (s.dur) bits.push(C.fmtDur(s.dur));
    return `<button class="li" data-a="session" data-id="${esc(s.id)}"><span class="dot ${wKind(s.w)}">${wIcon(s.w)}</span><span class="grow"><span class="t">${esc(wName(s.w))}</span><br><span class="s">${esc(bits.join(' · '))}</span></span>${ic.right}</button>`;
  }
  function dayMarks() {
    const m = {};
    for (const s of S.sessions) (m[s.date] = m[s.date] || []).push(s);
    return m;
  }

  /* =========================================================
     Train (home)
     ========================================================= */
  function vHome() {
    const a = S.active;
    const pr = C.progress(S);
    const ph = C.PHASES[pr.phase];
    let html = `${header()}<div class="view">${banners()}`;

    if (S.migratedFrom === 'cs2_store' && !S.seenWelcome) {
      html += `<div class="card note-card"><b>New version.</b> Your history came across. Sessions now go in order instead of on set days: do the next one whenever you train, and the order carries on. Swaps, form videos and weight suggestions are on every exercise.
        <button class="link" data-a="dismissWelcome">Got it</button></div>`;
    }

    if (a) {
      const stale = Date.now() - a.start > 8 * 3600e3;
      const n = C.loggedCount(a);
      html += `<section class="hero">
        <div class="eyebrow">${stale ? 'Unfinished · ' + esc(fmtDate(a.date)) : 'In progress'}</div>
        <h2 class="hero-t">${esc(wName(a.w))}${C.WORKOUTS[a.w].type === 'lift' ? ` · ${a.variant}` : ''}</h2>
        <p>${C.needsSets(a) ? `${plural(n, 'set')} logged so far` : 'Started ' + esc(new Date(a.start).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))}</p>
        <button class="big-btn white" data-a="resume">${ic.play} Resume session</button>
        ${stale ? `<div class="btns"><button class="big-btn glass" data-a="staleFinish">Finish &amp; save</button><button class="big-btn glass" data-a="staleDiscard">Discard</button></div>` : ''}
      </section>`;
    } else {
      const wId = S.order[S.next];
      const w = C.WORKOUTS[wId];
      const groups = C.plan(S, wId, pr.phase, pr.variant);
      html += `<section class="hero">
        <div class="eyebrow">Next up · ${S.next + 1} of ${S.order.length}</div>
        <h2 class="hero-t">${esc(w.name)}${w.type === 'lift' ? ` · ${pr.variant}` : ''}</h2>
        <p>${esc(w.type === 'lift' ? `${ph.title} · ${ph.range.join('–')} reps · 0–1 RIR` : w.desc)}</p>
        ${groups.length ? `<div class="pills">${groups.map(g => `<span class="pill">${esc(g.map(exName).join(' + '))}</span>`).join('')}</div>` : ''}
        <button class="big-btn white" data-a="start">${ic.play} Start ${esc(w.name)}</button>
        <button class="link light" data-a="pickOpen">Do a different session</button>
      </section>`;
    }

    // This week
    const mon = C.mondayOf(today());
    const marks = dayMarks();
    html += `<div class="section"><div class="eyebrow">This week</div><div class="week">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((dn, k) => {
      const iso = C.addDays(mon, k);
      const ss = marks[iso] || [];
      const s = ss.find(x => x.w !== 'rest') || ss[0];
      return `<div class="day ${s ? 'done ' + wKind(s.w) : ''} ${iso === today() ? 'today' : ''}" title="${esc(ss.map(x => wName(x.w)).join(', '))}"><span class="day-name">${dn}</span><span class="day-ic">${s ? wIcon(s.w) : `<b>${C.parseIso(iso).getDate()}</b>`}</span>${ss.length > 1 ? `<i class="day-n">${ss.length}</i>` : ''}</div>`;
    }).join('')}</div>
    <button class="big-btn ghost mt" data-a="pastOpen">${ic.plus} Log a session I did without the app</button></div>`;

    // Programme
    const pct = Math.min(100, pr.week / C.PROGRAMME_WEEKS * 100);
    html += `<div class="section"><button class="card wide" data-a="tab" data-v="plan">
      <div class="row-between"><span class="eyebrow">Programme · week ${pr.week} of ${C.PROGRAMME_WEEKS}</span>${ic.right}</div>
      <div class="phase-name">${esc(ph.title)}</div>
      <div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>
    </button></div>`;

    // Backup nudge
    const since = S.lastExport ? C.daysBetween(S.lastExport, today()) : Infinity;
    if (S.sessions.length >= 6 && since > 30) {
      html += `<div class="section"><div class="banner">Your training lives only on this phone. <button class="link" data-a="tab" data-v="plan">Export a backup</button> now and then.</div></div>`;
    }

    const recent = S.sessions.slice(-3).reverse();
    if (recent.length) html += `<div class="section"><div class="row-between"><span class="eyebrow">Recent</span><button class="link small" data-a="tab" data-v="history">All history</button></div><div class="list">${recent.map(sessionRow).join('')}</div></div>`;
    html += `</div>${tabbar()}`;
    return html;
  }
  A.dismissWelcome = () => { S.seenWelcome = true; save(); render(); };

  /* =========================================================
     Workout
     ========================================================= */
  function vWorkout() {
    const a = S.active;
    if (!a) { ui.view = 'home'; return vHome(); }
    const w = C.WORKOUTS[a.w];
    const ph = C.PHASES[a.phase];
    let html = `<div class="view no-tabs">${banners()}
      <div class="wtop">
        <button class="iconbtn" data-a="closeWorkout" aria-label="Back to Train (your session is saved)">${ic.x}</button>
        <div class="ttl"><b>${esc(w.name)}${w.type === 'lift' ? ` · ${a.variant}` : ''}</b><span><span id="elapsed" class="mono">${C.fmtDur((Date.now() - a.start) / 1000)}</span>${w.type === 'lift' ? ` · ${esc(ph.title.split(' · ')[0])} · ${ph.range.join('–')} reps · 0–1 RIR` : ''}</span></div>
        <button class="btn-sm" data-a="finish">Finish</button>
      </div>`;

    if (w.type === 'lift') {
      html += `<p class="goal"><b>Goal</b> ${esc(ph.blurb)}</p>`;
    } else {
      html += `<p class="goal"><b>Goal</b> ${esc(w.desc)}</p>`;
    }

    html += `<div class="quick"><span class="tb-label-sm">Rest timer</span><span class="row-gap">${C.QUICK_TIMERS.map(s => `<button class="btn-sm mono" data-a="quick" data-s="${s}">${s}s</button>`).join('')}</span></div>`;

    if (a.entries.length) {
      const groups = [];
      a.entries.forEach((e, i) => { (groups[e.g] = groups[e.g] || []).push(i); });
      html += `<div class="stack-lg">${groups.filter(Boolean).map((idxs, gi) => idxs.length > 1
        ? `<div class="superset"><span class="ss-tag">Superset ${gi + 1}</span>${idxs.map(i => exCard(a, i)).join('')}</div>`
        : `<div class="single">${exCard(a, idxs[0])}</div>`).join('')}</div>`;
    } else {
      html += `<div class="card mt"><label class="field-l" for="note">Notes (optional)</label>
        <textarea id="note" data-in="note" rows="3" placeholder="${w.icon === 'climb' ? 'Problems sent, grades, how the fingers felt…' : 'How it went…'}">${esc(a.note)}</textarea></div>`;
    }

    html += `<div class="complete-zone"><button class="big-btn dark" data-a="finish">${ic.flag} Finish session</button>
      <p class="hint-c">Everything saves as you go. You can close the app and come back.</p></div>`;
    html += `</div><div class="dock" id="dock">${dockInner()}</div>`;
    return html;
  }

  function exCard(a, i) {
    const e = a.entries[i], ex = C.EX[e.ex];
    const range = C.rangeFor(a.phase, e.ex);
    const last = C.lastResult(S, e.ex);
    const sg = C.suggest(e.ex, last, range);
    const dr = draft(i);
    const open = tipsOpen(e.ex);
    const swapped = e.ex !== e.base;
    const unitLbl = ex.unit === 'secs' ? 'Secs' : ex.unit === 'mins' ? 'Mins' : 'Reps';
    const wLbl = ex.loadLabel || (ex.kind === 'db' ? 'Weight kg' : 'Weight kg');
    const hasSw = ex.unit !== 'reps';

    let h = `<div class="ex-card ${e.sets.length ? 'has-sets' : ''}" id="ex-${i}">
      <div class="ex-head"><div class="grow"><h3 class="ex-name">${esc(ex.name)}${ex.unit !== 'reps' ? `<span class="ex-unit"> · ${ex.kind === 'ruck' ? 'miles + mins' : ex.unit}</span>` : ''}</h3>
        ${swapped ? `<span class="tag-amber">Instead of ${esc(exName(e.base))}</span>` : ''}
        ${range ? `<span class="ex-target mono">${range.join('–')} reps</span>` : ''}${ex.note ? `<span class="ex-note">${esc(ex.note)}</span>` : ''}</div>
        ${e.sets.length ? `<span class="count mono">${e.sets.length}</span>` : ''}</div>
      <div class="ex-tools">
        <a class="tool-btn" href="${videoUrl(e.ex)}" target="_blank" rel="noopener noreferrer">${ic.play} Watch</a>
        ${C.SWAPS[e.base] && C.SWAPS[e.base].length > 1 ? `<button class="tool-btn" data-a="swapOpen" data-i="${i}" ${e.sets.length ? 'disabled' : ''}>${ic.swap} Swap</button>` : ''}
        <button class="tool-btn ${open ? 'on' : ''}" data-a="tips" data-ex="${e.ex}" aria-expanded="${open}">${ic.info} Tips</button>
      </div>`;
    if (open) h += `<div class="cues"><ol>${ex.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ol><p class="cue-by">Video: ${esc(ex.video.by)} · opens YouTube</p></div>`;

    // Last time + suggestion
    const showUse = sg.weight != null && sg.kind !== 'same' && sg.kind !== 'start' && kg(sg.weight) !== dr.w && ex.kind !== 'ruck';
    h += `<div class="lastbox ${sg.kind}">
      ${last ? `<span class="lastbox-label">Last · ${esc(fmtDate(last.date))}</span><span class="mono lastbox-sets">${esc(C.setsText(e.ex, last.sets))}</span>` : ''}
      <span class="sg">${sg.kind === 'up' ? '↑ ' : sg.kind === 'down' ? '↓ ' : ''}${esc(sg.title)}</span><span class="sd">${esc(sg.detail)}${sg.needsCheck ? ' Only if the last set still had clean form.' : ''}</span>
      ${showUse ? `<button class="btn-sm teal" data-a="useWeight" data-i="${i}" data-w="${kg(sg.weight)}">Use ${kg(sg.weight)} kg</button>` : ''}
    </div>`;

    // Logged sets
    if (e.sets.length) {
      h += `<div class="ts-chips">${e.sets.map((s, k) => `<button class="ts-chip mono" data-a="editSet" data-i="${i}" data-k="${k}" aria-label="Edit set ${k + 1}"><i>${k + 1}</i>${esc(C.setText(e.ex, s))}</button>`).join('')}</div>`;
    }

    // Stopwatch for timed things
    if (hasSw) {
      const on = a.sw && a.sw.i === i;
      h += `<div class="swbox"><span class="mono sw-time">${ic.clock}<span id="sw-${i}">${C.fmtDur(swElapsed(a, i))}</span></span>
        <button class="btn-sm ${on ? 'amber' : ''}" data-a="swTog" data-i="${i}">${on ? 'Stop' : 'Time it'}</button></div>`;
    }

    // Inputs
    const stepper = (f, label, val, mode, step) => `<div class="field ${dr.err && dr.errF === f ? 'bad' : ''}"><label for="in-${i}-${f}">${label}</label>
      <div class="ctl">${step ? `<button class="step" data-a="bump" data-i="${i}" data-f="${f}" data-d="-1" aria-label="Less">−</button>` : ''}
      <input id="in-${i}-${f}" data-in="d" data-i="${i}" data-f="${f}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" placeholder="${f === 'mph' && dr.mi && dr.r ? autoMph(dr) : '0'}" value="${esc(dr[f])}">
      ${step ? `<button class="step" data-a="bump" data-i="${i}" data-f="${f}" data-d="1" aria-label="More">+</button>` : ''}</div></div>`;
    if (ex.kind === 'ruck') {
      h += `<div class="inputs four">${stepper('w', 'Pack kg', 'w', 'decimal', false)}${stepper('mi', 'Miles', 'mi', 'decimal', false)}${stepper('r', 'Mins', 'r', 'decimal', false)}${stepper('mph', 'MPH', 'mph', 'decimal', false)}</div>`;
    } else {
      h += `<div class="inputs">${stepper('w', wLbl, 'w', 'decimal', true)}${stepper('r', unitLbl, 'r', 'numeric', true)}</div>`;
    }
    if (dr.err) h += `<p class="hint" role="alert">${esc(dr.err)}</p>`;
    h += `<button class="log-btn" data-a="log" data-i="${i}">${ic.plus} Log ${ex.kind === 'ruck' ? 'ruck' : 'set ' + (e.sets.length + 1)}</button>`;

    // Effort check
    if (e.sets.length && ex.kind !== 'ruck' && ex.kind !== 'hold') {
      const opts = [['ok', '0–1 left'], ['easy', '2+ left'], ['form', 'Form broke']];
      h += `<div class="effort"><span class="effort-q">Last set: reps left in the tank?</span><div class="seg">${opts.map(o => `<button class="${e.effort === o[0] ? 'on' : ''}" data-a="effort" data-i="${i}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div></div>`;
    }
    h += `</div>`;
    return h;
  }
  function autoMph(dr) {
    const mi = C.parseNum(dr.mi), m = C.parseNum(dr.r);
    return mi > 0 && m > 0 ? (mi / (m / 60)).toFixed(1) : '0';
  }

  function dockInner() {
    const a = S.active;
    if (!a || !a.restEnd) return '';
    const left = (a.restEnd - Date.now()) / 1000;
    if (left <= 0) {
      return `<div class="restbar over"><div class="restbar-in"><span class="restbar-label">${ic.clock} REST OVER</span><span class="restbar-time">Go</span><span class="restbar-btns"><button class="rb-btn" data-a="restSkip">OK</button></span></div></div>`;
    }
    const pct = a.restTotal ? Math.max(0, Math.min(100, left / a.restTotal * 100)) : 0;
    return `<div class="restbar" role="timer"><div class="restbar-fill" id="restBar" style="width:${pct}%"></div><div class="restbar-in">
      <span class="restbar-label">${ic.clock} REST</span><span class="restbar-time mono" id="restTm">${mmss(left)}</span>
      <span class="restbar-btns"><button class="rb-btn" data-a="restAdd">+30s</button><button class="rb-btn" data-a="restSkip">Skip</button></span></div></div>`;
  }
  function renderDock() { const d = document.getElementById('dock'); if (d) d.innerHTML = dockInner(); }

  /* =========================================================
     Done
     ========================================================= */
  function vDone() {
    const s = S.sessions.find(x => x.id === ui.doneId);
    if (!s) { ui.view = 'home'; return vHome(); }
    const w = C.WORKOUTS[s.w];
    const n = sessionSets(s);
    const mon = C.mondayOf(today());
    const wk = S.sessions.filter(x => x.date >= mon && x.w !== 'rest').length;
    const nx = S.order[S.next];
    return `<div class="view no-tabs">
      <div class="celebrate"><div class="badge-done">${ic.check}</div><h2 class="hero-t dark">${esc(w.name)} done</h2>
      <p class="mut">${[n ? plural(n, 'set') : '', s.dur ? C.fmtDur(s.dur) : '', `${plural(wk, 'session')} this week`].filter(Boolean).join(' · ')}</p></div>
      ${s.entries.length ? `<div class="section"><div class="eyebrow">What you did</div><div class="list">${s.entries.map(e => `<div class="li"><span class="grow"><span class="t">${esc(exName(e.ex))}</span><br><span class="s mono">${e.sets.length ? esc(C.setsText(e.ex, e.sets)) : 'Skipped'}</span></span>${e.sets.length ? `<span class="dot lift">${ic.check}</span>` : ''}</div>`).join('')}</div></div>` : ''}
      ${s.note ? `<div class="section"><div class="card"><span class="eyebrow">Notes</span><p class="mt-s">${esc(s.note)}</p></div></div>` : ''}
      <div class="section"><div class="card"><span class="eyebrow">Next time</span><div class="row-gap mt-s"><span class="dot ${wKind(nx)}">${wIcon(nx)}</span><b>${esc(wName(nx))}</b></div></div></div>
      <div class="section"><button class="big-btn teal" data-a="tab" data-v="home">Done</button></div>
    </div>`;
  }

  /* =========================================================
     Progress
     ========================================================= */
  function metricFor(exId, h) {
    const ex = C.EX[exId];
    if (ex.kind === 'ruck') {
      const useMi = h.some(x => x.sets.some(s => s.mi));
      return { label: useMi ? 'Longest ruck (miles)' : 'Longest ruck (mins)', unit: useMi ? ' mi' : ' min', val: sets => Math.max(...sets.map(s => useMi ? (s.mi || 0) : s.r)) };
    }
    if (ex.kind === 'hold') return { label: 'Longest hold (seconds)', unit: 's', val: sets => Math.max(...sets.map(s => s.r)) };
    const useW = h.some(x => x.sets.some(s => s.w > 0));
    if (useW) return { label: ex.kind === 'body' ? 'Most added weight (kg)' : 'Heaviest set (kg)', unit: ' kg', val: sets => Math.max(...sets.map(s => s.w)) };
    return { label: 'Most reps in a set', unit: '', val: sets => Math.max(...sets.map(s => s.r)) };
  }
  function sparkline(pts) {
    if (pts.length < 2) return '';
    const min = Math.min(...pts), max = Math.max(...pts), W = 56, H = 24, span = max - min || 1;
    const d = pts.map((v, k) => `${k ? 'L' : 'M'}${(k / (pts.length - 1) * W).toFixed(1)},${(H - 3 - (v - min) / span * (H - 6)).toFixed(1)}`).join(' ');
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" class="spark-mini"><path d="${d}" fill="none" stroke="var(--teal)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  function vProgress() {
    const pr = C.progress(S);
    const real = S.sessions.filter(s => s.w !== 'rest');
    const mon = C.mondayOf(today());
    const thisWeek = real.filter(s => s.date >= mon).length;
    let html = `${header()}<div class="view">${banners()}
      <div class="tiles">
        <div class="tile"><b class="mono">${real.length}</b><span>Sessions</span></div>
        <div class="tile"><b class="mono">${thisWeek}</b><span>This week</span></div>
        <div class="tile"><b class="mono">${pr.week}<small>/${C.PROGRAMME_WEEKS}</small></b><span>Week</span></div>
      </div>`;
    // Exercises in programme order
    const order = [];
    for (const ph of Object.values(C.PHASES)) for (const wId of Object.keys(ph.plan)) for (const v of ['A', 'B']) ph.plan[wId][v].forEach(g => g.forEach(x => (C.SWAPS[x] || [x]).forEach(id => { if (!order.includes(id)) order.push(id); })));
    if (!order.includes('ruck_ex')) order.push('ruck_ex');
    Object.keys(C.EX).forEach(id => { if (!order.includes(id)) order.push(id); });
    const rows = order.map(id => ({ id, h: C.history(S, id) })).filter(x => x.h.length);
    html += `<div class="section"><div class="eyebrow">Your exercises</div>`;
    if (!rows.length) html += `<div class="card center-note">Your exercises appear here after your first session.</div>`;
    else html += `<div class="list">${rows.map(x => {
      const m = metricFor(x.id, x.h);
      const pts = x.h.slice(0, 10).reverse().map(y => m.val(y.sets));
      return `<button class="li" data-a="exercise" data-ex="${x.id}"><span class="grow"><span class="t">${esc(exName(x.id))}</span><br><span class="s mono">${esc(C.setsText(x.id, x.h[0].sets))} · ${esc(fmtDate(x.h[0].date))}</span></span>${sparkline(pts)}${ic.right}</button>`;
    }).join('')}</div>`;
    html += `</div></div>${tabbar()}`;
    return html;
  }

  function vExercise() {
    const id = ui.exId, ex = C.EX[id];
    if (!ex) { ui.view = 'progress'; return vProgress(); }
    const h = C.history(S, id);
    const m = metricFor(id, h);
    const best = h.length ? Math.max(...h.map(x => m.val(x.sets))) : null;
    const effortTxt = { ok: '0–1 left', easy: '2+ left', form: 'Form broke' };
    const fmtV = v => ex.kind === 'hold' ? C.fmtSecs(v) : (Math.round(v * 100) / 100) + m.unit;
    let html = `<div class="view"><div class="top-row"><button class="iconbtn" data-a="back" aria-label="Back">${ic.left}</button><span class="eyebrow">Your exercises</span></div>
      <h2 class="view-title big">${esc(ex.name)}</h2>
      <div class="ex-tools mt"><a class="tool-btn" href="${videoUrl(id)}" target="_blank" rel="noopener noreferrer">${ic.play} Watch how</a><button class="tool-btn ${tipsOpen(id) ? 'on' : ''}" data-a="tips" data-ex="${id}">${ic.info} Tips</button></div>
      ${tipsOpen(id) ? `<div class="cues"><ol>${ex.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ol><p class="cue-by">Video: ${esc(ex.video.by)}</p></div>` : ''}
      <div class="tiles two mt"><div class="tile"><b class="mono">${h.length}</b><span>Sessions</span></div><div class="tile"><b class="mono">${best != null ? esc(fmtV(best)) : '–'}</b><span>Best</span></div></div>
      <div class="section"><div class="eyebrow">${esc(m.label)}</div><div class="card chart">${chart(h, m, fmtV)}</div></div>
      <div class="section"><div class="eyebrow">History</div><div class="list hist">${h.map(x => `<div class="li"><span class="when">${esc(shortDate(x.date))}</span><span class="grow"><span class="t mono">${esc(C.setsText(id, x.sets))}</span>${x.effort ? `<br><span class="s">${effortTxt[x.effort]}</span>` : ''}</span><span class="chip mono">${x.phase === 'p2' ? 'P2' : 'P1'}</span></div>`).join('') || '<div class="center-note">No sets yet.</div>'}</div></div>
    </div>${tabbar()}`;
    return html;
  }

  function chart(h, m, fmtV) {
    const data = h.slice().reverse().map(x => ({ d: x.date, v: m.val(x.sets) }));
    if (data.length < 2) return `<p class="hint-c">The chart appears after two sessions of this exercise.</p>`;
    const W = 320, H = 150, pl = 40, pr = 10, pt = 12, pb = 24;
    let min = Math.min(...data.map(p => p.v)), max = Math.max(...data.map(p => p.v));
    if (max === min) { max += 1; min = Math.max(0, min - 1); }
    const x = k => pl + k / (data.length - 1) * (W - pl - pr);
    const y = v => pt + (1 - (v - min) / (max - min)) * (H - pt - pb);
    const line = data.map((p, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
    const area = `${line} L${x(data.length - 1).toFixed(1)},${H - pb} L${x(0).toFixed(1)},${H - pb} Z`;
    const ticks = [min, (min + max) / 2, max];
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(m.label)} over time">
      ${ticks.map(t => `<line x1="${pl}" x2="${W - pr}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" stroke="var(--line-soft)"/><text x="${pl - 6}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--faint)" font-family="var(--mono)">${esc(fmtV(Math.round(t * 10) / 10).replace(/ (kg|mi|min)$/, ''))}</text>`).join('')}
      <path d="${area}" fill="var(--teal-soft)"/>
      <path d="${line}" fill="none" stroke="var(--teal)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      ${data.map((p, k) => `<circle cx="${x(k).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3.4" fill="#fff" stroke="var(--teal)" stroke-width="2"/>`).join('')}
      <text x="${pl}" y="${H - 6}" font-size="10.5" fill="var(--faint)">${esc(shortDate(data[0].d))}</text>
      <text x="${W - pr}" y="${H - 6}" font-size="10.5" fill="var(--faint)" text-anchor="end">${esc(shortDate(data[data.length - 1].d))}</text>
    </svg>`;
  }

  /* =========================================================
     History
     ========================================================= */
  function vHistory() {
    const t = today();
    const marks = dayMarks();
    const start = C.addDays(C.mondayOf(t), -35);
    let html = `${header()}<div class="view">${banners()}
      <div class="eyebrow">Last 6 weeks</div><div class="card">
        <div class="cal-head">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}</div>
        <div class="cal">${Array.from({ length: 42 }, (_, k) => {
          const iso = C.addDays(start, k);
          const ss = marks[iso] || [];
          const kinds = [...new Set(ss.map(s => wKind(s.w)))];
          const cls = iso > t ? 'future' : kinds.length > 1 ? 'multi' : kinds[0] || '';
          return `<i class="${cls} ${iso === t ? 'today' : ''}" title="${esc(iso + (ss.length ? ': ' + ss.map(s => wName(s.w)).join(', ') : ''))}"></i>`;
        }).join('')}</div>
        <div class="legend"><span><i class="lift"></i>Lift</span><span><i class="climb"></i>Climb</span><span><i class="ruck"></i>Ruck</span><span><i class="rest"></i>Rest</span></div>
      </div>
      <button class="big-btn ghost mt" data-a="pastOpen">${ic.plus} Log a session I did without the app</button>`;
    const all = S.sessions.slice().reverse();
    if (!all.length) html += `<div class="card center-note mt">No history yet. Finish a session and it lands here.</div>`;
    else {
      html += `<div class="section"><div class="eyebrow">All sessions</div><div class="list">${all.slice(0, ui.histN).map(sessionRow).join('')}</div>`;
      if (all.length > ui.histN) html += `<button class="big-btn ghost mt" data-a="more">Show more</button>`;
      html += `</div>`;
    }
    html += `</div>${tabbar()}`;
    return html;
  }

  /* =========================================================
     Plan & settings
     ========================================================= */
  function vPlan() {
    const pr = C.progress(S);
    const pct = Math.min(100, pr.week / C.PROGRAMME_WEEKS * 100);
    let html = `${header()}<div class="view">${banners()}
      <section class="card">
        <div class="eyebrow mb8">Programme · week ${pr.week} of ${C.PROGRAMME_WEEKS}</div>
        <div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>
        ${Object.values(C.PHASES).map(p => `<div class="phase-card ${pr.phase === p.id ? 'on' : ''}"><div class="row-between"><b>${esc(p.title)}</b><span class="chip mono">${esc(p.weeks)}</span></div><p class="phase-blurb">${esc(p.blurb)}</p>${pr.phase === p.id ? '<span class="phase-now">Current phase</span>' : ''}</div>`).join('')}
        <p class="hint">Phase and A/B variant change automatically every Monday, counted from ${esc(fmtDate(C.mondayOf(S.startDate), true))}.</p>
      </section>`;

    // Order
    const addable = Object.keys(C.WORKOUTS).filter(id => C.WORKOUTS[id].type !== 'rest');
    html += `<div class="section"><div class="eyebrow">Session order</div><div class="card">
      <p class="hint mb8">No set days. Do the next session whenever you train; the order only moves on when you finish one. Tap a session to make it next.</p>
      <div class="order">${S.order.map((id, i) => `<div class="ord-row ${i === S.next ? 'next' : ''}">
        <button class="ord-main" data-a="ordNext" data-i="${i}"><span class="ord-n mono">${i + 1}</span><span class="dot ${wKind(id)}">${wIcon(id)}</span><span class="grow"><b>${esc(wName(id))}</b>${i === S.next ? '<span class="tag-teal">Next</span>' : ''}</span></button>
        <button class="icon-btn" data-a="ordUp" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Move up">${ic.up}</button>
        <button class="icon-btn" data-a="ordDown" data-i="${i}" ${i === S.order.length - 1 ? 'disabled' : ''} aria-label="Move down">${ic.down}</button>
        <button class="icon-btn" data-a="ordDel" data-i="${i}" ${S.order.length <= 1 ? 'disabled' : ''} aria-label="Remove">${ic.x}</button>
      </div>`).join('')}</div>
      <div class="eyebrow mt mb8">Add a session</div>
      <div class="chips">${addable.map(id => `<button class="chip-b" data-a="ordAdd" data-w="${id}">${ic.plus} ${esc(wName(id))}</button>`).join('')}</div>
      <button class="big-btn ghost mt" data-a="ordReset">Reset to default order</button>
    </div></div>`;

    // Swaps
    const sw = Object.keys(S.swaps);
    html += `<div class="section"><div class="eyebrow">Your swaps</div>`;
    html += sw.length
      ? `<div class="list">${sw.map(k => `<div class="li"><span class="grow"><span class="t">${esc(exName(S.swaps[k]))}</span><br><span class="s">Instead of ${esc(exName(k))}</span></span><button class="btn-sm" data-a="unswap" data-k="${k}">Switch back</button></div>`).join('')}</div>`
      : `<div class="card hint">None yet. During a session tap <b>Swap</b> on an exercise and tick “Use this from now on” to change it for good.</div>`;
    html += `</div>`;

    // Overrides & dates
    const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${(S.overrides[k] || '') === v ? 'on' : ''}" data-a="override" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
    html += `<div class="section"><div class="eyebrow">Manual override</div><div class="card">
      <p class="hint mb8">Only if you need to force a specific week. Otherwise leave both on Auto.</p>
      <div class="seg-row"><span class="seg-label">Phase</span>${seg('phase', [['', 'Auto'], ['p1', '1'], ['p2', '2']])}</div>
      <div class="seg-row"><span class="seg-label">Variant</span>${seg('variant', [['', 'Auto'], ['A', 'A'], ['B', 'B']])}</div>
      ${pr.overridden ? `<button class="big-btn dark mt" data-a="autoResume">Resume auto schedule</button>` : ''}
      <button class="big-btn ghost mt" data-a="lastMonday">${ic.calendar} Start programme last Monday</button>
    </div></div>`;

    // Backup
    const since = S.lastExport ? C.daysBetween(S.lastExport, today()) : null;
    html += `<div class="section"><div class="eyebrow">Backup</div><div class="card">
      <div class="btns"><button class="big-btn ghost" data-a="exportData">${I('<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>')} Export</button>
      <button class="big-btn ghost" data-a="importData">${I('<path d="M12 3v12"/><path d="M17 8l-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>')} Import</button></div>
      <p class="hint mt">${since == null ? 'No export yet. Take one occasionally as insurance.' : `Last export ${since === 0 ? 'today' : plural(since, 'day') + ' ago'}.`} Imports accept this app’s backups and older ClimberSys exports.</p>
      <input type="file" id="importFile" accept="application/json,.json" class="hide">
    </div></div>`;

    html += `<div class="section"><section class="card danger"><div class="eyebrow red mb8">Danger zone</div>
      <button class="big-btn ghost" data-a="restart">${ic.left} Restart programme from week 1</button>
      <button class="big-btn ghost mt" data-a="wipe">${ic.x} Wipe everything</button>
    </section></div>
    <p class="foot">ClimberSys · works offline once installed${S.migratedFrom === 'cs2_store' ? ' · the previous version’s data is still kept on this phone as a fallback' : ''}</p>`;
    html += `</div>${tabbar()}`;
    return html;
  }

  /* =========================================================
     Sheets
     ========================================================= */
  function sheetHtml() {
    const sh = ui.sheet; if (!sh) return '';
    let body = '';
    if (sh.type === 'confirm') {
      body = `<h2>${esc(sh.title)}</h2><p class="mut">${esc(sh.body)}</p><div class="acts">
        <button class="big-btn ${sh.yesClass === 'danger' ? 'red' : 'teal'}" data-a="sheetYes">${esc(sh.yes)}</button>
        ${sh.alt ? `<button class="big-btn ${sh.altClass === 'danger' ? 'red-ghost' : 'ghost'}" data-a="sheetAlt">${esc(sh.alt)}</button>` : ''}
        <button class="big-btn ghost" data-a="sheetClose">${esc(sh.no)}</button></div>`;
    } else if (sh.type === 'editset') {
      const ex = C.EX[sh.ex];
      const f = (k, label, mode) => `<div class="field"><label for="sh-${k}">${label}</label><div class="ctl"><input id="sh-${k}" data-in="sh" data-f="${k}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" value="${esc(sh[k])}"></div></div>`;
      body = `<h2>Edit set ${sh.k + 1}</h2><p class="mut">${esc(ex.name)}</p>
        <div class="inputs ${ex.kind === 'ruck' ? 'four' : ''} mt">${f('w', ex.kind === 'ruck' ? 'Pack kg' : (ex.loadLabel || 'Weight kg'), 'decimal')}${ex.kind === 'ruck' ? f('mi', 'Miles', 'decimal') : ''}${f('r', ex.unit === 'secs' ? 'Secs' : ex.unit === 'mins' ? 'Mins' : 'Reps', ex.unit === 'mins' ? 'decimal' : 'numeric')}${ex.kind === 'ruck' ? f('mph', 'MPH', 'decimal') : ''}</div>
        ${sh.err ? `<p class="hint">${esc(sh.err)}</p>` : ''}
        <div class="acts"><button class="big-btn teal" data-a="saveSet">Save</button><button class="big-btn red-ghost" data-a="deleteSet">Delete this set</button><button class="big-btn ghost" data-a="sheetClose">Cancel</button></div>`;
    } else if (sh.type === 'swap') {
      const e = S.active.entries[sh.i];
      const locked = e.sets.length > 0;
      body = `<h2>Swap exercise</h2><p class="mut">Kit missing or something doesn’t feel right? Pick another exercise for the same muscles. Each one keeps its own history.</p><div class="mt">
        ${C.SWAPS[sh.base].map(id => { const l = C.lastResult(S, id); return `<button class="opt ${sh.pick === id ? 'on' : ''}" data-a="swapPick" data-ex="${id}"><span class="radio"></span><span class="grow"><span class="t">${esc(exName(id))}${id === sh.base ? ' <span class="mut small">(planned)</span>' : ''}</span><br><span class="s">${l ? 'Last: ' + esc(C.setsText(id, l.sets)) : 'Not done yet'}</span></span></button>`; }).join('')}</div>
        ${sh.pick !== sh.base ? `<label class="check"><input type="checkbox" data-a="swapKeep" ${sh.keep ? 'checked' : ''}> Use this from now on</label>` : ''}
        ${locked ? `<p class="hint">You’ve already logged sets here. Delete them first to swap.</p>` : ''}
        <div class="acts"><button class="big-btn teal" data-a="swapApply" ${locked ? 'disabled' : ''}>Use ${esc(exName(sh.pick))}</button><button class="big-btn ghost" data-a="sheetClose">Cancel</button></div>`;
    } else if (sh.type === 'pickstart') {
      const pr = C.progress(S);
      const ids = [...new Set([...S.order, ...Object.keys(C.WORKOUTS).filter(id => C.WORKOUTS[id].type !== 'rest')])];
      body = `<h2>Which session?</h2><p class="mut">Pick any. If it’s in your order, the order carries on from the one after it.</p><div class="mt">
        ${ids.map(id => { const w = C.WORKOUTS[id]; return `<button class="opt ${sh.pick === id ? 'on' : ''}" data-a="pickSet" data-w="${id}"><span class="radio"></span><span class="dot ${wKind(id)}">${wIcon(id)}</span><span class="grow"><span class="t">${esc(w.name)}${w.type === 'lift' ? ` · ${pr.variant}` : ''}${id === S.order[S.next] ? ' <span class="mut small">(next)</span>' : ''}</span><br><span class="s">${esc(w.desc)}</span></span></button>`; }).join('')}</div>
        <div class="acts"><button class="big-btn teal" data-a="pickStart">Start ${esc(wName(sh.pick))}</button><button class="big-btn ghost" data-a="sheetClose">Cancel</button></div>`;
    } else if (sh.type === 'past') {
      const chip = (k, v, label, on) => `<button class="chip-b ${on ? 'on' : ''}" data-a="pastSet" data-k="${k}" data-v="${esc(v)}">${esc(label)}</button>`;
      const ids = [...new Set([...S.order, ...Object.keys(C.WORKOUTS)])];
      body = `<h2>Log a session</h2><p class="mut">For something you did without the app. It marks it done${''} and, if it was next, moves the order on.</p>
        <p class="eyebrow mt mb8">What</p><div class="chips">${ids.map(id => chip('w', id, wName(id), sh.w === id)).join('')}</div>
        <p class="eyebrow mt mb8">When</p><div class="chips">${[0, 1, 2, 3].map(n => chip('when', String(n), n === 0 ? 'Today' : n === 1 ? 'Yesterday' : fmtDate(C.addDays(today(), -n)), sh.when === n)).join('')}</div>
        <p class="eyebrow mt mb8">How long (optional)</p><div class="chips">${chip('mins', '', 'Skip', sh.mins == null)}${[20, 30, 45, 60, 90, 120].map(m => chip('mins', String(m), m + ' min', sh.mins === m)).join('')}</div>
        <div class="acts"><button class="big-btn teal" data-a="pastSave">Save</button><button class="big-btn ghost" data-a="sheetClose">Cancel</button></div>`;
    } else if (sh.type === 'session') {
      const s = S.sessions.find(x => x.id === sh.id);
      if (!s) { ui.sheet = null; return ''; }
      const w = C.WORKOUTS[s.w];
      body = `<h2>${esc(w.name)}${w.type === 'lift' ? ` · ${s.variant}` : ''}</h2><p class="mut">${esc(fmtDate(s.date, true))}${s.dur ? ' · ' + C.fmtDur(s.dur) : ''}${w.type === 'lift' ? ' · ' + esc(C.PHASES[s.phase].title.split(' · ')[0]) : ''}</p>
        ${s.entries.length ? `<div class="list mt">${s.entries.map(e => `<button class="li" data-a="exercise" data-ex="${e.ex}"><span class="grow"><span class="t">${esc(exName(e.ex))}</span><br><span class="s mono">${e.sets.length ? esc(C.setsText(e.ex, e.sets)) : 'Skipped'}</span></span>${ic.right}</button>`).join('')}</div>` : ''}
        ${s.note ? `<p class="mt">${esc(s.note)}</p>` : ''}
        <div class="acts"><button class="big-btn ghost" data-a="sheetClose">Close</button><button class="big-btn red-ghost" data-a="deleteSession" data-id="${esc(s.id)}">Delete this session</button></div>`;
    }
    return `<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${body}</div></div>`;
  }

  /* =========================================================
     Render
     ========================================================= */
  function render() {
    let html;
    switch (ui.view) {
      case 'workout': html = vWorkout(); break;
      case 'done': html = vDone(); break;
      case 'progress': html = vProgress(); break;
      case 'exercise': html = vExercise(); break;
      case 'history': html = vHistory(); break;
      case 'plan': html = vPlan(); break;
      default: ui.view = 'home'; html = vHome();
    }
    html += sheetHtml();
    $app.innerHTML = html;
    document.body.style.overflow = ui.sheet ? 'hidden' : '';
    const f = document.getElementById('importFile');
    if (f) f.addEventListener('change', () => onImportFile(f.files && f.files[0]));
  }

  /* =========================================================
     Events
     ========================================================= */
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-a]');
    if (!el) return;
    if (el.dataset.a === 'scrim') { if (ev.target === el) closeSheet(); return; }
    const fn = A[el.dataset.a];
    if (!fn) return;
    if (el.tagName === 'INPUT' && el.type === 'checkbox') { fn(el.dataset, el, ev); return; }
    if (el.tagName === 'A') return;
    if (el.disabled) return;
    ev.preventDefault();
    // An exercise link inside a sheet closes the sheet first.
    if (el.dataset.a === 'exercise' && ui.sheet) ui.sheet = null;
    fn(el.dataset, el, ev);
  });

  document.addEventListener('input', ev => {
    const el = ev.target;
    const k = el.dataset && el.dataset.in;
    if (!k) return;
    if (k === 'd' && S.active) {
      const i = Number(el.dataset.i);
      if (!S.active.entries[i]) return;
      const dr = draft(i);
      dr[el.dataset.f] = el.value; dr.err = null;
      const fld = el.closest('.field'); if (fld) fld.classList.remove('bad');
      if (el.dataset.f === 'mi' || el.dataset.f === 'r') {
        const mph = document.getElementById(`in-${i}-mph`);
        if (mph) mph.placeholder = autoMph(dr);
      }
    } else if (k === 'sh' && ui.sheet) {
      ui.sheet[el.dataset.f] = el.value; ui.sheet.err = null;
    } else if (k === 'note' && S.active) {
      S.active.note = el.value.slice(0, 500); save();
    }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') { ev.preventDefault(); ev.target.blur(); }
  });
  document.addEventListener('focusin', ev => {
    const el = ev.target;
    if (el.tagName === 'INPUT' && el.dataset.in) setTimeout(() => { try { el.select(); } catch (e) { /* ignore */ } }, 30);
  });

  let persisted = false;
  document.addEventListener('pointerdown', () => {
    if (!gestureArmed) { gestureArmed = true; pushTrap(); }
    unlockAudio();
    if (!persisted) {
      persisted = true;
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
    }
  }, { passive: true });

  // Another tab changed the data: pick it up.
  window.addEventListener('storage', ev => {
    if (ev.key !== C.STORE_KEY || ev.newValue == null) return;
    load(); resetDrafts();
    if (ui.view === 'workout' && !S.active) ui.view = 'home';
    if (ui.view === 'done' && !S.sessions.some(s => s.id === ui.doneId)) ui.view = 'home';
    ui.sheet = null;
    render();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { renderDock(); syncWakeLock(); }
  });

  // Ticks only touch the timers, never the inputs being typed in.
  setInterval(() => {
    const a = S && S.active;
    if (!a || ui.view !== 'workout') return;
    const el = document.getElementById('elapsed');
    if (el) el.textContent = C.fmtDur((Date.now() - a.start) / 1000);
    if (a.sw) { const sw = document.getElementById('sw-' + a.sw.i); if (sw) sw.textContent = C.fmtDur(swElapsed(a, a.sw.i)); }
    if (!a.restEnd) return;
    const left = (a.restEnd - Date.now()) / 1000;
    if (left <= 0) {
      if (ui.chimedFor !== a.restEnd) {
        ui.chimedFor = a.restEnd;
        renderDock();
        if (left > -5) { chime(); haptic([40, 80, 40]); }
      }
      return;
    }
    const tm = document.getElementById('restTm');
    if (!tm) { renderDock(); return; }
    tm.textContent = mmss(left);
    const bar = document.getElementById('restBar');
    if (bar && a.restTotal) bar.style.width = Math.max(0, Math.min(100, left / a.restTotal * 100)) + '%';
  }, 250);

  /* =========================================================
     Boot
     ========================================================= */
  load();
  try { history.replaceState({ cs: 'base' }, ''); } catch (e) { /* ignore */ }
  pushTrap();
  // Reopening mid-session goes straight back into it (unless it's an old, forgotten one).
  if (S.active && Date.now() - S.active.start < 8 * 3600e3) ui.view = 'workout';
  render();
  syncWakeLock();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const hadController = !!navigator.serviceWorker.controller;
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support unavailable */ }); });
    // A new version took over: reload when it's safe (never mid-session or with a sheet open).
    let pendingReload = false;
    const tryReload = () => { if (pendingReload && ui.view !== 'workout' && !ui.sheet) location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) { pendingReload = true; tryReload(); } });
    document.addEventListener('click', () => setTimeout(tryReload, 0));
  }
})();
