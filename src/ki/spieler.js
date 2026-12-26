// Spielt für die Tests: läuft den Friedhof ab, weicht Ankündigungen aus und wählt Karten.
(function (G) {
  'use strict';
  const R = G.Raum, Lv = G.Level, Zb = G.Zauber;
  // Trifft ein angekündigter Angriff die Stelle (x, y)?
  function gefahr(S, x, y, voraus) {
    let g = 0;
    for (const m of S.marken) { const rest = m.dauer - m.t; if (rest > voraus) continue; const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (m.art === 'kreis' && d < m.r + 0.5) g += 2; if (m.art === 'bogen' && d < m.r + 0.45 && Math.abs(R.winkel(Math.atan2(dy, dx), m.w)) < m.halb + 0.35) g += 2; if (m.art === 'linie') { const v = dx * Math.cos(m.w) + dy * Math.sin(m.w), q = Math.abs(dy * Math.cos(m.w) - dx * Math.sin(m.w)); if (v > -0.5 && v < m.l + 0.5 && q < m.breit / 2 + 0.55) g += 1.5; } }
    for (const s of S.steine) if (s.t < voraus && Math.hypot(x - s.x, y - s.y) < s.r + 0.45) g += 2;
    for (const s of S.schuesse) { if (s.eigen) continue; const dx = x - s.x, dy = y - s.y, v = dx * Math.cos(s.w) + dy * Math.sin(s.w), q = Math.abs(dy * Math.cos(s.w) - dx * Math.sin(s.w)); if (v > -0.2 && v < s.v * 0.5 && q < 0.6) g += 1.5; }
    for (const e of S.gegner) if (e.zu === 'sturm') { const dx = x - e.x, dy = y - e.y, v = dx * Math.cos(e.w) + dy * Math.sin(e.w), q = Math.abs(dy * Math.cos(e.w) - dx * Math.sin(e.w)); if (v > -0.5 && v < 8 && q < e.r + 0.7) g += 2; }
    return g;
  }
  G.KI.spieler = {
    gefahr,
    // geschick 0..1: wie früh Ankündigungen wahrgenommen werden
    bewegung(S, geschick = 1, neben = true) {
      const L = Lv.holen(S.saat), h = S.held, voraus = 0.25 + 0.6 * geschick; let ziel = null;
      const nah = S.gegner.filter(e => e.zu !== 'steigt' && e.zu !== 'erwacht').sort((a, b) => R.abstand(a, h) - R.abstand(b, h))[0];
      if (gefahr(S, h.x, h.y, voraus)) {
        let best = null, m = 1e9; for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8, x = h.x + Math.cos(w) * 1.5, y = h.y + Math.sin(w) * 1.5; if (Lv.zelle(S, L, Math.floor(x), Math.floor(y)) || Lv.zelle(S, L, Math.floor(h.x + Math.cos(w) * 0.8), Math.floor(h.y + Math.sin(w) * 0.8))) continue; const g = gefahr(S, x, y, 1.2) * 10 + (nah ? Math.abs(Math.hypot(x - nah.x, y - nah.y) - 1.6) : 0); if (g < m) { m = g; best = w; } }
        if (best != null) return { x: Math.cos(best), y: Math.sin(best), sprint: h.sprintcd <= 0 && gefahr(S, h.x, h.y, 0.2 + 0.1 * geschick) > 0 };
      }
      const kugel = h.leben < h.voll - 12 && S.kugeln.slice().sort((a, b) => R.abstand(a, h) - R.abstand(b, h))[0];
      if (kugel && (!nah || h.leben < h.voll * 0.5 || R.abstand(kugel, h) < 3)) ziel = kugel;
      else if (S.truhe && !S.truhe.offen) ziel = S.truhe;
      else if (nah) { const z = S.gegner.find(e => e.art === 'schuetze' && e.zu !== 'steigt' && R.abstand(e, h) < 7) || nah; const d = R.abstand(z, h) - z.r; if (d < 1.25) { const w = Math.atan2(h.y - z.y, h.x - z.x) + 0.5; return { x: d < 0.8 ? Math.cos(w) : 0, y: d < 0.8 ? Math.sin(w) : 0, sprint: false }; } ziel = z; }
      else { const g = S.gruppen.find(q => q.stand !== 'besiegt' && (neben || q.raum !== 'neben')); if (g) { const r = Lv.raum(L, g.raum); ziel = { x: r.x + r.b / 2, y: r.y + r.h / 2 }; } }
      if (!ziel) return { x: 0, y: 0, sprint: false }; const w = R.richtung(S, L, h, ziel, 0.32); return { x: Math.cos(w), y: Math.sin(w), sprint: false };
    },
    // art: gut (passt zu den Gegnern) | schlecht (gerade nicht) | zufall
    karte(S, art) { if (S.phase === 'tausch') return 0; const wert = k => { const [a, id] = k.split(':'), s = Zb.STARK[S.nacht].includes(id); return a === 'passiv' ? 1 : (s ? 3 : 0) + (a === 'neu' ? 0.5 : 0); }, l = S.wahl.map((k, i) => [art === 'gut' ? -wert(k) : art === 'schlecht' ? wert(k) : (S.zeit * 7919 + i * 104729) % 101, i]).sort((a, b) => a[0] - b[0]); return l[0][1]; }
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
