// Einzelne Regeln
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden');
const { Kampf, Level, Raum, Zauber, Waffen, Karten } = G, W = Waffen.WERTE, ARTEN = G.KI.gegner.ARTEN, STILL = { x: 0, y: 0, sprint: false };
// Ein leerer Kampf auf dem Platz des Wurzelkönigs, ohne dass eine Gruppe erscheint. frei: ohne Findlinge und Bäume, der Held steht in der Mitte
function arena(waffe = 'schwert', gaben = {}, saat = 3, frei = true) { const S = Object.assign(Kampf.neu(saat, 'wald', waffe), { gaben }), L = Level.von(S), r = Level.raum(L, 'boss'); for (const g of S.gruppen) g.stand = 'besiegt'; if (frei) S.truemmer = L.objekte.map(o => o.k); S.held.x = r.mx; S.held.y = r.my; return { S, L, r }; }
function gegner(S, art, x, y, w = Math.PI) { const A = ARTEN[art], e = { nr: S.nr++, art, x, y, w, r: A.r, leben: A.leben, voll: A.leben, tempo: A.tempo, schaden: A.schaden, zu: 'lauf', t: 0, cd: 99, offen: 0, bann: 0, traege: 1, sx: 0, sy: 0, blitz: 0, gruppe: 'test', geht: false }; S.gegner.push(e); return e; }
const laufen = (S, n, ein = STILL) => { const l = []; for (let i = 0; i < n; i++) l.push(...Kampf.schritt(S, ein)); return l; };

test('Dash: in Laufrichtung, im Stand in Blickrichtung, drei Sekunden Pause', () => {
  const { S } = arena(), x = S.held.x; laufen(S, 1, { x: 0, y: 1, sprint: false }); laufen(S, 1, { x: 0, y: 0, sprint: true }); const y = S.held.y; laufen(S, 12); assert.ok(S.held.y - y > 1.5, 'Blickrichtung unten'); assert.ok(Math.abs(S.held.x - x) < 0.01);
  const vor = S.held.x; laufen(S, 20, { x: 1, y: 0, sprint: true }); assert.ok(S.held.x - vor < 1.6, 'kein zweiter Dash'); laufen(S, 160); assert.equal(S.held.sprintcd, 0);
});
test('Dash: unverwundbar, Ausweichen verkürzt die Pause nicht', () => {
  const { S } = arena(), h = S.held; S.schuesse.push({ x: h.x + 2, y: h.y, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'spore', von: 0 }); const l = laufen(S, 14, { x: 1, y: 0, sprint: true });
  assert.ok(!l.some(e => e.a === 'verletzt')); assert.equal(h.leben, 100); assert.ok(h.sprintcd > 2.7);
});
test('Wurzelwicht: vorn gedeckt, hinten offen, die Lanze bricht die Rinde', () => {
  const schaden = (w, vorher) => { const { S } = arena(), e = gegner(S, 'wurzelwicht', S.held.x + 1.4, S.held.y, w); if (vorher) vorher(S, e); e.traege = 0; const l = laufen(S, 18); assert.ok(l.some(q => q.a === 'treffer' || q.a === 'gedeckt')); return e.voll - e.leben; };
  const vorn = schaden(Math.PI), hinten = schaden(0); assert.ok(hinten > vorn * 3, `${hinten} gegen ${vorn}`);
  const { S } = arena(), e = gegner(S, 'wurzelwicht', S.held.x + 4, S.held.y); S.zauber.push({ id: 'lanze', rang: 1, evo: null, cd: 0 }); laufen(S, 2); assert.equal(e.voll - e.leben, 68, 'doppelt gegen Wurzelwichte'); assert.ok(e.offen > 1);
});
test('Schutzaura fängt alle Geschosse, Spiegelaura wirft zurück', () => {
  const { S } = arena(), h = S.held, e = gegner(S, 'sporling', h.x + 5, h.y); e.cd = 99; S.zauber.push({ id: 'aura', rang: 1, evo: 'a', cd: 0 }); for (const q of [-0.2, 0, 0.2]) S.schuesse.push({ x: h.x + 2, y: h.y + q, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'spore', von: e.nr });
  laufen(S, 60); assert.equal(h.leben, 100); assert.ok(e.leben < e.voll, 'Sporling getroffen');
});
test('Schildwurf bevorzugt Sporlinge und springt weiter', () => {
  const { S } = arena(), h = S.held, k = gegner(S, 'keiler', h.x + 3, h.y + 0.5), s = gegner(S, 'sporling', h.x + 5, h.y); S.zauber.push({ id: 'schildwurf', rang: 1, evo: null, cd: 0 }); laufen(S, 26); assert.equal(s.leben <= 0 || s.voll - s.leben > 30, true); laufen(S, 20); assert.ok(k.leben < k.voll);
});
test('Keine versteckten Zuschläge: Evolutionen ändern nur, was ihr Text nennt', () => {
  const w = (id, rang, evo) => Zauber.werte({ id, rang, evo }), nennt = { 'boden:a': ['radius', 'langsam'], 'boden:b': ['radius', 'heilt'], 'lanze:a': ['laenge', 'breite', 'durchHohes', 'takt'], 'lanze:b': ['bruch', 'schaden'], 'aura:a': ['spiegel'], 'aura:b': ['vergeltung'], 'schildwurf:a': ['spruenge'], 'schildwurf:b': ['spruenge', 'schaden', 'bann'] };
  for (let r = 1; r <= 3; r++) for (const [k, l] of Object.entries(nennt)) { const [id, evo] = k.split(':'), a = w(id, r, null), b = w(id, r, evo); for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) if (typeof (b[n] ?? a[n]) !== 'object' && !l.includes(n)) assert.equal(b[n], a[n], `${k} ändert ${n}`); }
  assert.equal(w('lanze', 1, 'b').schaden, w('lanze', 1, null).schaden * 1.5); assert.equal(w('schildwurf', 1, 'a').spruenge, w('schildwurf', 1, null).spruenge + 4);
  assert.equal(Karten.karte('rang:schildwurf', { zauber: [{ id: 'schildwurf', evo: 'b' }] }).text, 'Mehr Schaden.'); assert.match(Karten.karte('rang:schildwurf', { zauber: [{ id: 'schildwurf', evo: null }] }).text, /Sprung/); assert.match(Zauber.ZAUBER.lanze.text, /Wurzelwichte auf und trifft sie doppelt/);
});
test('Zahlen in den Kartentexten stimmen mit den Werten überein', () => {
  const t = id => Waffen.GABEN[id].text; for (const [id, muster] of Object.entries({ kraft: `${W.kraft * 100} %`, tanz: `${Math.round((W.tanz - 1) * 100)} %`, segen: `um ${W.segen}\\.`, leben: `^${W.leben} mehr Leben und sofort ${W.heilt} `, atem: `mit ${W.atem} Leben` })) assert.match(t(id), new RegExp(muster), id);
  assert.equal(W.nachhall, 3); assert.match(t('nachhall'), /dritte/); assert.equal(W.sprint, 1); assert.match(t('sprint'), /eine Sekunde/); assert.equal(W.anlauf, 2); assert.match(t('anlauf'), /doppelt/); assert.equal(W.bebenWeit, 5); assert.match(t('beben'), /fünf Schritte/); assert.equal(W.wirbelWeit, 0.5); assert.match(t('wirbel'), /halben Schritt/); assert.equal(1 / W.paradePause, 2); assert.match(t('parade'), /zweimal je Sekunde/);
});
test('Geweihter Boden: Weihefeld verlangsamt, Heilquell heilt', () => {
  const { S } = arena(), h = S.held; gegner(S, 'wurzelwicht', h.x + 2, h.y); S.zauber.push({ id: 'boden', rang: 1, evo: 'b', cd: 0 }); h.leben = 50; h.schon = 9; laufen(S, 60); assert.ok(h.leben > 51.5);
  const b = arena(), e = gegner(b.S, 'keiler', b.S.held.x + 2, b.S.held.y); b.S.zauber.push({ id: 'boden', rang: 1, evo: 'a', cd: 0 }); laufen(b.S, 2); assert.equal(e.traege, 0.5);
});
test('Heilkugeln heilen und bleiben bei vollem Leben liegen', () => {
  const { S } = arena(), h = S.held; S.kugeln.push({ x: h.x, y: h.y, t: 0 }); laufen(S, 60); assert.equal(S.kugeln.length, 1); assert.ok(Number.isFinite(S.kugeln[0].x)); h.leben = 50; laufen(S, 5); assert.equal(h.leben, 63); assert.equal(S.kugeln.length, 0);
});
test('Schwert: trifft im Bogen, Wirbelhieb rundum und weiter, Klingentanz im Laufen schneller', () => {
  const probe = (gaben, x) => { const { S } = arena('schwert', gaben), h = S.held; gegner(S, 'raubritter', h.x + 1.5, h.y); const e = gegner(S, 'raubritter', h.x + x, h.y); laufen(S, 10); return e.leben < e.voll; };
  assert.equal(probe({}, -2), false, 'hinten nicht'); assert.equal(probe({ wirbel: 1 }, -2), true, 'rundum'); assert.equal(probe({ wirbel: 1 }, -3.6), false);
  const zahl = (gaben, y) => { const { S } = arena('schwert', gaben), h = S.held, e = gegner(S, 'wurzelkoenig', h.x + 1.5, h.y); e.cd = 999; e.tempo = 0; let n = 0; for (let i = 0; i < 240; i++) { e.x = h.x + 1.5; e.y = h.y; e.zu = 'lauf'; e.cd = 9; n += Kampf.schritt(S, { x: 0, y: y ? Math.sin(i / 20) > 0 ? 1 : -1 : 0, sprint: false }).filter(q => q.a === 'schlag').length; } return n; };
  assert.ok(zahl({ tanz: 1 }, true) > zahl({}, true) * 1.18); assert.equal(zahl({ tanz: 1 }, false), zahl({}, false), 'im Stand nicht');
});
test('Parade: schlägt Geschosse aus der Luft, aber nicht jedes', () => {
  const { S } = arena('schwert', { parade: 1 }), h = S.held, pfeil = x => S.schuesse.push({ x: h.x + x, y: h.y, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'spore', von: 0 }); pfeil(3); const l = laufen(S, 30); assert.ok(l.some(q => q.a === 'parade')); assert.equal(h.leben, 100); laufen(S, 40); pfeil(3); pfeil(3.4); laufen(S, 40); assert.equal(h.leben, 90, 'der zweite kommt durch');
});
test('Hammer: holt aus, wirft um, geht durch Schilde, unterbricht Angriffe', () => {
  const { S } = arena('hammer'), h = S.held, e = gegner(S, 'wurzelwicht', h.x + 1.6, h.y, Math.PI); e.zu = 'holt'; e.t = 0.6; S.marken.push({ von: e.nr, t: 0, art: 'bogen', dauer: 0.6 }); let l = laufen(S, 20); assert.equal(e.leben, e.voll, 'noch beim Ausholen'); l = laufen(S, 8);
  assert.ok(l.some(q => q.a === 'schlag' && q.n === 1)); assert.equal(e.voll - e.leben, Waffen.WAFFEN.hammer.schaden, 'voller Schaden von vorn'); assert.equal(e.liegt, 1); assert.equal(S.marken.length, 0, 'Angriff abgebrochen'); laufen(S, 20); assert.equal(h.leben, 100); laufen(S, 30); assert.ok(!e.liegt, 'steht wieder auf');
  const b = arena('hammer'), r = gegner(b.S, 'raubritter', b.S.held.x + 1.6, b.S.held.y); laufen(b.S, 28); assert.ok(r.leben < r.voll); assert.ok(!r.liegt, 'Große fallen nicht um');
});
test('Hammer: Ein Dash bricht den Schlag ab, danach ist er sofort wieder bereit', () => {
  const { S } = arena('hammer'), h = S.held, e = gegner(S, 'raubritter', h.x + 1.5, h.y); laufen(S, 10); assert.ok(h.hieb > 0); const l = laufen(S, 1, { x: 0, y: 1, sprint: true }); assert.ok(l.find(q => q.a === 'sprint').brach); assert.equal(h.hieb, 0); assert.equal(h.cd, 0); assert.equal(e.leben, e.voll);
  const v = arena('hammer'), x = v.S.held.x; gegner(v.S, 'raubritter', x + 1.6, v.S.held.y).traege = 0; laufen(v.S, 20, { x: -1, y: 0, sprint: false }); assert.ok(x - v.S.held.x < 4.1 * 20 / 60 * 0.7, 'beim Ausholen langsamer');
});
test('Hammerkarten: Anlauf doppelt, Beben trifft dahinter, Dominostein reißt mit', () => {
  const grund = Waffen.WAFFEN.hammer.schaden, a = arena('hammer', { anlauf: 1 }), h = a.S.held, e = gegner(a.S, 'raubritter', h.x + 1.6, h.y); h.anlauf = 1; laufen(a.S, 27); assert.equal(e.voll - e.leben, grund * 2); assert.equal(h.anlauf, 0);
  const b = arena('hammer', { beben: 1 }); gegner(b.S, 'raubritter', b.S.held.x + 1.5, b.S.held.y); const f = gegner(b.S, 'raubritter', b.S.held.x + 5, b.S.held.y); laufen(b.S, 27); assert.equal(f.voll - f.leben, grund); const b2 = arena('hammer', { beben: 1 }); gegner(b2.S, 'raubritter', b2.S.held.x + 1.5, b2.S.held.y); const s = gegner(b2.S, 'sporling', b2.S.held.x + 5, b2.S.held.y); laufen(b2.S, 27); assert.equal(s.liegt || s.leben <= 0, true, 'fällt um');
  const k = arena('hammer', { kegel: 1 }); gegner(k.S, 'wurzelwicht', k.S.held.x + 1.6, k.S.held.y); const g = gegner(k.S, 'wurzelwicht', k.S.held.x + 3.08, k.S.held.y); g.tempo = 0; laufen(k.S, 45); assert.equal(g.voll - g.leben, grund); assert.equal(k.S.bilanz.schaden.kegel, grund); assert.equal(g.liegt, 1);
});
test('Gemeinsame Karten: Nachhall jeder dritte Schlag, Letzter Segen heilt, Geweihte Waffe', () => {
  const { S } = arena('schwert', { nachhall: 1 }), h = S.held, e = gegner(S, 'wurzelkoenig', h.x + 1.6, h.y); e.tempo = 0; const l = laufen(S, 100); assert.equal(l.filter(q => q.a === 'nachhall').length, Math.floor(l.filter(q => q.a === 'schlag').length / 3));
  const b = arena('schwert', { segen: 1 }), k = gegner(b.S, 'keiler', b.S.held.x + 1.2, b.S.held.y); k.leben = 5; b.S.held.leben = 50; laufen(b.S, 12); assert.equal(b.S.held.leben, 52);
  const c = arena('schwert', { kraft: 2 }), r = gegner(c.S, 'raubritter', c.S.held.x + 1.5, c.S.held.y); laufen(c.S, 10); assert.ok(Math.abs(r.voll - r.leben - 14 * 1.7) < 1e-9);
});
test('Karten für dich selbst: Herz, Schritt, Lichtschritt, Zweiter Atem', () => {
  const nimm = (S, k) => { S.phase = 'karten'; S.wahl = [k]; assert.ok(Kampf.waehlen(S, 0)); }, { S } = arena(), h = S.held; h.leben = 40; nimm(S, 'frei:leben'); assert.deepEqual([h.voll, h.leben], [120, 85]); nimm(S, 'frei:sprint'); assert.equal(h.sprintTakt, 2);
  nimm(S, 'frei:licht'); const e = gegner(S, 'raubritter', h.x + 1.8, h.y); e.traege = 0; h.cd = 9; h.sprintcd = 0; laufen(S, 12, { x: 1, y: 0, sprint: true }); assert.equal(e.voll - e.leben, W.licht, 'nur einmal je Dash');
  const b = arena(); nimm(b.S, 'frei:atem'); const treffer = () => b.S.schuesse.push({ x: b.S.held.x + 1, y: b.S.held.y, w: Math.PI, v: 10, t: 2, schaden: 500, art: 'spore', von: 0 }); treffer(); b.S.held.schon = 0; laufen(b.S, 20); assert.equal(b.S.held.leben, 40); assert.equal(b.S.phase, 'lauf'); b.S.held.schon = 0; treffer(); laufen(b.S, 20); assert.equal(b.S.phase, 'ende');
});
test('Auch ohne Zauber kommen ab der zweiten Auswahl Karten für dich selbst', () => {
  for (const anlass of ['gruppe', 'truhe', 'mini']) {
    let selbst = 0; for (let i = 0; i < 300; i++) { const S = Kampf.neu(3, 'wald', 'schwert', i); S.gaben = { tanz: 1 }; const k = Karten.ziehen(S, anlass), da = a => k.some(q => q.startsWith(a)); assert.equal(new Set(k).size, 3); assert.ok(da('waffe') && da('neu')); if (da('frei')) selbst++; }
    assert.ok(selbst > 150 && selbst < 240, `${anlass}: ${selbst} von 300`);
  }
});
test('Karten: je eine für Waffe, Zauber und frei, nie doppelt, nie für die falsche Waffe', () => {
  for (const waffe of Waffen.LISTE) for (let i = 0; i < 300; i++) {
    const S = Kampf.neu(3, 'wald', waffe, i); let k = Karten.ziehen(S, 'gruppe'); const art = a => k.filter(q => q.startsWith(a)).length; assert.equal(new Set(k).size, 3); assert.equal(art('waffe'), 1); assert.equal(art('neu'), 2, 'am Anfang zwei Zauber zur Wahl');
    S.zauber = [{ id: 'schildwurf', rang: 2, evo: null, cd: 0 }, { id: 'lanze', rang: 1, evo: null, cd: 0 }]; k = Karten.ziehen(S, 'gruppe'); assert.equal(new Set(k).size, 3); assert.ok(art('waffe') >= 1 && art('neu') + art('rang') >= 1);
    for (const q of k) { const g = Waffen.GABEN[q.split(':')[1]]; assert.ok(!g || !g.fuer || g.fuer === waffe, q); }
    assert.deepEqual(Karten.ziehen(S, 'mini'), ['evo:schildwurf:a', 'evo:schildwurf:b', 'evo:lanze:a', 'evo:lanze:b']); S.zauber.pop(); k = Karten.ziehen(S, 'mini'); assert.equal(k.length, 3); assert.equal(art('evo'), 2); assert.equal(art('waffe'), 1);
    S.zauber = Zauber.LISTE.slice(0, 3).map(id => ({ id, rang: 3, evo: 'a', cd: 0 })); for (const [id, g] of Object.entries(Waffen.GABEN)) if (!g.fuer || g.fuer === waffe) S.gaben[id] = g.hoechst; delete S.gaben.licht; k = Karten.ziehen(S, 'gruppe'); assert.ok(k.length >= 2 && new Set(k).size === k.length, 'auch wenn fast alles voll ist'); for (const q of k) assert.ok(Karten.karte(q, S).name);
  }
});
test('Tausch: voller Platz, der neue Zauber übernimmt Rang und Entwicklung', () => {
  const { S } = arena(); S.zauber = [{ id: 'schildwurf', rang: 2, evo: 'a', cd: 0 }, { id: 'boden', rang: 3, evo: null, cd: 0 }, { id: 'lanze', rang: 1, evo: null, cd: 0 }]; S.phase = 'karten'; S.wahl = ['neu:aura', 'frei:leben', 'rang:lanze'];
  assert.ok(Kampf.waehlen(S, 0)); assert.equal(S.phase, 'tausch'); Kampf.waehlen(S, -1); assert.equal(S.phase, 'karten'); Kampf.waehlen(S, 0); Kampf.waehlen(S, 0); assert.deepEqual([S.zauber[0].id, S.zauber[0].rang], ['aura', 2]); assert.deepEqual(S.wahl, ['evo:aura:a', 'evo:aura:b']); Kampf.waehlen(S, 1); assert.equal(S.zauber[0].evo, 'b'); assert.equal(S.phase, 'lauf');
});
test('Gleiche Eingaben ergeben denselben Verlauf, auch nach Speichern und Laden', () => {
  for (const waffe of Waffen.LISTE) { const spiel = (n, laden) => { let S = Kampf.neu(77, 'wald', waffe, 5); for (let i = 0; i < n; i++) { if (S.phase !== 'lauf') { if (S.phase === 'ende') break; Kampf.waehlen(S, 0); } Kampf.schritt(S, i % 5 ? S.letzte || STILL : (S.letzte = G.KI.spieler.bewegung(S))); if (laden && i % 400 === 0) S = JSON.parse(JSON.stringify(S)); } return JSON.stringify(S); };
  assert.equal(spiel(5000, false), spiel(5000, true)); }
});
// ---------- Wald ----------
const Wald = G.Wald, frei = (L, x, y, r) => Wald.lesen(L, L.geh, x, y) > r - 0.12 && !(L.nahe[Math.floor(y) * L.breit + Math.floor(x)] || []).some(q => Wald.naehe(q, x, y) < q.r + r - 0.12);
test('Wald: Der Held kommt überall hin, Tore schließen, jede Reise mischt die Plätze neu', () => {
  const bilder = new Set(), arten = new Set(); for (let saat = 0; saat < 45; saat++) {
    const L = Level.holen(saat, 'wald'), b = L.breit * 2, erreicht = zu => { const S = { zu, truemmer: [] }, dicht = (x, y) => zu && L.sperren[zu].some(q => Wald.naehe(q, x, y) < q.r + 0.3), da = new Set(), q = [Math.round(L.start.y * 2) * b + Math.round(L.start.x * 2)]; da.add(q[0]); while (q.length) { const p = q.pop(); for (const d of [1, -1, b, -b]) { const n = p + d, x = n % b / 2, y = Math.floor(n / b) / 2; if (!da.has(n) && frei(L, x, y, 0.34) && !dicht(x, y)) { da.add(n); q.push(n); } } } return (x, y) => [0, 1, -1].some(i => [0, 1, -1].some(j => da.has((Math.round(y * 2) + j) * b + Math.round(x * 2) + i))); };
    const da = erreicht(null); for (const r of L.raeume) assert.ok(da(r.auf.x, r.auf.y), `Saat ${saat}: ${r.art} nicht erreichbar`); for (const u of L.urnen) assert.ok(da(u.x, u.y), `Saat ${saat}: Krug nicht erreichbar`); for (const q of L.bruecken) assert.ok(da(q.x, q.y), `Saat ${saat}: Brücke`);
    const boss = L.raeume.find(r => r.art === 'boss'), mini = L.raeume.find(r => r.art === 'mini'); assert.ok(!erreicht('boss')(boss.auf.x, boss.auf.y), `Saat ${saat}: Tor zum Endgegner undicht`); assert.ok(!erreicht('mini')(mini.auf.x, mini.auf.y), `Saat ${saat}: Tor zum Raubritter undicht`);
    for (const r of [boss, mini]) assert.ok(L.objekte.filter(o => o.bruch && Level.drin(L, r, o.x, o.y)).length >= 2, `Saat ${saat}: zu wenig Findlinge bei ${r.art}`);
    const t = Object.values(L.themen); assert.equal(new Set(t).size, t.length, 'kein Platz doppelt'); t.forEach(n => arten.add(n)); bilder.add(t.join());
  }
  assert.ok(bilder.size > 40, `nur ${bilder.size} verschiedene`); assert.equal(arten.size, Object.keys(Wald.THEMEN).length, 'alle Kampfplätze kommen vor'); assert.equal(JSON.stringify(Wald.bauen(7, 'wald').objekte), JSON.stringify(Level.holen(7, 'wald').objekte), 'gleiche Saat, gleicher Wald');
});
test('Wald: Hohes fängt Geschosse ab, über Niedriges und Wasser fliegen sie', () => {
  const L = Level.holen(3, 'wald'), S = { zu: null, truemmer: [] }, hoch = L.objekte.find(o => o.hoch), tief = L.objekte.find(o => !o.hoch), b = L.bruecken[0]; assert.equal(Level.an(S, L, hoch.x, hoch.y), Level.HOHES); assert.equal(Level.an(S, L, tief.x, tief.y), Level.NIEDRIG); assert.equal(Level.an(S, L, b.x, b.y), Level.FREI, 'über die Brücke geht es'); let nass = null; for (let y = b.y + 1.8; y < b.y + 6 && !nass; y += 0.25) for (let x = b.x - 2; x < b.x + 2 && !nass; x += 0.25) if (Wald.lesen(L, L.nass, x, y) > 0.4 && Wald.lesen(L, L.rand, x, y) > 0.2) nass = [x, y]; assert.ok(nass); assert.equal(Level.an(S, L, ...nass), Level.NIEDRIG, 'daneben ist Wasser');
});
test('Keiler: prallt der Ansturm gegen ein Hindernis, ist er benommen und nimmt doppelten Schaden', () => {
  const { S, L } = arena('schwert', {}, 3, false), h = S.held, f = L.objekte.find(o => o.bruch && Level.drin(L, Level.raum(L, 'boss'), o.x, o.y)); h.x = f.x - 6; h.y = f.y; const e = gegner(S, 'keiler', f.x + 3, f.y); e.zu = 'sturm'; e.t = 0.62; const l = laufen(S, 30); assert.ok(l.some(q => q.a === 'prall')); assert.equal(e.zu, 'benommen'); assert.equal(S.truemmer.length, 0, 'der Findling hält');
  S.zauber.push({ id: 'lanze', rang: 1, evo: null, cd: 0 }); h.x = e.x + 3; h.y = e.y; const vor = e.leben = e.voll = 500; laufen(S, 1); assert.equal(vor - e.leben, 68);
  const b = arena('schwert', {}, 3, false), r = Level.raum(b.L, 'boss'), k = gegner(b.S, 'keiler', r.auf.x, r.auf.y, 0); b.S.held.x = r.auf.x - 5; b.S.held.y = r.auf.y; k.cd = 0; const m = []; for (let i = 0; i < 40; i++) { Kampf.schritt(b.S, STILL); m.push(...b.S.marken.map(q => q.art)); if (k.zu !== 'duckt' && m.length) break; } assert.ok(m.includes('linie'), 'kündigt sich an');
});
test('Der Wurzelkönig zerbricht einen Findling und ist benommen', () => {
  const { S, L } = arena('schwert', {}, 5, false), f = L.objekte.find(o => o.bruch && Level.drin(L, Level.raum(L, 'boss'), o.x, o.y)), h = S.held; h.x = f.x - 7; h.y = f.y; const e = gegner(S, 'wurzelkoenig', f.x + 3.5, f.y); e.zu = 'sturm'; e.t = 2; const l = laufen(S, 70); assert.ok(l.some(q => q.a === 'findling')); assert.equal(e.zu, 'benommen'); assert.deepEqual(S.truemmer, [f.k]); assert.equal(Level.an(S, L, f.x, f.y), Level.FREI);
});
test('Wegsuche: Kleine und Große kommen um Stämme, Findlinge und Wasser herum zum Ziel', () => {
  for (let saat = 0; saat < 10; saat++) for (const art of ['keiler', 'raubritter', 'wurzelkoenig']) {
    const { S, L } = arena('schwert', {}, saat, false), h = S.held, plaetze = art === 'keiler' ? L.raeume : L.raeume.filter(r => r.art === (art === 'raubritter' ? 'mini' : 'boss')); h.leben = h.voll = 1e6;
    for (const r of plaetze) for (const w of [0.4, 2.4, 3.9, 5.6]) { S.gegner = []; S.marken = []; S.wurzeln = []; S.schuesse = []; h.x = r.auf.x; h.y = r.auf.y; const ein = { x: r.mx + Math.cos(w) * r.rx * 0.7, y: r.my + Math.sin(w) * r.ry * 0.7 }, e = gegner(S, art, ein.x, ein.y); Raum.schieben(S, L, e, 0, 0, e.r); let da = false; for (let i = 0; i < 900 && !da; i++) { const v = Raum.richtung(S, L, e, h, e.r); Raum.schieben(S, L, e, Math.cos(v) * e.tempo / 60, Math.sin(v) * e.tempo / 60, e.r); da = Raum.abstand(e, h) < e.r + 0.6; } assert.ok(da, `${art} hängt fest: Saat ${saat}, ${r.art}, Richtung ${w}, bei ${e.x.toFixed(1)}, ${e.y.toFixed(1)}`); }
  }
});
