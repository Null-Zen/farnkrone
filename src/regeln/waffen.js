// Waffen und Gaben. Die Waffe steht für die ganze Reise fest, Gaben sind alle Karten, die kein Zauber sind.
// Jede Gabe hat genau eine Wirkung, und die steht in ihrem Text. Zahlen in Texten müssen zu den Werten passen (Test prüft das).
(function (G) {
  'use strict';
  // takt: Sekunden je Schlag, holt: Ausholen bis zum Treffer, dauer: ganzer Schwung, lauf: Tempo beim Ausholen, stoss: Rückstoß
  // Schwert: Bogen um dich (reich, halb = halber Winkel). Hammer: Kreis vor dir (weit = Abstand, radius), um = so lange liegen Getroffene
  const WAFFEN = {
    schwert: { name: 'Schwert', takt: 0.52, holt: 0.1, dauer: 0.3, lauf: 1, reich: 2, halb: 1.25, schaden: 14, stoss: 2.2,
      kurz: 'Schnell und breit. Du bleibst immer in Bewegung.',
      text: 'Trifft alles in einem breiten Bogen, ohne dich zu bremsen. An der Rinde der Wurzelwichte prallt es vorn ab, also lauf um sie herum.' },
    hammer: { name: 'Kriegshammer', takt: 1.45, holt: 0.42, dauer: 0.8, lauf: 0.5, reich: 2.25, weit: 1.15, radius: 1.45, schaden: 36, stoss: 7, um: 0.6, durch: true,
      kurz: 'Langsam und wuchtig. Du wartest auf den Moment.',
      text: 'Wirft kleinere Gegner um, unterbricht so ihre Angriffe und schlägt durch jede Rinde. Beim Ausholen läufst du halb so schnell.' }
  };
  // art: waffe (wirkt über deine Waffe) | frei. fuer: nur mit dieser Waffe. hoechst: so oft gibt es die Karte
  const GABEN = {
    kraft: { art: 'waffe', hoechst: 3, name: 'Geweihte Waffe', text: 'Deine Waffe macht 35 % mehr Schaden.' },
    nachhall: { art: 'waffe', hoechst: 1, name: 'Nachhall', text: 'Jeder dritte Schlag löst eine Druckwelle aus. Sie trifft alle im weiten Kreis um dich so hart wie deine Waffe.' },
    segen: { art: 'waffe', hoechst: 1, name: 'Letzter Segen', text: 'Besiegst du einen Gegner mit der Waffe, heilst du dich um 2.' },
    tanz: { art: 'waffe', fuer: 'schwert', hoechst: 1, name: 'Klingentanz', text: 'Solange du läufst, schlägst du 30 % schneller zu.' },
    parade: { art: 'waffe', fuer: 'schwert', hoechst: 1, name: 'Parade', text: 'Fliegt ein Geschoss auf dich zu, schlägst du es aus der Luft, höchstens zweimal je Sekunde.' },
    wirbel: { art: 'waffe', fuer: 'schwert', hoechst: 1, name: 'Wirbelhieb', text: 'Dein Schwert trifft rundum statt nur nach vorn, und einen halben Schritt weiter.' },
    beben: { art: 'waffe', fuer: 'hammer', hoechst: 1, name: 'Beben', text: 'Jeder Schlag schickt eine Welle fünf Schritte weit nach vorn. Sie trifft so hart wie der Schlag und wirft ebenfalls um.' },
    anlauf: { art: 'waffe', fuer: 'hammer', hoechst: 1, name: 'Mit Anlauf', text: 'Dein nächster Schlag nach einem Dash trifft doppelt so hart.' },
    kegel: { art: 'waffe', fuer: 'hammer', hoechst: 1, name: 'Dominostein', text: 'Umgeworfene Gegner fliegen weiter und reißen andere mit um. Die trifft es genauso hart.' },
    leben: { art: 'frei', hoechst: 3, name: 'Zähes Herz', text: '20 mehr Leben und sofort 45 Heilung.' },
    sprint: { art: 'frei', hoechst: 2, name: 'Leichter Schritt', text: 'Der Dash lädt eine Sekunde schneller.' },
    licht: { art: 'frei', hoechst: 1, name: 'Lichtschritt', text: 'Dein Dash verletzt jeden Gegner schwer, durch den du hindurchrennst.' },
    atem: { art: 'frei', hoechst: 1, name: 'Zweiter Atem', text: 'Einmal je Reise stehst du mit 40 Leben wieder auf, statt zu fallen.' }
  };
  G.Waffen = {
    WAFFEN, GABEN, LISTE: Object.keys(WAFFEN),
    DABEI: ['schwert'],   // Waffen, die es im Spiel schon gibt. Der Hammer ist fertig und wartet auf das zweite Level
    WERTE: { kraft: 0.35, segen: 2, tanz: 1.3, beben: 1, bebenWeit: 5, anlauf: 2, kegel: 1, nachhall: 3, nachhallWeit: 2.5, bebenBreit: 0.8, kegelStoss: 12, licht: 42, atem: 40, leben: 20, heilt: 45, sprint: 1, wirbelWeit: 0.5, paradePause: 0.5 },
    hat: (S, id) => S.gaben[id] || 0,
    // Was diese Waffe an Gaben noch bekommen kann
    offen: (S, art) => Object.keys(GABEN).filter(id => GABEN[id].art === art && (!GABEN[id].fuer || GABEN[id].fuer === S.waffe) && (S.gaben[id] || 0) < GABEN[id].hoechst)
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
