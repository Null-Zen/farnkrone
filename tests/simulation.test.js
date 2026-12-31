// Viele ganze Reisen mit dem Testspieler. Die Reaktionszeit wird in Schritten zu 1/60 s angegeben
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden'), { spielen, viele } = require('../werkzeuge/balance');
const reihe = (n, mehr) => Array.from({ length: n }, (_, i) => Object.assign({ saat: 5000 + i }, mehr)), siege = l => l.filter(q => q.sieg).length / l.length, treffer = l => l.reduce((a, q) => a + q.treffer / q.zeit, 0) / l.length;
test('Jede Reise endet, niemand verlässt den Ort, höchstens zwölf Gegner zugleich', () => {
  for (let i = 0; i < 8; i++) {
    let n = 0, meiste = 0, wahlen = 0, orte = new Set(); const S = spielen(6000 + i, { verzug: 6, jeder: (S, l) => {
      meiste = Math.max(meiste, S.gegner.length); orte.add(S.ort.nr); if (l.some(e => e.a === 'wahl')) wahlen++; if (n++ % 60) return; const L = G.Level.von(S); for (const o of [S.held, ...S.gegner, ...S.drops]) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y), 'Stelle ist keine Zahl'); for (const e of [S.held, ...S.gegner]) assert.ok(G.Wald.lesen(L, L.rand, e.x, e.y) > -0.6, `${e.art || 'Held'} außerhalb, Saat ${S.saat}, Ort ${S.ort.nr}`); assert.deepEqual(JSON.parse(JSON.stringify(S)).held, S.held, 'reines JSON');
    } });
    assert.equal(S.phase, 'ende', `Reise ${i} endet nicht, Ort ${S.ort.nr}`); assert.ok(meiste <= 12, `${meiste} Gegner zugleich`); if (S.ergebnis.sieg) { assert.equal(orte.size, 12); assert.ok(wahlen >= 5 && wahlen <= 12, `${wahlen} Auswahlen`); }
  }
});
test('Die Reise ist zu schaffen, aber nie geschenkt, und Ausweichen lohnt sich', async () => {
  const l = await viele([...reihe(16, { verzug: 0 }), ...reihe(32, { verzug: 12 }), ...reihe(40, { verzug: 18 })]), [schnell, mensch, traege] = [l.slice(0, 16), l.slice(16, 48), l.slice(48)];
  console.log('sofort', siege(schnell).toFixed(2), '0,2 s', siege(mensch).toFixed(2), '0,3 s', siege(traege).toFixed(2)); assert.ok(siege(schnell) >= 0.85, 'geübt'); assert.ok(siege(mensch) >= 0.55, 'mit menschlicher Reaktion'); assert.ok(siege(traege) >= 0.15 && siege(traege) < 0.85, 'träge'); assert.ok(treffer(traege) > treffer(schnell) * 1.5, 'Ausweichen lohnt sich');
});
