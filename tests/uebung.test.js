// Der Übungsplatz: jeder Schalter tut, was dasteht, und Geschichte und Reise merken nichts davon
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden');
const { Kampf, Level, Schwert, Uebung, Raum } = G, { WAFFEN, TECHNIK: TE } = Schwert, STILL = { x: 0, y: 0 }, AUS = { waffe: 'schwert', dash: 'stich', stossen: 'aus', ausholen: 'aus', gegner: 'puppen' };
// Leerer Platz: Jost steht in der Mitte, nichts steht im Weg, und es kommt niemand
function platz(e = {}) { const S = Uebung.neu(Object.assign({}, AUS, e), 7), L = Level.von(S), h = S.held; S.warten = 1e9; S.truemmer = L.objekte.map(o => o.k); h.x = L.raum.mx; h.y = L.raum.my; h.cd = 0; return { S, L, h }; }
function gegner(S, art, dx, dy, mehr = {}) { const e = Kampf.setzen(S, art, S.held.x + dx, S.held.y + dy, false); return Object.assign(e, { zu: 'lauf', t: 0, cd: 1e9, tempo: 0, w: Math.PI, leben: 1e5, voll: 1e5 }, mehr); }
const laufen = (S, n, ein = STILL) => { const l = []; for (let i = 0; i < n; i++) l.push(...Kampf.schritt(S, i ? { x: ein.x, y: ein.y } : ein)); return l; }, arten = l => l.filter(e => e.a === 'schlag').map(e => e.art), weg = e => e.voll - e.leben, hat = (l, a) => l.some(e => e.a === a);

test('Einstellungen: Fehlendes, Fremdes und Kaputtes wird zur Vorgabe', () => {
  for (const o of [undefined, null, 'x', 5, [], {}, { waffe: 'axt', dash: 3, stossen: true, ausholen: null, gegner: '__proto__' }, { waffe: 'constructor' }]) assert.deepEqual(Uebung.einstellungen(o), Uebung.NORMAL);
  assert.deepEqual(Uebung.einstellungen(AUS), AUS); assert.deepEqual(Uebung.einstellungen({ waffe: 'schwert', mehr: 1 }), Object.assign({}, Uebung.NORMAL, { waffe: 'schwert' }));
  for (const [k, w] of Object.entries(Uebung.WAHL)) { assert.ok(w.werte[Uebung.NORMAL[k]], k); for (const [v, [t, text]] of Object.entries(w.werte)) { assert.ok(t.length <= 13, v); if (k !== 'gegner') assert.ok(/\.$/.test(text) && text.length < 125, v); } }
  for (const g of Object.keys(Uebung.WAHL.gegner.werte)) assert.ok(g === 'puppen' || Uebung.TRUPPS[g], g);
});
test('Alles aus mit dem Schwert: gekämpft wird wie in der Geschichte, nur der Stich trifft härter', () => {
  const { S } = platz(), e = gegner(S, 'strolch', 1.5, 0); assert.deepEqual(arten(laufen(S, 120)).slice(0, 4), ['hieb', 'rueck', 'schluss', 'hieb']);
  for (const a of ['hieb', 'rueck', 'schluss']) assert.deepEqual(Schwert.werte(S, a), Schwert.SCHLAG[a]); assert.ok(weg(e) > 0);
  const b = platz(), z = gegner(b.S, 'strolch', 4, 0); const l = laufen(b.S, 40, { x: 1, y: 0, sprint: true }); assert.equal(arten(l)[0], 'stich'); assert.ok(!hat(l, 'rempelt')); assert.ok(weg(z) > 0);
});
test('Zweihänder: reicht einen halben Schritt weiter, trifft härter, schlägt langsamer und bremst', () => {
  const A = WAFFEN.schwert.schlaege, B = WAFFEN.zwei.schlaege; for (const a of ['hieb', 'rueck', 'schluss', 'stich', 'rund', 'wucht']) { assert.ok(B[a].reich - A[a].reich >= 0.45 && B[a].reich - A[a].reich <= 0.75, a); assert.ok(B[a].schaden > A[a].schaden, a); assert.ok(B[a].takt > A[a].takt * 1.3, a); }
  const s = platz(), z = platz({ waffe: 'zwei' }), d = A.hieb.reich + 0.35 + 0.1; for (const p of [s, z]) p.e = gegner(p.S, 'wolf', d, 0); laufen(s.S, 60); laufen(z.S, 60); assert.equal(weg(s.e), 0); assert.ok(weg(z.e) > 0);
  const gang = p => { gegner(p.S, 'wolf', 0, 1.2); const x = p.h.x; laufen(p.S, 20, { x: 1, y: 0 }); return p.h.x - x; }; assert.ok(gang(platz({ waffe: 'zwei' })) < gang(platz()) * 0.9);
});
test('Rundumschlag: nach dem Dash trifft der nächste Schlag alle rundum', () => {
  for (const waffe of ['schwert', 'zwei']) { const { S, h } = platz({ waffe, dash: 'rund' }); laufen(S, 1, { x: 1, y: 0, sprint: true }); while (h.sprint > 0) laufen(S, 1); const l4 = [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].map(([x, y]) => gegner(S, 'strolch', x, y)), l = laufen(S, 20); assert.deepEqual(arten(l), ['rund']); for (const e of l4) assert.equal(weg(e), WAFFEN[waffe].schlaege.rund.schaden); }
});
test('Stich gegen Starke, Rundumschlag gegen viele: ohne Sonderregel, nur durch Schaden und Reichweite', () => {
  const nachDash = (e, l) => { const { S, h } = platz(e); laufen(S, 1, { x: 1, y: 0, sprint: true }); while (h.sprint > 0) laufen(S, 1); const g = l.map(([art, x, y, mehr]) => gegner(S, art, x, y, mehr)), m = laufen(S, 20); assert.deepEqual(arten(m), [e.dash]); return g; };
  for (const waffe of ['schwert', 'zwei']) { const W = WAFFEN[waffe].schlaege; for (const art of ['strolch', 'schildner', 'dornfels']) { assert.equal(weg(nachDash({ waffe, dash: 'stich' }, [[art, 2, 0]])[0]), W.stich.schaden, art); assert.equal(weg(nachDash({ waffe, dash: 'rund' }, [[art, 2, 0]])[0]), W.rund.schaden, art); }
    const [a, b] = nachDash({ waffe, dash: 'stich' }, [['strolch', 1.6, 0], ['strolch', 0, 2]]); assert.ok(weg(a) > 0); assert.equal(weg(b), 0, 'schmal'); assert.ok(W.stich.schaden > W.rund.schaden * 1.5 && W.stich.schaden < W.rund.schaden * 2.5, 'ab zwei bis drei lohnt sich der Rundumschlag'); assert.equal(nachDash({ waffe, dash: 'rund' }, [['wolf', 2, 0, { leben: 36, voll: 36 }]])[0].leben <= 0, true, 'ein Wolf fällt beim ersten Treffer'); }
});
test('Wölfe springen einem Stich aus, den sie kommen sehen, aber nicht zweimal kurz hintereinander, nicht geduckt und nicht vor einem Rundumschlag', () => {
  const stoss = (p, e, dx = 2, dy = 0, blick = 0) => { Object.assign(e, { x: p.h.x + dx, y: p.h.y + dy, sx: 0, sy: 0, w: Math.atan2(-dy, -dx) + blick }); Object.assign(p.h, { nach: 1, cd: 0, hieb: 0, folge: 0 }); const vor = weg(e), l = laufen(p.S, 20); assert.deepEqual(arten(l), [p.S.technik.dash]); return { l, weg: weg(e) - vor }; };
  for (const waffe of ['schwert', 'zwei']) for (const [dx, dy] of [[2, 0], [2.6, 0.3], [0, 1.5], [-1.2, -1.2]]) { const W = WAFFEN[waffe].schlaege, p = platz({ waffe }), e = gegner(p.S, 'wolf', dx, dy), a = stoss(p, e, dx, dy); assert.ok(hat(a.l, 'weicht')); assert.equal(a.weg, 0, `${waffe} ${dx},${dy}`); assert.ok(e.zu === 'lauf');
    const b = stoss(p, e, dx, dy); assert.ok(!hat(b.l, 'weicht')); assert.equal(b.weg, W.stich.schaden, 'der zweite sitzt'); laufen(p.S, 170, { x: 0, y: -0.01 }); assert.ok(hat(stoss(p, e, dx, dy).l, 'weicht'), 'später wieder');
    const q = platz({ waffe }), f = gegner(q.S, 'wolf', 2, 0, { zu: 'schlag', t: 9 }); assert.equal(stoss(q, f).weg, W.stich.schaden, 'ruht gerade aus'); const r = platz({ waffe, dash: 'rund' }), g = gegner(r.S, 'wolf', 2, 0), c = stoss(r, g); assert.ok(!hat(c.l, 'weicht')); assert.equal(c.weg, W.rund.schaden); }
  // Von der Seite und von hinten sitzt er. Dorthin kommt man, indem man mitten durch den Wolf stürmt, denn er dreht sich nur langsam um. Wer nur auf ihn zustürmt, verfehlt ihn
  for (const [blick, aus] of [[1.2, true], [-1.2, true], [1.9, false], [-1.9, false], [Math.PI, false]]) { const p = platz(), e = gegner(p.S, 'wolf', 2, 0), a = stoss(p, e, 2, 0, blick); assert.equal(hat(a.l, 'weicht'), aus, `Blick ${blick}`); assert.equal(a.weg > 0, !aus, `Blick ${blick}`); }
  for (const [w, sitzt] of [[0, true], [0.1, true], [0.8, false], [1, false]]) for (const waffe of ['schwert', 'zwei']) { const p = platz({ waffe }), e = gegner(p.S, 'wolf', 1.8, 0), ein = { x: Math.cos(w), y: Math.sin(w) }; p.h.cd = 0.3; laufen(p.S, 1, Object.assign({ sprint: true }, ein)); const l = []; for (let i = 0; i < 60 && !hat(l, 'schlag'); i++) l.push(...laufen(p.S, 1, ein)); assert.deepEqual(arten(l), ['stich']); assert.equal(hat(l, 'weicht'), !sitzt, `Dash ${w} ${waffe}`); assert.equal(weg(e) > 0, sitzt, `Dash ${w} ${waffe}`); }
  const o = platz(); o.S.technik = undefined; const e = gegner(o.S, 'wolf', 2, 0); o.h.nach = 1; const l = laufen(o.S, 12); assert.ok(!hat(l, 'weicht')); assert.equal(weg(e), Schwert.SCHLAG.stich.schaden, 'Geschichte und Reise wie bisher');
});
test('Rempler: Der Dash wirft um, am Boden gibt es doppelten Schaden, danach kommt kein Stich', () => {
  const { S, h } = platz({ waffe: 'zwei', dash: 'rempler' }), e = gegner(S, 'strolch', 1.6, 0), l = laufen(S, 12, { x: 1, y: 0, sprint: true }); assert.equal(l.filter(m => m.a === 'rempelt').length, 1); assert.equal(e.zu, 'benommen'); assert.ok(e.liegt); assert.equal(weg(e), WAFFEN.zwei.schlaege.rempler.schaden); assert.equal(h.leben, h.voll);
  const vor = weg(e); e.sx = e.sy = h.hieb = h.cd = h.folge = 0; e.x = h.x + 1.5; e.y = h.y; const m = laufen(S, 30); assert.equal(arten(m)[0], 'hieb'); assert.equal(weg(e) - vor, WAFFEN.zwei.schlaege.hieb.schaden * 2); laufen(S, 90); assert.ok(e.zu !== 'benommen', 'steht wieder auf');
});
test('Stoßen: Schwere Schläge schleudern fort, ein Anprall macht beide benommen', () => {
  const wurf = stossen => { const p = platz({ waffe: 'zwei', stossen }), e = gegner(p.S, 'strolch', 1.6, 0), x = e.x; p.h.folge = 2; p.h.ruhe = 0; laufen(p.S, 45); return e.x - x; }; assert.ok(wurf('an') > wurf('aus') * 1.8 && wurf('an') > 2);
  const { S, h } = platz({ waffe: 'zwei', stossen: 'an' }), a = gegner(S, 'strolch', 1.6, 0), b = gegner(S, 'strolch', 4.3, 0); h.folge = 2; h.ruhe = 0; const l = laufen(S, 30); assert.ok(hat(l, 'anprall')); for (const e of [a, b]) assert.equal(e.zu, 'benommen'); assert.ok(weg(a) >= WAFFEN.zwei.schlaege.schluss.schaden + WAFFEN.zwei.prall); assert.ok(weg(b) > 0);
  const c = platz({ waffe: 'zwei' }), d = gegner(c.S, 'strolch', 1.6, 0); gegner(c.S, 'strolch', 4.3, 0); c.h.folge = 2; c.h.ruhe = 0; assert.ok(!hat(laufen(c.S, 30), 'anprall')); assert.ok(d.zu !== 'benommen');
});
test('Ausholen: Im Stehen wächst die Kraft, voll geladen schlägt Jost von selbst, sobald jemand nah genug ist', () => {
  for (const waffe of ['schwert', 'zwei']) {
    const { S, h } = platz({ waffe, ausholen: 'an' }), W = WAFFEN[waffe], e = gegner(S, 'strolch', 1.5, 0), n = Math.ceil((TE.still + W.holt) * 60), l = laufen(S, n - 3); assert.deepEqual(arten(l), [], 'schlägt nicht vorher'); assert.equal(l.filter(m => m.a === 'holtaus').length, 1); const m = laufen(S, 20); assert.ok(hat(m, 'geladen')); assert.deepEqual(arten(m), ['wucht']); assert.equal(weg(e), W.schlaege.wucht.schaden); assert.equal(h.kraft, 0);
    const b = platz({ waffe, ausholen: 'an' }); laufen(b.S, n + 60); assert.equal(b.h.kraft, 1, 'hält, solange er steht'); const z = gegner(b.S, 'strolch', 2, 0); assert.deepEqual(arten(laufen(b.S, 15)), ['wucht']); assert.ok(weg(z) > 0);
  }
});
test('Ausholen: Im Laufen trägt er den Wuchthieb ein Stück mit, zu wenig Kraft verpufft', () => {
  const lade = s => { const p = platz({ waffe: 'zwei', ausholen: 'an' }); laufen(p.S, Math.round(s * 60)); return p; }, voll = TE.still + WAFFEN.zwei.holt + 0.05;
  const a = lade(voll), e = gegner(a.S, 'strolch', 5, 0), l = laufen(a.S, 50, { x: 1, y: 0 }); assert.equal(arten(l)[0], 'wucht'); assert.equal(weg(e), WAFFEN.zwei.schlaege.wucht.schaden);
  const halb = lade(TE.still + WAFFEN.zwei.holt * 0.6), f = gegner(halb.S, 'strolch', 4.6, 0); assert.equal(arten(laufen(halb.S, 50, { x: 1, y: 0 }))[0], 'wucht'); assert.ok(weg(f) < WAFFEN.zwei.schlaege.wucht.schaden * 0.8 && weg(f) > WAFFEN.zwei.schlaege.hieb.schaden);
  const kurz = lade(TE.still + WAFFEN.zwei.holt * (TE.mindest - 0.15)); laufen(kurz.S, 2, { x: 1, y: 0 }); assert.equal(kurz.h.kraft, 0);
  const lang = lade(voll); for (let i = 0; i < Math.ceil(TE.haelt * 60) + 2; i++) laufen(lang.S, 1, { x: Math.cos(i / 9), y: Math.sin(i / 9) }); assert.equal(lang.h.kraft, 0, 'hält nicht ewig');
  // Der Ring zeigt die Zeit, die wirklich bleibt: voll anderthalb Sekunden, sonst entsprechend kürzer. Am Ende gibt es eine Meldung, Stehenbleiben füllt ihn wieder
  const kreis = (p, n) => { const l = []; for (let i = 0; i < n; i++) l.push(...laufen(p.S, 1, { x: Math.cos(i / 9), y: Math.sin(i / 9) })); return l; }; for (const [s, anteil] of [[voll, 1], [TE.still + WAFFEN.zwei.holt * 0.6, 0.6]]) { const p = lade(s); assert.ok(Math.abs(p.h.traegt / TE.haelt - anteil) < 0.03, 'Ring so voll wie das Ausholen'); const n = Math.round(p.h.traegt * 60); assert.ok(!hat(kreis(p, n - 2), 'verpufft')); assert.ok(p.h.kraft > 0); assert.ok(hat(kreis(p, 4), 'verpufft')); assert.equal(p.h.kraft, 0); }
  const w = lade(voll); kreis(w, 60); assert.ok(w.h.traegt < 0.6); laufen(w.S, 30); assert.ok(w.h.traegt > TE.haelt - 0.01); assert.ok(!hat(laufen(kurz.S, 1, { x: 1, y: 0 }), 'verpufft'));
});
test('Schalten wirkt sofort, andere Gegner räumen den Platz', () => {
  const { S, h } = platz({ ausholen: 'an' }); gegner(S, 'wolf', 4, 0); laufen(S, 30); assert.ok(h.kraft > 0); Uebung.stellen(S, Object.assign({}, AUS, { waffe: 'zwei' })); assert.equal(S.technik.waffe, 'zwei'); assert.equal(h.kraft, 0); assert.equal(S.gegner.length, 1);
  Uebung.stellen(S, Object.assign({}, AUS, { gegner: 'woelfe' })); assert.equal(S.gegner.length, 0); laufen(S, 90); assert.equal(S.gegner.length, 5); assert.ok(S.gegner.every(e => e.art === 'wolf'));
});
test('Eine Gruppe nach der anderen: geschafft, geheilt, und die nächste kommt. Zu holen gibt es nichts', () => {
  for (const g of Object.keys(Uebung.WAHL.gegner.werte)) {
    const S = Uebung.neu(Object.assign({}, AUS, { gegner: g }), 5), h = S.held; laufen(S, 80); const n = S.gegner.length, mind = g === 'starke' ? 2 : 4; assert.ok(n >= mind && n <= 12, g); assert.equal(S.gegner.every(e => e.haupt), g === 'starke'); h.leben = 40; for (const e of S.gegner) { e.zu = 'lauf'; e.leben = 1; e.panzer = 0; e.x = h.x + 1; e.y = h.y; } const l = laufen(S, 90); const m = l.find(e => e.a === 'geschafft'); assert.ok(m && m.zeit > 0, g); assert.equal(h.leben, h.voll); assert.equal(S.drops.length + S.muenzen, 0); laufen(S, 150); assert.ok(S.gegner.length >= mind, 'nächste Gruppe');
  }
});
test('Verlieren geht nicht: Jost fällt um, steht auf und ist wieder ganz', () => {
  for (const g of ['woelfe', 'gemischt']) {
    const S = Uebung.neu(Object.assign({}, AUS, { gegner: g }), 5), h = S.held; laufen(S, 70); h.leben = 1; h.schon = 0; S.schuesse.push({ x: h.x + 0.5, y: h.y, w: Math.PI, v: 9, t: 2, schaden: 50, art: 'bolzen', von: 'wilderer' }); const l = laufen(S, 20, { x: 0.01, y: 0 }); assert.ok(hat(l, 'umgefallen'), g); assert.equal(S.phase, 'lauf'); assert.equal(S.gegner.length, 0); const x = h.x; laufen(S, 30, { x: 1, y: 0 }); assert.equal(h.x, x, 'liegt'); laufen(S, 70); assert.equal(h.liegt, 0); assert.equal(h.leben, h.voll); laufen(S, 90); assert.ok(S.gegner.length);
  }
});
test('Übt man lange und wild, bleibt alles heil: nichts im Gebüsch, keine krummen Zahlen, gleicher Ablauf bei gleichem Würfel', () => {
  const spiel = (e, saat) => {
    const S = Uebung.neu(e, saat), L = Level.von(S), h = S.held; let z = saat; const w = () => (z = Math.imul(z, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff; let ein = STILL;
    for (let i = 0; i < 2400; i++) { if (i % 24 === 0) ein = w() < 0.3 ? STILL : { x: Math.cos(w() * 6.28), y: Math.sin(w() * 6.28) }; Kampf.schritt(S, { x: ein.x, y: ein.y, sprint: i % 50 === 0 }); if (i % 20 === 0) { assert.ok(S.gegner.length <= 12); for (const k of [h, ...S.gegner]) assert.ok(Number.isFinite(k.x + k.y + k.leben) && Math.abs(k.x - L.raum.mx) < 20 && Math.abs(k.y - L.raum.my) < 14, JSON.stringify(k)); } }
    assert.equal(S.phase, 'lauf'); return JSON.stringify(S);
  };
  for (const waffe of ['schwert', 'zwei']) for (const dash of ['stich', 'rund', 'rempler']) for (const gegner of ['puppen', 'schilde', 'starke', 'gemischt']) spiel({ waffe, dash, stossen: 'an', ausholen: 'an', gegner }, 11);
  const e = Uebung.einstellungen({ gegner: 'gemischt' }); assert.equal(spiel(e, 3), spiel(e, 3));
});
test('Die Reise kennt keine Technik, und der Übungsplatz verändert die Geschichte nicht', () => {
  const S = Kampf.neu(3); assert.ok(!('technik' in S) && !S.uebung); for (const a of Object.keys(Schwert.SCHLAG)) assert.deepEqual(Schwert.werte(S, a), Schwert.SCHLAG[a]); laufen(S, 120, { x: 1, y: 0, sprint: true }); for (const k of ['kraft', 'still', 'traegt', 'wucht', 'gerempelt']) assert.ok(!S.held[k], k);
  const T = G.Geschichte.neu(3); assert.ok(!T.uebung); assert.deepEqual(T.technik, { waffe: 'schwert', dash: 'stich', stossen: false, ausholen: false }); const alles = JSON.stringify(Object.values(G.Geschichte.ORTE)); assert.ok(!alles.includes('uebung')); assert.ok(Raum);
});
