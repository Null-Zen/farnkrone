// Protokoll und Bericht: Was das Spiel verschickt, muss das Werkzeug wieder lesen können
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden'), { spielen } = require('../werkzeuge/balance'), Werkzeug = require('../werkzeuge/auswertung');
const speicher = {}; globalThis.localStorage = { getItem: k => speicher[k] ?? null, setItem: (k, v) => { speicher[k] = String(v); }, removeItem: k => { delete speicher[k]; } };
globalThis.Grabwacht = G; require('../src/oberflaeche/auswertung.js'); const Aw = G.Auswertung, Pr = G.Protokoll;
// Eine ganze Nacht mit Protokoll, so wie das Spiel es schreibt
function nacht(i, ort = 'feld', waffe = 'schwert') {
  let P = null, wahl = null; const S = spielen(300 + i, ort, waffe, 'zufall', { verzug: 14, jeder: (S, l) => {
    if (!P) { P = Pr.neu(S, 'nacht' + i, i, 'v0.1.9'); P.ab = 0; P.schritte = S.zeit - 1; } if (wahl) { Pr.karte(P, S, S.anlass, wahl, 1, 3.14); wahl = null; } Pr.schritt(P, S, l); if (l.some(e => e.a === 'karten')) wahl = S.wahl;
  } }); return { S, n: Pr.ende(P, S, [59.7, 48.2]) };
}
test('Protokoll: Zahlen passen zum Verlauf der Nacht', () => {
  for (const [i, ort, waffe] of [[1, 'feld', 'schwert'], [2, 'gruft', 'hammer'], [3, 'gruft', 'schwert'], [4, 'feld', 'hammer']]) {
    const { S, n } = nacht(i, ort, waffe); assert.deepEqual([n.ort, n.waffe, n.nr, n.f], [ort, waffe, i, 'v0.1.9']); assert.equal(n.aus, S.ergebnis.sieg ? 'sieg' : 'tot'); assert.equal(n.h.length, S.bilanz.treffer); assert.equal(n.dash[1], S.bilanz.knapp); assert.equal(n.besiegt, S.bilanz.besiegt); assert.deepEqual(n.fps, [60, 48]);
    assert.ok(n.g.length >= (n.aus === 'sieg' ? 7 : 1)); assert.equal(n.g[0][0], 'eins'); assert.equal(n.g.reduce((a, g) => a + g[6], 0) <= n.h.length, true); for (const g of n.g) assert.ok(g[2] > 0 && g[2] < 200); for (const h of n.h) assert.ok(typeof h[1] === 'string' && h[2] > 0); if (n.aus === 'sieg') { assert.equal(n.wo, ''); assert.equal(n.boss, undefined); assert.ok(n.k.length >= 5); } else assert.ok(n.wo);
    assert.doesNotMatch(JSON.stringify(n), /null|NaN/);
  }
});
test('Laufendes Protokoll: übersteht Speichern, fremde Nächte fängt es neu an', () => {
  const S = G.Kampf.neu(5, 'feld', 'schwert'), P = Pr.neu(S, 'a', 1, 'v'); for (let i = 0; i < 50; i++) Pr.schritt(P, S, G.Kampf.schritt(S, { x: 1, y: 0, sprint: false })); const roh = JSON.parse(JSON.stringify(P));
  assert.deepEqual(Pr.lesen(roh, S), P); assert.equal(Pr.lesen(roh, G.Kampf.neu(6, 'feld', 'schwert')), null); assert.equal(Pr.lesen(roh, G.Kampf.neu(5, 'feld', 'schwert')), null, 'anderer Zeitpunkt'); for (const x of [null, {}, 5, { art: 1 }]) assert.equal(Pr.lesen(x, S), null);
});
test('Bericht: Rundlauf vom Spiel zum Werkzeug, Adresse nie zu lang, Urteil kommt mit', async () => {
  assert.equal(await Aw.paket(), null); for (let i = 1; i <= 24; i++) Aw.merken(Object.assign(nacht(i, i % 2 ? 'feld' : 'gruft', i % 3 ? 'schwert' : 'hammer').n)); assert.equal(Aw.alle().length, 20, 'nur die letzten zwanzig');
  Aw.urteilen('nacht24', 'schwer', 'passt'); Aw.urteilen('nacht24', 'karten', 'gut'); const p = await Aw.paket(); assert.equal(p.neu, 20); assert.ok(p.link.length <= 7600 && p.link.startsWith('https://github.com/Null-Zen/grabwacht/issues/new?')); assert.ok(p.linkIds.length >= 4, `${p.linkIds.length} Nächte je Eintrag`);
  const u = new URL(p.link), l = Werkzeug.auspacken(u.searchParams.get('body')); assert.deepEqual(l.map(n => n.id), p.linkIds); assert.deepEqual(l[0], Aw.alle()[0].n); assert.equal(Werkzeug.auspacken(p.text).length, 20);
  Aw.abhaken(p.linkIds); const q = await Aw.paket(); assert.equal(q.neu, 20 - p.linkIds.length); assert.ok(!q.linkIds.some(i => p.linkIds.includes(i)), 'danach der Rest'); Aw.abhaken(q.ids); assert.equal((await Aw.paket()).neu, 0);
  Aw.urteilen('nacht24', 'schwer', 'leicht'); assert.equal((await Aw.paket()).neu, 1, 'geändertes Urteil lässt sich nachsenden');
  const t = Werkzeug.bericht(Werkzeug.auspacken(p.text), true); assert.match(t, /Zusammen: 20 Nächte/); assert.match(t, /Schwierigkeit: passt, Karten: spannend/); assert.match(t, /Bedenkzeit je Karte: Mitte 3.1 s/); assert.equal(Werkzeug.anmerkungen(p.text.replace('(freiwillig)', '(freiwillig)\n\nDer Hammer ist toll')), 'Der Hammer ist toll');
});
test('Werkzeug: Unsinn und Fremdes wird übergangen', () => {
  const still = console.error; console.error = () => {}; try { for (const t of ['', 'grabwacht-1:kaputt', 'grabwacht-0:' + Buffer.from('[{"art":1,"id":"x","ort":"mond"},null,5]').toString('base64url'), 'grabwacht-0:bnVsbA']) assert.deepEqual(Werkzeug.auspacken(t), []); } finally { console.error = still; }
  speicher['grabwacht.berichte'] = '{"a":1}'; assert.deepEqual(Aw.alle(), []); speicher['grabwacht.berichte'] = '[5,{"n":{}},null]'; assert.deepEqual(Aw.alle(), []);
});
