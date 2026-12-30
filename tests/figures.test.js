const test = require('node:test'), assert = require('node:assert');
const { exercises } = require('../data/catalog.js'), Figures = require('../src/figures.js'), Cues = require('../src/cues.js');

test('every exercise has an example, except those whose steps contradict their name', () => {
  const missing = exercises.filter(e => !Figures.has(e.id)).map(e => e.id).sort();
  assert.deepEqual(missing, ['0228', '0339']);
});

test('both positions are drawn whole, in the same frame and with an instruction each', () => {
  for (const e of exercises.filter(x => Figures.has(x.id))) {
    const pics = Figures.panels(e), cues = (Cues[Figures.nameOf(e.id)] || '').split('|');
    assert.equal(pics.length, 2, e.id);
    assert.ok(cues.length === 2 && cues.every(c => c.endsWith('.')), `${e.id}: ${cues}`);
    const frame = pics.map(p => p.match(/viewBox="([^"]+)"/)[1]);
    assert.equal(frame[0], frame[1], e.id);
    const [x0, y0, w, h] = frame[0].split(' ').map(Number);
    const cropped = (Figures.FIG[Figures.nameOf(e.id)][2] || {}).crop;
    for (const svg of pics) {
      assert.ok(!/NaN|undefined|null|Infinity/.test(svg), e.id);
      for (const m of svg.matchAll(/points="([^"]+)"/g)) for (const p of m[1].split(' ')) {
        const [x, y] = p.split(',').map(Number);
        assert.ok(cropped || x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + h, `${e.id}: ${p}`);
      }
    }
  }
});

test('the movement goes from one position to the other, in frame and with whole limbs', () => {
  const done = new Set();
  for (const e of exercises.filter(x => Figures.has(x.id))) {
    const name = Figures.nameOf(e.id);
    if (done.has(name)) continue;
    done.add(name);
    const pics = Figures.frames(e, 'Pecho', 9);
    assert.equal(pics.length, 9);
    assert.equal(new Set(pics.map(p => p.match(/viewBox="([^"]+)"/)[1])).size, 1, name);
    assert.ok(new Set(pics).size === 9, name + ' does not move');
    const [x0, y0, w, h] = pics[0].match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), cropped = (Figures.FIG[name][2] || {}).crop;
    for (const svg of pics) {
      assert.ok(!/NaN|undefined|null|Infinity/.test(svg), name);
      for (const m of svg.matchAll(/class="(\w+)" points="([^"]+)"/g)) {
        const p = m[2].split(' ').map(q => q.split(',').map(Number));
        for (const [x, y] of p) assert.ok(cropped || x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + h, name);
        if (Figures.FIG[name][0].hip && m[1] === 'thigh') assert.ok(Math.abs(Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) - 21) < 3.5, `${name}: thigh`);
      }
    }
  }
});
