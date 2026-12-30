// Verhalten der Gegner. Jeder Angriff wird angekündigt (S.marken), bevor er trifft.
(function (G) {
  'use strict';
  const { zahl, zwischen, waehle } = G.Zufall, R = G.Raum;
  const DT = 1 / 60;
  // name: wie er im Spiel heißt, rolle: Verhalten (TUN), leben, tempo (Kacheln je Sekunde), r (Körper), schaden, geschoss
  const ARTEN = {
    keiler: { name: 'Keiler', rolle: 'keiler', leben: 42, tempo: 2.7, r: 0.4, schaden: 11 },
    sporling: { name: 'Sporling', rolle: 'schuetze', leben: 32, tempo: 1.8, r: 0.38, schaden: 13, geschoss: 'spore' },
    wurzelwicht: { name: 'Wurzelwicht', rolle: 'schild', leben: 90, tempo: 1.75, r: 0.42, schaden: 18 },
    raubritter: { name: 'Raubritter', rolle: 'ritter', leben: 720, tempo: 2.1, r: 0.6, schaden: 17, gross: true },
    wurzelkoenig: { name: 'Der Wurzelkönig', rolle: 'waechter', leben: 2050, tempo: 1.5, r: 1.05, schaden: 17, gross: true, geschoss: 'dorn' }
  };
  const rolle = e => ARTEN[e.art].rolle;
  const marke = (S, e, m) => { S.marken.push(Object.assign({ von: e.nr, t: 0 }, m)); return S.marken[S.marken.length - 1]; };
  const eigene = (S, e) => S.marken.find(m => m.von === e.nr);
  const weg = (S, e) => { S.marken = S.marken.filter(m => m.von !== e.nr); };
  const setzen = (e, zu, t) => { e.zu = zu; e.t = t; };
  const imBild = (S, e) => Math.abs(e.x - S.held.x) < 10.5 && Math.abs(e.y - S.held.y) < 6;
  const drehen = (e, w, k) => { e.w += R.winkel(w, e.w) * Math.min(1, k * DT); };
  function gehen(S, L, e, ziel, tempo) { const w = R.richtung(S, L, e, ziel, e.r); drehen(e, w, 9); const v = tempo * e.traege * DT; R.schieben(S, L, e, Math.cos(w) * v, Math.sin(w) * v, e.r); e.geht = true; }
  function seitlich(S, L, e, h, d) { const w = Math.atan2(e.y - h.y, e.x - h.x), k = Math.min(1, d * 0.16) * (e.nr % 3 === 1 ? 1 : -1), z = { x: h.x + Math.cos(w + k) * d * 0.55, y: h.y + Math.sin(w + k) * d * 0.55 }; return G.Level.an(S, L, z.x, z.y) || !R.bahn(S, L, e, z, e.r) ? h : z; }
  const imBogen = (e, h, weit, halb) => R.abstand(e, h) < weit && Math.abs(R.winkel(Math.atan2(h.y - e.y, h.x - e.x), e.w)) < halb;
  // Passt der ganze Körper die ersten Schritte durch? Sonst prallt ein Ansturm sofort an der nächsten Kante ab
  const passt = (S, L, e, w) => [-1, 1].every(k => R.strecke(S, L, e.x - Math.sin(w) * e.r * 0.95 * k, e.y + Math.cos(w) * e.r * 0.95 * k, w, 2.6) >= 2.6);
  const nahkaempfer = S => S.gegner.filter(g => g.zu === 'holt' && !ARTEN[g.art].gross).length;

  const TUN = {
    // Keiler: scharrt, stürmt geradeaus und ist benommen, wenn er gegen etwas prallt. Aus der Nähe stößt er mit den Hauern zu
    keiler(S, L, e, h, d, K) {
      if (e.zu === 'duckt') { const m = eigene(S, e); if (e.t > 0.35) { drehen(e, Math.atan2(h.y - e.y, h.x - e.x), 8); if (m) m.w = e.w; } if (e.t <= 0) { weg(S, e); setzen(e, 'sturm', 0.62); e.traf = 0; K.melden(S, { a: 'sturm', x: e.x, y: e.y, klein: true }); } return; }
      if (e.zu === 'sturm') { const b = R.schieben(S, L, e, Math.cos(e.w) * 9.5 * DT, Math.sin(e.w) * 9.5 * DT, e.r); e.geht = true; if (!e.traf && R.abstand(e, h) < e.r + 0.5) { e.traf = 1; K.heldTreffen(S, L, e.schaden, 'nah', e, e.art + 'sturm'); } if (b >= 0) { setzen(e, 'benommen', 1.8); K.melden(S, { a: 'prall', x: e.x, y: e.y, klein: true }); } else if (e.t <= 0) setzen(e, 'schlag', 0.45); return; }
      if (e.zu === 'benommen') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = zwischen(S, 0.5, 1); } return; }
      if (e.cd <= 0 && e.zu === 'lauf' && d > 2.6 && d < 5.6 && (e.ruht || 0) <= S.zeit && S.gegner.filter(g => rolle(g) === 'keiler' && (g.zu === 'duckt' || g.zu === 'sturm')).length < 2 && R.sieht(S, L, e, h) && passt(S, L, e, Math.atan2(h.y - e.y, h.x - e.x))) { e.w = Math.atan2(h.y - e.y, h.x - e.x); e.ruht = S.zeit + 60 * zwischen(S, 4, 7); setzen(e, 'duckt', 0.85); marke(S, e, { art: 'linie', x: e.x, y: e.y, w: e.w, l: 5.9, breit: 0.95, dauer: 0.85, flaeche: true }); return; }
      if (e.zu === 'holt') { if (e.t <= 0) { if (imBogen(e, h, 1.8, 1)) K.heldTreffen(S, L, e.schaden, 'nah', e, e.art); K.melden(S, { a: 'hieb', x: e.x, y: e.y, w: e.w }); weg(S, e); setzen(e, 'schlag', 0.35); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = zwischen(S, 0.4, 0.8); } return; }
      if (d < 1.35 && e.cd <= 0 && nahkaempfer(S) < 4) { e.w = Math.atan2(h.y - e.y, h.x - e.x); setzen(e, 'holt', 0.6); marke(S, e, { art: 'bogen', x: e.x, y: e.y, r: 1.7, w: e.w, halb: 1, dauer: 0.6 }); return; }
      // Zwei von drei kommen von der Seite und treiben dich so aus der Deckung
      if (d > 1.05) gehen(S, L, e, d > 2.4 && e.nr % 3 ? seitlich(S, L, e, h, d) : h, e.tempo); else drehen(e, Math.atan2(h.y - e.y, h.x - e.x), 9);
    },
    schuetze(S, L, e, h, d, K) {
      if (e.zu === 'holt') {
        const m = eigene(S, e); if (e.t > 0.45) { e.w = Math.atan2(h.y - e.y, h.x - e.x); if (m) { m.w = e.w; m.l = R.strecke(S, L, e.x, e.y, e.w, 11); } }
        if (e.t <= 0) { weg(S, e); K.schuss(S, e.x + Math.cos(e.w) * 0.4, e.y + Math.sin(e.w) * 0.4, e.w, 10, e.schaden, ARTEN[e.art].geschoss, e.nr); setzen(e, 'lauf', 0); e.cd = zwischen(S, 1.6, 2.5); } return;
      }
      const sicht = R.sieht(S, L, e, h);
      if (e.cd <= 0 && d < 8.8 && sicht && imBild(S, e) && S.gegner.filter(g => g.zu === 'holt' && rolle(g) === 'schuetze').length < 3) { e.w = Math.atan2(h.y - e.y, h.x - e.x); setzen(e, 'holt', 1.1); marke(S, e, { art: 'linie', x: e.x, y: e.y, w: e.w, l: R.strecke(S, L, e.x, e.y, e.w, 11), breit: 0.3, dauer: 1.1 }); return; }
      if (d > 6.2 || !sicht || !imBild(S, e)) gehen(S, L, e, h, e.tempo); else drehen(e, Math.atan2(h.y - e.y, h.x - e.x), 6);
    },
    schild(S, L, e, h, d, K) {
      if (e.zu === 'holt') { if (e.t <= 0) { if (imBogen(e, h, 1.85, 0.95)) K.heldTreffen(S, L, e.schaden, 'nah', e, e.art); K.melden(S, { a: 'hieb', x: e.x, y: e.y, w: e.w, schwer: true }); weg(S, e); setzen(e, 'schlag', 1.05); e.offen = Math.max(e.offen, 1.05); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = zwischen(S, 0.7, 1.3); } return; }
      if (d < 1.4 && e.cd <= 0 && nahkaempfer(S) < 4) { setzen(e, 'holt', 0.8); marke(S, e, { art: 'bogen', x: e.x, y: e.y, r: 1.75, w: e.w, halb: 0.95, dauer: 0.8 }); return; }
      // Deckende stellen sich vor einen Schützen, bis du nah genug bist
      const s = d > 2.7 && S.gegner.filter(g => rolle(g) === 'schuetze' && g.leben > 0 && g.zu !== 'steigt' && R.abstand(g, e) < 8); let ort = h;
      if (s && s.length) { const g = s[e.nr % s.length], w = Math.atan2(h.y - g.y, h.x - g.x), z = { x: g.x + Math.cos(w) * 1.3, y: g.y + Math.sin(w) * 1.3 }; if (!G.Level.an(S, L, z.x, z.y)) ort = z; }
      if (ort !== h ? R.abstand(ort, e) > 0.3 : d > 1.15) { const w = e.w; gehen(S, L, e, ort, e.tempo); e.w = w; } drehen(e, Math.atan2(h.y - e.y, h.x - e.x), 2.6);   // dreht sich langsam: von hinten ist er offen
    },
    ritter(S, L, e, h, d, K) {
      if (e.zu === 'holt') { if (e.t <= 0) { if (imBogen(e, h, 2.8, 1.75)) K.heldTreffen(S, L, e.schaden, 'nah', e, e.art + 'hieb'); K.melden(S, { a: 'hieb', x: e.x, y: e.y, w: e.w, schwer: true, r: 2.7 }); weg(S, e); setzen(e, 'schlag', 0.75); } return; }
      if (e.zu === 'duckt') { const m = eigene(S, e); if (e.t > 0.42) { e.w = Math.atan2(h.y - e.y, h.x - e.x); if (m) m.w = e.w; } if (e.t <= 0) { weg(S, e); setzen(e, 'sturm', 0.5); e.traf = 0; K.melden(S, { a: 'sturm', x: e.x, y: e.y }); } return; }
      if (e.zu === 'sturm') { const b = R.schieben(S, L, e, Math.cos(e.w) * 14 * DT, Math.sin(e.w) * 14 * DT, e.r); if (!e.traf && R.abstand(e, h) < e.r + 0.65) { e.traf = 1; K.heldTreffen(S, L, e.schaden, 'nah', e, e.art + 'sturm'); } if (e.t <= 0 || b >= 0) setzen(e, 'schlag', b >= 0 ? 1.3 : 0.8); return; }
      if (e.zu === 'schlag') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = zwischen(S, 0.5, 1); } return; }
      if (!e.rief && e.leben < e.voll * 0.5) { e.rief = 1; K.helfer(S, L, 2); }
      if (e.cd <= 0) {
        if (d < 2.3) { e.w = Math.atan2(h.y - e.y, h.x - e.x); setzen(e, 'holt', 0.9); marke(S, e, { art: 'bogen', x: e.x, y: e.y, r: 2.7, w: e.w, halb: 1.75, dauer: 0.9 }); return; }
        if (d > 3 && d < 9 && R.sieht(S, L, e, h) && passt(S, L, e, Math.atan2(h.y - e.y, h.x - e.x))) { e.w = Math.atan2(h.y - e.y, h.x - e.x); setzen(e, 'duckt', 1); marke(S, e, { art: 'linie', x: e.x, y: e.y, w: e.w, l: 7, breit: 1.3, dauer: 1, flaeche: true }); return; }
      }
      if (d > 1.7) gehen(S, L, e, h, e.tempo); else drehen(e, Math.atan2(h.y - e.y, h.x - e.x), 7);
    },
    waechter(S, L, e, h, d, K) {
      const wild = e.leben < e.voll * 0.5;
      if (e.zu === 'erwacht') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = 0.6; } return; }
      if (e.zu === 'benommen') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = 0.5; } return; }
      if (e.zu === 'holt') { if (e.t <= 0) { if (d < 3) K.heldTreffen(S, L, e.schaden, 'nah', e, 'stampfen'); K.melden(S, { a: 'stampfen', x: e.x, y: e.y, r: 2.9 }); weg(S, e); setzen(e, 'schlag', 0.8); } return; }
      if (e.zu === 'duckt') { const m = eigene(S, e); if (e.t > 0.45) { e.w += R.winkel(Math.atan2(h.y - e.y, h.x - e.x), e.w) * Math.min(1, 5 * DT); if (m) { m.w = e.w; m.l = Math.max(2, R.strecke(S, L, e.x, e.y, e.w, 18)); } } if (e.t <= 0) { weg(S, e); setzen(e, 'sturm', 2); e.traf = 0; K.melden(S, { a: 'sturm', x: e.x, y: e.y }); } return; }
      if (e.zu === 'sturm') {
        const b = R.schieben(S, L, e, Math.cos(e.w) * 11.5 * DT, Math.sin(e.w) * 11.5 * DT, e.r);
        if (!e.traf && R.abstand(e, h) < e.r + 0.45) { e.traf = 1; K.heldTreffen(S, L, e.schaden, 'nah', e, e.art + 'sturm'); }
        if (b >= 0) { const s = L.objekte.find(o => o.bruch && o.k === b); if (s) { S.truemmer.push(b); setzen(e, 'benommen', 3.6); K.melden(S, { a: 'findling', x: s.x, y: s.y }); } else { setzen(e, 'benommen', 0.9); K.melden(S, { a: 'prall', x: e.x, y: e.y }); } } else if (e.t <= 0) setzen(e, 'schlag', 0.5); return;
      }
      if (e.zu === 'wurf') { if (e.t <= 0) { if (e.dornen) { const w = Math.atan2(h.y - e.y, h.x - e.x); for (let i = -2; i <= 2; i++) K.schuss(S, e.x + Math.cos(w), e.y + Math.sin(w), w + i * 0.24, 7, 11, ARTEN[e.art].geschoss, e.nr); } setzen(e, 'schlag', 0.5); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = zwischen(S, 0.5, 1.1) * (wild ? 0.6 : 1); } return; }
      const drittel = Math.floor((1 - e.leben / e.voll) * 3); if (drittel > (e.rief || 0)) { e.rief = drittel; K.helfer(S, L, 2); }
      if (e.cd <= 0) {
        if (d < 2.6 && zahl(S) < 0.75) { setzen(e, 'holt', 0.95); marke(S, e, { art: 'kreis', x: e.x, y: e.y, r: 2.9, dauer: 0.95 }); return; }
        const w = waehle(S, ['sturm', 'wurf', 'sturm', 'wurf', 'wurzeln']); e.w = Math.atan2(h.y - e.y, h.x - e.x);
        if (w === 'sturm') { setzen(e, 'duckt', 1.2); marke(S, e, { art: 'linie', x: e.x, y: e.y, w: e.w, l: 12, breit: 2, dauer: 1.2, flaeche: true }); return; }
        e.dornen = w === 'wurf' ? 1 : 0; if (w === 'wurf') { setzen(e, 'wurf', 0.7); K.melden(S, { a: 'grollen', x: e.x, y: e.y }); return; }
        setzen(e, 'wurf', 0.7); K.melden(S, { a: 'grollen', x: e.x, y: e.y });
        for (let i = 0; i < (wild ? 6 : 4); i++) S.wurzeln.push({ x: h.x + (i ? zwischen(S, -3.2, 3.2) : 0), y: h.y + (i ? zwischen(S, -2.4, 2.4) : 0), r: 1.15, t: 1 + i * 0.16, dauer: 1 + i * 0.16, schaden: 16 }); return;
      }
      if (d > 2) gehen(S, L, e, h, e.tempo * (wild ? 1.3 : 1)); else drehen(e, Math.atan2(h.y - e.y, h.x - e.x), 4);
    }
  };
  G.KI = G.KI || {};
  G.KI.gegner = {
    ARTEN, weg, rolle,
    denken(S, L, e, K) {
      e.geht = false; e.t -= DT; e.cd -= DT; if (e.offen > 0) e.offen -= DT;
      if (e.zu === 'steigt') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = zwischen(S, 0.2, 0.9); } return; }
      if (e.bann > 0) { e.bann -= DT; if (e.bann <= 0) e.liegt = 0; if (e.zu !== 'lauf') { weg(S, e); setzen(e, 'lauf', 0); e.cd = 0.4; } return; }
      TUN[rolle(e)](S, L, e, S.held, R.abstand(e, S.held), K);
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
