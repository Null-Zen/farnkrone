// Zauber, Evolutionen und Karten: Werte und Texte. Zauber lösen von selbst aus.
(function (G) {
  'use strict';
  const ZAUBER = {
    schildwurf: { name: 'Schildwurf', text: 'Trifft Schützen und große Gegner doppelt hart und springt dann weiter.', takt: 2.8, schaden: 17, jagd: 2, spruenge: 2, reich: 9.5, tempo: 14,
      rang: 'Mehr Schaden, ein Sprung mehr', evo: { a: { name: 'Querschläger', text: 'Springt vier Mal öfter weiter.' }, b: { name: 'Bannschild', text: 'Trifft nur ein Ziel, aber hart, und betäubt es lange.', rang: 'Mehr Schaden' } } },
    boden: { name: 'Geweihter Boden', text: 'Entsteht unter dir und bleibt liegen. Locke Gegner hinein.', takt: 5, schaden: 7, radius: 2.1, dauer: 4,
      rang: 'Mehr Schaden, größerer Kreis', evo: { a: { name: 'Weihefeld', text: 'Viel größer und verlangsamt alle darin.' }, b: { name: 'Heilquell', text: 'Kleiner, heilt dich aber, solange du darin stehst.' } } },
    lanze: { name: 'Lichtlanze', text: 'Durchbohrt eine ganze Reihe, bricht Schilde auf und trifft Schildträger doppelt hart.', takt: 3.2, schaden: 20, bricht: 2, laenge: 8, breite: 0.75,
      rang: 'Mehr Schaden, größere Reichweite', evo: { a: { name: 'Himmelsspeer', text: 'Länger, breiter und selbst durch Säulen.' }, b: { name: 'Sonnenbruch', text: 'Explodiert beim ersten Treffer.' } } },
    aura: { name: 'Schutzaura', text: 'Fängt alle Geschosse um dich ab, sobald eines trifft. Hiebe mildert sie nur wenig.', takt: 2.6, schaden: 18, radius: 1.7,
      rang: 'Mehr Schaden, lädt schneller, stößt Gegner stärker zurück', evo: { a: { name: 'Spiegelaura', text: 'Wirft Geschosse auf den Schützen zurück.' }, b: { name: 'Vergeltung', text: 'Nach jedem Block trifft dein nächster Hieb dreifach.' } } }
  };
  const PASSIV = {
    klinge: { name: 'Geschliffene Klinge', text: 'Dein Schwert macht 30 % mehr Schaden.' },
    leben: { name: 'Zähes Herz', text: '20 mehr Leben und sofort 45 Heilung.' },
    sprint: { name: 'Leichter Schritt', text: 'Der Dash lädt eine halbe Sekunde schneller.' }
  };
  G.Zauber = {
    ZAUBER, PASSIV, LISTE: Object.keys(ZAUBER), PLAETZE: 3, HOECHST: 3,
    // Was gegen die Gegner einer Nacht besonders hilft. Mindestens eine Karte passt immer dazu.
    STARK: { schuetzen: ['schildwurf', 'aura'], schilde: ['lanze', 'boden'] },
    // Werte eines Zaubers mit Rang und Evolution
    werte(z) {
      const w = Object.assign({}, ZAUBER[z.id]), r = z.rang - 1; w.schaden *= 1 + 0.35 * r;
      if (z.id === 'schildwurf') { w.spruenge += r; if (z.evo === 'a') w.spruenge += 4; if (z.evo === 'b') { w.spruenge = 0; w.schaden *= 2.4; w.bann = 2.2; } }
      if (z.id === 'boden') { w.radius += 0.25 * r; if (z.evo === 'a') { w.radius += 1.1; w.langsam = 0.5; } if (z.evo === 'b') { w.radius -= 0.3; w.heilt = 3.2; } }
      if (z.id === 'lanze') { w.laenge += r; if (z.evo === 'a') { w.laenge += 4; w.breite = 1.15; w.durchSaeulen = true; } if (z.evo === 'b') w.bruch = 1.9; }
      if (z.id === 'aura') { w.takt -= 0.45 * r; w.stoss = 7 + 2 * r; if (z.evo === 'a') w.spiegel = 40; if (z.evo === 'b') w.vergeltung = 3; }
      return w;
    },
    // Name, Text und Zeichen einer Karte. Kennung: neu:id, rang:id, evo:id:a, passiv:id
    // stand: der Zauber, wie du ihn gerade hast. Der Bannschild springt nicht, seine Verstärkung lautet deshalb anders.
    karte(k, stand) {
      const [art, id, e] = k.split(':'), z = ZAUBER[id];
      if (art === 'neu') return { zeichen: id, art: 'Neuer Zauber', name: z.name, text: z.text };
      if (art === 'rang') return { zeichen: id, art: 'Verstärkung', name: z.name, text: (stand && stand.evo && z.evo[stand.evo].rang || z.rang) + '.' };
      if (art === 'evo') return { zeichen: id, art: 'Evolution: ' + z.name, name: z.evo[e].name, text: z.evo[e].text };
      return { zeichen: id, art: 'Für dich selbst', name: PASSIV[id].name, text: PASSIV[id].text };
    }
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
