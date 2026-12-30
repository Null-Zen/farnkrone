// Der Wald: Die Wege sind von Hand vorgegeben, die Kampfplätze daran würfelt jeder Lauf neu.
// Statt aus Kacheln besteht er aus Abstandsfeldern: rand (zum Waldsaum), nass (zum Ufer) und geh (zum Rand des Begehbaren), alle in Kacheln.
(function (G) {
  'use strict';
  const { zahl, zwischen, ganz, chance, waehle } = G.Zufall, F = 4;   // F: Messpunkte je Kachel
  // hoch: hält Geschosse und Blicke auf. r: Körper, l: halbe Länge, laengs: liegt von oben nach unten statt quer. bruch: zerbricht, wenn der Endgegner hineinrennt
  const DINGE = {
    findling0: { r: 0.8, hoch: true, bruch: true }, findling1: { r: 0.72, hoch: true, bruch: true }, stein0: { r: 0.4 }, stamm0: { r: 0.36, l: 1.45 }, stumpf: { r: 0.45 }, riesenstumpf: { r: 1.25, hoch: true },
    menhir0: { r: 0.48, hoch: true }, menhir1: { r: 0.48, hoch: true }, ruine0: { r: 0.46, hoch: true }, ruine1: { r: 0.46, hoch: true }, mauer0: { r: 0.4, l: 1.1, hoch: true }, mauer1: { r: 0.44, l: 1.1, laengs: true, hoch: true }, brunnenstein: { r: 0.36 }, birke: { r: 0.26, hoch: true }, riesenpilz: { r: 0.42, hoch: true }
  };
  // Drei Wege. punkte: Verlauf, benannte Punkte sind Plätze. bach: kreuzt den Weg hinter dem Raubritter, dort steht die Brücke
  const WEGE = [
    { breit: 176, hoch: 54, punkte: [['start', 9, 35], [16, 31], [20, 25], ['eins', 30, 19], [40, 14.5], [45, 21], ['zwei', 51, 31], [60, 39.5], [70, 39], ['mini', 82, 31], [93, 28], [98, 28], [103, 22], ['drei', 112, 15], [123, 13.5], [128, 20], ['vier', 131, 31], [140, 41], [150, 39], ['boss', 161, 29]], neben: [['zwei', 51, 31], [57, 23.5], ['neben', 67, 20]], bach: [[92, -2], [93.5, 8], [96.5, 17], [95.5, 25], [95.5, 31], [93, 38], [95, 46], [93, 56]] },
    { breit: 179, hoch: 54, punkte: [['start', 9, 14], [17, 12.5], [22, 19], ['eins', 30, 28], [40, 38.5], [49, 38], ['zwei', 60, 30], [65, 21], [72, 13.5], ['mini', 84, 14], [95, 18], [100, 18], [104, 26], ['drei', 112, 36], [123, 41.5], [129, 36], ['vier', 133, 26], [139, 14.5], [150, 12], ['boss', 163, 20]], neben: [['zwei', 60, 30], [68, 37], ['neben', 78, 39]], bach: [[99, -2], [97, 6], [97.5, 15], [97.5, 21], [94, 28], [95, 38], [92, 46], [94, 56]] },
    { breit: 174, hoch: 58, punkte: [['start', 9, 24], [15, 18], [22, 13.5], ['eins', 33, 14], [43, 16], [47, 24], ['zwei', 48, 35], [54, 45], [63, 45.5], ['mini', 77, 37], [88, 31], [93, 31], [98, 24], ['drei', 107, 16], [118, 13], [123, 20], ['vier', 124, 32], [133, 43.5], [144, 44.5], ['boss', 158, 35]], neben: [['zwei', 48, 35], [37, 39], ['neben', 27, 34]], bach: [[88, -2], [90, 10], [88.5, 20], [90.5, 28], [90.5, 34], [92, 42], [89, 50], [90, 60]] }
  ];
  // Halbe Breite und Höhe der Plätze
  const GROSS = { start: [5, 3.8], eins: [9.4, 6], zwei: [10, 6.2], neben: [7.6, 5.2], mini: [10.4, 6.3], drei: [10, 6.2], vier: [10.4, 6.3], boss: [12.2, 7] };

  // Wechselnde Kampfplätze. p: Platz, an(art, x, y) stellt etwas relativ zur Mitte auf und gibt zurück, ob dort Platz war
  const streuen = (o, p, an, art, n) => { let da = 0; for (let i = 0; i < 40 && da < n; i++) if (an(typeof art === 'string' ? art : waehle(o, art), zwischen(o, -p.rx, p.rx) * 0.8, zwischen(o, -p.ry, p.ry) * 0.8)) da++; };
  const ring = (o, p, an, arten, n, weit) => { const w = zwischen(o, 0, 6.28); for (let i = 0; i < n; i++) { const a = w + (i + zwischen(o, -0.15, 0.15)) / n * 6.283; an(waehle(o, arten), Math.cos(a) * p.rx * weit, Math.sin(a) * p.ry * weit); } };
  const THEMEN = {
    riese: { name: 'Der gefällte Riese', bauen(o, p, an) { an('riesenstumpf', zwischen(o, -2, 2), zwischen(o, -0.8, 0.8)); streuen(o, p, an, 'stamm0', 2); streuen(o, p, an, ['stumpf', 'stein0', 'riesenpilz'], 3); } },
    steinring: { name: 'Der Steinkreis', bauen(o, p, an) { ring(o, p, an, ['menhir0', 'menhir1'], 7, 0.6); if (p.art !== 'neben') an('brunnenstein', zwischen(o, -0.6, 0.6), zwischen(o, -0.4, 0.4)); } },
    windbruch: { name: 'Der Windbruch', bauen(o, p, an) { an('stamm0', -p.rx * 0.45, zwischen(o, -2.4, -1)); an('stamm0', p.rx * 0.4, zwischen(o, 1, 2.4)); streuen(o, p, an, 'findling' + ganz(o, 0, 1), 1); streuen(o, p, an, 'stamm0', 2); streuen(o, p, an, 'stumpf', 2); } },
    ruine: { name: 'Das alte Kloster', bauen(o, p, an) { const s = chance(o, 0.5) ? 1 : -1; an('mauer0', -s * p.rx * 0.36, -p.ry * 0.42); an('mauer1', -s * p.rx * 0.62, p.ry * 0.16); for (const [x, y] of [[0.12, -0.44], [0.55, -0.34], [0.12, 0.4], [0.56, 0.38], [-0.22, 0.46]]) if (chance(o, 0.8)) an(chance(o, 0.55) ? 'ruine0' : 'ruine1', s * p.rx * x + zwischen(o, -0.4, 0.4), p.ry * y); an('brunnenstein', -s * p.rx * 0.3, p.ry * 0.05); } },
    birken: { name: 'Der Birkenhain', bauen(o, p, an) { streuen(o, p, an, 'birke', 6); streuen(o, p, an, ['stein0', 'stumpf'], 2); } },
    pilze: { name: 'Der Pilzkreis', bauen(o, p, an) { ring(o, p, an, ['riesenpilz'], 6, 0.55); if (p.art !== 'neben') streuen(o, p, an, ['stumpf', 'stein0'], 2); } },
    tuempel: { name: 'Der Tümpel', bauen(o, p, an, w) { w.teich = [p.mx + zwischen(o, -1.5, 1.5), p.my + zwischen(o, -0.5, 0.5), zwischen(o, 2.7, 3.3), zwischen(o, 1.4, 1.7)]; streuen(o, p, an, ['findling0', 'findling1', 'riesenpilz'], 3); streuen(o, p, an, 'stein0', 1); } },
    furt: { name: 'Die Furt', bauen(o, p, an, w) { const x = p.mx + zwischen(o, -1.5, 1.5), q = zwischen(o, -0.7, 0.7); w.bach = [[x - q, p.my - p.ry - 5], [x + q, p.my - p.ry * 0.5], [x, p.my], [x - q, p.my + p.ry * 0.5], [x + q, p.my + p.ry + 5]]; const s = chance(o, 0.5) ? 1 : -1; w.bruecke = [x, p.my - s * p.ry * 0.46]; w.furt = [x, p.my + s * p.ry * 0.5]; streuen(o, p, an, ['findling0', 'findling1'], 3); streuen(o, p, an, ['stumpf', 'stein0'], 2); } }
  };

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

  function bauen(saat, nacht) {
    const o = { zufall: (saat ^ 0x3c6ef37) | 0 }, weg = WEGE[ganz(o, 0, WEGE.length - 1)], kippt = chance(o, 0.5), breit = weg.breit, hoch = weg.hoch, fb = breit * F, fh = hoch * F, y2 = y => kippt ? hoch - y : y;
    const punkt = q => typeof q[0] === 'string' ? [q[1], y2(q[2])] : [q[0], y2(q[1])], raeume = [], haupt = kurve(weg.punkte.map(punkt)), neben = kurve(weg.neben.map(punkt)), objekte = [], wasser = [], tief = [], bruecken = [], furten = [];
    for (const q of [...weg.punkte, weg.neben[2]]) if (typeof q[0] === 'string') { const [x, y] = punkt(q), [a, b] = GROSS[q[0]], rx = a * zwischen(o, 0.96, 1.06), ry = b * zwischen(o, 0.96, 1.06); raeume.push({ art: q[0], mx: x, my: y, rx, ry, x: x - rx, y: y - ry, b: rx * 2, h: ry * 2, wellig: [zwischen(o, 0, 6.28), zwischen(o, 0, 6.28), zwischen(o, 0, 6.28)] }); }
    // Begehbar ist, was nah genug am Weg oder auf einem Platz liegt. Beides geht weich ineinander über
    const wert = new Float32Array(fb * fh).fill(-9), spur = new Float32Array(fb * fh).fill(9);
    const stempel = (linie, halb, breite, welle) => linie.forEach(([x, y], i) => { const w = halb + Math.sin(i * 0.23 + welle) * 0.35 + Math.sin(i * 0.61 + welle * 2) * 0.2, R = halb + 2.2; for (let b = Math.max(0, Math.floor((y - R) * F)); b < Math.min(fh, (y + R) * F); b++) for (let a = Math.max(0, Math.floor((x - R) * F)); a < Math.min(fb, (x + R) * F); a++) { const k = b * fb + a, d = Math.hypot((a + 0.5) / F - x, (b + 0.5) / F - y); if (w - d > wert[k]) wert[k] = w - d; const s = d + breite; if (s < spur[k]) spur[k] = s; } });
    const ende = haupt.length - 12; stempel(haupt.slice(0, ende), 2.55, 0, raeume[0].wellig[0]); stempel(neben, 2, 0.45, raeume[1].wellig[0]);
    for (const r of raeume) for (let b = Math.max(0, Math.floor((r.my - r.ry * 1.4) * F)); b < Math.min(fh, (r.my + r.ry * 1.4) * F); b++) for (let a = Math.max(0, Math.floor((r.mx - r.rx * 1.4) * F)); a < Math.min(fb, (r.mx + r.rx * 1.4) * F); a++) {
      const x = ((a + 0.5) / F - r.mx) / r.rx, y = ((b + 0.5) / F - r.my) / r.ry, w = Math.atan2(y, x), g = 1 + 0.06 * Math.sin(2 * w + r.wellig[0]) + 0.05 * Math.sin(3 * w + r.wellig[1]) + 0.035 * Math.sin(5 * w + r.wellig[2]), v = (g - Math.hypot(x, y)) * r.ry, k = b * fb + a, d = Math.max(0, 1.6 - Math.abs(v - wert[k])) / 1.6; wert[k] = Math.max(v, wert[k]) + d * d * 0.4;
    }
    const land = new Uint8Array(fb * fh); for (let k = 0; k < land.length; k++) land[k] = wert[k] > 0 ? 1 : 0; const L = { saat, nacht, breit, hoch, fb, fh, F, raeume, objekte, kippt, bruecken, furten, themen: {}, sperren: {} }; L.rand = abstaende(fb, fh, land);

    // Kampfplätze: Jeder bekommt ein anderes Thema. Beim Raubritter und beim Wurzelkönig stehen immer Felsen, gegen die man sie locken kann
    const topf = Object.keys(THEMEN), klein = ['steinring', 'pilze', 'birken'], ziehe = l => { const t = waehle(o, l); topf.splice(topf.indexOf(t), 1); return t; }, plaetze = {}; plaetze.neben = ziehe(klein); for (const r of ['eins', 'zwei', 'drei', 'vier']) plaetze[r] = ziehe(topf.filter(t => t !== 'furt' || r === 'eins' || r === 'drei'));   // bei den anderen läuft der Weg von oben nach unten, dort läge der Bach längs darauf
    const stelle = (r, w) => (art, dx, dy, weit = 2) => {
      const D = DINGE[art], x = r.mx + dx, y = r.my + dy, q = { art, x, y, r: D.r, l: D.l || 0, laengs: !!D.laengs, hoch: !!D.hoch, bruch: !!D.bruch }; const enden = q.l ? [-q.l, 0, q.l].map(k => q.laengs ? [x, y + k] : [x + k, y]) : [[x, y]];
      for (const [a, b] of enden) { if (lesen(L, L.rand, a, b) < q.r + weit - 0.1) return false; for (const p of objekte) if (naehe(p, a, b) < p.r + q.r + weit) return false; for (const b2 of w.bruecke ? [w.bruecke, w.furt] : []) if (Math.hypot(a - b2[0], b - b2[1]) < 3.4) return false; if (w.teich && Math.hypot((a - w.teich[0]) / (w.teich[2] + q.r + weit), (b - w.teich[1]) / (w.teich[3] + q.r + weit)) < 1) return false; if (w.bach && w.bach.some((c, i) => i && strecke(w.bach[i - 1], c, a, b) < 1.1 + q.r + 1.6)) return false; }
      if (r.art === 'neben' && Math.hypot(dx, dy) < 2.6 || r.art === 'boss' && Math.hypot(x - haupt[ende][0], y - haupt[ende][1]) < 3.6) return false; q.k = Math.floor(y) * breit + Math.floor(x); objekte.push(q); return true;
    };
    for (const r of raeume) {
      const w = {}, an = stelle(r, w); if (THEMEN[plaetze[r.art]]) { L.themen[r.art] = plaetze[r.art]; THEMEN[plaetze[r.art]].bauen(o, r, an, w); }
      if (r.art === 'mini') for (const [x, y] of [[-0.42, -0.36], [0.34, -0.42], [-0.3, 0.42], [0.42, 0.36]]) an('findling' + ganz(o, 0, 1), r.rx * x + zwischen(o, -0.8, 0.8), r.ry * y + zwischen(o, -0.3, 0.3), 1.8);
      if (r.art === 'boss') for (const [x, y] of [[-0.52, -0.38], [0, -0.5], [0.52, -0.38], [-0.52, 0.38], [0, 0.5], [0.52, 0.38]]) an('findling' + ganz(o, 0, 1), r.rx * x + zwischen(o, -0.7, 0.7), r.ry * y + zwischen(o, -0.25, 0.25), 2);
      if (w.teich) tief.push({ teich: w.teich }); if (w.bach) { wasser.push({ linie: kurve(w.bach), halb: 0.95, r, endet: true }); bruecken.push({ x: w.bruecke[0], y: w.bruecke[1] }); furten.push(w.furt); }
      r.thema = L.themen[r.art] ? THEMEN[L.themen[r.art]].name : null;
    }
    // Der große Bach mit der Brücke hinter dem Raubritter
    const bach = weg.bach.map(q => [q[0], y2(q[1])]), b3 = bach.find((q, i) => bach[i + 1] && bach[i + 1][0] === q[0]), b4 = bach[bach.indexOf(b3) + 1]; wasser.push({ linie: kurve(bach), halb: 1.2 }); bruecken.push({ x: b3[0], y: (b3[1] + b4[1]) / 2, haupt: true });
    const nass = new Uint8Array(fb * fh), zone = (x, y, R, f) => { for (let b = Math.max(0, Math.floor((y - R) * F)); b < Math.min(fh, (y + R) * F); b++) for (let a = Math.max(0, Math.floor((x - R) * F)); a < Math.min(fb, (x + R) * F); a++) f(b * fb + a, (a + 0.5) / F, (b + 0.5) / F); };
    for (const w of wasser) w.linie.forEach(([x, y], i) => { const rest = Math.min(i, w.linie.length - 1 - i) * 0.5, h = w.halb + Math.sin(i * 0.35 + x) * 0.16 + (w.endet && rest < 2.4 ? 0.5 * Math.max(0, 1 - Math.abs(rest - 1.2) / 1.2) : 0); zone(x, y, h, (k, a, b) => { if (Math.hypot(a - x, b - y) < h) nass[k] = 1; }); });
    for (const { teich: [x, y, a, b] } of tief) zone(x, y, a + 0.6, (k, p, q) => { const w = Math.atan2(q - y, p - x), g = 1 + 0.09 * Math.sin(w * 2 + x) + 0.07 * Math.sin(w * 3 + y); if (Math.hypot((p - x) / a, (q - y) / b) < g) nass[k] = 1; });
    L.nass = abstaende(fb, fh, nass);
    // seicht: 1 = Furt, dort kann man durchwaten. Wo ein Bach unerwartet einen Weg kreuzt, ist er immer seicht
    const gut = new Uint8Array(fb * fh), seicht = L.seicht = new Uint8Array(fb * fh); for (const [x, y] of furten) zone(x, y, 1.9, (k, a, b) => { if (Math.abs(b - y) < 1.3 + 0.15 * Math.sin(a * 5)) seicht[k] = 1; });
    for (let k = 0; k < gut.length; k++) { gut[k] = land[k] && (!nass[k] || seicht[k]) ? 1 : 0; } const eigen = (x, y) => raeume.some(r => L.themen[r.art] && ['furt', 'tuempel'].includes(L.themen[r.art]) && Math.hypot((x - r.mx) / r.rx, (y - r.my) / r.ry) < 1.25) || Math.hypot(x - b3[0], y - (b3[1] + b4[1]) / 2) < 6;
    for (let j = 0; j < fh; j++) for (let i = 0; i < fb; i++) { const k = j * fb + i; if (land[k] && nass[k] && !gut[k] && !eigen(i / F, j / F)) { seicht[k] = 1; gut[k] = 1; } }
    for (const b of bruecken) zone(b.x, b.y, 2.1, (k, x, y) => { if (Math.abs(x - b.x) < 2 && Math.abs(y - b.y) < 1.28) gut[k] = 1; else if (Math.abs(x - b.x) < 1.62 && Math.abs(y - b.y) < 1.75) gut[k] = 0; });
    L.geh = abstaende(fb, fh, gut); L.spur = spur; L.pfade = { haupt, neben };

    // nahe: welche Körper man bei einer Kachel prüfen muss
    const nahe = L.nahe = new Array(breit * hoch); objekte.sort((a, b) => a.y - b.y); for (let j = 0; j < hoch; j++) for (let i = 0; i < breit; i++) { const l = objekte.filter(q => Math.abs(q.x - i - 0.5) < 4.5 && naehe(q, i + 0.5, j + 0.5) < q.r + 2); if (l.length) nahe[j * breit + i] = l; }
    // Dornen schließen den Platz des Raubritters und des Wurzelkönigs, solange dort gekämpft wird
    for (const art of ['mini', 'boss']) { const r = raeume.find(q => q.art === art), aussen = ([x, y]) => Math.hypot((x - r.mx) / (r.rx + 0.9), (y - r.my) / (r.ry + 0.9)) > 1, l = L.sperren[art] = []; haupt.slice(0, ende).forEach((q, i) => { const v = haupt[i + 1]; if (!v || aussen(q) === aussen(v) || Math.abs(q[0] - r.mx) > r.rx + 3) return; const w = Math.atan2(v[1] - q[1], v[0] - q[0]), nx = -Math.sin(w), ny = Math.cos(w); const reihe = []; for (const s of [1, -1]) for (let d = s > 0 ? 0 : 0.45; d < 10; d += 0.45) { const x = q[0] + nx * d * s, y = q[1] + ny * d * s; if (lesen(L, L.rand, x, y) < -0.6) break; reihe.push([d * s, x, y]); } reihe.sort((a, c) => a[0] - c[0]); for (const [, x, y] of reihe) l.push({ x, y, r: 0.45, l: 0 }); }); }
    // Krüge stehen am Rand der Plätze, die Truhe in der Mitte des Nebenplatzes, die großen Gegner warten auf der Seite, zu der es weitergeht
    const frei = (x, y, d) => lesen(L, L.geh, x, y) > d && objekte.every(q => naehe(q, x, y) > q.r + d); L.urnen = [];
    for (const r of raeume) { if (r.art === 'start') continue; for (let n = ganz(o, 2, 4), v = 0; n > 0 && v < 30; v++) { const w = zwischen(o, 0, 6.28), x = r.mx + Math.cos(w) * (r.rx - 0.9), y = r.my + Math.sin(w) * (r.ry - 0.9); if (frei(x, y, 0.45) && !frei(x, y, 1.7) && L.urnen.every(u => Math.hypot(u.x - x, u.y - y) > 0.9) && spur[Math.floor(y * F) * fb + Math.floor(x * F)] > 2) { L.urnen.push({ x, y }); n--; } } }
    for (const r of raeume) { let best = [r.mx, r.my], m = 1e9; const zx = r.art === 'neben' ? 0 : r.rx * 0.45; for (let a = -r.rx; a < r.rx; a += 0.5) for (let b = -r.ry; b < r.ry; b += 0.5) if (frei(r.mx + a, r.my + b, 1.2)) { const d = Math.hypot(a - zx, b); if (d < m) { m = d; best = [r.mx + a, r.my + b]; } } r.auf = { x: best[0], y: best[1] }; }
    L.start = { x: raeume[0].mx, y: raeume[0].my }; return L;
  }
  function strecke([ax, ay], [bx, by], x, y) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); }
  G.Wald = { bauen, lesen, naehe, DINGE, THEMEN, WEGE, F };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
