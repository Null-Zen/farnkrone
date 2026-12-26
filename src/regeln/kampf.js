// Der Lauf durch einen Friedhof: ein Schritt ist 1/60 Sekunde. Der Zustand S ist reines JSON.
(function (G) {
  'use strict';
  const { zahl, zwischen, waehle } = G.Zufall, R = G.Raum, Lv = G.Level, Zb = G.Zauber, KI = G.KI.gegner, ARTEN = KI.ARTEN;
  const SCHRITTE = 60, DT = 1 / SCHRITTE, KUERZEL = { k: 'klinge', s: 'schuetze', d: 'schild' };
  const HELD = { r: 0.34, tempo: 4.1, leben: 100, takt: 0.52, reich: 1.9, halb: 1.25, schaden: 13, sprintDauer: 0.18, sprintTempo: 18, sicher: 0.3, sprintTakt: 3, schon: 0.5 };
  let meldungen = [];
  const melden = (S, e) => { meldungen.push(e); };

  // saat bestimmt den Friedhof, wuerfel den Verlauf
  function neu(saat, nacht, wuerfel = saat) {
    const L = Lv.holen(saat), n = Lv.NAECHTE[nacht];
    return { saat, zufall: wuerfel ^ 0x5bd1e995, nacht, zeit: 0, phase: 'lauf', wahl: null, anlass: null, neuerZauber: null, warten: 0, nr: 1, zu: null, truemmer: [], ergebnis: null,
      held: { x: L.start.x, y: L.start.y, w: 0, leben: HELD.leben, voll: HELD.leben, cd: 0, hieb: 0, hiebw: 0, traf: 1, sprint: 0, sprintw: 0, sprintcd: 0, sicher: 0, knapp: 0, schon: 0, geht: false, kraft: 1, sprintTakt: HELD.sprintTakt, vergeltung: 0 },
      zauber: [], gegner: [], schuesse: [], marken: [], steine: [], felder: [], schilde: [], kugeln: [], urnen: L.urnen.map(u => ({ x: u.x, y: u.y })), truhe: null,
      gruppen: ['eins', 'zwei', 'neben', 'mini', 'drei', 'boss'].map(raum => ({ raum, stand: 'wartet', welle: 0, wellen: raum === 'boss' ? ['W'] : raum === 'mini' ? ['R' + n.mini[0]] : n[raum] })),
      bilanz: { besiegt: 0, knapp: 0, treffer: 0, schaden: {} } };
  }

  // ---------- Gegner setzen ----------
  function setzen(S, art, x, y, gruppe) { const A = ARTEN[art]; const e = { nr: S.nr++, art, x, y, w: Math.atan2(S.held.y - y, S.held.x - x), r: A.r, leben: A.leben, voll: A.leben, tempo: A.tempo, schaden: A.schaden, zu: art === 'waechter' ? 'erwacht' : 'steigt', t: art === 'waechter' ? 1.6 : 0.9, cd: 1, offen: 0, bann: 0, traege: 1, sx: 0, sy: 0, blitz: 0, gruppe, geht: false }; S.gegner.push(e); melden(S, { a: 'steigt', x, y, art }); return e; }
  function platz(S, L, r, fern) {
    let best = null, m = -1e9; const h = S.held;
    for (let i = 0; i < 18; i++) { const x = r.x + 1 + zahl(S) * (r.b - 2), y = r.y + 1 + zahl(S) * (r.h - 2), d = Math.hypot(x - h.x, y - h.y); if (Lv.zelle(S, L, Math.floor(x), Math.floor(y)) || d < 3) continue; const enge = S.gegner.reduce((s, g) => s + (Math.hypot(g.x - x, g.y - y) < 1.3 ? 3 : 0), 0), g = -Math.abs(d - fern) - enge; if (g > m) { m = g; best = [x, y]; } }
    return best || [r.x + r.b / 2, r.y + r.h / 2];
  }
  function welle(S, L, g) {
    const r = Lv.raum(L, g.raum);
    for (const c of g.wellen[g.welle]) {
      if (c === 'W') { setzen(S, 'waechter', r.x + r.b - 6, r.y + r.h / 2, g.raum); melden(S, { a: 'boss' }); }
      else if (c === 'R') { setzen(S, 'ritter', r.x + r.b - 6, r.y + r.h / 2, g.raum); melden(S, { a: 'ritter' }); }
      else { const art = KUERZEL[c], [x, y] = platz(S, L, r, art === 'schuetze' ? 6.5 : 4.5); setzen(S, art, x, y, g.raum); }
    }
    g.welle++;
  }
  function helfer(S, L, n) { const g = S.gruppen.find(q => q.stand === 'laeuft'), r = Lv.raum(L, g ? g.raum : 'boss'); for (let i = 0; i < n; i++) { const art = KUERZEL[Lv.NAECHTE[S.nacht].helfer], [x, y] = platz(S, L, r, 5.5); setzen(S, art, x, y, r.art); } }

  // ---------- Schaden ----------
  const deckung = (e, x, y) => e.art === 'schild' && !(e.offen > 0) && !(e.bann > 0) && Math.abs(R.winkel(Math.atan2(y - e.y, x - e.x), e.w)) < 1.1;
  // von: {x, y, quelle, durch: ignoriert Schilde, stoss}
  function treffen(S, e, schaden, von) {
    if (e.zu === 'steigt' || e.zu === 'erwacht' || e.leben <= 0) return false;
    const gedeckt = !von.durch && deckung(e, von.x, von.y); if (gedeckt) schaden *= 0.25; if (e.art === 'waechter' && e.zu === 'benommen') schaden *= 2;
    const wirklich = Math.min(e.leben, schaden); e.leben -= schaden; S.bilanz.schaden[von.quelle] = (S.bilanz.schaden[von.quelle] || 0) + wirklich; e.blitz = 0.1;
    if (von.stoss && !ARTEN[e.art].gross) { const w = Math.atan2(e.y - von.y, e.x - von.x), k = von.stoss * (gedeckt ? 0.4 : 1); e.sx += Math.cos(w) * k; e.sy += Math.sin(w) * k; }
    melden(S, { a: gedeckt ? 'gedeckt' : 'treffer', x: e.x, y: e.y, w: Math.atan2(e.y - von.y, e.x - von.x), stark: schaden > 30, wert: Math.round(schaden) });
    if (e.leben <= 0) sterben(S, e); return true;
  }
  function kugeln(S, x, y, n) { for (let i = 0; i < n; i++) S.kugeln.push({ x: x + zwischen(S, -0.5, 0.5), y: y + zwischen(S, -0.4, 0.4), t: 0 }); }
  function sterben(S, e) {
    KI.weg(S, e); S.bilanz.besiegt++; melden(S, { a: 'tod', x: e.x, y: e.y, art: e.art, w: e.w });
    if (e.art === 'waechter') { S.gegner = S.gegner.filter(g => g === e); S.schuesse = []; S.steine = []; S.marken = []; } else if (e.art === 'ritter') kugeln(S, e.x, e.y, 4); else if (zahl(S) < (e.art === 'schild' ? 0.3 : 0.16)) kugeln(S, e.x, e.y, 1);
  }
  // art: nah | schuss. Gibt zurück, ob der Angriff verbraucht ist.
  function heldTreffen(S, L, schaden, art, quelle) {
    const h = S.held; if (S.phase !== 'lauf') return false;
    if (h.sicher > 0) { if (!h.knapp) { h.knapp = 1; h.sprintcd = Math.max(0, h.sprintcd - 1.5); S.bilanz.knapp++; melden(S, { a: 'knapp', x: h.x, y: h.y }); } return false; }
    if (h.schon > 0) return art === 'schuss';
    const z = S.zauber.find(q => q.id === 'aura'), w = z && Zb.werte(z);
    if (z && z.cd <= 0) {
      z.cd = w.takt; if (w.vergeltung) h.vergeltung = w.vergeltung; melden(S, { a: 'aura', x: h.x, y: h.y, r: w.radius });
      for (const e of S.gegner.slice()) if (R.abstand(e, h) < w.radius + e.r) treffen(S, e, w.schaden, { x: h.x, y: h.y, quelle: 'aura', stoss: w.stoss, durch: true });
      if (art === 'schuss') { for (const s of S.schuesse) if (!s.eigen && Math.hypot(s.x - h.x, s.y - h.y) < w.radius + 0.6) s.t = 0; if (w.spiegel && quelle) S.schuesse.push({ x: h.x, y: h.y, w: Math.atan2(quelle.y - h.y, quelle.x - h.x), v: 14, t: 1.2, schaden: w.spiegel * (1 + 0.35 * (z.rang - 1)), art: 'licht', eigen: true }); return true; }
      schaden *= 0.8;
    }
    h.leben -= schaden; h.schon = HELD.schon; S.bilanz.treffer++; melden(S, { a: 'verletzt', x: h.x, y: h.y, wert: Math.round(schaden) });
    if (h.leben <= 0) { h.leben = 0; enden(S, false); } return true;
  }
  function schuss(S, x, y, w, v, schaden, art, von) { S.schuesse.push({ x, y, w, v, t: 1.8, schaden, art, von }); melden(S, { a: 'schuss', x, y, art }); }
  function enden(S, sieg) { S.phase = 'ende'; S.ergebnis = { sieg, zeit: S.zeit / SCHRITTE }; S.marken = []; melden(S, { a: 'ende', sieg }); }

  // ---------- Held ----------
  function held(S, L, ein) {
    const h = S.held, l = Math.hypot(ein.x, ein.y); for (const k of ['cd', 'sprintcd', 'sicher', 'schon', 'hieb']) h[k] = Math.max(0, h[k] - DT);
    if (l > 0.01) h.w = Math.atan2(ein.y, ein.x);
    if (ein.sprint && h.sprintcd <= 0 && h.sprint <= 0) { h.sprint = HELD.sprintDauer; h.sicher = HELD.sicher; h.sprintw = h.w; h.sprintcd = h.sprintTakt; h.knapp = 0; h.hieb = 0; melden(S, { a: 'sprint', x: h.x, y: h.y, w: h.w }); }
    h.geht = false;
    if (h.sprint > 0) { h.sprint -= DT; R.schieben(S, L, h, Math.cos(h.sprintw) * HELD.sprintTempo * DT, Math.sin(h.sprintw) * HELD.sprintTempo * DT, HELD.r); }
    else if (l > 0.01) { h.geht = true; R.schieben(S, L, h, ein.x / l * HELD.tempo * DT, ein.y / l * HELD.tempo * DT, HELD.r); }
    // Schwert: schlägt von selbst zu, auch im Laufen
    if (h.sprint <= 0 && h.cd <= 0) { let z = null, m = HELD.reich - 0.1; for (const e of S.gegner) { if (e.zu === 'steigt' || e.zu === 'erwacht') continue; const d = R.abstand(e, h) - e.r; if (d < m) { m = d; z = e; } } if (z) { h.cd = HELD.takt; h.hieb = 0.3; h.traf = 0; h.hiebw = Math.atan2(z.y - h.y, z.x - h.x); melden(S, { a: 'schwert', x: h.x, y: h.y, w: h.hiebw, stark: h.vergeltung > 0 }); } }
    if (!h.traf && h.hieb <= 0.2 && h.hieb > 0) {
      h.traf = 1; const k = h.vergeltung || 1; let n = 0;
      for (const e of S.gegner.slice()) { const d = R.abstand(e, h) - e.r, w = Math.atan2(e.y - h.y, e.x - h.x); if (d < HELD.reich && (Math.abs(R.winkel(w, h.hiebw)) < HELD.halb || d < 0.4) && treffen(S, e, HELD.schaden * h.kraft * k, { x: h.x, y: h.y, quelle: 'schwert', stoss: 2.2 })) n++; }
      if (n) h.vergeltung = 0;
    }
    for (const u of S.urnen.slice()) { const d = R.abstand(u, h); if (d < 0.6 || h.hieb > 0 && d < 1.7 && Math.abs(R.winkel(Math.atan2(u.y - h.y, u.x - h.x), h.hiebw)) < HELD.halb) { S.urnen.splice(S.urnen.indexOf(u), 1); melden(S, { a: 'urne', x: u.x, y: u.y }); if (zahl(S) < 0.6) kugeln(S, u.x, u.y, 1); } }
    for (const k of S.kugeln.slice()) { k.t += DT; const d = R.abstand(k, h); if (d < 2.2 && d > 0.05 && k.t > 0.3 && h.leben < h.voll) { const v = 7 * DT; k.x += (h.x - k.x) / d * Math.min(v, d); k.y += (h.y - k.y) / d * Math.min(v, d); } if (d < 0.55 && h.leben < h.voll) { S.kugeln.splice(S.kugeln.indexOf(k), 1); heilen(S, 13); melden(S, { a: 'heilung', x: h.x, y: h.y }); } }
    if (S.truhe && !S.truhe.offen && R.abstand(S.truhe, h) < 1.1) { S.truhe.offen = true; S.warten = 0.7; S.anlass = 'truhe'; melden(S, { a: 'truhe', x: S.truhe.x, y: S.truhe.y }); }
  }
  const heilen = (S, n) => { S.held.leben = Math.min(S.held.voll, S.held.leben + n); };

  // ---------- Zauber ----------
  const wach = S => S.gegner.filter(e => e.zu !== 'steigt' && e.zu !== 'erwacht' && e.leben > 0);
  const WIRKEN = {
    schildwurf(S, L, z, w, h, da) { const nah = da.filter(e => R.abstand(e, h) < w.reich && R.sieht(S, L, h, e)).sort((a, b) => (a.art === 'schuetze' ? 0 : 20) + R.abstand(a, h) - (b.art === 'schuetze' ? 0 : 20) - R.abstand(b, h)); if (!nah.length) return false; S.schilde.push({ x: h.x, y: h.y, ziel: nah[0].nr, rest: w.spruenge, traf: [], schaden: w.schaden, jagd: w.jagd, bann: w.bann || 0, tempo: w.tempo, t: 3 }); melden(S, { a: 'schildwurf', x: h.x, y: h.y }); return true; },
    boden(S, L, z, w, h, da) { if (!da.some(e => R.abstand(e, h) < 3.6)) return false; S.felder.push({ x: h.x, y: h.y, r: w.radius, t: w.dauer, dauer: w.dauer, takt: 0, schaden: w.schaden, langsam: w.langsam || 0, heilt: w.heilt || 0 }); melden(S, { a: 'boden', x: h.x, y: h.y, r: w.radius }); return true; },
    lanze(S, L, z, w, h, da) {
      const nah = da.filter(e => R.abstand(e, h) < w.laenge && (w.durchSaeulen || R.sieht(S, L, h, e))); if (!nah.length) return false;
      const reihe = a => { const l = w.durchSaeulen ? w.laenge : R.strecke(S, L, h.x, h.y, a, w.laenge); return da.filter(e => { const dx = e.x - h.x, dy = e.y - h.y, v = dx * Math.cos(a) + dy * Math.sin(a), q = Math.abs(dy * Math.cos(a) - dx * Math.sin(a)); return v > -0.3 && v < l + e.r && q < w.breite / 2 + e.r; }).sort((p, q) => R.abstand(p, h) - R.abstand(q, h)); };
      let best = null; for (const e of nah) { const a = Math.atan2(e.y - h.y, e.x - h.x), g = reihe(a), p = g.length + g.filter(q => q.art === 'schild').length * 0.5; if (!best || p > best.p) best = { a, g, p }; }
      let l = w.durchSaeulen ? w.laenge : R.strecke(S, L, h.x, h.y, best.a, w.laenge), g = best.g;
      if (w.bruch && g.length) { const e = g[0]; l = R.abstand(e, h); melden(S, { a: 'bruch', x: e.x, y: e.y, r: w.bruch }); g = da.filter(q => R.abstand(q, e) < w.bruch + q.r); }
      melden(S, { a: 'lanze', x: h.x, y: h.y, w: best.a, l, breit: w.breite });
      for (const e of g) { if (e.art === 'schild') e.offen = Math.max(e.offen, 1.6); treffen(S, e, w.schaden * (e.art === 'schild' ? w.bricht : 1), { x: h.x, y: h.y, quelle: 'lanze', durch: true, stoss: 2 }); } return true;
    },
    aura() { return false; }   // wirkt erst, wenn dich etwas trifft
  };
  function zauber(S, L) { const da = wach(S); for (const z of S.zauber) { if (z.cd > 0) { z.cd -= DT; if (z.cd <= 0 && z.id === 'aura') melden(S, { a: 'aurabereit' }); continue; } if (z.id === 'aura' || !da.length) continue; const w = Zb.werte(z); z.cd = WIRKEN[z.id](S, L, z, w, S.held, da) ? w.takt : 0.15; } }
  function wirkungen(S, L) {
    const h = S.held; for (const e of S.gegner) e.traege = 1;
    for (const f of S.felder) { f.t -= DT; f.takt -= DT; const schlag = f.takt <= 0; if (schlag) f.takt += 0.4; for (const e of wach(S)) if (Math.hypot(e.x - f.x, (e.y - f.y)) < f.r + e.r * 0.5) { if (f.langsam) e.traege = f.langsam; if (schlag) treffen(S, e, f.schaden, { x: f.x, y: f.y, quelle: 'boden', durch: true }); } if (f.heilt && Math.hypot(h.x - f.x, h.y - f.y) < f.r) heilen(S, f.heilt * DT); }
    S.felder = S.felder.filter(f => f.t > 0);
    for (const s of S.schilde) {
      s.t -= DT; let z = S.gegner.find(e => e.nr === s.ziel && e.leben > 0); const naechster = () => { const n = wach(S).filter(e => !s.traf.includes(e.nr) && Math.hypot(e.x - s.x, e.y - s.y) < 4.5).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; s.ziel = n ? n.nr : 0; return n; };
      if (!z) z = naechster(); if (!z) { s.t = 0; continue; }
      const dx = z.x - s.x, dy = z.y - s.y, d = Math.hypot(dx, dy), v = s.tempo * DT; if (d > v + z.r) { s.x += dx / d * v; s.y += dy / d * v; continue; }
      const vx = s.x, vy = s.y; s.x = z.x; s.y = z.y; s.traf.push(z.nr); treffen(S, z, s.schaden * (z.art === 'schuetze' || ARTEN[z.art].gross ? s.jagd : 1), { x: vx, y: vy, quelle: 'schildwurf', stoss: 2 }); if (s.bann && !ARTEN[z.art].gross && z.leben > 0) z.bann = s.bann; if (s.rest-- <= 0 || !naechster()) s.t = 0;
    }
    S.schilde = S.schilde.filter(s => s.t > 0);
    for (const s of S.schuesse) {
      if (s.t <= 0) continue;   // von der Aura schon abgefangen
      s.t -= DT; s.x += Math.cos(s.w) * s.v * DT; s.y += Math.sin(s.w) * s.v * DT; if (Lv.zelle(S, L, Math.floor(s.x), Math.floor(s.y)) === Lv.HOHES) { s.t = 0; melden(S, { a: 'splittert', x: s.x, y: s.y }); continue; }
      if (s.eigen) { const e = wach(S).find(q => Math.hypot(q.x - s.x, q.y - s.y) < q.r + 0.25); if (e) { treffen(S, e, s.schaden, { x: s.x - Math.cos(s.w), y: s.y - Math.sin(s.w), quelle: 'aura', stoss: 2 }); s.t = 0; } }
      else if (Math.hypot(h.x - s.x, h.y - s.y) < HELD.r + 0.14 && heldTreffen(S, L, s.schaden, 'schuss', S.gegner.find(e => e.nr === s.von))) s.t = 0;
    }
    S.schuesse = S.schuesse.filter(s => s.t > 0);
    for (const s of S.steine) { s.t -= DT; if (s.t <= 0) { melden(S, { a: 'einschlag', x: s.x, y: s.y, r: s.r }); if (Math.hypot(h.x - s.x, h.y - s.y) < s.r + 0.1) heldTreffen(S, L, s.schaden, 'nah', null); } }
    S.steine = S.steine.filter(s => s.t > 0);
  }

  // ---------- Karten ----------
  // anlass: gruppe | mini | truhe
  function ziehen(S, anlass) {
    const hat = id => S.zauber.find(z => z.id === id);
    if (anlass === 'mini') { const l = S.zauber.filter(z => !z.evo); while (l.length > 2) l.splice(Math.floor(zahl(S) * l.length), 1); if (l.length) return l.flatMap(z => ['evo:' + z.id + ':a', 'evo:' + z.id + ':b']); }
    const neue = Zb.LISTE.filter(id => !hat(id)).map(id => 'neu:' + id), raenge = S.zauber.filter(z => z.rang < Zb.HOECHST).map(z => 'rang:' + z.id), passiv = Object.keys(Zb.PASSIV).map(p => 'passiv:' + p), aus = [];
    const nimm = l => { const f = l.filter(k => !aus.includes(k)); if (f.length) aus.push(waehle(S, f)); };
    const stark = [...neue, ...raenge].filter(k => Zb.STARK[S.nacht].includes(k.split(':')[1])); nimm(stark);   // eine Karte hilft immer gegen diese Gegner
    if (!S.zauber.length) { nimm(neue); nimm(neue); } else { nimm(zahl(S) < 0.65 && neue.length ? neue : raenge.length ? raenge : passiv); nimm(passiv); }
    while (aus.length < 3) nimm([...neue, ...raenge, ...passiv]);
    for (let i = aus.length - 1; i > 0; i--) { const j = Math.floor(zahl(S) * (i + 1)); [aus[i], aus[j]] = [aus[j], aus[i]]; } return aus;
  }
  const fertig = S => { S.phase = 'lauf'; S.wahl = null; S.neuerZauber = null; S.held.schon = Math.max(S.held.schon, 0.8); };
  function waehlen(S, i) {
    if (S.phase === 'tausch') {   // alle Plätze voll: Der neue Zauber übernimmt Rang und Entwicklung des alten
      if (i < 0) { S.phase = 'karten'; S.neuerZauber = null; return true; } const alt = S.zauber[i]; if (!alt) return false; const id = S.neuerZauber; S.zauber[i] = { id, rang: alt.rang, evo: null, cd: 0.5 };
      if (alt.evo) { S.phase = 'karten'; S.neuerZauber = null; S.wahl = ['evo:' + id + ':a', 'evo:' + id + ':b']; } else fertig(S); return true;
    }
    if (S.phase !== 'karten' || !S.wahl || !S.wahl[i]) return false;
    const [art, id, evo] = S.wahl[i].split(':'), z = S.zauber.find(q => q.id === id), h = S.held;
    if (art === 'neu') { if (S.zauber.length >= Zb.PLAETZE) { S.phase = 'tausch'; S.neuerZauber = id; return true; } S.zauber.push({ id, rang: 1, evo: null, cd: 0.5 }); }
    if (art === 'rang') z.rang++; if (art === 'evo') { z.evo = evo; z.cd = Math.min(z.cd, 0.5); }
    if (art === 'passiv') { if (id === 'klinge') h.kraft *= 1.3; if (id === 'leben') { h.voll += 20; heilen(S, 45); } if (id === 'sprint') h.sprintTakt = Math.max(1.2, h.sprintTakt - 0.5); }
    fertig(S); return true;
  }

  // ---------- Ablauf ----------
  function gruppen(S, L) {
    const h = S.held;
    for (const g of S.gruppen) {
      const r = Lv.raum(L, g.raum);
      if (g.stand === 'wartet' && h.x > r.x + 2.2 && h.x < r.x + r.b - 1.5 && h.y > r.y + 1 && h.y < r.y + r.h - 1 && !S.warten) { g.stand = 'laeuft'; if (L.tore[g.raum]) { S.zu = g.raum; melden(S, { a: 'tor' }); } welle(S, L, g); }
      if (g.stand !== 'laeuft') continue; const da = S.gegner.filter(e => e.gruppe === g.raum).length;
      if (g.welle < g.wellen.length) { if (da <= 2) welle(S, L, g); continue; }
      if (da) continue; g.stand = 'besiegt'; if (S.zu === g.raum) S.zu = null; melden(S, { a: 'geschafft', raum: g.raum });
      if (g.raum === 'boss') { enden(S, true); return; }
      if (g.raum === 'neben') { S.truhe = { x: r.x + r.b / 2, y: r.y + r.h / 2, offen: false }; melden(S, { a: 'truheda' }); } else { S.warten = 0.9; S.anlass = g.raum === 'mini' ? 'mini' : 'gruppe'; }
    }
    if (S.warten > 0) { S.warten = Math.max(0, S.warten - DT); if (!S.warten) { S.wahl = ziehen(S, S.anlass); S.phase = 'karten'; melden(S, { a: 'karten' }); } }
  }
  const K = { heldTreffen, melden, schuss, helfer };
  // ein: {x, y, sprint}. Gibt die Ereignisse des Schritts zurück.
  function schritt(S, ein) {
    meldungen = []; if (S.phase !== 'lauf') return meldungen; const L = Lv.holen(S.saat); S.zeit++;
    held(S, L, ein); zauber(S, L);
    for (const e of S.gegner) {
      if (e.leben <= 0) continue; if (e.blitz > 0) e.blitz -= DT; KI.denken(S, L, e, K); if (S.phase !== 'lauf') return meldungen;
      if (e.sx || e.sy) { R.schieben(S, L, e, e.sx * DT, e.sy * DT, e.r); e.sx *= 0.86; e.sy *= 0.86; if (Math.abs(e.sx) + Math.abs(e.sy) < 0.05) e.sx = e.sy = 0; }
    }
    // Gegner drängen sich nicht übereinander und nicht in den Helden
    const da = S.gegner; for (let i = 0; i < da.length; i++) { const a = da[i]; if (a.zu === 'steigt') continue; for (let j = i + 1; j < da.length; j++) { const b = da[j]; if (b.zu === 'steigt') continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, n = a.r + b.r - d; if (n > 0) { const ga = ARTEN[a.art].gross ? 0.1 : 1, gb = ARTEN[b.art].gross ? 0.1 : 1, k = n * 0.35 / (ga + gb); R.schieben(S, L, a, -dx / d * k * ga, -dy / d * k * ga, a.r); R.schieben(S, L, b, dx / d * k * gb, dy / d * k * gb, b.r); } } if (S.held.sprint <= 0) { const dx = S.held.x - a.x, dy = S.held.y - a.y, d = Math.hypot(dx, dy) || 0.01, n = a.r + HELD.r - d; if (n > 0) R.schieben(S, L, ARTEN[a.art].gross ? S.held : a, (ARTEN[a.art].gross ? 1 : -1) * dx / d * n * 0.5, (ARTEN[a.art].gross ? 1 : -1) * dy / d * n * 0.5, ARTEN[a.art].gross ? HELD.r : a.r); } }
    wirkungen(S, L); for (const m of S.marken) m.t += DT; if (S.phase !== 'lauf') return meldungen;
    S.gegner = S.gegner.filter(e => e.leben > 0); gruppen(S, L); return meldungen;
  }
  G.Kampf = { SCHRITTE, DT, HELD, neu, schritt, waehlen, ziehen };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
