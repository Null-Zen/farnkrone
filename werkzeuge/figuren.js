// Rendert alle Figuren und Kacheln neu und packt sie in einen Bilderbogen: src/bilder/bogen.png und bogen.json.
// Aufruf: npm run figuren
const fs = require('fs'), path = require('path'), zlib = require('zlib'), esbuild = require('esbuild'), { chromium } = require('playwright');
const { ZEICHEN, alsBild } = require('./figuren/zeichen.js'); require('../src/oberflaeche/palette.js');
const PAL = globalThis.Grabwacht.Palette, BREIT = 2048;
const TEILE = ['paladin', 'hammer', 'klinge', 'schild', 'schuetze', 'ritter', 'waechter', 'umgebung'];
// PNG mit Farbtabelle: klein, und jede Farbe stammt sicher aus der Palette
function png(b, h, punkte) {
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = t => { let c = 0xFFFFFFFF; for (const x of t) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const stueck = (n, d) => { const l = Buffer.alloc(4), t = Buffer.concat([Buffer.from(n), d]), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(t)); return Buffer.concat([l, t, c]); };
  const kopf = Buffer.alloc(13); kopf.writeUInt32BE(b, 0); kopf.writeUInt32BE(h, 4); kopf[8] = 8; kopf[9] = 3; const roh = Buffer.alloc((b + 1) * h); for (let y = 0; y < h; y++) punkte.copy(roh, y * (b + 1) + 1, y * b, (y + 1) * b);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck('IHDR', kopf), stueck('PLTE', Buffer.from(PAL.join('') + '000000', 'hex')), stueck('tRNS', Buffer.from([...PAL.map(() => 255), 0])), stueck('IDAT', zlib.deflateSync(roh, { level: 9 })), stueck('IEND', Buffer.alloc(0))]);
}
(async () => {
  const code = esbuild.buildSync({ entryPoints: [path.join(__dirname, 'figuren/modell.js')], bundle: true, write: false, format: 'iife', logLevel: 'error' }).outputFiles[0].text;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const gruppen = await Promise.all(TEILE.map(async t => { const p = await b.newPage(); p.on('pageerror', e => { console.error(t, e.message); process.exitCode = 1; }); await p.setContent('<body></body>'); await p.addScriptTag({ content: code }); return p.evaluate(n => window.erzeugen(n), t); })); await b.close();
  const alle = Object.assign({}, ...gruppen); for (const n in ZEICHEN) alle['z_' + n] = alsBild(ZEICHEN[n]);
  alle.weiss = { b: 4, h: 4, ax: 0, ay: 0, i: new Array(16).fill(11) };
  const namen = Object.keys(alle).sort((x, y) => alle[y].h - alle[x].h || (x < y ? -1 : 1)); let x = 0, y = 0, zeile = 0; const ort = {}, doppelt = new Map();
  for (const n of namen) { const s = alle[n], k = s.b + ',' + s.i.join(); if (doppelt.has(k)) { ort[n] = [...ort[doppelt.get(k)].slice(0, 4), s.ax, s.ay]; continue; } doppelt.set(k, n); if (x + s.b + 1 > BREIT) { x = 0; y += zeile + 1; zeile = 0; } ort[n] = [x, y, s.b, s.h, s.ax, s.ay]; x += s.b + 1; zeile = Math.max(zeile, s.h); }
  let hoch = y + zeile; hoch = Math.ceil(hoch / 4) * 4; const punkte = Buffer.alloc(BREIT * hoch, PAL.length); for (const n of doppelt.values()) { const s = alle[n], o = ort[n]; for (let v = 0; v < s.h; v++) for (let u = 0; u < s.b; u++) { const c = s.i[v * s.b + u]; if (c !== 255) punkte[(o[1] + v) * BREIT + o[0] + u] = c; } }
  const z = path.join(__dirname, '../src/bilder'); fs.writeFileSync(path.join(z, 'bogen.png'), png(BREIT, hoch, punkte)); fs.writeFileSync(path.join(z, 'bogen.json'), JSON.stringify({ breit: BREIT, hoch, bilder: ort }) + '\n');
  console.log(`${namen.length} Bilder, ${BREIT} × ${hoch}, ${Math.round(fs.statSync(path.join(z, 'bogen.png')).size / 1024)} KB`);
})();
