// Nahtlose Bodenbilder für den Wald, 256 × 256 Punkte. Der Shader im Spiel legt sie nach den Abstandsfeldern aneinander.
import { saeen, rnd, rr } from './technik.js';
import { VERLAUF } from './farben.js';
const N = 256, mod = (a, n = N) => ((a % n) + n) % n, zahl = h => parseInt(h, 16);
const blatt = (h = N) => { const i = new Array(N * h).fill(0); return { i, h, setzen: (x, y, c) => { i[mod(Math.floor(y), h) * N + mod(Math.floor(x))] = c; }, an: (x, y) => i[mod(Math.floor(y), h) * N + mod(Math.floor(x))] }; };
// Weiches Rauschen, das sich an den Rändern wiederholt. zellen: Gitterweite
function rauschen(zellen) { const g = Array.from({ length: zellen * zellen }, rnd), s = v => v * v * (3 - 2 * v); return (x, y) => { const u = x / N * zellen, v = y / N * zellen, i = Math.floor(u), j = Math.floor(v), p = s(u - i), q = s(v - j), w = (a, b) => g[mod(b, zellen) * zellen + mod(a, zellen)]; return (w(i, j) * (1 - p) + w(i + 1, j) * p) * (1 - q) + (w(i, j + 1) * (1 - p) + w(i + 1, j + 1) * p) * q; }; }
const stempel = (b, x, y, zeilen, farben) => zeilen.forEach((z, j) => [...z].forEach((c, i) => { if (c !== '.') b.setzen(x + i, y + j, farben[c]); }));
const fertig = (b, h = N) => ({ b: N, h, ax: 0, ay: 0, i: b.i });
const HALME = [['a..a.', 'ab.a.', '.bab.', '.cbc.'], ['.a..', 'ab.a', '.bcb'], ['a.', 'ba', 'cb'], ['..a..a', 'a.b.ab', '.bbcb.', '..cc..'], ['a...a', '.b.b.', '.cbc.'], ['.a.', 'ab.', '.bc']];
// Flecken in nahe beieinanderliegenden Tönen, ihre Ränder folgen dem Rauschen
function flecken(b, grob, fein, toene, grenzen) { for (let y = 0; y < b.h; y++) for (let x = 0; x < N; x++) { const v = grob(x, y) * 0.7 + fein(x, y) * 0.3; b.setzen(x, y, toene[grenzen.filter(g => v > g).length]); } }
function wiese(toene, halm, wieviel) {
  const b = blatt(), grob = rauschen(6), fein = rauschen(22), dicht = rauschen(9); flecken(b, grob, fein, toene, [0.42, 0.6]);
  for (let k = 0; k < wieviel; k++) { const x = rnd() * N, y = rnd() * N; if (dicht(x, y) < 0.38 + rnd() * 0.25) continue; const s = halm[grob(x, y) > 0.56 ? 1 : 0]; stempel(b, x, y, HALME[Math.floor(rnd() * HALME.length)], s); } return b;
}
export function grund() {
  const aus = {}, G = VERLAUF.gras, E = VERLAUF.erde;
  { saeen(101); const b = wiese([zahl('59a746'), zahl('62b049'), zahl('6cb94c')], [{ a: zahl('82c752'), b: zahl('6fb94c'), c: zahl('4a9845') }, { a: zahl('98d658'), b: zahl('7cc650'), c: zahl('55a347') }], 1500); aus.grund_wiese = fertig(b); }
  { saeen(202); const b = wiese([zahl('2a6640'), zahl('307044'), zahl('397c46')], [{ a: zahl('479048'), b: zahl('397f46'), c: zahl('22563b') }, { a: zahl('5aa54a'), b: zahl('438a47'), c: zahl('296540') }], 1900); for (let k = 0; k < 70; k++) stempel(b, rnd() * N, rnd() * N, rnd() < 0.5 ? ['.a', 'ab'] : ['ab', '.b'], rnd() < 0.5 ? { a: zahl('c98f45'), b: zahl('8c5a34') } : { a: zahl('a8693c'), b: zahl('6c4838') }); aus.grund_dickicht = fertig(b); }
  { saeen(303); const b = blatt(), grob = rauschen(7), fein = rauschen(26); flecken(b, grob, fein, [zahl('c2925c'), zahl('cb9d65'), zahl('d6ad74')], [0.4, 0.6]);
    for (let k = 0; k < 420; k++) { const x = rnd() * N, y = rnd() * N, w = 1 + Math.floor(rnd() * 4); for (let i = 0; i < w; i++) b.setzen(x + i, y, rnd() < 0.55 ? zahl('b4824f') : zahl('e2bf88')); }
    const S = { h: zahl('f2dfb8'), m: zahl('d9bd92'), d: zahl('a07850'), s: zahl('8f6442') }; for (let k = 0; k < 64; k++) stempel(b, rnd() * N, rnd() * N, [['.hm.', 'hmmd', '.dds'], ['.hhm.', 'hmmmd', 'mmmdd', '.dds.'], ['hm', 'ds'], ['.hm', 'hmd', 'sds']][Math.floor(rnd() * 4)], S); aus.grund_erde = fertig(b); }
  // Bach: Strömung von oben nach unten. Teich: liegende Wellen
  for (const [n, saat] of [['grund_bach', 404], ['grund_teich', 505]]) { saeen(saat); const b = blatt(), grob = rauschen(8), fein = rauschen(20), bach = n === 'grund_bach'; flecken(b, grob, fein, [zahl('2f74bf'), zahl('3a86d0'), zahl('4794da')], [0.4, 0.6]);
    for (let k = 0; k < (bach ? 260 : 150); k++) { let x = rnd() * N, y = rnd() * N; const l = bach ? 5 + rnd() * 16 : 5 + rnd() * 12, c = rnd() < 0.3 ? zahl('a9e2fa') : zahl('66b4ec'), w = rnd() * 6; for (let i = 0; i < l; i++) { if (bach) b.setzen(x + Math.sin(i * 0.35 + w) * 1.4, y + i, c); else b.setzen(x + i, y + (i < 2 || i > l - 3 ? 1 : 0), c); } } aus[n] = fertig(b); }
  // Böschung: oben im Schatten, darin Steine und Wurzeln. Zeile 0 liegt unter der Graskante
  { saeen(606); const b = blatt(16), t = rauschen(40); for (let y = 0; y < 16; y++) for (let x = 0; x < N; x++) { const v = y / 15 + (t(x, y * 5) - 0.5) * 0.5; b.setzen(x, y, v < 0.24 ? E[1] : v < 0.6 ? zahl('744a3a') : v < 0.92 ? E[2] : zahl('9c6c46')); }
    const S = { h: zahl('c4b8a8'), m: zahl('9a8c88'), d: zahl('665a68') }; for (let k = 0; k < 26; k++) stempel(b, rnd() * N, 4 + rnd() * 7, [['.hm.', 'hmmd', '.dd.'], ['.hhm.', 'hmmmd', 'mmmdd', '.ddd.'], ['hm', 'dd']][Math.floor(rnd() * 3)], S); for (let k = 0; k < 24; k++) { let x = rnd() * N; const n = 5 + rnd() * 8; for (let i = 0; i < n; i++) { b.setzen(x, 1 + i, i % 3 ? E[3] : zahl('b98a5a')); x += rr(-0.9, 0.9); } } aus.grund_hang = fertig(b, 16); }
  return aus;
}
