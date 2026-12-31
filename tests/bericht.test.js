// Protokoll und Bericht: Was das Spiel verschickt, muss das Werkzeug wieder lesen können
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden'), { spielen } = require('../werkzeuge/balance'), Werkzeug = require('../werkzeuge/auswertung');
const speicher = {}; globalThis.localStorage = { getItem: k => speicher[k] ?? null, setItem: (k, v) => { speicher[k] = String(v); }, removeItem: k => { delete speicher[k]; } };
globalThis.Farnkrone = G; require('../src/oberflaeche/auswertung.js'); const Aw = G.Auswertung, Pr = G.Protokoll;
// Eine ganze Reise mit Protokoll, so wie das Spiel es schreibt
function reise(i, verzug = 14) {
  let P = null, wahl = null, kauf = 0; const S = spielen(300 + i, { verzug, jeder: (S, l) => {
    if (!P) { P = Pr.neu(S, 'reise' + i, i, 'v0.1.9'); P.ab = 0; } if (wahl) { Pr.karte(P, S, wahl, 1 % wahl.karten.length, 3.14); wahl = null; } Pr.schritt(P, S, l); kauf += l.filter(e => e.a === 'gekauft').length; if (l.some(e => e.a === 'wahl')) wahl = JSON.parse(JSON.stringify(S.wahl));
  } }); return { S, kauf, n: Pr.ende(P, S, [59.7, 48.2]) };
}
test('Protokoll: Zahlen passen zum Verlauf der Reise', () => {
  for (const [i, verzug] of [[1, 0], [2, 12], [3, 30], [4, 40]]) {
    const { S, n, kauf } = reise(i, verzug); assert.deepEqual([n.art, n.nr, n.f, n.wo], [2, i, 'v0.1.9', S.ort.nr]); assert.equal(n.aus, S.ergebnis.sieg ? 'sieg' : 'tot'); assert.equal(n.h.length, S.bilanz.treffer); assert.equal(n.besiegt, S.bilanz.besiegt); assert.deepEqual(n.fps, [60, 48]); assert.equal(n.kauf.length, kauf); assert.ok(n.kauf.every(k => typeof k === 'string'));
    assert.equal(n.g.length, S.ort.nr + 1); assert.deepEqual(n.g.map(g => g[0]), n.g.map((_, j) => j)); assert.equal(n.w.length, S.ort.nr); assert.equal(n.g.reduce((a, g) => a + g[10], 0), n.h.length); assert.equal(n.g.reduce((a, g) => a + g[12], 0), n.besiegt); assert.equal(n.g.reduce((a, g) => a + g[11], 0), n.dash); for (const h of n.h) assert.ok(typeof h[1] === 'string' && h[2] > 0); assert.equal(n.hat.length, Object.keys(S.gaben).length); assert.equal(n.boss !== undefined, S.gegner.some(e => ['zoellner', 'dornfels'].includes(e.art)) && n.aus !== 'sieg');
    assert.doesNotMatch(JSON.stringify(n), /null|NaN/); assert.equal(Pr.gut(n), true);
  }
});
test('Laufendes Protokoll: übersteht Speichern, fremde Reisen fängt es neu an', () => {
  const S = G.Kampf.neu(5), P = Pr.neu(S, 'a', 1, 'v'); for (let i = 0; i < 50; i++) Pr.schritt(P, S, G.Kampf.schritt(S, { x: 0, y: 1 })); const roh = JSON.parse(JSON.stringify(P));
  assert.deepEqual(Pr.lesen(roh, S), P); assert.equal(Pr.lesen(roh, G.Kampf.neu(6)), null); assert.equal(Pr.lesen(roh, G.Kampf.neu(5)), null, 'anderer Zeitpunkt'); for (const x of [null, {}, 5, { art: 1 }, { art: 2 }]) assert.equal(Pr.lesen(x, S), null);
});
test('Bericht: Rundlauf vom Spiel zum Werkzeug, Adresse nie zu lang, Urteil kommt mit', async () => {
  assert.equal(await Aw.paket(), null); for (let i = 1; i <= 24; i++) Aw.merken(reise(i, 30).n); assert.equal(Aw.alle().length, 20, 'nur die letzten zwanzig');
  Aw.urteilen('reise24', 'schwer', 'passt'); Aw.urteilen('reise24', 'karten', 'gut'); const p = await Aw.paket(); assert.equal(p.neu, 20); assert.ok(p.link.length <= 7600 && p.link.startsWith('https://github.com/Null-Zen/farnkrone/issues/new?')); assert.ok(p.linkIds.length >= 3, `${p.linkIds.length} Reisen je Eintrag`);
  const u = new URL(p.link), l = Werkzeug.auspacken(u.searchParams.get('body')); assert.deepEqual(l.map(n => n.id), p.linkIds); assert.deepEqual(l[0], Aw.alle()[0].n); assert.equal(Werkzeug.auspacken(p.text).length, 20);
  Aw.abhaken(p.linkIds); const q = await Aw.paket(); assert.equal(q.neu, 20 - p.linkIds.length); assert.ok(!q.linkIds.some(i => p.linkIds.includes(i)), 'danach der Rest'); Aw.abhaken(q.ids); assert.equal((await Aw.paket()).neu, 0);
  Aw.urteilen('reise24', 'schwer', 'leicht'); assert.equal((await Aw.paket()).neu, 1, 'geändertes Urteil lässt sich nachsenden');
  const t = Werkzeug.bericht(Werkzeug.auspacken(p.text), true); assert.match(t, /Zusammen: 20 Reisen/); assert.match(t, /Schwierigkeit: passt, Auswahl: spannend/); assert.match(t, /Bedenkzeit je Auswahl: Mitte 3.1 s/); assert.doesNotMatch(t, /undefined|NaN/); assert.equal(Werkzeug.anmerkungen(p.text.replace('(freiwillig)', '(freiwillig)\n\nDer Ritter ist toll')), 'Der Ritter ist toll');
});
test('Werkzeug: alte Berichte werden aufgezählt, Unsinn und Fremdes übergangen', () => {
  const packen = l => 'farnkrone-0:' + Buffer.from(JSON.stringify(l)).toString('base64url'), alt = { art: 1, id: 'x', nr: 3, f: 'v0.1.7', ort: 'wald', aus: 'tot', t: 200, besiegt: 12 }, l = Werkzeug.auspacken(packen([alt])); assert.equal(l.length, 1); assert.match(Werkzeug.bericht(l), /Alte Fassung, nicht gewertet: Reise 3/);
  const still = console.error; console.error = () => {}; try { for (const t of ['', 'farnkrone-1:kaputt', packen([{ art: 2, id: 'x', t: 5, aus: 'tot' }, { art: 9, id: 'y', t: 1, aus: 'tot' }, null, 5]), 'farnkrone-0:bnVsbA']) assert.deepEqual(Werkzeug.auspacken(t), []); } finally { console.error = still; }
  speicher['farnkrone.berichte'] = '{"a":1}'; assert.deepEqual(Aw.alle(), []); speicher['farnkrone.berichte'] = '[5,{"n":{}},null]'; assert.deepEqual(Aw.alle(), []);
});
