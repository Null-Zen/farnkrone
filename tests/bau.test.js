// Das gebaute Spiel: eine Datei, nichts von außen, Lizenzen dabei
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'); const { bauen } = require('../werkzeuge/bauen.js');
test('Einzeldatei und Seite sind vollständig', () => {
  const z = fs.mkdtempSync(path.join(os.tmpdir(), 'farnkrone-')); try {
    bauen(z, 'v9'); const h = fs.readFileSync(path.join(z, 'Farnkrone.html'), 'utf8'), s = fs.readFileSync(path.join(z, 'seite/index.html'), 'utf8');
    for (const t of [h, s]) { assert.doesNotMatch(t, /(?:src|href)="https?:/); assert.doesNotMatch(t, /url\((?!data:|\$|#)/); assert.match(t, /Jacquard 12, Copyright/); assert.match(t, /Jersey 20, Copyright/); assert.match(t, /BOGEN=\{adresse:"data:image\/png/); assert.doesNotMatch(t, /\/\*(BOGEN|FASSUNG)\*\//); }
    assert.doesNotMatch(h, /KENNUNG:"[0-9a-f]/); assert.match(s, /KENNUNG:"[0-9a-f]{12}"/); assert.ok(h.length < 1400000); const m = JSON.parse(fs.readFileSync(path.join(z, 'seite/manifest.webmanifest'))); assert.equal(m.orientation, 'landscape'); for (const i of m.icons) assert.ok(fs.existsSync(path.join(z, 'seite', i.src)));
    const eins = JSON.parse(fs.readFileSync(path.join(z, 'seite/fassung.json'))); bauen(z, 'v10'); assert.notEqual(JSON.parse(fs.readFileSync(path.join(z, 'seite/fassung.json'))).kennung, eins.kennung);
  } finally { fs.rmSync(z, { recursive: true, force: true }); }
});
test('Alle Bilder, die das Spiel braucht, sind im Bogen', () => {
  const b = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/bilder/bogen.json'))).bilder, da = n => assert.ok(b[n], n); const je = (n, z) => { for (let i = 0; i < z; i++) for (let r = 0; r < 8; r++) da(`${n}${i}_${r}`); };
  for (const h of ['knappe', 'knappehammer']) { je(h + '_steht', 3); je(h + '_lauf', 8); je(h + '_hieb', 5); je(h + '_hieblauf', 5); je(h + '_stoss', 1); for (let i = 0; i < 3; i++) da(`${h}_tot${i}_0`); } je('sporling_zielt', 1); for (const a of ['keiler', 'sporling', 'wurzelwicht', 'raubritter', 'wurzelkoenig']) { je(a + '_lauf', 6); for (let i = 0; i < 3; i++) da(`${a}_tot${i}_0`); } for (const a of ['keiler', 'wurzelwicht', 'raubritter', 'wurzelkoenig']) { je(a + '_holt', 1); je(a + '_schlag', 1); } je('keiler_duckt', 1); je('keiler_sturm', 3); je('keiler_benommen', 1); for (const a of ['duckt', 'wurf', 'benommen']) je('wurzelkoenig_' + a, 1);
  for (const n of ['truhe', 'truheoffen', 'wurfschild', 'z_hammer', ...Object.keys(require('../werkzeuge/regeln-laden').Waffen.GABEN).map(g => 'z_' + g), 'schutt2', 'z_schildwurf', 'z_boden', 'z_lanze', 'z_aura', 'z_klinge', 'z_leben', 'z_sprint', 'z_kugel']) da(n);
  // Der Wald: Was die Regeln aufstellen, muss sich zeichnen lassen
  for (const n of Object.keys(require('../werkzeuge/regeln-laden').Wald.DINGE)) { if (n === 'birke') for (const q of ['birke0_stamm', 'birke0_krone', 'birke1_stamm', 'birke1_krone']) da(q); else da(n); }
  for (const n of ['baum0', 'baum1', 'baum2']) { da(n + '_stamm'); da(n + '_krone'); } for (const n of ['tanne0', 'tanne1', 'busch0', 'busch5', 'farn2', 'halm3', 'klee', 'blume3_4', 'schilf', 'seerose', 'trittstein', 'bruecke', 'gelaender', 'wegweiser', 'dornen', 'krug', 'wurzelspitze', 'grund_wiese', 'grund_dickicht', 'grund_erde', 'grund_bach', 'grund_teich', 'grund_hang']) da(n);
});
