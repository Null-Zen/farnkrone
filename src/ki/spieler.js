// Spielt für die Tests: kämpft, weicht Ankündigungen aus, wählt Gaben und Wege.
(function (G) {
  'use strict';
  const R = G.Raum, Lv = G.Level;
  // Trifft ein angekündigter Angriff die Stelle (x, y) innerhalb der nächsten Sekunden?
  function gefahr(S, x, y, voraus) {
    let g = 0; const bahn = (o, w, l, b) => { const dx = x - o.x, dy = y - o.y, v = dx * Math.cos(w) + dy * Math.sin(w), q = Math.abs(dy * Math.cos(w) - dx * Math.sin(w)); return v > -0.5 && v < l + 0.5 && q < b; };
    for (const m of S.marken) { if (m.dauer - m.t > voraus) continue; const d = Math.hypot(x - m.x, y - m.y); if (m.art === 'kreis' && d < m.r + 0.45) g += 2; if (m.art === 'bogen' && d < m.r + 0.45 && Math.abs(R.winkel(Math.atan2(y - m.y, x - m.x), m.w)) < m.halb + 0.3) g += 2; if (m.art === 'linie' && bahn(m, m.w, m.l, m.breit / 2 + 0.5)) g += 1.5; }
    for (const f of S.fallen) if (f.dauer - f.t < voraus && Math.hypot(x - f.x, y - f.y) < f.r + 0.4) g += 2; for (const f of S.felder) if (f.held && Math.hypot(x - f.x, y - f.y) < f.r + 0.25) g += 1.2; for (const f of S.schlingen || []) if (Math.hypot(x - f.x, y - f.y) < 0.8) g += 1; for (const f of S.faesser) if (f.t > 0 && Math.hypot(x - f.x, y - f.y) < 2.8) g += 2;
    for (const s of S.staemme || []) if (s.t > 0 && Math.abs(x - s.x) < 1.9 && y > s.y - 0.8 && y < s.y + 7.5 * voraus + 0.8) g += 2;
    for (const s of S.schuesse) if (!s.eigen && bahn(s, s.w, s.v * Math.min(0.45, voraus), 0.6)) g += 1.5; for (const e of S.gegner) if (e.zu === 'sturm' && bahn(e, e.w, 6, e.r + 0.65)) g += 2; return g;
  }
  const zu = (w, sprint = false) => ({ x: Math.cos(w), y: Math.sin(w), sprint }), STEHT = { x: 0, y: 0, sprint: false }, frei = (S, L, h, w, weit) => !Lv.an(S, L, h.x + Math.cos(w) * weit, h.y + Math.sin(w) * weit);
  // Im Prolog: tun, was Dornfels sagt, die Gans fangen, ins Gras legen, unter der Wurzel nachsehen
  function prolog(S, L, h, hin) {
    const n = S.szene.n, o = S.g.ort, P = G.Prolog, zuWem = w => S.leute.find(p => p.wer === w), weiter = S.zu !== 'alle' ? hin(L.tueren[0]) : STEHT;
    if (o === 'farn') { const p = S.gegner.find(e => e.art === 'puppe'), d = p && R.abstand(p, h); if (!p || n < 2) return weiter; if (n === 3) return d > 3.2 ? hin(p) : h.dashs > 0 && (h.cd < 0.12 || S.zeit % 70 < 5) ? zu(Math.atan2(p.y - h.y, p.x - h.x), true) : STEHT; return d > 1.3 ? hin(p) : STEHT; }
    if (o === 'schulterau') { if (n === 1) { const p = zuWem(S.g.gesehen.mutter ? 'magd' : 'marit'); return R.abstand(p, h) > 1.5 ? hin(p) : STEHT; } if (n === 2) { const p = zuWem('gans'); return Object.assign(hin(p), { sprint: R.abstand(p, h) < 3 && h.dashs > 0 && S.zeit % 30 === 0 }); } return n === 4 ? hin(P.fleck(S, L)) : STEHT; }
    if (o === 'wurzel' && n === 1) return hin(P.loch(L)); if (o === 'wurzel' && n < 5) { const p = zuWem('dornfels'); return R.abstand(p, h) > 1.8 ? hin(p) : STEHT; } return o === 'abend' ? STEHT : weiter;
  }
  // In der Geschichte: zu Quendel, zu den Funden, jeden Winkel ansehen, dann weiter
  function erzaehlt(S, L, h, hin) {
    if (h.sitzt) return STEHT; if (G.Prolog.ORTE.includes(S.g.ort)) return prolog(S, L, h, hin); const g = S.g, O = G.Geschichte.ORTE[g.ort], da = i => hin(L.tueren[i]); if (S.fundstuecke.length) { const f = S.fundstuecke[(S.saat + S.zeit % 1) % S.fundstuecke.length]; return !f.frei && R.abstand(f, h) < 1.3 ? hin(L.auf) : hin(f); } if (S.stand === 'lohn') return STEHT; if (S.q.tut === 'bockt') return hin(S.q); if (['nickt', 'döst'].includes(S.q.tut)) return R.abstand(h, S.q) < 1.2 ? STEHT : hin(S.q); if (S.q.tut === 'lauscht') return STEHT;
    const frage = G.Begegnungen.fragbar(S); if (frage) return Object.assign({}, STEHT, { frage: true });
    if (S.kirsche) return hin(S.kirsche); if (S.zu === 'geheim') return hin(L.tueren[O.geheim].davor); if (g.ort === 'hang' && !g.kirsche) return da(1);
    { const p = S.leute.find(p => p.frage && !p.folgt && (g.fragen[p.frage] || 0) < G.Begegnungen.FRAGEN[p.frage].length); if (p && g.ort !== 'linde' && R.abstand(p, h) > 1.9) return hin(p); }   // mit allen reden
    if (g.ort === 'hochsitz' && !g.tragen) { const s = S.spuren.find(s => !s.da); return g.gesehen.wilda && s ? hin(s) : STEHT; } if (S.zu === 'alle' && g.ort !== 'linde') return STEHT;
    if (g.ort === 'koehler1' && (h.leben < h.voll || !g.gesehen.quelle)) return da(1); if (g.ort === 'quelle') return h.leben < h.voll || !g.gesehen.quelle ? hin(S.brunnen) : hin(L.eingang);
    if (g.ort === 'linde' && g.tag > 1) { if (g.fertig || g.tragen > 1) return R.abstand(h, S.lager) < 1.3 ? STEHT : hin(S.lager); for (const i of g.ruhig.hochsitz ? [1, 2, 0] : S.saat % 2 ? [0, 2, 1] : [2, 0, 1]) if (S.wege[i].nach && !(i === 2 && g.gesehen.wachlied)) return da(i); return STEHT; }
    if (g.ort === 'linde') { if (!g.tasche) return hin(S.tasche); if (!g.verloren && !g.fertig) return R.abstand(h, S.lager) < 1.3 ? STEHT : hin(S.lager); return hin(L.eingang); }
    return S.wege.length && S.wege[0].nach ? da(0) : hin(L.eingang);
  }
  G.KI.spieler = {
    gefahr,
    // geschick 0..1: wie früh Ankündigungen wahrgenommen werden
    bewegung(S, geschick = 1) {
      const L = Lv.von(S), h = S.held, r = G.Kampf.HELD.r, voraus = 0.35 + 0.6 * geschick, da = S.gegner.filter(e => e.zu !== 'kommt' && e.zu !== 'erwacht').sort((a, b) => R.abstand(a, h) - R.abstand(b, h)), nah = da[0], hin = z => zu(R.richtung(S, L, h, z, r)), ruf = h.ruf >= 100 && da.length > (S.ort.art === 'kampf' ? 2 : 0) && R.abstand(nah, h) < 3.5;
      const mit = e => Object.assign({}, e, { ruf }); if (nah && nah.art === 'ritter' && !nah.hielt) return STEHT;   // erst die Lektion mit dem Schild: stehen bleiben
      for (const q of S.ringe) { const d = Math.hypot(h.x - q.x, h.y - q.y); if (!q.traf && q.r < d && d - q.r < 1.3 && h.dashs > 0) return zu(Math.atan2(q.y - h.y, q.x - h.x), true); }   // durch den Ring hindurch
      if (gefahr(S, h.x, h.y, voraus)) {
        let best = null, m = 1e9; for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8, x = h.x + Math.cos(w) * 1.6, y = h.y + Math.sin(w) * 1.6; if (!frei(S, L, h, w, 1.6) || !frei(S, L, h, w, 0.8)) continue; const g = gefahr(S, x, y, 1.1) * 10 + (nah ? Math.abs(Math.hypot(x - nah.x, y - nah.y) - 1.7) : 0); if (g < m) { m = g; best = w; } }
        if (best != null) return mit(zu(best, h.dashs > 0 && gefahr(S, h.x, h.y, 0.2 + 0.1 * geschick) > 0));
      }
      if (nah && S.g && nah.art === 'puppe') return prolog(S, L, h, hin);
      if (nah) {
        const z = da.find(e => ['wilderer', 'zuendler', 'scheuche'].includes(e.art) && R.abstand(e, h) < 6.5) || nah, ziel = R.abstand(nah, h) < 2 ? nah : z, d = R.abstand(ziel, h) - ziel.r, w = Math.atan2(h.y - ziel.y, h.x - ziel.x);
        if (d > 1.3) return mit(Object.assign(hin(ziel), { sprint: d > 3 && d < 5.5 && h.dashs > 1 && !gefahr(S, h.x + (ziel.x - h.x) * 0.6, h.y + (ziel.y - h.y) * 0.6, 0.8) }));
        if (ziel.art === 'schildner' && !(ziel.offen > 0) && ziel.zu !== 'benommen') for (const q of [1.4, -1.4]) if (frei(S, L, h, w + q, 0.9)) return mit(zu(w + q));
        // Wer ausholen kann, wechselt ab: mal umkreist er den Gegner und schlägt dabei zu, mal bleibt er stehen
        if (S.technik && S.technik.ausholen && S.zeit % 240 < 120) for (const q of [1.5, -1.5]) if (frei(S, L, h, w + q, 0.9)) return mit(zu(w + q - Math.sign(q) * (d - 0.8)));
        return mit(d < 0.5 ? zu(w + 0.6) : STEHT);
      }
      if (S.stand === 'kampf') return STEHT; if (S.g) return erzaehlt(S, L, h, hin); const herz = h.leben < h.voll - 9 && S.drops.find(k => k.art === 'herz'); if (herz) return hin(herz); if (S.lohn) return hin(S.lohn);
      if (S.brunnen && S.brunnen.voll && h.leben < h.voll) return hin(S.brunnen); const w = S.laden.find(q => !q.weg && q.preis <= S.muenzen && !(q.art === 'trank' && h.leben > h.voll * 0.7)); if (w) return G.Kampf.ware(S) === w ? Object.assign({}, STEHT, { kaufen: true }) : hin(w);
      if (S.stand !== 'offen') return STEHT; const i = (S.saat + S.ort.nr) % L.tueren.length; return hin(L.tueren[i]);
    },
    // wunsch: Kennung einer Gabe, die genommen wird, sobald es sie gibt
    karte(S, wunsch) { const l = S.wahl.karten, i = l.findIndex(k => k.id === wunsch); return i >= 0 ? i : (S.zeit * 7919 + S.saat * 31) % 97 % l.length; }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
