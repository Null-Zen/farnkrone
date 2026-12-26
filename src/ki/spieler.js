// Spielt für die Tests: läuft den Friedhof ab, weicht Ankündigungen aus und wählt Karten.
(function (G) {
  'use strict';
  const R = G.Raum, Lv = G.Level;
  // Trifft ein angekündigter Angriff die Stelle (x, y)?
  function gefahr(S, x, y, voraus) {
    let g = 0;
    for (const m of S.marken) { const rest = m.dauer - m.t; if (rest > voraus) continue; const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (m.art === 'kreis' && d < m.r + 0.5) g += 2; if (m.art === 'bogen' && d < m.r + 0.45 && Math.abs(R.winkel(Math.atan2(dy, dx), m.w)) < m.halb + 0.35) g += 2; if (m.art === 'linie') { const v = dx * Math.cos(m.w) + dy * Math.sin(m.w), q = Math.abs(dy * Math.cos(m.w) - dx * Math.sin(m.w)); if (v > -0.5 && v < m.l + 0.5 && q < m.breit / 2 + 0.55) g += 1.5; } }
    for (const s of S.steine) if (s.t < voraus && Math.hypot(x - s.x, y - s.y) < s.r + 0.45) g += 2;
    for (const s of S.schuesse) { if (s.eigen) continue; const dx = x - s.x, dy = y - s.y, v = dx * Math.cos(s.w) + dy * Math.sin(s.w), q = Math.abs(dy * Math.cos(s.w) - dx * Math.sin(s.w)); if (v > -0.2 && v < s.v * 0.5 && q < 0.6) g += 1.5; }
    for (const e of S.gegner) if (e.zu === 'sturm') { const dx = x - e.x, dy = y - e.y, v = dx * Math.cos(e.w) + dy * Math.sin(e.w), q = Math.abs(dy * Math.cos(e.w) - dx * Math.sin(e.w)); if (v > -0.5 && v < 8 && q < e.r + 0.7) g += 2; }
    return g;
  }
  const zu = (w, sprint = false) => ({ x: Math.cos(w), y: Math.sin(w), sprint }), STEHT = { x: 0, y: 0, sprint: false };
  const frei = (S, L, h, w, weit) => !Lv.zelle(S, L, Math.floor(h.x + Math.cos(w) * weit), Math.floor(h.y + Math.sin(w) * weit));
  // Beim Ansturm des Wächters: eine Stelle, bei der eine Säule zwischen ihm und dir steht
  function hinterSaeule(S, L, h, b) {
    let best = null, m = 4.5; for (const o of L.objekte) { if (o.art !== 'saeule' || S.truemmer.includes(o.y * L.breit + o.x)) continue; const x = o.x + 0.5, y = o.y + 0.5, w = Math.atan2(y - b.y, x - b.x), z = { x: x + Math.cos(w) * 1.5, y: y + Math.sin(w) * 1.5 }, d = R.abstand(z, h); if (Math.hypot(x - b.x, y - b.y) > 2 && d < m && !Lv.zelle(S, L, Math.floor(z.x), Math.floor(z.y))) { m = d; best = z; } } return best;
  }
  // Mit dem Schwert dranbleiben und Schilde umlaufen, mit dem Hammer zuschlagen und wieder Abstand nehmen
  function kaempfen(S, L, h, z) {
    const d = R.abstand(z, h) - z.r, w = Math.atan2(h.y - z.y, h.x - z.x);
    if (S.waffe === 'hammer') {
      if (h.hieb > 0 && !h.traf) return STEHT; if (h.cd < 0.3) return d < 1.9 ? STEHT : null;
      const a = z.zu === 'benommen' ? 9 : 2.3; if (d < a && a < 9) for (const q of [0, 0.6, -0.6, 1.2, -1.2]) if (frei(S, L, h, w + q, 1)) return zu(w + q); return d < 2.6 ? STEHT : null;
    }
    if (d > 1.25) return null; const gedeckt = z.art === 'schild' && !(z.offen > 0) && !(z.bann > 0) && Math.abs(R.winkel(w, z.w)) < 1.3;
    if (gedeckt || S.gaben.tanz) for (const q of [1.45, -1.45]) if (frei(S, L, h, w + q, 0.9)) return zu(w + (d < 0.6 ? q * 0.7 : q)); return d < 0.8 ? zu(w + 0.5) : STEHT;
  }
  G.KI.spieler = {
    gefahr,
    // geschick 0..1: wie früh Ankündigungen wahrgenommen werden
    bewegung(S, geschick = 1, neben = true) {
      const L = Lv.von(S), h = S.held, voraus = 0.25 + 0.6 * geschick; let ziel = null;
      const da = S.gegner.filter(e => e.zu !== 'steigt' && e.zu !== 'erwacht').sort((a, b) => R.abstand(a, h) - R.abstand(b, h)), nah = da[0], boss = S.gegner.find(e => e.art === 'waechter');
      if (boss && boss.zu === 'duckt' && boss.t > 0.3) { const z = hinterSaeule(S, L, h, boss); if (z) return R.abstand(z, h) < 0.3 ? STEHT : zu(R.richtung(S, L, h, z, 0.32)); }
      if (gefahr(S, h.x, h.y, voraus)) {
        let best = null, m = 1e9; for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8, x = h.x + Math.cos(w) * 1.5, y = h.y + Math.sin(w) * 1.5; if (!frei(S, L, h, w, 1.5) || !frei(S, L, h, w, 0.8)) continue; const g = gefahr(S, x, y, 1.2) * 10 + (nah ? Math.abs(Math.hypot(x - nah.x, y - nah.y) - 1.6) : 0); if (g < m) { m = g; best = w; } }
        if (best != null) return zu(best, h.sprintcd <= 0 && gefahr(S, h.x, h.y, 0.2 + 0.1 * geschick) > 0);
      }
      const kugel = h.leben < h.voll - 12 && S.kugeln.slice().sort((a, b) => R.abstand(a, h) - R.abstand(b, h))[0];
      if (kugel && (!nah || h.leben < h.voll * 0.5 || R.abstand(kugel, h) < 3)) ziel = kugel;
      else if (S.truhe && !S.truhe.offen) ziel = S.truhe;
      else if (nah) { const z = da.find(e => e.art === 'schuetze' && R.abstand(e, h) < 6) || nah, dicht = R.abstand(nah, h) < 2.2 ? nah : z, k = kaempfen(S, L, h, dicht); if (k) return k; ziel = z; }
      else { const g = S.gruppen.find(q => q.stand !== 'besiegt' && (neben || q.raum !== 'neben')); if (g) { const r = Lv.raum(L, g.raum); ziel = { x: r.x + r.b / 2, y: r.y + r.h / 2 }; } }
      return ziel ? zu(R.richtung(S, L, h, ziel, 0.32)) : STEHT;
    },
    // art: zufall | waffe | zauber | frei (nimmt solche Karten, sobald es sie gibt) oder eine Kennung ohne Vorsatz wie „nachhall“
    karte(S, art) {
      if (S.phase === 'tausch') return 0; const l = S.wahl.map((k, i) => [k.split(':'), i]), w = (S.zeit * 7919 + S.saat * 31) % 97;
      const gut = l.filter(([k]) => art === 'zauber' ? ['neu', 'rang', 'evo'].includes(k[0]) : k[0] === art || k[1] === art); return (gut.length ? gut : l)[w % (gut.length || l.length)][1];
    }
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
