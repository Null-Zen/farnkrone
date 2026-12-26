// Erzeugt die Symbole für den Home-Bildschirm aus dem Bilderbogen. Aufruf: npm run symbole
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
(async () => {
  const w = path.join(__dirname, '..'), bogen = 'data:image/png;base64,' + fs.readFileSync(path.join(w, 'src/bilder/bogen.png')).toString('base64'), lage = JSON.parse(fs.readFileSync(path.join(w, 'src/bilder/bogen.json'))).bilder;
  const b = await chromium.launch(), p = await b.newPage(); await p.setContent('<body></body>'); fs.mkdirSync(path.join(w, 'symbole'), { recursive: true });
  for (const n of [180, 192, 512]) {
    const d = await p.evaluate(async ([bogen, lage, n]) => { const i = new Image(); i.src = bogen; await i.decode(); const G = 64, k = document.createElement('canvas'); k.width = k.height = G; const g = k.getContext('2d'), m = (q, x, y) => { const s = lage[q]; g.drawImage(i, s[0], s[1], s[2], s[3], x - s[4], y - s[5], s[2], s[3]); };
      for (const [r, f] of [[64, '#14122a'], [36, '#272349'], [29, '#343160'], [22, '#444477']]) { g.fillStyle = f; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (Math.hypot(x - 32, y - 30) < r) g.fillRect(x, y, 1, 1); } m('paladin_steht0_1', 31, 50);
      const a = document.createElement('canvas'); a.width = a.height = n; const h = a.getContext('2d'); h.imageSmoothingEnabled = false; h.drawImage(k, 0, 0, n, n); return a.toDataURL('image/png').split(',')[1]; }, [bogen, lage, n]);
    fs.writeFileSync(path.join(w, 'symbole', `symbol-${n}.png`), Buffer.from(d, 'base64'));
  }
  await b.close(); console.log('Symbole fertig');
})();
