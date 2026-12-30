// Rendert alle Figuren und Kacheln neu und packt sie in einen Bilderbogen: src/bilder/bogen.png und bogen.json.
// Aufruf: npm run figuren
const fs = require('fs'), path = require('path'), zlib = require('zlib'), esbuild = require('esbuild'), { chromium } = require('playwright');
const { ZEICHEN, alsBild } = require('./figuren/zeichen.js'), BREIT = 2048;
// PNG mit Farbtabelle, dadurch klein
function png(b, h, punkte, farben) {
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = t => { let c = 0xFFFFFFFF; for (const x of t) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const stueck = (n, d) => { const l = Buffer.alloc(4), t = Buffer.concat([Buffer.from(n), d]), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(t)); return Buffer.concat([l, t, c]); };
  const kopf = Buffer.alloc(13); kopf.writeUInt32BE(b, 0); kopf.writeUInt32BE(h, 4); kopf[8] = 8; kopf[9] = 3; const roh = Buffer.alloc((b + 1) * h); for (let y = 0; y < h; y++) punkte.copy(roh, y * (b + 1) + 1, y * b, (y + 1) * b);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck('IHDR', kopf), stueck('PLTE', Buffer.from([0, 0, 0, ...farben.flatMap(f => [f >> 16, f >> 8 & 255, f & 255])])), stueck('tRNS', Buffer.from([0])), stueck('IDAT', zlib.deflateSync(roh, { level: 9 })), stueck('IEND', Buffer.alloc(0))]);
}
(async () => {
  const code = esbuild.buildSync({ entryPoints: [path.join(__dirname, 'figuren/alles.js')], bundle: true, write: false, format: 'iife', logLevel: 'error' }).outputFiles[0].text;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const seite = async t => { const p = await b.newPage(); p.on('pageerror', e => { console.error(t, e.message); process.exitCode = 1; }); await p.setContent('<body></body>'); await p.addScriptTag({ content: code }); return p; };
  const teile = await (await seite('')).evaluate(() => window.namen), gruppen = []; let naechster = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (naechster < teile.length) { const i = naechster++, t = teile[i], p = await seite(t); gruppen[i] = await p.evaluate(n => window.erzeugen(n), t); await p.close(); } })); await b.close();
  const alle = {}; gruppen.forEach((g, i) => { for (const n in g) { if (alle[n]) throw new Error(`Bild „${n}“ gibt es doppelt, zuletzt in ${teile[i]}`); alle[n] = g[n]; } }); for (const n in ZEICHEN) alle['z_' + n] = alsBild(ZEICHEN[n]);
  alle.weiss = { b: 4, h: 4, ax: 0, ay: 0, i: new Array(16).fill(0xf4f6ff) };
  // Höchstens 255 Farben: Die ähnlichsten seltenen Farben gehen in ihrer nächsten häufigen auf
  const zahl = new Map(); for (const n in alle) for (const c of alle[n].i) if (c >= 0) zahl.set(c, (zahl.get(c) || 0) + 1); const farben = [...zahl.keys()], statt = new Map(), weit = (p, q) => ((p >> 16) - (q >> 16)) ** 2 * 0.9 + ((p >> 8 & 255) - (q >> 8 & 255)) ** 2 * 1.4 + ((p & 255) - (q & 255)) ** 2 * 0.8; const vorher = farben.length;
  while (farben.length > 255) { let m = 1e18, wer = null; for (let i = 0; i < farben.length; i++) for (let j = 0; j < i; j++) { const [p, q] = zahl.get(farben[i]) < zahl.get(farben[j]) ? [farben[i], farben[j]] : [farben[j], farben[i]], k = weit(p, q) * Math.log(9 + zahl.get(p)); if (k < m) { m = k; wer = [p, q]; } } const [p, q] = wer; statt.set(p, q); zahl.set(q, zahl.get(q) + zahl.get(p)); farben.splice(farben.indexOf(p), 1); }
  const nummer = c => { while (statt.has(c)) c = statt.get(c); return farben.indexOf(c) + 1; }, merker = new Map();
  const namen = Object.keys(alle).sort((x, y) => alle[y].h - alle[x].h || (x < y ? -1 : 1)); let x = 0, y = 0, zeile = 0; const ort = {}, doppelt = new Map();
  for (const n of namen) { const s = alle[n], k = s.b + ',' + s.i.join(); if (doppelt.has(k)) { ort[n] = [...ort[doppelt.get(k)].slice(0, 4), s.ax, s.ay]; continue; } doppelt.set(k, n); if (x + s.b + 1 > BREIT) { x = 0; y += zeile + 1; zeile = 0; } ort[n] = [x, y, s.b, s.h, s.ax, s.ay]; x += s.b + 1; zeile = Math.max(zeile, s.h); }
  let hoch = y + zeile; hoch = Math.ceil(hoch / 4) * 4; const punkte = Buffer.alloc(BREIT * hoch); for (const n of doppelt.values()) { const s = alle[n], o = ort[n]; for (let v = 0; v < s.h; v++) for (let u = 0; u < s.b; u++) { const c = s.i[v * s.b + u]; if (c < 0) continue; if (!merker.has(c)) merker.set(c, nummer(c)); punkte[(o[1] + v) * BREIT + o[0] + u] = merker.get(c); } }
  const z = path.join(__dirname, '../src/bilder'); fs.writeFileSync(path.join(z, 'bogen.png'), png(BREIT, hoch, punkte, farben)); fs.writeFileSync(path.join(z, 'bogen.json'), JSON.stringify({ breit: BREIT, hoch, bilder: ort }) + '\n');
  console.log(`${namen.length} Bilder, ${BREIT} × ${hoch}, ${vorher} Farben, ${Math.round(fs.statSync(path.join(z, 'bogen.png')).size / 1024)} KB`);
})();
