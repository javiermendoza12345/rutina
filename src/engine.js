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
        if (c) { ids.add(c.id); day.items.push(itemFor(c, profile)); }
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

  // ---------- real weights ----------
  const DEFAULT_KIT = {
    kg: { unit: 'kg', bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25].map(w => ({ w, n: 0 })), db: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, ...range(12.5, 50, 2.5)], kb: [4, 6, 8, 10, 12, 16, 20, 24, 28, 32], step: 2.5 },
    lb: { unit: 'lb', bar: 45, plates: [45, 35, 25, 10, 5, 2.5].map(w => ({ w, n: 0 })), db: range(5, 120, 5), kb: [10, 15, 20, 25, 30, 35, 45, 55, 70], step: 5 }
  };
  function range(from, to, step) { const r = []; for (let x = from; x <= to; x += step) r.push(x); return r; }
  const defaultKit = unit => JSON.parse(JSON.stringify(DEFAULT_KIT[unit]));

  // Every load one side of the bar can hold, with the fewest plates. n = pairs owned, 0 = no limit.
  let sideKey = '', sideCache = null;
  function sideLoads(kit) {
    const key = JSON.stringify([kit.unit, kit.plates]);
    if (key === sideKey) return sideCache;
    const max = kit.unit === 'kg' ? 200 : 450;
    let sums = new Map([[0, []]]);
    for (const { w, n } of [...kit.plates].sort((x, y) => y.w - x.w)) {
      const next = new Map(sums);
      for (const [sum, used] of sums) {
        for (let k = 1; (!n || k <= n) && sum + k * w <= max; k++) {
          const t = Math.round((sum + k * w) * 100) / 100, prev = next.get(t);
          if (!prev || prev.length > used.length + k) next.set(t, [...used, ...Array(k).fill(w)]);
        }
      }
      sums = next;
    }
    sideKey = key; sideCache = sums;
    return sums;
  }

  const loadKind = ex => ({ barbell: 'bb', dumbbell: 'db', kettlebell: 'kb' })[ex.equipment] || 'stack';
  function loadsFor(ex, kit) {
    const kind = loadKind(ex);
    if (kind === 'bb') return [...sideLoads(kit).keys()].map(s => kit.bar + 2 * s).sort((a, b) => a - b);
    if (kind !== 'stack' && kit[kind].length) return kit[kind];
    return range(kit.step, kit.unit === 'kg' ? 400 : 900, kit.step);
  }
  // Plates per side for a total weight, or null when it cannot be built.
  function platesFor(total, kit) {
    return sideLoads(kit).get(Math.round((total - kit.bar) / 2 * 100) / 100) || null;
  }
  const EPS = 1e-6;
  const atMost = (loads, w) => loads.filter(x => x <= w + EPS).pop() || loads[0];
  const nearest = (loads, w) => loads.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a);

  // ---------- breaks ----------
  const DAY = 86400000;
  // Longest stretch without training since a given date, in days.
  function longestGap(since, dates, now) {
    let prev = since, max = 0;
    for (const t of [...dates.filter(d => d > since && d < now).sort((a, b) => a - b), now]) { max = Math.max(max, t - prev); prev = t; }
    return Math.floor(max / DAY);
  }
  const gapFactor = days => days >= 56 ? 0.7 : days >= 28 ? 0.8 : days >= 14 ? 0.9 : 1;

  // Double progression: fill the rep range first, then add load. Set effort (e): 1 easy, 2 good, 3 limit.
  function suggest(item, ex, last, opts) {
    if (ex.timed) return null;
    const { unit, kit, deload = false, gap = 0 } = opts;
    const sets = last ? last.sets.filter(s => s.r > 0) : [];
    if (!sets.length) return { weight: null, reps: item.lo, kind: 'first' };
    const top = Math.max(...sets.map(s => s.w || 0));
    const minReps = Math.min(...sets.map(s => s.r));
    const rated = sets.filter(s => s.e);
    const hard = rated.length > 0 && rated.filter(s => s.e === 3).length * 2 > rated.length;
    const easy = rated.length === sets.length && rated.every(s => s.e === 1);
    const back = gapFactor(gap);
    if (!top) {
      if (back < 1) return { weight: null, reps: item.lo, kind: 'back' };
      if (deload) return { weight: null, reps: item.lo, kind: 'deload' };
      if (minReps >= item.hi) return { weight: null, reps: item.hi, kind: hard ? 'hold' : 'harder' };
      if (hard) return { weight: null, reps: minReps, kind: 'hold' };
      return { weight: null, reps: Math.max(item.lo, minReps + 1), kind: 'reps' };
    }
    const loads = loadsFor(ex, kit), w = convert(top, last.unit, unit);
    if (back < 1) return { weight: atMost(loads, w * back), reps: item.lo, kind: 'back' };
    if (deload) return { weight: atMost(loads, w * 0.9), reps: item.lo, kind: 'deload' };
    const cur = nearest(loads, w);
    const full = sets.length >= item.sets && minReps >= item.hi;
    const early = sets.length >= item.sets && easy && minReps >= Math.ceil((item.lo + item.hi) / 2);
    if (full && hard) return { weight: cur, reps: item.hi, kind: 'hold' };
    if (full || early) {
      const next = loads.find(x => x > cur + EPS);
      if (!next) return { weight: cur, reps: minReps + 1, kind: 'max' };
      // Big jumps (light dumbbells, small home sets) need extra reps first.
      if (next > cur * 1.15 && minReps < item.hi + 3) return { weight: cur, reps: minReps + 1, kind: 'bridge', next };
      const big = full && loadKind(ex) === 'bb' && ['squat', 'hinge'].includes(ex.pattern);
      return { weight: big ? Math.max(next, atMost(loads, cur + (unit === 'kg' ? 5 : 10))) : next, reps: item.lo, kind: full ? 'up' : 'easy' };
    }
    if (minReps < item.lo - 1 || (hard && minReps < item.lo)) return { weight: atMost(loads, w * 0.95), reps: item.lo, kind: 'down' };
    if (hard) return { weight: cur, reps: Math.max(item.lo, minReps), kind: 'hold' };
    return { weight: cur, reps: Math.min(item.hi, Math.max(item.lo, minReps + 1)), kind: 'reps' };
  }

  // Epley estimate; unreliable above 12 reps, so those sets are skipped.
  const oneRep = s => s.w > 0 && s.r > 0 && s.r <= 12 ? (s.r === 1 ? s.w : s.w * (1 + s.r / 30)) : 0;

  const cardioDose = ex => ex.gear.includes('mach') ? { sets: 1, work: 480, rest: 0 } : { sets: 6, work: 30, rest: 30 };
  // Plan entry for any exercise, timed or not.
  function itemFor(ex, profile, sets) {
    if (ex.timed) return { id: ex.id, ...cardioDose(ex) };
    const item = prescribe(ex, profile);
    return sets ? { ...item, sets } : item;
  }

  // Lighter sets before the first heavy exercise, only with weights that can be built.
  function rampUp(ex, weight, kit) {
    if (!weight || !isLoaded(ex)) return [];
    const loads = loadsFor(ex, kit), plan = loadKind(ex) === 'bb' ? [[0.4, 10], [0.6, 6], [0.8, 3]] : [[0.5, 8], [0.75, 4]];
    const out = [];
    for (const [k, reps] of plan) {
      const w = atMost(loads, weight * k);
      if (w < weight * 0.9 && (!out.length || w > out[out.length - 1].w)) out.push({ w, reps });
    }
    return out;
  }

  // ---------- what was actually done ----------
  // Weeks run from Monday to Sunday, in local time.
  function weekStart(t) {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return d.getTime();
  }
  function doneVolume(logs, index, from, to) {
    const v = Object.fromEntries(MUSCLE_LIST.map(m => [m, 0]));
    for (const l of logs) {
      const t = Date.parse(l.at);
      if (t < from || t >= to) continue;
      for (const i of l.items) { const share = MUSCLES[index.get(i.id).pattern] || {}; for (const m in share) v[m] += i.sets.length * share[m]; }
    }
    return v;
  }

  // Next block from what happened in this one: keep what improves, replace what is stuck or
  // was never done, and add a few sets when the effort left room. Deload weeks do not count.
  function nextBlock(plan, logs, profile, db, index) {
    const own = logs.filter(l => l.plan === plan.id && l.week < BLOCK_WEEKS).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const rated = own.flatMap(l => l.items.flatMap(i => i.sets)).filter(s => s.e);
    const hard = rated.length >= 6 && rated.filter(s => s.e === 3).length * 2 > rated.length;
    const taken = new Set(plan.days.flatMap(d => d.items.map(i => i.id)));
    const best = (l, id) => Math.max(0, ...l.items.filter(i => i.id === id).flatMap(i => i.sets).map(s => s.w ? convert(s.w, l.unit, profile.unit) * (1 + s.r / 30) : 0));
    const reps = (l, id) => Math.max(0, ...l.items.filter(i => i.id === id).flatMap(i => i.sets).map(s => s.r));
    const changes = [];
    const days = plan.days.map((d, n) => ({ ...d, items: d.items.map(item => {
      const ex = index.get(item.id), used = own.filter(l => l.items.some(i => i.id === item.id));
      if (ex.timed) return { ...item };
      const value = used.some(l => best(l, item.id)) ? best : reps, marks = used.map(l => value(l, item.id)).filter(Boolean);
      const first = marks[0], top = marks[marks.length - 1];
      const kind = !marks.length ? 'skipped' : marks.length >= 2 && top > first * 1.01 ? 'up' : marks.length >= 3 ? 'stuck' : 'keep';
      if (kind === 'skipped' || kind === 'stuck') {
        const to = alternatives(db.includes(ex) ? db : [...db, ex], ex.id, profile, [...taken]).find(e => e.pattern === ex.pattern);
        if (to) { taken.add(to.id); changes.push({ day: n, id: ex.id, to: to.id, kind }); return itemFor(to, profile, item.sets); }
      }
      changes.push({ day: n, id: ex.id, kind, gain: kind === 'up' ? Math.round((top / first - 1) * 100) : 0 });
      return { ...item };
    }) }));
    // A replacement can take longer (one side at a time): keep the day within its time.
    days.forEach((d, n) => {
      const limit = Math.max(profile.minutes, dayMinutes(plan.days[n], index));
      for (let i = d.items.length - 1; i >= 0; i--) while (dayMinutes(d, index) > limit && !d.items[i].work && d.items[i].sets > 1) d.items[i].sets--;
    });
    const cap = profile.level === 1 ? 3 : 4;
    let added = 0;
    if (!hard) for (const d of days) {
      let extra = 0;
      for (const item of d.items) {
        if (extra === 2 || item.work || item.sets >= cap || !COMPOUND.has(index.get(item.id).pattern)) continue;
        item.sets++;
        if (dayMinutes(d, index) > profile.minutes) item.sets--; else { extra++; added++; }
      }
    }
    return { days, changes, hard, added };
  }

  // ---------- supersets ----------
  // Two exercises for different muscles, one set of each and then a single rest. Paired items share
  // the same `pair` number. Squats and hinges stay alone: they tire the whole body.
  const PAIR_GAP = 15;
  const FIXED = ['bb', 'cable', 'mach', 'bar', 'dip'];
  const mateOf = (items, item) => item.pair ? items.find(x => x !== item && x.pair === item.pair) || null : null;
  function canPair(a, b, goal) {
    const alone = ex => ex.timed || ['squat', 'hinge'].includes(ex.pattern) || (goal === 'strength' && COMPOUND.has(ex.pattern));
    if (alone(a) || alone(b)) return false;
    // Two stations at once are hard to hold in a gym.
    if ([a, b].every(ex => ex.gear.some(g => FIXED.includes(g)))) return false;
    const other = MUSCLES[b.pattern] || {};
    return !Object.keys(MUSCLES[a.pattern] || {}).some(m => m in other);
  }
  function pairUp(items, index, goal) {
    const left = items.map(i => ({ ...i, pair: 0 })), out = [];
    let n = 0;
    while (left.length) {
      const a = left.shift();
      out.push(a);
      const fits = left.filter(b => canPair(index.get(a.id), index.get(b.id), goal));
      if (!fits.length) continue;
      const b = fits.reduce((x, y) => Math.abs(y.sets - a.sets) < Math.abs(x.sets - a.sets) ? y : x);
      a.pair = b.pair = ++n;
      out.push(left.splice(left.indexOf(b), 1)[0]);
    }
    return out;
  }
  function itemsMinutes(items, index) {
    const seen = new Set();
    let m = 0;
    for (const i of items) {
      if (seen.has(i)) continue;
      m += itemMinutes(i, index.get(i.id));
      const mate = mateOf(items, i);
      if (!mate) continue;
      seen.add(mate);
      m += itemMinutes(mate, index.get(mate.id)) - Math.min(i.sets, mate.sets) * (Math.min(i.rest, mate.rest) - PAIR_GAP) / 60;
    }
    return m;
  }

  // ---------- adjustments for one day ----------
  const SHORT_WARMUP = 3; // two movements and no guided stretch
  // What matters most first: compound lifts, then the priority muscles, then the rest, then cardio.
  function shorten(items, index, budget, focus, cost) {
    const rank = i => { const p = index.get(i.id).pattern; return i.work ? 3 : COMPOUND.has(p) ? 0 : (FOCUS[focus] || []).includes(p) ? 1 : 2; };
    const order = items.map((item, n) => ({ n, item, copy: { ...item, sets: Math.min(2, item.sets) } })).sort((a, b) => rank(a.item) - rank(b.item) || a.n - b.n);
    let kept = [];
    const list = k => [...k].sort((a, b) => a.n - b.n).map(x => x.copy), fits = k => cost(list(k)) <= budget;
    for (const x of order) if (fits([...kept, x])) kept.push(x);
    if (!kept.length && order.length) { order[0].copy.sets = 1; kept = [order[0]]; }
    for (const x of kept) while (x.copy.sets < x.item.sets) { x.copy.sets++; if (!fits(kept)) { x.copy.sets--; break; } }
    return list(kept);
  }
  // Replaces what loads a sore zone, or drops it when there is nothing suitable.
  function avoidZones(items, zones, profile, db, index) {
    const safe = { ...profile, care: [...new Set([...profile.care, ...zones])] }, taken = new Set(items.map(i => i.id)), changes = [], out = [];
    for (const item of items) {
      const ex = index.get(item.id);
      if (!ex.care.some(c => zones.includes(c))) { out.push({ ...item }); continue; }
      const to = alternatives([...db.filter(e => e.id !== ex.id), ex], ex.id, safe, [...taken])[0];
      changes.push({ id: ex.id, to: to ? to.id : null });
      if (to) { taken.add(to.id); out.push(itemFor(to, profile, item.work ? 0 : item.sets)); }
    }
    return { items: out, changes };
  }
  // Workout for today only; the plan itself is not touched. minutes 0 = the usual time.
  function adjustDay(day, opts, profile, db, index) {
    const { minutes = 0, zones = [], pair = false } = opts;
    const { items, changes } = avoidZones(day.items, zones, profile, db, index);
    const arrange = list => pair ? pairUp(list, index, profile.goal) : list, cost = list => itemsMinutes(arrange(list), index);
    const calm = ids => ids.filter(id => !index.get(id).care.some(c => zones.includes(c)));
    const warmup = calm(day.warmup), cooldown = calm(day.cooldown), fixed = minutes ? SHORT_WARMUP : WARMUP_MIN + COOLDOWN_MIN;
    // Without a chosen time, a replacement still must not make the day longer than it was.
    const limit = minutes || Math.max(profile.minutes, fixed + itemsMinutes(day.items, index));
    const list = fixed + cost(items) > limit ? shorten(items, index, limit - fixed, profile.focus, cost) : items;
    return { items: arrange(list), warmup: minutes ? warmup.slice(0, 2) : warmup, cooldown: minutes ? [] : cooldown, changes: changes.filter(c => !c.to || list.some(i => i.id === c.to)),
      dropped: items.filter(i => !list.some(x => x.id === i.id)).map(i => i.id), minutes: Math.round(fixed - 1e-6 + cost(list)) };
  }

  // ---------- missed days ----------
  // Weekdays as in Date (0 = Sunday); the week runs from Monday. Returns the missed days and where
  // they fit in what is left of this week, away from other workouts when possible.
  function catchUp({ planned, trained, today, from = 1 }) {
    const pos = d => (d + 6) % 7, now = pos(today), did = new Set(trained.map(pos)), plan = new Set(planned.map(pos));
    const lost = [...plan].filter(p => p < now && p >= pos(from) && !did.has(p)).sort((a, b) => a - b);
    // A workout done on another day already makes up for a missed one.
    const count = Math.max(0, lost.length - [...did].filter(p => !plan.has(p)).length);
    const missed = count ? lost.slice(-count) : [], ahead = [...plan].filter(p => p >= now && !did.has(p));
    const free = [0, 1, 2, 3, 4, 5, 6].filter(p => p >= now && !did.has(p) && !plan.has(p));
    const want = Math.min(missed.length, free.length);
    let best = null;
    for (let mask = 0; want && mask < 1 << free.length; mask++) {
      const extra = free.filter((_, i) => mask >> i & 1);
      if (extra.length !== want) continue;
      const all = new Set([...did, ...ahead, ...extra]);
      const cost = [...all].filter(p => all.has(p + 1)).length * 100 + extra.reduce((a, b) => a + b, 0);
      if (!best || cost < best.cost) best = { cost, extra, tight: extra.some(p => all.has(p - 1) || all.has(p + 1)) };
    }
    const day = p => (p + 1) % 7;
    return { missed: missed.map(day), extra: best ? best.extra.map(day) : [], tight: !!best && best.tight };
  }

  // ---------- calendar file ----------
  // One weekly event in local time, with an alert, so that the phone's own calendar reminds.
  function calendarFile({ weekdays, time, minutes, before, now, url }) {
    const CODE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], p2 = n => String(n).padStart(2, '0'), [hh, mm] = time.split(':').map(Number);
    const local = d => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`;
    const start = new Date(now);
    start.setHours(hh, mm, 0, 0);
    while (!weekdays.includes(start.getDay()) || start <= now) { start.setDate(start.getDate() + 1); start.setHours(hh, mm, 0, 0); }
    const stamp = new Date(now).toISOString().replace(/[-:]|\.\d+/g, '');
    const fold = l => { const out = []; while (l.length > 70) { out.push(l.slice(0, 70)); l = ' ' + l.slice(70); } return [...out, l].join('\r\n'); };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Rutina//ES', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:rutina-${stamp}@rutina.local`, `DTSTAMP:${stamp}`,
      `DTSTART:${local(start)}`, `DURATION:PT${minutes}M`, `RRULE:FREQ=WEEKLY;WKST=MO;BYDAY=${[...weekdays].sort((a, b) => (a + 6) % 7 - (b + 6) % 7).map(d => CODE[d]).join(',')}`,
      'SUMMARY:Entrenar', url && `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Entrenar', `TRIGGER:${before ? '-' : ''}PT${before}M`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR']
      .filter(Boolean).map(fold).join('\r\n') + '\r\n';
  }

  // Main muscles first; empty for warm-ups, stretches and cardio.
  const musclesOf = ex => Object.entries(MUSCLES[ex.pattern] || {}).sort((a, b) => b[1] - a[1]).map(e => e[0]);
  return { mateOf, canPair, pairUp, itemsMinutes, adjustDay, catchUp, calendarFile, isCompound: ex => COMPOUND.has(ex.pattern), rampUp, weekStart, doneVolume, nextBlock, musclesOf, BLOCK_WEEKS, WARMUP_MIN, COOLDOWN_MIN, MUSCLE_LIST, GOALS, FOCUS, SPLITS, generate, isSparse, alternatives, prescribe, weeklyVolume, dayMinutes, weekInfo, setsFor, suggest, allowed, isLoaded, defaultKit, loadsFor, loadKind, platesFor, longestGap, gapFactor, convert, oneRep, itemFor };
});
