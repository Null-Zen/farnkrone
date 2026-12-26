// Viele ganze Nächte mit dem Testspieler
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden');
// verzug: menschliche Reaktionszeit in Schritten
function spielen(saat, nacht, karten, geschick, neben, verzug) {
  const S = G.Kampf.neu(saat, nacht), plan = []; let ein = { x: 0, y: 0 }, n = 0, viele = 0, wahlen = 0;
  while (S.phase !== 'ende' && S.zeit < 36000) {
    if (S.phase !== 'lauf') { wahlen++; assert.ok(G.Kampf.waehlen(S, G.KI.spieler.karte(S, karten))); continue; } if (n % 6 === 0) plan.push([n + verzug, G.KI.spieler.bewegung(S, geschick, neben)]); while (plan.length && plan[0][0] <= n) ein = plan.shift()[1]; n++; G.Kampf.schritt(S, ein); ein.sprint = false; viele = Math.max(viele, S.gegner.length);
    if (n % 60 === 0) { const L = G.Level.holen(saat); for (const o of [S.held, ...S.gegner, ...S.kugeln]) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y), 'Stelle ist keine Zahl'); for (const e of [S.held, ...S.gegner]) assert.equal(L.boden[Math.floor(e.y) * L.breit + Math.floor(e.x)], 1, `${e.art || 'Held'} außerhalb, Saat ${saat}`); }
  }
  assert.equal(S.phase, 'ende', `Saat ${saat} ${nacht} endet nicht`); return { S, viele, wahlen, sieg: S.ergebnis.sieg };
}
const N = 30, reihe = (nacht, karten, geschick, neben = true, verzug = 0) => Array.from({ length: N }, (_, i) => spielen(5000 + i, nacht, karten, geschick, neben, verzug)), siege = l => l.filter(q => q.sieg).length, treffer = l => l.reduce((a, q) => a + q.S.bilanz.treffer, 0) / N;
for (const nacht of ['schuetzen', 'schilde']) test(`${G.Level.NAECHTE[nacht].name}: jeder Lauf endet, Können und passende Karten zahlen sich aus`, () => {
  const gut = reihe(nacht, 'gut', 1), schlecht = reihe(nacht, 'schlecht', 1), langsam = reihe(nacht, 'gut', 1, true, 12), beides = reihe(nacht, 'schlecht', 1, true, 12); console.log(nacht, 'gut', siege(gut), treffer(gut).toFixed(1), 'schlecht', siege(schlecht), treffer(schlecht).toFixed(1), 'langsam', siege(langsam), treffer(langsam).toFixed(1), 'langsam und schlecht', siege(beides), treffer(beides).toFixed(1));
  assert.ok(siege(gut) >= N * 0.8, 'geübt gewinnt meistens'); assert.ok(siege(schlecht) >= N * 0.5, 'falsche Karten sind schaffbar'); assert.ok(treffer(schlecht) > treffer(gut), 'falsche Karten kosten Leben'); assert.ok(treffer(langsam) > treffer(gut) * 1.2, 'Ausweichen lohnt sich');
  assert.ok(siege(langsam) >= N * 0.7, 'mit menschlicher Reaktion gut schaffbar'); assert.ok(siege(langsam) >= siege(beides) && treffer(beides) > treffer(langsam), 'gerade dann helfen passende Karten');
  for (const q of [...gut, ...schlecht]) assert.ok(q.viele <= 12, `${q.viele} Gegner zugleich`); for (const q of gut) if (q.sieg) assert.ok(q.wahlen >= 4 && q.wahlen <= 9, `${q.wahlen} Auswahlen`);
});
test('Zufällige Karten und ohne Seitenweg', () => { for (const nacht of ['schuetzen', 'schilde']) for (const l of [reihe(nacht, 'zufall', 0.7), reihe(nacht, 'zufall', 0.7, false)]) assert.ok(siege(l) >= N * 0.4, `${nacht}: ${siege(l)}`); });
