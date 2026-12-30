// Die Seite für den Home-Bildschirm: startet ohne Internet und holt neue Fassungen
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const { starten, ausliefern, ART } = require('./browser'); const { bauen } = require('../werkzeuge/bauen.js');
test('Offline spielen, danach aktualisieren, Spielstand bleibt', { skip: ART !== 'chromium' && 'nur in Chromium', timeout: 60000 }, async () => {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'farnkrone-')); bauen(ordner, 'v1');
  let server, port = 0; const an = async () => { server = await ausliefern(path.join(ordner, 'seite'), port); port = server.port; }, aus = () => server.aus();
  await an(); const s = await starten({ url: `http://127.0.0.1:${port}/` }), { p, lesen, tippen, bereit, schritte } = s;
  try {
    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await lesen(() => { Farnkrone.App.A.stand.bilanz.wald.schwert.siege = 7; Farnkrone.App.speichern(); });
    await aus(); await p.reload(); await bereit(); assert.equal(await lesen(() => Farnkrone.FASSUNG), 'v1'); assert.equal(await lesen(() => Farnkrone.App.A.stand.bilanz.wald.schwert.siege), 7); await s.beginnen('wald'); await schritte(10);
    // Neue Fassung liegt bereit: Der Hinweis erscheint im Titel, nicht mitten in der Reise
    bauen(ordner, 'v2'); await an(); await lesen(() => Farnkrone.App.pruefen()); await p.waitForFunction(() => Farnkrone.App.A.fassungNeu); assert.equal(await lesen(() => Farnkrone.App.A.ansicht), 'spiel'); assert.equal(await p.locator('[data-tat=erneuern]').count(), 0);
    await tippen('#pause'); await tippen('[data-tat=titel]'); await tippen('[data-tat=erneuern]'); await p.waitForFunction(() => globalThis.Farnkrone && Farnkrone.FASSUNG === 'v2' && Farnkrone.App); await bereit(); assert.equal(await lesen(() => Farnkrone.App.A.stand.bilanz.wald.schwert.siege), 7); assert.ok(await lesen(() => Farnkrone.App.A.stand.lauf.zeit) > 0); assert.equal(await p.locator('[data-tat=erneuern]').count(), 0);
    await p.waitForFunction(async () => (await caches.keys()).length === 1); await aus(); await p.reload(); await bereit(); assert.equal(await lesen(() => Farnkrone.FASSUNG), 'v2', 'auch offline die neue');
  } finally { await s.ende(); await aus(); fs.rmSync(ordner, { recursive: true, force: true }); }
});
