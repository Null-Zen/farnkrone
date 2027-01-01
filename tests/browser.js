// Startet das gebaute Spiel in einem Handy-Browser und bedient es mit den Fingern.
// BROWSER=webkit prüft in der Technik von Safari (läuft in GitHub Actions).
// LANGSAM=400 hält jedes Bild so viele Millisekunden auf und stellt damit einen langsamen Rechner nach. Unter zehn Bildern je Sekunde läuft das Spiel absichtlich langsamer
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), playwright = require('playwright');
const { bauen } = require('../werkzeuge/bauen.js');
const ART = process.env.BROWSER || 'chromium', IPHONE = { width: 926, height: 428 };
const GRAFIK = ART === 'chromium' ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [];
const TYP = { html: 'text/html', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png' };
// Liefert einen Ordner über http aus, wie später die Seite. Über file:// verliert Chromium beim Neuladen den Speicher.
const ausliefern = (ordner, port = 0) => new Promise(r => { const server = http.createServer((q, a) => { const d = path.join(ordner, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(d)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYP[path.extname(d).slice(1)] || 'text/plain' }); a.end(fs.readFileSync(d)); }).listen(port, '127.0.0.1', () => r({ port: server.address().port, aus: () => new Promise(f => { server.closeAllConnections(); server.close(f); }) })); });
async function starten({ groesse = IPHONE, url, stand, gelernt = true } = {}) {
  const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'farnkrone-')); bauen(ziel, 'v-Test'); const server = url ? null : await ausliefern(path.join(ziel, 'seite'));
  const b = await playwright[ART].launch({ args: GRAFIK }), c = await b.newContext({ viewport: groesse, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'de-DE' });
  const p = await c.newPage(), fehler = []; p.setDefaultTimeout(75000); p.on('pageerror', e => fehler.push(e.message)); p.on('console', m => { if (m.type() === 'error') fehler.push(m.text()); });
  if (!stand && gelernt) stand = JSON.stringify({ version: 3, zufall: 1003, gelernt: { laufen: true, sprint: true, lohn: true, wege: true, ruf: true, fund: true, kalb: true } });
  if (process.env.LANGSAM) await p.addInitScript(ms => { const r = requestAnimationFrame; window.requestAnimationFrame = f => r(t => { f(t); const bis = performance.now() + ms; while (performance.now() < bis); }); }, +process.env.LANGSAM);
  if (stand) await p.addInitScript(t => { if (!localStorage.getItem('farnkrone.stand') && !sessionStorage.gesetzt) { sessionStorage.gesetzt = 1; localStorage.setItem('farnkrone.stand', t); } }, stand);
  const bereit = () => p.waitForFunction(() => globalThis.Farnkrone && Farnkrone.App && Farnkrone.App.A.bereit); await p.goto(url || `http://127.0.0.1:${server.port}/`); await bereit();
  // Mehrere Finger: in Chromium echte Berührungen, sonst Zeigerereignisse mit eigener Kennung je Finger
  const cdp = ART === 'chromium' ? await c.newCDPSession(p) : null, auf = new Map();
  const senden = async (type, id, letzte) => { if (cdp) return cdp.send('Input.dispatchTouchEvent', { type: { pointerdown: 'touchStart', pointermove: 'touchMove', pointerup: 'touchEnd' }[type], touchPoints: (letzte ? [[id, letzte]] : [...auf]).map(([i, [x, y]]) => ({ id: i, x, y })) }); const [x, y] = auf.get(id) || [0, 0]; await p.evaluate(([t, i, x, y]) => document.getElementById('flaeche').dispatchEvent(new PointerEvent(t, { pointerId: i + 10, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })), [type, id, x, y]); };
  const finger = { async runter(x, y, id = 0) { auf.set(id, [x, y]); await senden('pointerdown', id); }, async zu(x, y, id = 0) { auf.set(id, [x, y]); await senden('pointermove', id); }, async hoch(id = 0) { const l = auf.get(id); if (!l) return; auf.delete(id); await senden('pointerup', id, l); }   /* Chromium hebt den genannten Finger */, liegt: id => auf.has(id) };
  const tippen = async s => { await p.locator(s).first().tap(); }, lesen = (f, a) => p.evaluate(f, a), beginnen = () => tippen('[data-tat=neu]'), schritte = async n => { const z = await lesen(() => Farnkrone.App.A.stand.lauf.zeit); await p.waitForFunction(m => Farnkrone.App.A.stand.lauf.zeit >= m, z + n); };
  // Knöpfe, die schon beim Berühren wirken, auch während der Lauffinger liegt
  const druecken = async s => { if (!cdp) return p.locator(s).dispatchEvent('pointerdown', { pointerId: 31, pointerType: 'touch' }); const b = await p.locator(s).boundingBox(); if (!b) return; await finger.runter(b.x + b.width / 2, b.y + b.height / 2, 5); await finger.hoch(5); };
  return { p, c, fehler, finger, druecken, tippen, beginnen, lesen, schritte, bereit, ziel, ende: async () => { await b.close(); if (server) await server.aus(); fs.rmSync(ziel, { recursive: true, force: true }); } };
}
module.exports = { starten, ausliefern, ART, IPHONE };
