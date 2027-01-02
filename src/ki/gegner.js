// Verhalten der Gegner. Jeder Angriff wird am Boden angekündigt (S.marken), bevor er trifft.
(function (G) {
  'use strict';
  const { zahl, zwischen, waehle } = G.Zufall, R = G.Raum, DT = 1 / 60;
  // leben, tempo (Kacheln je Sekunde), r (Körper), schaden, muenze: Chance auf eine Münze, steht: bewegt sich nie
  const ARTEN = {
    wolf: { name: 'Grauwolf', leben: 36, tempo: 4.1, r: 0.36, schaden: 11, muenze: 0.12 },
    strolch: { name: 'Strolch', leben: 68, tempo: 2.7, r: 0.38, schaden: 14, muenze: 0.3 },
    wilderer: { name: 'Wilderer', leben: 48, tempo: 2.5, r: 0.36, schaden: 12, muenze: 0.3 },
    zuendler: { name: 'Zündler', leben: 54, tempo: 2.3, r: 0.36, schaden: 14, muenze: 0.35 },
    schildner: { name: 'Schildknecht', leben: 92, tempo: 2.2, r: 0.42, schaden: 17, muenze: 0.45 },
    scheuche: { name: 'Vogelscheuche', leben: 105, tempo: 0, r: 0.4, schaden: 11, muenze: 0.45, steht: true },
    puppe: { name: 'Strohpuppe', leben: 130, tempo: 0, r: 0.38, schaden: 0, muenze: 0 },   // auf dem Übungsplatz und auf der Farnlichtung: hält still, lässt sich aber umwerfen
    ritter: { name: 'Ritter Dornfels', leben: 800, tempo: 2.3, r: 0.4, schaden: 0, muenze: 0, stur: true },   // Dornfels übt im Prolog mit Jost. Er lässt sich nicht unterbrechen, schlägt mit dem Stock und tut keinem weh
    zoellner: { name: 'Der Zöllner', titel: 'Hier kommt keiner umsonst durch', leben: 2000, tempo: 2.1, r: 0.75, schaden: 15, gross: true },
    dornfels: { name: 'Ritter Dornfels', titel: 'Hüter der Grenzbrücke', leben: 5600, tempo: 2.9, r: 0.55, schaden: 14, gross: true },
    hasso: { name: 'Hasso Schlinge', titel: 'Fängt alles, was Geld bringt', leben: 2000, tempo: 2.8, r: 0.5, schaden: 11, gross: true }
  };
  const marke = (S, e, m) => { S.marken.push(Object.assign({ von: e.nr, t: 0, x: e.x, y: e.y }, m)); return S.marken[S.marken.length - 1]; };
  const eigene = (S, e) => S.marken.find(m => m.von === e.nr);
  const weg = (S, e) => { S.marken = S.marken.filter(m => m.von !== e.nr); };
  const setzen = (e, zu, t) => { e.zu = zu; e.t = t; }, zum = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const imBild = (S, e) => Math.abs(e.x - S.held.x) < 13 && Math.abs(e.y - S.held.y) < 6.6;
  const drehen = (e, w, k) => { e.w += R.winkel(w, e.w) * Math.min(1, k * DT); };
  function gehen(S, L, e, ziel, tempo = e.tempo) { const w = R.richtung(S, L, e, ziel, e.r), v = tempo * DT; drehen(e, w, 10); R.schieben(S, L, e, Math.cos(w) * v, Math.sin(w) * v, e.r); e.geht = true; }
  // Rückwärts, das Gesicht bleibt beim Helden
  function weichen(S, L, e, h, tempo) { const w = zum(h, e); for (const k of [0, 0.7, -0.7, 1.4, -1.4]) { const z = { x: e.x + Math.cos(w + k), y: e.y + Math.sin(w + k) }; if (G.Level.an(S, L, z.x, z.y) || !R.bahn(S, L, e, z, e.r)) continue; R.schieben(S, L, e, Math.cos(w + k) * tempo * DT, Math.sin(w + k) * tempo * DT, e.r); e.geht = true; break; } drehen(e, zum(e, h), 9); }
  const imBogen = (e, h, weit, halb) => R.abstand(e, h) < weit && Math.abs(R.winkel(zum(e, h), e.w)) < halb;
  const passt = (S, L, e, w, l = 2.4) => [-1, 1].every(k => R.strecke(S, L, e.x - Math.sin(w) * e.r * 0.95 * k, e.y + Math.cos(w) * e.r * 0.95 * k, w, l) >= l);
  // Nur wenige greifen zugleich an, später mehr. Große fragen nicht
  const HOLT = ['holt', 'duckt', 'sturm'], darf = S => S.gegner.filter(g => HOLT.includes(g.zu) && !ARTEN[g.art].gross && !ARTEN[g.art].steht).length < (S.ort.nr < 3 ? 2 : S.ort.nr < 7 ? 3 : 4);
  const fertig = (S, e, von, bis) => { setzen(e, 'lauf', 0); e.cd = zwischen(S, von, bis); };
  // Zielt gerade ein schmaler Stoß auf ihn? Gibt die Seite zurück, zu der es näher ins Freie geht (1 oder -1), sonst 0
  const FLINK = { pause: 2.5, blick: Math.PI / 2, dreht: 3, tempo: 15.5, dauer: 0.13 };   // pause: Sekunden, bis ein Wolf wieder ausweichen kann. blick: so weit links und rechts seiner Nase sieht er den Stoß kommen. dreht: so viel dreht er sich höchstens je Sekunde, deshalb lohnt es sich, an ihm vorbeizustürmen
  function gestochen(S, e, h) { if (!(h.hieb > 0) || h.traf || Math.abs(R.winkel(zum(e, h), e.w)) > FLINK.blick) return 0; const A = G.Schwert.werte(S, h.schlag); if (!A.breit) return 0; const dx = e.x - h.x, dy = e.y - h.y, v = dx * Math.cos(h.hiebw) + dy * Math.sin(h.hiebw), q = dy * Math.cos(h.hiebw) - dx * Math.sin(h.hiebw); return v > -0.4 && v < A.reich + A.vor + e.r && Math.abs(q) < A.breit + e.r ? q > 0.05 ? 1 : q < -0.05 ? -1 : e.nr % 2 ? 1 : -1 : 0; }
  // Rast geradeaus, bis die Zeit um ist oder etwas im Weg steht. Gibt zurück, woran er geprallt ist, sonst -1
  function rasen(S, L, e, h, tempo, K, was) { const b = R.schieben(S, L, e, Math.cos(e.w) * tempo * DT, Math.sin(e.w) * tempo * DT, e.r); e.geht = true; if (!e.traf && R.abstand(e, h) < e.r + 0.5) { e.traf = 1; K.heldTreffen(S, L, e.schaden, 'nah', e, was); } return b; }

  const TUN = {
    // Umkreist dich im Rudel und springt dann. Nach dem Sprung steht er kurz still
    // Flink: Einem Stich springt er zur Seite aus, danach eine Weile nicht mehr. Wer sich gerade duckt, springt oder ausruht, kann das nicht. In der Reise gilt das nicht (S.technik)
    wolf(S, L, e, h, d, K) {
      if (e.zu === 'weicht') { R.schieben(S, L, e, Math.cos(e.w) * FLINK.tempo * DT, Math.sin(e.w) * FLINK.tempo * DT, e.r); e.geht = true; if (e.t <= 0) setzen(e, 'lauf', 0); return; }
      if (S.technik && e.zu === 'lauf' && !(e.flink > S.zeit)) { const s = gestochen(S, e, h); if (s) { e.flink = S.zeit + FLINK.pause / DT; e.w = h.hiebw + s * Math.PI / 2; setzen(e, 'weicht', FLINK.dauer); K.melden(S, { a: 'weicht', x: e.x, y: e.y }); return; } }
      if (e.zu === 'duckt') { const m = eigene(S, e); if (e.t > 0.2) { e.w = zum(e, h); if (m) m.w = e.w; } if (e.t <= 0) { weg(S, e); setzen(e, 'sturm', 0.27); e.traf = 0; K.melden(S, { a: 'sprung', x: e.x, y: e.y }); } return; }
      if (e.zu === 'sturm') { const b = rasen(S, L, e, h, 15.5, K, 'wolf'); if (b >= 0 && e.zu === 'sturm') K.prallen(S, e, 0.9); else if (e.t <= 0) setzen(e, 'schlag', 0.55); return; }
      if (e.zu === 'schlag') { if (e.t <= 0) fertig(S, e, 1.1, 2.2); return; }
      const w = zum(e, h); if (e.cd <= 0 && d > 1.6 && d < 4.4 && darf(S) && R.sieht(S, L, e, h) && passt(S, L, e, w)) { e.w = w; setzen(e, 'duckt', 0.55); marke(S, e, { art: 'linie', w, l: 4.4, breit: 0.85, dauer: 0.55, flaeche: true }); return; }
      if (d < 1.8) { weichen(S, L, e, h, e.tempo * 0.8); return; }
      const seite = e.nr % 2 ? 1 : -1, a = zum(h, e) + seite * 0.7, z = { x: h.x + Math.cos(a) * 3.1, y: h.y + Math.sin(a) * 2.7 }; if (d > 5 || G.Level.an(S, L, z.x, z.y) || !R.bahn(S, L, e, z, e.r)) { if (d > 2.8) gehen(S, L, e, h); else drehen(e, w, 8); } else gehen(S, L, e, z, e.tempo * 0.8);
    },
    // Läuft auf dich zu und schlägt mit der Keule auf eine Stelle
    strolch(S, L, e, h, d, K) {
      if (e.zu === 'holt') { if (e.t <= 0) { const m = eigene(S, e); if (m && Math.hypot(h.x - m.x, h.y - m.y) < m.r + 0.12) K.heldTreffen(S, L, e.schaden, 'nah', e, 'strolch'); if (m) K.melden(S, { a: 'wucht', x: m.x, y: m.y, r: m.r }); weg(S, e); setzen(e, 'schlag', 0.6); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) fertig(S, e, 0.4, 1); return; }
      if (d < 1.6 && e.cd <= 0 && darf(S)) { e.w = zum(e, h); setzen(e, 'holt', 0.62); marke(S, e, { art: 'kreis', x: e.x + Math.cos(e.w) * 1.05, y: e.y + Math.sin(e.w) * 1.05, r: 1.15, dauer: 0.62 }); return; }
      if (d > 1.15) gehen(S, L, e, h); else drehen(e, zum(e, h), 9);
    },
    // Zielt aus der Ferne, weicht zurück, wenn du kommst
    wilderer(S, L, e, h, d, K) {
      if (e.zu === 'holt') {
        const m = eigene(S, e); if (e.t > 0.28) { e.w = zum(e, h); if (m) { m.w = e.w; m.l = R.strecke(S, L, e.x, e.y, e.w, 13); } }
        if (e.t <= 0) { weg(S, e); for (const k of e.haupt ? [-0.22, 0, 0.22] : [0]) K.schuss(S, e.x + Math.cos(e.w) * 0.4, e.y + Math.sin(e.w) * 0.4, e.w + k, 12.5, e.schaden, 'pfeil', e.nr); setzen(e, 'schlag', 0.45); } return;
      }
      if (e.zu === 'schlag') { if (e.t <= 0) fertig(S, e, 1.1, 2); return; }
      const sicht = R.sieht(S, L, e, h); if (e.cd <= 0 && d < 9.5 && sicht && imBild(S, e) && darf(S)) { e.w = zum(e, h); setzen(e, 'holt', 0.95); marke(S, e, { art: 'linie', w: e.w, l: R.strecke(S, L, e.x, e.y, e.w, 13), breit: 0.3, dauer: 0.95 }); return; }
      if (d < 3.4) weichen(S, L, e, h, e.tempo); else if (d > 7.5 || !sicht) gehen(S, L, e, h); else drehen(e, zum(e, h), 8);
    },
    // Wirft Feuertöpfe in hohem Bogen. Das Feuer verbrennt jeden, auch seine eigenen Leute
    zuendler(S, L, e, h, d, K) {
      if (e.zu === 'holt') { if (e.t <= 0) { const n = e.haupt ? 3 : 1; for (let i = 0; i < n; i++) K.fallen(S, { art: 'topf', x0: e.x, y0: e.y, x: h.x + (i ? zwischen(S, -2.4, 2.4) : 0), y: h.y + (i ? zwischen(S, -1.8, 1.8) : 0), r: 1.3, dauer: 0.95 + i * 0.12, schaden: e.schaden, feuer: 2.6 }); K.melden(S, { a: 'wurf', x: e.x, y: e.y }); setzen(e, 'schlag', 0.5); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) fertig(S, e, 1.9, 2.8); return; }
      if (e.cd <= 0 && d < 8.5 && imBild(S, e) && darf(S)) { e.w = zum(e, h); setzen(e, 'holt', 0.4); return; }
      if (d < 3.6) weichen(S, L, e, h, e.tempo); else if (d > 7) gehen(S, L, e, h); else drehen(e, zum(e, h), 8);
    },
    // Der Schild hält Hiebe von vorn ab. Er rennt damit an und ist benommen, wenn er gegen etwas prallt
    schildner(S, L, e, h, d, K) {
      if (e.zu === 'duckt') { const m = eigene(S, e); if (e.t > 0.25) { drehen(e, zum(e, h), 9); if (m) m.w = e.w; } if (e.t <= 0) { weg(S, e); setzen(e, 'sturm', 0.42); e.traf = 0; K.melden(S, { a: 'sturm', x: e.x, y: e.y }); } return; }
      if (e.zu === 'sturm') { const b = rasen(S, L, e, h, 11, K, 'schildner'); if (b >= 0 && e.zu === 'sturm') K.prallen(S, e, 1.7); else if (e.t <= 0) { setzen(e, 'schlag', 0.8); e.offen = Math.max(e.offen, 0.8); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) fertig(S, e, 1, 1.8); return; }
      if (e.cd <= 0 && d < 4.6 && darf(S) && R.sieht(S, L, e, h) && Math.abs(R.winkel(zum(e, h), e.w)) < 0.6) { setzen(e, 'duckt', 0.7); marke(S, e, { art: 'linie', w: e.w, l: 4.9, breit: 1.1, dauer: 0.7, flaeche: true }); return; }
      if (d > 1.7) { const w = e.w; gehen(S, L, e, h); e.w = w; } drehen(e, zum(e, h), 3.4);   // dreht sich langsam: von hinten ist er offen
    },
    // Steht fest und schickt Krähen im Kreis hinaus. Zwischen ihnen ist Platz
    scheuche(S, L, e, h, d, K) {
      if (e.zu === 'holt') { if (e.t <= 0) { const n = e.haupt ? 12 : 8, a = zwischen(S, 0, 6.28); for (let i = 0; i < n; i++) K.schuss(S, e.x, e.y, a + i / n * 6.283, 5.2, e.schaden, 'kraehe', e.nr); weg(S, e); fertig(S, e, 1.9, 2.6); } return; }
      e.w = zum(e, h); if (e.cd <= 0 && imBild(S, e)) { setzen(e, 'holt', 0.8); marke(S, e, { art: 'kreis', r: 1, dauer: 0.8 }); }
    },
    puppe(S, L, e) { e.w = Math.PI / 2; },
    // Holt weit aus und schubst nur. So lernt man, was Rot bedeutet. Bis der Schild einmal gehalten hat, bleibt er außer Reichweite des Wuchthiebs,
    // wartet, bis Jost stehen bleibt, und schlägt mit dem langen Ende zu. Rennt Jost nur herum, schlägt er irgendwann trotzdem
    ritter(S, L, e, h, d, K) {
      const lang = e.hielt ? 2.5 : 3.5; if (e.zu === 'holt') { if (e.t <= 0) { if (imBogen(e, h, lang + 0.1, 1.25) && h.sicher <= 0) { if (!K.schild(S, L, 1, e)) e.hielt = 1; else { e.traf = 1; K.stossen(S, L, e, 3, 8); K.melden(S, { a: 'klaps', x: h.x, y: h.y }); } } K.melden(S, { a: 'hieb', x: e.x, y: e.y, w: e.w, r: lang }); weg(S, e); setzen(e, 'schlag', 0.8); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) { fertig(S, e, 0.6, 1.1); e.geduld = 0; } return; }
      const bereit = e.hielt ? d < 2 : d < 3.4 && (h.kraft > 0.15 || (e.geduld = (e.geduld || 0) + DT) > 5); if (bereit && e.cd <= 0) { e.w = zum(e, h); setzen(e, 'holt', 0.9); marke(S, e, { art: 'bogen', r: lang, w: e.w, halb: 1.2, dauer: 0.9 }); return; }
      if (d > (e.hielt ? 1.5 : 3.25)) gehen(S, L, e, h); else if (!e.hielt && d < 3) weichen(S, L, e, h, e.tempo); else drehen(e, zum(e, h), 7);
    },
    // Langsam und wuchtig: Rundschlag mit dem Schlagbaum, lange Schläge nach vorn, Münzsäcke von oben
    zoellner(S, L, e, h, d, K) {
      if (e.zu === 'erwacht') { if (e.t <= 0) fertig(S, e, 0.4, 0.5); return; }
      if (e.zu === 'holt') { if (e.t <= 0) { if (d < 3.15) K.heldTreffen(S, L, e.schaden, 'nah', e, 'zoellnerrund'); K.melden(S, { a: 'rundschlag', x: e.x, y: e.y, r: 3.05 }); weg(S, e); setzen(e, 'schlag', 0.85); } return; }
      if (e.zu === 'hoch') {
        const m = eigene(S, e); if (e.t > 0.3) { drehen(e, zum(e, h), 7); if (m) m.w = e.w; }
        if (e.t <= 0) { const dx = h.x - e.x, dy = h.y - e.y, v = dx * Math.cos(e.w) + dy * Math.sin(e.w), q = Math.abs(dy * Math.cos(e.w) - dx * Math.sin(e.w)); if (v > -0.3 && v < 6.8 && q < 0.95) K.heldTreffen(S, L, e.schaden, 'nah', e, 'schlagbaum'); K.melden(S, { a: 'schlagbaum', x: e.x, y: e.y, w: e.w, l: 6.6 }); weg(S, e); for (const o of L.objekte) if (o.bruch && !S.truemmer.includes(o.k)) { const a = o.x - e.x, b = o.y - e.y; if (a * Math.cos(e.w) + b * Math.sin(e.w) > 0 && a * Math.cos(e.w) + b * Math.sin(e.w) < 7 && Math.abs(b * Math.cos(e.w) - a * Math.sin(e.w)) < 0.9) K.brechen(S, L, o); } if (e.folge-- > 0) hoch(S, e, h, 0.55); else setzen(e, 'schlag', 1.1); } return;
      }
      if (e.zu === 'wurf') { if (e.t <= 0) { for (let i = 0; i < 5; i++) K.fallen(S, { art: 'sack', x0: e.x, y0: e.y, x: h.x + (i ? zwischen(S, -3.4, 3.4) : 0), y: h.y + (i ? zwischen(S, -2.4, 2.4) : 0), r: 1.1, dauer: 0.9 + i * 0.13, schaden: 11 }); K.melden(S, { a: 'wurf', x: e.x, y: e.y }); setzen(e, 'schlag', 0.6); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) fertig(S, e, 0.5, 1); return; }
      if (!e.rief && e.leben < e.voll * 0.5) { e.rief = 1; K.helfer(S, L, 'ss'); K.melden(S, { a: 'ruft', wer: e.art }); }
      if (e.cd <= 0) { if (d < 2.9) { setzen(e, 'holt', 1.05); marke(S, e, { art: 'kreis', r: 3, dauer: 1.05 }); return; } if (zahl(S) < 0.65 && d < 7) { e.folge = e.leben < e.voll * 0.5 ? 2 : 1; hoch(S, e, h, 0.8); return; } if (d < 9) { e.w = zum(e, h); setzen(e, 'wurf', 0.6); return; } }
      if (d > 2) gehen(S, L, e, h); else drehen(e, zum(e, h), 6);
    },
    // Der Zweikampf an der Brücke. Unter zwei Dritteln und einem Drittel ruft er Helfer und wird schneller
    dornfels(S, L, e, h, d, K) {
      const wut = e.rief || 0;
      if (e.zu === 'erwacht') { if (e.t <= 0) fertig(S, e, 0.3, 0.4); return; }
      if (e.zu === 'duckt') { const m = eigene(S, e); if (e.t > 0.2) { e.w = zum(e, h); if (m) m.w = e.w; } if (e.t <= 0) { weg(S, e); setzen(e, 'sturm', 0.36); e.traf = 0; K.melden(S, { a: 'sturm', x: e.x, y: e.y, gross: true }); } return; }
      if (e.zu === 'sturm') {
        const b = rasen(S, L, e, h, 18, K, 'ausfall'); if (b >= 0) { const o = L.objekte.find(q => q.bruch && q.k === b); if (o) { K.brechen(S, L, o); e.folge = 0; K.prallen(S, e, 2.6); return; } }
        if (e.t <= 0 || b >= 0) { if (e.folge-- > 0) ausfall(S, e, h, 0.52 - wut * 0.04); else setzen(e, 'schlag', 1.15 - wut * 0.15); } return;
      }
      if (e.zu === 'holt') { if (e.t <= 0) { if (imBogen(e, h, 3.1, 1.6)) K.heldTreffen(S, L, e.schaden, 'nah', e, 'breitschlag'); K.melden(S, { a: 'hieb', x: e.x, y: e.y, w: e.w, r: 3 }); weg(S, e); if (e.folge-- > 0) breit(S, e, h, 0.58); else setzen(e, 'schlag', 0.8); } return; }
      if (e.zu === 'erde') { if (e.t <= 0) { weg(S, e); K.melden(S, { a: 'erdstoss', x: e.x, y: e.y }); for (let i = 0; i < 1 + wut; i++) S.ringe.push({ x: e.x, y: e.y, r: 0.6 - i * 2.6, v: 6.4, bis: 13, schaden: e.schaden - 2, traf: 0 }); setzen(e, 'schlag', 1); } return; }
      if (e.zu === 'wurf') { if (e.t <= 0) { const n = wut ? 7 : 5; for (let i = 0; i < n; i++) K.schuss(S, e.x + Math.cos(e.w) * 0.6, e.y + Math.sin(e.w) * 0.6, e.w + (i - (n - 1) / 2) * 0.2, 7.5, 10, 'klinge', e.nr); if (e.folge-- > 0) { e.w = zum(e, h); setzen(e, 'wurf', 0.38); } else setzen(e, 'schlag', 0.6); } return; }
      if (e.zu === 'ruf') { if (e.t <= 0) { K.stossen(S, L, e, 4.5, 9); K.helfer(S, L, wut > 1 ? 'sbd' : 'ssb'); if (wut > 1) for (let i = 0; i < 7; i++) K.fallen(S, { art: 'schwert', x0: h.x, y0: h.y, x: h.x + (i ? zwischen(S, -5, 5) : 0), y: h.y + (i ? zwischen(S, -3.4, 3.4) : 0), r: 1.15, dauer: 1 + i * 0.15, schaden: 12 }); setzen(e, 'schlag', 0.5); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) fertig(S, e, 0.35, 0.8 - wut * 0.15); return; }
      const teil = Math.floor((1 - e.leben / e.voll) * 3); if (teil > wut && teil < 3) { e.rief = teil; setzen(e, 'ruf', 0.9); K.melden(S, { a: 'ruft', wer: e.art, teil }); return; }
      if (e.cd <= 0) {
        const w = waehle(S, d < 2.8 ? ['holt', 'holt', 'erde', 'duckt'] : ['duckt', 'duckt', 'wurf', 'erde'].filter(q => q !== e.zuletzt)); e.zuletzt = w; e.w = zum(e, h);
        if (w === 'holt') { e.folge = wut ? 1 : 0; breit(S, e, h, 0.72); return; } if (w === 'duckt') { e.folge = 2; ausfall(S, e, h, 0.68); return; }
        if (w === 'erde') { setzen(e, 'erde', 0.75); marke(S, e, { art: 'kreis', r: 1.5, dauer: 0.75 }); if (d < 1.6) K.stossen(S, L, e, 1.8, 5); return; } e.folge = wut; setzen(e, 'wurf', 0.6); K.melden(S, { a: 'grollen', x: e.x, y: e.y }); return;
      }
      if (d > 2.1) gehen(S, L, e, h); else drehen(e, zum(e, h), 7);
    },
    // Wirft Schlingen aus, die liegen bleiben, und rennt dann los, ohne hinzusehen. Wer eine Schlinge zwischen sich und ihn bringt, fängt ihn selbst
    hasso(S, L, e, h, d, K) {
      const wut = e.rief || 0, erholt = (t) => setzen(e, 'schlag', t);
      if (e.zu === 'erwacht') { if (e.t <= 0) fertig(S, e, 0.2, 0.3); return; }
      if (e.zu === 'legt') { if (e.t <= 0) { const w = zum(h, e), n = 2 + wut; for (let i = 0; i < n; i++) { const a = i ? zwischen(S, 0, 6.28) : w, l = i ? zwischen(S, 1.8, 3.4) : 1.9, x = h.x + Math.cos(a) * l, y = h.y + Math.sin(a) * l; if (G.Level.an(S, L, x, y)) continue; K.fallen(S, { art: 'schlinge', x0: e.x, y0: e.y, x, y, r: 0.75, dauer: 0.9 + i * 0.15, schaden: 6 }); } K.melden(S, { a: 'wurf', x: e.x, y: e.y }); erholt(0.5); } return; }
      if (e.zu === 'netz') { if (e.t <= 0) { for (let i = 0; i < 1 + wut; i++) K.fallen(S, { art: 'netz', x0: e.x, y0: e.y, x: h.x + (i ? zwischen(S, -3, 3) : 0), y: h.y + (i ? zwischen(S, -2.2, 2.2) : 0), r: 1.45, dauer: 1.05 + i * 0.2, schaden: 9 }); K.melden(S, { a: 'wurf', x: e.x, y: e.y }); erholt(0.6); } return; }
      if (e.zu === 'zielt') { if (e.t > 0.32) { e.w = zum(e, h); S.marken.filter(m => m.von === e.nr).forEach((m, i) => { m.w = e.w + (i - 1) * 0.24; m.l = R.strecke(S, L, e.x, e.y, m.w, 13); }); } if (e.t <= 0) { weg(S, e); for (const k of [-0.24, 0, 0.24]) K.schuss(S, e.x + Math.cos(e.w) * 0.5, e.y + Math.sin(e.w) * 0.5, e.w + k, 11, 9, 'bolzen', e.nr); if (e.folge-- > 0) zielen(S, e, h, 0.7); else erholt(0.6); } return; }
      if (e.zu === 'rempelt') { if (e.t <= 0) { weg(S, e); if (d < 2.2) { K.heldTreffen(S, L, e.schaden, 'nah', e, 'rempler'); K.stossen(S, L, e, 2.4, 9); } K.melden(S, { a: 'rundschlag', x: e.x, y: e.y, r: 2.1 }); erholt(0.7); } return; }
      if (e.zu === 'duckt') { const m = eigene(S, e); if (e.t > 0.4) { e.w = zum(e, h); if (m) m.w = e.w; } if (e.t <= 0) { weg(S, e); setzen(e, 'sturm', 0.58); e.traf = 0; K.melden(S, { a: 'sturm', x: e.x, y: e.y, gross: true }); } return; }
      if (e.zu === 'sturm') { const b = rasen(S, L, e, h, 14, K, 'hassosturm'); if (e.t <= 0 || b >= 0) erholt(1.1); return; }
      if (e.zu === 'ruf') { if (e.t <= 0) { K.helfer(S, L, wut > 1 ? 'ssb' : 'sb'); erholt(0.4); } return; }
      if (e.zu === 'schlag') { if (e.t <= 0) fertig(S, e, 0.3, 0.7); return; }
      const teil = Math.floor((1 - e.leben / e.voll) * 3); if (teil > wut && teil < 3) { e.rief = teil; setzen(e, 'ruf', 0.8); K.melden(S, { a: 'ruftleute' }); return; }
      if (e.cd <= 0) {
        // Liegen genug Schlingen, rennt er öfter. So kommt seine Blöße immer bald nach dem Auslegen
        const voll = S.schlingen.length > 2, w = d < 1.9 && zahl(S) < 0.45 ? 'rempelt' : waehle(S, ['netz', 'zielt', 'sturm', 'sturm', voll ? 'sturm' : 'legt', voll ? 'zielt' : 'legt'].filter(q => q !== e.zuletzt)); e.zuletzt = w; e.w = zum(e, h);
        if (w === 'rempelt') { setzen(e, 'rempelt', 0.9); marke(S, e, { art: 'kreis', r: 2.1, dauer: 0.9 }); return; } if (w === 'legt') { setzen(e, 'legt', 0.55); return; } if (w === 'netz') { setzen(e, 'netz', 0.5); return; }
        if (w === 'zielt') { e.folge = wut > 1 ? 1 : 0; zielen(S, e, h, 0.95); return; } setzen(e, 'duckt', 1); marke(S, e, { art: 'linie', w: e.w, l: 8.1, breit: 1.15, dauer: 1, flaeche: true }); return;
      }
      if (d > 3.2) gehen(S, L, e, h); else drehen(e, zum(e, h), 7);
    }
  };
  const zielen = (S, e, h, t) => { e.w = zum(e, h); setzen(e, 'zielt', t); for (const k of [-0.24, 0, 0.24]) marke(S, e, { art: 'linie', w: e.w + k, l: 12, breit: 0.3, dauer: t }); };
  const hoch = (S, e, h, t) => { e.w = zum(e, h); setzen(e, 'hoch', t); marke(S, e, { art: 'linie', w: e.w, l: 6.6, breit: 1.5, dauer: t, flaeche: true }); };
  const ausfall = (S, e, h, t) => { e.w = zum(e, h); setzen(e, 'duckt', t); marke(S, e, { art: 'linie', w: e.w, l: 6.8, breit: 1.2, dauer: t, flaeche: true }); };
  const breit = (S, e, h, t) => { e.w = zum(e, h); setzen(e, 'holt', t); marke(S, e, { art: 'bogen', r: 3, w: e.w, halb: 1.6, dauer: t }); };
  G.KI = G.KI || {};
  G.KI.gegner = {
    ARTEN, FLINK, weg,
    denken(S, L, e, K) {
      e.geht = false; e.t -= DT; e.cd -= DT; if (e.offen > 0) e.offen -= DT;
      if (e.zu === 'kommt') { if (e.t <= 0) { setzen(e, 'lauf', 0); e.cd = zwischen(S, 0.3, 1.1); K.melden(S, { a: 'landet', x: e.x, y: e.y }); } return; }
      if (e.zu === 'benommen') { if (e.t <= 0) fertig(S, e, 0.4, 0.8); return; }
      if (e.taumelt > 0) { e.taumelt -= DT; return; }
      const w = e.w; TUN[e.art](S, L, e, S.held, R.abstand(e, S.held), K);
      if (S.technik && e.art === 'wolf' && e.zu === 'lauf') e.w = w + Math.max(-FLINK.dreht * DT, Math.min(FLINK.dreht * DT, R.winkel(e.w, w)));
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
