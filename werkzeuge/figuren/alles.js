// Einstieg für werkzeuge/figuren.js: window.erzeugen(teil) liefert alle Bilder eines Teils.
import { figur, lauf, tot, BLICK_BREIT } from './technik.js';
import { knappe } from './knappe.js';
import * as W from './waldwesen.js';
import * as L from './landschaft.js';
import { grund } from './grund.js';
const reihe = f => [0, 1, 2, 3, 4].map(f), held = hammer => a => figur(a, hammer ? 'knappehammer' : 'knappe', p => knappe(Object.assign({ hammer }, p)), { steht: [{ atem: 0 }, { atem: 1 }, { atem: 0, blinzelt: true }], lauf: lauf(8), hieb: reihe(hieb => ({ hieb })), hieblauf: reihe(hieb => ({ hieb, phase: hieb / 8 })), stoss: [{ stoss: true }], tot }, hammer ? 144 : 128);
const TEILE = Object.assign({
  knappe: held(false), knappehammer: held(true),
  keiler: a => figur(a, 'keiler', W.keiler, { lauf: lauf(6), holt: [{ holt: true }], schlag: [{ schlag: true }], duckt: [{ scharrt: true }], sturm: lauf(3).map(p => Object.assign(p, { stuermt: true })), benommen: [{ benommen: true }], tot }, 112),
  sporling: a => figur(a, 'sporling', W.sporling, { lauf: lauf(6), zielt: [{ zielt: true }], tot }, 112),
  wurzelwicht: a => figur(a, 'wurzelwicht', W.wurzelwicht, { lauf: lauf(6), holt: [{ holt: true }], schlag: [{ schlag: true }], tot }, 144),
  raubritter: a => figur(a, 'raubritter', W.raubritter, { lauf: lauf(6), holt: [{ holt: true }], schlag: [{ schlag: true }], tot }, 224),
  wurzelkoenig: a => figur(a, 'wurzelkoenig', W.wurzelkoenig, { lauf: lauf(6), holt: [{ holt: true }], schlag: [{ schlag: true }], duckt: [{ duckt: true }], wurf: [{ wurf: true }], benommen: [{ benommen: true }], tot }, 256, { blick: BLICK_BREIT }),
  grund: a => Object.assign(a, grund())
}, L.TEILE);
window.namen = Object.keys(TEILE); window.erzeugen = teil => { const a = {}; TEILE[teil](a); return a; };
