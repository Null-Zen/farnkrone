// Einzelne Regeln
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden');
const { Kampf, Level, Raum, Zauber } = G, ARTEN = G.KI.gegner.ARTEN, STILL = { x: 0, y: 0, sprint: false };
// Ein leerer Kampf im Raum des Wächters, ohne dass eine Gruppe erscheint
function arena(nacht = 'schuetzen', saat = 1003) { const S = Kampf.neu(saat, nacht), L = Level.holen(saat), r = Level.raum(L, 'boss'); for (const g of S.gruppen) g.stand = 'besiegt'; S.held.x = r.x + 8.5; S.held.y = r.y + 6.2; return { S, L, r }; }
function gegner(S, art, x, y, w = Math.PI) { const A = ARTEN[art], e = { nr: S.nr++, art, x, y, w, r: A.r, leben: A.leben, voll: A.leben, tempo: A.tempo, schaden: A.schaden, zu: 'lauf', t: 0, cd: 99, offen: 0, bann: 0, traege: 1, sx: 0, sy: 0, blitz: 0, gruppe: 'test', geht: false }; S.gegner.push(e); return e; }
const laufen = (S, n, ein = STILL) => { const l = []; for (let i = 0; i < n; i++) l.push(...Kampf.schritt(S, ein)); return l; };

test('Friedhöfe: jeder Platz ist erreichbar, Start und Tore stimmen', () => {
  for (let saat = 0; saat < 300; saat++) {
    const L = Level.holen(saat), S = { zu: null, truemmer: [] }, da = new Set(), q = [Math.floor(L.start.y) * L.breit + Math.floor(L.start.x)]; assert.equal(L.fest[q[0]], 0); da.add(q[0]);
    while (q.length) { const p = q.pop(); for (const d of [1, -1, L.breit, -L.breit]) if (!da.has(p + d) && !Level.zelle(S, L, (p + d) % L.breit, Math.floor((p + d) / L.breit))) { da.add(p + d); q.push(p + d); } }
    for (const r of L.raeume) { let frei = 0, ok = 0; for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.b; i++) if (!L.fest[j * L.breit + i]) { frei++; if (da.has(j * L.breit + i)) ok++; } assert.equal(ok, frei, `Saat ${saat}, ${r.art}`); }
    for (const w of L.wege) for (let j = w.y; j < w.y + w.h; j++) for (let i = w.x; i < w.x + w.b; i++) assert.ok(da.has(j * L.breit + i), `Weg ${w.von}-${w.nach}, Saat ${saat}`);
    assert.ok(L.tore.boss.length >= 4 && L.tore.mini.length >= 8); for (const u of L.urnen) assert.ok(da.has(Math.floor(u.y) * L.breit + Math.floor(u.x)));
  }
});
test('Dash: in Laufrichtung, im Stand in Blickrichtung, drei Sekunden Pause', () => {
  const { S } = arena(), x = S.held.x; laufen(S, 1, { x: 0, y: 1, sprint: false }); laufen(S, 1, { x: 0, y: 0, sprint: true }); const y = S.held.y; laufen(S, 12); assert.ok(S.held.y - y > 1.5, 'Blickrichtung unten'); assert.ok(Math.abs(S.held.x - x) < 0.01);
  const vor = S.held.x; laufen(S, 20, { x: 1, y: 0, sprint: true }); assert.ok(S.held.x - vor < 1.6, 'kein zweiter Dash'); laufen(S, 160); assert.equal(S.held.sprintcd, 0);
});
test('Dash: unverwundbar, knappes Ausweichen verkürzt die Pause', () => {
  const { S } = arena(), h = S.held; S.schuesse.push({ x: h.x + 2, y: h.y, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); const l = laufen(S, 14, { x: 1, y: 0, sprint: true });
  assert.ok(l.some(e => e.a === 'knapp')); assert.equal(h.leben, 100); assert.equal(S.bilanz.knapp, 1); assert.ok(h.sprintcd < 1.6);
});
test('Säulen fangen Pfeile ab, Grabsteine nicht', () => {
  const { S, L, r } = arena(), h = S.held, s = L.objekte.find(o => o.art === 'saeule' && o.x === r.x + 5 && o.y === r.y + 3); h.x = s.x + 2; h.y = s.y + 0.5; S.schuesse.push({ x: s.x - 2, y: s.y + 0.5, w: 0, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); laufen(S, 60); assert.equal(h.leben, 100);
  S.truemmer.push(s.y * L.breit + s.x); S.schuesse.push({ x: s.x - 2, y: s.y + 0.5, w: 0, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); laufen(S, 60); assert.equal(h.leben, 90, 'ohne Säule trifft er');
});
test('Schildträger: vorn gedeckt, hinten offen, die Lanze bricht den Schild', () => {
  const schaden = (w, vorher) => { const { S } = arena('schilde'), e = gegner(S, 'schild', S.held.x + 1.4, S.held.y, w); if (vorher) vorher(S, e); e.traege = 0; const l = laufen(S, 18); assert.ok(l.some(q => q.a === 'treffer' || q.a === 'gedeckt')); return e.voll - e.leben; };
  const vorn = schaden(Math.PI), hinten = schaden(0); assert.ok(hinten > vorn * 3, `${hinten} gegen ${vorn}`);
  const { S } = arena('schilde'), e = gegner(S, 'schild', S.held.x + 4, S.held.y); S.zauber.push({ id: 'lanze', rang: 1, evo: null, cd: 0 }); laufen(S, 2); assert.equal(e.voll - e.leben, 40); assert.ok(e.offen > 1);
});
test('Der Wächter kracht in eine Säule, ist benommen und nimmt doppelten Schaden', () => {
  const { S, L, r } = arena(), h = S.held, s = L.objekte.find(o => o.art === 'saeule' && o.x === r.x + 11 && o.y === r.y + 8); h.x = r.x + 2; h.y = r.y + 1.5; const e = gegner(S, 'waechter', s.x + 5, s.y + 0.5); e.zu = 'sturm'; e.t = 2; e.w = Math.PI;
  const l = laufen(S, 60); assert.ok(l.some(q => q.a === 'saeule')); assert.equal(e.zu, 'benommen'); assert.equal(S.truemmer.length, 1); assert.equal(Level.zelle(S, L, s.x, s.y), Level.FREI);
  S.zauber.push({ id: 'lanze', rang: 1, evo: null, cd: 0 }); h.x = e.x - 4; h.y = e.y; const vorher = e.leben; laufen(S, 1); assert.equal(vorher - e.leben, 40);
});
test('Schutzaura fängt alle Geschosse, Spiegelaura wirft zurück', () => {
  const { S } = arena(), h = S.held, e = gegner(S, 'schuetze', h.x + 5, h.y); e.cd = 99; S.zauber.push({ id: 'aura', rang: 1, evo: 'a', cd: 0 }); for (const q of [-0.2, 0, 0.2]) S.schuesse.push({ x: h.x + 2, y: h.y + q, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'pfeil', von: e.nr });
  laufen(S, 60); assert.equal(h.leben, 100); assert.ok(e.leben < e.voll, 'Schütze getroffen');
});
test('Schildwurf bevorzugt Schützen und springt weiter', () => {
  const { S } = arena(), h = S.held, k = gegner(S, 'klinge', h.x + 3, h.y + 0.5), s = gegner(S, 'schuetze', h.x + 5, h.y); S.zauber.push({ id: 'schildwurf', rang: 1, evo: null, cd: 0 }); laufen(S, 26); assert.equal(s.leben <= 0 || s.voll - s.leben > 30, true); laufen(S, 20); assert.ok(k.leben < k.voll);
});
test('Keine versteckten Zuschläge: Evolutionen ändern nur, was ihr Text nennt', () => {
  const w = (id, rang, evo) => Zauber.werte({ id, rang, evo }); for (let r = 1; r <= 3; r++) {
    for (const id of ['lanze', 'boden', 'aura']) for (const evo of ['a', 'b']) assert.equal(w(id, r, evo).schaden, w(id, r, null).schaden, `${id} ${evo}`);
    assert.equal(w('schildwurf', r, 'a').schaden, w('schildwurf', r, null).schaden); assert.equal(w('schildwurf', r, 'a').spruenge, w('schildwurf', r, null).spruenge + 4); assert.equal(w('schildwurf', r, 'b').spruenge, 0);
  }
  assert.equal(Zauber.karte('rang:schildwurf', { evo: 'b' }).text, 'Mehr Schaden.'); assert.match(Zauber.karte('rang:schildwurf', { evo: null }).text, /Sprung/); assert.match(Zauber.ZAUBER.lanze.text, /Schildträger doppelt/);
});
test('Geweihter Boden: Weihefeld verlangsamt, Heilquell heilt', () => {
  const { S } = arena(), h = S.held; gegner(S, 'schild', h.x + 2, h.y); S.zauber.push({ id: 'boden', rang: 1, evo: 'b', cd: 0 }); h.leben = 50; h.schon = 9; laufen(S, 60); assert.ok(h.leben > 52);
  const b = arena(), e = gegner(b.S, 'klinge', b.S.held.x + 2, b.S.held.y); b.S.zauber.push({ id: 'boden', rang: 1, evo: 'a', cd: 0 }); laufen(b.S, 2); assert.equal(e.traege, 0.5);
});
test('Heilkugeln heilen und bleiben bei vollem Leben liegen', () => {
  const { S } = arena(), h = S.held; S.kugeln.push({ x: h.x, y: h.y, t: 0 }); laufen(S, 60); assert.equal(S.kugeln.length, 1); assert.ok(Number.isFinite(S.kugeln[0].x)); h.leben = 50; laufen(S, 5); assert.equal(h.leben, 63); assert.equal(S.kugeln.length, 0);
});
test('Karten: eine passt immer zur Nacht, keine doppelt, erste Wahl nur Zauber', () => {
  for (const nacht of ['schuetzen', 'schilde']) for (let i = 0; i < 300; i++) {
    const S = Kampf.neu(i, nacht); let k = Kampf.ziehen(S, 'gruppe'); assert.equal(new Set(k).size, 3); assert.ok(k.every(q => q.startsWith('neu'))); assert.ok(k.some(q => Zauber.STARK[nacht].includes(q.split(':')[1])));
    S.zauber = [{ id: 'schildwurf', rang: 2, evo: null, cd: 0 }, { id: 'lanze', rang: 1, evo: null, cd: 0 }]; k = Kampf.ziehen(S, 'gruppe'); assert.equal(new Set(k).size, 3); assert.ok(k.some(q => Zauber.STARK[nacht].includes(q.split(':')[1])));
    k = Kampf.ziehen(S, 'mini'); assert.deepEqual(k, ['evo:schildwurf:a', 'evo:schildwurf:b', 'evo:lanze:a', 'evo:lanze:b']);
    S.zauber = Zauber.LISTE.slice(0, 3).map(id => ({ id, rang: 3, evo: 'a', cd: 0 })); k = Kampf.ziehen(S, 'gruppe'); assert.equal(new Set(k).size, 3); for (const q of k) assert.ok(Zauber.karte(q).name);
  }
});
test('Tausch: voller Platz, der neue Zauber übernimmt Rang und Entwicklung', () => {
  const { S } = arena(); S.zauber = [{ id: 'schildwurf', rang: 2, evo: 'a', cd: 0 }, { id: 'boden', rang: 3, evo: null, cd: 0 }, { id: 'lanze', rang: 1, evo: null, cd: 0 }]; S.phase = 'karten'; S.wahl = ['neu:aura', 'passiv:leben', 'rang:lanze'];
  assert.ok(Kampf.waehlen(S, 0)); assert.equal(S.phase, 'tausch'); Kampf.waehlen(S, -1); assert.equal(S.phase, 'karten'); Kampf.waehlen(S, 0); Kampf.waehlen(S, 0); assert.deepEqual([S.zauber[0].id, S.zauber[0].rang], ['aura', 2]); assert.deepEqual(S.wahl, ['evo:aura:a', 'evo:aura:b']); Kampf.waehlen(S, 1); assert.equal(S.zauber[0].evo, 'b'); assert.equal(S.phase, 'lauf');
});
test('Gleiche Eingaben ergeben denselben Verlauf, auch nach Speichern und Laden', () => {
  const spiel = (n, laden) => { let S = Kampf.neu(77, 'schilde', 5); for (let i = 0; i < n; i++) { if (S.phase !== 'lauf') { if (S.phase === 'ende') break; Kampf.waehlen(S, 0); } Kampf.schritt(S, i % 5 ? S.letzte || STILL : (S.letzte = G.KI.spieler.bewegung(S))); if (laden && i % 400 === 0) S = JSON.parse(JSON.stringify(S)); } return JSON.stringify(S); };
  assert.equal(spiel(5000, false), spiel(5000, true));
});
