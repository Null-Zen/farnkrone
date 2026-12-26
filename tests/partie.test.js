// Eine ganze Nacht mit Ziehen und Tippen, vom Titel bis zum Sieg
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), { starten } = require('./browser');
test('Ganze Nacht spielen: laufen, ausweichen, Karten wählen, neu laden, siegen', { timeout: 240000 }, async () => {
  const s = await starten(), { p, lesen, tippen, finger } = s, spieler = path.join(__dirname, '../src/ki/spieler.js');
  try {
    await p.addScriptTag({ path: spieler }); await tippen('[data-tat="beginn:schuetzen"]');
    const stark = () => lesen(() => { const A = Grabwacht.App.A, h = A.stand.lauf.held; h.voll = 100000; h.leben = 90000; h.kraft = 5; A.tempo = 3; }); await stark();
    let karten = 0, neu = false, dash = 0; const M = [230, 260], ende = Date.now() + 200000;
    while (Date.now() < ende) {
      const z = await lesen(() => { const G = Grabwacht, A = G.App.A, S = A.stand.lauf; if (A.ansicht !== 'spiel') return { a: A.ansicht }; if (S.phase !== 'lauf') return { a: 'warten' }; return { a: 'spiel', e: G.KI.spieler.bewegung(S, 0.1), z: S.zeit }; });
      if (z.a === 'karten' || z.a === 'tausch') { if (finger.liegt(0)) await finger.hoch(0); await p.waitForTimeout(400); await tippen('.karte'); karten++; continue; }
      if (z.a === 'ende') break; if (z.a !== 'spiel') { await p.waitForTimeout(50); continue; }
      if (!neu && karten === 2) { neu = true; await finger.hoch(0); await lesen(() => { Grabwacht.App.speichern(); }); const vor = await lesen(() => Grabwacht.App.A.stand.lauf.zauber); await p.reload(); await s.bereit(); await p.addScriptTag({ path: spieler }); assert.deepEqual(await lesen(() => Grabwacht.App.A.stand.lauf.zauber.map(q => q.id)), vor.map(q => q.id)); await tippen('[data-tat=weiter]'); await stark(); continue; }
      if (z.e.x || z.e.y) { if (!finger.liegt(0)) await finger.runter(...M); await finger.zu(M[0] + z.e.x * 45, M[1] + z.e.y * 45); } else if (finger.liegt(0)) await finger.hoch(0);
      if (z.e.sprint && finger.liegt(0)) { await finger.runter(700, 200, 1); await finger.hoch(1); dash++; }
    }
    assert.equal(await lesen(() => Grabwacht.App.A.ansicht), 'ende'); assert.ok(await p.getByText('Der Friedhof ruht').isVisible()); assert.ok(neu, 'zwischendurch neu geladen'); assert.ok(karten >= 4, `${karten} Karten`); assert.ok(dash > 0, 'mindestens ein Dash');
    assert.equal(await lesen(() => Grabwacht.App.A.stand.bilanz.schuetzen.siege), 1); await tippen('[data-tat=titel]'); assert.ok(await p.getByText('1 Sieg,').isVisible()); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
