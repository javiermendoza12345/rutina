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
