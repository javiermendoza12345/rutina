// Routine generator: pure logic, no DOM. Works in the browser and in Node tests.
(function (root, factory) {
  if (typeof module === 'object') module.exports = factory();
  else root.Engine = factory();
})(this, function () {
  'use strict';

  const BLOCK_WEEKS = 4;
  const WARMUP_MIN = 5;
  const COOLDOWN_MIN = 3;

  // Slots are listed by priority: when time runs out, the last ones are dropped.
  const DAYS = {
    fullA: { name: 'Cuerpo completo A', region: 'full', slots: ['squat', 'hpush', 'hpull', 'core', 'glute', 'side', 'biceps', 'triceps', 'calves'] },
    fullB: { name: 'Cuerpo completo B', region: 'full', slots: ['hinge', 'vpush', 'vpull', 'lunge', 'core', 'rear', 'chest', 'triceps', 'calves'] },
    fullC: { name: 'Cuerpo completo C', region: 'full', slots: ['lunge', 'hpull', 'hpush', 'ham', 'vpull', 'core', 'side', 'biceps', 'calves'] },
    upperA: { name: 'Tren superior A', region: 'upper', slots: ['hpush', 'hpull', 'vpush', 'vpull', 'side', 'biceps', 'triceps', 'rear'] },
    upperB: { name: 'Tren superior B', region: 'upper', slots: ['vpull', 'hpush', 'hpull', 'side', 'triceps', 'biceps', 'chest', 'rear'] },
    lowerA: { name: 'Tren inferior A', region: 'lower', slots: ['squat', 'hinge', 'lunge', 'core', 'calves', 'ham', 'quad', 'glute'] },
    lowerB: { name: 'Tren inferior B', region: 'lower', slots: ['hinge', 'squat', 'glute', 'core', 'calves', 'quad', 'ham', 'lunge'] },
    push: { name: 'Empuje', region: 'upper', slots: ['hpush', 'vpush', 'side', 'triceps', 'chest', 'hpush', 'triceps'] },
    pull: { name: 'Tirón', region: 'upper', slots: ['vpull', 'hpull', 'rear', 'biceps', 'hpull', 'vpull', 'biceps'] },
    legs: { name: 'Pierna', region: 'lower', slots: ['squat', 'hinge', 'lunge', 'ham', 'calves', 'core', 'quad'] }
  };
  const SPLITS = {
    2: ['fullA', 'fullB'],
    3: ['fullA', 'fullB', 'fullC'],
    4: ['upperA', 'lowerA', 'upperB', 'lowerB'],
    5: ['upperA', 'lowerA', 'push', 'pull', 'legs'],
    6: ['push', 'pull', 'legs', 'push', 'pull', 'legs']
  };

  // Tried in order when the equipment or the care zones leave a slot empty.
  const FALLBACK = {
    squat: ['lunge', 'glute'], lunge: ['squat', 'glute'], hinge: ['glute', 'ham'],
    quad: ['lunge', 'squat'], ham: ['glute', 'hinge'], glute: ['hinge'],
    chest: ['hpush'], hpush: ['chest'], vpush: ['side', 'hpush'], side: ['vpush', 'rear'],
    rear: ['hpull'], vpull: ['hpull'], hpull: ['vpull', 'rear'],
    biceps: [], triceps: [], calves: [], core: []
  };
  const COMPOUND = new Set(['squat', 'lunge', 'hinge', 'hpush', 'vpush', 'hpull', 'vpull']);
  const ORDER = ['squat', 'hinge', 'hpush', 'vpull', 'hpull', 'vpush', 'lunge', 'glute', 'quad', 'ham', 'chest', 'side', 'rear', 'triceps', 'biceps', 'calves', 'core', 'cardio'];

  // Share of each set credited to each muscle.
  const MUSCLES = {
    squat: { 'Cuádriceps': 1, 'Glúteos': 0.5 }, lunge: { 'Cuádriceps': 1, 'Glúteos': 0.5 },
    hinge: { 'Isquiotibiales': 1, 'Glúteos': 0.5 }, glute: { 'Glúteos': 1, 'Isquiotibiales': 0.5 },
    quad: { 'Cuádriceps': 1 }, ham: { 'Isquiotibiales': 1 }, calves: { 'Pantorrillas': 1 },
    hpush: { 'Pecho': 1, 'Tríceps': 0.5, 'Hombros': 0.5 }, chest: { 'Pecho': 1 },
    vpush: { 'Hombros': 1, 'Tríceps': 0.5 }, side: { 'Hombros': 1 }, rear: { 'Hombros': 1 },
    hpull: { 'Espalda': 1, 'Bíceps': 0.5 }, vpull: { 'Espalda': 1, 'Bíceps': 0.5 },
    biceps: { 'Bíceps': 1 }, triceps: { 'Tríceps': 1 }, core: { 'Abdomen': 1 }
  };
  const MUSCLE_LIST = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Cuádriceps', 'Isquiotibiales', 'Glúteos', 'Pantorrillas', 'Abdomen'];

  const FOCUS = {
    none: [], chest: ['chest'], back: ['hpull'], shoulders: ['side'], arms: ['biceps', 'triceps'],
    glutes: ['glute'], legs: ['lunge'], core: ['core']
  };
  const UPPER = new Set(['hpush', 'vpush', 'hpull', 'vpull', 'chest', 'side', 'rear', 'biceps', 'triceps']);

  const GOALS = {
    muscle: { compound: [8, 12, 90], isolation: [10, 15, 60] },
    strength: { compound: [4, 6, 150], isolation: [8, 12, 75] },
    fatloss: { compound: [10, 15, 60], isolation: [12, 15, 45] },
    health: { compound: [8, 12, 75], isolation: [10, 15, 60] }
  };

  // Deterministic PRNG (mulberry32): same profile + seed = same routine.
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function allowed(ex, profile) {
    return ex.level <= profile.level &&
      ex.gear.every(g => profile.gear.includes(g)) &&
      !ex.care.some(c => profile.care.includes(c));
  }

  // Only real external load counts; a band or a bench does not make it "loaded".
  const isLoaded = ex => ex.gear.some(g => ['db', 'bb', 'kb', 'cable', 'mach'].includes(g)) &&
    !/^(body weight|assisted)$/.test(ex.equipment) && !/assisted/.test(ex.en);

  function score(ex, profile, used, rand) {
    let s = 4 - Math.abs(profile.level - ex.level) * 1.5;
    if (isLoaded(ex)) s += 3;
    if (ex.gear.includes('band')) s += 1;
    if (profile.goal === 'strength' && ex.gear.includes('bb') && COMPOUND.has(ex.pattern)) s += 3;
    s -= (used.get(ex.id) || 0) * 5;
    return s + rand() * 2.5;
  }

  function pick(db, pattern, profile, dayIds, used, rand) {
    for (const p of [pattern, ...(FALLBACK[pattern] || [])]) {
      let best = null, bestScore = -Infinity;
      for (const ex of db) {
        if (ex.pattern !== p || dayIds.has(ex.id) || !allowed(ex, profile)) continue;
        const s = score(ex, profile, used, rand);
        if (s > bestScore) { best = ex; bestScore = s; }
      }
      if (best) return best;
    }
    return null;
  }

  function prescribe(ex, profile) {
    const compound = COMPOUND.has(ex.pattern);
    let [lo, hi, rest] = GOALS[profile.goal][compound ? 'compound' : 'isolation'];
    // Low-rep ranges need external load to make sense.
    if (!isLoaded(ex)) {
      [lo, hi] = ex.gear.includes('band') ? [12, 20] : ex.pattern === 'vpull' ? [3, 8] : ex.level === 3 ? [4, 10] : [8, 15];
      rest = Math.min(rest, 90);
    }
    const sets = compound ? (profile.level === 1 ? 2 : 3) : 2;
    return { id: ex.id, sets, lo, hi, rest };
  }

  // Minutes, counting about 4 s per rep, rest between sets and one minute to set up.
  function itemMinutes(item, ex) {
    if (ex.timed) return item.sets * (item.work + item.rest) / 60;
    const work = (item.lo + item.hi) / 2 * 4 * (ex.perSide ? 2 : 1);
    return (item.sets * (work + item.rest)) / 60 + 1;
  }

  // The epsilon keeps x.5 totals stable whatever the order of the items.
  function dayMinutes(day, index) {
    return Math.round(WARMUP_MIN + COOLDOWN_MIN - 1e-6 + day.items.reduce((m, i) => m + itemMinutes(i, index.get(i.id)), 0));
  }

  function slotsFor(day, focus) {
    const slots = [...day.slots];
    for (const p of FOCUS[focus] || []) {
      const fits = day.region === 'full' || p === 'core' || (day.region === 'upper') === UPPER.has(p);
      if (!fits) continue;
      const at = slots.indexOf(p);
      if (at > 2) slots.splice(at, 1);
      if (at > 2 || at === -1) slots.splice(2, 0, p);
    }
    return slots;
  }

  function mobility(db, prefix, region, profile, rand) {
    const parts = region === 'full' ? ['Low', 'Up'] : [region === 'lower' ? 'Low' : 'Up'];
    const pool = db.filter(e => parts.some(p => e.pattern === prefix + p) && allowed(e, profile));
    return pool.map(e => [rand(), e.id]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
  }

  // A day is sparse when it lacks exercises, not when it simply ran out of time.
  const isSparse = (day, profile, index) => day.items.length < 2 ||
    (day.items.length < 3 && dayMinutes(day, index) < profile.minutes * 0.6);

  function generate(db, profile, seed) {
    const names = SPLITS[profile.days];
    if (!names) throw new Error('Días por semana no válidos');
    const index = new Map(db.map(e => [e.id, e]));
    let days = build(db, index, profile, seed, names);
    // With little equipment a push or pull day can end up empty: use full-body days instead.
    if (days.some(d => isSparse(d, profile, index)) && names.some(k => DAYS[k].region !== 'full')) {
      days = build(db, index, profile, seed, names.map((_, n) => SPLITS[3][n % 3]));
    }
    return { seed, days };
  }

  function build(db, index, profile, seed, names) {
    const rand = rng(seed);
    const used = new Map();

    return names.map((key, n) => {
      const def = DAYS[key];
      const repeated = names.filter(k => k === key).length > 1;
      const day = {
        name: def.name + (repeated ? (names.indexOf(key) === n ? ' 1' : ' 2') : ''),
        region: def.region, items: [],
        warmup: mobility(db, 'warm', def.region, profile, rand),
        cooldown: mobility(db, 'cool', def.region, profile, rand)
      };
      const ids = new Set();
      const fits = () => dayMinutes(day, index) <= profile.minutes;

      if (profile.goal === 'fatloss') {
        const c = pick(db, 'cardio', profile, ids, used, rand);
        if (c) { ids.add(c.id); day.items.push(c.gear.includes('mach') ? { id: c.id, sets: 1, work: 480, rest: 0 } : { id: c.id, sets: 6, work: 30, rest: 30 }); }
      }
      const slots = slotsFor(def, profile.focus);
      for (const slot of slots) {
        const ex = pick(db, slot, profile, ids, used, rand);
        if (!ex) continue;
        const item = prescribe(ex, profile);
        if ((FOCUS[profile.focus] || []).includes(ex.pattern)) item.sets++;
        day.items.push(item);
        if (!fits()) { day.items.pop(); continue; }
        ids.add(ex.id);
      }
      // Spend leftover time on extra sets, following slot priority.
      const cap = profile.level === 1 ? 3 : 4;
      for (const item of day.items) {
        if (item.work || item.sets >= cap) continue;
        item.sets++;
        if (!fits()) item.sets--;
      }
      day.items.forEach(i => used.set(i.id, (used.get(i.id) || 0) + 1));
      day.items.sort((a, b) => ORDER.indexOf(index.get(a.id).pattern) - ORDER.indexOf(index.get(b.id).pattern));
      return day;
    });
  }

  function alternatives(db, id, profile, dayIds) {
    const cur = db.find(e => e.id === id);
    const family = [cur.pattern, ...(FALLBACK[cur.pattern] || [])];
    return db.filter(e => family.includes(e.pattern) && !dayIds.includes(e.id) && allowed(e, profile))
      .sort((a, b) => family.indexOf(a.pattern) - family.indexOf(b.pattern) || isLoaded(b) - isLoaded(a) || b.level - a.level);
  }

  function weeklyVolume(plan, index) {
    const v = Object.fromEntries(MUSCLE_LIST.map(m => [m, 0]));
    for (const d of plan.days) for (const i of d.items) {
      const share = MUSCLES[index.get(i.id).pattern] || {};
      for (const m in share) v[m] += i.sets * share[m];
    }
    return v;
  }

  // Reps in reserve per week; week 4 is a deload.
  function weekInfo(week, level) {
    const deload = week === BLOCK_WEEKS;
    const rir = deload ? 4 : [3, 2, 1][week - 1] + (level === 1 ? 1 : 0);
    return { deload, rir };
  }
  const setsFor = (item, week) => week === BLOCK_WEEKS && !item.work ? Math.max(1, item.sets - 1) : item.sets;

  const convert = (w, from, to) => from === to ? w : from === 'kg' ? w * 2.20462 : w / 2.20462;

  // Double progression: fill the rep range first, then add load.
  function suggest(item, ex, last, unit, deload) {
    if (ex.timed) return null;
    const sets = last ? last.sets.filter(s => s.r > 0) : [];
    if (!sets.length) return { weight: null, reps: item.lo, kind: 'first' };
    const top = Math.max(...sets.map(s => s.w || 0));
    const minReps = Math.min(...sets.map(s => s.r));
    const step = unit === 'kg' ? 2.5 : 5;
    const round = w => Math.max(step, Math.round(w / step) * step);
    if (!top) {
      if (deload) return { weight: null, reps: item.lo, kind: 'deload' };
      if (minReps >= item.hi) return { weight: null, reps: item.hi, kind: 'harder' };
      return { weight: null, reps: Math.max(item.lo, minReps + 1), kind: 'reps' };
    }
    const w = convert(top, last.unit, unit);
    if (deload) return { weight: round(w * 0.9), reps: item.lo, kind: 'deload' };
    const enough = sets.length >= item.sets;
    if (enough && minReps >= item.hi) {
      const inc = step * (['squat', 'hinge'].includes(ex.pattern) && ex.gear.includes('bb') ? 2 : 1);
      return { weight: round(w) + inc, reps: item.lo, kind: 'up' };
    }
    if (minReps < item.lo - 1) return { weight: round(w * 0.95), reps: item.lo, kind: 'down' };
    return { weight: round(w), reps: Math.min(item.hi, Math.max(item.lo, minReps + 1)), kind: 'reps' };
  }

  return { BLOCK_WEEKS, WARMUP_MIN, COOLDOWN_MIN, MUSCLE_LIST, GOALS, FOCUS, SPLITS, generate, isSparse, alternatives, prescribe, weeklyVolume, dayMinutes, weekInfo, setsFor, suggest, allowed, isLoaded };
});
