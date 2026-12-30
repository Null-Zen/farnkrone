// Die Orte: was sie unterscheidet, welche Gegner dort warten und was an einer Stelle steht. Gebaut wird der Wald in wald.js.
// Eine Einheit ist eine Kachel. x geht nach rechts, y nach unten.
(function (G) {
  'use strict';
  const FREI = 0, NIEDRIG = 1, HOHES = 2;   // was an einer Stelle steht: nichts, etwas Niedriges (Geschosse fliegen darüber) oder Hohes
  // naht, lockt, sieg: Ansagen beim großen Gegner auf halbem Weg und beim letzten, Überschrift nach dem Sieg
  // arten: welche Gegner hinter den Kürzeln stehen, R = der große auf halbem Weg, W = der letzte. helfer: wen die beiden rufen
  // wellen: je Platz mehrere Wellen, je Welle mehrere Möglichkeiten, eine davon würfelt das Spiel. Die Mischung schwankt nur etwas
  const NAECHTE = {
    wald: { name: 'Der Alte Wald', text: 'Gewundene Wege, jedes Mal andere Kampfplätze.', naht: 'Ein Raubritter versperrt den Weg', lockt: 'Lock den Wurzelkönig gegen einen Findling!', sieg: 'Der Wald atmet auf', arten: { k: 'keiler', s: 'sporling', d: 'wurzelwicht', R: 'raubritter', W: 'wurzelkoenig' }, helfer: 'ks',
      wellen: { eins: [['kkk', 'kkks'], ['kkks', 'kkkk']], zwei: [['kkks', 'kkkd'], ['kkkss', 'kkkkd'], ['kkkssd', 'kkkkss']], neben: [['kkkss', 'kkkkd'], ['kkkssd', 'kkkkss']], mini: [['Rss', 'Rks']],
        drei: [['kkkkss', 'kkkksd'], ['kkkkssd', 'kkkkkss'], ['kkkkksd', 'kkkksss']], vier: [['kkkksd', 'kkksss'], ['kkkkssd', 'kkkkksd'], ['kkkssdd', 'kkkksss'], ['kkkkkssd', 'kkkkkdss']], boss: [['W']] } }
  };
  const speicher = new Map();
  G.Level = {
    NAECHTE, FREI, NIEDRIG, HOHES,
    holen(saat, nacht) { const k = nacht + saat; let l = speicher.get(k); if (!l) { l = G.Wald.bauen(saat, nacht); if (speicher.size > 8) speicher.clear(); speicher.set(k, l); } return l; },
    von: S => G.Level.holen(S.saat, S.nacht),
    raum: (L, art) => L.raeume.find(r => r.art === art),
    // Was steht an der Stelle (x, y)? Es zählen die runden Körper, der Waldsaum, das Wasser und geschlossene Dornen
    an(S, L, x, y) {
      const W = G.Wald; if (W.lesen(L, L.rand, x, y) < -0.15) return HOHES; let da = W.lesen(L, L.geh, x, y) < 0 ? NIEDRIG : FREI; if (S.zu) for (const q of L.sperren[S.zu]) if (W.naehe(q, x, y) < q.r) return HOHES;
      const l = L.nahe[Math.floor(y) * L.breit + Math.floor(x)]; if (l) for (const q of l) if (W.naehe(q, x, y) < q.r && !S.truemmer.includes(q.k)) { if (q.hoch) return HOHES; da = NIEDRIG; } return da;
    },
    // Liegt die Stelle auf dem Platz? saum: so weit muss sie vom Rand weg sein
    drin: (L, r, x, y, saum = 0) => Math.hypot((x - r.mx) / (r.rx - saum), (y - r.my) / (r.ry - saum)) < 1,
    draussen: (L, x, y) => G.Wald.lesen(L, L.geh, x, y) < 0
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
