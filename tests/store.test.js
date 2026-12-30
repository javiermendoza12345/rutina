const test = require('node:test');
const assert = require('node:assert');
const S = require('../src/store.js');
const E = require('../src/engine.js');
const F = require('../src/figures.js');
const { exercises: db } = require('../data/catalog.js');

const profile = { goal: 'muscle', level: 2, days: 3, minutes: 45, gear: ['db'], care: [], focus: 'none', unit: 'kg' };
const log = (at, w = 10, r = 10) => ({ at, plan: '1', name: 'A', week: 1, unit: 'kg', items: [{ id: '0294', sets: [{ w, r, done: true }] }] });

test('state saved by the first version still loads', () => {
  const old = { profile, plan: { id: '1', ...E.generate(db, profile, 1) }, logs: [log('2026-12-29T10:00:00Z')], session: null };
  const s = S.sanitize(JSON.parse(JSON.stringify(old)));
  assert.equal(s.logs.length, 1);
  assert.deepEqual(s.custom, []);
  assert.deepEqual(S.sanitize(JSON.parse(JSON.stringify(s))), s);
});

test('own exercises are used by the generator and survive a backup', () => {
  const c = S.cleanCustom({ id: 'cabc', name: ' Remo casero ', pattern: 'hpull', kind: 'db', perSide: true, care: ['back', 'x'], steps: 'Uno\n\nDos' });
  const ex = S.toExercise(c);
  assert.deepEqual([ex.name, ex.steps, ex.care], ['Remo casero', ['Uno', 'Dos'], ['back']]);
  const plan = E.generate([ex, ...db.filter(e => e.pattern !== 'hpull' && e.pattern !== 'vpull')], profile, 1);
  assert.ok(plan.days.some(d => d.items.some(i => i.id === 'cabc')));
  const s = S.sanitize({ logs: [], profile, custom: [c], plan: { id: '1', ...plan } });
  assert.equal(s.custom.length, 1);
});

test('bad data is rejected', () => {
  for (const bad of [null, {}, { logs: [{ at: 'x', items: [] }] }, { logs: [], custom: [{ id: '<img>', name: 'a', pattern: 'squat', kind: 'db' }] },
    { logs: [{ ...log('2026-01-01'), items: [{ id: 'nope', sets: [] }] }] }]) assert.throws(() => S.sanitize(bad));
  assert.equal(S.parsePlates('20, abc'), null);
  assert.equal(S.parseWeights('5 -3'), null);
  assert.deepEqual(S.parsePlates('20, 10x2; 2.5'), [{ w: 20, n: 0 }, { w: 10, n: 2 }, { w: 2.5, n: 0 }]);
});

test('backup reminder', () => {
  const now = Date.parse('2026-12-29T12:00:00Z'), s = S.empty();
  assert.equal(S.backupDue(s, now), false);
  s.logs = [log('2026-12-28T10:00:00Z')];
  assert.equal(S.backupDue(s, now), false);
  s.logs = [log('2026-12-10T10:00:00Z')];
  assert.equal(S.backupDue(s, now), true);
  s.backup.snooze = '2027-01-02T00:00:00Z';
  assert.equal(S.backupDue(s, now), false);
  s.backup = { at: '2026-12-11T00:00:00Z', snooze: null };
  assert.equal(S.backupDue(s, now), false);
});

test('records convert units', () => {
  const r = S.records([log('2026-01-01', 20, 10), { ...log('2026-01-02', 50, 5), unit: 'lb' }], '0294', 'kg');
  assert.deepEqual([r.n, r.weight, r.reps], [2, lbToKg(50), 10]);
});
const lbToKg = lb => lb / 2.20462;

test('drawings exist only for catalog exercises and keep their proportions', () => {
  const ids = new Set(db.map(e => e.id));
  for (const id of Object.keys(F.BY_ID)) { assert.ok(ids.has(id), id); assert.ok(F.FIG[F.BY_ID[id]], F.BY_ID[id]); }
  for (const ex of db) { const pics = F.panels(ex); if (pics) assert.ok(!/NaN|undefined/.test(pics.join('')), ex.id); }
  assert.equal(F.panels({ id: 'cabc', equipment: 'barbell' }), null);
});

test('measurements, training days and the guided workout survive a backup; bad values do not', () => {
  const plan = { id: '1', ...E.generate(db, profile, 1) }, d = plan.days[0];
  const s = S.sanitize({ logs: [], profile, plan, weekdays: [1, 3, 3, 9, 'x'], motion: 'si', sizes: [{ at: '2026-12-29', unit: 'cm', waist: 80 }, { at: '2026-12-29', waist: -1 }],
    session: { day: 0, week: 1, rir: 2, name: 'A', items: [], warm: d.warmup, cool: d.cooldown, at: 2 } });
  assert.deepEqual([s.weekdays, s.motion, s.sizes.length, s.sizes[0].arm, s.session.at, s.session.warm], [[1, 3], null, 1, 0, 2, d.warmup]);
  assert.deepEqual(S.sanitize(JSON.parse(JSON.stringify(s))), s);
  const old = S.sanitize({ logs: [], profile, plan, session: { day: 0, week: 1, rir: 2, name: 'A', items: [] } });
  assert.deepEqual([old.session.warm, old.session.at], [[], 0]);
  assert.throws(() => S.sanitize({ logs: [], profile, plan, session: { day: 0, name: 'A', items: [], warm: ['<img>'] } }));
});

test('goals count only sets with enough reps, in any unit', () => {
  const logs = [log('2026-01-01', 40, 8), log('2026-01-08', 60, 3)];
  assert.deepEqual(S.goalMark(logs, { id: '0294', w: 60, r: 5, unit: 'kg' }, 'kg'), { now: 40, target: 60, done: false });
  assert.ok(S.goalMark(logs, { id: '0294', w: 60, r: 1, unit: 'kg' }, 'lb').done);
  assert.deepEqual(S.goalMark(logs, { id: '0294', w: 0, r: 12, unit: 'kg' }, 'kg'), { now: 8, target: 12, done: false });
});

test('goals, supersets, moved days and reminders survive a backup; bad values do not', () => {
  const plan = { id: '1', ...E.generate(db, profile, 1) }, it = plan.days[0].items[0];
  const s = S.sanitize({ logs: [], profile, plan, goals: [{ id: '0294', w: 20, r: 0, unit: 'kg', at: '2026-12-30' }, { id: 'nope', w: 2 }, { id: '0294' }], supersets: true, loud: 'si',
    shift: { week: 5, days: [1, 8] }, weekdaysAt: 'x', remind: { time: '25:00' }, examples: 'constructor', session: { day: 0, week: 1, rir: 2, name: 'A', items: [{ ...it, pair: 1, log: [] }] } });
  assert.deepEqual([s.goals.length, s.goals[0].r, s.supersets, s.loud, s.shift, s.weekdaysAt, s.remind.time, s.examples, s.session.items[0].pair], [1, 1, true, false, { week: 5, days: [1] }, null, '18:00', 'own', 1]);
  assert.deepEqual(S.sanitize(JSON.parse(JSON.stringify(s))), s);
});
