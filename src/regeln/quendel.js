// Quendel, das Hirschkalb. S.q = { x, y, w, tut, t, dann, ziel, geht, klemmt, springt }
// Kein Gegner trifft es, es versperrt niemandem den Weg, und es bleibt nie hängen: Klemmt es, springt es einfach darüber.
// tut: fort (im Prolog, bevor Jost es findet) | bockt | folgt | vor (läuft voraus) | versteckt | sucht | scharrt | frisst | droht | schnuppert | genießt | schlaeft | bett | huepft | schaut | nickt (läuft auf die Brücke) | döst | stöbert (am Eimer, bei Gesa) | lauscht (am Ohrenbach)
(function (G) {
  'use strict';
  const { zahl, waehle } = G.Zufall, R = G.Raum, DT = 1 / 60, TEMPO = 4.7, EILIG = 6.4;
  const tun = (q, was, t) => { q.tut = was; q.t = t; q.dann = null; }, zum = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  function setzen(S, L, von) {
    const h = S.held, r = L.raum, hinten = h.w === 0 ? -1 : 1, q = S.q = { x: h.x + hinten * 0.9, y: h.y + 0.35, w: h.w, tut: 'folgt', t: 0, dann: null, ziel: null, geht: false, klemmt: 0, springt: 0, ruht: 0 };
    if (G.Prolog.ORTE.includes(S.g.ort) && !S.g.gesehen.kalb) { q.tut = 'fort'; return; } if (S.g.ort === 'fuss' && (von === null || von === 'wurzel')) { q.tut = 'bockt'; q.x = r.mx - 5.2; q.y = r.my + 0.9; q.w = 0; }
    if (von === 'moos') { q.x = h.x - 1.1; q.y = h.y + 0.5; q.w = 0; q.tut = 'schaut'; q.t = 2.6; }
    if (S.stand === 'kampf') { q.tut = 'versteckt'; q.ziel = versteck(S, L); }
  }
  // Ein Platz am linken Rand, möglichst hinter etwas
  function versteck(S, L) { const r = L.raum; let best = null, m = -1e9; for (let i = 0; i < 15; i++) { const w = Math.PI + (i - 7) * 0.13, x = r.mx + Math.cos(w) * r.rx * 0.9, y = r.my + Math.sin(w) * r.ry * 0.9; if (!L.frei(x, y, 0.35)) continue; const g = -Math.abs(i - 7) * 0.1 - Math.hypot(x - S.held.x, y - S.held.y) * 0.15 + (L.objekte.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 1.1) ? 2 : 0) - (S.urnen.some(u => Math.hypot(u.x - x, u.y - y) < 0.9) ? 3 : 0) - (Math.hypot(x - S.held.x, y - S.held.y) < 1.8 ? 1.5 : 0); if (g > m) { m = g; best = { x, y }; } } return best || { x: L.start.x, y: L.start.y }; }
  function laufen(S, L, q, z, tempo) {
    const d = R.abstand(q, z), v = Math.min(tempo * DT, d); if (d < 0.05) { q.geht = false; return; } q.geht = true;
    if (q.springt > 0) { q.springt -= DT; const w = zum(q, z); q.w = w; q.x += Math.cos(w) * v * 1.2; q.y += Math.sin(w) * v * 1.2; if (q.springt <= 0 && !L.frei(q.x, q.y, 0.2) && d > 0.4) q.springt = 0.1; return; }
    const x = q.x, y = q.y, w = R.richtung(S, L, q, z, 0.3); q.w += R.winkel(w, q.w) * Math.min(1, 12 * DT); R.schieben(S, L, q, Math.cos(w) * v, Math.sin(w) * v, 0.3);
    q.klemmt = Math.hypot(q.x - x, q.y - y) < v * 0.3 ? q.klemmt + DT : Math.max(0, q.klemmt - DT * 2); if (q.klemmt > 0.45) { q.klemmt = 0; q.springt = 0.5; }
  }
  const TUN = {
    fort() {},
    bockt(S, L, q, h) { q.w += R.winkel(zum(q, h), q.w) * 0.1; },
    // Läuft hinter dem Knappen her und macht seinen Gang nach. Steht er still, kommt es näher
    folgt(S, L, q, h) {
      const d = R.abstand(q, h); q.ruht = h.geht || h.sprint > 0 ? 0 : q.ruht + DT; const halt = q.ruht > 0.8 ? 0.85 : 1.5;
      if (d > halt) laufen(S, L, q, h, d > 3.4 ? EILIG : d > 2 ? TEMPO + 0.5 : TEMPO * 0.8); else q.w += R.winkel(zum(q, h), q.w) * 0.08;
      if (S.zu === 'geheim' && S.stand === 'offen' && !S.g.gesehen.spur) { tun(q, 'schnuppert', 0); q.ruht = 0; return; }
      if (q.ruht > 0.9 && d <= 1 && !h.sitzt && h.leben > 0) { tun(q, 'genießt', 0); h.kniet = true; h.w = zum(h, q); }
    },
    vor(S, L, q, h) { const t = L.tueren[0], d = R.abstand(q, t.davor); if (d > 0.5) laufen(S, L, q, t.davor, EILIG); else q.w += R.winkel(zum(q, h), q.w) * 0.1; },
    // Im Kampf: weg von den Gegnern. Die Ohren zeigen, wo die nächste Welle herauskommt
    versteckt(S, L, q, h, K) {
      if (R.abstand(q, q.ziel) > 0.3) { laufen(S, L, q, q.ziel, EILIG); return; } const n = S.gegner.reduce((a, e) => !a || R.abstand(e, q) < R.abstand(a, q) ? e : a, null); q.angst = n && R.abstand(n, q) < 2.6;
      q.w += R.winkel(zum(q, S.kommt && S.warten <= 0 ? S.kommt : n || h), q.w) * 0.12; if (S.kommt && S.zeit % 50 === 0) K.melden(S, { a: 'raschelt', x: S.kommt.x, y: S.kommt.y });
    },
    nickt(S, L, q) { if (R.abstand(q, q.ziel) > 0.2) laufen(S, L, q, q.ziel, EILIG); }, döst() {},
    sucht(S, L, q) { laufen(S, L, q, q.ziel, EILIG); }, scharrt(S, L, q, h, K) { if (S.zeit % 9 === 0) K.melden(S, { a: 'scharrt', x: q.x, y: q.y }); }, frisst() {}, huepft() {},
    droht(S, L, q) { if (R.abstand(q, q.ziel) > 0.3) laufen(S, L, q, q.ziel, EILIG * 1.15); },
    stöbert(S, L, q) { if (R.abstand(q, q.ziel) > 0.3) laufen(S, L, q, q.ziel, TEMPO); },
    lauscht(S, L, q) { if (R.abstand(q, q.ziel) > 0.3) laufen(S, L, q, q.ziel, EILIG); },
    // Steht vor dem versteckten Pfad und riecht daran, bis Jost es ruft
    schnuppert(S, L, q, h, K) { if (S.zu !== 'geheim') { tun(q, 'folgt', 0); return; } const t = L.tueren[G.Geschichte.ORTE[S.g.ort].geheim], z = { x: t.davor.x - 0.9, y: t.davor.y - 0.5 }; if (R.abstand(q, z) > 0.4) laufen(S, L, q, z, EILIG); else { q.ruht += DT; q.w += R.winkel(zum(q, t.tor), q.w) * 0.1; if (S.zeit % 40 === 0) K.melden(S, { a: 'raschelt', x: t.tor.x, y: t.tor.y }); } },
    genießt(S, L, q, h, K) { q.ruht += DT; if (S.zeit % 70 === 0) K.melden(S, { a: 'duftet', x: q.x, y: q.y }); if (h.geht || h.sprint > 0 || R.abstand(q, h) > 1.6) { h.kniet = false; tun(q, 'folgt', 0); q.ruht = 0; } else if (q.ruht > 8) { h.kniet = false; tun(q, 'schlaeft', 0); K.melden(S, { a: 'schlaeft', x: q.x, y: q.y }); } },
    // Schläft im Stehen. Erst wenn der Knappe ein Stück weg ist, merkt es das
    schlaeft(S, L, q, h, K) { if (R.abstand(q, h) > 2.6) { q.ruht = 0; tun(q, 'schaut', 0.5); K.melden(S, { a: 'erschrickt', x: q.x, y: q.y }); } },
    bett(S, L, q) { if (R.abstand(q, q.ziel) > 0.25) laufen(S, L, q, q.ziel, TEMPO * 0.7); else q.w = 0; }, schaut(S, L, q, h) { q.w += R.winkel(zum(q, h), q.w) * 0.1; }
  };
  G.Quendel = {
    TUN, tun, setzen,
    schritt(S, L, K) {
      const q = S.q, h = S.held; q.geht = false; if (h.geht || h.sprint > 0) h.kniet = false; if (q.tut === 'fort') { q.x = h.x; q.y = h.y; return; } if (S.stand === 'kampf' && q.tut !== 'versteckt') { tun(q, 'versteckt', 0); q.ziel = versteck(S, L); } if (S.stand === 'offen' && ['versteckt', 'sucht'].includes(q.tut)) tun(q, 'folgt', 0);
      if (q.t > 0) { q.t -= DT; if (q.t <= 0) { q.t = 0; tun(q, q.dann || 'folgt', 0); } } q.angst = false; TUN[q.tut](S, L, q, h, K);
    },
    // Kleine Eigenheiten, damit auf keinem Weg lange nichts geschieht
    einfall(S, K) { const q = S.q; if (q.tut !== 'folgt') return; const was = waehle(S, ['niest', 'huepft', 'duftet']); tun(q, was === 'huepft' ? 'huepft' : 'schaut', 0.8); K.melden(S, { a: was, x: q.x, y: q.y }); }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
