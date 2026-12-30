// Zeichentechnik für alle Figuren: Ein Modell aus Grundformen wird vierfach groß gerendert, aber nicht als fertiges Bild,
// sondern als Baustoff, Helligkeit und Tiefe. Daraus entstehen die Pixel: ein Ton aus dem Verlauf des Baustoffs, farbige Kontur,
// Schatten unter allem, was vorsteht, und von Hand gesetzte Augen. Läuft nur beim Erzeugen im Browser, nie im Spiel.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { VERLAUF, EIN, ableiten } from './farben.js';

export { THREE };
export const KACHEL = 28, NEIGUNG = 0.96, SP = Math.sin(NEIGUNG), FEIN = 4, KIPPEN = 0.42;
let saat = 7; export const saeen = s => { saat = s; }, rnd = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, rr = (a, b) => a + rnd() * (b - a);
export const V = (x, y, z) => new THREE.Vector3(x, y, z), OBEN = V(0, 1, 0);

// ---------- Baustoffe ----------
const VS = 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS = `precision highp float;varying vec3 n;uniform float nr;uniform float flach;uniform float glanz;uniform float hell;
void main(){vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;vec3 l=normalize(vec3(-.52,.72,.5));float s=.5+.5*dot(m,l);s=mix(s,.5+.5*m.y,.15);
s+=glanz*pow(max(0.,dot(reflect(-l,m),vec3(0.,0.,1.))),10.);s=clamp(s+hell,0.,1.);if(flach>.5)s=1.;
float z=floor(gl_FragCoord.z*65535.);gl_FragColor=vec4(nr/255.,s,floor(z/256.)/255.,mod(z,256.)/255.);}`;
const stoffe = [null], vorrat = {}, GLANZ = { stahl: 0.4, gold: 0.45, klinge: 0.4, haar: 0.12, panzer: 0.35, hut: 0.15 };
function stoff(schluessel, toene, { seite = 0, glanz = 0, hell = 0, schwer = 1, flach = false } = {}) {
  const k = schluessel + '/' + seite + '/' + hell; if (vorrat[k]) return vorrat[k]; let nr = stoffe.findIndex(q => q && q.name === schluessel); if (nr < 0) { nr = stoffe.length; stoffe.push({ name: schluessel, toene, schwer, flach }); }
  return (vorrat[k] = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: seite, blending: THREE.NoBlending, uniforms: { nr: { value: nr }, flach: { value: flach ? 1 : 0 }, glanz: { value: glanz }, hell: { value: hell } } }));
}
// M(name): Baustoff mit Verlauf. hell verschiebt alle Töne
export const M = (n, seite = 0, hell = 0) => stoff(n, VERLAUF[n], { seite, hell, glanz: GLANZ[n] || 0 });
export const eigen = (n, farbe, seite = 0, glanz = 0) => stoff('x' + n, ableiten(farbe), { seite, glanz });
export const licht = n => stoff('l' + n, [typeof n === 'number' ? n : EIN[n]], { seite: 2, flach: true, schwer: 2.2 });

// ---------- Grundformen ----------
export function teil(g, geo, mat, p, r, s) { const m = new THREE.Mesh(geo, mat); if (p) m.position.copy(p); if (r) m.rotation.set(...r); if (s) m.scale.set(...s); g.add(m); return m; }
export const kugel = (r, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b), kiste = (x, y, z, r = 0.02) => new RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2.1, y / 2.1, z / 2.1));
export const kegel = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n), reif = (r, d, a = 8, b = 28) => new THREE.TorusGeometry(r, d, a, b), kuppel = (r, w) => new THREE.SphereGeometry(r, 28, 14, 0, 7, 0, w);
export const rohr = (r1, r2, h, n = 20) => new THREE.CylinderGeometry(r1, r2, h, n), flach = (form, d, b = 0.012) => new THREE.ExtrudeGeometry(form, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 14 });
export function glied(g, a, b, r1, r2, mat) { const d = b.clone().sub(a), m = teil(g, rohr(r2, r1, d.length(), 14), mat, a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(OBEN, d.normalize()); teil(g, kugel(r1, 14, 10), mat, a); teil(g, kugel(r2, 14, 10), mat, b); }
// Gelenk: von a nach b mit zwei gleich langen Gliedern, geknickt in Richtung `knick`
export function gelenk(a, b, l, knick) { const d = b.clone().sub(a), L = Math.min(d.length(), 2 * l * 0.999), n = d.normalize(), h = Math.sqrt(Math.max(0, l * l - L * L / 4)), k = knick.clone().sub(n.clone().multiplyScalar(knick.dot(n))).normalize(); return [a.clone().addScaledVector(n, L / 2).addScaledVector(k, h), a.clone().addScaledVector(n, L)]; }
export const vieleck = p => { const s = new THREE.Shape(); p.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); return s; };
export const drehkoerper = (p, n = 26) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
export const richten = (o, d) => o.quaternion.setFromUnitVectors(OBEN, V(...d).normalize());

// ---------- Rendern ----------
const R = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: false }); R.setPixelRatio(1); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
const szene = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 41); kam.position.set(0, Math.sin(NEIGUNG) * 21, Math.cos(NEIGUNG) * 21); kam.lookAt(0, 0, 0);
const ziele = {}, ziel = n => ziele[n] || (ziele[n] = new THREE.WebGLRenderTarget(n, n, { minFilter: 1003, magFilter: 1003 })), AN = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Liefert {b, h, ax, ay, i}: beschnittene Farben (-1 = leer) und den Fußpunkt
export function bild(modell, groesse, { rand = true, spalte = false, stufen = [0.3, 0.52, 0.76, 0.93] } = {}) {
  const g = groesse, n = g * FEIN, e = g / KACHEL / 2; Object.assign(kam, { left: -e, right: e, top: e, bottom: -e }); kam.updateProjectionMatrix(); szene.add(modell); szene.updateMatrixWorld(true);
  const t = ziel(n), p = new Uint8Array(n * n * 4); R.setRenderTarget(t); R.setClearColor(0, 0); R.clear(); R.render(szene, kam); R.readRenderTargetPixels(t, 0, 0, n, n, p);
  const wer = new Uint8Array(g * g), hell = new Float32Array(g * g), tief = new Float32Array(g * g).fill(99), an = (x, y) => x >= 0 && y >= 0 && x < g && y < g ? y * g + x : -1;
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) {
    const z = {}; let voll = 0; for (let v = 0; v < FEIN; v++) for (let u = 0; u < FEIN; u++) { const o = ((n - 1 - (y * FEIN + v)) * n + x * FEIN + u) * 4, s = p[o]; if (!s) continue; voll++; const q = z[s] || (z[s] = [0, 0, 0, 0]); q[0] += stoffe[s].schwer; q[1] += p[o + 1]; q[2] += (p[o + 2] * 256 + p[o + 3]) / 65535 * 40; q[3]++; }
    if (voll < FEIN * FEIN * 0.44) continue; const s = Object.keys(z).reduce((a, b) => z[a][0] >= z[b][0] ? a : b), q = z[s], o = y * g + x; wer[o] = +s; hell[o] = q[1] / q[3] / 255; tief[o] = q[2] / q[3];
  }
  // Schatten unter allem, was weiter vorn liegt: Kinn, Haar, Arme, Rocksaum
  const ton = new Int8Array(g * g).fill(-1); for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const o = y * g + x; if (!wer[o]) continue; let s = hell[o]; if (!stoffe[wer[o]].flach) for (const [dx, dy] of [[0, -1], [-1, -1], [-1, -2], [0, -2], [-1, -3], [-2, -2]]) { const q = an(x + dx, y + dy); if (q >= 0 && wer[q] && tief[o] - tief[q] > 0.07 && tief[o] - tief[q] < 0.9) s -= stoffe[wer[o]].name === 'haut' ? 0.03 : 0.055; } ton[o] = stoffe[wer[o]].flach ? 0 : 1 + stufen.filter(k => s >= k).length; }
  // Einzelne Ausreißer angleichen, damit Flächen ruhig bleiben
  for (let k = 0; k < 2; k++) { const alt = ton.slice(); for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const o = y * g + x; if (!wer[o] || stoffe[wer[o]].flach) continue; const z = []; for (const [dx, dy] of AN) { const q = an(x + dx, y + dy); if (q >= 0 && wer[q] === wer[o]) z.push(alt[q]); } if (z.length > 2 && !z.includes(alt[o])) ton[o] = z.sort()[z.length >> 1]; } }
  const farbe = new Int32Array(g * g).fill(-1), kontur = s => stoffe[s].flach ? 0x1c1030 : stoffe[s].toene[0]; for (let o = 0; o < g * g; o++) if (wer[o]) farbe[o] = stoffe[wer[o]].toene[ton[o]];
  if (rand) for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const o = y * g + x; let am = 0, m = 1e9; for (const [dx, dy] of AN) { const q = an(x + dx, y + dy); if (q < 0 || !wer[q]) continue; if (!wer[o]) { const c = kontur(wer[q]), h = (c >> 16) + (c >> 8 & 255) + (c & 255); if (h < m) { m = h; am = c; } } else if (tief[o] - tief[q] > 0.2 && !stoffe[wer[o]].flach) farbe[o] = wer[o] === wer[q] || tief[o] - tief[q] > 0.45 ? stoffe[wer[o]].toene[0] : stoffe[wer[o]].toene[1]; } if (m < 1e9) farbe[o] = am; }
  modell.traverse(k => { if (k.userData.gesicht) augen(k, k.userData.gesicht, g, e, wer, farbe); }); szene.remove(modell);
  let x0 = g, y0 = g, x1 = -1, y1 = -1; if (spalte) { x0 = g / 2 - KACHEL / 2; x1 = x0 + KACHEL - 1; } for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) if (farbe[y * g + x] >= 0) { if (!spalte) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const b = x1 - x0 + 1, h = y1 - y0 + 1, i = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) i.push(farbe[y * g + x]); return { b, h, ax: g / 2 - x0, ay: g / 2 - y0, i };
}
// Augen, Wangen und Mund liegen auf der Kopfkugel und werden als ganze Pixel gesetzt, aber nur, wo Haut zu sehen ist
const farbeVon = { k: 0x2a1838, w: 0xffffff, i: 0x3f66cc, r: 0xee9a80, m: 0xa8503c };
function augen(k, a, g, e, wer, farbe) {
  const haut = stoffe.findIndex(q => q && q.name === (a.stoff || 'haut')), ort = (gier, nick, r) => { const v = V(Math.sin(gier) * Math.cos(nick) * r, Math.sin(nick) * r, Math.cos(gier) * Math.cos(nick) * r), m = k.localToWorld(v.clone()), o = k.localToWorld(V(0, 0, 0)), n = m.clone().sub(o).transformDirection(kam.matrixWorldInverse), q = m.project(kam); return { x: (q.x + 1) / 2 * g, y: (1 - q.y) / 2 * g, z: n.z }; };
  const setzen = (x, y, f, immer) => { x = Math.floor(x); y = Math.floor(y); const o = y * g + x; if (x >= 0 && y >= 0 && x < g && y < g && (immer ? wer[o] : wer[o] === haut)) farbe[o] = f; };
  const muster = (x, y, zeilen, links) => zeilen.forEach((z, j) => [...z].forEach((c, i) => { if (c !== '.') setzen(Math.round(x) + (links ? z.length - 1 - i : i) - (z.length >> 1), Math.round(y) + j - (zeilen.length >> 1), farbeVon[c] ?? a.farben[c]); }));
  for (const s of [-1, 1]) { const q = ort(s * a.weit, a.hoch, a.r), f = ort(s * a.weit * 1.5, a.hoch - 0.42, a.r); if (q.z > 0.3) muster(q.x, q.y, a.zu ? a.zuMuster || ['kk'] : q.z > 0.72 ? a.auge : a.schmal || a.auge, a.spiegeln && s > 0); if (a.wangen && f.z > 0.45) muster(f.x, f.y, ['rr']); }
  if (a.mund) { const q = ort(0, a.hoch - 0.62, a.r); if (q.z > 0.5) muster(q.x, q.y, a.mund); }
}
// Acht Blickrichtungen, im Uhrzeigersinn ab rechts. Zur Seite wird nur teilweise gedreht, damit das Gesicht sichtbar bleibt.
export const BLICK = [1.15, 0.58, 0, -0.58, -1.15, -2.35, Math.PI, 2.35], BLICK_BREIT = [0.72, 0.4, 0, -0.4, -0.72, -2.6, Math.PI, 2.6];   // breite Figuren drehen sich weniger
export function figur(aus, name, bauen, posen, groesse, { blick = BLICK, kippen = KIPPEN } = {}) { for (const [anim, liste] of Object.entries(posen)) liste.forEach((p, i) => { const nur = p.tot != null, m = bauen(p); for (let r = 0; r < (nur ? 1 : 8); r++) { const w = new THREE.Group(); w.rotation.x = -kippen; m.rotation.y = nur ? 0.6 : blick[r]; w.add(m); if (nur) { w.rotation.x = -kippen - p.tot * 0.95; w.position.y = p.tot * 0.12; } aus[`${name}_${anim}${i}_${r}`] = bild(w, groesse); } }); }
export const lauf = n => Array.from({ length: n }, (_, i) => ({ phase: i / n })), tot = [{ tot: 0.35 }, { tot: 0.8 }, { tot: 1.2 }];
