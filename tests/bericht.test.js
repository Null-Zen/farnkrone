// Protokoll und Bericht: Was das Spiel verschickt, muss das Werkzeug wieder lesen können
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden'), { spielen, erzaehlen } = require('../werkzeuge/balance'), Werkzeug = require('../werkzeuge/auswertung');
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
// Die Geschichte mit Mitschrift, so wie das Spiel sie schreibt
function geschichte(i, verzug, geschick, jeder = () => {}) { let E = null; const S = erzaehlen(900 + i, { verzug, geschick, bis: 60 * 60 * 40, jeder: (S, l) => { if (i > 2 && S.g.ort === 'wald2' && S.stand === 'kampf' && !S.g.gesehen.laub && S.gegner.length) { S.held.leben = Math.min(S.held.leben, 5); S.funde = S.funde.filter(f => f !== 'klee'); } if (l[0] && ['ort', 'morgen'].includes(l[0].a)) return; if (l[0] && l[0].a === 'gabe') { Pr.gabe(E, S, l[0].art, l[0].id, 2.5); return; } if (!E) { E = Pr.neuErzaehlt(S, 'gesch' + i, i, 'v0.1.17'); E.ab = 0; } Pr.erzaehlt(E, S, l); jeder(E, S, l); } }); return { S, E, n: Pr.standErzaehlt(E, S, [59.6, 41.2], 'v0.1.18') }; }
test('Geschichte: Kämpfe, Treffer und Funde stehen vollständig im Bericht, auch nach Niederlagen', () => {
  let tot = 0; for (const [i, verzug, geschick] of [[1, 0, 1], [2, 18, 0], [3, 45, -0.55], [4, 45, -0.55]]) {
    let sinkt = 0, weh = 0; const { S, E, n } = geschichte(i, verzug, geschick, (E, S, l) => { for (const e of l) { if (e.a === 'sinkt') sinkt++; if (e.a === 'verletzt') weh += e.wert; } }); tot += sinkt;
    assert.equal(Pr.gut(n), true); assert.deepEqual([n.art, n.aus, n.wo, n.tot, n.fz, n.fps.join()], [3, 'fertig', 'linde', sinkt, 'v0.1.18', '60,41']); assert.equal(n.k.filter(k => k[3]).length, G.Geschichte.PROLOG.length + G.Geschichte.ABSCHNITT.length + G.Geschichte.ZWEITER.length); assert.ok(n.k[0][0] === 'abend' && n.schlag[5] > 0 && n.deck[0] >= n.deck[1]); assert.equal(n.tag, 2); assert.equal(n.ga.length, 2); assert.equal(n.ga[1][4].split('+').length, 2); assert.equal(n.fr.wilda, 4); assert.equal(n.boss.length, n.k.filter(k => !k[3] && k[0] === 'koehler2').length); assert.equal(n.k.filter(k => !k[3]).length, sinkt); assert.equal(n.h.length, S.bilanz.treffer); assert.equal(n.k.reduce((a, k) => a + k[7], 0), n.h.length); assert.equal(Math.round(n.k.reduce((a, k) => a + k[6], 0)), weh); assert.equal(n.k.reduce((a, k) => a + k[9], 0), n.besiegt);
    for (const k of n.k) { assert.ok(k[4] > 0 && k[5] >= 0 && k[5] <= n.voll, k.join()); assert.match(k[10], /^([wsbzWSB/]+|!)$/); } assert.ok(n.fu.length === 7); for (const f of n.fu) assert.ok(G.Gunst.FUNDE[f[1]] && f[3] >= 0 && f[3] < 60, f.join()); assert.ok(n.o.length >= 18); assert.doesNotMatch(JSON.stringify(n), /null|NaN/);
    assert.deepEqual(Pr.leseErzaehlt(JSON.parse(JSON.stringify(E)), S), JSON.parse(JSON.stringify(E))); assert.equal(Pr.leseErzaehlt(E, G.Geschichte.neu(1)), null);
  } assert.ok(tot > 0, 'keine Niederlage dabei, der Test prüft sie also nicht');
});
test('Geschichte senden: auch mittendrin, der spätere Stand ersetzt den früheren, passt in eine Adresse', async () => {
  Aw.loeschen(true); let mitte = null; const { n } = geschichte(3, 45, -0.55, (E, S) => { if (!mitte && S.g.ort === 'wald2' && S.stand === 'kampf') mitte = Pr.standErzaehlt(E, S, null, 'v0.1.17'); }); assert.equal(mitte.aus, 'mitten'); Aw.merken(mitte); Aw.urteilen(mitte.id, 'weg', 'nein'); let p = await Aw.paket(); assert.ok(p.link.includes('Bericht%20Geschichte%203')); Aw.abhaken(p.linkIds); Aw.merken(mitte); assert.equal((await Aw.paket()).neu, 0, 'nichts Neues geschehen');
  Aw.merken(n); p = await Aw.paket(); assert.deepEqual([p.neu, p.ids.length, p.linkIds.length], [1, 1, 1]); assert.ok(p.link.length <= 7600, `${p.link.length} Zeichen`); const l = Werkzeug.auspacken(new URL(p.link).searchParams.get('body')); assert.equal(l[0].aus, 'fertig'); assert.equal(l[0].urteil.weg, 'nein', 'das Urteil bleibt');
  const t = Werkzeug.bericht(l, true); assert.match(t, /Geschichte 3 \(v0.1.17 bis v0.1.18\): am zweiten Abend/); assert.match(t, /Gabe: .*lernt/); assert.match(t, /VERLOREN/); assert.match(t, /Weg klar: oft nicht/); assert.match(t, /Der Nackenkamm \(kamm\) gewonnen/); assert.doesNotMatch(t, /undefined|NaN/); assert.equal(Werkzeug.anmerkungen(p.text), ''); if (process.env.ZEIGEN) console.log(t, p.link.length);
});
