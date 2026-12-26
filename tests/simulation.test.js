// Viele ganze Nächte mit dem Testspieler. Die Reaktionszeit wird in Schritten zu 1/60 s angegeben
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden'), { spielen, viele } = require('../werkzeuge/balance');
const ORTE = Object.keys(G.Level.NAECHTE), WAFFEN = G.Waffen.LISTE, REIHEN = ORTE.flatMap(nacht => WAFFEN.map(waffe => ({ nacht, waffe }))), name = r => r.nacht + ' ' + r.waffe;
const reihe = async (n, mehr) => { const l = await viele(REIHEN.flatMap(r => Array.from({ length: n }, (_, i) => Object.assign({ saat: 5000 + i, karten: 'zufall' }, r, mehr)))); return REIHEN.map((r, i) => l.slice(i * n, i * n + n)); };
const siege = l => l.filter(q => q.sieg).length / l.length, treffer = l => l.reduce((a, q) => a + q.treffer, 0) / l.length;
test('Jede Nacht endet, niemand verlässt den Friedhof, höchstens zwölf Gegner zugleich', () => {
  for (const r of REIHEN) for (let i = 0; i < 4; i++) {
    let n = 0, meiste = 0, wahlen = 0; const S = spielen(6000 + i, r.nacht, r.waffe, 'zufall', { verzug: 6, neben: i % 2 === 0, jeder: (S, l) => {
      meiste = Math.max(meiste, S.gegner.length); if (l.some(e => e.a === 'karten')) wahlen++; if (n++ % 60) return; const L = G.Level.von(S); for (const o of [S.held, ...S.gegner, ...S.kugeln]) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y), 'Stelle ist keine Zahl'); for (const e of [S.held, ...S.gegner]) assert.equal(L.boden[Math.floor(e.y) * L.breit + Math.floor(e.x)], 1, `${e.art || 'Held'} außerhalb, Saat ${S.saat}`);
    } });
    assert.equal(S.phase, 'ende', `${name(r)} ${i} endet nicht`); assert.ok(meiste <= 12, `${meiste} Gegner zugleich`); if (S.ergebnis.sieg) assert.ok(wahlen >= 5 && wahlen <= 8, `${wahlen} Auswahlen`);
  }
});
test('Jede Waffe schafft jeden Ort, Ausweichen lohnt sich, keine Waffe ist überall besser', async () => {
  const schnell = await reihe(12, { verzug: 0 }), mensch = await reihe(48, { verzug: 12 }), traege = await reihe(48, { verzug: 18 });
  REIHEN.forEach((r, i) => { console.log(name(r), 'sofort', siege(schnell[i]).toFixed(2), '0,2 s', siege(mensch[i]).toFixed(2), '0,3 s', siege(traege[i]).toFixed(2)); assert.ok(siege(schnell[i]) >= 0.85, name(r) + ' geübt'); assert.ok(siege(mensch[i]) >= 0.7, name(r) + ' mit menschlicher Reaktion'); assert.ok(siege(traege[i]) < 0.95, name(r) + ' ist nie geschenkt'); assert.ok(treffer(traege[i]) > treffer(schnell[i]) * 1.5, 'Ausweichen lohnt sich'); });
  for (const o of [0, 2]) assert.ok(Math.abs(siege(traege[o]) - siege(traege[o + 1])) <= 0.35, 'die Waffen liegen nah beieinander');
});
