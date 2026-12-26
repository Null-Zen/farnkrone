// Spielt viele Nächte und zeigt, wie sich passende und unpassende Karten auswirken, auch mit menschlicher Reaktionszeit.
// Aufruf: npm run balance [-- Zahl der Läufe] [Nacht]
const G = require('./regeln-laden');
// verzug: So viele Schritte (1/60 s) vergehen, bis eine Entscheidung ankommt
function spielen(saat, nacht, karten, geschick, { neben = true, verzug = 0 } = {}) {
  const S = G.Kampf.neu(saat, nacht), plan = []; let ein = { x: 0, y: 0 }, n = 0;
  while (S.phase !== 'ende' && S.zeit < 60 * 60 * 10) { if (S.phase !== 'lauf') { G.Kampf.waehlen(S, G.KI.spieler.karte(S, karten)); continue; } if (n % 6 === 0) plan.push([n + verzug, G.KI.spieler.bewegung(S, geschick, neben)]); while (plan.length && plan[0][0] <= n) ein = plan.shift()[1]; n++; G.Kampf.schritt(S, ein); ein.sprint = false; }
  return S;
}
module.exports = { spielen };
if (require.main === module) {
  const n = +process.argv[2] || 24;
  for (const nacht of process.argv[3] ? [process.argv[3]] : ['schuetzen', 'schilde']) for (const verzug of [0, 12, 18]) for (const karten of ['gut', 'schlecht']) {
    const l = Array.from({ length: n }, (_, i) => spielen(1000 + i, nacht, karten, 1, { verzug })), s = l.filter(S => S.ergebnis && S.ergebnis.sieg), mittel = f => (l.reduce((a, S) => a + f(S), 0) / n), wo = {}; for (const S of l) if (!S.ergebnis || !S.ergebnis.sieg) { const g = S.ergebnis ? (S.gruppen.find(q => q.stand === 'laeuft') || { raum: '?' }).raum : 'zeit'; wo[g] = (wo[g] || 0) + 1; }
    console.log(nacht.padEnd(10), 'Reaktion', (verzug / 60).toFixed(1) + ' s', karten.padEnd(9), `Siege ${s.length}/${n}`, `Minuten ${(mittel(S => S.zeit) / 3600).toFixed(1)}`, `Treffer ${mittel(S => S.bilanz.treffer).toFixed(1)}`, 'gescheitert:', JSON.stringify(wo));
  }
}
