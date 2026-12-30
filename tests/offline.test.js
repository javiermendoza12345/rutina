const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { build, FILES } = require('../tools/build-sw.js');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');

test('sw.js matches the current files (run node tools/build-sw.js)', () => assert.equal(read('sw.js'), build()));

test('every local file used by the page and the manifest is available offline', () => {
  const page = [...read('index.html').matchAll(/(?:src|href)="(?!https?:)([^"]+)"/g)].map(m => m[1]);
  for (const f of [...page, ...JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src)]) assert.ok(FILES.includes(f), f);
});

test('the public files neither contain nor list Gym visual media', () => {
  assert.match(read('.gitignore'), /^data\/media\.js$/m);
  const all = fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter(d => d.isFile())
    .map(d => path.relative(root, path.join(d.parentPath, d.name)).replace(/\\/g, '/')).filter(f => !f.startsWith('.git/') && f !== 'data/media.js');
  for (const f of all) {
    assert.ok(!/\.(gif|jpe?g|webp|mp4)$/i.test(f), f);
    if (/\.png$/i.test(f)) assert.match(f, /^icons\/icon-\d+\.png$/);
    else assert.ok(!/(images|videos)\/\d{4}-/.test(read(f)), f);
  }
  assert.ok(!FILES.includes('data/media.js'));
});

test('the animations are optional and off by default, and the review sheet is up to date', () => {
  assert.equal(require('../src/store.js').empty().examples, 'own');
  assert.equal(read('revision/hoja.html'), require('../tools/build-review.js').sheet());
});
