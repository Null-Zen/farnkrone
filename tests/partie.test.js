// Eine ganze Reise durch den Wald mit Ziehen und Tippen, vom Titel bis zum Sieg
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), { starten } = require('./browser'), Werkzeug = require('../werkzeuge/auswertung');
test('Ganze Reise spielen: laufen, ausweichen, Karten wählen, neu laden, siegen, Bericht senden', { timeout: 240000 }, async () => {
  const s = await starten(), { p, lesen, tippen, finger, beginnen } = s, spieler = path.join(__dirname, '../src/ki/spieler.js');
  try {
    await p.addScriptTag({ path: spieler }); await beginnen('wald');
    const stark = () => lesen(() => { const A = Farnkrone.App.A, h = A.stand.lauf.held; h.voll = 100000; h.leben = 90000; A.stand.lauf.gaben.kraft = 3; A.tempo = 3; }); await stark();
    let karten = 0, neu = false, dash = 0; const M = [230, 260], ende = Date.now() + 200000;
    while (Date.now() < ende) {
      const z = await lesen(() => { const G = Farnkrone, A = G.App.A, S = A.stand.lauf; if (A.ansicht !== 'spiel') return { a: A.ansicht }; if (S.phase !== 'lauf') return { a: 'warten' }; return { a: 'spiel', e: G.KI.spieler.bewegung(S, 0.1), z: S.zeit }; });
      if (z.a === 'karten' || z.a === 'tausch') { if (finger.liegt(0)) await finger.hoch(0); await p.waitForTimeout(400); await tippen('.karte'); karten++; continue; }
      if (z.a === 'ende') break; if (z.a !== 'spiel') { await p.waitForTimeout(50); continue; }
      if (!neu && karten === 2) { neu = true; await finger.hoch(0); await lesen(() => { Farnkrone.App.speichern(); }); const vor = await lesen(() => ({ z: Farnkrone.App.A.stand.lauf.zauber.map(q => q.id), g: Farnkrone.App.A.stand.lauf.gaben })); await p.reload(); await s.bereit(); await p.addScriptTag({ path: spieler }); assert.deepEqual(await lesen(() => ({ z: Farnkrone.App.A.stand.lauf.zauber.map(q => q.id), g: Farnkrone.App.A.stand.lauf.gaben })), vor); await tippen('[data-tat=weiter]'); await stark(); continue; }
      if (z.e.x || z.e.y) { if (!finger.liegt(0)) await finger.runter(...M); await finger.zu(M[0] + z.e.x * 45, M[1] + z.e.y * 45); } else if (finger.liegt(0)) await finger.hoch(0);
      if (z.e.sprint && finger.liegt(0)) { await finger.runter(700, 200, 1); await finger.hoch(1); dash++; }
    }
    assert.equal(await lesen(() => Farnkrone.App.A.ansicht), 'ende'); assert.ok(await p.getByText('Der Wald atmet auf').isVisible()); assert.ok(neu, 'zwischendurch neu geladen'); assert.ok(karten >= 4, `${karten} Karten`); assert.ok(dash > 0, 'mindestens ein Dash');
    assert.equal(await lesen(() => Farnkrone.App.A.stand.bilanz.wald.schwert.siege), 1);
    // Der Bericht: ganze Reise trotz Neuladen, Urteil, fertiger Eintrag auf GitHub, Kopieren
    await tippen('[data-tat="urteil:schwer:passt"]'); await tippen('[data-tat="urteil:karten:gut"]'); assert.equal(await p.locator('.antwort.an').count(), 2); await tippen('[data-tat=bericht]'); await p.locator('a.knopf').waitFor(); const adresse = await p.locator('a.knopf').getAttribute('href'); assert.ok(adresse.startsWith('https://github.com/Null-Zen/grabwacht/issues/new?') && adresse.length <= 7600);
    const [n, ...rest] = Werkzeug.auspacken(new URL(adresse).searchParams.get('body')), da = await lesen(() => { const S = Farnkrone.App.A.stand.lauf; return { t: Math.round(S.zeit / 60), b: S.bilanz.besiegt, d: S.bilanz.treffer }; }); assert.equal(rest.length, 0); assert.deepEqual([n.aus, n.ort, n.waffe, n.t, n.besiegt, n.h.length, n.nr], ['sieg', 'wald', 'schwert', da.t, da.b, da.d, 1]); assert.equal(n.k.filter(k => k[1] !== 'tausch').length >= 4, true); assert.equal(n.k.length, karten); assert.ok(n.k.every(k => k[4] > 0.3)); assert.equal(n.ab, undefined, 'Protokoll ab Beginn'); assert.deepEqual(n.urteil, { schwer: 'passt', karten: 'gut' }); assert.ok(n.fps[0] > 0); assert.ok(n.g.length >= 6);
    await s.c.route('https://github.com/**', r => r.fulfill({ body: 'Eintrag' })); const neu2 = s.c.waitForEvent('page'); await tippen('a.knopf'); await (await neu2).close(); await p.getByText('Alles ist schon gesendet').waitFor(); await tippen('[data-tat=zurueck]'); assert.equal(await lesen(() => Farnkrone.App.A.ansicht), 'ende');
    await tippen('[data-tat=titel]'); assert.ok(await p.getByText('1 Sieg,').isVisible()); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
