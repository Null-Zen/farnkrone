// Baut aus einer Zahl immer denselben Friedhof: Plätze von links nach rechts, verbunden durch Wege, dazu ein Seitenweg.
// Eine Einheit ist eine Kachel. x geht nach rechts, y nach unten.
(function (G) {
  'use strict';
  const { zahl, ganz, chance, waehle } = G.Zufall;
  const HOCH = 44, FREI = 0, NIEDRIG = 1, HOHES = 2;   // was auf einer Zelle steht: nichts, etwas Niedriges (Geschosse fliegen darüber) oder Hohes
  // Zwei Orte mit gemischten Gegnern. Sie unterscheiden sich vor allem im Bau, die Mischung schwankt nur etwas.
  // wellen: je Platz mehrere Wellen, je Welle mehrere Möglichkeiten, eine davon würfelt die Nacht. k = Klinge, s = Schütze, d = Schildträger
  // leer: Anteil freier Stellen, dinge: was dort sonst steht, aufsteigend bis 1. splitter: Der Wächter wirft Splitter
  const NAECHTE = {
    feld: { name: 'Das Gräberfeld', text: 'Weite Plätze, wenig Deckung.', splitter: true, helfer: 'ks', weg: 4, leer: 0.5, dinge: [['saeule', 0.2], ['baum', 0.38], ['grab', 0.7], ['kreuz', 0.9], ['sarg', 1]],
      plan: [['start', 9, 7], ['eins', 19, 10], ['zwei', 21, 11], ['mini', 20, 11], ['drei', 22, 11], ['vier', 21, 11], ['boss', 23, 12]],
      wellen: { eins: [['kkkk', 'kkks'], ['kkkss', 'kkkks']], zwei: [['kkkss', 'kkkks'], ['kkkkss', 'kkkssd'], ['kkkkssd', 'kkkkdss']], neben: [['kkkssd', 'kkkkss'], ['kkkkssdd', 'kkkksssd']], mini: [['Rss', 'Rkks']],
        drei: [['kkkkkss', 'kkkkssd'], ['kkkkksss', 'kkkkssdd'], ['kkkkkkssd', 'kkkkksssd']], vier: [['kkkkkssd', 'kkkksssd'], ['kkkkkksss', 'kkkkkssdd'], ['kkkkssddd', 'kkkksssdd'], ['kkkkkkssd', 'kkkkksssd']], boss: [['W']] } },
    gruft: { name: 'Die Gruft', text: 'Enge Hallen, viele Säulen.', splitter: false, helfer: 'ds', weg: 3, leer: 0.35, dinge: [['saeule', 0.62], ['sarg', 1]],
      plan: [['start', 9, 7], ['eins', 17, 8], ['zwei', 18, 9], ['mini', 19, 10], ['drei', 18, 8], ['vier', 18, 9], ['boss', 22, 12]],
      wellen: { eins: [['kkkk', 'kkkd'], ['kkkks', 'kkkds']], zwei: [['kkkkd', 'kkkks'], ['kkkkds', 'kkkkss'], ['kkkkdds', 'kkkkdss']], neben: [['kkkkds', 'kkkkkd'], ['kkkkkdds', 'kkkkddss']], mini: [['Rds', 'Rkks']],
        drei: [['kkkkkds', 'kkkkkss'], ['kkkkdds', 'kkkkdss'], ['kkkkkddss', 'kkkkkdsss']], vier: [['kkkkkds', 'kkkkkdd'], ['kkkkkddss', 'kkkkkkdss'], ['kkkkddss', 'kkkkkdss'], ['kkkkkkddss', 'kkkkkddss']], boss: [['W']] } }
  };
  const speicher = new Map();

  function bauen(saat, nacht) {
    const N = NAECHTE[nacht], o = { zufall: (saat ^ (nacht === 'feld' ? 0 : 0x2f6b)) | 0 }, plan = N.plan, wh = N.weg;
    const raeume = [], wege = []; let x = 3, m = 22;
    plan.forEach(([art, b, h], i) => {
      if (i) { m = Math.max(20, Math.min(24, m + ganz(o, -2, 2))); }
      const r = { art, x, y: m - (h >> 1), b, h }; raeume.push(r);
      if (i) { const a = raeume[i - 1], von = Math.max(a.y, r.y) + 1, bis = Math.min(a.y + a.h, r.y + r.h) - wh - 1, y = ganz(o, von, Math.max(von, bis)); wege.push({ x: a.x + a.b, y, b: r.x - a.x - a.b, h: wh, von: a.art, nach: art }); }
      x += b + ganz(o, 4, 6);
    });
    // Seitenweg: vom zweiten Platz nach oben oder unten zu einem kleinen Platz mit Truhe
    const z = raeume[2], oben = chance(o, 0.5), wx = z.x + ganz(o, 6, z.b - 10), n = { art: 'neben', x: wx - 5, y: oben ? z.y - 13 : z.y + z.h + 4, b: 15, h: 9 };
    raeume.push(n); wege.push({ x: wx, y: oben ? z.y - 4 : z.y + z.h, b: 4, h: 4, von: 'zwei', nach: 'neben' });
    const breit = x + 2, boden = new Uint8Array(breit * HOCH), fest = new Uint8Array(breit * HOCH).fill(HOHES), objekte = [], lichter = [], urnen = [], tore = {};
    for (const f of [...raeume, ...wege]) for (let j = f.y; j < f.y + f.h; j++) for (let i = f.x; i < f.x + f.b; i++) { boden[j * breit + i] = 1; fest[j * breit + i] = FREI; }
    const stellen = (art, i, j, was) => { objekte.push({ art, x: i, y: j }); fest[j * breit + i] = was; if (art === 'sarg') fest[j * breit + i + 1] = was; };
    for (const r of raeume) {
      if (r.art === 'boss') { for (const i of [5, 11, 17]) for (const j of [3, 8]) stellen('saeule', r.x + i, r.y + j, HOHES); }
      else if (r.art === 'mini') { for (const i of [4, 15]) for (const j of [2, 8]) stellen('saeule', r.x + i, r.y + j, HOHES); }
      else if (r.art !== 'start') {
        // Raster aus möglichen Plätzen mit Abstand, damit nie etwas zugestellt wird
        const reihen = r.h > 9 ? [2, 5, 8].filter(j => j < r.h - 1) : [2, 6], spalten = []; for (let i = 3; i < r.b - 3; i += 4) spalten.push(i);
        for (const i of spalten) for (const j of reihen) { if (chance(o, N.leer)) continue; const a = zahl(o); if (r.art === 'neben' && i > 4 && i < 10 && j > 2 && j < 7) continue; const d = N.dinge.find(q => a < q[1])[0]; stellen(d, r.x + i, r.y + j, d === 'saeule' || d === 'baum' ? HOHES : NIEDRIG); }
      }
      for (const i of [0, r.b - 1]) { stellen('schale', r.x + i, r.y, NIEDRIG); lichter.push({ x: r.x + i + 0.5, y: r.y + 0.5, r: 5.5 }); }
      if (r.art !== 'start') for (let k = ganz(o, 2, 4); k > 0; k--) { const i = r.x + ganz(o, 1, r.b - 2), j = r.y + (chance(o, 0.5) ? 0 : r.h - 1); if (fest[j * breit + i] === FREI && !urnen.some(u => Math.abs(u.x - i - 0.5) < 1 && Math.abs(u.y - j - 0.5) < 1)) urnen.push({ x: i + 0.5, y: j + 0.5 }); }
      for (let k = ganz(o, 1, 4); k > 0; k--) objekte.push({ art: waehle(o, ['gebein', 'schutt0', 'schutt1', 'schutt2']), x: r.x + ganz(o, 1, r.b - 2), y: r.y + ganz(o, 1, r.h - 2), flach: true });
    }
    // Vor die Eingänge gehört nichts Festes
    for (const w of wege) for (const q of w.nach === 'neben' ? [] : [w.x - 1, w.x + w.b]) for (let j = w.y; j < w.y + w.h; j++) if (fest[j * breit + q] === NIEDRIG && !objekte.some(p => p.art === 'schale' && p.x === q && p.y === j)) { const k = objekte.findIndex(p => !p.flach && p.y === j && (p.x === q || p.art === 'sarg' && p.x === q - 1)); if (k >= 0) { fest[j * breit + objekte[k].x] = FREI; if (objekte[k].art === 'sarg') fest[j * breit + objekte[k].x + 1] = FREI; objekte.splice(k, 1); } }
    // Tore schließen den Platz des Ritters und des Wächters, solange dort gekämpft wird
    for (const art of ['mini', 'boss']) tore[art] = wege.filter(w => w.von === art || w.nach === art).flatMap(w => { const q = w.nach === art ? w.x + w.b - 1 : w.x; return Array.from({ length: w.h }, (_, j) => (w.y + j) * breit + q); });
    const s = raeume[0]; return { saat, nacht, breit, hoch: HOCH, boden, fest, raeume, wege, objekte, lichter, urnen, tore, start: { x: s.x + 3.5, y: s.y + s.h / 2 } };
  }
  // Ausgetretener Pfad, nur zum Zeichnen: Punkte {x, y, w, neben} durch alle Plätze, neben = Abzweigung zur Truhe.
  // Rechnet ohne den Zufall des Friedhofs, damit alte Friedhöfe gleich bleiben. Hindernissen weicht er aus.
  function pfad(L) {
    const mitte = w => w.y + w.h / 2, haupt = [], aus = [], raum = art => L.raeume.find(r => r.art === art);
    const frei = (x, y) => { const k = Math.floor(y) * L.breit + Math.floor(x); return L.boden[k] === 1 && L.fest[k] === FREI; };
    const platz = (x, y) => [-0.55, 0, 0.55].every(a => [-0.45, 0, 0.45].every(b => frei(x + a, y + b)));
    const setzen = (x, y, w, neben) => { for (let d = 0; d < 2.6; d += 0.2) for (const z of [d, -d]) { const a = x - Math.sin(w) * z, b = y + Math.cos(w) * z; if (platz(a, b)) { aus.push({ x: a, y: b, w, neben }); return; } } };
    const linie = (l, neben) => { let rest = 0; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.hypot(c - a, d - b), w = Math.atan2(d - b, c - a); for (; rest < n; rest += neben ? 0.5 : 0.7) setzen(a + (c - a) * rest / n, b + (d - b) * rest / n, w, neben); rest -= n; } };
    haupt.push([L.start.x, L.start.y]);
    for (const w of L.wege.filter(q => q.nach !== 'neben')) {
      const [x, y] = haupt[haupt.length - 1], y2 = mitte(w), n = Math.max(2, Math.ceil(w.x - x)); for (let i = 1; i <= n; i++) { const v = i / n; haupt.push([x + (w.x - x) * v, y + (y2 - y) * v * v * (3 - 2 * v) + Math.sin(v * Math.PI * 2) * 0.5]); }
      haupt.push([w.x + w.b, y2]);
    }
    const b = raum('boss'), e = haupt[haupt.length - 1]; haupt.push([b.x + 3, e[1]]); linie(haupt, false);
    const w = L.wege.find(q => q.nach === 'neben'), n = raum('neben'), x = w.x + w.b / 2, ab = aus.reduce((a, q) => Math.abs(q.x - x) < Math.abs(a.x - x) ? q : a); linie([[x, ab.y], [x, w.y < ab.y ? w.y : w.y + w.h], [n.x + n.b / 2, n.y + n.h / 2]], true); return aus;
  }
  G.Level = {
    NAECHTE, FREI, NIEDRIG, HOHES, pfad,
    holen(saat, nacht) { const k = nacht + saat; let l = speicher.get(k); if (!l) { l = bauen(saat, nacht); if (speicher.size > 8) speicher.clear(); speicher.set(k, l); } return l; },
    von: S => G.Level.holen(S.saat, S.nacht),
    raum: (L, art) => L.raeume.find(r => r.art === art),
    // Was steht auf Zelle (i, j)? Berücksichtigt zerbrochene Säulen und geschlossene Tore.
    zelle(S, L, i, j) { if (i < 0 || j < 0 || i >= L.breit || j >= L.hoch) return HOHES; const k = j * L.breit + i, f = L.fest[k]; if (S.zu && L.tore[S.zu].includes(k)) return HOHES; return f && S.truemmer.includes(k) ? FREI : f; }
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
