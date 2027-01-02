// Der Held: ein Knappe auf seiner ersten Reise. Zu große Schulterplatte, wehender Schal, Deckenrolle auf dem Rücken.
import { THREE, V, M, licht, teil, kugel, kiste, kegel, reif, rohr, flach, glied, gelenk, vieleck, richten } from './technik.js';

const HUEFTE = 0.4, SCHULTER = 0.34, BREIT = 0.215;
export function schwert(l, b) { const g = new THREE.Group(); teil(g, flach(vieleck([[-b, 0], [-b * 0.9, l * 0.82], [0, l], [b * 0.9, l * 0.82], [b, 0]]), 0.035), M('klinge'), V(0, 0.1, -0.018)); teil(g, kiste(0.3, 0.08, 0.11, 0.03), M('gold'), V(0, 0.08, 0)); teil(g, rohr(0.035, 0.035, 0.18, 8), M('leder'), V(0, -0.03, 0)); teil(g, kugel(0.055), M('gold'), V(0, -0.14, 0)); return g; }
// Der Zweihänder: fast so lang wie Jost groß ist, mit Hohlkehle und Platz für beide Hände am Griff
function zweihaender() { const g = new THREE.Group(), b = 0.115, l = 1.3; teil(g, flach(vieleck([[-b, 0], [-b * 0.94, l * 0.86], [0, l], [b * 0.94, l * 0.86], [b, 0]]), 0.045), M('klinge'), V(0, 0.12, -0.022)); teil(g, kiste(0.045, l * 0.66, 0.075, 0.01), M('stahl', 0, -0.2), V(0, 0.16 + l * 0.33, 0)); teil(g, kiste(0.46, 0.09, 0.12, 0.03), M('gold'), V(0, 0.09, 0)); teil(g, rohr(0.04, 0.04, 0.36, 8), M('leder'), V(0, -0.11, 0)); teil(g, kugel(0.07), M('gold'), V(0, -0.31, 0)); return g; }
export function fuesse(phase, weite) { if (phase == null) return [[0.13, 0, 0.07], [-0.13, 0, -0.03]]; const w = phase * 6.283, f = q => [Math.max(0, Math.cos(q)) * 0.17, Math.sin(q) * weite], a = f(w), b = f(w + Math.PI); return [[0.12, a[0], a[1]], [-0.12, b[0], b[1]]]; }
function arm(t, s, hand, lang, weit = 0.23) { const a = V(s * BREIT, SCHULTER - 0.05, 0), [k, e] = gelenk(a, V(...hand), weit, V(s, -0.6, -0.5)); glied(t, a, k, 0.105, 0.095, M('weiss')); glied(t, k, e, 0.09, 0.075, M(lang ? 'leder' : 'weiss')); teil(t, kugel(0.088), M('haut'), e); return e; }
function kopf(t, p, dreh) {
  const k = new THREE.Group(); k.position.set(0, SCHULTER + 0.42, 0.03); k.rotation.set(p.stoss ? -0.5 : -0.24, dreh, 0); t.add(k); const H = M('haar');
  teil(k, kugel(0.345), M('haut'), V(0, 0, 0), 0, [1, 0.95, 0.96]); for (const s of [-1, 1]) teil(k, kugel(0.075), M('haut'), V(s * 0.345, -0.04, -0.02), 0, [0.6, 1.1, 0.9]);
  // Haar: Kappe, dann Strähnen, die nach außen abstehen
  teil(k, kugel(0.395), H, V(0, 0.1, -0.085), 0, [1.02, 0.93, 0.95]);
  const straehne = (gier, nick, l, r, neig = 0) => { const d = V(Math.sin(gier) * Math.cos(nick), Math.sin(nick), Math.cos(gier) * Math.cos(nick)), m = teil(k, kegel(r, l, 10), H, V(0, 0.06, -0.04).addScaledVector(d, 0.33 + l * 0.28)); richten(m, [d.x, d.y - neig, d.z]); };
  for (const [g, n, l, r, a] of [[0.5, 1.2, 0.34, 0.18, -0.2], [1.3, 0.8, 0.32, 0.17, 0.1], [-1.0, 0.95, 0.4, 0.19, 0], [2.2, 0.72, 0.36, 0.18, 0.3], [-2.0, 0.6, 0.42, 0.19, 0.3], [3.1, 0.95, 0.38, 0.2, 0.2], [2.6, 0.2, 0.34, 0.17, 0.6], [-2.6, 0.2, 0.34, 0.17, 0.6], [3.14, -0.15, 0.32, 0.18, 0.8], [1.55, 0.12, 0.28, 0.14, 0.7], [-1.55, 0.12, 0.28, 0.14, 0.7]]) straehne(g, n, l, r, a);
  // Stirnfransen mit Scheitel
  for (const [x, y, z, w, l, r] of [[-0.25, 0.2, 0.22, 0.5, 0.24, 0.1], [-0.1, 0.235, 0.3, 0.45, 0.24, 0.1], [0.05, 0.25, 0.31, -0.1, 0.2, 0.1], [0.19, 0.225, 0.26, -0.45, 0.25, 0.11], [0.3, 0.14, 0.14, -0.15, 0.28, 0.09]]) teil(k, kegel(r, l, 10), H, V(x, y - 0.02, z), [Math.PI - 0.15, 0, w]);
  k.userData.gesicht = { r: 0.34, weit: 0.5, hoch: -0.1, auge: ['kkk', 'wkk', 'wik', '.ii'], spiegeln: true, schmal: ['kk', 'wk', 'wi', '.i'], zu: p.tot != null || p.blinzelt || p.singt, zuMuster: ['kk'], wangen: p.tot == null, mund: p.singt || p.hieb != null || p.stoss || p.ruft ? ['mm', 'mm'] : ['mm'] };
}
// Schal: ein Ring um den Hals und zwei wehende Enden
function schal(t, weht, takt) {
  const S = M('schal', 2); teil(t, reif(0.19, 0.095), S, V(0, SCHULTER + 0.045, 0.01), [Math.PI / 2 - 0.12, 0, 0], [1.08, 1, 0.9]);
  for (const [s, l, d] of [[0.07, 0.52, 0], [-0.08, 0.42, 1.3]]) { const g = new THREE.PlaneGeometry(1, 1, 3, 10), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = 0.5 - q.getY(i), wel = Math.sin(v * 5 - takt * 6.283 + d) * 0.07 * v * (0.4 + weht); q.setXYZ(i, s + u * (0.17 + v * 0.05) + wel, SCHULTER + 0.03 - l * v * (1 - weht * 0.85) + wel * 0.6, -0.19 - v * l * weht - v * 0.06); } g.computeVertexNormals(); teil(t, g, S); }
}
// Hand und Klinge je Bild eines Schlags, dazu wie sich der Oberkörper dreht und neigt. hieb und rueck gehen quer, schluss von oben, stich gerade nach vorn
const SCHLAG = {
  hieb: { hand: [[-0.42, 0.42, -0.14], [-0.46, 0.32, 0.18], [-0.16, 0.24, 0.44], [0.2, 0.22, 0.42], [0.32, 0.2, 0.28]], zu: [[-0.75, 0.75, -0.55], [-1, 0.25, 0.35], [-0.25, 0.08, 1], [0.8, 0.02, 0.7], [1, -0.05, 0.1]], dreh: [-0.6, -0.3, 0.12, 0.5, 0.6], neig: [0, 0, 0.05, 0.08, 0.06] },
  rueck: { hand: [[0.3, 0.3, 0.2], [0.24, 0.26, 0.4], [-0.1, 0.24, 0.46], [-0.44, 0.26, 0.24], [-0.48, 0.3, -0.02]], zu: [[0.95, 0.35, -0.3], [0.9, 0.1, 0.55], [0.1, 0.05, 1], [-0.95, 0.1, 0.45], [-0.95, 0.2, -0.45]], dreh: [0.6, 0.4, 0, -0.45, -0.65], neig: [0, 0.03, 0.06, 0.05, 0] },
  schluss: { hand: [[-0.3, 0.62, -0.12], [-0.18, 0.74, 0.02], [-0.12, 0.44, 0.44], [-0.06, 0.1, 0.46], [-0.1, 0.1, 0.42]], zu: [[-0.25, 0.7, -0.8], [-0.1, 1, -0.35], [0, 0.55, 0.95], [0.1, -0.32, 1], [0.15, -0.25, 1]], dreh: [-0.35, -0.2, 0, 0.12, 0.12], neig: [-0.2, -0.24, 0.24, 0.5, 0.42] },
  stich: { hand: [[-0.3, 0.2, 0.1], [-0.08, 0.26, 0.52], [-0.1, 0.24, 0.5]], zu: [[-0.05, 0.05, 1], [0, 0.03, 1], [0, 0, 1]], dreh: [-0.5, 0.35, 0.3], neig: [0.1, 0.42, 0.36] },
  ruft: { hand: [[-0.2, 0.86, 0.1]], zu: [[0.05, 1, 0.05]], dreh: [0], neig: [-0.12] },
  rund: { hand: [[-0.44, 0.22, 0.26]], zu: [[-0.92, 0, 0.5]], dreh: [-0.35], neig: [0.16] },
  // Ausholen mit Schwert und Schild: der Schild vor der Brust, die Klinge hinter dem Kopf
  deckt: { hand: [[-0.42, 0.36, -0.06], [-0.44, 0.46, -0.12]], zu: [[-0.62, 0.72, -0.4], [-0.5, 0.8, -0.62]], dreh: [-0.22, -0.32], neig: [0.1, 0.2] }
};
// Dasselbe mit beiden Händen am Griff. Der ganze Oberkörper dreht sich mit. holt ist das Ausholen im Stand: breit, tief, die Klinge weit hinter sich
const ZWEI = {
  hieb: { hand: [[-0.3, 0.34, 0.1], [-0.3, 0.26, 0.3], [-0.04, 0.2, 0.46], [0.16, 0.18, 0.42], [0.24, 0.2, 0.3]], zu: [[-0.6, 0.55, -0.7], [-1, 0.2, 0.25], [-0.3, 0.04, 1], [0.85, 0, 0.65], [1, 0.05, -0.1]], dreh: [-0.85, -0.5, 0.05, 0.6, 0.85], neig: [0.02, 0.05, 0.12, 0.14, 0.1] },
  rueck: { hand: [[0.24, 0.26, 0.28], [0.18, 0.22, 0.4], [0, 0.2, 0.47], [-0.24, 0.2, 0.36], [-0.3, 0.26, 0.2]], zu: [[1, 0.35, -0.4], [0.95, 0.1, 0.5], [0.1, 0.04, 1], [-0.95, 0.08, 0.42], [-0.9, 0.2, -0.5]], dreh: [0.85, 0.55, 0, -0.55, -0.85], neig: [0.02, 0.05, 0.12, 0.12, 0.06] },
  schluss: { hand: [[-0.4, 0.5, 0.04], [-0.34, 0.6, 0.18], [-0.14, 0.42, 0.46], [-0.04, 0.1, 0.5], [-0.04, 0.08, 0.48]], zu: [[-0.3, 0.6, -0.9], [-0.15, 1, -0.3], [0, 0.55, 0.95], [0.04, -0.26, 1], [0.04, -0.22, 1]], dreh: [-0.4, -0.25, 0, 0.1, 0.1], neig: [-0.2, -0.22, 0.28, 0.58, 0.52] },
  stich: { hand: [[-0.3, 0.16, 0.06], [-0.06, 0.24, 0.5], [-0.06, 0.22, 0.48]], zu: [[-0.05, 0.06, 1], [0, 0.03, 1], [0, 0, 1]], dreh: [-0.6, 0.3, 0.26], neig: [0.12, 0.46, 0.4] },
  rund: { hand: [[-0.3, 0.16, 0.34]], zu: [[-0.85, -0.04, 0.6]], dreh: [-0.4], neig: [0.2] },
  holt: { hand: [[-0.4, 0.3, -0.02], [-0.42, 0.28, -0.06]], zu: [[-0.72, 0.42, -0.62], [-0.7, 0.36, -0.7]], dreh: [-0.75, -0.9], neig: [0.16, 0.24] }
};
// zwei: mit dem Zweihänder statt Schwert und Schild, ramme: im Dash mit der Breitseite voran
// pose: { phase, art: hieb | rueck | schluss | stich | ruft, hieb: Bild des Schlags, stoss, tot: 0..1, atem }
export function knappe(p) {
  const g = new THREE.Group(), h = p.hieb, A = (p.zwei ? ZWEI : SCHLAG)[p.art || 'hieb'], B = M('blau'), L = M('leder'), ruht = p.kniet || p.sitzt, f = p.art === 'holt' || p.art === 'deckt' ? [[0.23, 0, 0.3], [-0.22, 0, -0.26]] : p.kniet ? [[0.15, 0, 0.2], [-0.13, 0, -0.24]] : p.sitzt ? [[0.14, 0, 0.36], [-0.14, 0, 0.3]] : p.stoss ? [[0.13, 0.04, 0.36], [-0.13, 0.13, -0.36]] : h != null && p.phase == null ? p.art === 'stich' || p.art === 'schluss' && h > 1 ? [[0.15, 0, 0.34], [-0.15, 0, -0.26]] : p.art === 'rueck' ? [[0.17, 0, -0.12], [-0.17, 0, 0.19]] : [[0.17, 0, 0.17], [-0.17, 0, -0.14]] : fuesse(p.phase, 0.27);
  f.forEach((q, i) => { const s = i ? -1 : 1, a = V(s * 0.1, HUEFTE - 0.02 - (ruht ? 0.17 : 0), 0), [k, e] = gelenk(a, V(q[0], q[1] + 0.1, q[2]), 0.2, V(s * 0.12, 0, 1)); glied(g, a, k, 0.1, 0.09, M('weiss', 0, -0.12)); glied(g, k, e, 0.095, 0.1, L); teil(g, reif(0.1, 0.035, 8, 18), L, k.clone().lerp(e, 0.25), [Math.PI / 2, 0, 0]); teil(g, kiste(0.18, 0.14, 0.29, 0.06), L, V(q[0], q[1] + 0.07, q[2] + 0.05)); });
  const t = new THREE.Group(); t.position.set(0, HUEFTE - (ruht ? 0.17 : 0) + (p.phase != null ? Math.abs(Math.sin(p.phase * 6.283)) * 0.05 : (p.atem || 0) * -0.02) - (p.art === 'holt' || p.art === 'deckt' ? 0.06 + h * 0.03 : 0), 0.01);
  t.rotation.set(p.stoss ? 0.5 : p.kniet ? 0.3 : 0.05 + (h != null ? A.neig[h] : 0) + (p.phase != null ? 0.09 : 0), h != null ? A.dreh[h] : 0, 0); g.add(t);
  // Kittel mit hellem Saum, Gürtel, Schnalle
  teil(t, rohr(0.2, 0.215, 0.34, 24), B, V(0, 0.17, 0), 0, [1, 1, 0.86]); teil(t, kugel(0.215), B, V(0, 0.3, 0), 0, [1.05, 0.62, 0.9]); teil(t, rohr(0.2, 0.3, 0.24, 24), B, V(0, -0.06, 0), 0, [1, 1, 0.92]); teil(t, reif(0.292, 0.028), M('weiss'), V(0, -0.17, 0), [Math.PI / 2, 0, 0], [1, 0.92, 1]);
  teil(t, reif(0.205, 0.045), L, V(0, 0.065, 0), [Math.PI / 2, 0, 0], [1.02, 0.9, 1.1]); teil(t, kiste(0.12, 0.1, 0.06, 0.02), M('gold'), V(0, 0.065, 0.2)); teil(t, kiste(0.13, 0.15, 0.1, 0.04), L, V(-0.2, -0.02, 0.09));
  // Deckenrolle quer auf dem Rücken, Riemen über der Brust
  teil(t, rohr(0.105, 0.105, 0.46, 16), M('decke'), V(0, 0.2, -0.27), [0, 0, Math.PI / 2 + 0.12]); for (const x of [-0.13, 0.13]) teil(t, reif(0.108, 0.022, 6, 16), L, V(x, 0.2 + x * 0.12, -0.27), [0, Math.PI / 2, 0]);
  glied(t, V(-0.17, 0.33, 0.12), V(0.15, 0.08, 0.2), 0.03, 0.03, L);
  // Schulterplatte links, eine Nummer zu groß
  { const q = new THREE.Group(); q.position.set(BREIT + 0.045, SCHULTER + 0.0, 0); q.rotation.z = -0.42; t.add(q); teil(q, kugel(0.165), M('stahl'), V(0, 0, 0), 0, [1.05, 0.78, 1.15]); teil(q, reif(0.16, 0.028, 8, 22), M('gold'), V(0, -0.045, 0), [Math.PI / 2, 0, 0], [1.05, 1.15, 1]); }
  schal(t, p.stoss ? 1 : p.phase != null ? 0.75 : 0.12, p.phase != null ? p.phase * 2 : (p.atem || 0) * 0.3); kopf(t, p, -t.rotation.y * 0.8);
  const w = p.phase != null ? Math.sin(p.phase * 6.283) * 0.14 : 0;
  if (ruht) { arm(t, -1, p.kniet ? [-0.14, 0.14, 0.46] : [-0.24, 0.02, 0.26], true); arm(t, 1, p.kniet ? [0.2, 0.02, 0.3] : [0.24, 0.02, 0.26], true); } else if (p.zwei) {
    // In Ruhe liegt die Klinge auf der rechten Schulter, im Dash schleift er sie hinter sich her
    const [hand, zu] = h != null ? [A.hand[h], A.zu[h]] : p.ramme ? [[-0.36, 0.14, 0.36], [1, 0.16, 0.1]] : p.stoss ? [[-0.34, 0.06, 0.02], [-0.45, -0.02, -0.9]] : [[-0.22, 0.14 + w * 0.2, 0.3], [-0.34, 0.8, -0.62]];
    const e = arm(t, -1, hand, true, 0.27), d = V(...zu).normalize(), sw = zweihaender(); sw.position.copy(e); richten(sw, zu); t.add(sw); arm(t, 1, e.clone().addScaledVector(d, p.ramme ? 0.74 : -0.2).toArray(), true, 0.32);
  } else {
    const e = arm(t, -1, h != null ? A.hand[h] : p.stoss ? [-0.4, 0.1, -0.26] : [-0.35, 0.02, 0.12 + w], true), sw = schwert(0.86, 0.085); sw.position.copy(e); richten(sw, h != null ? A.zu[h] : p.stoss ? [-0.5, 0.1, -0.9] : [-0.55, 0.5, 0.65]); t.add(sw);
    const vorn = p.art === 'deckt', e2 = arm(t, 1, vorn ? [0.1, 0.21, 0.42] : p.stoss ? [0.26, 0.14, 0.4] : [0.36, 0.05, 0.16 - w], true), sd = new THREE.Group(); teil(sd, rohr(0.24, 0.24, 0.05, 28), M('holz'), null, [Math.PI / 2, 0, 0]); teil(sd, reif(0.235, 0.034, 8, 30), M('stahl')); teil(sd, kugel(0.085), M('gold'), V(0, 0, 0.03)); sd.position.copy(e2).add(V(0.05, 0.02, 0.07)); sd.rotation.set(vorn ? -0.2 : -0.1, vorn ? -t.rotation.y : p.stoss ? 0.1 : 0.55, 0); if (vorn) sd.scale.setScalar(1.2); t.add(sd);
  }
  return g;
}
