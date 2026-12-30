// Zauber und ihre Evolutionen: Werte und Texte. Zauber lösen von selbst aus.
(function (G) {
  'use strict';
  const ZAUBER = {
    schildwurf: { name: 'Schildwurf', text: 'Trifft Sporlinge und große Gegner doppelt hart und springt dann weiter.', takt: 2.8, schaden: 20, jagd: 2, spruenge: 2, reich: 9.5, tempo: 14,
      rang: 'Mehr Schaden, ein Sprung mehr', evo: { a: { name: 'Querschläger', text: 'Springt vier Mal öfter weiter.' }, b: { name: 'Bannschild', text: 'Trifft nur ein Ziel, aber hart, und betäubt es lange.', rang: 'Mehr Schaden' } } },
    boden: { name: 'Geweihter Boden', text: 'Entsteht unter dir und bleibt liegen. Locke Gegner hinein.', takt: 5, schaden: 9, radius: 2.1, dauer: 4,
      rang: 'Mehr Schaden, größerer Kreis', evo: { a: { name: 'Weihefeld', text: 'Viel größer und verlangsamt alle darin.' }, b: { name: 'Heilquell', text: 'Kleiner, heilt dich aber, solange du darin stehst.' } } },
    lanze: { name: 'Lichtlanze', text: 'Durchbohrt eine ganze Reihe, bricht die Rinde der Wurzelwichte auf und trifft sie doppelt hart.', takt: 3, schaden: 34, bricht: 2, laenge: 8, breite: 0.75,
      rang: 'Mehr Schaden, größere Reichweite', evo: { a: { name: 'Himmelsspeer', text: 'Reicht viel weiter, selbst durch Hindernisse, und löst öfter aus.' }, b: { name: 'Sonnenbruch', text: 'Explodiert am ersten Gegner und trifft im Umkreis anderthalbmal so hart, durchbohrt aber nichts mehr.' } } },
    aura: { name: 'Schutzaura', text: 'Fängt alle Geschosse um dich ab, sobald eines trifft. Hiebe mildert sie nur wenig.', takt: 2.6, schaden: 25, radius: 1.7,
      rang: 'Mehr Schaden, lädt schneller, stößt Gegner stärker zurück', evo: { a: { name: 'Spiegelaura', text: 'Wirft Geschosse auf den Schützen zurück.' }, b: { name: 'Vergeltung', text: 'Nach jedem Block trifft dein nächster Hieb dreifach.' } } }
  };
  G.Zauber = {
    ZAUBER, LISTE: Object.keys(ZAUBER), PLAETZE: 3, HOECHST: 3,
    // Werte eines Zaubers mit Rang und Evolution
    werte(z) {
      const w = Object.assign({}, ZAUBER[z.id]), r = z.rang - 1; w.schaden *= 1 + 0.35 * r;
      if (z.id === 'schildwurf') { w.spruenge += r; if (z.evo === 'a') w.spruenge += 4; if (z.evo === 'b') { w.spruenge = 0; w.schaden *= 2.1; w.bann = 2.2; } }
      if (z.id === 'boden') { w.radius += 0.25 * r; if (z.evo === 'a') { w.radius += 1.1; w.langsam = 0.5; } if (z.evo === 'b') { w.radius -= 0.3; w.heilt = 2; } }
      if (z.id === 'lanze') { w.laenge += r; if (z.evo === 'a') { w.laenge += 4; w.breite = 1.15; w.durchHohes = true; w.takt *= 0.7; } if (z.evo === 'b') { w.bruch = 2.2; w.schaden *= 1.5; } }
      if (z.id === 'aura') { w.takt -= 0.45 * r; w.stoss = 7 + 2 * r; if (z.evo === 'a') w.spiegel = 60; if (z.evo === 'b') w.vergeltung = 3; }
      return w;
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
