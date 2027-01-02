// Der Ablauf der Reise: ein Schritt ist 1/60 Sekunde. Der Zustand S ist reines JSON.
// In der Geschichte (S.g ist gesetzt) bestimmt geschichte.js, was zwischen und nach den Kämpfen geschieht. Gekämpft wird in beiden gleich.
// Auf dem Übungsplatz (S.uebung) bestimmt das uebung.js. S.technik sagt, was Jost gelernt hat: Waffe und Techniken. Die Reise hat keine und behält ihre eigenen Werte.
(function (G) {
  'use strict';
  const { zahl, zwischen, waehle } = G.Zufall, R = G.Raum, Lv = G.Level, Gu = G.Gunst, Sw = G.Schwert, KI = G.KI.gegner, ARTEN = KI.ARTEN, HELD = Sw.HELD, hat = Gu.hat, wert = Gu.wert, fund = Gu.fund, FUND = Gu.FUNDWERT, TE = Sw.TECHNIK;
  const SCHRITTE = 60, DT = 1 / SCHRITTE, KRIT = 3, MUENZE = 6, HERZ = 10, PLATZT = 60;   // PLATZT: Schaden eines Pulverfasses an Gegnern
  let meldungen = [];
  const melden = (S, e) => { meldungen.push(e); }, gross = e => !!ARTEN[e.art].gross, da = e => e.zu !== 'kommt' && e.zu !== 'erwacht' && e.leben > 0, wach = S => S.gegner.filter(da);

  // saat bestimmt die Orte, wuerfel den Verlauf
  function leer(saat, wuerfel = saat) {
    return { saat, zufall: wuerfel ^ 0x5bd1e995, zeit: 0, phase: 'lauf', stand: 'ruhe', ort: null, wege: [], ziel: 0, wahl: null, lohn: null, laden: [], brunnen: null, wellen: [], welle: 0, warten: 0, nr: 1, zu: null, truemmer: [], ergebnis: null, muenzen: 0, engel: 0, hart: 0, funde: [], g: null,
      held: { x: 0, y: 0, w: 0, leben: HELD.leben, voll: HELD.leben, cd: 0, hieb: 0, hiebw: 0, schlag: 'hieb', folge: 0, ruhe: 9, traf: 1, sprint: 0, sprintw: 0, dashs: HELD.dashs, lade: 0, nach: 0, sicher: 0, schon: 0, geht: false, ruf: 0 },
      gaben: {}, kunst: [], rufen: null, gegner: [], schuesse: [], marken: [], fallen: [], felder: [], ringe: [], falken: [], glocken: [], drops: [], urnen: [], faesser: [], bilanz: { besiegt: 0, treffer: 0, schaden: {} } };
  }
  function neu(saat, wuerfel = saat) {
    const S = leer(saat, wuerfel); betreten(S, { art: 'start', lohn: 'gunst:' + waehle(S, Object.keys(Gu.LEUTE)), haupt: false }, 0); return S;
  }

  // ---------- Von Ort zu Ort ----------
  // Alles vom letzten Ort ist weg, der Knappe steht an der Stelle ab
  function raeumen(S, L, ab) {
    for (const k of ['gegner', 'schuesse', 'marken', 'fallen', 'felder', 'ringe', 'falken', 'glocken', 'drops', 'truemmer', 'laden', 'wellen']) S[k] = []; S.lohn = S.brunnen = S.rufen = null; S.phase = 'lauf'; S.welle = 0; S.warten = 0;
    S.urnen = L.urnen.map(u => ({ x: u.x, y: u.y })); S.faesser = L.faesser.map(u => ({ x: u.x, y: u.y, t: 0 })); Object.assign(S.held, { x: ab.x, y: ab.y, w: 0, sprint: 0, hieb: 0, traf: 1, cd: 0.2, folge: 0, dashs: vorrat(S), lade: 0, nach: 0, wx: 0, wy: 0 });
  }
  function betreten(S, weg, nr) {
    S.wege = Lv.wege(S, nr + 1); S.ort = { nr, art: weg.art, land: Lv.landVon(nr), tueren: S.wege.length, lohn: weg.lohn, haupt: weg.haupt }; const L = Lv.von(S), h = S.held; raeumen(S, L, L.start); S.hart = hat(S, 'haertung') ? 1 : 0;
    if (hat(S, 'andacht') && nr) { heilen(S, wert(S, 'andacht')); melden(S, { a: 'heilung', x: h.x, y: h.y, wert: wert(S, 'andacht') }); }
    if (weg.art === 'start') { S.stand = 'lohn'; S.zu = 'alle'; S.lohn = { art: weg.lohn, x: L.auf.x, y: L.auf.y, t: 1 }; return; }
    if (weg.art === 'rast') { S.stand = 'offen'; S.zu = 'hinten'; S.brunnen = { x: L.brunnen.x, y: L.brunnen.y, voll: true }; S.laden = waren(S).map((art, i) => ({ art, x: L.laden[i].x, y: L.laden[i].y, preis: Lv.PREIS[art.split(':')[0]] })); return; }
    S.stand = 'kampf'; S.zu = 'alle'; S.warten = weg.art === 'kampf' ? 0.55 : 0.9; if (weg.art === 'kampf') S.wellen = Lv.TRUPPS[nr].map(l => waehle(S, l));
    if (weg.haupt) { const i = S.wellen.length - 1, l = Lv.HAUPTLEUTE[S.ort.land], c = [...S.wellen[i]].find(q => l.includes(q)) || waehle(S, [...l]); S.wellen[i] = S.wellen[i].replace(c, '') + c.toUpperCase(); }
  }
  function waren(S) { const l = ['trank', Object.keys(S.gaben).some(id => Gu.GABEN[id].w && S.gaben[id].s < Gu.HOECHST) && zahl(S) < 0.6 ? 'brot' : 'herz', 'gunst:' + waehle(S, Object.keys(Gu.LEUTE))]; return l; }
  const wechseln = S => S.g ? G.Geschichte.wechseln(S) : betreten(S, S.wege[S.ziel], S.ort.nr + 1);
  const vorrat = S => HELD.dashs + (hat(S, 'fluegel') || fund(S, 'ahorn') ? 1 : 0);

  // ---------- Gegner setzen ----------
  function setzen(S, art, x, y, haupt) {
    const A = ARTEN[art], mehr = A.gross ? 1 : (1 + 0.11 * (S.ort.nr - 1)) * (haupt ? 1.25 : 1), leben = Math.round(A.leben * mehr), panzer = haupt ? Math.round(leben * 0.7) : 0;
    const e = { nr: S.nr++, art, x, y, w: Math.atan2(S.held.y - y, S.held.x - x), r: A.r * (haupt ? 1.1 : 1), leben, voll: leben, panzer, pvoll: panzer, haupt: !!haupt, tempo: A.tempo, schaden: A.gross ? A.schaden : Math.round(A.schaden * (1 + 0.03 * (S.ort.nr - 1))), zu: A.gross ? 'erwacht' : 'kommt', t: A.gross ? 1.9 : 0.75, cd: 1, offen: 0, taumelt: 0, sx: 0, sy: 0, blitz: 0, glut: 0, glutd: 0, klang: 0, klangd: 0, spur: 0, wind: 0, folge: 0, geht: false };
    S.gegner.push(e); melden(S, { a: 'kommt', x, y, art }); return e;
  }
  // um: dort kommt die Welle heraus, sonst irgendwo auf dem Platz
  function platz(S, L, fern, um) {
    let best = null, m = -1e9; const h = S.held, r = L.raum;
    for (let i = 0; i < 22; i++) { const nah = um && i < 14, x = nah ? um.x + zwischen(S, -2.4, 2.4) : r.mx + zwischen(S, -1, 1) * r.rx, y = nah ? um.y + zwischen(S, -2, 2) : r.my + zwischen(S, -1, 1) * r.ry, d = Math.hypot(x - h.x, y - h.y); if (d < 3 || !L.frei(x, y, 0.6)) continue; const g = (nah ? 20 : -Math.abs(d - fern)) - S.gegner.reduce((s, g) => s + (Math.hypot(g.x - x, g.y - y) < 1.4 ? 3 : 0), 0); if (g > m) { m = g; best = [x, y]; } }
    return best || [L.gross.x, L.gross.y];
  }
  const truppe = (S, L, l, um) => { for (const c of l) { const k = c.toLowerCase(), art = Lv.ARTEN[k], [x, y] = platz(S, L, 'bzv'.includes(k) ? 7.5 : 5.5, um); setzen(S, art, x, y, c !== k); } };
  const helfer = (S, L, l) => { if (S.gegner.length < 8) truppe(S, L, l); };

  // ---------- Schaden ----------
  const vorn = (e, von) => Math.abs(R.winkel(Math.atan2(von.y - e.y, von.x - e.x), e.w)) < 1.15;
  // von: { x, y, quelle, stoss, schlag: welcher Schlag des Schwerts, krit: Chance in Prozent, still: Glut und Ähnliches, löst nichts weiter aus }
  // Gibt zurück, ob es gewirkt hat
  function treffen(S, L, e, schaden, von) {
    if (!da(e)) return false;
    if (e.art === 'schildner' && von.schlag && !(e.offen > 0) && e.zu !== 'benommen' && vorn(e, von)) {
      if (!TE.SCHWER.includes(von.schlag)) { melden(S, { a: 'gedeckt', x: e.x, y: e.y, w: Math.atan2(e.y - von.y, e.x - von.x) }); return false; }
      e.offen = 1.5; melden(S, { a: 'schildweg', x: e.x, y: e.y });   // Abschluss und Stich schlagen den Schild zur Seite
    }
    let krit = !!von.scharf; if (!von.still) {
      const p = (von.krit || 0) + (von.schlag && e.glut > 0 && hat(S, 'beutezug') ? 20 : 0); if (von.sicherKrit || p && zahl(S) * 100 < p) { krit = true; schaden *= KRIT; }
      if (e.leben >= e.voll && e.panzer >= e.pvoll) schaden += wert(S, 'erstschlag') + (fund(S, 'feder') ? FUND.feder : 0); if (e.spur > 0) { schaden += e.spur; e.spur = 0; melden(S, { a: 'spur', x: e.x, y: e.y }); }
    }
    if (e.zu === 'benommen') schaden *= 2; const inPanzer = e.panzer > 0, wirklich = Math.min(inPanzer ? e.panzer : e.leben, schaden); if (inPanzer) e.panzer -= schaden; else e.leben -= schaden;
    S.bilanz.schaden[von.quelle] = (S.bilanz.schaden[von.quelle] || 0) + wirklich; e.blitz = 0.09; if (Gu.imPlatz(S, 'ruf') && !S.rufen) { const vor = S.held.ruf; S.held.ruf = Math.min(100, vor + wirklich * 0.055); if (vor < 100 && S.held.ruf >= 100) melden(S, { a: 'rufbereit' }); }
    melden(S, { a: 'treffer', x: e.x, y: e.y, w: Math.atan2(e.y - von.y, e.x - von.x), wert: Math.round(schaden), krit, still: !!von.still, schlag: von.schlag, panzer: inPanzer, quelle: von.quelle });
    if (inPanzer && e.panzer <= 0) { e.panzer = 0; melden(S, { a: 'gebrochen', x: e.x, y: e.y }); prallen(S, e, 1.1, true); return true; }
    if (e.leben <= 0) { sterben(S, L, e, von); return true; }
    if (!gross(e) && !inPanzer) {
      if (von.stoss && !ARTEN[e.art].steht) { const w = Math.atan2(e.y - von.y, e.x - von.x), hart = von.schlag === 'schluss' && fund(S, 'kaefer'), k = hart ? FUND.kaeferStoss : von.stoss; e.sx += Math.cos(w) * k; e.sy += Math.sin(w) * k; if (hart) e.wind = FUND.kaefer; if (von.prall) e.wind = von.prall; }
      // Jeder Treffer hält kurz auf, Abschluss und Stich brechen auch einen Angriff ab
      if (TE.SCHWER.includes(von.schlag)) { if (['holt', 'duckt'].includes(e.zu) && !ARTEN[e.art].stur) { KI.weg(S, e); e.zu = 'lauf'; e.cd = Math.max(e.cd, 0.6); melden(S, { a: 'bricht', x: e.x, y: e.y }); } e.taumelt = 0.32; } else if (e.zu === 'lauf' && von.schlag) e.taumelt = 0.14;
    }
    return true;
  }
  // Benommen: wehrt sich nicht und nimmt doppelten Schaden
  function prallen(S, e, t, leise) { if (e.leben <= 0) return; KI.weg(S, e); e.zu = 'benommen'; e.t = t; e.taumelt = 0; if (e.liegt) e.liegt = 0; if (!leise) melden(S, { a: 'prall', x: e.x, y: e.y, art: e.art }); }
  // Wind stößt fort. Wer dabei gegen etwas prallt, nimmt den Schaden pral
  function wehen(S, L, e, x, y, kraft, prall) { if (hat(S, 'funkenflug')) entzuenden(e, 45); if (gross(e) || ARTEN[e.art].steht || e.panzer > 0 || !da(e)) return; const w = Math.atan2(e.y - y, e.x - x); e.sx = Math.cos(w) * kraft; e.sy = Math.sin(w) * kraft; e.wind = prall; }
  const entzuenden = (e, v) => { e.glut = 3; e.glutd = Math.max(e.glutd, v / 3); };
  const umkreis = (S, x, y, r) => wach(S).filter(e => Math.hypot(e.x - x, e.y - y) < r + e.r);
  function drop(S, art, x, y) { const w = zwischen(S, 0, 6.28); S.drops.push({ art, x: x + Math.cos(w) * 0.5, y: y + Math.sin(w) * 0.4, t: 0 }); }
  function sterben(S, L, e, von) {
    KI.weg(S, e); if (e.art !== 'puppe') S.bilanz.besiegt++; melden(S, { a: 'tod', x: e.x, y: e.y, art: e.art, w: e.w, haupt: e.haupt, letzter: S.gegner.filter(g => g.leben > 0).length === 0 && S.welle >= S.wellen.length });
    if (S.uebung) return; if (e.art === 'hasso') { G.Begegnungen.flucht(S, e, WERK); return; }
    if (e.art === 'dornfels') { S.gegner = S.gegner.filter(g => g === e); for (const k of ['schuesse', 'fallen', 'marken', 'ringe']) S[k] = []; return; }
    const reich = e.zu === 'benommen' && hat(S, 'kirchweih'); if (gross(e)) for (let i = 0; i < 7; i++) drop(S, i < 3 ? 'herz' : 'muenze', e.x, e.y); else { if (!S.g && (reich || zahl(S) < ARTEN[e.art].muenze || e.haupt)) drop(S, 'muenze', e.x, e.y); if (e.haupt && !S.g) { drop(S, 'muenze', e.x, e.y); drop(S, 'muenze', e.x, e.y); } if (zahl(S) < (reich ? 0.25 : S.g ? 0.1 : 0.05)) drop(S, 'herz', e.x, e.y); }
    if ((hat(S, 'jagdfieber') || fund(S, 'zahn')) && S.held.dashs < vorrat(S)) { S.held.dashs++; melden(S, { a: 'nachgeladen' }); }
    if (von && von.schlag === 'schluss' && fund(S, 'stein')) { melden(S, { a: 'explosion', x: e.x, y: e.y, r: 2.1, von: 'brand' }); for (const g of umkreis(S, e.x, e.y, 2.1)) treffen(S, L, g, FUND.stein, { x: e.x, y: e.y, quelle: 'feuerstein', stoss: 3 }); }
    if (hat(S, 'weissglut') && e.glut > 0) { melden(S, { a: 'explosion', x: e.x, y: e.y, r: 2, von: 'brand' }); for (const g of umkreis(S, e.x, e.y, 2)) treffen(S, L, g, wert(S, 'weissglut'), { x: e.x, y: e.y, quelle: 'weissglut', stoss: 3 }); }
  }
  // Der Schild: Wer mit Schwert und Schild ausholt, deckt sich nach vorn. Ab dem goldenen Ring fängt der Schild einen Treffer ab, und das kostet die gesammelte Kraft.
  // Von Großen geht der halbe Schaden durch. Wer gegen den Schild anspringt, prallt ab. Gegen alles von hinten, von oben und vom Boden hilft er nicht. Gibt zurück, wie viel Schaden bleibt
  function schild(S, L, schaden, von) {
    const h = S.held, halb = S.technik && Sw.waffe(S).schild; if (!halb || !(h.still > 0) || h.kraft < TE.mindest || h.geht || h.sprint > 0) return schaden; const w = von.art && ARTEN[von.art] ? Math.atan2(von.y - h.y, von.x - h.x) : von.w + Math.PI;
    if (Math.abs(R.winkel(w, h.w)) > halb) return schaden; const schwer = !!ARTEN[von.art] && gross(von); h.kraft = h.traegt = h.still = 0; h.cd = Math.max(h.cd, 0.1); melden(S, { a: 'geblockt', x: h.x + Math.cos(w) * 0.5, y: h.y + Math.sin(w) * 0.5, w, schwer }); if (schwer) { stossen(S, L, von, 9, 7); return schaden / 2; }
    if (von.zu === 'sturm') { prallen(S, von, TE.benommen); von.sx = Math.cos(w) * 7; von.sy = Math.sin(w) * 7; } return 0;
  }
  // art: nah | schuss | feuer. quelle: der Gegner oder das Geschoss, wenn ein Schild dagegen hilft. was: Name des Angriffs für den Bericht. Gibt zurück, ob der Angriff verbraucht ist
  function heldTreffen(S, L, schaden, art, quelle, was) {
    const h = S.held; if (S.phase !== 'lauf' || h.sicher > 0) return false; if (h.schon > 0) return art === 'schuss';
    if (quelle) { const rest = schild(S, L, schaden, quelle); if (!rest) { h.sicher = 0.2; return true; } schaden = rest; }
    if (S.hart) { S.hart = 0; h.schon = HELD.schon; melden(S, { a: 'abgewehrt', x: h.x, y: h.y }); return true; }
    h.leben -= schaden; h.schon = HELD.schon; S.bilanz.treffer++; S.zuletzt = was; if (Gu.imPlatz(S, 'ruf')) h.ruf = Math.min(100, h.ruf + schaden * 0.8); melden(S, { a: 'verletzt', x: h.x, y: h.y, wert: Math.round(schaden), was });
    if (h.leben <= 0 && hat(S, 'schutzengel') && !S.engel) { S.engel = 1; h.leben = wert(S, 'schutzengel'); h.schon = 1.6; delete S.gaben.schutzengel; melden(S, { a: 'engel', x: h.x, y: h.y }); stossen(S, L, h, 3.5, 12); return true; }
    if (h.leben <= 0 && fund(S, 'klee')) { S.funde = S.funde.filter(f => f !== 'klee'); h.leben = FUND.klee; h.schon = 1.6; melden(S, { a: 'engel', x: h.x, y: h.y, klee: true }); stossen(S, L, h, 3.5, 12); return true; }
    if (h.leben <= 0) { h.leben = 0; if (S.g) G.Geschichte.sinken(S, WERK); else if (S.uebung) G.Uebung.umfallen(S); else enden(S, false); } return true;
  }
  function stossen(S, L, von, weit, kraft) { const h = S.held; if (von === h) { for (const e of umkreis(S, h.x, h.y, weit)) wehen(S, L, e, h.x, h.y, kraft, 0); return; } if (R.abstand(von, h) < weit) { const w = Math.atan2(h.y - von.y, h.x - von.x); h.wx = Math.cos(w) * kraft; h.wy = Math.sin(w) * kraft; } }
  function schuss(S, x, y, w, v, schaden, art, von) { S.schuesse.push({ x, y, w, v, t: art === 'kraehe' ? 2.6 : 2, schaden, art, von }); melden(S, { a: 'schuss', x, y, art }); }
  const fallen = (S, f) => S.fallen.push(Object.assign({ t: 0 }, f));
  function brechen(S, L, o) { S.truemmer.push(o.k); melden(S, { a: 'findling', x: o.x, y: o.y }); }
  function enden(S, sieg) { S.phase = 'ende'; S.ergebnis = { sieg, zeit: S.zeit / SCHRITTE }; S.marken = []; melden(S, { a: 'ende', sieg }); }
  const heilen = (S, n) => { S.held.leben = Math.min(S.held.voll, S.held.leben + n); };
  // Ein Fass zündet, sobald es etwas trifft, und fliegt kurz darauf in die Luft
  const zuenden = (S, f, t = 0.7) => { if (f.t > 0) return; f.t = t; f.dauer = t; melden(S, { a: 'lunte', x: f.x, y: f.y }); };

  // ---------- Held ----------
  function schlagen(S, L) {
    const h = S.held, art = h.schlag, A = Sw.werte(S, art), schluss = art === 'schluss', cx = Math.cos(h.hiebw), cy = Math.sin(h.hiebw), traf = [];
    h.zug = (h.zug || 0) + 1; const auge = S.g && hat(S, 'adlerauge'), krit = !S.g && !schluss && hat(S, 'adlerauge') ? wert(S, 'adlerauge') : 0, wind = !schluss && hat(S, 'rueckenwind'), schaden = A.schaden;
    for (const e of wach(S)) {
      const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) - e.r;
      if (A.breit) { const v = dx * cx + dy * cy, q = Math.abs(dy * cx - dx * cy); if (v < -0.4 || v > A.reich + e.r || q > A.breit + e.r) continue; } else if (d > A.reich || d > 0.35 && Math.abs(R.winkel(Math.atan2(dy, dx), h.hiebw)) > A.halb) continue;
      // Falkenauge in der Geschichte: jeder dritte Treffer hintereinander auf denselben Gegner, egal welcher Schlag
      const reihe = auge && e.zug === h.zug - 1 ? (e.reihe || 0) + 1 : 1, dritter = auge && reihe >= 3;
      if (!treffen(S, L, e, dritter ? schaden * 2 : schaden, { scharf: dritter, x: h.x, y: h.y, quelle: 'schwert', stoss: wind ? 0 : A.stoss, schlag: art, krit, prall: A.prall })) continue; e.zug = h.zug; e.reihe = dritter ? 0 : reihe; traf.push(e); if (S.phase !== 'lauf') return;
      if (!schluss) { if (hat(S, 'glutklinge')) entzuenden(e, wert(S, 'glutklinge')); if (wind) wehen(S, L, e, h.x, h.y, 14, wert(S, 'rueckenwind')); if (hat(S, 'nachklang') && !(e.klang > 0)) { e.klang = 1; e.klangd = wert(S, 'nachklang'); } } else if (hat(S, 'faehrte')) e.spur = wert(S, 'faehrte');
    }
    melden(S, { a: 'schlag', n: traf.length, art, x: h.x, y: h.y, w: h.hiebw }); for (const f of S.faesser) if (R.abstand(f, h) < A.reich + 0.3 && Math.abs(R.winkel(Math.atan2(f.y - h.y, f.x - h.x), h.hiebw)) < 1.3) zuenden(S, f);
    if (schluss && traf.length) {
      const z = traf[0]; if (hat(S, 'funkenschlag')) { melden(S, { a: 'explosion', x: z.x, y: z.y, r: 2.2, von: 'brand' }); for (const e of umkreis(S, z.x, z.y, 2.2)) treffen(S, L, e, wert(S, 'funkenschlag'), { x: z.x, y: z.y, quelle: 'funkenschlag' }); }
      if (hat(S, 'boee')) { S.schuesse.push({ x: h.x + cx * 0.6, y: h.y + cy * 0.6, w: h.hiebw, v: 13, t: 0.55, schaden: wert(S, 'boee'), art: 'boee', eigen: true, traf: [] }); melden(S, { a: 'boee', x: h.x, y: h.y }); }
      if (hat(S, 'glockenschlag')) { melden(S, { a: 'klang', x: h.x, y: h.y, r: 3.2 }); for (const e of umkreis(S, h.x, h.y, 3.2)) treffen(S, L, e, wert(S, 'glockenschlag'), { x: h.x, y: h.y, quelle: 'glockenschlag' }); }
    }
    if (!schluss && S.kunst.includes('klingenwelle')) S.schuesse.push({ x: h.x + cx * 0.7, y: h.y + cy * 0.7, w: h.hiebw, v: 14, t: Sw.WERTE.welleWeit / 14, schaden: Sw.WERTE.welle, art: 'welle', eigen: true, traf: [] });
  }
  function dashEnde(S, L) {
    const h = S.held; h.nach = S.technik && S.technik.dash === 'rempler' ? 0 : Sw.NACH;
    if (hat(S, 'windsprung')) { melden(S, { a: 'wind', x: h.x, y: h.y, r: 2.4 }); for (const e of umkreis(S, h.x, h.y, 2.4)) if (treffen(S, L, e, wert(S, 'windsprung'), { x: h.x, y: h.y, quelle: 'windsprung' })) wehen(S, L, e, h.x, h.y, 14, wert(S, 'windsprung')); for (const s of S.schuesse) if (!s.eigen && Math.hypot(s.x - h.x, s.y - h.y) < 2.6) s.t = 0; }
    if (hat(S, 'falkenstoss')) { const z = wach(S).sort((a, b) => R.abstand(a, h) - R.abstand(b, h))[0]; if (z && R.abstand(z, h) < 8) falke(S, z, 0.28, wert(S, 'falkenstoss'), 'falkenstoss'); }
  }
  // ---------- Techniken, nur mit S.technik ----------
  // Rempler: Wer dem Dash im Weg steht, fliegt zur Seite und bleibt kurz liegen. liegt: 1 = Kopf nach rechts, -1 = nach links
  function rempeln(S, L) {
    const h = S.held, A = Sw.werte(S, 'rempler'), x = h.x - Math.cos(h.sprintw), y = h.y - Math.sin(h.sprintw);
    for (const e of wach(S)) if (!h.gerempelt.includes(e.nr) && R.abstand(e, h) < e.r + HELD.r + A.reich) {
      h.gerempelt.push(e.nr); if (!treffen(S, L, e, A.schaden, { x, y, quelle: 'rempler', stoss: A.stoss, schlag: 'rempler', prall: A.prall })) continue; melden(S, { a: 'rempelt', x: e.x, y: e.y, w: h.sprintw });
      if (e.leben > 0 && !gross(e) && !(e.panzer > 0) && !ARTEN[e.art].steht) { prallen(S, e, TE.liegt, true); e.liegt = Math.cos(h.sprintw) < 0 ? -1 : 1; }
    }
  }
  // Ausholen: Wer steht, sammelt Kraft. Im Laufen trägt er sie ein Stück mit sich, zu wenig davon verpufft. traegt: so viele Sekunden noch, das zeigt der Ring um Jost.
  // Er läuft dort los, wo er beim Ausholen stand. Wer wieder stehen bleibt, füllt ihn schnell auf
  const droht = S => !!S.uebung || S.gegner.length > 0 || S.stand === 'kampf' && S.warten < 1;   // wo niemand ist und gleich auch niemand kommt, holt er nicht aus
  function ausholen(S, steht) {
    const h = S.held; if (!droht(S)) { h.kraft = h.traegt = h.still = 0; return; }
    if (!steht) { h.still = 0; if (h.kraft > 0 && (h.kraft < TE.mindest || (h.traegt -= DT) <= 0)) { if (h.kraft >= TE.mindest) melden(S, { a: 'verpufft', x: h.x, y: h.y }); h.kraft = h.traegt = 0; } return; } if (h.hieb > 0 || h.cd > 0) return;
    h.still = (h.still || 0) + DT; if (h.still < TE.still) return; const vor = h.kraft || 0; h.kraft = Math.min(1, vor + DT / Sw.waffe(S).holt); h.traegt = Math.min(TE.haelt * h.kraft, (vor ? h.traegt : 0) + 6 * DT); if (!vor) melden(S, { a: 'holtaus', x: h.x, y: h.y }); if (vor < 1 && h.kraft >= 1) melden(S, { a: 'geladen', x: h.x, y: h.y });
    const z = wach(S).sort((a, b) => R.abstand(a, h) - R.abstand(b, h))[0]; if (z && R.abstand(z, h) < 7) h.w += R.winkel(Math.atan2(z.y - h.y, z.x - h.x), h.w) * Math.min(1, 10 * DT);
  }
  const falke = (S, z, t, schaden, quelle) => { S.falken.push({ ziel: z.nr, x: z.x, y: z.y, t, dauer: t, schaden, quelle, mal: hat(S, 'aufwind') ? 2 : 1 }); };
  function held(S, L, ein) {
    const h = S.held; let l = Math.hypot(ein.x, ein.y); if (h.sitzt) { h.auf = l > 0.01 ? (h.auf || 0) + DT : 0; if (h.auf < 0.8) { ein = { x: 0, y: 0 }; l = 0; } } else if (h.liegt > (S.uebung ? 0 : 1.4)) { ein = { x: 0, y: 0 }; l = 0; }   // am Feuer steht niemand aus Versehen auf
    for (const k of ['cd', 'hieb', 'sicher', 'schon', 'nach']) h[k] = Math.max(0, h[k] - DT); h.ruhe += DT;
    if (h.dashs < vorrat(S)) { h.lade += DT; if (h.lade >= HELD.dashTakt) { h.lade = 0; h.dashs++; melden(S, { a: 'nachgeladen' }); } } else h.lade = 0;
    if (l > 0.01) h.w = Math.atan2(ein.y, ein.x);
    if (ein.sprint && h.dashs > 0 && h.sprint <= 0) {
      h.dashs--; h.sprint = HELD.dashDauer; h.sicher = HELD.sicher; h.sprintw = h.w; h.hieb = 0; h.traf = 1; h.cd = 0; if (S.technik) h.gerempelt = []; melden(S, { a: 'sprint', x: h.x, y: h.y, w: h.w });
      if (hat(S, 'droehnen')) S.glocken.push({ x: h.x, y: h.y, t: 0.4, dauer: 0.4 }); if (hat(S, 'feuerspur')) h.spurT = 0;
    }
    if (ein.ruf) rufen(S, L); if (ein.kaufen) kaufen(S); if (S.g && ein.frage) G.Begegnungen.fragen(S, WERK); if (S.g && ein.gaben) { G.Begegnungen.umlegen(S, WERK); if (S.phase !== 'lauf') return; }
    if (h.fest > 0) { h.fest -= DT; if (h.sprint > 0) h.fest = 0; else { ein = { x: 0, y: 0 }; l = 0; } }   // hängt in einer Schlinge, ein Dash reißt los
    h.geht = false; const T = S.technik, A = Sw.werte(S, h.schlag), holt = h.hieb > 0 && !h.traf, steht = !!T && T.ausholen && droht(S) && l <= 0.01 && h.sprint <= 0 && !(h.liegt > 0); if (T && T.ausholen) ausholen(S, steht);
    if (h.sprint > 0) {
      h.sprint -= DT; R.schieben(S, L, h, Math.cos(h.sprintw) * HELD.dashTempo * DT, Math.sin(h.sprintw) * HELD.dashTempo * DT, HELD.r); if (T && T.dash === 'rempler') rempeln(S, L);
      if (hat(S, 'feuerspur') && (h.spurT = (h.spurT || 0) - DT) <= 0) { h.spurT = 0.045; S.felder.push({ x: h.x, y: h.y, r: 0.85, t: 2, dauer: 2, gegner: wert(S, 'feuerspur'), quelle: 'feuerspur', von: 'brand' }); }
      if (h.sprint <= 0) { h.sprint = 0; dashEnde(S, L); if (S.phase !== 'lauf') return; }
    } else if (l > 0.01) { const v = HELD.tempo * (h.hieb > 0 ? Sw.waffe(S).gang : 1) * Math.min(1, l) * DT; h.geht = true; R.schieben(S, L, h, ein.x / l * v, ein.y / l * v, HELD.r); }
    else if (holt) R.schieben(S, L, h, Math.cos(h.hiebw) * A.vor / A.holt * DT, Math.sin(h.hiebw) * A.vor / A.holt * DT, HELD.r);
    if (h.wx || h.wy) { R.schieben(S, L, h, h.wx * DT, h.wy * DT, HELD.r); h.wx *= 0.86; h.wy *= 0.86; if (Math.abs(h.wx) + Math.abs(h.wy) < 0.1) h.wx = h.wy = 0; }
    // Das Schwert schlägt von selbst zu, auch im Laufen: das nächste Ziel, bei gleicher Nähe das in Laufrichtung
    const wucht = !!T && h.kraft >= (steht ? 1 : TE.mindest);
    if (h.sprint <= 0 && h.cd <= 0 && (!steht || wucht) && !(T && h.liegt > 0)) {
      const stich = h.nach > 0, folge = h.ruhe > Sw.FENSTER ? 0 : h.folge, letzter = S.kunst.includes('zweitakt') ? 1 : 2, art = wucht ? 'wucht' : stich ? T && T.dash === 'rund' ? 'rund' : 'stich' : folge >= letzter ? 'schluss' : folge ? 'rueck' : 'hieb', B = Sw.werte(S, art), weit = (stich || wucht ? B.reich : Math.min(B.reich, SCHLAGWEIT(S))) - (wucht ? 0.5 : 0.12); let z = null, m = 1e9;
      for (const e of wach(S)) { const d = R.abstand(e, h) - e.r; if (d > weit) continue; const g = d + (l > 0.01 ? Math.abs(R.winkel(Math.atan2(e.y - h.y, e.x - h.x), h.w)) * 0.35 : 0); if (g < m) { m = g; z = e; } }
      if (z) { h.hiebw = Math.atan2(z.y - h.y, z.x - h.x); h.schlag = art; h.cd = B.takt; h.hieb = B.dauer; h.traf = 0; h.ruhe = 0; h.nach = 0; if (wucht) { h.wucht = h.kraft; h.kraft = 0; h.still = 0; } h.folge = art === 'schluss' || wucht ? 0 : stich ? Math.max(1, folge) : folge + 1; melden(S, { a: 'ausholen', x: h.x, y: h.y, w: h.hiebw, art }); if (l <= 0.01) h.w = h.hiebw; }
    }
    const C = T ? Sw.werte(S, h.schlag) : Sw.SCHLAG[h.schlag]; if (h.hieb > 0 && !h.traf && h.hieb <= C.dauer - C.holt) { h.traf = 1; schlagen(S, L); if (S.phase !== 'lauf') return; }
    for (const u of S.urnen.slice()) { const d = R.abstand(u, h); if (d < 0.6 || h.hieb > 0 && d < 1.8 && Math.abs(R.winkel(Math.atan2(u.y - h.y, u.x - h.x), h.hiebw)) < 1.25) { S.urnen.splice(S.urnen.indexOf(u), 1); melden(S, { a: 'urne', x: u.x, y: u.y }); const w = zahl(S); if (w < 0.4) { if (!S.g) drop(S, 'muenze', u.x, u.y); } else if (w < 0.52) drop(S, 'herz', u.x, u.y); } }
    for (const k of S.drops.slice()) {
      k.t += DT; const d = R.abstand(k, h); if (k.art === 'herz' && h.leben >= h.voll) continue; if ((d < 2.6 || S.stand !== 'kampf') && d > 0.05 && k.t > 0.35) { const v = 11 * DT; k.x += (h.x - k.x) / d * Math.min(v, d); k.y += (h.y - k.y) / d * Math.min(v, d); }
      if (d < 0.55 && k.t > 0.25) { S.drops.splice(S.drops.indexOf(k), 1); if (k.art === 'herz') { heilen(S, HERZ); melden(S, { a: 'heilung', x: h.x, y: h.y, wert: HERZ, kugel: true }); } else { S.muenzen += MUENZE; melden(S, { a: 'muenze', x: h.x, y: h.y }); } }
    }
  }
  const SCHLAGWEIT = S => Sw.waffe(S).schlaege.hieb.reich + (S.kunst.includes('langklinge') ? Sw.WERTE.langklinge : 0);

  // ---------- Ruf ----------
  function rufen(S, L) {
    const h = S.held, id = Gu.imPlatz(S, 'ruf'); if (!id || h.ruf < 100) return; const v = wert(S, id); h.ruf = 0; h.schon = Math.max(h.schon, 0.8); melden(S, { a: 'ruf', id, x: h.x, y: h.y });
    if (id === 'gelaeut') { for (const e of wach(S)) { treffen(S, L, e, v, { x: h.x, y: h.y, quelle: id }); if (e.panzer <= 0 || gross(e)) prallen(S, e, gross(e) ? 1 : 3, true); } return; }
    if (id === 'schwarm') { const l = wach(S).sort((a, b) => R.abstand(a, h) - R.abstand(b, h)); if (l.length) for (let i = 0; i < 10; i++) falke(S, l[i % l.length], 0.3 + i * 0.14, v, id); return; }
    S.rufen = { id, x: h.x, y: h.y, t: id === 'esse' ? 5 : 4, takt: 0, v };
  }
  function rufWirkt(S, L) {
    const q = S.rufen, h = S.held; if (!q) return; q.t -= DT; q.takt -= DT; const schlag = q.takt <= 0; if (schlag) q.takt += 0.25; if (q.id === 'esse') { q.x = h.x; q.y = h.y; }
    if (q.id === 'muehlsturm') for (const e of umkreis(S, q.x, q.y, 6)) { if (gross(e) || ARTEN[e.art].steht || e.panzer > 0) continue; const w = Math.atan2(q.y - e.y, q.x - e.x) + 0.7, d = Math.hypot(e.x - q.x, e.y - q.y); if (d > 0.7) R.schieben(S, L, e, Math.cos(w) * 4 * DT, Math.sin(w) * 4 * DT, e.r); if (schlag && hat(S, 'funkenflug')) entzuenden(e, 45); }
    if (schlag) for (const e of umkreis(S, q.x, q.y, 2.7)) treffen(S, L, e, q.v * 0.25, { x: q.x, y: q.y, quelle: q.id, still: true }); if (q.t <= 0) S.rufen = null;
  }

  // ---------- Was fliegt, brennt und nachklingt ----------
  function wirkungen(S, L) {
    const h = S.held;
    for (const e of S.gegner) {
      if (!(e.leben > 0)) continue; if (e.glut > 0) { e.glut -= DT; if (S.zeit % 30 === e.nr % 30) treffen(S, L, e, e.glutd * 0.5, { x: e.x, y: e.y, quelle: 'glut', still: true }); if (e.glut <= 0) e.glutd = 0; }
      if (e.klang > 0 && e.leben > 0) { e.klang -= DT; if (e.klang <= 0) { const v = e.klangd, k = hat(S, 'weckruf'); melden(S, { a: 'nachklang', x: e.x, y: e.y }); const l = hat(S, 'schmiedeglocke') ? umkreis(S, e.x, e.y, 1.8) : [e]; for (const g of l) treffen(S, L, g, v, { x: h.x, y: h.y, quelle: 'nachklang', sicherKrit: k }); } }
    }
    for (const f of S.felder) {
      f.t -= DT; if (f.gegner) for (const e of umkreis(S, f.x, f.y, f.r)) { e.brennt = e.brennt || {}; if ((e.brennt[f.quelle] || 0) > S.zeit) continue; e.brennt[f.quelle] = S.zeit + 24; treffen(S, L, e, f.gegner * 0.4, { x: f.x, y: f.y, quelle: f.quelle, still: true }); }
      if (f.held && Math.hypot(h.x - f.x, h.y - f.y) < f.r) heldTreffen(S, L, f.held, 'feuer', null, 'feuer'); if (S.phase !== 'lauf') return;
    } S.felder = S.felder.filter(f => f.t > 0);
    for (const q of S.falken) { const z = S.gegner.find(e => e.nr === q.ziel && e.leben > 0); if (z) { q.x = z.x; q.y = z.y; } q.t -= DT; if (q.t > 0) continue; const n = z || wach(S).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; if (!n || !da(n)) { q.mal = 0; continue; } melden(S, { a: 'falke', x: n.x, y: n.y }); treffen(S, L, n, q.schaden, { x: n.x - 1, y: n.y - 1, quelle: q.quelle, stoss: 1 }); if (--q.mal > 0) { q.t = q.dauer = 0.3; q.ziel = n.nr; } }
    S.falken = S.falken.filter(q => q.t > 0 && q.mal > 0);
    for (const q of S.glocken) { q.t -= DT; if (q.t <= 0) { melden(S, { a: 'klang', x: q.x, y: q.y, r: 2.1, glocke: true }); for (const e of umkreis(S, q.x, q.y, 2.1)) if (treffen(S, L, e, wert(S, 'droehnen'), { x: q.x, y: q.y, quelle: 'droehnen' }) && !gross(e) && !(e.panzer > 0) && e.leben > 0) prallen(S, e, 0.7, true); } } S.glocken = S.glocken.filter(q => q.t > 0);
    for (const s of S.schuesse) {
      if (s.t <= 0) continue; s.t -= DT; s.x += Math.cos(s.w) * s.v * DT; s.y += Math.sin(s.w) * s.v * DT; if (Lv.an(S, L, s.x, s.y) === Lv.HOHES) { s.t = 0; melden(S, { a: 'splittert', x: s.x, y: s.y, eigen: !!s.eigen }); continue; }
      if (!s.eigen) { if (Math.hypot(h.x - s.x, h.y - s.y) < HELD.r + 0.13 && heldTreffen(S, L, s.schaden, 'schuss', s, s.art)) s.t = 0; if (S.phase !== 'lauf') return; continue; }
      const breit = s.art === 'boee' ? 0.9 : 0.55; for (const e of wach(S)) if (!s.traf.includes(e.nr) && Math.hypot(e.x - s.x, e.y - s.y) < e.r + breit) { s.traf.push(e.nr); if (treffen(S, L, e, s.schaden, { x: s.x - Math.cos(s.w), y: s.y - Math.sin(s.w), quelle: s.art === 'boee' ? 'boee' : 'klingenwelle' }) && s.art === 'boee') wehen(S, L, e, s.x - Math.cos(s.w) * 2, s.y - Math.sin(s.w) * 2, 15, s.schaden / 2); }
    } S.schuesse = S.schuesse.filter(s => s.t > 0);
    for (const f of S.fallen) { f.t += DT; if (f.t < f.dauer) continue; melden(S, { a: 'einschlag', x: f.x, y: f.y, r: f.r, art: f.art }); if (Math.hypot(h.x - f.x, h.y - f.y) < f.r + 0.1) heldTreffen(S, L, f.schaden, 'nah', null, f.art); if (S.phase !== 'lauf') return; for (const q of S.faesser) if (Math.hypot(q.x - f.x, q.y - f.y) < f.r + 0.3) zuenden(S, q); if (f.art === 'schlinge' && S.g) S.schlingen.push({ x: f.x, y: f.y, t: 0 }); if (f.feuer) S.felder.push({ x: f.x, y: f.y, r: f.r * 0.9, t: f.feuer, dauer: f.feuer, gegner: 24, held: 8, quelle: 'topf' }); } S.fallen = S.fallen.filter(f => f.t < f.dauer);
    for (const q of S.ringe) { q.r += q.v * DT; const d = Math.hypot(h.x - q.x, h.y - q.y); if (!q.traf && q.r > 0.4 && Math.abs(d - q.r) < 0.3 && h.sicher <= 0) { if (heldTreffen(S, L, q.schaden, 'nah', null, 'ring')) q.traf = 1; if (S.phase !== 'lauf') return; } } S.ringe = S.ringe.filter(q => q.r < q.bis);
    for (const f of S.faesser.slice()) {
      if (!(f.t > 0)) continue; f.t -= DT; if (f.t > 0) continue; S.faesser.splice(S.faesser.indexOf(f), 1); melden(S, { a: 'explosion', x: f.x, y: f.y, r: 2.4, von: 'fass' });
      for (const e of umkreis(S, f.x, f.y, 2.4)) treffen(S, L, e, PLATZT, { x: f.x, y: f.y, quelle: 'fass', stoss: 9 }); if (Math.hypot(h.x - f.x, h.y - f.y) < 2.4) heldTreffen(S, L, 12, 'nah', null, 'fass'); if (S.phase !== 'lauf') return; for (const q of S.faesser) if (Math.hypot(q.x - f.x, q.y - f.y) < 2.8) zuenden(S, q, 0.25);
    }
  }

  // ---------- Belohnungen ----------
  const oeffnen = S => { S.lohn = null; S.stand = 'offen'; S.zu = 'hinten'; melden(S, { a: 'tor' }); };
  function geben(S, art, edel) {
    const [a, wer] = art.split(':'), h = S.held; let karten = null, w = null;
    if (a === 'gunst') { karten = Gu.ziehen(S, wer, edel); w = { art: 'gunst', von: wer, karten }; } if (a === 'brot') { karten = Gu.brot(S); w = { art: 'brot', karten }; }
    if (a === 'stein') { const l = Object.keys(Sw.KUNST).filter(k => !S.kunst.includes(k)); karten = []; while (l.length && karten.length < 3) karten.push({ id: l.splice(Math.floor(zahl(S) * l.length), 1)[0] }); w = { art: 'stein', karten }; }
    if (karten && karten.length) { S.wahl = w; S.phase = 'wahl'; melden(S, { a: 'wahl', art: a, von: wer }); return; }
    if (a === 'herz') { h.voll += 25; heilen(S, 25); melden(S, { a: 'heilung', x: h.x, y: h.y, wert: 25 }); } else if (a === 'trank') { heilen(S, 40); melden(S, { a: 'heilung', x: h.x, y: h.y, wert: 40 }); } else { S.muenzen += 60; melden(S, { a: 'beutel', x: h.x, y: h.y }); }
  }
  function waehlen(S, i) { if (S.g) return S.phase === 'wahl' && G.Begegnungen.waehlen(S, i);
    if (S.phase !== 'wahl' || !S.wahl.karten[i]) return false; const k = S.wahl.karten[i]; if (S.wahl.art === 'stein') S.kunst.push(k.id); else Gu.nehmen(S, k);
    if (k.id === 'haertung') S.hart = 1; if (k.id === 'fluegel') S.held.dashs++; S.phase = 'lauf'; S.wahl = null; S.held.schon = Math.max(S.held.schon, 0.6); if (S.stand === 'lohn') oeffnen(S); return true;
  }
  // Ware, vor der du gerade stehst
  const ware = S => S.laden.find(w => !w.weg && R.abstand(w, S.held) < 1.1) || null;
  function kaufen(S) { const w = ware(S); if (!w || S.muenzen < w.preis) return; S.muenzen -= w.preis; w.weg = true; melden(S, { a: 'gekauft', art: w.art, x: w.x, y: w.y }); geben(S, w.art, false); }

  // ---------- Ablauf ----------
  function ablauf(S, L) {
    const h = S.held; if (S.g) { G.Geschichte.ablauf(S, L, WERK); return; } if (S.uebung) { G.Uebung.ablauf(S, L, WERK); return; }
    if (S.stand === 'kampf') {
      if (S.warten > 0) { S.warten -= DT; if (S.warten > 0) return; if (S.ort.art !== 'kampf') { setzen(S, S.ort.art === 'mini' ? 'zoellner' : 'dornfels', L.gross.x, L.gross.y); melden(S, { a: 'boss', art: S.gegner[0].art }); } else truppe(S, L, S.wellen[S.welle++]); return; }
      if (S.welle < S.wellen.length) { if (S.gegner.length <= 1) { melden(S, { a: 'welle' }); truppe(S, L, S.wellen[S.welle++]); } return; }
      if (S.gegner.length) return; if (S.ort.art === 'boss') { enden(S, true); return; }
      for (const k of ['schuesse', 'fallen', 'marken', 'ringe', 'felder']) S[k] = []; S.muenzen += S.ort.haupt ? 25 : 10; S.stand = 'lohn'; S.lohn = { art: S.ort.lohn, x: L.auf.x, y: L.auf.y, t: 0 }; melden(S, { a: 'geschafft' }); return;
    }
    if (S.lohn) { S.lohn.t += DT; if (S.lohn.t > 0.6 && R.abstand(S.lohn, h) < 0.95) { const l = S.lohn; melden(S, { a: 'lohn', art: l.art, x: l.x, y: l.y }); geben(S, l.art, S.ort.haupt); if (S.phase === 'lauf') oeffnen(S); } return; }
    if (S.brunnen && S.brunnen.voll && R.abstand(S.brunnen, h) < 1 && h.leben < h.voll) { S.brunnen.voll = false; const n = Math.round(h.voll * 0.45); heilen(S, n); melden(S, { a: 'heilung', x: h.x, y: h.y, wert: n, brunnen: true }); }
    if (S.stand === 'offen') { const i = Lv.ausgang(L, h); if (i != null && i >= 0) { S.ziel = i; S.phase = 'wechsel'; melden(S, { a: 'weiter' }); } }
  }
  // Was geschichte.js vom Kampf braucht
  const WERK = { melden, raeumen, truppe, treffen, prallen, heldTreffen, heilen, wach, vorrat, setzen };
  const K = { heldTreffen, melden, schuss, helfer, fallen, prallen, stossen, schild, brechen };
  // ein: { x, y, sprint, ruf, kaufen }. Gibt die Ereignisse des Schritts zurück
  function schritt(S, ein) {
    meldungen = []; if (S.phase !== 'lauf') return meldungen; const L = Lv.von(S); S.zeit++;
    held(S, L, ein); if (S.phase !== 'lauf') return meldungen; rufWirkt(S, L);
    for (const e of S.gegner.slice()) {
      if (!(e.leben > 0)) continue; if (e.blitz > 0) e.blitz -= DT; KI.denken(S, L, e, K); if (S.phase !== 'lauf') return meldungen;
      if (e.sx || e.sy) {
        const v = Math.hypot(e.sx, e.sy), b = R.schieben(S, L, e, e.sx * DT, e.sy * DT, e.r); let an = b >= 0, wen = null; const T = S.technik && S.technik.stossen; if (e.wind && v > 4 && !an) { wen = S.gegner.find(g => g !== e && da(g) && R.abstand(g, e) < g.r + e.r + 0.05 && (!T || Math.hypot(g.sx, g.sy) < 4 && (g.x - e.x) * e.sx + (g.y - e.y) * e.sy > 0)); an = !!wen; }
        if (e.wind && v > 4 && an) { const w = e.wind; e.wind = 0; melden(S, { a: 'anprall', x: e.x, y: e.y }); treffen(S, L, e, w, { x: e.x, y: e.y, quelle: 'anprall' }); if (e.leben > 0 && (hat(S, 'prallschlag') || fund(S, 'kaefer') || T)) { const lag = e.liegt; prallen(S, e, TE.benommen, true); if (lag) e.liegt = lag; }   // wer umgeworfen wurde, bleibt liegen
          // Mit der Technik trifft es auch den, gegen den er fliegt
          if (T && wen && da(wen)) { treffen(S, L, wen, w, { x: e.x, y: e.y, quelle: 'anprall' }); if (wen.leben > 0 && !gross(wen) && !(wen.panzer > 0)) prallen(S, wen, TE.benommen, true); } }
        e.sx *= 0.86; e.sy *= 0.86; if (Math.abs(e.sx) + Math.abs(e.sy) < 0.05) e.sx = e.sy = e.wind = 0;
      }
    }
    // Gegner drängen sich nicht übereinander und nicht in den Helden
    const l = wach(S), h = S.held; for (let i = 0; i < l.length; i++) {
      const a = l[i], ga = gross(a) || ARTEN[a.art].steht ? 0.05 : 1; for (let j = i + 1; j < l.length; j++) { const b = l[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, n = a.r + b.r - d; if (n <= 0) continue; const gb = gross(b) || ARTEN[b.art].steht ? 0.05 : 1, k = n * 0.35 / (ga + gb); R.schieben(S, L, a, -dx / d * k * ga, -dy / d * k * ga, a.r); R.schieben(S, L, b, dx / d * k * gb, dy / d * k * gb, b.r); }
      if (h.sprint > 0) continue; const dx = h.x - a.x, dy = h.y - a.y, d = Math.hypot(dx, dy) || 0.01, n = a.r + HELD.r - d; if (n > 0) { const fest = ga < 1; R.schieben(S, L, fest ? h : a, (fest ? 1 : -1) * dx / d * n * 0.5, (fest ? 1 : -1) * dy / d * n * 0.5, fest ? HELD.r : a.r); }
    }
    wirkungen(S, L); for (const m of S.marken) m.t += DT; if (S.phase !== 'lauf') return meldungen;
    S.gegner = S.gegner.filter(e => e.leben > 0); ablauf(S, L); return meldungen;
  }
  G.Kampf = { SCHRITTE, DT, HELD, KRIT, PLATZT, WERK, leer, neu, schritt, waehlen, wechseln, ware, vorrat, setzen, treffen, geben };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
