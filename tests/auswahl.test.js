// Die Auswahl für die Testphase: Jeder Sprung führt an die richtige Stelle, und von dort lässt es sich zu Ende spielen
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden'), { erzaehlen } = require('../werkzeuge/balance');
const { Auswahl: Aw, Stand, Geschichte: Ge, Kampf, Level, Protokoll: Pr } = G, IDS = Object.keys(Aw.ZIELE), STILL = { x: 0, y: 0 };
const durch = S => { const t = Stand.neu(1); t[S.g ? 'geschichte' : 'lauf'] = S; return Stand.lesen(Stand.schreiben(t), 1); };

test('Jedes Ziel führt an seinen Ort, der Stand ist gültig und übersteht das Speichern', () => {
  for (const id of IDS) for (let saat = 0; saat < 12; saat++) {
    const S = Aw.springen(id, saat, saat + 5), [, ort, mehr = {}] = Aw.ZIELE[id]; assert.equal(S.sprung, id); assert.equal(S.held.leben, S.held.voll); assert.equal(S.phase, 'lauf');
    if (Aw.reise(id)) { assert.ok(!S.g); assert.equal(S.ort.nr, ort); assert.equal(S.ort.art, Level.REISE[ort]); assert.ok(Object.keys(S.gaben).length > 1, 'mit Gaben'); } else { assert.equal(S.g.ort, ort); assert.equal(S.g.tag, mehr.tag || (['hochsitz', 'ohrenbach', 'koehler', 'hasso'].includes(id) ? 2 : 1)); assert.ok(Object.keys(S.gaben).length <= S.g.tragen); assert.equal(new Set(S.funde).size, S.funde.length); }
    const { stand, meldung } = durch(S); assert.equal(meldung, null, id); assert.deepEqual(stand[S.g ? 'geschichte' : 'lauf'], JSON.parse(JSON.stringify(S))); for (let i = 0; i < 90; i++) Kampf.schritt(S, STILL); assert.equal(durch(S).meldung, null, id + ' nach einem Augenblick');
  }
});
test('Was übersprungen wurde, gilt als erlebt: Kein Kampf und keine Szene von davor kommt noch einmal', () => {
  const erlebt = Aw.FOLGE.flatMap(q => q.gesehen || []); assert.equal(new Set(erlebt).size, erlebt.length); for (const id of erlebt) assert.ok(Ge.SZENEN[id] || id === 'aufbruch', id);
  for (const q of Aw.FOLGE) assert.ok(Ge.ORTE[q.ort], q.ort); for (const id of [...Ge.ABSCHNITT, ...Ge.ZWEITER]) assert.ok(Aw.FOLGE.some(q => q.ort === id), id + ' fehlt in der Folge'); for (const q of Aw.FOLGE) assert.equal(!!q.fund, !!Ge.ORTE[q.ort].fund, q.ort);
  const S = Aw.springen('hasso', 3); assert.deepEqual([S.g.tragen, S.g.kirsche, S.held.voll, S.g.knoepfe, S.funde.length], [1, true, Kampf.HELD.leben + Ge.WERTE.kirsche, 4, 3]); assert.equal(Ge.bereit(S.g), true);
  const M = Aw.springen('morgen', 3); assert.deepEqual(M.funde, [], 'das Glück von gestern ist gefressen'); assert.ok(M.held.liegt > 0);
});
test('Von jeder Stelle der Geschichte kommt man bis ans Ende', () => {
  for (const id of IDS.filter(id => !Aw.reise(id))) { const orte = []; const S = erzaehlen(40, { verzug: 8, S: Aw.springen(id, 40, 9), jeder: (S, l) => { for (const e of l) if (e.a === 'geschafft') orte.push(S.g.ort); } }); assert.deepEqual([S.phase, S.g.tag, S.g.tragen], ['abend', 2, 2], id); assert.equal(new Set(orte).size, orte.length, id + ': kein Kampf doppelt'); const i = Aw.FOLGE.findIndex(q => q.ort === Aw.ZIELE[id][1]); for (const q of Aw.FOLGE.slice(0, i)) assert.ok(!orte.includes(q.ort), `${id}: ${q.ort} war schon`); }
});
test('Bosskampf aus der Auswahl: Nach einer Niederlage beginnt er gleich neu, sonst geht es zur Linde', () => {
  const sinken = S => { for (let i = 0; i < 60 * 25 && !S.gegner.length; i++) Kampf.schritt(S, STILL); assert.equal(S.gegner[0].art, 'hasso'); S.held.schon = S.held.sicher = 0; S.funde = []; S.hart = 0; S.held.leben = 1; for (let i = 0; i < 60 * 40 && S.phase === 'lauf'; i++) Kampf.schritt(S, STILL); assert.equal(S.phase, 'wechsel'); Kampf.wechseln(S); };
  const S = Aw.springen('hasso', 5); sinken(S); assert.deepEqual([S.g.ort, S.held.leben, S.stand, S.g.sinkt, S.ergebnis], ['koehler2', S.held.voll, 'kampf', false, null]); assert.equal(durch(S).meldung, null); sinken(S); assert.equal(S.g.ort, 'koehler2');
  const T = Aw.springen('hasso', 5); delete T.sprung; sinken(T); assert.equal(T.g.ort, 'linde'); const U = Aw.springen('koehler', 5); assert.equal(Aw.gleichNeu(Object.assign(U, { g: Object.assign(U.g, { verloren: 'koehler1' }) })), false);
});
test('Der Bericht nennt den Sprung, ein unbekannter Sprung im Spielstand wird verworfen', () => {
  const S = Aw.springen('hasso', 5), E = Pr.neuErzaehlt(S, 'a', 1, 'v'); for (let i = 0; i < 30; i++) Pr.erzaehlt(E, S, Kampf.schritt(S, STILL)); const n = Pr.standErzaehlt(E, S, null); assert.equal(n.sprung, 'hasso'); assert.ok(Pr.gut(n)); assert.match(Pr.kurz(n), /gestartet bei Hasso Schlinge/);
  const R = Aw.springen('dornfels', 5), P = Pr.neu(R, 'b', 1, 'v'); for (let i = 0; i < 30; i++) Pr.schritt(P, R, Kampf.schritt(R, STILL)); R.phase = 'ende'; R.ergebnis = { sieg: false, zeit: 3 }; const m = Pr.ende(P, R, null); assert.equal(m.sprung, 'dornfels'); assert.match(Pr.kurz(m), /gestartet bei Ritter Dornfels/); assert.match(require('../werkzeuge/auswertung').bericht([n, m], false), /GESPRUNGEN zu hasso[\s\S]*GESPRUNGEN zu dornfels/);
  const N = Kampf.neu(1), Q = Pr.ende(Pr.neu(N, 'c', 1, 'v'), N, null); assert.equal(Q.sprung, undefined); S.sprung = 'toString'; assert.equal(durch(S).meldung, 'geschichteweg');
});
