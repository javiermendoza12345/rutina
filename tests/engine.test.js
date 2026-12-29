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

test('double progression', () => {
  const ex = index.get('0025'), item = { id: '0025', sets: 3, lo: 8, hi: 12, rest: 90 };
  const last = (w, ...r) => ({ unit: 'kg', sets: r.map(x => ({ w, r: x })) });
  assert.equal(E.suggest(item, ex, null, 'kg').kind, 'first');
  assert.deepEqual(E.suggest(item, ex, last(40, 12, 12, 12), 'kg'), { weight: 42.5, reps: 8, kind: 'up' });
  assert.deepEqual(E.suggest(item, ex, last(40, 10, 9, 9), 'kg'), { weight: 40, reps: 10, kind: 'reps' });
  assert.equal(E.suggest(item, ex, last(40, 12), 'kg').kind, 'reps');
  assert.equal(E.suggest(item, ex, last(40, 6, 5, 5), 'kg').kind, 'down');
  assert.equal(E.suggest(item, ex, last(40, 12, 12, 12), 'kg', true).weight, 35);
  assert.equal(E.suggest(item, ex, last(40, 10, 9, 9), 'lb').weight, 90);
});

test('alternatives respect the profile and skip exercises already in the day', () => {
  const p = { goal: 'muscle', level: 1, days: 3, minutes: 60, gear: GEAR.home, care: ['shoulder'], focus: 'none' };
  const alts = E.alternatives(db, '0289', p, ['0289', '0314']);
  assert.ok(alts.length);
  assert.ok(alts.every(e => E.allowed(e, p) && !['0289', '0314'].includes(e.id)));
});
