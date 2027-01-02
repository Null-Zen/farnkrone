// Das gebaute Spiel: eine Datei, nichts von außen, Lizenzen dabei
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'); const { bauen } = require('../werkzeuge/bauen.js');
test('Einzeldatei und Seite sind vollständig', () => {
  const z = fs.mkdtempSync(path.join(os.tmpdir(), 'farnkrone-')); try {
    bauen(z, 'v9'); const h = fs.readFileSync(path.join(z, 'Farnkrone.html'), 'utf8'), s = fs.readFileSync(path.join(z, 'seite/index.html'), 'utf8');
    for (const t of [h, s]) { assert.doesNotMatch(t, /(?:src|href)="https?:/); assert.doesNotMatch(t, /url\((?!data:|\$|#)/); assert.match(t, /Jacquard 12, Copyright/); assert.match(t, /Jersey 20, Copyright/); assert.match(t, /BOGEN=\{adresse:"data:image\/png/); assert.doesNotMatch(t, /\/\*(BOGEN|FASSUNG)\*\//); }
    assert.doesNotMatch(h, /KENNUNG:"[0-9a-f]/); assert.match(s, /KENNUNG:"[0-9a-f]{12}"/); assert.ok(h.length < 2400000); const m = JSON.parse(fs.readFileSync(path.join(z, 'seite/manifest.webmanifest'))); assert.equal(m.orientation, 'landscape'); for (const i of m.icons) assert.ok(fs.existsSync(path.join(z, 'seite', i.src)));
    const eins = JSON.parse(fs.readFileSync(path.join(z, 'seite/fassung.json'))); bauen(z, 'v10'); assert.notEqual(JSON.parse(fs.readFileSync(path.join(z, 'seite/fassung.json'))).kennung, eins.kennung);
  } finally { fs.rmSync(z, { recursive: true, force: true }); }
});
test('Alle Bilder, die das Spiel braucht, sind im Bogen', () => {
  const G = require('../werkzeuge/regeln-laden'), b = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/bilder/bogen.json'))).bilder, da = n => assert.ok(b[n], n), je = (n, z) => { for (let i = 0; i < z; i++) for (let r = 0; r < 8; r++) da(`${n}${i}_${r}`); };
  for (const [n, z] of Object.entries({ steht: 3, lauf: 8, stoss: 1, hieb: 5, hieblauf: 5, rueck: 5, ruecklauf: 5, schluss: 5, schlusslauf: 5, stich: 3, ruft: 1 })) je('knappe_' + n, z);
  // Der Übungsplatz: Jost mit dem Zweihänder und der Rundumschlag
  for (const [n, z] of Object.entries({ steht: 3, lauf: 8, stoss: 1, ramme: 1, holt: 2, rund: 1, hieb: 5, hieblauf: 5, rueck: 5, ruecklauf: 5, schluss: 5, schlusslauf: 5, stich: 3 })) je('zwei_' + n, z); je('knappe_rund', 1); je('knappe_deckt', 2);
  // Der Prolog
  for (const n of ['ritter_benommen0_2', 'ritter_sitzt', 'ritter_bindet', 'marit_steht', 'marit_nickt', 'nachbar_steht', 'nachbar_schreck', 'magd_steht', 'magd_ruft', 'spielmann_spielt', 'spielmann_kaputt', 'kind_steht', 'grete_steht', 'grete_frisst', 'wurzelloch', 'altbirke0', 'altbirke1', 'altbirke2', 'altbirke3']) da(n); je('gans_lauf', 4); je('gans_flattert', 2); for (let i = 0; i < 3; i++) da(`zwei_tot${i}_0`);
  const POSEN = { puppe: 'benommen', wolf: 'duckt schlag benommen', strolch: 'holt schlag benommen', wilderer: 'holt schlag benommen', zuendler: 'holt schlag benommen', schildner: 'duckt sturm schlag offen benommen', scheuche: 'holt benommen', zoellner: 'holt schlag hoch wurf benommen erwacht', dornfels: 'duckt sturm holt schlag erde wurf ruf benommen erwacht', hasso: 'steht holt zielt legt duckt schlag sturm benommen', ritter: 'steht holt schlag' };
  assert.deepEqual(Object.keys(POSEN).sort(), Object.keys(G.KI.gegner.ARTEN).sort()); for (const [art, l] of Object.entries(POSEN)) { je(art + '_lauf', art === 'scheuche' ? 4 : art === 'puppe' ? 1 : 6); for (const p of l.split(' ')) je(`${art}_${p}`, 1); } je('wolf_sturm', 2); je('falke_lauf', 2); je('kraehe_lauf', 2); for (const a of ['knappe', ...Object.keys(POSEN).filter(a => !['hasso', 'ritter'].includes(a))]) for (let i = 0; i < 3; i++) da(`${a}_tot${i}_0`);
  for (const n of [...Object.keys(G.Gunst.GABEN), ...Object.keys(G.Schwert.KUNST), 'hieb', 'schluss', 'dash', 'ruf', 'leben', 'muenze', 'herz', 'krone', ...Array.from({ length: 10 }, (_, i) => 'n' + i), 'flamme0', 'flamme3']) da('z_' + n);
  for (const n of [...Object.keys(G.Level.LOHN).filter(l => l !== 'gunst'), ...Object.keys(G.Gunst.LEUTE), 'trank']) da('lohn_' + n); for (const n of [...Object.keys(G.Gunst.LEUTE), 'stein', 'brot']) da('bild_' + n);
  // Die Landschaft: Was die Regeln aufstellen, muss sich zeichnen lassen
  for (const n of Object.keys(G.Wald.DINGE)) if (G.Wald.DINGE[n].still) continue; else if (n === 'birke') for (const q of ['birke0_stamm', 'birke0_krone', 'birke1_stamm', 'birke1_krone']) da(q); else if (n === 'rastlinde') { da(n + '_stamm'); da(n + '_krone'); } else da(n);
  // Die Menschen im zweiten Abschnitt und was sie dabeihaben
  je('hasso_flieht', 6); je('wilda_steht', 2); je('wilda_lauf', 6); je('wilda_hockt', 1); je('wilda_zeigt', 1); for (const n of ['gesa_sitzt', 'gesa_singt', 'gesa_reicht', 'enkelin_steht', 'enkelin_haelt', 'koehler_steht', 'trichter', 'spur_wolf', 'spur_stiefel', 'spur_huf', 'schlinge', 'hose', 'netz', 'haengematte', 'falke_sitzt']) da(n);
  // Die Geschichte: Quendel in jeder Haltung, die Funde und was an den festen Orten steht
  for (const [n, z] of Object.entries({ steht: 3, lauf: 6, schlaeft: 1, scharrt: 2, frisst: 2, duckt: 1, liegt: 1, horcht: 1, droht: 1, geniesst: 1, huepft: 1 })) je('quendel_' + n, z);
  for (const n of [...Object.keys(G.Gunst.FUNDE).map(f => 'fund_' + f), 'rolle0', 'rolle1', 'rolle2', 'rolle3', 'kuhle', 'eimer', 'bank', 'satteltasche', 'satteltasche1', 'kirschbusch', 'mulde']) da(n); je('knappe_kniet', 1); je('knappe_sitzt', 2);
  for (const n of ['baum0', 'baum1', 'baum2']) { da(n + '_stamm'); da(n + '_krone'); } for (const n of ['tanne0', 'tanne1', 'busch0', 'busch5', 'farn2', 'halm3', 'klee', 'blume3_4', 'schilf', 'seerose', 'aehren0', 'aehren2', 'windmuehle', 'zinne', 'banner', 'fackel', 'wegtafel', 'dornen', 'krug', 'fass', 'topf', 'sack', 'fallschwert', 'glocke', 'muenze', 'teppich', 'haendler', 'brunnen', 'karren', 'lagerfeuer', 'zelt', 'grund_wiese', 'grund_dickicht', 'grund_erde', 'grund_bach', 'grund_teich', 'grund_hang', 'grund_heide', 'grund_korn', 'grund_pflaster', 'grund_wand']) da(n);
});
