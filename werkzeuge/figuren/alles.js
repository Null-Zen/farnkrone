// Einstieg für werkzeuge/figuren.js: window.erzeugen(teil) liefert alle Bilder eines Teils.
import { figur, lauf, tot, BLICK_BREIT } from './technik.js';
import { knappe } from './knappe.js';
import * as W from './leute.js';
import * as T from './tiere.js';
import * as L from './landschaft.js';
import { grund } from './grund.js';
import { portraets } from './portraet.js';
import { TEILE_GESCHICHTE } from './geschichte.js';
import { TEILE_MENSCHEN } from './menschen.js';
import { TEILE_DORF } from './dorf.js';
const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)), schlag = (art, n) => ({ [art]: reihe(n, hieb => ({ art, hieb })), [art + 'lauf']: reihe(n, hieb => ({ art, hieb, phase: hieb / 8 })) }), ein = (...l) => Object.fromEntries(l.map(n => [n, [{ [n]: true }]]));
const zwei = p => knappe(Object.assign({ zwei: true }, p));
const TEILE = Object.assign({
  knappe: a => figur(a, 'knappe', knappe, { steht: [{ atem: 0 }, { atem: 1 }, { atem: 0, blinzelt: true }], lauf: lauf(8), stoss: [{ stoss: true }], kniet: [{ kniet: true }], sitzt: [{ sitzt: true }, { sitzt: true, singt: true }], tot }, 128),
  schlaege: a => { figur(a, 'knappe', knappe, Object.assign({}, schlag('hieb', 5), schlag('rueck', 5)), 128); },
  schlaege2: a => { figur(a, 'knappe', knappe, Object.assign({}, schlag('schluss', 5), { stich: reihe(3, hieb => ({ art: 'stich', hieb })), ruft: [{ art: 'ruft', hieb: 0, ruft: true }] }), 144); },
  // Der Rundumschlag und der gehobene Schild, dazu Jost mit dem Zweihänder (vorerst nur auf dem Übungsplatz)
  kreisel: a => { figur(a, 'knappe', knappe, { rund: [{ art: 'rund', hieb: 0 }], deckt: reihe(2, hieb => ({ art: 'deckt', hieb })) }, 128); figur(a, 'zwei', zwei, { rund: [{ art: 'rund', hieb: 0 }], holt: reihe(2, hieb => ({ art: 'holt', hieb })), stich: reihe(3, hieb => ({ art: 'stich', hieb })) }, 160); },
  zwei: a => figur(a, 'zwei', zwei, { steht: [{ atem: 0 }, { atem: 1 }, { atem: 0, blinzelt: true }], lauf: lauf(8), stoss: [{ stoss: true }], ramme: [{ stoss: true, ramme: true }], tot }, 160),
  zwei2: a => { figur(a, 'zwei', zwei, Object.assign({}, schlag('hieb', 5), schlag('rueck', 5)), 160); },
  zwei3: a => { figur(a, 'zwei', zwei, schlag('schluss', 5), 176); },
  wolf: a => figur(a, 'wolf', T.wolf, Object.assign({ lauf: lauf(6), sturm: [{ sturm: 0 }, { sturm: 1 }], tot }, ein('duckt', 'schlag', 'benommen')), 112),
  strolch: a => figur(a, 'strolch', W.strolch, Object.assign({ lauf: lauf(6), tot }, ein('holt', 'schlag', 'benommen')), 128),
  wilderer: a => figur(a, 'wilderer', W.wilderer, Object.assign({ lauf: lauf(6), tot }, ein('holt', 'schlag', 'benommen')), 112),
  zuendler: a => figur(a, 'zuendler', W.zuendler, Object.assign({ lauf: lauf(6), tot }, ein('holt', 'schlag', 'benommen')), 128),
  schildner: a => figur(a, 'schildner', W.schildner, Object.assign({ lauf: lauf(6), tot }, ein('duckt', 'sturm', 'schlag', 'offen', 'benommen')), 144),
  scheuche: a => figur(a, 'scheuche', T.scheuche, Object.assign({ lauf: lauf(4), tot }, ein('holt', 'benommen')), 128),
  puppe: a => figur(a, 'puppe', T.puppe, Object.assign({ lauf: [{}], tot }, ein('benommen')), 112, { blick: new Array(8).fill(0) }),   // steht immer gleich da
  voegel: a => { figur(a, 'kraehe', T.flieger('nacht', null, 0.85), { lauf: [{ fluegel: 0.8 }, { fluegel: -0.6 }] }, 64); figur(a, 'falke', T.flieger('fell', 'weiss', 1.15), { lauf: [{ fluegel: 0.9 }, { fluegel: -0.6 }] }, 80); },
  zoellner: a => figur(a, 'zoellner', W.zoellner, Object.assign({ lauf: lauf(6), tot }, ein('holt', 'schlag', 'hoch', 'wurf', 'benommen', 'erwacht')), 256, { blick: BLICK_BREIT }),
  dornfels: a => figur(a, 'dornfels', W.dornfels, Object.assign({ lauf: lauf(6), tot }, ein('duckt', 'sturm', 'holt', 'schlag', 'erde', 'wurf', 'ruf', 'benommen', 'erwacht')), 224),
  grund: a => Object.assign(a, grund()), portraets
}, L.TEILE, TEILE_GESCHICHTE, TEILE_MENSCHEN, TEILE_DORF);
window.namen = Object.keys(TEILE); window.erzeugen = teil => { const a = {}; TEILE[teil](a); return a; };
