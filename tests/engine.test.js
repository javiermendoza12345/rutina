const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const { exercises: db } = require('../data/catalog.js');
const index = new Map(db.map(e => [e.id, e]));

const GEAR = {
  none: [], bands: ['band'], home: ['db', 'bench'], db: ['db'], kb: ['kb'],
  gym: ['db', 'bench', 'bb', 'bar', 'dip', 'cable', 'mach', 'band', 'kb']
};
const CARES = [[], ['knee'], ['back'], ['shoulder'], ['wrist'], ['knee', 'back', 'shoulder', 'wrist']];

function* profiles() {
  for (const goal of Object.keys(E.GOALS)) for (const level of [1, 2, 3]) for (const days of [2, 3, 4, 5, 6])
    for (const minutes of [30, 45, 60, 90]) for (const g in GEAR) for (const care of CARES) for (const focus of ['none', 'arms', 'glutes'])
      yield { goal, level, days, minutes, gear: GEAR[g], g, care, focus };
}

test('every profile gives a safe, unique and on-time routine', () => {
  let n = 0;
  for (const p of profiles()) {
    const plan = E.generate(db, p, ++n);
    const tag = JSON.stringify(p);
    assert.equal(plan.days.length, p.days);
    for (const d of plan.days) {
      const ids = d.items.map(i => i.id);
      assert.equal(new Set(ids).size, ids.length, 'repeated exercise ' + tag);
      assert.ok(E.dayMinutes(d, index) <= p.minutes, 'too long ' + tag);
      assert.ok(ids.length >= 2, `only ${ids.length} exercises in ${d.name} ` + tag);
      for (const id of [...ids, ...d.warmup, ...d.cooldown]) assert.ok(E.allowed(index.get(id), p), id + tag);
      for (const i of d.items) assert.ok(i.sets >= 1 && i.sets <= 6);
    }
  }
  assert.ok(n > 5000);
});

test('same seed is reproducible, another seed changes the routine', () => {
  const p = { goal: 'muscle', level: 2, days: 4, minutes: 60, gear: GEAR.gym, care: [], focus: 'none' };
  assert.deepEqual(E.generate(db, p, 7), E.generate(db, p, 7));
  assert.notDeepEqual(E.generate(db, p, 7), E.generate(db, p, 8));
});

test('a gym routine trains every muscle', () => {
  for (const days of [2, 3, 4, 5, 6]) {
    const p = { goal: 'muscle', level: 2, days, minutes: 60, gear: GEAR.gym, care: [], focus: 'none' };
    const v = E.weeklyVolume(E.generate(db, p, 1), index);
    for (const m of ['Pecho', 'Espalda', 'Hombros', 'Cuádriceps', 'Glúteos', 'Isquiotibiales', 'Abdomen']) assert.ok(v[m] >= 2, `${days} days: ${m}=${v[m]}`);
  }
});

test('focus raises volume of the chosen muscle', () => {
  const p = { goal: 'muscle', level: 2, days: 4, minutes: 60, gear: GEAR.gym, care: [], focus: 'none' };
  const base = E.weeklyVolume(E.generate(db, p, 3), index);
  const arms = E.weeklyVolume(E.generate(db, { ...p, focus: 'arms' }, 3), index);
  assert.ok(arms['Bíceps'] + arms['Tríceps'] > base['Bíceps'] + base['Tríceps']);
});

const O = (unit = 'kg', extra) => ({ unit, kit: E.defaultKit(unit), ...extra });
const last = (w, ...r) => ({ unit: 'kg', sets: r.map(x => Array.isArray(x) ? { w, r: x[0], e: x[1] } : { w, r: x }) });
const bench = index.get('0025'), item = { id: '0025', sets: 3, lo: 8, hi: 12, rest: 90 };

test('double progression', () => {
  assert.equal(E.suggest(item, bench, null, O()).kind, 'first');
  assert.deepEqual(E.suggest(item, bench, last(40, 12, 12, 12), O()), { weight: 42.5, reps: 8, kind: 'up' });
  assert.deepEqual(E.suggest(item, bench, last(40, 10, 9, 9), O()), { weight: 40, reps: 10, kind: 'reps' });
  assert.equal(E.suggest(item, bench, last(40, 12), O()).kind, 'reps');
  assert.equal(E.suggest(item, bench, last(40, 6, 5, 5), O()).kind, 'down');
  assert.equal(E.suggest(item, bench, last(40, 12, 12, 12), O('kg', { deload: true })).weight, 35);
  assert.equal(E.suggest(item, bench, last(40, 10, 9, 9), O('lb')).weight, 90);
  assert.equal(E.suggest(item, index.get('0043'), last(60, 12, 12, 12), O()).weight, 65);
});

test('effort changes the suggestion', () => {
  assert.equal(E.suggest(item, bench, last(40, [12, 3], [12, 3], [12, 3]), O()).kind, 'hold');
  assert.deepEqual(E.suggest(item, bench, last(40, [10, 1], [10, 1], [10, 1]), O()), { weight: 42.5, reps: 8, kind: 'easy' });
  assert.equal(E.suggest(item, bench, last(40, [10, 2], [10, 1], [10, 1]), O()).kind, 'reps');
  assert.equal(E.suggest(item, bench, last(40, [7, 3], [7, 3], [7, 3]), O()).kind, 'down');
});

test('only suggests weights that exist', () => {
  const home = { unit: 'kg', bar: 10, plates: [{ w: 10, n: 1 }, { w: 5, n: 2 }], db: [5, 10], kb: [], step: 5 };
  assert.deepEqual(E.loadsFor(bench, home), [10, 20, 30, 40, 50]);
  assert.deepEqual(E.platesFor(50, home), [10, 5, 5]);
  assert.deepEqual(E.platesFor(30, home), [10]);
  assert.equal(E.platesFor(60, home), null);
  assert.equal(E.platesFor(100, E.defaultKit('kg')).reduce((a, b) => a + b), 40);
  const curl = index.get('0294'), it = { id: '0294', sets: 3, lo: 10, hi: 15, rest: 60 }, o = { unit: 'kg', kit: home };
  assert.deepEqual(E.suggest(it, curl, last(5, 15, 15, 15), o), { weight: 5, reps: 16, kind: 'bridge', next: 10 });
  assert.equal(E.suggest(it, curl, last(5, 18, 18, 18), o).weight, 10);
  assert.equal(E.suggest(it, curl, last(10, 18, 18, 18), o).kind, 'max');
});

test('a break lowers the load', () => {
  const d = n => n * 86400000;
  assert.equal(E.longestGap(d(0), [d(3), d(6)], d(8)), 3);
  assert.equal(E.longestGap(d(0), [d(3), d(33)], d(34)), 30);
  assert.deepEqual(E.suggest(item, bench, last(100, 12, 12, 12), O('kg', { gap: 15 })), { weight: 90, reps: 8, kind: 'back' });
  assert.equal(E.suggest(item, bench, last(100, 12, 12, 12), O('kg', { gap: 60 })).weight, 70);
});

test('alternatives respect the profile and skip exercises already in the day', () => {
  const p = { goal: 'muscle', level: 1, days: 3, minutes: 60, gear: GEAR.home, care: ['shoulder'], focus: 'none' };
  const alts = E.alternatives(db, '0289', p, ['0289', '0314']);
  assert.ok(alts.length);
  assert.ok(alts.every(e => E.allowed(e, p) && !['0289', '0314'].includes(e.id)));
});

test('approach sets are lighter, rising and buildable', () => {
  const kit = E.defaultKit('kg');
  assert.deepEqual(E.rampUp(bench, 50, kit).map(s => s.w), [20, 30, 40]);
  assert.deepEqual(E.rampUp(bench, 20, kit), []);
  assert.deepEqual(E.rampUp(bench, 0, kit), []);
  for (const ex of db.filter(E.isLoaded)) for (const w of [5, 17.5, 60, 140]) {
    const r = E.rampUp(ex, w, kit), loads = E.loadsFor(ex, kit);
    r.forEach((s, i) => assert.ok(s.w < w && loads.includes(s.w) && (!i || s.w > r[i - 1].w), ex.id));
  }
});

test('weeks start on Monday and only count what was done', () => {
  const sun = new Date(2026, 11, 27, 20).getTime(), mon = new Date(2026, 11, 28, 6).getTime(), start = E.weekStart(mon);
  assert.equal(start, new Date(2026, 11, 28).getTime());
  assert.ok(E.weekStart(sun) < start);
  const log = t => ({ at: new Date(t).toISOString(), items: [{ id: '0025', sets: [{ w: 1, r: 1 }, { w: 1, r: 1 }] }] });
  assert.equal(E.doneVolume([log(sun), log(mon)], index, start, start + 7 * 864e5)['Pecho'], 2);
});

test('the next block keeps what improves and replaces what is stuck or skipped', () => {
  const p = { goal: 'muscle', level: 2, days: 3, minutes: 60, gear: GEAR.gym, care: [], focus: 'none', unit: 'kg' };
  const plan = { id: '1', ...E.generate(db, p, 5) };
  const day = plan.days[0], up = day.items[0].id, stuck = day.items[1].id, skipped = day.items[2].id;
  const logs = [1, 2, 3, 4].map(w => ({ at: `2026-12-0${w}T10:00:00Z`, plan: '1', week: w, unit: 'kg', items: [
    { id: up, sets: [{ w: 40 + w * 5, r: 8, e: 2 }] }, { id: stuck, sets: [{ w: w === 4 ? 90 : 30, r: 8, e: 2 }] }] }));
  const b = E.nextBlock(plan, logs, p, db, index), kind = id => b.changes.find(c => c.id === id && c.day === 0);
  assert.equal(kind(up).kind, 'up'); assert.ok(kind(up).gain > 0);
  assert.ok(kind(stuck).kind === 'stuck' && kind(stuck).to && kind(skipped).kind === 'skipped' && kind(skipped).to);
  for (const d of b.days) {
    const ids = d.items.map(i => i.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(E.dayMinutes(d, index) <= p.minutes);
    for (const id of ids) assert.ok(E.allowed(index.get(id), p));
  }
  const hard = logs.map(l => ({ ...l, items: l.items.map(i => ({ ...i, sets: [1, 2, 3].map(() => ({ ...i.sets[0], e: 3 })) })) }));
  assert.ok(E.nextBlock(plan, hard, p, db, index).hard && !E.nextBlock(plan, hard, p, db, index).added);
});
