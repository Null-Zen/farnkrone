// Die Geschichte: fester Ablauf, Quendel, Glücksfunde, Scheitern ohne Verlust
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden'), { erzaehlen } = require('../werkzeuge/balance');
const { Kampf, Level, Gunst, Wald, Geschichte: Ge, Quendel } = G, STILL = { x: 0, y: 0 }, { ORTE, ABSCHNITT, ZWEITER, LAGER, WERTE } = Ge, Be = G.Begegnungen, W = Gunst.FUNDWERT;
const laufen = (S, n, ein = STILL) => { const l = []; for (let i = 0; i < n && S.phase === 'lauf'; i++) l.push(...Kampf.schritt(S, { x: ein.x, y: ein.y })); return l; };
// Mitten in einen Kampfplatz, ohne Gegner und ohne dass die nächste Welle kommt
function platz(id = 'wald1', funde = [], saat = 3) { const S = Ge.neu(saat); S.funde = funde; Ge.betreten(S, id, null); S.warten = 1e9; S.atem = null; const L = Level.von(S), h = S.held; h.x = L.raum.mx; h.y = L.raum.my; S.truemmer = L.objekte.map(o => o.k); S.urnen = []; return { S, L, h }; }
function gegner(S, art, dx, dy, leben = 5000) { const e = Kampf.setzen(S, art, S.held.x + dx, S.held.y + dy, false); return Object.assign(e, { zu: 'lauf', t: 0, cd: 1e9, tempo: 0, w: Math.PI, leben, voll: leben }); }
const gewinnen = S => { S.warten = 0; S.welle = S.wellen.length; S.gegner = []; Kampf.schritt(S, STILL); };

test('Die ganze Geschichte: endet immer am Feuer, niemand bleibt hängen, auf keinem Weg geschieht lange nichts', () => {
  for (let i = 0; i < 10; i++) {
    let still = 0, meiste = 0, n = 0; const orte = new Set(), S = erzaehlen(7000 + i, { verzug: i % 2 ? 18 : 6, geschick: i % 2 ? 0 : 1, jeder: (S, l) => {
      orte.add(S.g.ort); meiste = Math.max(meiste, S.gegner.length); still = S.stand !== 'offen' || S.rede || l.some(e => ['ort', 'rede', 'fund', 'niest', 'huepft', 'duftet', 'feuer', 'rums', 'morgen', 'gabe', 'stille', 'hauch'].includes(e.a)) ? 0 : still + 1; assert.ok(still < 20 * 60, `Saat ${S.saat}: ${S.g.ort}, 20 Sekunden ohne Ereignis`);
      if (n++ % 30) return; const L = Level.von(S); for (const o of [S.held, S.q, ...S.gegner, ...S.fundstuecke]) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.y), 'Stelle ist keine Zahl'); for (const e of [S.held, ...S.gegner]) assert.ok(Wald.lesen(L, L.rand, e.x, e.y) > -0.6, `${e.art || 'Held'} außerhalb, ${S.g.ort}`); assert.deepEqual(JSON.parse(JSON.stringify(S)).q, S.q, 'reines JSON');
    } });
    assert.equal(S.phase, 'abend', `Saat ${S.saat} endet nicht: ${S.g.ort}, ${S.stand}, Quendel ${S.q.tut}`); assert.deepEqual(Object.keys(ORTE).filter(id => !orte.has(id)), [], 'alle Orte gesehen'); assert.ok(meiste <= 12); assert.ok([...ABSCHNITT, ...ZWEITER].every(id => S.g.ruhig[id])); assert.deepEqual([S.g.tag, S.g.tragen, Object.keys(S.gaben).length], [2, 2, 2]); assert.equal(S.funde.length, ZWEITER.filter(id => ORTE[id].fund).length); assert.ok(S.g.kirsche && S.held.voll === 125);
  }
});
test('Orte der Geschichte sehen immer gleich aus, die Plätze dazwischen nicht', () => {
  const bild = (saat, id) => { const S = Ge.neu(saat); Ge.betreten(S, id, null); const L = Level.von(S); return JSON.stringify([L.raum, L.start, L.tueren, L.objekte]); };
  for (const id in ORTE) assert[ORTE[id].fest ? 'equal' : 'notEqual'](bild(1, id), bild(2, id), id);
  // Umkehren geht nur, wo es einen Sinn hat: von der Lichtung, nach einer Niederlage und zur verpassten Kirsche
  const hin = (id, g = {}) => { const S = Ge.neu(1); Object.assign(S.g, g); Ge.betreten(S, id, null); return Ge.zurueck(S); }, alle = Object.fromEntries(ABSCHNITT.map(id => [id, 1])); for (const id in ORTE) assert.equal(hin(id), { lichtung: 'hang', ohrenbach: LAGER, quelle: 'koehler1' }[id] || null, id); for (const id of ['hochsitz', 'gesa', 'koehler2']) assert.equal(hin(id, { tragen: 2, gesehen: { wachlied: 1 } }), LAGER, `${id}: erst wenn alles gesagt ist`); assert.equal(hin(LAGER, { verloren: 'wald2' }), 'wald2'); assert.equal(hin(LAGER, { ruhig: alle }), 'hang'); assert.equal(hin(LAGER, { ruhig: alle, kirsche: true }), null);
  const S = Ge.neu(1); S.g.ruhig = alle; Ge.betreten(S, 'hang', LAGER); assert.equal(S.wege[0].nach, LAGER, 'von dort geht es geradewegs zurück'); assert.ok(S.held.x > Level.von(S).raum.mx, 'kommt von der Seite der Linde');
});
test('Wege: jeder Ausgang und jeder Fund ist zu erreichen, auch auf gewürfelten Plätzen', () => {
  for (let saat = 0; saat < 25; saat++) for (const id in ORTE) { if (ORTE[id].fest && saat) continue; const S = Ge.neu(saat); Ge.betreten(S, id, null); const L = Level.von(S); for (const z of [...L.tueren.map(t => t.davor), ...(ORTE[id].fund ? L.funde : []), ...(ORTE[id].zurueck ? [L.eingang] : [])]) { const h = { x: L.start.x, y: L.start.y }; let n = 0; S.zu = null; while (G.Raum.abstand(h, z) > 0.9 && n++ < 1500) { const w = G.Raum.richtung(S, L, h, z, 0.3); G.Raum.schieben(S, L, h, Math.cos(w) * 0.08, Math.sin(w) * 0.08, 0.3); } assert.ok(n < 1500, `${id}, Saat ${saat}: kommt nicht nach ${z.x.toFixed(1)}, ${z.y.toFixed(1)}`); } }
});
// Setzt den Knappen neben die Wegmitte und lässt ihn stur geradeaus laufen
const hinaus = (S, t, quer, sprint) => { const c = JSON.parse(JSON.stringify(S)), h = c.held, dx = t.x - t.davor.x, dy = t.y - t.davor.y, l = Math.hypot(dx, dy); h.x = t.davor.x - dy / l * quer; h.y = t.davor.y + dx / l * quer; for (let n = 0; n < 300 && c.phase === 'lauf'; n++) Kampf.schritt(c, { x: dx / l, y: dy / l, sprint: sprint && n % 20 === 0 }); return c; };
// Wie weit steht er jenseits des Ausgangs, in Richtung des Weges?
const jenseits = (c, t) => { const dx = t.x - t.davor.x, dy = t.y - t.davor.y; return ((c.held.x - t.x) * dx + (c.held.y - t.y) * dy) / Math.hypot(dx, dy); };
const offen = (saat, id) => { const S = Ge.neu(saat); S.g.offen = true; Object.assign(S.g, { tag: 2, tragen: 2 }); S.g.gesehen.aufbruch = 1; for (const i in ORTE) S.g.ruhig[i] = 1; for (const k in Ge.SZENEN) S.g.gesehen[k] = 1; Ge.betreten(S, id, null); S.q.tut = 'folgt'; S.kirsche = null; return S; };
test('Ausgänge: gelten auf der ganzen Breite des Weges, auch im Dash, gesperrte Enden halten auf', () => {
  for (let saat = 0; saat < 4; saat++) for (const id in ORTE) for (const quer of [-1.7, -1.2, 0, 1.2, 1.7]) for (const dash of [false, true]) {
    const S = offen(saat, id), L = Level.von(S), wo = `Saat ${saat}, ${id}, ${quer} neben der Mitte${dash ? ', Dash' : ''}`;
    [...L.tueren, L.eingang].forEach((t, i) => { const nr = t === L.eingang ? -1 : i, c = hinaus(S, t, quer, dash), nach = nr < 0 ? Ge.zurueck(S) : S.wege[i].nach; if (nach) assert.deepEqual([c.phase, c.ziel], ['wechsel', nr], wo); else { assert.equal(c.phase, 'lauf', wo); assert.ok(jenseits(c, t) < 1, `${wo}: läuft ins Leere`); } });
    // Ohne Quendel geht er nicht
    if (!S.wege.length || !S.wege[0].nach || ['steg', 'ohrenbach'].includes(id)) continue; S.q.tut = 'döst'; S.g.gesehen.ohne = 0; const t = L.tueren[0], c = hinaus(S, t, quer, dash); assert.equal(c.phase, 'lauf', wo); assert.ok(c.g.gesehen.ohne && jenseits(c, t) < 1, `${wo}: läuft ohne Quendel davon`);
  }
  // Ein alter Stand, in dem der Knappe schon weit draußen ist, geht am nächsten Ort weiter
  for (const x of [45, 90, 400]) { const S = offen(2, 'wald1'); S.held.x = x; laufen(S, 1); assert.deepEqual([S.phase, S.ziel], ['wechsel', 0]); laufen(S, 1); Kampf.wechseln(S); assert.equal(S.g.ort, 'hang'); assert.ok(S.held.x < Wald.BREIT); }
});
test('Ausgänge der Reise: jeder Weg führt auf ganzer Breite dorthin, wohin seine Tafel zeigt', () => {
  for (let saat = 0; saat < 6; saat++) { const S = Kampf.neu(saat); S.ort.tueren = 1 + saat % 3; S.ort.nr = saat; S.ort.art = Level.REISE[saat]; S.stand = 'offen'; S.zu = S.lohn = null; S.gegner = []; Level.von(S).tueren.forEach((t, i) => { for (const quer of [-1.7, -1.2, 0, 1.2, 1.7]) for (const dash of [false, true]) { const c = hinaus(S, t, quer, dash); assert.deepEqual([c.phase, c.ziel], ['wechsel', i], `Saat ${saat}, Weg ${i}, ${quer} neben der Mitte`); } }); }
});
test('Quendel: versteckt sich im Kampf, nichts trifft es, klemmt nie', () => {
  const { S, h } = platz(); gegner(S, 'wolf', 2, 0); laufen(S, 240); assert.equal(S.q.tut, 'versteckt'); assert.ok(G.Raum.abstand(S.q, S.q.ziel) < 0.4, 'im Versteck'); assert.ok(!S.gegner.some(e => e.ziel === S.q)); S.schuesse.push({ x: S.q.x - 1, y: S.q.y, w: 0, v: 10, t: 2, schaden: 50, art: 'pfeil', von: 0 }); const leben = h.leben; laufen(S, 30); assert.equal(h.leben, leben); assert.ok(!('leben' in S.q), 'kein Lebensbalken');
  // Kreuz und quer über alle Plätze: Es holt den Knappen immer wieder ein
  for (let saat = 0; saat < 12; saat++) for (const id of ['wald1', 'hang', 'wald2', 'linde']) { const S = Ge.neu(saat); S.g.ruhig[id] = 1; S.g.offen = true; S.g.gesehen.eimer = 1; Ge.betreten(S, id, null); const L = Level.von(S), h = S.held, r = L.raum; for (let k = 0; k < 4; k++) { let x, y, i = 0; do { const w = saat * 2.1 + k * 1.9 + i++ * 0.7, d = 0.75 - i * 0.02; x = r.mx + Math.cos(w) * r.rx * d; y = r.my + Math.sin(w) * r.ry * d; } while (!L.frei(x, y, 0.4) && i < 30); h.x = x; h.y = y; S.rede = null; h.liegt = 0; laufen(S, 360); if (S.phase !== 'lauf') break; assert.ok(G.Raum.abstand(S.q, h) < 1.7, `${id}, Saat ${saat}: Quendel kommt nicht nach (${G.Raum.abstand(S.q, h).toFixed(1)}, ${S.q.tut})`); } }
});
test('Quendel horcht dorthin, wo die nächste Gruppe wirklich herauskommt', () => {
  const S = Ge.neu(5); Ge.betreten(S, 'wald1', null); const erst = S.kommt; assert.ok(erst); while (!S.gegner.length) Kampf.schritt(S, STILL); for (const e of S.gegner) assert.ok(Math.hypot(e.x - erst.x, e.y - erst.y) < 3.2, 'erste Gruppe'); const dann = S.kommt; assert.ok(dann); S.gegner = []; Kampf.schritt(S, STILL); assert.ok(S.gegner.length); for (const e of S.gegner) assert.ok(Math.hypot(e.x - dann.x, e.y - dann.y) < 3.2, 'zweite Gruppe');
});
test('Stehen bleiben: Quendel kommt, Jost kniet sich hin, es schläft ein', () => {
  const S = Ge.neu(2); S.g.ruhig.wald2 = 1; Object.assign(S.g.gesehen, { name: 1, nach: 1 }); Ge.betreten(S, 'wald2', null); laufen(S, 240); assert.equal(S.q.tut, 'genießt'); assert.equal(S.held.kniet, true); const l = laufen(S, 600); assert.equal(S.q.tut, 'schlaeft'); assert.ok(l.some(e => e.a === 'schlaeft')); laufen(S, 5, { x: 1, y: 0 }); assert.equal(S.held.kniet, false, 'Laufen geht sofort');
});
test('Funde: zwei zur Wahl, einer bleibt, der andere versinkt, keiner kommt doppelt', () => {
  const { S, h } = platz('wald1', ['zahn', 'klee']); gewinnen(S); assert.equal(S.stand, 'lohn'); laufen(S, 420); assert.equal(S.fundstuecke.length, 2); const [a, b] = S.fundstuecke; assert.notEqual(a.id, b.id); assert.ok(![a.id, b.id].some(id => ['zahn', 'klee'].includes(id))); assert.equal(S.zu, 'alle', 'erst wählen'); h.x = b.x; h.y = b.y; const l = laufen(S, 2); assert.deepEqual(S.funde, ['zahn', 'klee', b.id]); assert.deepEqual([S.fundstuecke.length, S.stand, S.zu], [0, 'offen', 'hinten'], 'der Weg zurück wächst zu'); assert.ok(l.some(e => e.a === 'versinkt'));
  const o = platz('wald1', Object.keys(Gunst.FUNDE).slice(1)); gewinnen(o.S); laufen(o.S, 420); assert.equal(o.S.fundstuecke.length, 1, 'nur was noch fehlt');
});
test('Funde: niemand nimmt einen aus Versehen, auch wer schon dort steht oder zu früh hineinläuft', () => {
  for (let saat = 0; saat < 15; saat++) for (const id of ABSCHNITT.filter(id => ORTE[id].fund)) for (const k of [0, 1]) {
    const S = Ge.neu(saat), h = S.held, wo = `Saat ${saat}, ${id}, ${k}`; Ge.betreten(S, id, null); S.atem = null; const L = Level.von(S); gewinnen(S); h.x = L.funde[k].x; h.y = L.funde[k].y; for (let i = 0; i < 500 && !S.fundstuecke.length; i++) Kampf.schritt(S, STILL);
    const [a, b] = S.fundstuecke; for (const f of [a, b]) { assert.ok(G.Raum.abstand(f, h) > 2.3, `${wo}: liegt unter dem Knappen`); assert.ok(L.frei(f.x, f.y, 0.4), `${wo}: nicht erreichbar`); } assert.ok(G.Raum.abstand(a, b) > 3, `${wo}: zu nah beieinander`); laufen(S, 120); assert.equal(S.funde.length, 0, wo);
  }
  const { S, L, h } = platz(); gewinnen(S); while (!S.fundstuecke.length) Kampf.schritt(S, STILL); const f = S.fundstuecke[0], weg = { x: L.auf.x, y: L.auf.y + 1.5 }; Object.assign(h, { x: f.x, y: f.y }); laufen(S, 90); assert.equal(S.funde.length, 0, 'zu früh hineingelaufen'); Object.assign(h, weg); laufen(S, 2); Object.assign(h, { x: f.x, y: f.y }); laufen(S, 1); assert.deepEqual(S.funde, [f.id]);
});
test('Jeder Fund tut, was dasteht', () => {
  const text = id => Gunst.FUNDE[id].text; for (const [id, z] of [['feder', W.feder], ['stein', W.stein], ['wabe', W.wabe], ['klee', W.klee], ['kaefer', W.kaefer]]) assert.match(text(id), new RegExp(`\\b${z}\\b`), id);
  { const { S, h } = platz('wald1', ['ahorn']); laufen(S, 600); assert.equal(h.dashs, 3); }
  { const { S, h } = platz('wald1', ['zahn']); h.dashs = 0; const e = gegner(S, 'wolf', 1, 0, 1); laufen(S, 30); assert.ok(!S.gegner.includes(e)); assert.equal(h.dashs, 1); }
  { const { S, h } = platz('wald1', ['nuss']); assert.equal(S.hart, 1); for (const weg of [0, 10]) { S.schuesse.push({ x: h.x + 0.6, y: h.y, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); const v = h.leben; laufen(S, 90); assert.equal(v - h.leben, weg); } }
  const schlag = funde => { const { S } = platz('wald1', funde), e = gegner(S, 'strolch', 1, 0), l = []; for (let i = 0; i < 20 && e.leben === e.voll; i++) laufen(S, 1); return e.voll - e.leben; }; assert.equal(schlag(['feder']) - schlag([]), W.feder);
  const heil = funde => { const { S, h } = platz('wald1', funde); h.leben = 20; gewinnen(S); return h.leben - 20; }; assert.equal(heil([]), WERTE.heilt); assert.equal(heil(['wabe']), WERTE.heilt + W.wabe);
  { const { S, h } = platz('wald1', ['klee']); const tot = () => { h.leben = 1; h.schon = h.sicher = 0; S.schuesse.push({ x: h.x + 0.6, y: h.y, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); return laufen(S, 30); }; tot(); assert.deepEqual([h.leben, S.funde.length, S.phase], [W.klee, 0, 'lauf']); tot(); assert.equal(S.g.sinkt, true, 'nur einmal'); }
  // Abschluss: Feuerstein trifft die Umstehenden, Hirschkäfer stößt gegen ein Hindernis
  { const { S, h } = platz('wald1', ['stein']); h.folge = 2; h.ruhe = 0; gegner(S, 'strolch', 1, 0, 1); const neben = gegner(S, 'strolch', 2.6, 1.2); S.held.w = 0; laufen(S, 40); assert.ok(neben.voll - neben.leben >= W.stein, `Funken ${neben.voll - neben.leben}`); }
  { const { S, L, h } = platz('hang', ['kaefer']); S.truemmer = []; const o = L.objekte.find(o => o.art.startsWith('findling')); h.x = o.x - o.r - 2.2; h.y = o.y; h.folge = 2; h.ruhe = 0; h.w = 0; const e = gegner(S, 'strolch', 1, 0); const l = laufen(S, 45); assert.ok(l.some(x => x.a === 'anprall')); assert.equal(e.zu, 'benommen'); }
});
test('Niederlage: nichts geht verloren, nur der eine Kampf beginnt neu', () => {
  const S = Ge.neu(4); for (const id of ['wald1', 'hang']) S.g.ruhig[id] = 1; S.g.knoepfe = 5; S.funde = ['zahn', 'wabe']; Ge.betreten(S, 'wald2', 'hang'); laufen(S, 30); S.held.leben = 1; S.held.schon = 0; S.schuesse.push({ x: S.held.x + 0.6, y: S.held.y, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); const l = laufen(S, 30); assert.ok(l.some(e => e.a === 'sinkt')); assert.ok(!l.some(e => e.a === 'ende')); assert.equal(S.phase, 'wechsel');
  const r = G.Stand.lesen(G.Stand.schreiben(Object.assign(G.Stand.neu(1), { geschichte: S })), 1); assert.ok(r.stand.geschichte, 'auch mitten im Versinken zu speichern'); Kampf.wechseln(S); assert.deepEqual([S.g.ort, S.held.leben, S.funde.join(), S.g.verloren, Object.keys(S.g.ruhig).join()], [LAGER, S.held.voll, 'zahn,wabe', 'wald2', 'wald1,hang']); assert.equal(S.held.liegt > 0, true); laufen(S, 900); assert.equal(S.g.gesehen.laub, 1);
  const L = Level.von(S); S.held.x = L.eingang.x; S.held.y = L.eingang.y; S.rede = null; laufen(S, 2); assert.equal(S.phase, 'wechsel'); Kampf.wechseln(S); assert.deepEqual([S.g.ort, S.stand, S.welle], ['wald2', 'kampf', 0]); gewinnen(S); assert.equal(S.g.verloren, null);
});
test('Der Hirsch atmet: Bahn erst rot, dann rollt der Stamm, trifft beide Seiten, ein Findling hält ihn auf', () => {
  const { S, h } = platz('hang'); S.atem = 0.1; const l = laufen(S, 12); assert.ok(l.some(e => e.a === 'atem')); assert.equal(S.marken.filter(m => m.art === 'linie').length, S.staemme.length); const s = S.staemme[0]; h.x = s.x; const e = gegner(S, 'strolch', 0, 1.5), leben = h.leben; laufen(S, Math.floor(WERTE.stammWarnt * 60) - 14); assert.equal(h.leben, leben, 'noch nicht'); laufen(S, 200); assert.equal(leben - h.leben, WERTE.stamm); assert.ok(e.voll - e.leben >= WERTE.stammHart);
  const b = platz('hang'); b.S.truemmer = []; const f = b.L.objekte.filter(o => o.hoch).sort((a, c) => a.y - c.y)[0]; b.h.x = f.x; b.h.y = f.y + f.r + 1; b.S.atem = 0.1; laufen(b.S, 12); b.S.staemme = [Object.assign(b.S.staemme[0], { x: f.x })]; const v = b.h.leben, m = laufen(b.S, 260); assert.ok(m.some(x => x.a === 'holz')); assert.equal(b.h.leben, v, 'hinter dem Findling sicher');
});
test('Texte: kurz, keine leeren Zeilen, Wichtiges wird nachgeholt', () => {
  for (const [id, l] of [...Object.entries(Ge.SZENEN), ...Ge.RUECKKEHR.map((l, i) => ['rueck' + (i + 1), l]), ...Object.entries(Be.FRAGEN).flatMap(([w, q]) => q.map(l => [w, l]))]) for (const [i, [wer, t]] of l.entries()) { assert.ok(wer === 'lied' || Be.NAMEN[wer], id); assert.ok(!(l[i + 2] && l[i + 1][0] === wer && l[i + 2][0] === wer), `${id}: mehr als zwei Sätze am Stück`); assert.ok(t.length > 3 && t.length < 80, `${id}: ${t}`); assert.match(t, /[.?!]$/, id); }
  const S = Ge.neu(3); S.g.ruhig.wald1 = 1; Ge.betreten(S, 'wald1', null); laufen(S, 10); assert.equal(S.rede.id, 'name'); Ge.betreten(S, 'hang', 'wald1'); S.g.ruhig.hang = 1; S.stand = 'offen'; S.g.gesehen.spur = S.g.gesehen.pfad = 1; laufen(S, 10); assert.ok(S.rede && S.rede.id === 'name' || S.g.gesehen.name === 0, 'noch nicht zu Ende gehört');
});
test('Gleiche Eingaben ergeben dieselbe Geschichte, auch nach Speichern und Laden', () => {
  const geladen = S => { const r = G.Stand.lesen(G.Stand.schreiben(Object.assign(G.Stand.neu(1), { geschichte: S })), 1); assert.equal(r.meldung, null); return r.stand.geschichte; }; let a = Ge.neu(9), b = Ge.neu(9); for (let i = 0; i < 17000; i++) { const e = G.KI.spieler.bewegung(a); for (const S of [a, b]) { Kampf.schritt(S, e); if (S.phase === 'wechsel') Kampf.wechseln(S); } if (i % 700 === 0) b = geladen(b); } assert.deepEqual(a, b); assert.ok(a.g.ruhig.wald1);
});
test('Quendel schnüffelt am Pfad, Jost ruft es zurück: Niemand muss warten, und der Pfad lässt sich trotzdem finden', () => {
  const S = Ge.neu(2); Object.assign(S.g.gesehen, { name: 1 }); S.g.ruhig.hang = 1; Ge.betreten(S, 'hang', null); const L = Level.von(S), h = S.held; assert.equal(S.zu, 'geheim'); h.x = L.raum.mx; h.y = L.raum.my; let n = 0; while (S.q.tut !== 'schnuppert' && n++ < 300) Kampf.schritt(S, STILL); while (!S.g.gesehen.spur && n++ < 900) Kampf.schritt(S, STILL); assert.match(Ge.sagt(S).text, /schnüffeln/); laufen(S, 330); assert.ok(G.Raum.abstand(S.q, h) < 1.8 && ['folgt', 'genießt'].includes(S.q.tut), `kommt nicht zurück: ${S.q.tut}`); laufen(S, 900); assert.notEqual(S.q.tut, 'schnuppert', 'nur einmal');
  const t = L.tueren[ORTE.hang.geheim]; h.x = t.davor.x; h.y = t.davor.y; laufen(S, 3); assert.equal(S.g.offen, true); assert.equal(S.zu, 'hinten');
});
test('Quendel und der Eimer: erst von der einen, dann von der anderen Seite, solange es wach ist', () => {
  const S = Ge.neu(2); for (const id of ABSCHNITT) S.g.ruhig[id] = 1; S.g.kirsche = true; Ge.betreten(S, LAGER, 'kamm'); const L = Level.von(S), x = L.raum.mx + 3.7, seiten = new Set(); for (let i = 0; i < 1500; i++) { Kampf.schritt(S, STILL); if (S.rede && S.rede.id === 'eimer' && G.Raum.abstand(S.q, S.q.ziel) < 0.5) seiten.add(S.rede.i + (S.q.x < x ? 'links' : 'rechts')); } assert.ok(seiten.has('0links') && seiten.has('1rechts'), [...seiten].join()); assert.notEqual(S.q.tut, 'stöbert');
});
test('Zerschlagene Krüge bleiben zerschlagen, wenn der Platz gewonnen ist. Nur ein verlorener Kampf beginnt ganz neu', () => {
  const S = Ge.neu(6); Ge.betreten(S, 'hang', null); const alle = S.urnen.length; assert.ok(alle > 1); S.urnen.splice(0, 1); gewinnen(S); S.stand = 'offen'; Ge.betreten(S, 'lichtung', 'hang'); assert.equal(S.urnen.length, 0); const geladen = G.Stand.lesen(G.Stand.schreiben(Object.assign(G.Stand.neu(1), { geschichte: S })), 1).stand.geschichte; Ge.betreten(geladen, 'hang', 'lichtung'); assert.equal(geladen.urnen.length, alle - 1); assert.ok(geladen.held.x > Level.von(geladen).raum.mx, 'kommt aus dem Pfad');
  const T = Ge.neu(6); Ge.betreten(T, 'hang', null); T.urnen = []; T.g.sinkt = true; T.g.verloren = 'hang'; Ge.wechseln(T); Ge.wechseln(Object.assign(T, { ziel: -1 })); assert.deepEqual([T.g.ort, T.stand, T.urnen.length], ['hang', 'kampf', alle]);
});

// ---------- Zweiter Abschnitt ----------
// Nach dem ersten Abend. ruhig: schon gewonnen, tragen: so viele Gaben darf Jost tragen
function zweiter(id, ruhig = [], tragen = 0, gaben = [], gesehen = []) { const S = Ge.neu(3), g = S.g; for (const i of [...ABSCHNITT, ...ruhig]) g.ruhig[i] = 1; for (const k of ['hohl', 'tasche', 'eimer', 'name', 'morgen', 'aufbruch', 'wege', ...gesehen]) g.gesehen[k] = 1; Object.assign(g, { tag: 2, tragen, kirsche: true, tasche: true, fertig: false }); for (const k of gaben) S.gaben[k] = { r: 1, s: 1 }; Ge.betreten(S, id, null); return S; }
test('Die Linde: drei Wege, der mittlere erst nach Wilda und Gesa, offen ist genau, was das Schild verspricht', () => {
  const ziele = (...a) => zweiter(LAGER, ...a).wege.map(w => w.nach); assert.deepEqual(ziele(), ['pirsch', null, 'senke']); assert.deepEqual(ziele(['pirsch', 'senke']), ['hochsitz', null, 'ohrenbach']); assert.deepEqual(ziele(['pirsch', 'hochsitz', 'senke'], 1, ['faehrte']), ['hochsitz', null, 'ohrenbach']); assert.deepEqual(ziele(['pirsch', 'hochsitz', 'senke'], 1, ['faehrte'], ['wachlied']), ['hochsitz', 'koehler1', 'ohrenbach']); assert.deepEqual(ziele(ZWEITER, 2, ['faehrte'], ['wachlied']), [null, null, 'ohrenbach']);
  for (const a of [[], [['pirsch', 'hochsitz', 'senke'], 1, ['faehrte'], ['wachlied']], [ZWEITER, 2, [], ['wachlied']]]) { const S = zweiter(LAGER, ...a), L = Level.von(S); S.held.liegt = 0; S.q.tut = 'folgt'; L.tueren.forEach((t, i) => { for (const quer of [-1.2, 0, 1.2]) { const c = hinaus(S, t, quer, true); assert.deepEqual([c.phase, c.phase === 'wechsel' ? c.ziel : null], S.wege[i].nach ? ['wechsel', i] : ['lauf', null], `Weg ${i}, ${quer}`); } }); }
  // Er kommt dort an, wohin er gegangen ist
  for (const [id, i] of [['hochsitz', 0], ['koehler2', 1], ['gesa', 2]]) { const S = zweiter(id, ZWEITER, 2, [], ['wachlied']); S.ziel = -1; Ge.wechseln(S); const L = Level.von(S); assert.equal(S.g.ort, LAGER); assert.ok(G.Raum.abstand(S.held, L.tueren[i].davor) < 1, id); }
});
test('Der Morgen: Das Glück ist gefressen, die Wege gehen nach wenigen Sekunden auf', () => {
  const S = Ge.neu(3); for (const id of ABSCHNITT) S.g.ruhig[id] = 1; S.funde = ['ahorn', 'nuss']; S.g.fertig = true; Object.assign(S.g.gesehen, { hohl: 1, eimer: 1 }); Ge.betreten(S, LAGER, 'kamm'); S.held.leben = 20; Ge.morgen(S); assert.deepEqual([S.funde.length, S.hart, S.held.leben, S.zu], [0, 0, S.held.voll, 'alle']); let n = 0; while (S.zu === 'alle' && n++ < 900) Kampf.schritt(S, STILL); assert.ok(n > 60 && n < 480, `${n} Schritte`);
});
test('Wilda: erst die Spuren, dann lernt Jost eine Gabe, vorher führt kein Weg hinaus', () => {
  const S = zweiter('hochsitz', ['pirsch', 'hochsitz']), h = S.held, r = Level.von(S).raum; assert.equal(S.zu, 'alle'); h.x = r.mx; h.y = r.my; laufen(S, 1500); assert.ok(S.g.gesehen.wilda, 'kommt herunter und redet'); assert.equal(S.phase, 'lauf', 'ohne Spuren keine Gabe');
  for (const s of S.spuren) { S.rede = null; h.x = s.x; h.y = s.y; laufen(S, 3); assert.equal(s.da, true); } laufen(S, 2000); assert.deepEqual([S.phase, S.wahl.art, S.wahl.karten.length], ['wahl', 'lehre', 3]); assert.equal(Kampf.waehlen(S, 7), false); assert.equal(Kampf.waehlen(S, 1), true); assert.deepEqual([Object.keys(S.gaben).join(), S.g.tragen, S.phase], ['faehrte', 1, 'lauf']); laufen(S, 5); assert.notEqual(S.zu, 'alle'); assert.equal(Ge.zurueck(S), LAGER);
});
test('Gaben wechseln: nur an Linde und Brunnen, nie im Kampf, nie mehr als erlaubt', () => {
  const um = S => { S.held.liegt = 0; S.rede = null; Kampf.schritt(S, { x: 0, y: 0, gaben: true }); return S.phase; }; assert.equal(um(zweiter(LAGER)), 'lauf', 'noch keine Gabe'); assert.equal(um(zweiter('koehler2', [], 1, ['faehrte'])), 'lauf', 'im Kampf'); assert.equal(um(zweiter('ohrenbach', [], 1, ['faehrte'])), 'lauf', 'kein Brunnen');
  const Q = zweiter('quelle', ['koehler1'], 1, ['faehrte']); assert.equal(um(Q), 'lauf', 'zu weit weg'); Q.held.leben = 30; Q.held.x = Q.brunnen.x; Q.held.y = Q.brunnen.y + 0.6; laufen(Q, 2); assert.equal(Q.held.leben, Q.held.voll, 'die Quelle heilt'); assert.equal(um(Q), 'wahl');
  const S = zweiter(LAGER, [], 2, ['faehrte', 'falkenstoss']); assert.equal(um(S), 'wahl'); Kampf.waehlen(S, Be.GABEN.indexOf('adlerauge')); assert.deepEqual([S.phase, Object.keys(S.gaben).join()], ['wahl', 'falkenstoss,adlerauge']); const r = G.Stand.lesen(G.Stand.schreiben(Object.assign(G.Stand.neu(1), { geschichte: S })), 1); assert.equal(r.meldung, null, 'auch mittendrin zu speichern'); Kampf.waehlen(S, -1); assert.equal(S.phase, 'lauf');
});
test('Gaben tun, was dasteht: Falkenauge trifft jedes dritte Mal doppelt', () => {
  const { S } = platz('wald1'); S.gaben.adlerauge = { r: 1, s: 1 }; gegner(S, 'strolch', 1, 0, 1e6); S.held.w = 0; const l = laufen(S, 600).filter(e => e.a === 'treffer'); assert.ok(l.length > 8); l.forEach((e, i) => assert.equal(!!e.krit, i % 3 === 2, `Treffer ${i + 1}`)); const ohne = platz('wald1'); gegner(ohne.S, 'strolch', 1, 0, 1e6); ohne.S.held.w = 0; const o = laufen(ohne.S, 600).filter(e => e.a === 'treffer'); l.slice(0, 9).forEach((e, i) => assert.equal(Math.round(e.wert), Math.round(o[i].wert * (i % 3 === 2 ? 2 : 1)), `Treffer ${i + 1}`));
  for (const id of Be.GABEN) assert.doesNotMatch(Gunst.erzaehlt({ id, r: Be.RANG }), /undefined|#|\*/);
});
test('Fragen: nur neben jemandem, jede Frage einmal, danach ist der Knopf weg', () => {
  const S = zweiter('hochsitz', ['pirsch', 'hochsitz'], 1, ['faehrte'], ['dieb', 'wilda', 'lehre', 'frag']), h = S.held, w = Be.wer(S, 'wilda'); laufen(S, 3); assert.equal(Be.fragbar(S), null, 'zu weit weg'); h.x = w.x - 1; h.y = w.y + 0.4; laufen(S, 2); const texte = new Set(); for (let i = 0; i < 9; i++) { assert.equal(!!Be.fragbar(S), i < Be.FRAGEN.wilda.length, `Frage ${i + 1}`); Kampf.schritt(S, { x: 0, y: 0, frage: true }); if (S.rede) texte.add(S.rede.zeilen[0][1]); assert.equal(Be.fragbar(S), null, 'erst ausreden lassen'); laufen(S, 1400); } assert.equal(texte.size, Be.FRAGEN.wilda.length);
});
test('Am Ohrenbach hält der Wald den Atem an, bei Gesa singt die Falsche das falsche Lied', () => {
  const S = zweiter('ohrenbach', ['senke']), r = Level.von(S).raum; S.held.x = r.mx - 4; S.held.y = r.my + 1; const l = laufen(S, 1500); assert.ok(l.some(e => e.a === 'stille') && l.some(e => e.a === 'hauch')); assert.notEqual(S.q.tut, 'lauscht'); assert.ok(S.g.gesehen.ohr2);
  const T = zweiter('gesa', ['senke']), g = Be.wer(T, 'gesa'), knoepfe = T.g.knoepfe; T.held.x = g.x - 2; T.held.y = g.y + 1.5; const tut = new Set(); for (let i = 0; i < 4200 && !(T.g.gesehen.wachlied && !T.rede); i++) { Kampf.schritt(T, STILL); tut.add(g.tut + Be.wer(T, 'enkelin').tut); } laufen(T, 5); assert.ok(tut.has('singtsteht') && tut.has('sitzthaelt'), [...tut].join()); assert.equal(T.g.knoepfe, knoepfe, 'frisst Gesas Knöpfe, nicht Josts'); assert.equal(Ge.zurueck(T), LAGER); assert.notEqual(T.zu, 'alle');
});
test('Hasso: Schlingen halten fest, ein Dash reißt los, im Rennen fängt er sich selbst, am Ende flieht er ohne Hose', () => {
  const S = zweiter('koehler2', ['pirsch', 'hochsitz', 'senke', 'koehler1'], 1, ['faehrte'], ['wachlied', 'hasso']), h = S.held, r = Level.von(S).raum; S.warten = 0; laufen(S, 2); const e = S.gegner[0]; assert.equal(e.art, 'hasso'); laufen(S, 130); S.marken = []; S.fallen = []; S.schuesse = []; Object.assign(e, { zu: 'lauf', cd: 1e9, tempo: 0, x: r.mx + 6, y: r.my });
  Object.assign(h, { x: r.mx - 3, y: r.my, schon: 0, leben: 100 }); S.schlingen = [{ x: h.x, y: h.y, t: 1 }]; laufen(S, 1); assert.ok(h.fest > 0); assert.equal(h.leben, 100 - Be.SCHLINGE.schaden); const x = h.x; laufen(S, 20, { x: 1, y: 0 }); assert.ok(Math.abs(h.x - x) < 0.3, 'hängt fest'); Kampf.schritt(S, { x: 1, y: 0, sprint: true }); laufen(S, 10, { x: 1, y: 0 }); assert.ok(h.fest <= 0 && h.x - x > 1, 'losgerissen');
  Object.assign(h, { x: r.mx - 6, y: r.my }); S.schlingen = [{ x: e.x - 2, y: e.y, t: 1 }]; Object.assign(e, { zu: 'sturm', t: 0.5, w: Math.PI, traf: 0 }); const l = laufen(S, 20); assert.equal(e.zu, 'benommen'); assert.ok(l.some(q => q.a === 'schlinge' && q.wer === 'hasso')); assert.equal(S.schlingen.length, 0);
  Object.assign(h, { x: e.x - 1, y: e.y }); e.leben = 1; laufen(S, 60); assert.deepEqual([S.gegner.length, S.stand, !!S.hose], [0, 'offen', true]); assert.equal(S.zu, 'alle', 'erst redet Wilda'); assert.ok(Be.wer(S, 'hasso').tut === 'flieht'); laufen(S, 3000); assert.equal(Be.wer(S, 'hasso'), undefined, 'längst über alle Berge'); assert.deepEqual([S.phase, S.wahl.karten.length], ['wahl', 2]); Kampf.waehlen(S, 0); assert.equal(Object.keys(S.gaben).length, 2); laufen(S, 5); assert.equal(Ge.zurueck(S), LAGER);
});
test('Noch umsehen: Das Abendfenster kommt erst wieder, wenn Jost weggeht und zurückkehrt', () => {
  // Wer am Eingang trödelt, sah das Fenster früher sofort noch einmal
  for (const warten of [0, 200, 600]) for (const tag of [1, 2]) {
    const S = tag === 2 ? zweiter(LAGER, ZWEITER, 2, ['faehrte', 'falkenstoss'], ['wachlied']) : Ge.neu(3); if (tag === 1) { for (const id of ABSCHNITT) S.g.ruhig[id] = 1; Ge.betreten(S, LAGER, 'kamm'); }
    laufen(S, warten); for (let i = 0; i < 9000 && S.phase === 'lauf'; i++) Kampf.schritt(S, G.KI.spieler.bewegung(S, 0.8)); assert.equal(S.phase, 'abend', `Tag ${tag}, gewartet ${warten}`);
    S.phase = 'lauf'; laufen(S, 600); assert.equal(S.phase, 'lauf', `Tag ${tag}, gewartet ${warten}: geht sofort wieder auf`);
    const h = S.held, y = h.y; h.y = S.lager.y + 4; laufen(S, 5); h.y = y; laufen(S, 5); assert.equal(S.phase, 'abend', 'wer zurückkommt, kann schlafen gehen');
  }
});
