// Baut aus einer Zahl immer denselben Friedhof: Plätze von links nach rechts, verbunden durch Wege, dazu ein Seitenweg.
// Eine Einheit ist eine Kachel. x geht nach rechts, y nach unten.
(function (G) {
  'use strict';
  const { zahl, ganz, chance, waehle } = G.Zufall;
  const HOCH = 44, FREI = 0, NIEDRIG = 1, HOHES = 2;   // was auf einer Zelle steht: nichts, etwas Niedriges (Geschosse fliegen darüber) oder Hohes
  // Wellen je Gruppe: k = Klinge, s = Schütze, d = Schildträger
  const NAECHTE = {
    schuetzen: { name: 'Erste Nacht', helfer: 's', eins: ['kss', 'kkss'], zwei: ['kksss', 'kksss', 'kdssss'], neben: ['kksss', 'kdssss'], mini: ['ss'], drei: ['kkssss', 'kdssss', 'kkdssss'] },
    schilde: { name: 'Zweite Nacht', helfer: 'd', eins: ['kkd', 'kkdd'], zwei: ['kkkdd', 'kkddd', 'kkdddd'], neben: ['kkkdd', 'kkdddd'], mini: ['kd'], drei: ['kkkddd', 'kkdddd', 'kkkdddds'] }
  };
  const speicher = new Map();

  function bauen(saat) {
    const o = { zufall: saat | 0 }, plan = [['start', 9, 7], ['eins', 18, 9], ['zwei', 20, 10], ['mini', 20, 11], ['drei', 20, 10], ['boss', 23, 12]];
    const raeume = [], wege = []; let x = 3, m = 22;
    plan.forEach(([art, b, h], i) => {
      if (i) { m = Math.max(20, Math.min(24, m + ganz(o, -2, 2))); }
      const r = { art, x, y: m - (h >> 1), b, h }; raeume.push(r);
      if (i) { const a = raeume[i - 1], von = Math.max(a.y, r.y) + 1, bis = Math.min(a.y + a.h, r.y + r.h) - 5, y = ganz(o, von, Math.max(von, bis)); wege.push({ x: a.x + a.b, y, b: r.x - a.x - a.b, h: 4, von: a.art, nach: art }); }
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
        for (const i of spalten) for (const j of reihen) { if (chance(o, 0.45)) continue; const a = zahl(o); if (r.art === 'neben' && i > 4 && i < 10 && j > 2 && j < 7) continue; if (a < 0.4) stellen('saeule', r.x + i, r.y + j, HOHES); else if (a < 0.62) stellen('sarg', r.x + i, r.y + j, NIEDRIG); else stellen(a < 0.82 ? 'grab' : 'kreuz', r.x + i, r.y + j, NIEDRIG); }
      }
      for (const i of [0, r.b - 1]) { stellen('schale', r.x + i, r.y, NIEDRIG); lichter.push({ x: r.x + i + 0.5, y: r.y + 0.5, r: 5.5 }); }
      if (r.art !== 'start') for (let k = ganz(o, 2, 4); k > 0; k--) { const i = r.x + ganz(o, 1, r.b - 2), j = r.y + (chance(o, 0.5) ? 0 : r.h - 1); if (fest[j * breit + i] === FREI && !urnen.some(u => Math.abs(u.x - i - 0.5) < 1 && Math.abs(u.y - j - 0.5) < 1)) urnen.push({ x: i + 0.5, y: j + 0.5 }); }
      for (let k = ganz(o, 1, 4); k > 0; k--) objekte.push({ art: waehle(o, ['gebein', 'schutt0', 'schutt1', 'schutt2']), x: r.x + ganz(o, 1, r.b - 2), y: r.y + ganz(o, 1, r.h - 2), flach: true });
    }
    // Vor die Eingänge gehört nichts Festes
    for (const w of wege) for (const q of w.nach === 'neben' ? [] : [w.x - 1, w.x + w.b]) for (let j = w.y; j < w.y + w.h; j++) if (fest[j * breit + q] === NIEDRIG && !objekte.some(p => p.art === 'schale' && p.x === q && p.y === j)) { const k = objekte.findIndex(p => !p.flach && p.y === j && (p.x === q || p.art === 'sarg' && p.x === q - 1)); if (k >= 0) { fest[j * breit + objekte[k].x] = FREI; if (objekte[k].art === 'sarg') fest[j * breit + objekte[k].x + 1] = FREI; objekte.splice(k, 1); } }
    // Tore schließen den Platz des Ritters und des Wächters, solange dort gekämpft wird
    for (const art of ['mini', 'boss']) tore[art] = wege.filter(w => w.von === art || w.nach === art).flatMap(w => { const q = w.nach === art ? w.x + w.b - 1 : w.x; return Array.from({ length: w.h }, (_, j) => (w.y + j) * breit + q); });
    const s = raeume[0]; return { saat, breit, hoch: HOCH, boden, fest, raeume, wege, objekte, lichter, urnen, tore, start: { x: s.x + 3.5, y: s.y + s.h / 2 } };
  }
  G.Level = {
    NAECHTE, FREI, NIEDRIG, HOHES,
    holen(saat) { let l = speicher.get(saat); if (!l) { l = bauen(saat); if (speicher.size > 8) speicher.clear(); speicher.set(saat, l); } return l; },
    raum: (L, art) => L.raeume.find(r => r.art === art),
    // Was steht auf Zelle (i, j)? Berücksichtigt zerbrochene Säulen und geschlossene Tore.
    zelle(S, L, i, j) { if (i < 0 || j < 0 || i >= L.breit || j >= L.hoch) return HOHES; const k = j * L.breit + i, f = L.fest[k]; if (S.zu && L.tore[S.zu].includes(k)) return HOHES; return f && S.truemmer.includes(k) ? FREI : f; }
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
