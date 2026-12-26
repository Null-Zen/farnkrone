// 3D-Modelle für die Pixel-Bilder. Läuft nur beim Erzeugen im Browser, nie im Spiel.
// Jedes Bild entsteht aus einem Modell, das gedreht und in vierfacher Größe gerendert wird. Je Pixel gewinnt die häufigste Farbe der Palette.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import '../../src/oberflaeche/palette.js';

const KACHEL = 28, NEIGUNG = 0.96, SP = Math.sin(NEIGUNG), FEIN = 4, KIPPEN = 0.42;
let saat = 7; const rnd = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, rr = (a, b) => a + rnd() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z), OBEN = V(0, 1, 0);

// ---------- Baustoffe ----------
const F = { stahl: 0xb4c0e0, stahl2: 0x6673a0, gold: 0xe8a83c, rot: 0xc23a46, dunkelrot: 0x932f48, leinen: 0xf0e4c8, leder: 0x7a4a38, knochen: 0xf0e4c8, knochen2: 0xc99a68, dunkel: 0x1c1836, holz: 0x7a4a38,
  stein: 0x585d92, stein2: 0x444477, stein3: 0x7580b0, klinge: 0xf4f6ff, rost: 0xa36a48, gruen: 0x4f7a5c, gruen2: 0x365244, blau: 0x343160, lila: 0x7a50c0, lila2: 0x4a2a6a, schwarz: 0x343160, rinde: 0x3a1a34, ton: 0xa36a48, moos: 0x365244 };
const stufen = new THREE.DataTexture(new Uint8Array([95, 165, 235]), 3, 1, THREE.RedFormat); stufen.minFilter = stufen.magFilter = THREE.NearestFilter; stufen.needsUpdate = true;
const vorrat = {};
const M = (n, seite = 0) => vorrat[n + seite] || (vorrat[n + seite] = new THREE.MeshToonMaterial({ color: F[n], gradientMap: stufen, side: seite, emissive: new THREE.Color(F[n]), emissiveIntensity: /klinge|knochen$|stahl$/.test(n) ? 0.22 : 0.1 }));
const licht = c => vorrat['l' + c] || (vorrat['l' + c] = new THREE.MeshBasicMaterial({ color: c, side: 2 }));
function teil(g, geo, mat, p, r, s) { const m = new THREE.Mesh(geo, mat); if (p) m.position.copy(p); if (r) m.rotation.set(...r); if (s) m.scale.set(...s); g.add(m); return m; }
const kugel = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b), kiste = (x, y, z, r = 0.02) => new RoundedBoxGeometry(x, y, z, 2, Math.min(r, x / 2.1, y / 2.1, z / 2.1));
const rohr = (r1, r2, h, n = 18) => new THREE.CylinderGeometry(r1, r2, h, n), flach = (form, d, b = 0.012) => new THREE.ExtrudeGeometry(form, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 14 });
function glied(g, a, b, r1, r2, mat) { const d = b.clone().sub(a), m = teil(g, rohr(r2, r1, d.length(), 12), mat, a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(OBEN, d.normalize()); teil(g, kugel(r1, 12, 8), mat, a); teil(g, kugel(r2, 12, 8), mat, b); }
// Gelenk: von a nach b mit zwei gleich langen Gliedern, geknickt in Richtung `knick`
function gelenk(a, b, l, knick) { const d = b.clone().sub(a), L = Math.min(d.length(), 2 * l * 0.999), n = d.normalize(), h = Math.sqrt(Math.max(0, l * l - L * L / 4)), k = knick.clone().sub(n.clone().multiplyScalar(knick.dot(n))).normalize(); return [a.clone().addScaledVector(n, L / 2).addScaledVector(k, h), a.clone().addScaledVector(n, L)]; }
const vieleck = p => { const s = new THREE.Shape(); p.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); return s; };
const kreuzform = (a, b) => vieleck([[-b, a], [b, a], [b, b + a * 0.2], [a * 0.75, b + a * 0.2], [a * 0.75, -b + a * 0.2], [b, -b + a * 0.2], [b, -a * 1.35], [-b, -a * 1.35], [-b, -b + a * 0.2], [-a * 0.75, -b + a * 0.2], [-a * 0.75, b + a * 0.2], [-b, b + a * 0.2]]);
function wappen(w, h) { const s = new THREE.Shape(); s.moveTo(-w, h * 0.5); s.quadraticCurveTo(0, h * 0.6, w, h * 0.5); s.lineTo(w, h * 0.05); s.quadraticCurveTo(w * 0.9, -h * 0.35, 0, -h * 0.62); s.quadraticCurveTo(-w * 0.9, -h * 0.35, -w, h * 0.05); s.closePath(); return s; }
function schild(w, h, feld, rand, zeichen) { const g = new THREE.Group(); teil(g, flach(wappen(w, h), 0.05), rand); teil(g, flach(wappen(w * 0.78, h * 0.8), 0.03), feld, V(0, 0, 0.05)); if (zeichen) teil(g, flach(kreuzform(h * 0.27, h * 0.075), 0.02, 0.005), zeichen, V(0, 0.02, 0.09)); return g; }
function schwert(l, b, mk, mg) { const g = new THREE.Group(); teil(g, flach(vieleck([[-b, 0], [-b * 0.85, l * 0.84], [0, l], [b * 0.85, l * 0.84], [b, 0]]), 0.03), mk, V(0, 0.1, -0.015)); teil(g, kiste(0.2 + b * 2.6, 0.075, 0.1), mg, V(0, 0.08, 0)); teil(g, rohr(0.035, 0.035, 0.2, 8), M('leder'), V(0, -0.03, 0)); teil(g, kugel(0.06), mg, V(0, -0.16, 0)); return g; }
function hammer() { const g = new THREE.Group(); teil(g, rohr(0.04, 0.045, 1.05, 8), M('leder'), V(0, 0.28, 0)); teil(g, kiste(0.34, 0.36, 0.62, 0.04), M('stahl'), V(0, 0.86, 0)); for (const s of [-1, 1]) teil(g, kiste(0.4, 0.42, 0.12, 0.03), M('gold'), V(0, 0.86, s * 0.27)); teil(g, kugel(0.07), M('gold'), V(0, -0.26, 0)); return g; }
const richten = (o, d) => o.quaternion.setFromUnitVectors(OBEN, V(...d).normalize());

// ---------- Körper ----------
const B = { huefte: 0.46, hb: 0.17, schulter: 0.46, sb: 0.33, kopf: 0.4, bein: 0.28, arm: 0.3 };
// Füße im Lauf: phase 0..1, weite = Schrittlänge
function fuesse(phase, weite) { if (phase == null) return [[0.2, 0, 0.1], [-0.2, 0, -0.06]]; const w = phase * 6.283, f = q => [Math.max(0, Math.cos(q)) * 0.2, Math.sin(q) * weite], a = f(w), b = f(w + Math.PI); return [[0.17, a[0], a[1]], [-0.17, b[0], b[1]]]; }
function beine(g, f, m1, m2, r, knie) { f.forEach((p, i) => { const s = i ? -1 : 1, a = V(s * B.hb, B.huefte, 0), [k, e] = gelenk(a, V(p[0], p[1] + 0.1, p[2]), B.bein, V(s * 0.15, 0, 1)); glied(g, a, k, 0.1 * r, 0.085 * r, m1); glied(g, k, e, 0.085 * r, 0.075 * r, m2); if (knie) teil(g, kugel(0.1 * r), knie, k.clone().add(V(0, 0, 0.03))); teil(g, kiste(0.17 * r, 0.13, 0.32 * Math.sqrt(r), 0.04), m2, V(p[0], p[1] + 0.06, p[2] + 0.07)); }); }
function arm(t, s, hand, m1, m2, r) { const a = V(s * B.sb, B.schulter - 0.04, 0), [k, e] = gelenk(a, V(...hand), B.arm, V(s, -0.6, -0.4)); glied(t, a, k, 0.085 * r, 0.075 * r, m1); glied(t, k, e, 0.08 * r, 0.065 * r, m2); teil(t, kugel(0.09 * r), m2, e); return e; }
function umhang(t, mat, breit, lang, weht) { const p = new THREE.PlaneGeometry(1, 1, 16, 14), q = p.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) * 2, v = 0.5 - q.getY(i), w = breit * (0.8 + v * 0.9); q.setXYZ(i, u * w + Math.sin(v * 4 + weht * 6) * 0.05 * v, B.schulter + 0.08 - lang * v * (1 - 0.25 * weht * v), -0.17 - 0.16 * Math.cos(u * 1.3) - v * v * (0.3 + 0.7 * weht) + 0.05 * Math.sin(u * 8 + weht * 9) * v); } p.computeVertexNormals(); teil(t, p, mat, null); }
function rock(t, mat, r1, r2, h, y) { const g = rohr(r1, r2, h, 24); teil(t, g, mat, V(0, y, 0)); }

// pose: { phase, hieb: 0..4, stoss: true, tot: 0..1, atem, hammer: true }
function paladin(p) {
  const g = new THREE.Group(), st = M('stahl'), s2 = M('stahl2'), go = M('gold'); beine(g, p.stoss ? [[0.18, 0.05, 0.42], [-0.18, 0.16, -0.42]] : fuesse(p.phase, 0.34), s2, st, 1.25);
  const t = new THREE.Group(), h = p.hieb; t.position.set(0, B.huefte + (p.phase != null ? Math.abs(Math.sin(p.phase * 6.283)) * 0.05 : (p.atem || 0) * 0.025), 0.02); t.rotation.set(p.stoss ? 0.55 : p.hammer && h != null ? [-0.12, -0.2, 0.35, 0.55, 0.45][h] : 0.1 + (p.phase != null ? 0.08 : 0), h != null && !p.hammer ? [0.55, 0.3, -0.1, -0.5, -0.6][h] * -1 : 0, 0); g.add(t);
  rock(t, M('rot'), 0.25, 0.37, 0.34, -0.08); teil(t, kiste(0.2, 0.38, 0.06), M('leinen'), V(0, -0.1, 0.33), [-0.2, 0, 0]); teil(t, new THREE.TorusGeometry(0.26, 0.05, 8, 24), M('leder'), V(0, 0.08, 0), [Math.PI / 2, 0, 0]);
  teil(t, kugel(0.29), st, V(0, 0.3, 0.01), 0, [1.1, 1, 0.92]); teil(t, flach(kreuzform(0.13, 0.04), 0.03, 0.005), go, V(0, 0.32, 0.24));
  for (const s of [1, -1]) { const q = new THREE.Group(); q.position.set(s * (B.sb + 0.04), B.schulter, 0); q.rotation.z = -s * 0.35; t.add(q); teil(q, kugel(0.19), st, V(0, 0, 0), 0, [1.1, 0.8, 1.15]); teil(q, new THREE.TorusGeometry(0.185, 0.03, 8, 22), go, V(0, -0.05, 0), [Math.PI / 2, 0, 0], [1.1, 1.15, 1]); }
  const k = new THREE.Group(); k.position.set(0, B.schulter + 0.42, 0.04); k.rotation.set(-0.06, -t.rotation.y * 0.8, 0); t.add(k);
  teil(k, rohr(0.27, 0.3, 0.5, 26), st); teil(k, rohr(0.2, 0.27, 0.07, 26), st, V(0, 0.28, 0)); teil(k, kiste(0.44, 0.1, 0.14, 0.01), licht(F.dunkel), V(0, 0.04, 0.22)); teil(k, kiste(0.075, 0.5, 0.08), go, V(0, -0.01, 0.285)); teil(k, kiste(0.46, 0.055, 0.12), go, V(0, 0.12, 0.23)); teil(k, new THREE.TorusGeometry(0.295, 0.035, 8, 28), go, V(0, -0.23, 0), [Math.PI / 2, 0, 0]);
  const w = p.phase != null ? Math.sin(p.phase * 6.283) * 0.1 : 0;
  if (p.hammer) {   // zweihändig: über den Kopf holen, vor dem Helden in den Boden schlagen
    const HAND = [[-0.36, 0.66, -0.05], [-0.12, 0.82, 0], [-0.08, 0.42, 0.56], [-0.06, 0.16, 0.6], [-0.1, 0.18, 0.55]], ZU = [[-0.45, 0.75, -0.6], [-0.1, 0.75, -0.75], [0.05, 0.45, 0.9], [0.1, -0.3, 1], [0.15, -0.22, 1]];
    const zu = h != null ? ZU[h] : p.stoss ? [-0.35, 0.35, -0.9] : [-0.3, 0.9, -0.35], e = arm(t, -1, h != null ? HAND[h] : p.stoss ? [-0.42, 0.2, -0.1] : [-0.42, 0.24, 0.2 + w], s2, st, 1.15), hm = hammer(); hm.position.copy(e); richten(hm, zu); if (h != null) hm.scale.setScalar(1.12); t.add(hm);
    const n = V(...zu).normalize(), z = h != null ? e.clone().addScaledVector(n, 0.24).add(V(0.12, 0, 0.04)) : V(...(p.stoss ? [0.32, 0.2, 0.45] : [0.44, 0.12, 0.26 - w])); arm(t, 1, [z.x, z.y, z.z], s2, st, 1.15);
  } else {
  const HAND = [[-0.55, 0.5, -0.12], [-0.6, 0.4, 0.25], [-0.2, 0.34, 0.58], [0.25, 0.3, 0.55], [0.4, 0.28, 0.4]], ZU = [[-0.75, 0.75, -0.55], [-1, 0.25, 0.35], [-0.25, 0.08, 1], [0.8, 0.02, 0.7], [1, -0.05, 0.1]];
  const e = arm(t, -1, h != null ? HAND[h] : p.stoss ? [-0.5, 0.15, -0.3] : [-0.46, 0.08, 0.2 + w], s2, st, 1.15), sw = schwert(0.98, 0.095, M('klinge'), go); sw.position.copy(e); richten(sw, h != null ? ZU[h] : p.stoss ? [-0.5, 0.1, -0.9] : [-0.5, 0.75, 0.55]); t.add(sw);
  const e2 = arm(t, 1, p.stoss ? [0.3, 0.2, 0.5] : [0.44, 0.14, 0.3 - w], s2, st, 1.15), sd = schild(0.3, 0.68, M('rot'), go, go); sd.position.copy(e2).add(V(0.07, 0.03, 0.08)); sd.rotation.set(-0.05, p.stoss ? 0.1 : 0.5, 0); t.add(sd);
  }
  umhang(t, M('dunkelrot', 2), 0.3, 0.86, p.stoss ? 1 : p.phase != null ? 0.45 + 0.12 * Math.sin(p.phase * 12.566) : 0.08); return g;
}
function schaedel(t, art) {
  const k = new THREE.Group(), b = M('knochen'); k.position.set(0, B.schulter + 0.36, 0.06); k.rotation.x = -0.12; t.add(k);
  teil(k, kugel(0.29), b, V(0, 0.05, 0), 0, [1, 0.95, 0.98]); teil(k, kiste(0.3, 0.17, 0.22, 0.05), b, V(0, -0.19, 0.12)); teil(k, kiste(0.22, 0.03, 0.03), licht(0x7a4a38), V(0, -0.2, 0.235));
  for (const s of [-1, 1]) { teil(k, kugel(0.095, 12, 8), licht(F.dunkel), V(s * 0.12, 0.01, 0.235), 0, [1, 1.1, 0.6]); teil(k, kugel(0.04, 8, 6), licht(art === 'ritter' ? 0xf58a5c : 0x6bf0c8), V(s * 0.12, 0.01, 0.3)); }
  if (art === 'schild') { teil(k, new THREE.SphereGeometry(0.325, 22, 10, 0, 7, 0, 1.25), M('stahl2'), V(0, 0.07, -0.01)); teil(k, new THREE.TorusGeometry(0.315, 0.035, 8, 24), M('stahl'), V(0, 0.12, -0.01), [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) teil(k, new THREE.ConeGeometry(0.075, 0.36, 10), b, V(s * 0.38, 0.27, 0), [0, 0, -s * 0.7]); }
  if (art === 'schuetze') { teil(k, new THREE.SphereGeometry(0.35, 22, 14, 0, 7, 0, 1.75), M('gruen', 2), V(0, 0.07, -0.06), [-0.6, 0, 0]); teil(k, new THREE.ConeGeometry(0.17, 0.34, 14), M('gruen'), V(0, 0.2, -0.36), [-1.7, 0, 0]); }
  if (art === 'klinge') { teil(k, new THREE.TorusGeometry(0.285, 0.05, 8, 24), M('rot'), V(0, 0.14, 0), [Math.PI / 2 - 0.1, 0, 0]); teil(k, kiste(0.09, 0.26, 0.05), M('rot'), V(0.1, 0.02, -0.33), [0.4, 0, 0.3]); }
  if (art === 'ritter') { teil(k, new THREE.SphereGeometry(0.32, 22, 10, 0, 7, 0, 1.2), M('schwarz'), V(0, 0.07, -0.01)); for (let i = -2; i < 3; i++) teil(k, new THREE.ConeGeometry(0.055, 0.26 - Math.abs(i) * 0.04, 8), M('gold'), V(Math.sin(i * 0.55) * 0.29, 0.32, Math.cos(i * 0.55) * 0.29)); teil(k, new THREE.TorusGeometry(0.305, 0.045, 8, 24), M('gold'), V(0, 0.18, 0), [Math.PI / 2, 0, 0]); }
}
// art: klinge | schuetze | schild | ritter;  pose: { phase, holt, schlag, zielt }
function skelett(art, p) {
  const g = new THREE.Group(), b = M('knochen'), R = art === 'ritter', tuch = { klinge: 'dunkelrot', schuetze: 'gruen2', schild: 'blau', ritter: 'lila2' }[art];
  beine(g, p.holt || p.schlag ? [[0.2, 0, 0.26], [-0.2, 0, -0.24]] : fuesse(p.phase, 0.28), R ? M('stahl2') : b, R ? M('schwarz') : b, R ? 1.15 : 0.8);
  const t = new THREE.Group(); t.position.set(0, B.huefte + (p.phase != null ? Math.abs(Math.sin(p.phase * 6.283)) * 0.04 : 0), 0); t.rotation.set(p.schlag ? 0.45 : p.holt ? -0.12 : 0.12, art === 'schuetze' ? -0.7 : 0, 0); g.add(t);
  rock(t, M(tuch), 0.2, 0.31, 0.28, -0.06);
  if (R) { teil(t, kugel(0.29), M('stahl2'), V(0, 0.28, 0), 0, [1.15, 1, 0.9]); teil(t, kiste(0.12, 0.3, 0.06), M('lila'), V(0, 0.27, 0.25)); umhang(t, M('lila2', 2), 0.36, 0.95, p.phase != null ? 0.4 : 0.15); }
  else { teil(t, kugel(0.21), M('dunkel'), V(0, 0.27, -0.01), 0, [1, 1.1, 0.75]); for (let i = 0; i < 3; i++) teil(t, new THREE.TorusGeometry(0.2 + 0.012 * i, 0.043, 8, 20), b, V(0, 0.15 + 0.125 * i, 0.01), [Math.PI / 2 + 0.15, 0, 0], [1.08, 0.85, 1]); }
  schaedel(t, art);
  if (art === 'schild' || R) for (const s of [-1, 1]) teil(t, kugel(R ? 0.2 : 0.17), M(R ? 'schwarz' : 'stahl2'), V(s * (B.sb + 0.05), B.schulter + 0.02, 0), 0, [1.1, 0.8, 1.1]);
  const r = R ? 1.15 : 0.8, m = R ? M('stahl2') : b;
  if (art === 'klinge' || R) {
    const e = arm(t, -1, p.holt ? [-0.45, 0.72, -0.12] : p.schlag ? [-0.05, 0.12, 0.6] : [-0.46, 0.12, 0.22], m, m, r), s = R ? schwert(1.15, 0.13, M('stahl'), M('gold')) : schwert(0.72, 0.105, M('stahl'), M('rost'));
    s.position.copy(e); richten(s, p.holt ? [-0.35, 1, -0.5] : p.schlag ? [0.25, -0.2, 1] : [-0.55, 0.65, 0.5]); t.add(s); arm(t, 1, p.holt && R ? [0.1, 0.6, 0.3] : [0.45, 0.2, 0.22], m, m, r);
  }
  if (art === 'schild') {
    const offen = p.schlag, e = arm(t, 1, offen ? [0.62, 0.18, -0.05] : [0.16, 0.14, 0.46], b, b, r), s = new THREE.Group(); teil(s, flach(vieleck([[-0.36, 0.5], [0.36, 0.5], [0.36, -0.36], [0, -0.55], [-0.36, -0.36]]), 0.06), M('stahl')); teil(s, flach(vieleck([[-0.26, 0.4], [0.26, 0.4], [0.26, -0.3], [0, -0.43], [-0.26, -0.3]]), 0.03), M('stein'), V(0, 0, 0.06)); teil(s, kugel(0.11), M('gold'), V(0, 0.04, 0.1)); s.position.copy(e).add(V(0, 0.02, 0.09)); s.rotation.y = offen ? 1.1 : 0; t.add(s);
    const e2 = arm(t, -1, p.holt ? [-0.5, 0.75, -0.1] : p.schlag ? [-0.12, 0.1, 0.6] : [-0.5, 0.32, 0.1], b, b, r), a = new THREE.Group(); glied(a, V(0, -0.2, 0), V(0, 0.6, 0), 0.035, 0.035, M('holz')); teil(a, flach(vieleck([[0, -0.1], [0.24, -0.24], [0.33, 0], [0.24, 0.24], [0, 0.1]]), 0.05), M('stahl'), V(0, 0.46, -0.02)); a.position.copy(e2); richten(a, p.holt ? [-0.3, 1, -0.6] : p.schlag ? [0.1, -0.15, 1] : [-0.3, 1, 0.1]); t.add(a);
  }
  if (art === 'schuetze') {
    const e = arm(t, 1, [0.6, 0.36, 0.12], b, b, r), bg = new THREE.Group(), k = new THREE.CatmullRomCurve3([V(-0.26, 0.62, 0), V(-0.02, 0.42, 0), V(0.06, 0, 0), V(-0.02, -0.42, 0), V(-0.26, -0.62, 0)]); teil(bg, new THREE.TubeGeometry(k, 20, 0.05, 6), M('rost')); bg.position.copy(e); t.add(bg);
    const e2 = arm(t, -1, p.zielt ? [-0.1, 0.38, 0.2] : [-0.36, 0.1, 0.25], b, b, r); if (p.zielt) { const l = e2.clone().sub(e); for (const q of [0.62, -0.62]) glied(bg, V(-0.26, q, 0), l, 0.014, 0.014, M('leinen')); glied(bg, l, V(0.28, 0, 0), 0.022, 0.022, M('holz')); teil(bg, new THREE.ConeGeometry(0.06, 0.16, 8), licht(0xe85a50), V(0.3, 0, 0), [0, 0, -1.57]); }
    teil(t, rohr(0.1, 0.08, 0.5, 10), M('leder'), V(-0.14, 0.3, -0.26), [0.2, 0, 0.4]);
  }
  if (R) g.scale.setScalar(1.5); return g;
}
// Der Boss: ein Wächter aus Grabsteinen.  pose: { phase, holt, schlag, duckt, benommen, wurf }
function waechter(p) {
  const g = new THREE.Group(), st = M('stein3'), s2 = M('stein'), s3 = M('stein2'), gl = licht(p.benommen ? 0x444477 : 0x6bf0c8), w = p.phase != null ? p.phase * 6.283 : 0, li = Math.max(0, Math.sin(w)) * 0.25, re = Math.max(0, -Math.sin(w)) * 0.25, z = p.phase != null ? Math.cos(w) * 0.28 : 0, tief = p.duckt ? -0.2 : p.schlag ? -0.18 : p.benommen ? -0.3 : 0;
  for (const [s, h, v] of [[1, li, z], [-1, re, -z]]) { teil(g, kiste(0.62, 0.7, 0.66, 0.1), s3, V(s * 0.5, 0.35 + h, v)); teil(g, kiste(0.74, 0.26, 0.86, 0.07), s2, V(s * 0.5, 0.14 + h, v + 0.08)); }
  const t = new THREE.Group(); t.position.set(0, 0.95 + tief, 0); t.rotation.set(p.duckt ? 0.5 : p.schlag ? 0.35 : p.holt ? -0.22 : p.benommen ? 0.4 : 0.06, 0, p.phase != null ? Math.sin(w) * 0.06 : 0); g.add(t);
  teil(t, kiste(1.35, 0.6, 0.95, 0.12), s3, V(0, 0.1, 0)); teil(t, kiste(1.85, 1.05, 1.15, 0.16), s2, V(0, 0.8, 0)); teil(t, kiste(1.0, 0.5, 0.2, 0.05), st, V(0, 1.02, 0.55)); teil(t, flach(kreuzform(0.27, 0.075), 0.06), gl, V(0, 0.82, 0.6));
  for (const [x, y, r] of [[-0.6, 1.3, 0.25], [0.5, 1.36, 0.3], [0.05, 1.36, 0.22]]) teil(t, new THREE.DodecahedronGeometry(r), M('moos'), V(x, y, -0.2), 0, [1, 0.5, 1]);
  const k = new THREE.Group(); k.position.set(0, 1.55 - (p.benommen ? 0.12 : 0), 0.28); k.rotation.set(p.benommen ? 0.5 : -0.1, 0, p.benommen ? 0.25 : 0); t.add(k); const f = new THREE.Shape(); f.moveTo(-0.36, -0.34); f.lineTo(-0.36, 0.14); f.absarc(0, 0.14, 0.36, Math.PI, 0, true); f.lineTo(0.36, -0.34); teil(k, flach(f, 0.4, 0.04), st, V(0, 0, -0.2)); for (const s of [-1, 1]) teil(k, kiste(0.17, 0.1, 0.08), gl, V(s * 0.16, 0.06, 0.25)); teil(k, kiste(0.3, 0.05, 0.06), licht(F.dunkel), V(0, -0.17, 0.25));
  for (const s of [-1, 1]) { const a = V(s * 1.05, 1.1, 0), e = p.holt ? V(s * 0.85, 2.15, 0.1) : p.schlag ? V(s * 0.75, -0.35, 1.05) : p.duckt ? V(s * 1.2, 0.0, 0.5) : p.wurf && s < 0 ? V(-1.0, 2.0, -0.35) : p.benommen ? V(s * 1.2, -0.3, 0.25) : V(s * 1.3, 0.1, 0.3 - s * z * 1.2); teil(t, kiste(0.62, 0.62, 0.7, 0.12), st, a); const [kn, h] = gelenk(a, e, 0.68, V(s, -0.3, -0.5)); glied(t, a, kn, 0.23, 0.21, s3); glied(t, kn, h, 0.23, 0.26, s2); teil(t, kiste(0.62, 0.6, 0.62, 0.12), st, h); teil(t, kiste(0.64, 0.09, 0.64), gl, h.clone().add(V(0, 0.2, 0))); }
  return g;
}

// ---------- Umgebung ----------
const U = {
  mauer() { const g = new THREE.Group(), h = 1.75; for (let r = 0; r < 5; r++) for (let k = -3; k < 4; k++) teil(g, kiste(0.94, h / 5 - 0.03, 1 / SP, 0.02), M(rnd() < 0.3 ? 'stein' : 'stein2'), V(k + (r % 2) * 0.5, (r + 0.5) * h / 5, -0.5 / SP + rr(-0.02, 0.02))); for (let k = -3; k < 4; k++) for (const [z, m] of [[-0.24, 'stein'], [-0.86, 'stein2']]) teil(g, kiste(0.93, 0.2, 0.56, 0.03), M(m), V(k, h + 0.08, z)); return g; },
  pfeiler() { const g = U.mauer(); teil(g, kiste(0.62, 1.95, 0.4, 0.03), M('stein'), V(0, 0.97, 0.05)); teil(g, kiste(0.76, 0.24, 0.6, 0.03), M('stein'), V(0, 2, 0)); return g; },
  banner() { const g = U.mauer(); teil(g, flach(vieleck([[-0.33, 1.6], [0.33, 1.6], [0.33, 0.5], [0, 0.24], [-0.33, 0.5]]), 0.05), M('rot'), V(0, 0, 0.05)); teil(g, flach(kreuzform(0.2, 0.06), 0.04), M('gold'), V(0, 1.08, 0.1)); teil(g, kiste(0.86, 0.09, 0.09), M('holz'), V(0, 1.62, 0.1)); return g; },
brueste() { const g = new THREE.Group(); teil(g, kiste(0.99, 0.4, 1 / SP, 0.02), M('stein2'), V(0, 0.2, -0.5 / SP)); for (const [x, z, m] of [[-0.24, -0.32, 'stein2'], [0.25, -0.9, 'stein2'], [0.25, -0.32, 'stein2'], [-0.24, -0.9, 'stein2']]) teil(g, kiste(0.44, 0.14, 0.54, 0.02), M(m), V(x, 0.44, z)); return g; },
  saeule() { const g = new THREE.Group(); teil(g, kiste(0.98, 0.26, 1.05, 0.04), M('stein'), V(0, 0.13, 0)); for (let i = 0; i < 4; i++) teil(g, rohr(0.38, 0.39, 0.36), M(i % 2 ? 'stein3' : 'stein'), V(0, 0.44 + i * 0.38, 0)); teil(g, kiste(0.94, 0.24, 1, 0.04), M('stein3'), V(0, 1.9, 0)); return g; },
  grab() { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-0.35, 0); s.lineTo(-0.35, 0.55); s.absarc(0, 0.55, 0.35, Math.PI, 0, true); s.lineTo(0.35, 0); teil(g, flach(s, 0.2, 0.03), M('stein'), V(0, 0, -0.1), [-0.1, 0, 0]); teil(g, flach(kreuzform(0.17, 0.05), 0.02), M('stein2'), V(0, 0.52, 0.14), [-0.1, 0, 0]); teil(g, kiste(0.9, 0.14, 0.5, 0.03), M('stein2'), V(0, 0.07, 0)); return g; },
  kreuz() { const g = new THREE.Group(); teil(g, kiste(0.22, 1.15, 0.2, 0.03), M('stein'), V(0, 0.57, 0), [-0.1, 0, 0.07]); teil(g, kiste(0.72, 0.22, 0.2, 0.03), M('stein'), V(-0.02, 0.8, -0.07), [-0.1, 0, 0.07]); teil(g, kiste(0.8, 0.18, 0.5, 0.03), M('stein2'), V(0, 0.09, 0)); return g; },
  sarg() { const g = new THREE.Group(); teil(g, kiste(1.96, 0.18, 1.05, 0.04), M('stein2'), V(0, 0.09, 0)); teil(g, kiste(1.7, 0.42, 0.86, 0.04), M('stein2'), V(0, 0.36, 0)); teil(g, kiste(1.9, 0.18, 1, 0.05), M('stein'), V(0.05, 0.64, 0), [0, 0.04, 0]); teil(g, flach(kreuzform(0.32, 0.08), 0.04), M('stein3'), V(-0.1, 0.72, 0), [-Math.PI / 2, 0, Math.PI / 2]); return g; },
  baum() { const g = new THREE.Group(), w = M('rinde'), L = (a, b, p, q) => glied(g, V(...a), V(...b), p, q, w); L([0, 0, 0], [0.08, 1, 0], 0.2, 0.15); L([0.08, 1, 0], [-0.3, 1.8, 0.1], 0.13, 0.08); L([0.08, 1, 0], [0.6, 1.6, 0], 0.11, 0.06); L([-0.3, 1.8, 0.1], [-0.85, 2.1, 0], 0.07, 0.045); L([-0.3, 1.8, 0.1], [0, 2.5, 0], 0.07, 0.045); L([0.6, 1.6, 0], [1.05, 1.75, 0.1], 0.06, 0.045); L([0.6, 1.6, 0], [0.6, 2.2, 0], 0.06, 0.045); return g; },
  urne() { const g = new THREE.Group(); teil(g, new THREE.LatheGeometry([[0.001, 0], [0.17, 0], [0.3, 0.22], [0.27, 0.4], [0.14, 0.5], [0.2, 0.6], [0.12, 0.58]].map(q => new THREE.Vector2(...q)), 22), M('ton')); teil(g, new THREE.TorusGeometry(0.29, 0.03, 6, 22), M('gold'), V(0, 0.27, 0), [Math.PI / 2, 0, 0]); return g; },
  schale() { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; glied(g, V(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3), V(Math.cos(a) * 0.1, 0.62, Math.sin(a) * 0.1), 0.05, 0.05, M('stahl2')); } teil(g, rohr(0.36, 0.17, 0.24, 20), M('stahl2'), V(0, 0.72, 0)); teil(g, new THREE.TorusGeometry(0.35, 0.05, 8, 24), M('gold'), V(0, 0.84, 0), [Math.PI / 2, 0, 0]); teil(g, rohr(0.32, 0.32, 0.03, 20), licht(0xf58a5c), V(0, 0.84, 0)); return g; },
  gitter() { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const x = -0.375 + i * 0.25; teil(g, rohr(0.045, 0.045, 1.25, 8), M('stahl2'), V(x, 0.62, 0)); teil(g, new THREE.ConeGeometry(0.09, 0.22, 8), M('stahl'), V(x, 1.34, 0)); } for (const y of [0.3, 0.95]) teil(g, kiste(1, 0.08, 0.08), M('stahl2'), V(0, y, 0)); return g; },
  truhe(offen) { const g = new THREE.Group(); teil(g, kiste(0.86, 0.42, 0.56, 0.03), M('holz'), V(0, 0.21, 0)); const d = new THREE.Group(); d.position.set(0, 0.42, -0.28); d.rotation.x = offen ? -1.2 : 0; g.add(d); teil(d, rohr(0.28, 0.28, 0.86, 18), M('holz'), V(0, 0, 0.28), [0, 0, Math.PI / 2]); for (const x of [-0.3, 0.3]) { teil(g, kiste(0.09, 0.44, 0.6), M('gold'), V(x, 0.21, 0)); teil(d, rohr(0.3, 0.3, 0.09, 18), M('gold'), V(x, 0, 0.28), [0, 0, Math.PI / 2]); } teil(g, kiste(0.17, 0.2, 0.08), M('gold'), V(0, 0.36, 0.3)); if (offen) teil(g, kiste(0.74, 0.05, 0.44), licht(0xfff0a8), V(0, 0.43, 0)); return g; },
  schutt() { const g = new THREE.Group(); for (let i = 0; i < 4; i++) teil(g, new THREE.DodecahedronGeometry(rr(0.07, 0.15)), M(i % 2 ? 'stein' : 'stein2'), V(rr(-0.3, 0.3), 0.05, rr(-0.3, 0.3)), [i, i, 0]); return g; },
  gebein() { const g = new THREE.Group(), b = M('knochen2'); teil(g, kugel(0.14), b, V(-0.1, 0.12, 0)); for (const s of [-1, 1]) teil(g, kugel(0.04), licht(F.dunkel), V(-0.1 + s * 0.055, 0.12, 0.13)); glied(g, V(0.1, 0.04, 0.12), V(0.36, 0.04, -0.05), 0.035, 0.035, b); glied(g, V(0.05, 0.04, -0.2), V(0.3, 0.04, -0.28), 0.035, 0.035, b); return g; },
  brocken() { const g = new THREE.Group(); teil(g, new THREE.DodecahedronGeometry(0.42), M('stein3'), V(0, 0.4, 0), [0.4, 0.3, 0.1]); return g; }
};
function flamme(i) { const g = new THREE.Group(), fl = (x, r, h, c, z) => { const p = []; for (let k = 0; k <= 12; k++) { const v = k / 12; p.push(new THREE.Vector2(r * Math.sin(Math.PI * Math.pow(v, 0.55)) * (1 - v * 0.35) + 0.001, v * h)); } teil(g, new THREE.LatheGeometry(p, 12), licht(c), V(x, 0, z), [0, 0, Math.sin(i * 1.57 + x * 9) * 0.12]); }, s = k => 1 + 0.18 * Math.sin(i * 1.57 + k * 2.1); fl(0, 0.3, 1.15 * s(0), 0xf58a5c, 0); fl(-0.17, 0.18, 0.75 * s(1), 0xe85a50, -0.05); fl(0.17, 0.2, 0.85 * s(2), 0xf58a5c, -0.05); fl(0.02, 0.19, 0.72 * s(3), 0xffd060, 0.25); fl(0, 0.1, 0.4 * s(1), 0xfff0a8, 0.45); g.rotation.x = -0.6; return g; }

// ---------- Rendern ----------
const pal = globalThis.Grabwacht.Palette.map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16))), merker = new Map();
function naechste(r, g, b) { const k = (r << 16) | (g << 8) | b; if (merker.has(k)) return merker.get(k); let m = 1e9, w = 0; pal.forEach((q, i) => { const dr = r - q[0], dg = g - q[1], db = b - q[2], e = dr * dr * 0.9 + dg * dg * 1.4 + db * db * 0.8; if (e < m) { m = e; w = i; } }); merker.set(k, w); return w; }
const R = new THREE.WebGLRenderer({ antialias: false, alpha: true }); R.setPixelRatio(1); R.toneMapping = THREE.NoToneMapping;
const szene = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 41), sonne = new THREE.DirectionalLight(0xfff0dc, 2.5); sonne.position.set(-6, 11, 9); szene.add(sonne, new THREE.HemisphereLight(0xa8b0ff, 0x4a3a78, 1.25));
kam.position.set(0, Math.sin(NEIGUNG) * 21, Math.cos(NEIGUNG) * 21); kam.lookAt(0, 0, 0);
const tiefe = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: 2 });
// Liefert {b, h, ax, ay, i} : beschnittene Farbnummern (255 = leer) und den Fußpunkt
function bild(modell, groesse, { rand = true, spalte = false } = {}) {
  const n = groesse * FEIN, e = groesse / KACHEL / 2; Object.assign(kam, { left: -e, right: e, top: e, bottom: -e }); kam.updateProjectionMatrix(); szene.add(modell);
  const lesen = () => { const t = new THREE.WebGLRenderTarget(n, n, { minFilter: 1003, magFilter: 1003, colorSpace: THREE.SRGBColorSpace }); R.setRenderTarget(t); R.setClearColor(0, 0); R.clear(); R.render(szene, kam); const p = new Uint8Array(n * n * 4); R.readRenderTargetPixels(t, 0, 0, n, n, p); t.dispose(); return p; };
  const f = lesen(); szene.overrideMaterial = tiefe; const d = lesen(); szene.overrideMaterial = null; szene.remove(modell);
  const srgb = v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)), T = bild.t || (bild.t = Array.from({ length: 256 }, (_, i) => srgb(i / 255)));
  const g = groesse, farbe = new Uint8Array(g * g).fill(255), nah = new Float32Array(g * g).fill(-1);
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const z = {}; let voll = 0, s = 0; for (let v = 0; v < FEIN; v++) for (let u = 0; u < FEIN; u++) { const o = ((n - 1 - (y * FEIN + v)) * n + x * FEIN + u) * 4; if (d[o + 3] < 128) continue; voll++; s += d[o]; const c = naechste(bild.linear ? T[f[o]] : f[o], bild.linear ? T[f[o + 1]] : f[o + 1], bild.linear ? T[f[o + 2]] : f[o + 2]); z[c] = (z[c] || 0) + (c === 18 || c === 34 || c === 23 ? 2.2 : 1); } if (voll >= FEIN * FEIN * 0.45) { farbe[y * g + x] = +Object.keys(z).reduce((a, b) => z[a] >= z[b] ? a : b); nah[y * g + x] = s / voll; } }
  const aus = farbe.slice(), an = (x, y) => x >= 0 && y >= 0 && x < g && y < g ? y * g + x : -1;
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const o = y * g + x; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = an(x + dx, y + dy); if (q < 0 || farbe[q] === 255) continue; if (farbe[o] === 255) { if (rand) aus[o] = 0; } else if (rand && nah[q] - nah[o] > 1.6) aus[o] = pal[farbe[o]][0] + pal[farbe[o]][2] > 230 ? 7 : 2; } }
  let x0 = g, y0 = g, x1 = -1, y1 = -1; if (spalte) { x0 = g / 2 - KACHEL / 2; x1 = x0 + KACHEL - 1; } for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) if (aus[y * g + x] !== 255) { if (!spalte) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const b = x1 - x0 + 1, h = y1 - y0 + 1, i = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) i.push(aus[y * g + x]); return { b, h, ax: g / 2 - x0, ay: g / 2 - y0, i };
}
// Acht Blickrichtungen, im Uhrzeigersinn ab rechts. Zur Seite wird nur teilweise gedreht, damit das Gesicht sichtbar bleibt.
const BLICK = [1.15, 0.58, 0, -0.58, -1.15, -2.35, Math.PI, 2.35], BLICK_BREIT = [0.72, 0.4, 0, -0.4, -0.72, -2.6, Math.PI, 2.6];   // breite Figuren drehen sich weniger
function figur(aus, name, bauen, posen, groesse, blick = BLICK) { for (const [anim, liste] of Object.entries(posen)) liste.forEach((p, i) => { const nur = p.tot != null, m = bauen(p); for (let r = 0; r < (nur ? 1 : 8); r++) { const w = new THREE.Group(); w.rotation.x = -KIPPEN; m.rotation.y = nur ? 0.6 : blick[r]; w.add(m); if (nur) { w.rotation.x = -KIPPEN - p.tot * 0.95; w.position.y = p.tot * 0.12; } aus[`${name}_${anim}${i}_${r}`] = bild(w, groesse); } }); }
// Von Hand gezeichnete Kacheln und Zeichen
function kachel(art, v) { const g = KACHEL, i = new Array(g * g); const platten = art !== 'gras' && art !== 'fels', [grund, hell, dunkel] = art === 'boden' ? [v % 3 === 1 ? 4 : 5, 6, 3] : art === 'gruft' ? [v % 3 === 1 ? 3 : 44, 45, 2] : art === 'fels' ? [1, 2, 0] : [13, 14, 12]; for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { let c = grund; if (platten) { if (x === 0 || y === 0) c = 2; else if (x === 1 || y === 1) c = hell; else if (x === g - 1 || y === g - 1) c = dunkel; else if (rnd() < 0.025) c = rnd() < 0.5 ? dunkel : hell; } else if (rnd() < 0.05) c = rnd() < 0.6 ? dunkel : hell; i[y * g + x] = c; }
  if (platten && v >= 5) { let x = 6 + rnd() * 14 | 0, y = 3; while (y < g - 4) { i[y * g + x] = 2; if (rnd() < 0.5) i[y * g + x + 1] = 2; x = Math.max(3, Math.min(g - 4, x + (rnd() * 3 | 0) - 1)); y++; if (v > 6 && y > 17) break; } }
  if (art === 'gras') for (let k = 0; k < v; k++) { const x = 3 + rnd() * 21 | 0, y = 8 + rnd() * 17 | 0; for (const [dx, dy, c] of [[0, 0, 15], [0, -1, 15], [0, -2, 16], [-1, 0, 14], [-2, -1, 15], [1, 0, 14], [2, -1, 15]]) i[(y + dy) * g + x + dx] = c; }
  return { b: g, h: g, ax: 0, ay: 0, i }; }
// Ausgetretene Stelle für den Pfad, zum Rand hin lückenhaft. Darunter bleibt der Boden sichtbar
function tritt(b, h, farbe, hell, dicht = 1.5) { const i = new Array(b * h).fill(255); for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const d = Math.hypot((x + 0.5) / b * 2 - 1, (y + 0.5) / h * 2 - 1); if (d < 1 && rnd() < (1 - d) * dicht) i[y * b + x] = rnd() < 0.12 ? hell : farbe; } return { b, h, ax: b / 2, ay: h / 2, i }; }
// Abgebrannte Kerze: K Wachs, S Schatten, D Docht
const stummel = z => { const b = z[0].length, h = z.length; return { b, h, ax: b >> 1, ay: h - 1, i: z.join('').split('').map(c => ({ W: 30, K: 29, S: 28, D: 0 })[c] ?? 255) }; };
const lauf = n => Array.from({ length: n }, (_, i) => ({ phase: i / n })), tot = [{ tot: 0.35 }, { tot: 0.8 }, { tot: 1.2 }];
window.erzeugen = teilname => { const a = {};
  { const probe = new THREE.Group(); teil(probe, kiste(1, 1, 1), licht(0xc23a46)); const b = bild(probe, 48); bild.linear = b.i[Math.floor(b.h / 2) * b.b + (b.b >> 1)] !== 22; merker.clear(); }
  for (const [teil, hammer] of [['paladin', false], ['hammer', true]]) if (teilname === teil) figur(a, teil, p => paladin(Object.assign({ hammer }, p)), { steht: [{ atem: 0 }, { atem: 1 }], lauf: lauf(6), hieb: [0, 1, 2, 3, 4].map(hieb => ({ hieb })), hieblauf: [0, 1, 2, 3, 4].map(hieb => ({ hieb, phase: hieb / 6 })), stoss: [{ stoss: true }], tot }, hammer ? 128 : 80);
  if (['klinge', 'schild'].includes(teilname)) figur(a, teilname, p => skelett(teilname, p), { lauf: lauf(4), holt: [{ holt: true }], schlag: [{ schlag: true }], tot }, 80);
  if (teilname === 'schuetze') figur(a, 'schuetze', p => skelett('schuetze', p), { lauf: lauf(4), zielt: [{ zielt: true }], tot }, 80);
  if (teilname === 'ritter') figur(a, 'ritter', p => skelett('ritter', p), { lauf: lauf(4), holt: [{ holt: true }], schlag: [{ schlag: true }], tot }, 128);
  if (teilname === 'waechter') figur(a, 'waechter', waechter, { lauf: lauf(4), holt: [{ holt: true }], schlag: [{ schlag: true }], duckt: [{ duckt: true }], wurf: [{ wurf: true }], benommen: [{ benommen: true }], tot }, 160, BLICK_BREIT);
  if (teilname === 'umgebung') {
    saat = 11; const ohne = { rand: false, spalte: true }; for (let i = 0; i < 4; i++) a['mauer' + i] = bild(U.mauer(), 128, ohne); a.pfeiler = bild(U.pfeiler(), 128, ohne); a.banner = bild(U.banner(), 128, ohne); a.brueste = bild(U.brueste(), 96, ohne);
    for (const n of ['saeule', 'grab', 'kreuz', 'sarg', 'baum', 'urne', 'schale', 'gitter', 'gebein', 'brocken']) a[n] = bild(U[n](), 192); for (let i = 0; i < 3; i++) a['schutt' + i] = bild(U.schutt(), 64); a.truhe = bild(U.truhe(false), 96); a.truheoffen = bild(U.truhe(true), 96); for (let i = 0; i < 4; i++) a['flamme' + i] = bild(flamme(i), 96, { rand: false });
    { const w = new THREE.Group(); w.add(schild(0.3, 0.7, licht(0xffd060), licht(0xfff0a8), licht(0xf4f6ff))); w.rotation.x = -0.6; a.wurfschild = bild(w, 64); }
    saat = 5; for (let i = 0; i < 8; i++) a['boden' + i] = kachel('boden', i); for (let i = 0; i < 4; i++) { a['gras' + i] = kachel('gras', i); a['fels' + i] = kachel('fels', i); } for (let i = 0; i < 8; i++) a['gruft' + i] = kachel('gruft', i);
    for (let i = 0; i < 4; i++) { a['pfadfeld' + i] = tritt(30, 24, 45, 46); a['pfadgruft' + i] = tritt(30, 24, 45, 46); a['spurfeld' + i] = tritt(22, 19, 45, 46, 1.9); a['spurgruft' + i] = tritt(22, 19, 45, 46, 1.9); }
    a.stummel0 = stummel(['..D...', '.WKS..', '.WKS..', 'WWKKSS']); a.stummel1 = stummel(['.D......', 'WKS..D..', 'WKS.WKS.', 'WKKSWKSS']);
  }
  return a; };
window.bereit = true;
