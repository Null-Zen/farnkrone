// Baut einen Ort der Reise: Lichtung oder Feld mit einem Weg herein und ein bis drei Wegen hinaus. Alles daran würfelt jede Reise neu.
// Statt aus Kacheln besteht er aus Abstandsfeldern: rand (zum Saum), nass (zum Ufer) und geh (zum Rand des Begehbaren), alle in Kacheln.
(function (G) {
  'use strict';
  const { zwischen, ganz, chance, waehle } = G.Zufall, F = 4, BREIT = 44, HOCH = 28;   // F: Messpunkte je Kachel
  // still: wird anderswo gezeichnet, steht hier nur im Weg. hoch: hält Geschosse und Blicke auf. r: Körper, l: halbe Länge, laengs: liegt von oben nach unten statt quer. bruch: zerbricht, wenn ein großer Gegner hineinrennt
  const DINGE = {
    findling0: { r: 0.8, hoch: true, bruch: true }, findling1: { r: 0.72, hoch: true, bruch: true }, stein0: { r: 0.4 }, stamm0: { r: 0.36, l: 1.45 }, stumpf: { r: 0.45 }, riesenstumpf: { r: 1.25, hoch: true },
    menhir0: { r: 0.48, hoch: true }, menhir1: { r: 0.48, hoch: true }, ruine0: { r: 0.46, hoch: true }, ruine1: { r: 0.46, hoch: true }, mauer0: { r: 0.4, l: 1.1, hoch: true }, mauer1: { r: 0.44, l: 1.1, laengs: true, hoch: true }, brunnenstein: { r: 0.36 }, birke: { r: 0.26, hoch: true }, riesenpilz: { r: 0.42, hoch: true },
    heuballen: { r: 0.72, hoch: true }, garbe: { r: 0.34 }, zaun0: { r: 0.16, l: 1.35 }, zaun1: { r: 0.16, l: 1.2, laengs: true }, karren: { r: 0.62, l: 0.7, hoch: true },
    grenzstein: { r: 0.55, hoch: true, bruch: true }, lagerfeuer: { r: 0.5 }, zelt: { r: 1.05, hoch: true }, brunnen: { r: 0.72 }, haendler: { r: 0.4 },
    hochsitz: { r: 0.7, hoch: true }, gesahaus: { r: 1.05, l: 0.85, hoch: true }, gesastuhl: { r: 0.42, still: true }, ohr: { r: 1.9, l: 1.5, still: true }, meiler: { r: 1.02, hoch: true }, netz: { r: 0.2, l: 0.6 },
    haus0: { r: 1.05, l: 0.75, hoch: true }, haus1: { r: 1.05, l: 0.5, hoch: true }, festbaum: { r: 0.3 }, tafel: { r: 0.36, l: 0.8 }, altbirke: { r: 0.42, hoch: true, still: true }, birkenstamm: { r: 0.5, l: 2.3, still: true }, grete: { r: 0.45, l: 0.6, still: true },
    rastlinde: { r: 1.55, hoch: true }, eimer: { r: 0.3 }, bank: { r: 0.3, l: 0.6 }, kirschbusch: { r: 0.62 }
  };
  // Was auf einem Kampfplatz steht. p: Platz, an(art, x, y) stellt etwas relativ zur Mitte auf und gibt zurück, ob dort Platz war
  const streuen = (o, p, an, art, n) => { let da = 0; for (let i = 0; i < 40 && da < n; i++) if (an(typeof art === 'string' ? art : waehle(o, art), zwischen(o, -p.rx, p.rx) * 0.8, zwischen(o, -p.ry, p.ry) * 0.8)) da++; };
  const ring = (o, p, an, arten, n, weit) => { const w = zwischen(o, 0, 6.28); for (let i = 0; i < n; i++) { const a = w + (i + zwischen(o, -0.15, 0.15)) / n * 6.283; an(waehle(o, arten), Math.cos(a) * p.rx * weit, Math.sin(a) * p.ry * weit); } };
  const THEMEN = {
    riese: { name: 'Der gefällte Riese', bauen(o, p, an) { an('riesenstumpf', zwischen(o, -2, 2), zwischen(o, -0.8, 0.8)); streuen(o, p, an, 'stamm0', 2); streuen(o, p, an, ['stumpf', 'stein0', 'riesenpilz'], 3); } },
    steinring: { name: 'Der Steinkreis', bauen(o, p, an) { ring(o, p, an, ['menhir0', 'menhir1'], 7, 0.6); } },
    windbruch: { name: 'Der Windbruch', bauen(o, p, an) { an('stamm0', -p.rx * 0.45, zwischen(o, -2.4, -1)); an('stamm0', p.rx * 0.4, zwischen(o, 1, 2.4)); streuen(o, p, an, 'findling' + ganz(o, 0, 1), 1); streuen(o, p, an, 'stamm0', 1); streuen(o, p, an, 'stumpf', 2); } },
    ruine: { name: 'Das alte Kloster', bauen(o, p, an) { const s = chance(o, 0.5) ? 1 : -1; an('mauer0', -s * p.rx * 0.36, -p.ry * 0.42); an('mauer1', -s * p.rx * 0.62, p.ry * 0.16); for (const [x, y] of [[0.12, -0.44], [0.55, -0.34], [0.12, 0.4], [0.56, 0.38], [-0.22, 0.46]]) if (chance(o, 0.8)) an(chance(o, 0.55) ? 'ruine0' : 'ruine1', s * p.rx * x + zwischen(o, -0.4, 0.4), p.ry * y); } },
    birken: { name: 'Der Birkenhain', bauen(o, p, an) { streuen(o, p, an, 'birke', 6); streuen(o, p, an, ['stein0', 'stumpf'], 2); } },
    pilze: { name: 'Der Pilzkreis', bauen(o, p, an) { ring(o, p, an, ['riesenpilz'], 6, 0.55); streuen(o, p, an, ['stumpf', 'stein0'], 2); } },
    tuempel: { name: 'Der Tümpel', bauen(o, p, an, w) { w.teich = [p.mx + zwischen(o, -1.5, 1.5), p.my + zwischen(o, -0.5, 0.5), zwischen(o, 2.7, 3.3), zwischen(o, 1.4, 1.7)]; streuen(o, p, an, ['findling0', 'findling1'], 3); streuen(o, p, an, 'stein0', 1); } },
    furt: { name: 'Die Furt', bauen(o, p, an, w) { const x = p.mx + zwischen(o, -1.5, 1.5), q = zwischen(o, -0.7, 0.7); w.bach = [[x - q, -2], [x + q, p.my - p.ry * 0.5], [x, p.my], [x - q, p.my + p.ry * 0.5], [x + q, HOCH + 2]]; const s = chance(o, 0.5) ? 1 : -1; w.bruecke = [x, p.my - s * p.ry * 0.42]; w.furt = [x, p.my + s * p.ry * 0.45]; streuen(o, p, an, ['findling0', 'findling1'], 3); streuen(o, p, an, ['stumpf', 'stein0'], 2); } },
    heu: { name: 'Die gemähte Wiese', bauen(o, p, an) { streuen(o, p, an, 'heuballen', 5); streuen(o, p, an, 'garbe', 3); } },
    zaun: { name: 'Die Koppel', bauen(o, p, an) { an('zaun0', -p.rx * 0.4, -p.ry * 0.4); an('zaun0', p.rx * 0.35, p.ry * 0.42); an('zaun1', p.rx * 0.5, -p.ry * 0.25); an('zaun1', -p.rx * 0.55, p.ry * 0.3); streuen(o, p, an, 'heuballen', 2); streuen(o, p, an, 'garbe', 2); } },
    ernte: { name: 'Der Erntewagen', bauen(o, p, an) { an('karren', zwischen(o, -2, 2), zwischen(o, -1, 1)); ring(o, p, an, ['garbe', 'garbe', 'heuballen'], 7, 0.62); } }
  };
  const LAENDER = { wald: ['riese', 'steinring', 'windbruch', 'ruine', 'birken', 'pilze', 'tuempel', 'furt'], korn: ['heu', 'zaun', 'ernte', 'steinring', 'tuempel', 'heu', 'ernte'] };
  // Die festen Orte der Geschichte sehen immer gleich aus. dinge: [Art, x, y] von der Mitte aus. flach: liegt nur da, steht nicht im Weg
  const FEST = {
    farn: { name: 'Die Farnlichtung', saat: 41, rx: 9.4, ry: 5.3, steig: true, farn: true, dinge: [['lagerfeuer', -4.9, -1.5], ['bank', -6.4, 0.9], ['grete', 5, -1.9], ['stumpf', 6.4, 2.3], ['stein0', -2.6, 3.4], ['birke', 2.2, -4], ['riesenpilz', -2.4, -3.6]] },
    fuss: { name: 'Der Nackensteig', saat: 11, rx: 10.8, ry: 4.9, steig: true, dinge: [['stamm0', -0.6, -3.1], ['stumpf', 5.2, 2.5], ['stein0', -5.6, 2.9], ['birke', 7.2, -2.6], ['birke', -6.6, -2.6], ['riesenpilz', 2.6, 3.1]] },
    hang: { name: 'Der rutschende Hang', saat: 12, rx: 11.8, ry: 6.9, steig: true, geheim: 1, dinge: [['findling0', 3.4, -2.7], ['findling1', -3.9, 2.5], ['stumpf', -6.2, -3], ['stumpf', 6.6, 2.9], ['birke', -1.2, -4.9]] },
    lichtung: { name: 'Die Kirschlichtung', saat: 13, rx: 7.6, ry: 5, steig: true, dinge: [['kirschbusch', 2.6, -0.9], ['stein0', -2.2, 2.6], ['birke', 4.9, 2.4], ['riesenpilz', -3.8, -2.6]] },
    steg: { name: 'Der Birkensteg', saat: 16, rx: 9.6, ry: 4.9, steig: true, bach: [0.6, 0.3], dinge: [['birke', -4.6, -2.6], ['birke', 5.4, -2.3], ['stein0', -5.2, 2.4], ['riesenpilz', 4.6, 2.5]] },
    kamm: { name: 'Der Nackenkamm', saat: 14, rx: 12.2, ry: 7.1, steig: true, dinge: [['findling1', -1.4, -2.9], ['findling0', 2.2, 2.6], ['menhir0', 7.4, -3], ['menhir1', -7.2, 3.1], ['stumpf', -6.4, -3.4]] },
    linde: { name: 'Die Rastlinde', saat: 15, rx: 10.6, ry: 6.3, dinge: [['rastlinde', 0.4, -3.3], ['lagerfeuer', -0.3, 1.5], ['bank', -2.3, 2.2], ['eimer', 3.7, -1.9], ['stein0', 6.2, 3]], flach: [['kuhle', -4, -1.5], ['satteltasche', -1.9, -2.3]] },
    hochsitz: { name: 'Wildas Hochsitz', saat: 21, rx: 11.6, ry: 6.9, dinge: [['hochsitz', 1.2, -3.1], ['findling1', -5.6, -2.4], ['stumpf', 6.4, -1.9], ['stein0', -7.4, 2.6], ['birke', 8, 2.3], ['stamm0', 2.9, 4]] },
    ohrenbach: { name: 'Der Ohrenbach', saat: 22, rx: 9.6, ry: 5.9, steig: true, zulauf: [[2.4, -14], [0.9, -7], [0.5, -2.7]], dinge: [['ohr', 0.6, -1.2], ['birke', -6.2, -2.4], ['riesenpilz', 6.6, -2], ['stein0', -5.4, 3.2], ['birke', 6.2, 3]], flach: [['trichter', 0.6, -1.2]] },
    gesa: { name: 'Gesas Haus', saat: 23, rx: 8.4, ry: 5.4, dinge: [['gesahaus', 1.6, -2.5], ['gesastuhl', -1.9, -0.7], ['stein0', 5.6, 1.6], ['birke', -5.4, -2.4], ['garbe', 4.9, -1.7]] },
    koehler1: { name: 'Die Köhlerlichtung', saat: 24, rx: 12, ry: 7, dinge: [['meiler', -3.4, -2.6], ['meiler', 3.6, 2.4], ['netz', 0.4, -4.3], ['netz', -6.8, 2.2], ['netz', 7.3, -2.4], ['stumpf', -0.6, 3.9]] },
    quelle: { name: 'Die Moosquelle', saat: 25, rx: 7.2, ry: 4.8, steig: true, brunnen: [1.4, -1.3], dinge: [['brunnen', 1.4, -1.3], ['findling1', -3.9, -2], ['riesenpilz', 4.3, 1.5], ['stein0', -2.6, 2.6]] },
    koehler2: { name: 'Hassos Versteck', saat: 26, rx: 12.2, ry: 7.2, dinge: [['meiler', -5.2, 2.6], ['meiler', 5.8, -3], ['netz', -4.6, -4.2], ['netz', 5, 4.1], ['stumpf', 8.4, 1.4]] }
  };
  // Schulterau gibt es dreimal: am Tag, am Abend und in der Nacht. Alles steht am selben Platz
  const DORF = { saat: 42, rx: 12.8, ry: 7.2, dinge: [['haus0', -7.6, -4.3], ['haus1', -2.6, -5.1], ['haus0', 2.6, -5.2], ['brunnen', -1.4, -2.2], ['festbaum', 1.6, -0.5], ['tafel', -4.2, 2.6], ['altbirke', 9, -2.6], ['birkenstamm', 6, -2.6], ['stein0', 4.6, 4.6], ['birke', -9.4, 2.8]] };
  for (const [id, name] of [['schulterau', 'Schulterau'], ['abend', 'Der Abend in Schulterau'], ['wurzel', 'Die Birkenwurzel']]) FEST[id] = Object.assign({ name }, DORF);
  // Der Übungsplatz gehört zu keinem der beiden Spiele. Rundum steht genug, wogegen Gegner prallen können
  FEST.uebung = { name: 'Der Übungsplatz', saat: 31, rx: 11.4, ry: 6.7, dinge: [['heuballen', -4.6, -3.1], ['heuballen', 5.4, 3], ['menhir0', 1.2, -3.6], ['findling1', 7.4, -2.2], ['stumpf', -6.4, 2.6], ['zaun0', -1.6, 4.1], ['zaun0', 4.2, -4.6], ['garbe', -7.6, -1.5], ['birke', -2.2, -4.7], ['birke', 8.6, 1.6], ['stein0', 1.4, 3.9]] };
  // Umrisse der Plätze: ein bis drei Rundungen, die ineinanderlaufen. [x, y, Breite, Höhe] als Anteil von rx und ry
  const UMRISSE = [[[0, 0, 1, 1]], [[-0.36, -0.12, 0.68, 0.84], [0.36, 0.12, 0.68, 0.84]], [[-0.36, 0.14, 0.68, 0.82], [0.36, -0.14, 0.68, 0.82]], [[-0.42, 0, 0.6, 0.92], [0.12, -0.16, 0.62, 0.8], [0.46, 0.14, 0.56, 0.8]]];

  // ---------- Abstandsfelder ----------
  function abstand1(f, n, d, v, z) { let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p]; } }
  // Aus drin(k) wird der Abstand zur Grenze in Kacheln, innen positiv
  function abstaende(b, h, drin) {
    const teil = innen => { const g = new Float64Array(b * h), n = Math.max(b, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let k = 0; k < b * h; k++) g[k] = drin[k] === innen ? 1e9 : 0;
      for (let i = 0; i < b; i++) { for (let j = 0; j < h; j++) f[j] = g[j * b + i]; abstand1(f, h, d, v, z); for (let j = 0; j < h; j++) g[j * b + i] = d[j]; }
      for (let j = 0; j < h; j++) { for (let i = 0; i < b; i++) f[i] = g[j * b + i]; abstand1(f, b, d, v, z); for (let i = 0; i < b; i++) g[j * b + i] = d[i]; } return g; };
    const i = teil(1), a = teil(0), aus = new Float32Array(b * h), t = new Float32Array(b * h); for (let k = 0; k < b * h; k++) aus[k] = Math.max(-9, Math.min(9, (drin[k] ? Math.sqrt(i[k]) - 0.5 : 0.5 - Math.sqrt(a[k])) / F));
    for (let n = 0; n < 2; n++) { for (let j = 0; j < h; j++) for (let q = 0; q < b; q++) { const k = j * b + q; t[k] = (aus[k - (q ? 1 : 0)] + aus[k] * 2 + aus[k + (q < b - 1 ? 1 : 0)]) / 4; } for (let j = 0; j < h; j++) for (let q = 0; q < b; q++) { const k = j * b + q; aus[k] = (t[k - (j ? b : 0)] + t[k] * 2 + t[k + (j < h - 1 ? b : 0)]) / 4; } } return aus;
  }
  function lesen(L, feld, x, y) { const b = L.fb, h = L.fh, u = Math.max(0, Math.min(b - 1.001, x * F - 0.5)), v = Math.max(0, Math.min(h - 1.001, y * F - 0.5)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * b + i; return (feld[k] * (1 - p) + feld[k + 1] * p) * (1 - q) + (feld[k + b] * (1 - p) + feld[k + b + 1] * p) * q; }
  // Glatte Kurve durch alle Punkte, Schritte von rund einer halben Kachel
  function kurve(l) { const aus = []; for (let i = 0; i < l.length - 1; i++) { const a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5); for (let k = 0; k < n; k++) { const t = k / n; aus.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } aus.push(l[l.length - 1].slice()); return aus; }
  const naehe = (o, x, y) => Math.hypot(x - o.x - (o.l && !o.laengs ? Math.max(-o.l, Math.min(o.l, x - o.x)) : 0), y - o.y - (o.l && o.laengs ? Math.max(-o.l, Math.min(o.l, y - o.y)) : 0));

  // k: { nr, art: start | kampf | mini | rast | boss | ruhig, land: wald | korn | burg, tueren: Zahl der Wege hinaus, fest: Name eines festen Orts }
  function bauen(saat, k) {
    const o = { zufall: (Math.imul(saat + 1, 2654435) ^ Math.imul(k.nr + 1, 40503) ^ 0x3c6ef37) | 0 }, breit = BREIT, hoch = HOCH, fb = breit * F, fh = hoch * F, ruhig = ['start', 'rast', 'ruhig'].includes(k.art), fester = k.fest ? FEST[k.fest] : null, kampf = k.art === 'kampf' && !fester;
    const [rx, ry] = fester ? [fester.rx, fester.ry] : ruhig ? [7.8, 5.2] : k.art === 'boss' ? [12.4, 7.4] : k.art === 'mini' ? [11.4, 6.9] : [zwischen(o, 10.6, 12), zwischen(o, 6.3, 7.1)], r = { art: k.art, mx: 21 + zwischen(o, -0.4, 0.4), my: 14 + zwischen(o, -0.3, 0.3), rx, ry, wellig: [zwischen(o, 0, 6.28), zwischen(o, 0, 6.28), zwischen(o, 0, 6.28)] };
    const umriss = kampf ? waehle(o, UMRISSE) : UMRISSE[0], objekte = [], wasser = [], tief = [], bruecken = [], furten = [];
    // Wie weit liegt (x, y) im Platz, außerhalb negativ
    const platz = (x, y) => { let best = -9; for (const [a, b, c, d] of umriss) { const u = (x - r.mx - a * rx) / (c * rx), v = (y - r.my - b * ry) / (d * ry), w = Math.atan2(v, u), g = 1 + 0.06 * Math.sin(2 * w + r.wellig[0]) + 0.05 * Math.sin(3 * w + r.wellig[1]) + 0.035 * Math.sin(5 * w + r.wellig[2]); best = Math.max(best, (g - Math.hypot(u, v)) * d * ry); } return best; };
    // Wege: von links herein, nach rechts hinaus. Zwei oder drei Ausgänge fächern sich auf
    const e = zwischen(o, -2.5, 2.5), wege = [kurve([[-3, r.my + e * 1.6], [4, r.my + e], [r.mx - rx * 0.8, r.my + e * 0.4], [r.mx, r.my]])], faecher = [[], [zwischen(o, -0.5, 0.5)], [-1, 1], [-1.12, 0, 1.12]][k.tueren];
    for (const s of faecher) wege.push(kurve([[r.mx, r.my], [r.mx + rx * 0.62, r.my + s * ry * 0.5], [r.mx + rx + 2.4, r.my + s * (ry * 0.62 + 0.6)], [breit + 3, r.my + s * ry * 1.25 + zwischen(o, -0.8, 0.8)]]));
    const wert = new Float32Array(fb * fh).fill(-9), spur = new Float32Array(fb * fh).fill(9);
    wege.forEach((linie, nr) => linie.forEach(([x, y], i) => { const halb = nr ? 1.75 : 2, w = halb + Math.sin(i * 0.23 + r.wellig[0]) * 0.25 + Math.sin(i * 0.61 + r.wellig[1]) * 0.15, R = halb + 2.2; for (let b = Math.max(0, Math.floor((y - R) * F)); b < Math.min(fh, (y + R) * F); b++) for (let a = Math.max(0, Math.floor((x - R) * F)); a < Math.min(fb, (x + R) * F); a++) { const q = b * fb + a, d = Math.hypot((a + 0.5) / F - x, (b + 0.5) / F - y); if (w - d > wert[q]) wert[q] = w - d; if (d + 0.3 < spur[q] && !(fester && nr && nr - 1 === fester.geheim)) spur[q] = d + 0.3; } }));
    for (let b = 0; b < fh; b++) for (let a = 0; a < fb; a++) { const v = platz((a + 0.5) / F, (b + 0.5) / F), q = b * fb + a, d = Math.max(0, 1.6 - Math.abs(v - wert[q])) / 1.6; wert[q] = Math.max(v, wert[q]) + d * d * 0.4; }
    const land = new Uint8Array(fb * fh); for (let q = 0; q < land.length; q++) land[q] = wert[q] > 0 ? 1 : 0;
    const L = { saat, nr: k.nr, art: k.art, land: k.land, breit, hoch, fb, fh, F, raum: r, raeume: [r], objekte, bruecken, furten, wege, themen: {}, sperren: { alle: [], hinten: [], vorn: [], geheim: [] }, tueren: [], steig: !!(fester && fester.steig), farn: !!(fester && fester.farn), flach: [] }; L.rand = abstaende(fb, fh, land);

    // Tore: Wo Wege den Platz verlassen, stehen Dornen an seinem Rand entlang. Der Eingang bleibt danach zu
    const aussen = []; wege.forEach((linie, nr) => { const l = nr ? linie : linie.slice().reverse(), i = l.findIndex(q => platz(q[0], q[1]) < -0.7), tor = { x: l[i][0], y: l[i][1] }; const z = l[Math.min(l.length - 1, i + 3)], davor = l[Math.max(0, i - 5)], tuer = { x: z[0], y: z[1], tor, davor: { x: davor[0] + (nr ? -0.6 : 0.6), y: davor[1] } }; aussen.push({ nr: nr - 1, l, ab: Math.min(l.length - 1, i + 3) }); if (nr) L.tueren.push(tuer); else { L.eingang = tuer; L.start = { x: tuer.davor.x, y: tuer.davor.y }; r.tor = tor; } });
    { let vor = null; const dazu = (x, y) => { if (lesen(L, L.rand, x, y) < -0.45) return; const q = { x, y, r: 0.45, l: 0 }; L.sperren.alle.push(q); (x < r.mx ? L.sperren.hinten : L.sperren.vorn).push(q); if (fester && fester.geheim != null) { const t = L.tueren[fester.geheim].tor; if (x < r.mx || Math.hypot(t.x - x, t.y - y) < 3.2) L.sperren.geheim.push(q); } };
      for (let w = 0; w <= 6.3; w += 0.01) { let t = 1.7; const c = Math.cos(w) * rx, s = Math.sin(w) * ry; while (t > 0.3 && platz(r.mx + c * t, r.my + s * t) < -0.7) t -= 0.01; const x = r.mx + c * t, y = r.my + s * t, d = vor ? Math.hypot(x - vor[0], y - vor[1]) : 9; if (d < 0.45) continue; if (vor && d > 0.6) for (let k = 0.45; k < d; k += 0.45) dazu(vor[0] + (x - vor[0]) * k / d, vor[1] + (y - vor[1]) * k / d); dazu(x, y); vor = [x, y]; } }
    // An festen Orten kann jeder Weg für sich zugewachsen sein. w5 heißt: offen sind nur die Wege mit den Zahlen 1 und 4. 1 = der Weg zurück, 2, 4, 8 = die Ausgänge
    if (fester) { const tore = [L.eingang, ...L.tueren].map(t => t.tor), bei = L.sperren.alle.map(q => { let n = 0, m = 1e9; tore.forEach((t, i) => { const d = Math.hypot(t.x - q.x, t.y - q.y); if (d < m) { m = d; n = i; } }); return n; }); for (let k = 0; k < 1 << tore.length; k++) L.sperren['w' + k] = L.sperren.alle.filter((q, i) => !(k >> bei[i] & 1)); }
    // Wer hat den Platz verlassen, und auf welchem Weg? Gibt { nr, zurueck } oder null. nr: Ausgang, -1 = der Weg, auf dem man kam.
    // Es zählt die ganze Breite des Weges und alles dahinter, nicht nur seine Mitte. zurueck: so weit muss er hinein, um wieder davor zu stehen
    L.hinaus = (x, y) => { if (platz(x, y) > -0.6) return null; let best = null, k = 0, m = 1e9; for (const w of aussen) w.l.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - y); if (d < m) { m = d; best = w; k = i; } }); if (k < best.ab) return null; const [a, b] = best.l[k], [c, d] = best.l[best.ab - 1]; return { nr: best.nr, zurueck: [c - a, d - b] }; };
    // Hindernisse: genug Abstand, damit man überall durchkommt
    const w = {}, an = (art, dx, dy, weit = 1.8) => {
      const D = DINGE[art], x = r.mx + dx, y = r.my + dy, q = { art, x, y, r: D.r, l: D.l || 0, laengs: !!D.laengs, hoch: !!D.hoch, bruch: !!D.bruch }, enden = q.l ? [-q.l, 0, q.l].map(k => q.laengs ? [x, y + k] : [x + k, y]) : [[x, y]];
      for (const [a, b] of enden) {
        if (lesen(L, L.rand, a, b) < q.r + weit - 0.1) return false; for (const p of objekte) if (naehe(p, a, b) < p.r + q.r + weit) return false;
        if (w.bruecke) for (const p of [w.bruecke, w.furt]) if (Math.hypot(a - p[0], b - p[1]) < 3.4) return false; if (w.teich && Math.hypot((a - w.teich[0]) / (w.teich[2] + q.r + weit), (b - w.teich[1]) / (w.teich[3] + q.r + weit)) < 1) return false; if (w.bach && w.bach.some((c, i) => i && strecke(w.bach[i - 1], c, a, b) < 1.1 + q.r + 1.6)) return false;
        for (const t of [r.tor, L.start, ...L.tueren.map(t => t.tor)]) if (Math.hypot(a - t.x, b - t.y) < q.r + 2.3) return false;
      }
      q.k = objekte.length; objekte.push(q); return true;
    };
    const fest = l => { for (const [art, x, y] of l) { const D = DINGE[art]; objekte.push({ art, x: r.mx + x, y: r.my + y, r: D.r, l: D.l || 0, laengs: false, hoch: !!D.hoch, still: !!D.still, bruch: false, k: objekte.length }); } };
    if (kampf) { const t = k.thema || waehle(o, LAENDER[k.land]); L.themen[r.art] = t; r.thema = THEMEN[t].name; THEMEN[t].bauen(o, r, an, w); }
    if (k.art === 'mini') for (const [x, y] of [[-0.42, -0.36], [0.34, -0.42], [-0.3, 0.42], [0.42, 0.36]]) an('findling' + ganz(o, 0, 1), rx * x + zwischen(o, -0.8, 0.8), ry * y + zwischen(o, -0.3, 0.3), 1.6);
    if (k.art === 'boss') for (const [x, y] of [[-0.5, -0.42], [0.14, -0.5], [-0.2, 0.5], [0.46, 0.4]]) an('grenzstein', rx * x + zwischen(o, -0.5, 0.5), ry * y + zwischen(o, -0.2, 0.2), 1.6);
    if (k.art === 'start') fest([['zelt', -3.4, -2.6], ['lagerfeuer', -1.2, -0.4], ['stumpf', -2.9, 0.8]]); if (k.art === 'rast') { fest([['karren', -2.4, -2.9], ['haendler', -0.4, -2.7], ['brunnen', 3.6, -2.1]]); L.laden = [-2.4, 0, 2.4].map(x => ({ x: r.mx + x - 1.2, y: r.my + 0.2 })); L.brunnen = { x: r.mx + 3.6, y: r.my - 0.9 }; }
    if (fester) { r.thema = fester.name; fest(fester.dinge); if (fester.brunnen) L.brunnen = { x: r.mx + fester.brunnen[0], y: r.my + fester.brunnen[1] + 1.2 }; L.flach = (fester.flach || []).map(([n, x, y]) => ({ n, x: r.mx + x, y: r.my + y })); }
    if (fester && fester.bach) { const [x, y] = fester.bach, a = r.mx + x; w.bach = [[a + 0.8, -2], [a - 0.6, r.my - ry * 0.6], [a, r.my + y], [a + 0.7, r.my + ry * 0.7], [a - 0.5, HOCH + 2]]; w.bruecke = [a, r.my + y]; }
    if (fester && fester.zulauf) wasser.push({ linie: kurve(fester.zulauf.map(([x, y]) => [r.mx + x, r.my + y])), halb: 0.62 });
    if (w.teich) tief.push({ teich: w.teich }); if (w.bach) { wasser.push({ linie: kurve(w.bach), halb: 0.95 }); bruecken.push({ x: w.bruecke[0], y: w.bruecke[1] }); if (w.furt) furten.push(w.furt); }
    const nass = new Uint8Array(fb * fh), zone = (x, y, R, f) => { for (let b = Math.max(0, Math.floor((y - R) * F)); b < Math.min(fh, (y + R) * F); b++) for (let a = Math.max(0, Math.floor((x - R) * F)); a < Math.min(fb, (x + R) * F); a++) f(b * fb + a, (a + 0.5) / F, (b + 0.5) / F); };
    for (const q of wasser) q.linie.forEach(([x, y], i) => { const h = q.halb + Math.sin(i * 0.35 + x) * 0.16; zone(x, y, h, (k, a, b) => { if (Math.hypot(a - x, b - y) < h) nass[k] = 1; }); });
    for (const { teich: [x, y, a, b] } of tief) zone(x, y, a + 0.6, (k, p, q) => { const w = Math.atan2(q - y, p - x), g = 1 + 0.09 * Math.sin(w * 2 + x) + 0.07 * Math.sin(w * 3 + y); if (Math.hypot((p - x) / a, (q - y) / b) < g) nass[k] = 1; });
    L.nass = abstaende(fb, fh, nass);
    // seicht: 1 = Furt, dort kann man durchwaten
    const gut = new Uint8Array(fb * fh), seicht = L.seicht = new Uint8Array(fb * fh); for (const [x, y] of furten) zone(x, y, 1.9, (k, a, b) => { if (Math.abs(b - y) < 1.3 + 0.15 * Math.sin(a * 5)) seicht[k] = 1; });
    for (let q = 0; q < gut.length; q++) gut[q] = land[q] && (!nass[q] || seicht[q]) ? 1 : 0;
    for (const b of bruecken) zone(b.x, b.y, 2.1, (k, x, y) => { if (Math.abs(x - b.x) < 2 && Math.abs(y - b.y) < 1.28) gut[k] = 1; else if (Math.abs(x - b.x) < 1.62 && Math.abs(y - b.y) < 1.75) gut[k] = 0; });
    L.geh = abstaende(fb, fh, gut); L.spur = spur;
    // nahe: welche Körper man bei einer Kachel prüfen muss
    const nahe = L.nahe = new Array(breit * hoch); objekte.sort((a, b) => a.y - b.y); for (let j = 0; j < hoch; j++) for (let i = 0; i < breit; i++) { const l = objekte.filter(q => Math.abs(q.x - i - 0.5) < 4.5 && naehe(q, i + 0.5, j + 0.5) < q.r + 2); if (l.length) nahe[j * breit + i] = l; }
    // drin: von der Mitte aus zu erreichen, solange alle Dornen stehen. In abgeschnittene Zipfel gehört nichts hinein
    const drin = new Uint8Array(fb * fh), zu = q => { const x = (q % fb + 0.5) / F, y = (Math.floor(q / fb) + 0.5) / F; if (L.geh[q] < 0.45) return true; for (const p of L.sperren.alle) if (naehe(p, x, y) < 0.9) return true; const l = nahe[Math.floor(y) * breit + Math.floor(x)]; return !!l && l.some(p => naehe(p, x, y) < p.r + 0.42); };
    const stapel = [Math.floor(L.start.y * F) * fb + Math.floor(L.start.x * F)]; drin[stapel[0]] = 1; while (stapel.length) { const q = stapel.pop(); for (const n of [q + 1, q - 1, q + fb, q - fb]) if (n >= 0 && n < drin.length && !drin[n]) { drin[n] = zu(n) ? 2 : 1; if (drin[n] === 1) stapel.push(n); } }
    const frei = L.frei = (x, y, d) => drin[Math.floor(y * F) * fb + Math.floor(x * F)] === 1 && lesen(L, L.geh, x, y) > d && platz(x, y) > d && objekte.every(q => naehe(q, x, y) > q.r + d);
    // Krüge am Rand, Pulverfässer mitten auf dem Platz
    L.urnen = []; L.faesser = []; if (!ruhig) for (let n = ganz(o, 2, 4), v = 0; n > 0 && v < 60; v++) { const a = zwischen(o, 0, 6.28), x = r.mx + Math.cos(a) * rx * zwischen(o, 0.7, 1), y = r.my + Math.sin(a) * ry * zwischen(o, 0.7, 1); if (frei(x, y, 0.45) && !frei(x, y, 1.6) && L.urnen.every(u => Math.hypot(u.x - x, u.y - y) > 0.9) && [L.start, ...L.tueren.map(t => t.tor)].every(t => Math.hypot(t.x - x, t.y - y) > 2)) { L.urnen.push({ x, y }); n--; } }
    if (kampf && k.nr > 1) for (let n = ganz(o, 0, 3), v = 0; n > 0 && v < 40; v++) { const x = r.mx + zwischen(o, -0.7, 0.7) * rx, y = r.my + zwischen(o, -0.7, 0.7) * ry; if (frei(x, y, 1.1) && Math.hypot(x - L.start.x, y - L.start.y) > 5 && L.faesser.every(u => Math.hypot(u.x - x, u.y - y) > 3)) { L.faesser.push({ x, y }); n--; } }
    // auf: Hier erscheint die Belohnung. gross: Hier wartet ein großer Gegner
    const naechste = (zx, zy, d) => { let best = { x: r.mx, y: r.my }, m = 1e9; for (let a = -rx; a < rx; a += 0.5) for (let b = -ry; b < ry; b += 0.5) if (frei(r.mx + a, r.my + b, d)) { const q = Math.hypot(a - zx, b - zy); if (q < m) { m = q; best = { x: r.mx + a, y: r.my + b }; } } return best; };
    L.auf = naechste(ruhig ? 1.6 : 0, ruhig ? 0.6 : 0, 0.9); L.gross = naechste(rx * 0.45, 0, 1.2);
    // Zwei Stellen links und rechts davon für die Funde, weit genug auseinander für ihre Schilder
    L.funde = [-1, 1].map(s => naechste(L.auf.x - r.mx + s * 3.3, L.auf.y - r.my, 0.6)); return L;
  }
  function strecke([ax, ay], [bx, by], x, y) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); }
  G.Wald = { bauen, lesen, naehe, DINGE, THEMEN, FEST, LAENDER, F, BREIT, HOCH };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
