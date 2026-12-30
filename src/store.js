// State: loading, validation of untrusted JSON, and the exercise index (catalog + own exercises).
(function (root, factory) {
  if (typeof module === 'object') module.exports = factory(require('../data/catalog.js'), require('./engine.js'));
  else root.Store = factory(root.CATALOG, root.Engine);
})(this, function (CATALOG, Engine) {
  'use strict';
  const OPTIONS = {
    goal: { muscle: 'Ganar músculo', strength: 'Ganar fuerza', fatloss: 'Perder grasa', health: 'Salud general' },
    level: { 1: 'Principiante', 2: 'Intermedio', 3: 'Avanzado' },
    days: { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' },
    minutes: { 30: '30 min', 45: '45 min', 60: '60 min', 90: '90 min' },
    gear: { db: 'Mancuernas', bench: 'Banco', bb: 'Barra, discos y rack', bar: 'Barra de dominadas', dip: 'Paralelas', band: 'Bandas', kb: 'Kettlebells', cable: 'Poleas', mach: 'Máquinas' },
    care: { knee: 'Rodilla', back: 'Espalda baja', shoulder: 'Hombro', wrist: 'Muñeca' },
    focus: { none: 'Equilibrado', chest: 'Pecho', back: 'Espalda', shoulders: 'Hombros', arms: 'Brazos', glutes: 'Glúteos', legs: 'Piernas', core: 'Abdomen' },
    unit: { kg: 'kg', lb: 'lb' },
    // Used by own exercises only.
    pattern: {
      squat: 'Sentadilla o prensa', lunge: 'Zancada o una pierna', hinge: 'Peso muerto o bisagra de cadera', glute: 'Glúteo', quad: 'Cuádriceps aislado', ham: 'Isquiotibiales aislado', calves: 'Pantorrilla',
      hpush: 'Empuje horizontal (pecho)', chest: 'Pecho aislado', vpush: 'Empuje vertical (hombro)', side: 'Hombro lateral', rear: 'Hombro posterior',
      hpull: 'Remo (espalda)', vpull: 'Jalón o dominada (espalda)', biceps: 'Bíceps', triceps: 'Tríceps', core: 'Abdomen', cardio: 'Cardio (por tiempo)'
    },
    kind: { none: 'Peso corporal', db: 'Mancuernas', bb: 'Barra y discos', kb: 'Kettlebell', cable: 'Polea', mach: 'Máquina', band: 'Banda', bar: 'Barra de dominadas' }
  };
  // Where the examples come from: own drawings, the dataset's animations, or both in turns.
  const EXAMPLES = { own: 'Dibujos', mix: 'Alternar los dos', set: 'Animaciones' };
  const SIZES = { waist: 'Cintura', arm: 'Brazo', thigh: 'Pierna' };
  const EQUIPMENT = { none: 'body weight', db: 'dumbbell', bb: 'barbell', kb: 'kettlebell', cable: 'cable', mach: 'leverage machine', band: 'band', bar: 'body weight' };

  const num = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
  const text = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
  const isDate = v => typeof v === 'string' && !Number.isNaN(Date.parse(v));
  const empty = () => ({ profile: null, plan: null, logs: [], session: null, custom: [], notes: {}, kit: null, body: [], sizes: [], weekdays: [], weekdaysAt: null, shift: null, goals: [], supersets: false, remind: { time: '18:00', before: 30 }, loud: false, examples: 'own', motion: null, backup: { at: null, snooze: null } });

  // Own exercise in the same shape as a catalog entry.
  const toExercise = c => ({
    id: c.id, name: c.name, en: '', pattern: c.pattern, level: 1, gear: c.kind === 'none' ? [] : [c.kind], care: c.care,
    perSide: c.perSide, timed: c.pattern === 'cardio', equipment: EQUIPMENT[c.kind], steps: c.steps.split('\n').map(x => x.trim()).filter(Boolean), custom: true
  });
  function indexOf(custom) {
    return new Map([...CATALOG.exercises, ...custom.map(toExercise)].map(e => [e.id, e]));
  }

  function cleanCustom(c) {
    if (!/^c[a-z0-9]{1,24}$/.test(c.id) || !text(c.name, 60).trim() || !Object.hasOwn(OPTIONS.pattern, c.pattern) || !Object.hasOwn(OPTIONS.kind, c.kind)) throw new Error('Ejercicio propio no válido');
    return { id: c.id, name: text(c.name, 60).trim(), pattern: c.pattern, kind: c.kind, perSide: !!c.perSide, care: (c.care || []).filter(x => Object.hasOwn(OPTIONS.care, x)), steps: text(c.steps, 2000), archived: !!c.archived };
  }
  function cleanKit(k) {
    const list = a => [...new Set(a.map(x => num(x, 500)).filter(x => x > 0))].sort((x, y) => x - y).slice(0, 80);
    const plates = k.plates.map(p => ({ w: num(p.w, 100), n: Math.round(num(p.n, 20)) })).filter(p => p.w >= 0.25).slice(0, 12);
    return { unit: k.unit === 'lb' ? 'lb' : 'kg', bar: num(k.bar, 100), plates, db: list(k.db), kb: list(k.kb), step: Math.max(0.5, num(k.step, 50)) };
  }

  // Rebuilds state from untrusted JSON (storage or backup file); throws if it is not usable.
  // Fields added later are optional, so backups from the first version still load.
  function sanitize(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.logs)) throw new Error('Formato no reconocido');
    const s = empty();
    s.custom = (raw.custom || []).map(cleanCustom);
    const index = indexOf(s.custom);
    const known = id => { if (!index.has(id)) throw new Error('Ejercicio desconocido'); return id; };
    if (raw.profile) {
      const p = raw.profile, one = k => { if (!Object.hasOwn(OPTIONS[k], p[k])) throw new Error('Perfil no válido'); return p[k]; };
      const many = k => p[k].filter(x => Object.hasOwn(OPTIONS[k], x));
      s.profile = { goal: one('goal'), level: +one('level'), days: +one('days'), minutes: +one('minutes'), focus: one('focus'), unit: one('unit'), gear: many('gear'), care: many('care') };
    }
    const sets = list => list.map(x => ({ w: num(x.w, 2000), r: num(x.r, 3600), e: Math.round(num(x.e, 3)), done: !!x.done }));
    const item = i => i.work
      ? { id: known(i.id), sets: num(i.sets, 20), work: num(i.work, 3600), rest: num(i.rest, 600) }
      : { id: known(i.id), sets: num(i.sets, 20), lo: num(i.lo, 100), hi: num(i.hi, 100), rest: num(i.rest, 600) };
    if (raw.plan && s.profile) {
      s.plan = {
        id: String(raw.plan.id), seed: num(raw.plan.seed, 2 ** 32),
        days: raw.plan.days.map(d => ({ name: String(d.name), region: String(d.region), items: d.items.map(item), warmup: d.warmup.map(known), cooldown: d.cooldown.map(known) }))
      };
      if (!s.plan.days.length) throw new Error('Rutina vacía');
    }
    s.logs = raw.logs.map(l => {
      if (!isDate(l.at)) throw new Error('Fecha no válida');
      const items = l.items.map(i => ({ id: known(i.id), sets: sets(i.sets) })).filter(i => i.sets.length);
      return { at: l.at, plan: String(l.plan), name: String(l.name), week: num(l.week, 4), unit: l.unit === 'lb' ? 'lb' : 'kg', note: text(l.note, 500), items };
    });
    if (raw.session && s.plan && s.plan.days[raw.session.day]) {
      const x = raw.session;
      s.session = { day: num(x.day, 6), week: Math.max(1, num(x.week, 4)), rir: num(x.rir, 5), name: String(x.name), note: text(x.note, 500), items: x.items.map(i => ({ ...item(i), pair: Math.round(num(i.pair, 20)), log: sets(i.log) })),
        warm: (x.warm || []).map(known), cool: (x.cool || []).map(known), at: Math.round(num(x.at, 99)) };
    }
    for (const [id, note] of Object.entries(raw.notes || {})) if (index.has(id) && text(note, 300)) s.notes[id] = text(note, 300);
    if (raw.kit) s.kit = cleanKit(raw.kit);
    s.body = (raw.body || []).filter(b => isDate(b.at) && num(b.w, 1000) > 0).map(b => ({ at: b.at, w: num(b.w, 1000), unit: b.unit === 'lb' ? 'lb' : 'kg' }));
    s.sizes = (raw.sizes || []).filter(b => isDate(b.at) && Object.keys(SIZES).some(k => num(b[k], 500) > 0))
      .map(b => ({ at: b.at, unit: b.unit === 'in' ? 'in' : 'cm', ...Object.fromEntries(Object.keys(SIZES).map(k => [k, num(b[k], 500)])) }));
    const dows = list => [...new Set((Array.isArray(list) ? list : []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))];
    s.weekdays = dows(raw.weekdays); // 0 = Sunday, as in Date
    s.weekdaysAt = isDate(raw.weekdaysAt) ? raw.weekdaysAt : null;
    // Days that apply to one week only, after moving or skipping a missed one.
    if (raw.shift && Number.isFinite(raw.shift.week)) s.shift = { week: raw.shift.week, days: dows(raw.shift.days) };
    s.goals = (raw.goals || []).filter(g => index.has(g.id) && (num(g.w, 2000) > 0 || num(g.r, 999) > 0))
      .map(g => ({ id: g.id, w: num(g.w, 2000), r: Math.max(1, Math.round(num(g.r, 999))), unit: g.unit === 'lb' ? 'lb' : 'kg', at: isDate(g.at) ? g.at : new Date(0).toISOString() }));
    s.supersets = raw.supersets === true;
    s.loud = raw.loud === true;
    if (Object.hasOwn(EXAMPLES, raw.examples)) s.examples = raw.examples;
    const r = raw.remind || {};
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) s.remind = { time: r.time, before: Math.round(num(r.before, 1440)) };
    s.motion = typeof raw.motion === 'boolean' ? raw.motion : null; // null: follow the system setting
    const b = raw.backup || {};
    s.backup = { at: isDate(b.at) ? b.at : null, snooze: isDate(b.snooze) ? b.snooze : null };
    return s;
  }

  // "20, 10x2": sizes, with an optional number of pairs owned. Returns null if something is not a number.
  function parsePlates(str) {
    const out = [];
    for (const tok of str.split(/[\s,;]+/).filter(Boolean)) {
      const m = /^(\d+(?:\.\d+)?)(?:x(\d+))?$/i.exec(tok);
      if (!m || +m[1] < 0.25 || +m[1] > 100 || m[2] === '0') return null;
      out.push({ w: +m[1], n: m[2] ? Math.min(20, +m[2]) : 0 });
    }
    return out.length <= 12 ? out : null;
  }
  function parseWeights(str) {
    const out = str.split(/[\s,;]+/).filter(Boolean).map(Number);
    return out.every(x => x > 0 && x <= 500) && out.length <= 80 ? [...new Set(out)].sort((a, b) => a - b) : null;
  }

  // Six workouts, or two weeks with at least one, without a copy.
  function backupDue(state, now) {
    if (state.backup.snooze && Date.parse(state.backup.snooze) > now) return false;
    const since = state.backup.at ? Date.parse(state.backup.at) : 0;
    const fresh = state.logs.filter(l => Date.parse(l.at) > since);
    if (!fresh.length) return false;
    return fresh.length >= 6 || now - (since || Date.parse(fresh[0].at)) >= 14 * 86400000;
  }

  // Best marks for one exercise, in the requested unit.
  function records(logs, id, unit) {
    const r = { n: 0, weight: 0, one: 0, reps: 0 };
    for (const l of logs) for (const i of l.items) if (i.id === id) {
      r.n++;
      for (const s of i.sets) {
        const w = Engine.convert(s.w, l.unit, unit);
        r.weight = Math.max(r.weight, w); r.reps = Math.max(r.reps, s.r); r.one = Math.max(r.one, Engine.oneRep({ w, r: s.r }));
      }
    }
    return r;
  }
  // Best mark that counts for a goal: weight moved for at least its reps, or reps when it has no weight.
  function goalMark(logs, goal, unit) {
    const sets = logs.flatMap(l => l.items.filter(i => i.id === goal.id).flatMap(i => i.sets.map(s => ({ w: Engine.convert(s.w, l.unit, unit), r: s.r }))));
    const now = Math.max(0, ...(goal.w ? sets.filter(s => s.r >= goal.r).map(s => s.w) : sets.map(s => s.r)));
    const target = goal.w ? Engine.convert(goal.w, goal.unit, unit) : goal.r;
    return { now, target, done: now >= target - 0.05 };
  }
  return { goalMark, EXAMPLES, OPTIONS, SIZES, empty, sanitize, cleanCustom, cleanKit, indexOf, toExercise, parsePlates, parseWeights, backupDue, records, num };
});
