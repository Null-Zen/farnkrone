// Die großen Bilder der Leute, die dem Knappen beistehen: Brustbilder von vorn, dazu Schleifstein und Honigbrot.
import { THREE, V, M, licht, teil, kugel, kiste, kegel, reif, kuppel, rohr, flach, glied, vieleck, drehkoerper, richten, bild } from './technik.js';
import { vogel } from './tiere.js';
const G = () => new THREE.Group(), GROSS = 3.7;
const scheibe = (rx, ry) => { const s = new THREE.Shape(); s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false); return s; };
// Auf die Kopfkugel legen: seitlich x, Höhe y, etwas vor der Haut
const auf = (k, geo, mat, x, y, vor = 0.004, dreh = 0) => { const r = 0.34, z = Math.sqrt(Math.max(0.01, r * r - x * x - y * y * 0.9)), m = teil(k, geo, mat, V(x, y, z + vor)); m.rotation.set(-y * 1.4, x * 1.9, dreh); return m; };
// Augen aus einzelnen Flächen. a: { iris, lid: 0..1 wie weit zu, braue, dick, schraeg, wimpern, lacht }
function gesicht(k, a) {
  const H = M(a.haut || 'haut'); teil(k, kugel(0.34, 40, 28), H, V(0, 0, 0), 0, [a.breit || 1, 1, 0.98]); teil(k, kugel(0.235, 30, 20), H, V(0, -0.15, 0.055), 0, [(a.breit || 1) * 1.04, 0.92, 0.94]); for (const s of [-1, 1]) teil(k, kugel(0.075), H, V(s * 0.335 * (a.breit || 1), -0.03, -0.01), 0, [0.55, 1.15, 0.85]);
  for (const s of [-1, 1]) {
    const x = s * 0.135 * (a.breit || 1), y = -0.015, g = G(), z = Math.sqrt(0.34 * 0.34 - 0.0182) + 0.03; g.position.set(x, y, z); g.rotation.set(-0.02, s * 0.3, 0); g.scale.setScalar(a.auge || 1.12); k.add(g); const F = (f, m, px, py, pz, r = 0) => teil(g, new THREE.ShapeGeometry(f, 20), m, V(px, py, pz), [0, 0, r]);
    if (a.lacht) { teil(g, new THREE.TorusGeometry(0.058, 0.014, 6, 20, 2.6), licht('auge'), V(0, -0.03, 0.01), [0, 0, 0.27]); }
    else { F(scheibe(0.068, 0.072), licht(0xfdf4e8), 0, 0, 0.004); F(scheibe(0.047, 0.062), licht(a.iris), s * -0.006, -0.004, 0.008); F(scheibe(0.026, 0.038), licht('auge'), s * -0.006, 0.002, 0.011); F(scheibe(0.015, 0.018), licht(0xffffff), -0.018, 0.026, 0.014); teil(g, kiste(0.165, 0.028, 0.02, 0.01), licht('auge'), V(0, 0.068 - (a.lid || 0) * 0.05, 0.012), [0, 0, s * (a.schraeg || -0.08)]); if (a.lid) teil(g, kiste(0.15, 0.05 * a.lid + 0.02, 0.018, 0.008), H, V(0, 0.092 - a.lid * 0.03, 0.01)); if (a.wimpern) teil(g, kiste(0.05, 0.02, 0.02, 0.006), licht('auge'), V(s * 0.085, 0.06, 0.004), [0, 0, s * 0.6]); }
    teil(g, kiste(a.brauenbreit || 0.15, a.dick || 0.026, 0.03, 0.012), M(a.braue), V(s * 0.004, 0.128, 0.0), [0, 0, s * (a.brauenschraeg || -0.1)]);
    if (a.wangen) auf(k, new THREE.ShapeGeometry(scheibe(0.05, 0.026), 16), licht(a.wangen), s * 0.2, -0.105, 0.012);
  }
  teil(k, kugel(a.nase || 0.036, 14, 10), M(a.haut || 'haut', 0, a.nasehell || 0), V(0, -0.075, 0.345), 0, [1, 0.85, 0.8]); if (a.mund) { const m = teil(k, new THREE.TorusGeometry(a.mund, 0.011, 6, 22, 2.0), licht(0x8a3a34), V(0, -0.175 + a.mund * 0.5, 0.306), [0.3, 0, Math.PI + 0.57]); m.scale.z = 0.6; }
}
const strähne = (k, stoff, x, y, z, r, l, d, hell = 0) => { const m = teil(k, kegel(r, l, 12), M(stoff, 0, hell), V(x, y, z)); richten(m, d); return m; };
function buste(stoff, breit = 1, aermel = stoff) {
  const g = G(), S = M(stoff), A = M(aermel, 0, -0.05); teil(g, drehkoerper([[0.13, 0.02], [0.27, -0.06], [0.4, -0.2], [0.42, -0.42], [0.37, -0.7], [0.36, -0.95]], 40), S, V(0, -0.42, -0.02), 0, [breit, 1, 0.74]); teil(g, rohr(0.12, 0.15, 0.24, 20), M('haut', 0, -0.14), V(0, -0.36, -0.02));
  for (const s of [-1, 1]) { teil(g, kugel(0.17, 24, 16), A, V(s * 0.4 * breit, -0.63, -0.02), 0, [1, 1.05, 0.95]); glied(g, V(s * 0.42 * breit, -0.68, -0.02), V(s * 0.5 * breit, -1.14, 0.0), 0.15, 0.135, A); } return g;
}
const kopf = (g, y = 0, neig = 0, dreh = 0) => { const k = G(); k.position.set(0, y, 0.03); k.rotation.set(0.03, dreh, neig); g.add(k); return k; };

function brand() {
  const g = buste('weiss', 1.16), k = kopf(g, 0.02, 0.04, 0.14); gesicht(k, { breit: 1.06, iris: 0xb8602c, braue: 'kuerbis', dick: 0.05, brauenbreit: 0.17, brauenschraeg: 0.16, nase: 0.06, schraeg: 0.12, lid: 0.35 });
  // Bart in Locken, dazu Schnurrbart und Kranz um die Glatze
  for (const [x, y, z, r, l, a] of [[0, -0.42, 0.2, 0.17, 0.56, 0], [-0.15, -0.38, 0.17, 0.16, 0.5, -0.25], [0.15, -0.38, 0.17, 0.16, 0.5, 0.25], [-0.27, -0.27, 0.08, 0.13, 0.42, -0.5], [0.27, -0.27, 0.08, 0.13, 0.42, 0.5], [-0.07, -0.33, 0.27, 0.12, 0.38, -0.12], [0.08, -0.33, 0.27, 0.12, 0.38, 0.12]]) strähne(k, 'kuerbis', x, y, z, r, l, [a, -1, 0.15], (x * 7 % 1) * 0.12); teil(k, kugel(0.24, 24, 16), M('kuerbis'), V(0, -0.24, 0.1), 0, [1.22, 0.75, 0.95]);
  for (const s of [-1, 1]) { glied(k, V(s * 0.02, -0.135, 0.36), V(s * 0.17, -0.18, 0.32), 0.052, 0.045, M('kuerbis', 0, 0.12)); glied(k, V(s * 0.17, -0.18, 0.32), V(s * 0.29, -0.13, 0.22), 0.045, 0.018, M('kuerbis', 0, 0.12)); for (const [y, l] of [[0.02, 0.2], [-0.1, 0.24], [0.12, 0.16]]) strähne(k, 'kuerbis', s * 0.35, y, -0.02, 0.085, l, [s * 0.4, -1, 0], -0.08); }
  teil(k, reif(0.352, 0.036), M('tuch'), V(0, 0.17, 0), [Math.PI / 2 - 0.12, 0, 0], [0.98, 0.95, 1.3]); for (const [x, y] of [[-0.21, 0.02], [0.24, -0.05]]) auf(k, new THREE.ShapeGeometry(scheibe(0.03, 0.014), 10), licht(0xb0593f), x, y - 0.07, 0.014, 0.5);
  // Schürze mit Riemen
  teil(g, kiste(0.62, 0.8, 0.2, 0.08), M('leder'), V(0, -1.02, 0.27)); for (const s of [-1, 1]) glied(g, V(s * 0.27, -0.68, 0.34), V(s * 0.33, -0.44, 0.02), 0.05, 0.05, M('leder', 0, -0.08)); teil(g, kiste(0.3, 0.2, 0.06, 0.02), M('leder', 0, 0.08), V(0.08, -1.12, 0.38));
  // Hammer über der Schulter, Faust davor
  const h = G(); teil(h, rohr(0.045, 0.05, 1.1, 14), M('holz'), V(0, 0.3, 0)); teil(h, kiste(0.62, 0.32, 0.34, 0.05), M('stahl'), V(0, 0.92, 0)); for (const s of [-1, 1]) teil(h, kiste(0.09, 0.37, 0.39, 0.03), M('stahl', 0, -0.15), V(s * 0.27, 0.92, 0)); h.position.set(-0.52, -0.92, 0.32); h.rotation.set(-0.1, 0.3, 0.28); g.add(h); glied(g, V(-0.58, -1.12, 0.02), V(-0.57, -0.92, 0.3), 0.14, 0.11, M('haut')); teil(g, kugel(0.13), M('haut'), V(-0.56, -0.86, 0.36), 0, [1, 0.95, 1]); for (let i = 0; i < 3; i++) teil(g, kugel(0.055), M('haut'), V(-0.5 - i * 0.03, -0.79 - i * 0.075, 0.46)); return g;
}
function wilda() {
  const g = buste('jagd', 0.9), k = kopf(g, 0, -0.05, -0.16); gesicht(k, { iris: 0x3f9a4a, braue: 'haar', wimpern: true, schraeg: -0.12, brauenschraeg: 0.1, mund: 0.06, wangen: 0xf0a080, nase: 0.03 });
  const H = 'tuch'; teil(k, kugel(0.37, 32, 24), M(H), V(0, 0.07, -0.06), 0, [1.02, 0.98, 0.95]); for (const [x, y, z, r, l, d] of [[-0.22, 0.22, 0.24, 0.1, 0.36, [-0.55, -1, 0.1]], [-0.07, 0.27, 0.28, 0.1, 0.28, [-0.45, -1, 0.25]], [0.1, 0.27, 0.27, 0.11, 0.32, [0.55, -1, 0.2]], [0.25, 0.18, 0.2, 0.1, 0.38, [0.45, -1, 0]], [-0.34, -0.02, 0.08, 0.09, 0.46, [-0.06, -1, 0.08]], [0.34, -0.04, 0.08, 0.09, 0.44, [0.08, -1, 0.08]]]) strähne(k, H, x, y, z, r, l, d, 0.05);
  // Zopf über die Schulter
  for (let i = 0; i < 6; i++) teil(g, kugel(0.105 - i * 0.006, 16, 12), M(H, 0, i % 2 ? 0.08 : -0.06), V(0.36 + Math.sin(i) * 0.02, -0.34 - i * 0.12, 0.22 + i * 0.022), 0, [1.05, 0.85, 1]); teil(g, reif(0.075, 0.03), M('gold'), V(0.36, -1.02, 0.34), [Math.PI / 2, 0, 0]); strähne(g, H, 0.36, -1.14, 0.34, 0.08, 0.2, [0, -1, 0]);
  // Kragen, Umhang, Feder im Haar
  teil(g, reif(0.24, 0.1), M('jagd', 0, 0.06), V(0, -0.44, -0.02), [Math.PI / 2 - 0.15, 0, 0], [1.25, 1, 1.1]); teil(g, flach(vieleck([[0, 0.09], [0.07, 0], [0, -0.09], [-0.07, 0]]), 0.03), M('gold'), V(0, -0.54, 0.3)); glied(g, V(-0.4, -0.55, 0.22), V(0.3, -1.25, 0.36), 0.05, 0.05, M('leder')); { const f = G(); teil(f, flach(vieleck([[0, 0], [0.07, 0.12], [0.05, 0.34], [0, 0.42], [-0.05, 0.3], [-0.05, 0.1]]), 0.015), M('weiss')); teil(f, flach(vieleck([[0.05, 0.3], [0.05, 0.34], [0, 0.42], [-0.04, 0.33]]), 0.03), M('fell')); f.position.set(0.3, 0.2, -0.05); f.rotation.set(0, 0, -0.6); k.add(f); }
  // Falke auf dem Handschuh
  const v = G(); vogel(v, 'fell', 0, 'weiss'); v.scale.setScalar(1.75); v.position.set(-0.74, -0.62, 0.2); v.rotation.set(-0.95, 0.35, 0); g.add(v); glied(g, V(-0.5, -1.16, 0.02), V(-0.7, -0.84, 0.24), 0.13, 0.12, M('leder')); teil(g, kugel(0.13), M('leder', 0, 0.06), V(-0.72, -0.76, 0.26)); return g;
}
function ava() {
  const g = buste('blau', 0.9, 'segel'), k = kopf(g, 0, 0.06, 0.12); gesicht(k, { iris: 0x3f88e6, braue: 'korn', wimpern: true, brauenschraeg: -0.18, mund: 0.075, wangen: 0xf4a898, nase: 0.032 });
  teil(k, kugel(0.365, 32, 24), M('korn'), V(0, 0.04, -0.06), 0, [1.04, 1, 0.94]); for (const [x, y, z, r, l, d] of [[-0.17, 0.2, 0.25, 0.1, 0.3, [-0.7, -1, 0.1]], [0.02, 0.24, 0.29, 0.1, 0.24, [0.5, -1, 0.2]], [0.19, 0.2, 0.24, 0.1, 0.32, [0.7, -1, 0.1]]]) strähne(k, 'korn', x, y, z, r, l, d, 0.06); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = -0.1 - i * 0.12; teil(k, kugel(0.1 - i * 0.004, 14, 10), M('korn', 0, i % 2 ? 0.06 : -0.05), V(s * (0.36 + Math.sin(i * 1.4) * 0.025), y, 0.06 + i * 0.02), 0, [1.05, 0.82, 1]); }
  // Kopftuch mit Knoten
  teil(k, kuppel(0.4, 1.35), M('segel'), V(0, 0.07, -0.05), [-0.28, 0, 0], [1.03, 1.02, 1]); teil(k, reif(0.385, 0.03), M('blau', 0, 0.1), V(0, 0.145, 0.0), [Math.PI / 2 - 0.3, 0, 0], [1.02, 1, 1.2]);
  teil(g, reif(0.23, 0.07), M('segel'), V(0, -0.45, 0), [Math.PI / 2 - 0.2, 0, 0], [1.3, 1.05, 1]); teil(g, kiste(0.52, 0.75, 0.16, 0.08), M('segel'), V(0, -1.06, 0.28)); for (const s of [-1, 1]) glied(g, V(s * 0.22, -0.76, 0.33), V(s * 0.27, -0.5, 0.12), 0.055, 0.05, M('segel', 0, -0.05));
  // Windrad in der Hand
  const w = G(); teil(w, rohr(0.022, 0.022, 0.85, 8), M('holz'), V(0, -0.42, -0.03)); for (let i = 0; i < 4; i++) { const f = G(); teil(f, flach(vieleck([[0, 0], [0.17, 0.08], [0.15, 0.36], [0, 0.3]]), 0.02), M(i % 2 ? 'segel' : 'blau', 0, 0.06)); f.rotation.z = i * Math.PI / 2 + 0.3; w.add(f); } teil(w, kugel(0.05), M('gold'), V(0, 0, 0.05)); w.position.set(-0.6, -0.3, 0.32); w.rotation.z = 0.16; g.add(w); glied(g, V(-0.47, -1.12, 0.02), V(-0.52, -0.96, 0.28), 0.115, 0.085, M('haut')); teil(g, kugel(0.1), M('haut'), V(-0.53, -0.88, 0.34)); return g;
}
function odo() {
  const g = buste('rock', 1.12), k = kopf(g, 0, -0.05, -0.1); gesicht(k, { breit: 1.1, iris: 0x7a4cb0, braue: 'weiss', dick: 0.045, brauenbreit: 0.16, brauenschraeg: -0.26, lacht: true, mund: 0.085, wangen: 0xee9278, nase: 0.055 });
  for (let i = 0; i < 15; i++) { const a = -2.3 + i * 0.329; if (Math.abs(Math.sin(a * 0.5)) < 0) continue; const x = Math.sin(a + Math.PI) * 0.36, z = Math.cos(a + Math.PI) * 0.33; if (z > 0.17) continue; teil(k, kugel(0.105, 14, 10), M('weiss', 0, i % 2 ? 0 : -0.12), V(x * 1.06, 0.07 + (i % 2) * 0.05, z)); } for (const s of [-1, 1]) { teil(k, kugel(0.1, 14, 10), M('weiss'), V(s * 0.38, 0.05, 0.05)); teil(k, kugel(0.08, 14, 10), M('weiss', 0, -0.1), V(s * 0.375, -0.07, 0.06)); }
  // Runde Brille
  for (const s of [-1, 1]) { const r = teil(k, reif(0.098, 0.013, 8, 26), M('gold'), V(s * 0.125, -0.02, 0.36), [0, s * 0.25, 0]); r.scale.y = 1; glied(k, V(s * 0.22, 0, 0.33), V(s * 0.37, 0.02, 0.05), 0.012, 0.012, M('gold')); } glied(k, V(-0.03, 0, 0.375), V(0.03, 0, 0.375), 0.012, 0.012, M('gold'));
  teil(g, reif(0.27, 0.13), M('rock', 0, 0.05), V(0, -0.46, -0.05), [Math.PI / 2 - 0.12, 0, 0], [1.25, 1.02, 0.95]); glied(g, V(0.02, -0.55, 0.36), V(-0.03, -0.95, 0.42), 0.022, 0.022, M('gold')); glied(g, V(0.02, -0.55, 0.36), V(0.12, -0.95, 0.42), 0.022, 0.022, M('gold')); teil(g, reif(0.085, 0.024), M('gold'), V(0.045, -1.05, 0.43));
  // Handglocke
  const b = G(); teil(b, drehkoerper([[0.001, -0.1], [0.27, -0.1], [0.29, -0.06], [0.2, 0.05], [0.17, 0.2], [0.1, 0.32], [0.001, 0.34]], 30), M('gold')); teil(b, reif(0.2, 0.02), M('gold', 0, -0.2), V(0, 0.05, 0), [Math.PI / 2, 0, 0]); teil(b, kugel(0.07), M('gold', 0, -0.2), V(0, -0.13, 0.03)); teil(b, rohr(0.045, 0.05, 0.3, 12), M('holz'), V(0, 0.46, 0)); teil(b, kugel(0.065), M('gold'), V(0, 0.62, 0)); b.position.set(-0.8, -0.8, 0.36); b.rotation.set(-0.1, 0, 0.3); g.add(b); glied(g, V(-0.58, -1.1, 0.0), V(-0.84, -0.62, 0.12), 0.17, 0.15, M('rock')); teil(g, kugel(0.11), M('haut'), V(-0.94, -0.36, 0.34)); return g;
}
function stein() {   // Schleifstein im Bock mit Schwert
  const g = G(); for (const s of [-1, 1]) { glied(g, V(-0.5, -0.95, s * 0.2), V(0, -0.3, s * 0.2), 0.06, 0.06, M('holz')); glied(g, V(0.5, -0.95, s * 0.2), V(0, -0.3, s * 0.2), 0.06, 0.06, M('holz', 0, -0.06)); } teil(g, kiste(1.05, 0.1, 0.5, 0.03), M('holz', 0, -0.1), V(0, -0.82, 0)); teil(g, rohr(0.5, 0.5, 0.26, 44), M('fels'), V(0, -0.3, 0), [Math.PI / 2, 0, 0]); teil(g, rohr(0.36, 0.36, 0.28, 40), M('fels', 0, -0.1), V(0, -0.3, 0), [Math.PI / 2, 0, 0]); teil(g, rohr(0.09, 0.09, 0.5, 18), M('stahl'), V(0, -0.3, 0), [Math.PI / 2, 0, 0]); glied(g, V(0, -0.3, 0.26), V(0.24, -0.46, 0.3), 0.04, 0.04, M('stahl')); teil(g, rohr(0.05, 0.05, 0.2, 12), M('holz'), V(0.24, -0.46, 0.38), [Math.PI / 2, 0, 0]);
  const w = G(); teil(w, flach(vieleck([[-0.1, 0], [-0.09, 1.1], [0, 1.32], [0.09, 1.1], [0.1, 0]]), 0.05), M('klinge')); teil(w, kiste(0.44, 0.1, 0.15, 0.03), M('gold'), V(0, -0.03, 0.02)); teil(w, rohr(0.045, 0.045, 0.28, 12), M('leder'), V(0, -0.2, 0.02)); teil(w, kugel(0.075), M('gold'), V(0, -0.38, 0.02)); w.position.set(0.72, 0.18, 0.2); w.rotation.z = 1.22; g.add(w); for (const [x, y, z, r] of [[-0.26, 0.36, 0.3, 0.05], [-0.42, 0.44, 0.3, 0.035], [-0.34, 0.6, 0.3, 0.03], [-0.52, 0.28, 0.3, 0.03], [-0.6, 0.5, 0.3, 0.025], [-0.2, 0.52, 0.3, 0.025]]) teil(g, kugel(r, 8, 6), licht(r > 0.032 ? 'glut' : 'glut2'), V(x, y, z)); return g;
}
function brot() {   // Honigbrot auf einem Tuch, daneben der Honigtopf
  const g = G(); teil(g, kugel(0.55, 32, 20), M('holz'), V(-0.1, -0.62, 0), 0, [1.25, 0.62, 0.85]); for (const x of [-0.45, -0.12, 0.22]) teil(g, kugel(0.12, 14, 10), M('segel'), V(x, -0.33 + Math.abs(x + 0.1) * -0.12, 0.2), [0.4, 0, 0.35], [0.5, 0.35, 1.7]); teil(g, kugel(0.5, 32, 20), licht(0xf6b03a), V(-0.12, -0.5, 0.02), 0, [0.95, 0.56, 0.68]); for (const [x, l] of [[-0.42, 0.26], [-0.2, 0.36], [0.05, 0.22], [0.2, 0.32]]) glied(g, V(x, -0.42, 0.36), V(x, -0.42 - l, 0.47), 0.06, 0.05, licht(0xf6b03a)); teil(g, kugel(0.07, 10, 8), licht(0xfff0a8), V(-0.34, -0.26, 0.24), 0, [1.8, 0.6, 1]);
  teil(g, drehkoerper([[0.001, -0.3], [0.2, -0.3], [0.29, -0.1], [0.28, 0.12], [0.2, 0.24], [0.24, 0.3], [0.001, 0.3]], 30), M('ton'), V(0.66, -0.62, 0.1)); teil(g, rohr(0.2, 0.2, 0.03, 24), licht(0xf6b03a), V(0.66, -0.31, 0.1)); glied(g, V(0.62, -0.34, 0.12), V(0.84, 0.16, 0.08), 0.03, 0.03, M('holz')); teil(g, kiste(0.34, 0.2, 0.04, 0.02), M('weiss'), V(0.66, -0.65, 0.38)); return g;
}
export function portraets(a) { for (const [n, f] of Object.entries({ brand, wilda, ava, odo, stein, brot })) { const g = f(), w = G(); g.position.y = 0.45; w.add(g); w.rotation.x = -0.82; w.scale.setScalar(GROSS); a['bild_' + n] = bild(w, 256, { stufen: [0.28, 0.5, 0.74, 0.92] }); } }
