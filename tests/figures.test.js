const test = require('node:test'), assert = require('node:assert');
const { exercises } = require('../data/catalog.js'), Figures = require('../src/figures.js');

test('every exercise has an example, except those whose steps contradict their name', () => {
  const missing = exercises.filter(e => !Figures.has(e.id)).map(e => e.id).sort();
  assert.deepEqual(missing, ['0228', '0339']);
});

test('drawings are complete and stay inside the frame', () => {
  for (const e of exercises.filter(x => Figures.has(x.id))) {
    const svg = Figures.svg(e);
    assert.ok(svg && !/NaN|undefined|null/.test(svg), e.id);
    for (const m of svg.matchAll(/points="([^"]+)"/g)) for (const p of m[1].split(' ')) {
      const [x, y] = p.split(',').map(Number);
      assert.ok(x >= -6 && x <= 106 && y >= -20 && y <= 98, `${e.id}: ${p}`);
    }
  }
});
