// Draws the app icon (a dumbbell made of rectangles) as PNG files, without dependencies.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const BG = [11, 107, 75], FG = [255, 255, 255];
// x, y, width, height as fractions; everything stays inside the maskable safe zone.
const BARS = [[.36, .46, .28, .08], [.29, .32, .09, .36], [.62, .32, .09, .36], [.21, .39, .07, .22], [.72, .39, .07, .22]];
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(zlib.crc32(body), body.length + 4);
  return out;
}
function png(n) {
  const raw = Buffer.alloc(n * (n * 3 + 1));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n, v = (y + .5) / n;
    const on = BARS.some(([a, b, w, h]) => u >= a && u < a + w && v >= b && v < b + h);
    raw.set(on ? FG : BG, y * (n * 3 + 1) + 1 + x * 3);
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(n, 0); head.writeUInt32BE(n, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const n of [180, 192, 512]) fs.writeFileSync(path.join(__dirname, '..', 'icons', `icon-${n}.png`), png(n));
