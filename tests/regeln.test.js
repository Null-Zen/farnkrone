// Einzelne Regeln
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden');
const { Kampf, Level, Gunst, Schwert, Wald, Raum } = G, H = Schwert.HELD, B = Schwert.SCHLAG, ARTEN = G.KI.gegner.ARTEN, STILL = { x: 0, y: 0 };
// Auf der Grenzbrücke, ohne dass der Ritter kommt. Der Held steht in der Mitte, Grenzsteine und Krüge sind weg
function arena(gaben = {}, kunst = [], saat = 3) {
  const S = Kampf.neu(saat); S.ort.nr = 10; S.wege = [{ art: 'boss', lohn: 'boss', haupt: false }]; S.ziel = 0; for (const [id, r] of Object.entries(gaben)) S.gaben[id] = { r, s: 1 }; S.kunst = kunst; Kampf.wechseln(S);
  const L = Level.von(S), h = S.held; S.warten = 1e9; S.truemmer = L.objekte.map(o => o.k); S.urnen = []; S.faesser = []; h.x = L.raum.mx; h.y = L.raum.my; h.cd = 0; return { S, L, h };
}
// Ein Gegner, der nichts tut. zaeh: übersteht alles
function gegner(S, art, dx, dy, { haupt = false, w = Math.PI, zaeh = true } = {}) { const e = Kampf.setzen(S, art, S.held.x + dx, S.held.y + dy, haupt); Object.assign(e, { zu: 'lauf', t: 0, cd: 1e9, tempo: 0, w }); if (zaeh) e.leben = e.voll = 5000; return e; }
const laufen = (S, n, ein = STILL) => { const l = []; for (let i = 0; i < n; i++) l.push(...Kampf.schritt(S, i ? { x: ein.x, y: ein.y } : ein)); return l; }, weg = e => e.voll - e.leben, schuss = (S, x, schaden = 10) => S.schuesse.push({ x: S.held.x + x, y: S.held.y, w: Math.PI, v: 10, t: 2, schaden, art: 'pfeil', von: 0 });
const schlaege = l => l.filter(e => e.a === 'schlag').map(e => e.art);

test('Dash: in Laufrichtung, im Stand in Blickrichtung, zwei auf Vorrat, einzeln nachgeladen', () => {
  const { S, h } = arena(), x = h.x; laufen(S, 1, { x: 0, y: 1 }); const y = h.y; laufen(S, 12, { x: 0, y: 0, sprint: true }); assert.ok(h.y - y > 2, 'Blickrichtung unten'); assert.ok(Math.abs(h.x - x) < 0.01); assert.equal(h.dashs, 1);
  laufen(S, 12, { x: -1, y: 0, sprint: true }); assert.ok(x - h.x > 2); assert.equal(h.dashs, 0); const vor = h.x; const l = laufen(S, 6, { x: 0, y: 0, sprint: true }); assert.ok(!l.some(e => e.a === 'sprint'), 'leer'); assert.ok(Math.abs(h.x - vor) < 0.01);
  laufen(S, Math.ceil(H.dashTakt * 60)); assert.equal(h.dashs, 1); laufen(S, Math.ceil(H.dashTakt * 60)); assert.equal(h.dashs, 2); laufen(S, 200); assert.equal(h.dashs, 2);
});
test('Dash: kurz unverwundbar, auch gegen einen Ring', () => {
  const { S, h } = arena(); schuss(S, 1.5); S.ringe.push({ x: h.x + 2, y: h.y, r: 1, v: 6.4, bis: 13, schaden: 12, traf: 0 }); const l = laufen(S, 13, { x: 1, y: 0, sprint: true }); assert.ok(!l.some(e => e.a === 'verletzt')); assert.equal(h.leben, h.voll);
  const b = arena(); schuss(b.S, 1); laufen(b.S, 13); assert.equal(b.h.leben, b.h.voll - 10);
});
test('Schwert: zwei Hiebe, dann der Abschluss, nach einer Pause von vorn', () => {
  const { S, h } = arena(), e = gegner(S, 'dornfels', 1.5, 0); assert.deepEqual(schlaege(laufen(S, 120)).slice(0, 5), ['hieb', 'rueck', 'schluss', 'hieb', 'rueck']); assert.ok(weg(e) >= B.hieb.schaden * 2 + B.schluss.schaden);
  h.folge = 2; h.ruhe = Schwert.FENSTER + 0.1; h.cd = 0; h.hieb = 0; assert.equal(schlaege(laufen(S, 20))[0], 'hieb');
});
test('Schwert: trifft nach vorn, nicht nach hinten, schlägt auch im Laufen', () => {
  const { S } = arena(), vorn = gegner(S, 'dornfels', 1.4, 0), hinten = gegner(S, 'dornfels', -1.9, 0); laufen(S, 8); assert.equal(weg(vorn), B.hieb.schaden); assert.equal(weg(hinten), 0);
  const b = arena(); gegner(b.S, 'dornfels', 1.2, 1); assert.ok(schlaege(laufen(b.S, 20, { x: 0, y: 1 })).length, 'im Laufen');
});
test('Stich: der erste Schlag gleich nach einem Dash, lang und schmal', () => {
  const { S } = arena(), e = gegner(S, 'dornfels', 5.6, 0), neben = gegner(S, 'dornfels', 5, 1.9); const l = laufen(S, 30, { x: 1, y: 0, sprint: true }); assert.equal(schlaege(l)[0], 'stich'); assert.ok(weg(e) >= B.stich.schaden); assert.ok(weg(neben) < weg(e) || weg(neben) === 0);
  const b = arena(); laufen(b.S, 11, { x: 1, y: 0, sprint: true }); laufen(b.S, 30); gegner(b.S, 'dornfels', 1.4, 0); assert.equal(schlaege(laufen(b.S, 12))[0], 'hieb', 'zu spät für den Stich');
});
test('Abschluss und Stich brechen Angriffe kleiner Gegner ab, Hiebe und Große nicht', () => {
  const probe = (art, folge, haupt) => { const { S, h } = arena(), e = gegner(S, art, 1.4, 0, { haupt }); e.zu = 'holt'; e.t = 9; if (haupt) e.panzer = e.pvoll = 5000; S.marken.push({ von: e.nr, x: e.x, y: e.y, t: 0, dauer: 9, art: 'kreis', r: 1 }); h.folge = folge; h.ruhe = 0; laufen(S, 11); return [e.zu, S.marken.length]; };
  assert.deepEqual(probe('strolch', 2), ['lauf', 0]); assert.deepEqual(probe('strolch', 0), ['holt', 1]); assert.deepEqual(probe('zoellner', 2), ['holt', 1]); assert.deepEqual(probe('strolch', 2, true), ['holt', 1], 'Hauptmann in Rüstung');
});
test('Schildknecht: vorn gedeckt, hinten offen, der Abschluss schlägt den Schild beiseite', () => {
  const probe = (w, folge) => { const { S, h } = arena(), e = gegner(S, 'schildner', 1.4, 0, { w }); h.folge = folge; h.ruhe = 0; const l = laufen(S, 11); return [weg(e), l.some(q => q.a === 'gedeckt'), e.offen > 0]; };
  assert.deepEqual(probe(Math.PI, 0), [0, true, false]); assert.deepEqual(probe(0, 0), [B.hieb.schaden, false, false]); assert.deepEqual(probe(Math.PI, 2), [B.schluss.schaden, false, true]);
});
test('Hauptmann: erst die Rüstung, sie bricht und er ist benommen', () => {
  const { S } = arena(), e = gegner(S, 'strolch', 1.4, 0, { haupt: true, zaeh: false }); assert.ok(e.panzer > 0 && e.haupt); e.panzer = 10; const l = laufen(S, 8); assert.ok(l.some(q => q.a === 'gebrochen')); assert.equal(e.zu, 'benommen'); assert.equal(e.leben, e.voll, 'der Rest geht verloren');
});
test('Benommen: wehrt sich nicht und nimmt doppelten Schaden, egal wovon', () => {
  for (const art of ['strolch', 'zoellner']) { const { S, L } = arena(), e = gegner(S, art, 4, 0); e.zu = 'benommen'; e.t = 1; Kampf.treffen(S, L, e, 20, { x: 0, y: 0, quelle: 'schwert' }); assert.equal(weg(e), 40, art); Kampf.treffen(S, L, e, 20, { x: 0, y: 0, quelle: 'glut', still: true }); assert.equal(weg(e), 80); laufen(S, 62); assert.notEqual(e.zu, 'benommen'); }
});
test('Schmiedekunst: jede verändert das Schwert so, wie es dasteht', () => {
  const W = Schwert.WERTE, t = k => Schwert.KUNST[k].text; assert.equal(W.langklinge, 0.5); assert.match(t('langklinge'), /halben Schritt/); assert.equal(W.lanzeWeit, 2); assert.match(t('lanzenstich'), /zwei Schritte.*doppelten/); assert.equal(W.lanzeHart, 2); assert.equal(W.welleWeit, 5); assert.match(t('klingenwelle'), new RegExp(`fünf Schritte.*<b>${W.welle}<`));
  const reicht = (kunst, x) => { const { S } = arena({}, kunst), e = gegner(S, 'dornfels', x, 0); laufen(S, 10); return weg(e) > 0; }, x = B.hieb.reich + ARTEN.dornfels.r + 0.3; assert.equal(reicht([], x), false); assert.equal(reicht(['langklinge'], x), true);
  const z = arena({}, ['zweitakt']); gegner(z.S, 'dornfels', 1.4, 0); assert.deepEqual(schlaege(laufen(z.S, 60)).slice(0, 3), ['hieb', 'schluss', 'hieb']);
  const rund = kunst => { const { S, h } = arena({}, kunst); gegner(S, 'dornfels', 1.4, 0); const e = gegner(S, 'dornfels', -2, 0); h.folge = 2; h.ruhe = 0; laufen(S, 11); return weg(e); }; assert.equal(rund([]), 0); assert.equal(rund(['wirbel']), B.schluss.schaden);
  const a = Schwert.werte({ kunst: ['lanzenstich'] }, 'stich'); assert.deepEqual([a.reich, a.schaden], [B.stich.reich + 2, B.stich.schaden * 2]);
  const w = arena({}, ['klingenwelle']); gegner(w.S, 'dornfels', 1.4, 0); const f = gegner(w.S, 'dornfels', 4.5, 0); laufen(w.S, 30); assert.equal(weg(f), W.welle);
});

// ---------- Gaben ----------
const G1 = (id, r = 0) => Gunst.rechne(id, r, 1);
test('Jede Gabe für Hieb, Abschluss, Dash und Ruf macht den Schaden, der dasteht', () => {
  const probe = (id, dx = 1.4) => { const { S, h } = arena({ [id]: 0 }), e = gegner(S, 'strolch', dx, 0); e.tempo = 0; h.ruf = 100; return { S, h, e }; }, von = (S, q) => Math.round(S.bilanz.schaden[q] || 0);
  let p = probe('glutklinge'); laufen(p.S, 10); p.h.cd = 99; laufen(p.S, 200); assert.ok(Math.abs(von(p.S, 'glut') - G1('glutklinge')) <= G1('glutklinge') / 6 + 1, 'Glut ' + von(p.S, 'glut'));
  for (const id of ['funkenschlag', 'glockenschlag', 'boee']) { p = probe(id); p.h.folge = 2; p.h.ruhe = 0; laufen(p.S, 10); p.h.cd = 99; laufen(p.S, 40); assert.equal(von(p.S, id), G1(id), id); }
  p = probe('nachklang'); laufen(p.S, 8); p.h.cd = 99; laufen(p.S, 50); assert.equal(von(p.S, 'nachklang'), 0, 'erst nach einer Sekunde'); laufen(p.S, 20); assert.equal(von(p.S, 'nachklang'), G1('nachklang'));
  p = probe('faehrte'); p.h.folge = 2; p.h.ruhe = 0; laufen(p.S, 10); const vor = weg(p.e); p.h.cd = 0; laufen(p.S, 40); assert.equal(weg(p.e) - vor >= B.hieb.schaden + G1('faehrte'), true);
  for (const id of ['falkenstoss', 'windsprung', 'droehnen']) { p = probe(id, id === 'droehnen' ? 1.5 : 3.4); p.h.cd = 99; laufen(p.S, 40, { x: id === 'droehnen' ? 0 : 1, y: id === 'droehnen' ? 1 : 0, sprint: true }); assert.equal(von(p.S, id), G1(id), id); }
  p = probe('feuerspur', 2); laufen(p.S, 1, { x: 1, y: 0, sprint: true }); p.h.cd = 99; laufen(p.S, 130); assert.ok(Math.abs(von(p.S, 'feuerspur') - G1('feuerspur') * 2) <= G1('feuerspur') * 0.45, 'Feuerspur ' + von(p.S, 'feuerspur'));
  for (const [id, soll] of [['esse', 5], ['muehlsturm', 4], ['schwarm', 10], ['gelaeut', 1]]) { p = probe(id); p.h.cd = 1e9; laufen(p.S, 330, { x: 0, y: 0, ruf: true }); assert.ok(Math.abs(von(p.S, id) - G1(id) * soll) <= G1(id) * 0.3, `${id} ${von(p.S, id)}`); assert.equal(p.h.ruf < 100, true); }
});
test('Falkenauge ist so oft kritisch, wie es dasteht, und kritisch ist dreifach', () => {
  const { S } = arena({ adlerauge: 2 }); gegner(S, 'dornfels', 1.4, 0).leben = 1e6; let n = 0, k = 0; for (let i = 0; i < 9000; i++) for (const e of Kampf.schritt(S, STILL)) if (e.a === 'treffer' && e.schlag !== 'schluss') { n++; if (e.krit) { k++; assert.equal(e.wert, B.hieb.schaden * 3); } }
  assert.ok(Math.abs(k / n * 100 - G1('adlerauge', 2)) < 7, `${k} von ${n}`); assert.equal(Kampf.KRIT, 3); assert.match(Gunst.LEUTE.wilda.regel, /dreifach/);
});
test('Wind: stößt fort, der Anprall schadet und mit Hartem Anprall benommen', () => {
  const probe = gaben => { const { S } = arena(gaben), e = gegner(S, 'strolch', 1.4, 0), z = gegner(S, 'dornfels', 3.6, 0); z.leben = z.voll; laufen(S, 8); S.held.cd = 99; const l = laufen(S, 20); return { S, e, l }; }; let p = probe({ rueckenwind: 0 }); assert.ok(p.l.some(q => q.a === 'anprall')); assert.equal(p.S.bilanz.schaden.anprall, G1('rueckenwind')); assert.notEqual(p.e.zu, 'benommen'); p = probe({ rueckenwind: 0, prallschlag: 0 }); assert.equal(p.e.zu, 'benommen');
  const b = arena({ windsprung: 0 }); schuss(b.S, 5); laufen(b.S, 12, { x: 1, y: 0, sprint: true }); assert.equal(b.S.schuesse.length, 0, 'bläst Geschosse weg');
});
test('Nebenher: jede Gabe tut, was dasteht', () => {
  let { S, h } = arena({ haertung: 0 }); schuss(S, 1); laufen(S, 12); assert.equal(h.leben, h.voll); h.schon = 0; schuss(S, 1); laufen(S, 12); assert.equal(h.leben, h.voll - 10, 'nur der erste');
  ({ S, h } = arena({ jagdfieber: 0 })); h.dashs = 0; gegner(S, 'strolch', 1.4, 0).leben = 1; laufen(S, 8); assert.equal(h.dashs, 1);
  ({ S, h } = arena({ fluegel: 0 })); assert.equal(Kampf.vorrat(S), 3); assert.equal(h.dashs, 3);
  ({ S, h } = arena({ erstschlag: 0 })); const e = gegner(S, 'strolch', 1.4, 0); laufen(S, 8); assert.equal(weg(e), B.hieb.schaden + G1('erstschlag')); laufen(S, 18); assert.equal(weg(e), B.hieb.schaden * 2 + G1('erstschlag'));
  ({ S, h } = arena({ weissglut: 0, glutklinge: 0 })); const f = gegner(S, 'strolch', 1.4, 0), n = gegner(S, 'dornfels', 2.6, 0.6); f.leben = 1; f.glut = 3; laufen(S, 8); assert.equal(S.bilanz.schaden.weissglut, G1('weissglut')); assert.ok(weg(n) >= G1('weissglut'));
  ({ S, h } = arena({ schutzengel: 0 })); h.leben = 5; schuss(S, 1, 50); laufen(S, 12); assert.equal(h.leben, G1('schutzengel')); assert.equal(S.phase, 'lauf'); assert.ok(!S.gaben.schutzengel && !Gunst.offen(S, 'schutzengel'), 'nur einmal je Reise'); h.schon = 0; schuss(S, 1, 500); laufen(S, 12); assert.equal(S.phase, 'ende');
  const T = Kampf.neu(4); T.gaben.andacht = { r: 0, s: 1 }; T.held.leben = 50; T.ziel = 0; Kampf.wechseln(T); assert.equal(T.held.leben, 50 + G1('andacht'));
});
test('Bündnisse: brauchen zwei Leute und verbinden ihre Gaben', () => {
  let { S } = arena({ boee: 0, funkenflug: 0, haertung: 0 }), e = gegner(S, 'strolch', 1.4, 0); S.held.folge = 2; S.held.ruhe = 0; laufen(S, 14); assert.ok(e.glut > 2 && Math.abs(e.glutd * 3 - 45) < 0.01, 'Wind trägt Glut');
  ({ S } = arena({ nachklang: 0, weckruf: 0 })); e = gegner(S, 'strolch', 1.4, 0); laufen(S, 8); S.held.cd = 99; laufen(S, 65); assert.equal(S.bilanz.schaden.nachklang, G1('nachklang') * 3);
  ({ S } = arena({ nachklang: 0, schmiedeglocke: 0 })); gegner(S, 'dornfels', 1.4, 0); e = gegner(S, 'dornfels', 2.2, 1.3); laufen(S, 8); const vor = weg(e); S.held.cd = 99; laufen(S, 65); assert.ok(weg(e) - vor >= G1('nachklang'));
  ({ S } = arena({ falkenstoss: 0, aufwind: 0 })); gegner(S, 'dornfels', 4, 0); S.held.cd = 99; laufen(S, 60, { x: 0, y: 1, sprint: true }); assert.equal(S.bilanz.schaden.falkenstoss, G1('falkenstoss') * 2);
  ({ S } = arena({ kirchweih: 0 })); e = gegner(S, 'strolch', 1.4, 0); e.leben = 1; e.zu = 'benommen'; e.t = 9; laufen(S, 8); assert.ok(S.drops.some(d => d.art === 'muenze'));
  const T = Kampf.neu(3); T.gaben = { glutklinge: { r: 0, s: 1 } }; assert.equal(Gunst.offen(T, 'beutezug'), false); T.gaben.falkenstoss = { r: 0, s: 1 }; assert.equal(Gunst.offen(T, 'beutezug'), true); assert.equal(Gunst.offen(T, 'weckruf'), false);
});
test('Ein Platz fasst eine Gabe, eine neue ersetzt die alte, Stufen heben den Wert', () => {
  const { S } = arena({ glutklinge: 0, haertung: 0 }); Gunst.nehmen(S, { id: 'adlerauge', r: 1 }); assert.deepEqual(Object.keys(S.gaben).sort(), ['adlerauge', 'haertung']); Gunst.nehmen(S, { id: 'jagdfieber', r: 0 }); assert.equal(Object.keys(S.gaben).length, 3);
  const vor = Gunst.wert(S, 'adlerauge'), l = Gunst.brot(S); assert.deepEqual(l, [{ id: 'adlerauge', r: 1, stufe: 2 }]); assert.match(Gunst.text(l[0]), new RegExp(`<s>${vor}</s>`)); Gunst.nehmen(S, l[0]); assert.ok(Gunst.wert(S, 'adlerauge') > vor); S.gaben.adlerauge.s = Gunst.HOECHST; assert.deepEqual(Gunst.brot(S), []);
});
test('Auswahl: immer drei verschiedene, ein leerer Platz ist dabei, nur was wirkt', () => {
  for (const wer of Object.keys(Gunst.LEUTE)) for (let i = 0; i < 400; i++) {
    const S = Kampf.neu(3, i * 977); S.gaben = {}; const k0 = Gunst.ziehen(S, wer, false); assert.equal(new Set(k0.map(k => k.id)).size, 3); assert.ok(k0.some(k => ['hieb', 'schluss', 'dash'].includes(Gunst.GABEN[k.id].platz)));
    // Eine ganze Folge von Begegnungen, immer mit zufälliger Wahl
    for (let n = 0; n < 9; n++) { const w = Object.keys(Gunst.LEUTE)[(i + n * 3) % 4], l = Gunst.ziehen(S, w, n > 5); assert.equal(new Set(l.map(k => k.id)).size, 3, JSON.stringify(l)); for (const k of l) { const g = Gunst.GABEN[k.id]; assert.ok(g.von === w || g.bund.includes(w)); assert.ok(k.stufe ? S.gaben[k.id] : Gunst.offen(S, k.id), k.id); } Gunst.nehmen(S, l[(i + n) % 3]); }
  }
});
test('Texte: Werte stehen drin, feste Zahlen stimmen, keine Gabe ohne Zeichen', () => {
  const bilder = require('../src/bilder/bogen.json').bilder; for (const [id, g] of Object.entries(Gunst.GABEN)) { assert.equal(g.text.includes('#'), !!g.w, id); assert.ok(bilder['z_' + id], id); assert.ok(g.von ? Gunst.LEUTE[g.von] : g.bund.every(w => Gunst.LEUTE[w]), id); assert.ok(Gunst.PLATZ[g.platz], id); if (g.w) assert.ok(g.w[0] < g.w[1] && g.w[1] < g.w[2]); for (const b of g.braucht || []) assert.ok(Gunst.GABEN[b], b); }
  assert.match(Level.LOHN.herz.text, /^25 /); assert.match(Level.LOHN.beutel.text, /^60 /); for (const k of Object.keys(Schwert.KUNST)) assert.ok(bilder['z_' + k], k); for (const w of Object.keys(Gunst.LEUTE)) assert.ok(bilder['bild_' + w] && bilder['lohn_' + w] && Gunst.LEUTE[w].erst && Gunst.LEUTE[w].gruss.length >= 3, w);
});

// ---------- Orte ----------
test('Reise: Wege versprechen Verschiedenes, einer führt immer zu einer Gunst', () => {
  let hauptleute = 0; for (let i = 0; i < 300; i++) { const S = Kampf.neu(i); for (let nr = 1; nr < 12; nr++) { const l = Level.wege(S, nr); if (Level.REISE[nr] !== 'kampf') { assert.equal(l.length, 1); assert.equal(l[0].art, Level.REISE[nr]); continue; } assert.ok(l.length === 2 || l.length === 3); assert.equal(new Set(l.map(w => w.lohn)).size, l.length); assert.ok(l.some(w => w.lohn.startsWith('gunst:'))); assert.ok(!l.some(w => w.lohn === 'brot'), 'ohne Gaben kein Honigbrot'); assert.ok(l.filter(w => w.haupt).length <= (nr > 2 ? 1 : 0)); hauptleute += l.some(w => w.haupt); for (const w of l) assert.ok(Level.lohn(w.lohn).name); } } assert.ok(hauptleute > 500);
});
test('Orte: Start frei, Dornen dicht, Belohnung und alle Wege erreichbar', () => {
  for (let s = 0; s < 8; s++) for (let nr = 0; nr < 12; nr++) {
    const art = Level.REISE[nr], t = art === 'boss' ? 0 : [5, 6, 10].includes(nr) ? 1 : 2 + (s + nr) % 2, L = Wald.bauen(700 + s, { nr, art, land: Level.landVon(nr), tueren: t }), S = { truemmer: [], zu: null, faesser: [] }, o = { x: L.start.x, y: L.start.y }, wo = `Saat ${700 + s}, Ort ${nr}`; assert.equal(L.tueren.length, t); assert.ok(L.frei(o.x, o.y, 0.3), wo + ' Start');
    for (const q of L.tueren) assert.equal(L.frei(q.x, q.y, 0.2), false, wo + ' Dornen offen'); const geh = (z, sp) => { S.zu = sp; let m = 0; while (Math.hypot(o.x - z.x, o.y - z.y) > 1 && m++ < 1500) { const w = Raum.richtung(S, L, o, z, 0.34); Raum.schieben(S, L, o, Math.cos(w) * 0.08, Math.sin(w) * 0.08, 0.34); } assert.ok(m < 1500, wo + ' nicht erreichbar'); }; geh(L.auf, 'alle'); for (const q of L.tueren) geh(q, 'hinten');
  }
});
test('Gleiche Eingaben ergeben denselben Verlauf, auch nach Speichern und Laden', () => {
  const a = Kampf.neu(5, 9), ein = i => ({ x: Math.sin(i / 40), y: Math.cos(i / 55), sprint: i % 90 === 0 }); let b = Kampf.neu(5, 9); for (let i = 0; i < 1500; i++) { for (const S of [a, b]) { if (S.phase === 'wahl') Kampf.waehlen(S, 0); if (S.phase === 'wechsel') Kampf.wechseln(S); Kampf.schritt(S, ein(i)); } if (i === 700) b = JSON.parse(JSON.stringify(b)); } assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});
test('Platz gewonnen: Münzen, Belohnung, Auswahl, dann öffnen sich die Wege', () => {
  const S = Kampf.neu(4), h = S.held; let L = Level.von(S); assert.deepEqual([S.stand, S.zu], ['lohn', 'alle']); h.x = L.auf.x; h.y = L.auf.y; let l = laufen(S, 2); assert.ok(l.some(e => e.a === 'wahl')); assert.equal(S.phase, 'wahl'); assert.equal(Kampf.waehlen(S, 7), false); assert.equal(Kampf.waehlen(S, 1), true); assert.deepEqual([S.stand, S.zu, S.phase, Object.keys(S.gaben).length], ['offen', 'hinten', 'lauf', 1]);
  h.x = L.tueren[1].x; h.y = L.tueren[1].y; laufen(S, 1); assert.equal(S.phase, 'wechsel'); const lohn = S.wege[1].lohn; Kampf.wechseln(S); assert.deepEqual([S.ort.nr, S.ort.lohn, S.stand, S.phase], [1, lohn, 'kampf', 'lauf']); L = Level.von(S);
  let m = 0; while (S.stand === 'kampf' && m++ < 3000) { h.leben = h.voll; for (const e of S.gegner) if (e.zu !== 'kommt') Kampf.treffen(S, L, e, 9999, { x: 0, y: 0, quelle: 'schwert' }); laufen(S, 1); } assert.equal(S.stand, 'lohn'); assert.equal(S.welle, S.wellen.length); assert.ok(S.muenzen >= 10); assert.equal(S.lohn.art, lohn);
});
test('Rastplatz: Brunnen heilt einmal, Kaufen kostet Münzen, zu wenig reicht nicht', () => {
  const S = Kampf.neu(6), h = S.held; S.ort.nr = 5; S.wege = [{ art: 'rast', lohn: 'rast', haupt: false }]; S.ziel = 0; Kampf.wechseln(S); assert.equal(S.laden.length, 3); assert.equal(S.stand, 'offen'); h.leben = 20; h.x = S.brunnen.x; h.y = S.brunnen.y; laufen(S, 2); assert.equal(h.leben, 65); h.leben = 20; laufen(S, 5); assert.equal(h.leben, 20);
  const w = S.laden[0]; assert.equal(w.art, 'trank'); h.x = w.x; h.y = w.y; assert.equal(Kampf.ware(S), w); S.muenzen = w.preis - 1; laufen(S, 1, { x: 0, y: 0, kaufen: true }); assert.ok(!w.weg); S.muenzen = w.preis; const l = laufen(S, 1, { x: 0, y: 0, kaufen: true }); assert.ok(w.weg && S.muenzen === 0 && h.leben === 60); assert.equal(l.find(e => e.a === 'gekauft').art, 'trank');
  const g = S.laden[2]; S.muenzen = 500; h.x = g.x; h.y = g.y; laufen(S, 1, { x: 0, y: 0, kaufen: true }); assert.equal(S.phase, 'wahl'); Kampf.waehlen(S, 0); assert.deepEqual([S.phase, S.stand], ['lauf', 'offen']);
});
test('Herzen heilen und bleiben bei vollem Leben liegen, Münzen kommen von selbst', () => {
  const { S, h } = arena(); S.drops.push({ art: 'herz', x: h.x, y: h.y, t: 1 }, { art: 'muenze', x: h.x + 2, y: h.y, t: 1 }); laufen(S, 40); assert.equal(S.drops.length, 1); assert.equal(S.muenzen, 6); h.leben = 50; laufen(S, 2); assert.equal(h.leben, 60); assert.equal(S.drops.length, 0);
});
test('Pulverfass: ein Schlag zündet, die Explosion trifft alle und auch dich', () => {
  const { S, h } = arena(), e = gegner(S, 'dornfels', 1.5, 0); S.faesser = [{ x: h.x + 1.2, y: h.y + 0.6, t: 0 }]; laufen(S, 9); assert.ok(S.faesser[0].t > 0); h.cd = 99; laufen(S, 45); assert.equal(S.faesser.length, 0); assert.equal(S.bilanz.schaden.fass, Kampf.PLATZT); assert.ok(h.leben < h.voll);
});

// ---------- Gegner ----------
test('Gegner: jeder Angriff kündigt sich an, bevor er trifft', () => {
  for (const art of ['wolf', 'strolch', 'wilderer', 'zuendler', 'schildner', 'scheuche', 'zoellner', 'dornfels']) {
    const { S, h } = arena(), e = Kampf.setzen(S, art, h.x + (['wilderer', 'zuendler', 'scheuche'].includes(art) ? 6 : 2.4), h.y); let seit = -1, traf = 0; h.leben = h.voll = 1e6; h.cd = 1e9;
    for (let i = 0; i < 4000; i++) { const l = Kampf.schritt(S, STILL); h.cd = 1e9; if (seit < 0 && (S.marken.length || S.fallen.length || S.ringe.length || S.schuesse.length || S.felder.length || ['holt', 'duckt', 'wurf', 'erde'].includes(e.zu))) seit = i; if (l.some(q => q.a === 'verletzt')) { traf++; assert.ok(seit >= 0 && i - seit >= 18 || S.felder.length, `${art} trifft nach ${i - seit} Schritten`); seit = -1; } } assert.ok(traf > 1, `${art} trifft einen, der nur dasteht: ${traf}`);
  }
});
test('Ritter Dornfels: prallt gegen einen Grenzstein, der zerbricht, und ist benommen', () => {
  const { S, L, h } = arena(), o = L.objekte.find(q => q.bruch); S.truemmer = []; h.x = o.x + 1.6; h.y = o.y; const e = gegner(S, 'dornfels', -4.2, 0, { w: 0 }); Object.assign(e, { zu: 'duckt', t: 0.05, folge: 2 }); const l = laufen(S, 40); assert.ok(l.some(q => q.a === 'findling')); assert.equal(e.zu, 'benommen'); assert.ok(S.truemmer.includes(o.k)); assert.equal(h.leben, h.voll);
});
test('Sieg: Fällt der Ritter, ist die Reise geschafft, auch wenn Helfer übrig sind', () => {
  const { S, L } = arena(); S.warten = 0.01; laufen(S, 200); const e = S.gegner.find(q => q.art === 'dornfels'); assert.ok(e); gegner(S, 'strolch', 5, 0); S.held.leben = 1e6; Kampf.treffen(S, L, e, 1e6, { x: 0, y: 0, quelle: 'schwert' }); laufen(S, 3); assert.equal(S.phase, 'ende'); assert.equal(S.ergebnis.sieg, true);
});
