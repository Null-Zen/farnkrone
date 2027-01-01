// Die Reise durchs Königsland: zwölf Orte hintereinander, welche Gegner dort warten und was die Wege danach versprechen.
// Eine Einheit ist eine Kachel. x geht nach rechts, y nach unten.
(function (G) {
  'use strict';
  const { zahl, waehle, gewichtet } = G.Zufall, Gu = G.Gunst;
  const FREI = 0, NIEDRIG = 1, HOHES = 2;   // was an einer Stelle steht: nichts, etwas Niedriges (Geschosse fliegen darüber) oder Hohes
  const REISE = ['start', 'kampf', 'kampf', 'kampf', 'kampf', 'mini', 'rast', 'kampf', 'kampf', 'kampf', 'rast', 'boss'];
  const LAENDER = { wald: { name: 'Der Alte Wald' }, korn: { name: 'Das Kornland' }, burg: { name: 'Die Grenzbrücke' } }, landVon = nr => nr < 6 ? 'wald' : nr < 11 ? 'korn' : 'burg';
  const ARTEN = { w: 'wolf', s: 'strolch', b: 'wilderer', z: 'zuendler', d: 'schildner', v: 'scheuche' };
  // Gruppen je Kampf der Reise. Je Welle würfelt das Spiel eine davon
  const TRUPPS = {
    1: [['ss', 'www'], ['ssw', 'wwws'], ['sssw', 'wwwss']], 2: [['wwww', 'ssb'], ['ssbw', 'sbbw'], ['sssbw', 'wwwsb']], 3: [['ssbw', 'wwwb'], ['sszb', 'swwwb', 'szbw'], ['ssszb', 'wwwwbz']], 4: [['sswb', 'szww'], ['ssbz', 'wwwwz'], ['sszbw', 'sswwbb'], ['ssszbb', 'swwwwz']],
    7: [['sdb', 'ssvw'], ['dsbw', 'svwwb'], ['ddbss', 'sszvw'], ['dsszbw', 'svvwwb']], 8: [['ddb', 'svbs'], ['dszbw', 'wwwwvz'], ['ddsbb', 'sssvzw'], ['ddsszb', 'wwwsvbz']], 9: [['dssb', 'vwwws'], ['ddzbs', 'svvbw'], ['ddsbzw', 'sssvbbw'], ['dddsbz', 'ssvvbbz']]
  };
  const HAUPTLEUTE = { wald: 'sbz', korn: 'sbzd' };   // wer als Hauptmann vorkommt, in Rüstung und mit zusätzlichem Leben
  // Was ein Weg verspricht. gunst steht mit dem Namen dahinter: gunst:odo
  const LOHN = {
    gunst: { name: 'Gunst', text: 'Drei Gaben zur Wahl' }, stein: { name: 'Schleifstein', text: 'Neue Schwertkunst' }, herz: { name: 'Herzkirsche', text: '25 mehr Leben' },
    brot: { name: 'Honigbrot', text: 'Eine Gabe steigt' }, beutel: { name: 'Münzbeutel', text: '60 Münzen' }, rast: { name: 'Rastplatz', text: 'Brunnen und Krämer' }, mini: { name: 'Der Zöllner', text: 'Sein Wegzoll ist hoch' }, boss: { name: 'Die Grenzbrücke', text: 'Ritter Dornfels wartet' }
  };
  const PREIS = { herz: 90, gunst: 100, brot: 75, trank: 45 };
  // Die Belohnungen der nächsten Orte. Mindestens ein Weg führt zu einer Gunst
  function wege(S, nr) {
    const art = REISE[nr]; if (!art) return []; if (art !== 'kampf') return [{ art, lohn: art === 'mini' ? 'stein' : art === 'rast' ? 'rast' : 'boss', haupt: false }];
    const n = nr === 1 ? 2 : zahl(S) < 0.3 ? 3 : 2, da = [], leute = Object.keys(Gu.LEUTE), getroffen = leute.filter(w => Gu.von(S, w).length);
    const wer = () => 'gunst:' + (getroffen.length && zahl(S) < 0.5 ? waehle(S, getroffen) : waehle(S, leute));   // die Hälfte der Zeit jemand, den du schon kennst
    while (da.length < n) { const art = da.length ? gewichtet(S, ['gunst', 'stein', 'herz', 'brot', 'beutel'], a => a === 'stein' ? nr > 6 && S.kunst.length < 2 ? 14 : 0 : a === 'brot' ? Object.keys(S.gaben).length > 1 ? 16 : 0 : { gunst: 40, herz: 16, beutel: 12 }[a]) : 'gunst', l = art === 'gunst' ? wer() : art; if (!da.includes(l)) da.push(l); }
    for (let i = da.length - 1; i > 0; i--) { const j = Math.floor(zahl(S) * (i + 1)); [da[i], da[j]] = [da[j], da[i]]; }
    const h = nr > 2 && zahl(S) < 0.55 ? Math.floor(zahl(S) * n) : -1; return da.map((lohn, i) => ({ art: 'kampf', lohn, haupt: i === h }));
  }
  const speicher = new Map();
  const L = G.Level = {
    REISE, LAENDER, LOHN, PREIS, TRUPPS, ARTEN, HAUPTLEUTE, FREI, NIEDRIG, HOHES, landVon, wege,
    lohn(l) { const [a, w] = l.split(':'); return w ? { name: 'Gunst: ' + Gu.LEUTE[w].name, text: Gu.LEUTE[w].kern, farbe: Gu.LEUTE[w].farbe } : LOHN[a]; },
    holen(saat, k) { const n = [saat, k.nr, k.tueren, k.thema || '', k.fest || ''].join(); let l = speicher.get(n); if (!l) { l = G.Wald.bauen(saat, k); if (speicher.size > 8) speicher.clear(); speicher.set(n, l); } return l; },
    von: S => L.holen(S.ort.saat ?? S.saat, S.ort),   // in der Geschichte hat jeder Ort seine eigene Saat
    // Auf welchem Weg geht h gerade hinaus? Nummer des Ausgangs, -1 = zurück, null = noch auf dem Platz
    ausgang(l, h) { const w = l.hinaus(h.x, h.y); if (w) return w.nr; const nah = t => Math.hypot(t.x - h.x, t.y - h.y) < 1.25, i = l.tueren.findIndex(nah); return i >= 0 ? i : nah(l.eingang) ? -1 : null; },
    // Was steht an der Stelle (x, y)? Es zählen die runden Körper, der Saum, das Wasser und geschlossene Dornen
    an(S, l, x, y) {
      const W = G.Wald; if (W.lesen(l, l.rand, x, y) < -0.15) return HOHES; let da = W.lesen(l, l.geh, x, y) < 0 ? NIEDRIG : FREI; if (S.zu) for (const q of l.sperren[S.zu]) if (W.naehe(q, x, y) < q.r) return HOHES;
      const n = l.nahe[Math.floor(y) * l.breit + Math.floor(x)]; if (n) for (const q of n) if (W.naehe(q, x, y) < q.r && !S.truemmer.includes(q.k)) { if (q.hoch) return HOHES; da = NIEDRIG; } return da;
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
