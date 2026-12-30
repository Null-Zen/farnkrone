// Farbverläufe der Baustoffe: Kontur, dann vier bis fünf Töne von dunkel nach hell.
// Schatten kippen ins Kühle, Licht ins Warme. Deshalb wirkt es gemalt und nicht nur abgedunkelt.
const V = {
  haut: '6b2b30 b0593f dd8f5e f6bd88 ffdfb2 fff2d6', haar: '2a121e 55262a 83402f b0663c d8954f f7ca80',
  schal: '5c1a30 9c2c3c cf4a40 f0764a ffab64 ffd99a', decke: '1c3a3a 2c5c50 45866a 6fb088 a4d4a6 d8f0c8', blau: '171c4e 27388a 2f5cc2 3f88e6 72baf8 b8e4ff', weiss: '5b4a62 9a8aa4 c9b8bd ebdfd0 fcf6e6 ffffff', leder: '2e1622 55302c 80492f ab6b3c d1995a eecb8e',
  stahl: '24254e 474e80 7280b0 a3b3d8 d6e0f2 ffffff', gold: '4c231e 8c4b1f c37d28 ecb43c ffde6e fff8c0', klinge: '35406e 7486bc a9bde6 d6e6fb f6fbff ffffff', holz: '33191f 5c3528 87532f b17c44 d6a865 f0d294',
  fell: '2c1420 4d2829 71402d 9b6139 c48c50 e6bb7e', borste: '1a0f26 2d1a30 482a3a 6b4345 90604f b38c6c', ruessel: '5a2c2c a35c48 d08e68 eebb92 ffdcb8 fff0dc', zahn: '6c5048 b89a7c e4d0a4 fbf0cc fffdf0 ffffff', huf: '150e22 261a30 3c2c40 5a4452 7c6268 a08884',
  hut: '32134c 55288a 7c44b8 a468dc cb9af2 efd2ff', stiel: '6a4636 b58a62 dcb888 f4dcb0 fff2d6 ffffff', lamelle: '5a3440 8e6058 bb8c70 dcb48c f0d4ac fff0d0',
  rinde: '2a1822 49302f 6c4838 946a48 bd9462 dfc08c', ring: '5c3626 a8763f d3a35c eeca86 fce7b6 fff8de', blatt: '12332e 1d5440 2f7e44 53ab49 90d452 d8f47c', moos: '16382e 24583c 3c7e42 62a548 96ca58 ccea80',
  panzer: '14162e 262b4c 3d4770 5e6c98 8e9ec4 ccd8ee', filz: '142a2c 1f4238 316048 4e8456 78aa66 aace84', geweih: '4a3034 8c6a58 bc9a78 e0c6a0 f6e6c8 ffffff',
  laub: '12302f 1c4c42 2b6f45 459743 78c04a c2e868', nadel: '0f2a34 17424a 226050 36835a 5aa860 9ed080', birkenlaub: '274028 3c6636 5e8c3c 8fb646 c4d85a f0f090', farn: '173a30 24603e 3a8a44 62b24a 98d458 d4f284', gras: '1f5236 2e7440 438f44 5fae48 82ca52 b4e468',
  birke: '4e4a5c 9c94a0 c8bfbe eae2d4 faf6ea ffffff', ton: '4a2228 86402e b8623c e08c50 f6ba7a ffe0ae', dorn: '241430 45244a 6b3860 965070 bd7486 e0a4a4', bluete: '7a4a78 c880b0 eca6cc fccce2 ffeaf4 ffffff', pilzgelb: '5c2c20 a85a24 dc8c2e f6ba44 ffde78 fff6c0',
  fels: '2e2e4c 50567a 767fa0 9ea8bc c6ced6 eef2ec', erde: '3a2030 5e3a36 85583e ab7a4c cfa268 ecca92'
};
// Einzelne Leuchtfarben ohne Schatten
const EIN = { auge: '2a1838', augenlicht: 'ffffff', iris: '3c62c8', glut: 'ffd24a', glut2: 'fff3a0', dunkel: '1c1030', lohe: 'f58a5c', gruenlicht: '6bf0c8' };
const zahl = h => parseInt(h, 16), VERLAUF = {}; for (const n in V) VERLAUF[n] = V[n].split(' ').map(zahl);
// Verlauf aus einer einzigen Farbe, für alles, was keinen eigenen hat
function ableiten(farbe) {
  const [r, g, b] = [farbe >> 16 & 255, farbe >> 8 & 255, farbe & 255], mix = (ziel, k, h) => [0, 1, 2].reduce((a, i) => a << 8 | Math.max(0, Math.min(255, Math.round(([r, g, b][i] * (1 - k) + ziel[i] * k) * h))), 0);
  return [mix([20, 14, 40], 0.62, 0.62), mix([36, 26, 84], 0.42, 0.72), mix([60, 40, 110], 0.2, 0.88), farbe, mix([255, 238, 190], 0.28, 1.06), mix([255, 250, 225], 0.55, 1.08)];
}
module.exports = { VERLAUF, EIN: Object.fromEntries(Object.entries(EIN).map(([n, h]) => [n, zahl(h)])), ableiten };
