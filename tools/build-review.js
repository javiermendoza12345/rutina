// Writes revision/ejercicios.csv: the sheet a trainer fills in to validate the classification.
const fs = require('fs'), path = require('path');
const { exercises } = require('../data/catalog.js');
const { OPTIONS } = require('../src/store.js');
const Figures = require('../src/figures.js');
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
fs.writeFileSync(path.join(__dirname, '..', 'revision', 'ejercicios.csv'), csv);
console.log(`${rows.length - 1} ejercicios, ${Object.keys(DOUBTS).length} dudas señaladas`);
