// Einzelne Regeln
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden');
const { Kampf, Level, Raum, Zauber, Waffen, Karten } = G, W = Waffen.WERTE, ARTEN = G.KI.gegner.ARTEN, STILL = { x: 0, y: 0, sprint: false };
// Ein leerer Kampf im Raum des Wächters, ohne dass eine Gruppe erscheint
function arena(waffe = 'schwert', gaben = {}, nacht = 'feld', saat = 1003) { const S = Object.assign(Kampf.neu(saat, nacht, waffe), { gaben }), L = Level.von(S), r = Level.raum(L, 'boss'); for (const g of S.gruppen) g.stand = 'besiegt'; S.held.x = r.x + 8.5; S.held.y = r.y + 6.2; return { S, L, r }; }
function gegner(S, art, x, y, w = Math.PI) { const A = ARTEN[art], e = { nr: S.nr++, art, x, y, w, r: A.r, leben: A.leben, voll: A.leben, tempo: A.tempo, schaden: A.schaden, zu: 'lauf', t: 0, cd: 99, offen: 0, bann: 0, traege: 1, sx: 0, sy: 0, blitz: 0, gruppe: 'test', geht: false }; S.gegner.push(e); return e; }
const laufen = (S, n, ein = STILL) => { const l = []; for (let i = 0; i < n; i++) l.push(...Kampf.schritt(S, ein)); return l; };

test('Friedhöfe: jeder Platz ist erreichbar, Start und Tore stimmen', () => {
  for (const nacht of ['feld', 'gruft']) for (let saat = 0; saat < 200; saat++) {
    const L = Level.holen(saat, nacht), S = { zu: null, truemmer: [] }, da = new Set(), q = [Math.floor(L.start.y) * L.breit + Math.floor(L.start.x)]; assert.equal(L.fest[q[0]], 0); da.add(q[0]);
    while (q.length) { const p = q.pop(); for (const d of [1, -1, L.breit, -L.breit]) if (!da.has(p + d) && !Level.zelle(S, L, (p + d) % L.breit, Math.floor((p + d) / L.breit))) { da.add(p + d); q.push(p + d); } }
    for (const r of L.raeume) { let frei = 0, ok = 0; for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.b; i++) if (!L.fest[j * L.breit + i]) { frei++; if (da.has(j * L.breit + i)) ok++; } assert.equal(ok, frei, `Saat ${saat}, ${r.art}`); }
    for (const w of L.wege) for (let j = w.y; j < w.y + w.h; j++) for (let i = w.x; i < w.x + w.b; i++) assert.ok(da.has(j * L.breit + i), `Weg ${w.von}-${w.nach}, Saat ${saat}`);
    const weg = Level.NAECHTE[nacht].weg; assert.ok(L.tore.boss.length >= weg && L.tore.mini.length >= weg * 2); for (const u of L.urnen) assert.ok(da.has(Math.floor(u.y) * L.breit + Math.floor(u.x)));
  }
});
test('Dash: in Laufrichtung, im Stand in Blickrichtung, drei Sekunden Pause', () => {
  const { S } = arena(), x = S.held.x; laufen(S, 1, { x: 0, y: 1, sprint: false }); laufen(S, 1, { x: 0, y: 0, sprint: true }); const y = S.held.y; laufen(S, 12); assert.ok(S.held.y - y > 1.5, 'Blickrichtung unten'); assert.ok(Math.abs(S.held.x - x) < 0.01);
  const vor = S.held.x; laufen(S, 20, { x: 1, y: 0, sprint: true }); assert.ok(S.held.x - vor < 1.6, 'kein zweiter Dash'); laufen(S, 160); assert.equal(S.held.sprintcd, 0);
});
test('Dash: unverwundbar, Ausweichen verkürzt die Pause nicht', () => {
  const { S } = arena(), h = S.held; S.schuesse.push({ x: h.x + 2, y: h.y, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); const l = laufen(S, 14, { x: 1, y: 0, sprint: true });
  assert.ok(!l.some(e => e.a === 'verletzt')); assert.equal(h.leben, 100); assert.ok(h.sprintcd > 2.7);
});
test('Pfad: führt von Platz zu Platz, zweigt zum Nebenraum ab und liegt nur auf freiem Boden', () => {
  for (const nacht of ['feld', 'gruft']) for (let saat = 0; saat < 150; saat++) {
    const L = Level.holen(saat, nacht), p = Level.pfad(L), haupt = p.filter(q => !q.neben), neben = p.filter(q => q.neben), in_ = (q, r) => q.x >= r.x && q.x <= r.x + r.b && q.y >= r.y && q.y <= r.y + r.h;
    for (const q of p) { const k = Math.floor(q.y) * L.breit + Math.floor(q.x); assert.equal(L.boden[k], 1, `${nacht} ${saat}: neben dem Boden`); assert.equal(L.fest[k], Level.FREI, `${nacht} ${saat}: unter einem Hindernis`); }
    for (const r of L.raeume) assert.ok((r.art === 'neben' ? neben : haupt).some(q => in_(q, r)), `${nacht} ${saat}: ${r.art} ohne Pfad`);
    for (const w of L.wege) assert.ok((w.nach === 'neben' ? neben : haupt).some(q => in_(q, w)), `${nacht} ${saat}: Weg nach ${w.nach} ohne Pfad`);
  }
});
test('Säulen fangen Pfeile ab, Grabsteine nicht', () => {
  const { S, L, r } = arena(), h = S.held, s = L.objekte.find(o => o.art === 'saeule' && o.x === r.x + 5 && o.y === r.y + 3); h.x = s.x + 2; h.y = s.y + 0.5; S.schuesse.push({ x: s.x - 2, y: s.y + 0.5, w: 0, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); laufen(S, 60); assert.equal(h.leben, 100);
  S.truemmer.push(s.y * L.breit + s.x); S.schuesse.push({ x: s.x - 2, y: s.y + 0.5, w: 0, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); laufen(S, 60); assert.equal(h.leben, 90, 'ohne Säule trifft er');
});
test('Schildträger: vorn gedeckt, hinten offen, die Lanze bricht den Schild', () => {
  const schaden = (w, vorher) => { const { S } = arena(), e = gegner(S, 'schild', S.held.x + 1.4, S.held.y, w); if (vorher) vorher(S, e); e.traege = 0; const l = laufen(S, 18); assert.ok(l.some(q => q.a === 'treffer' || q.a === 'gedeckt')); return e.voll - e.leben; };
  const vorn = schaden(Math.PI), hinten = schaden(0); assert.ok(hinten > vorn * 3, `${hinten} gegen ${vorn}`);
  const { S } = arena(), e = gegner(S, 'schild', S.held.x + 4, S.held.y); S.zauber.push({ id: 'lanze', rang: 1, evo: null, cd: 0 }); laufen(S, 2); assert.equal(e.voll - e.leben, 68, 'doppelt gegen Schildträger'); assert.ok(e.offen > 1);
});
test('Der Wächter kracht in eine Säule, ist benommen und nimmt doppelten Schaden', () => {
  const { S, L, r } = arena(), h = S.held, s = L.objekte.find(o => o.art === 'saeule' && o.x === r.x + 11 && o.y === r.y + 8); h.x = r.x + 2; h.y = r.y + 1.5; const e = gegner(S, 'waechter', s.x + 5, s.y + 0.5); e.zu = 'sturm'; e.t = 2; e.w = Math.PI;
  const l = laufen(S, 60); assert.ok(l.some(q => q.a === 'saeule')); assert.equal(e.zu, 'benommen'); assert.equal(S.truemmer.length, 1); assert.equal(Level.zelle(S, L, s.x, s.y), Level.FREI);
  S.zauber.push({ id: 'lanze', rang: 1, evo: null, cd: 0 }); h.x = e.x - 4; h.y = e.y; const vorher = e.leben; laufen(S, 1); assert.equal(vorher - e.leben, 68);
});
test('Der Grabritter bleibt nicht zwischen Säule und Wand hängen', () => {
  for (const x of [0.44, 0.7, 1.4]) { const { S, L } = arena('schwert', {}, 'gruft', 1026), r = Level.raum(L, 'mini'), s = L.objekte.find(o => o.art === 'saeule' && o.x === r.x + 15 && o.y === r.y + 8), h = S.held; h.x = s.x - 3.66; h.y = s.y + 1.66; h.leben = h.voll = 1e6; const e = gegner(S, 'ritter', s.x + 1 + x, s.y + 1.4); e.cd = 0; let nah = false; for (let i = 0; i < 480; i++) { Kampf.schritt(S, STILL); nah = nah || Math.hypot(e.x - h.x, e.y - h.y) < 2.4; } assert.ok(nah, `kommt nicht an, Start ${x}`); }
});
test('Schutzaura fängt alle Geschosse, Spiegelaura wirft zurück', () => {
  const { S } = arena(), h = S.held, e = gegner(S, 'schuetze', h.x + 5, h.y); e.cd = 99; S.zauber.push({ id: 'aura', rang: 1, evo: 'a', cd: 0 }); for (const q of [-0.2, 0, 0.2]) S.schuesse.push({ x: h.x + 2, y: h.y + q, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'pfeil', von: e.nr });
  laufen(S, 60); assert.equal(h.leben, 100); assert.ok(e.leben < e.voll, 'Schütze getroffen');
});
test('Schildwurf bevorzugt Schützen und springt weiter', () => {
  const { S } = arena(), h = S.held, k = gegner(S, 'klinge', h.x + 3, h.y + 0.5), s = gegner(S, 'schuetze', h.x + 5, h.y); S.zauber.push({ id: 'schildwurf', rang: 1, evo: null, cd: 0 }); laufen(S, 26); assert.equal(s.leben <= 0 || s.voll - s.leben > 30, true); laufen(S, 20); assert.ok(k.leben < k.voll);
});
test('Keine versteckten Zuschläge: Evolutionen ändern nur, was ihr Text nennt', () => {
  const w = (id, rang, evo) => Zauber.werte({ id, rang, evo }), nennt = { 'boden:a': ['radius', 'langsam'], 'boden:b': ['radius', 'heilt'], 'lanze:a': ['laenge', 'breite', 'durchSaeulen', 'takt'], 'lanze:b': ['bruch', 'schaden'], 'aura:a': ['spiegel'], 'aura:b': ['vergeltung'], 'schildwurf:a': ['spruenge'], 'schildwurf:b': ['spruenge', 'schaden', 'bann'] };
  for (let r = 1; r <= 3; r++) for (const [k, l] of Object.entries(nennt)) { const [id, evo] = k.split(':'), a = w(id, r, null), b = w(id, r, evo); for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) if (typeof (b[n] ?? a[n]) !== 'object' && !l.includes(n)) assert.equal(b[n], a[n], `${k} ändert ${n}`); }
  assert.equal(w('lanze', 1, 'b').schaden, w('lanze', 1, null).schaden * 1.5); assert.equal(w('schildwurf', 1, 'a').spruenge, w('schildwurf', 1, null).spruenge + 4);
  assert.equal(Karten.karte('rang:schildwurf', { zauber: [{ id: 'schildwurf', evo: 'b' }] }).text, 'Mehr Schaden.'); assert.match(Karten.karte('rang:schildwurf', { zauber: [{ id: 'schildwurf', evo: null }] }).text, /Sprung/); assert.match(Zauber.ZAUBER.lanze.text, /Schildträger doppelt/);
});
test('Zahlen in den Kartentexten stimmen mit den Werten überein', () => {
  const t = id => Waffen.GABEN[id].text; for (const [id, muster] of Object.entries({ kraft: `${W.kraft * 100} %`, tanz: `${Math.round((W.tanz - 1) * 100)} %`, segen: `um ${W.segen}\\.`, leben: `^${W.leben} mehr Leben und sofort ${W.heilt} `, atem: `mit ${W.atem} Leben` })) assert.match(t(id), new RegExp(muster), id);
  assert.equal(W.nachhall, 3); assert.match(t('nachhall'), /dritte/); assert.equal(W.sprint, 1); assert.match(t('sprint'), /eine Sekunde/); assert.equal(W.anlauf, 2); assert.match(t('anlauf'), /doppelt/); assert.equal(W.bebenWeit, 5); assert.match(t('beben'), /fünf Schritte/); assert.equal(W.wirbelWeit, 0.5); assert.match(t('wirbel'), /halben Schritt/); assert.equal(1 / W.paradePause, 2); assert.match(t('parade'), /zweimal je Sekunde/);
});
test('Geweihter Boden: Weihefeld verlangsamt, Heilquell heilt', () => {
  const { S } = arena(), h = S.held; gegner(S, 'schild', h.x + 2, h.y); S.zauber.push({ id: 'boden', rang: 1, evo: 'b', cd: 0 }); h.leben = 50; h.schon = 9; laufen(S, 60); assert.ok(h.leben > 51.5);
  const b = arena(), e = gegner(b.S, 'klinge', b.S.held.x + 2, b.S.held.y); b.S.zauber.push({ id: 'boden', rang: 1, evo: 'a', cd: 0 }); laufen(b.S, 2); assert.equal(e.traege, 0.5);
});
test('Heilkugeln heilen und bleiben bei vollem Leben liegen', () => {
  const { S } = arena(), h = S.held; S.kugeln.push({ x: h.x, y: h.y, t: 0 }); laufen(S, 60); assert.equal(S.kugeln.length, 1); assert.ok(Number.isFinite(S.kugeln[0].x)); h.leben = 50; laufen(S, 5); assert.equal(h.leben, 63); assert.equal(S.kugeln.length, 0);
});
test('Schwert: trifft im Bogen, Wirbelhieb rundum und weiter, Klingentanz im Laufen schneller', () => {
  const probe = (gaben, x) => { const { S } = arena('schwert', gaben), h = S.held; gegner(S, 'ritter', h.x + 1.5, h.y); const e = gegner(S, 'ritter', h.x + x, h.y); laufen(S, 10); return e.leben < e.voll; };
  assert.equal(probe({}, -2), false, 'hinten nicht'); assert.equal(probe({ wirbel: 1 }, -2), true, 'rundum'); assert.equal(probe({ wirbel: 1 }, -3.6), false);
  const zahl = (gaben, y) => { const { S } = arena('schwert', gaben), h = S.held, e = gegner(S, 'waechter', h.x + 1.5, h.y); e.cd = 999; e.tempo = 0; let n = 0; for (let i = 0; i < 240; i++) { e.x = h.x + 1.5; e.y = h.y; e.zu = 'lauf'; e.cd = 9; n += Kampf.schritt(S, { x: 0, y: y ? Math.sin(i / 20) > 0 ? 1 : -1 : 0, sprint: false }).filter(q => q.a === 'schlag').length; } return n; };
  assert.ok(zahl({ tanz: 1 }, true) > zahl({}, true) * 1.18); assert.equal(zahl({ tanz: 1 }, false), zahl({}, false), 'im Stand nicht');
});
test('Parade: schlägt Geschosse aus der Luft, aber nicht jedes', () => {
  const { S } = arena('schwert', { parade: 1 }), h = S.held, pfeil = x => S.schuesse.push({ x: h.x + x, y: h.y, w: Math.PI, v: 10, t: 2, schaden: 10, art: 'pfeil', von: 0 }); pfeil(3); const l = laufen(S, 30); assert.ok(l.some(q => q.a === 'parade')); assert.equal(h.leben, 100); laufen(S, 40); pfeil(3); pfeil(3.4); laufen(S, 40); assert.equal(h.leben, 90, 'der zweite kommt durch');
});
test('Hammer: holt aus, wirft um, geht durch Schilde, unterbricht Angriffe', () => {
  const { S } = arena('hammer'), h = S.held, e = gegner(S, 'schild', h.x + 1.6, h.y, Math.PI); e.zu = 'holt'; e.t = 0.6; S.marken.push({ von: e.nr, t: 0, art: 'bogen', dauer: 0.6 }); let l = laufen(S, 20); assert.equal(e.leben, e.voll, 'noch beim Ausholen'); l = laufen(S, 8);
  assert.ok(l.some(q => q.a === 'schlag' && q.n === 1)); assert.equal(e.voll - e.leben, Waffen.WAFFEN.hammer.schaden, 'voller Schaden von vorn'); assert.equal(e.liegt, 1); assert.equal(S.marken.length, 0, 'Angriff abgebrochen'); laufen(S, 20); assert.equal(h.leben, 100); laufen(S, 30); assert.ok(!e.liegt, 'steht wieder auf');
  const b = arena('hammer'), r = gegner(b.S, 'ritter', b.S.held.x + 1.6, b.S.held.y); laufen(b.S, 28); assert.ok(r.leben < r.voll); assert.ok(!r.liegt, 'Große fallen nicht um');
});
test('Hammer: Ein Dash bricht den Schlag ab, danach ist er sofort wieder bereit', () => {
  const { S } = arena('hammer'), h = S.held, e = gegner(S, 'ritter', h.x + 1.5, h.y); laufen(S, 10); assert.ok(h.hieb > 0); const l = laufen(S, 1, { x: 0, y: 1, sprint: true }); assert.ok(l.find(q => q.a === 'sprint').brach); assert.equal(h.hieb, 0); assert.equal(h.cd, 0); assert.equal(e.leben, e.voll);
  const v = arena('hammer'), x = v.S.held.x; gegner(v.S, 'ritter', x + 1.6, v.S.held.y).traege = 0; laufen(v.S, 20, { x: -1, y: 0, sprint: false }); assert.ok(x - v.S.held.x < 4.1 * 20 / 60 * 0.7, 'beim Ausholen langsamer');
});
test('Hammerkarten: Anlauf doppelt, Beben trifft dahinter, Dominostein reißt mit', () => {
  const grund = Waffen.WAFFEN.hammer.schaden, a = arena('hammer', { anlauf: 1 }), h = a.S.held, e = gegner(a.S, 'ritter', h.x + 1.6, h.y); h.anlauf = 1; laufen(a.S, 27); assert.equal(e.voll - e.leben, grund * 2); assert.equal(h.anlauf, 0);
  const b = arena('hammer', { beben: 1 }); gegner(b.S, 'ritter', b.S.held.x + 1.5, b.S.held.y); const f = gegner(b.S, 'ritter', b.S.held.x + 5, b.S.held.y); laufen(b.S, 27); assert.equal(f.voll - f.leben, grund); const b2 = arena('hammer', { beben: 1 }); gegner(b2.S, 'ritter', b2.S.held.x + 1.5, b2.S.held.y); const s = gegner(b2.S, 'schuetze', b2.S.held.x + 5, b2.S.held.y); laufen(b2.S, 27); assert.equal(s.liegt || s.leben <= 0, true, 'fällt um');
  const k = arena('hammer', { kegel: 1 }); gegner(k.S, 'schild', k.S.held.x + 1.6, k.S.held.y); const g = gegner(k.S, 'schild', k.S.held.x + 3.08, k.S.held.y); g.tempo = 0; laufen(k.S, 45); assert.equal(g.voll - g.leben, grund); assert.equal(k.S.bilanz.schaden.kegel, grund); assert.equal(g.liegt, 1);
});
test('Gemeinsame Karten: Nachhall jeder dritte Schlag, Letzter Segen heilt, Geweihte Waffe', () => {
  const { S } = arena('schwert', { nachhall: 1 }), h = S.held, e = gegner(S, 'waechter', h.x + 1.6, h.y); e.tempo = 0; const l = laufen(S, 100); assert.equal(l.filter(q => q.a === 'nachhall').length, Math.floor(l.filter(q => q.a === 'schlag').length / 3));
  const b = arena('schwert', { segen: 1 }), k = gegner(b.S, 'klinge', b.S.held.x + 1.2, b.S.held.y); k.leben = 5; b.S.held.leben = 50; laufen(b.S, 12); assert.equal(b.S.held.leben, 52);
  const c = arena('schwert', { kraft: 2 }), r = gegner(c.S, 'ritter', c.S.held.x + 1.5, c.S.held.y); laufen(c.S, 10); assert.ok(Math.abs(r.voll - r.leben - 14 * 1.7) < 1e-9);
});
test('Karten für dich selbst: Herz, Schritt, Lichtschritt, Zweiter Atem', () => {
  const nimm = (S, k) => { S.phase = 'karten'; S.wahl = [k]; assert.ok(Kampf.waehlen(S, 0)); }, { S } = arena(), h = S.held; h.leben = 40; nimm(S, 'frei:leben'); assert.deepEqual([h.voll, h.leben], [120, 85]); nimm(S, 'frei:sprint'); assert.equal(h.sprintTakt, 2);
  nimm(S, 'frei:licht'); const e = gegner(S, 'ritter', h.x + 1.8, h.y); e.traege = 0; h.cd = 9; h.sprintcd = 0; laufen(S, 12, { x: 1, y: 0, sprint: true }); assert.equal(e.voll - e.leben, W.licht, 'nur einmal je Dash');
  const b = arena(); nimm(b.S, 'frei:atem'); const treffer = () => b.S.schuesse.push({ x: b.S.held.x + 1, y: b.S.held.y, w: Math.PI, v: 10, t: 2, schaden: 500, art: 'pfeil', von: 0 }); treffer(); b.S.held.schon = 0; laufen(b.S, 20); assert.equal(b.S.held.leben, 40); assert.equal(b.S.phase, 'lauf'); b.S.held.schon = 0; treffer(); laufen(b.S, 20); assert.equal(b.S.phase, 'ende');
});
test('Auch ohne Zauber kommen ab der zweiten Auswahl Karten für dich selbst', () => {
  for (const anlass of ['gruppe', 'truhe', 'mini']) {
    let selbst = 0; for (let i = 0; i < 300; i++) { const S = Kampf.neu(i, 'feld', 'schwert'); S.gaben = { tanz: 1 }; const k = Karten.ziehen(S, anlass), da = a => k.some(q => q.startsWith(a)); assert.equal(new Set(k).size, 3); assert.ok(da('waffe') && da('neu')); if (da('frei')) selbst++; }
    assert.ok(selbst > 150 && selbst < 240, `${anlass}: ${selbst} von 300`);
  }
});
test('Karten: je eine für Waffe, Zauber und frei, nie doppelt, nie für die falsche Waffe', () => {
  for (const waffe of Waffen.LISTE) for (let i = 0; i < 300; i++) {
    const S = Kampf.neu(i, i % 2 ? 'feld' : 'gruft', waffe); let k = Karten.ziehen(S, 'gruppe'); const art = a => k.filter(q => q.startsWith(a)).length; assert.equal(new Set(k).size, 3); assert.equal(art('waffe'), 1); assert.equal(art('neu'), 2, 'am Anfang zwei Zauber zur Wahl');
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
  for (const waffe of Waffen.LISTE) { const spiel = (n, laden) => { let S = Kampf.neu(77, 'gruft', waffe, 5); for (let i = 0; i < n; i++) { if (S.phase !== 'lauf') { if (S.phase === 'ende') break; Kampf.waehlen(S, 0); } Kampf.schritt(S, i % 5 ? S.letzte || STILL : (S.letzte = G.KI.spieler.bewegung(S))); if (laden && i % 400 === 0) S = JSON.parse(JSON.stringify(S)); } return JSON.stringify(S); };
  assert.equal(spiel(5000, false), spiel(5000, true)); }
});
