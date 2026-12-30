// Writes what a trainer needs to validate the app: revision/ejercicios.csv (sheet to fill in) and
// revision/hoja.html (drawings, cues and general rules, readable on a phone or printed).
const fs = require('fs'), path = require('path');
const { exercises } = require('../data/catalog.js');
const { OPTIONS } = require('../src/store.js');
const Figures = require('../src/figures.js');
const Engine = require('../src/engine.js');
const Cues = require('../src/cues.js');
const root = path.join(__dirname, '..');
const EXTRA = { warmLow: 'Calentamiento, tren inferior', warmUp: 'Calentamiento, tren superior', coolLow: 'Estiramiento, tren inferior', coolUp: 'Estiramiento, tren superior' };
// Doubts found while comparing names, steps and drawings.
const DOUBTS = {
  '0339': 'Los pasos no describen un curl femoral con mancuerna.',
  '0987': 'Los pasos hablan de pie trasero elevado; el nombre no.',
  '3523': 'El nombre original dice pies en banco; la app sigue los pasos, con la espalda en el banco.',
  '3562': 'El nombre original dice pies en banco; la app sigue los pasos, con la espalda en el banco.',
  '0228': 'Los pasos indican dar la espalda a la polea; suele hacerse de frente.',
  '2300': 'El nombre dice rodillas flexionadas; los pasos, cuerpo recto.',
  '0292': 'La app pide banco, pero los pasos se hacen de pie sin apoyo.'
};
const cell = v => `"${String(v).replace(/"/g, '""')}"`;
const rows = [['ID', 'Ejercicio', 'Nombre original', 'Tipo de movimiento', 'Nivel', 'Equipo', 'Zonas que carga', 'Por lado', 'Dibujo', 'Pasos', 'Duda a revisar', '¿Correcto? (sí/no)', 'Nivel sugerido', 'Zonas sugeridas', 'Observaciones']];
for (const e of exercises) rows.push([e.id, e.name, e.en, OPTIONS.pattern[e.pattern] || EXTRA[e.pattern], OPTIONS.level[e.level],
  e.gear.map(g => OPTIONS.gear[g]).join(' + ') || 'Ninguno', e.care.map(c => OPTIONS.care[c]).join(', '), e.perSide ? 'Sí' : '', Figures.has(e.id) ? 'Sí' : '', e.steps.join(' '), DOUBTS[e.id] || '', '', '', '', '']);
// The BOM lets Excel read the accents. IDs keep their leading zeros as ="0001".
const csv = '\uFEFF' + rows.map((r, i) => r.map((v, k) => i && k === 0 ? `"=""${v}"""` : cell(v)).join(',')).join('\r\n') + '\r\n';

// ---------- printable sheet ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The rules live in LEEME.md only; its table is the source of the one in the page.
function rulesTable() {
  const lines = fs.readFileSync(path.join(root, 'revision', 'LEEME.md'), 'utf8').split(/\r?\n/).filter(l => /^\|(?!-)/.test(l)).slice(1);
  return lines.map(l => l.split('|').slice(1, -1).map(x => x.trim())).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td class="box">☐ Sí ☐ No</td></tr>`).join('\n');
}
function sheet() {
  const css = fs.readFileSync(path.join(root, 'src', 'style.css'), 'utf8').replace(/\r\n/g, '\n');
  const light = css.match(/:root \{[\s\S]*?\n\}/)[0], fig = css.split('\n').filter(l => /^\.fig[ {]/.test(l)).join('\n');
  const card = e => {
    const main = Engine.musclesOf(e)[0] || Figures.stretched(e.id), pics = Figures.panels(e, main), cues = pics && Cues[Figures.nameOf(e.id)].split('|');
    return `<article><h3>${esc(e.name)} <small>${e.id}, ${esc(e.en)}</small></h3>
<div class="row">${pics ? pics.map((p, i) => `<figure>${p}<figcaption>${i + 1}. ${esc(cues[i])}</figcaption></figure>`).join('') : '<p>Sin dibujo: la app no lo propone.</p>'}</div>
<p>Nivel: ${OPTIONS.level[e.level]}. Equipo: ${e.gear.map(g => OPTIONS.gear[g]).join(' + ') || 'ninguno'}. Zonas que carga: ${e.care.map(c => OPTIONS.care[c]).join(', ') || 'ninguna'}.${e.perSide ? ' Un lado a la vez.' : ''}</p>
${DOUBTS[e.id] ? `<p><strong>Duda:</strong> ${esc(DOUBTS[e.id])}</p>\n` : ''}<p class="box">Dibujo ☐ Sí ☐ No &nbsp; Nivel y zonas ☐ Sí ☐ No &nbsp; Notas: ______________________</p></article>`;
  };
  const groups = [...new Set(exercises.map(e => e.pattern))];
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Rutina: hoja para el entrenador</title>
<style>
${light}
:root { color-scheme: light; }
${fig}
* { box-sizing: border-box; }
body { max-width: 860px; margin: 0 auto; padding: 24px 16px; background: #fff; color: var(--ink); font: 15px/1.5 "Segoe UI", system-ui, sans-serif; }
article { border-top: 1px solid var(--line); padding: 14px 0; break-inside: avoid; }
h3 { margin: 0 0 8px; } small { font-weight: 400; color: var(--soft); } p { margin: 6px 0; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; max-width: 560px; } figure { margin: 0; } .fig { height: 150px; } figcaption { font-size: .9rem; }
table { border-collapse: collapse; width: 100%; } td, th { text-align: left; vertical-align: top; padding: 8px 10px 8px 0; border-bottom: 1px solid var(--line); } td.box { white-space: nowrap; }
</style></head><body>
<h1>Hoja para el entrenador</h1>
<p>Rutina es una app personal que arma rutinas de ejercicio. Ningún profesional ha validado todavía sus reglas ni sus dibujos. Marca lo que esté bien, lo que no, y anota el cambio que harías. En amarillo, el músculo principal.</p>
<h2>Reglas generales</h2>
<table><thead><tr><th>Regla</th><th>Qué hace la app</th><th>¿De acuerdo?</th></tr></thead><tbody>
${rulesTable()}
</tbody></table>
${groups.map(g => `<h2>${esc(OPTIONS.pattern[g] || EXTRA[g])}</h2>\n${exercises.filter(e => e.pattern === g).map(card).join('\n')}`).join('\n')}
</body></html>
`;
}
module.exports = { sheet };
if (require.main === module) {
  fs.writeFileSync(path.join(root, 'revision', 'ejercicios.csv'), csv);
  fs.writeFileSync(path.join(root, 'revision', 'hoja.html'), sheet());
  console.log(`${rows.length - 1} ejercicios, ${Object.keys(DOUBTS).length} dudas señaladas`);
}
