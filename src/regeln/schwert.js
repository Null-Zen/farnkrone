// Der Knappe und sein Schwert. Drei Schläge hintereinander, der dritte ist der Abschluss. Nach einem Dash folgt ein Stich.
// Zahlen in Texten müssen zu den Werten passen (Test prüft das).
(function (G) {
  'use strict';
  // tempo: Kacheln je Sekunde. dashs: so viele auf Vorrat, dashTakt: Sekunden, bis einer nachgeladen ist. sicher: unverwundbar ab Beginn des Dashs. schon: unverwundbar nach einem Treffer
  const HELD = { r: 0.34, tempo: 4.9, leben: 100, dashs: 2, dashTakt: 1.2, dashDauer: 0.17, dashTempo: 19, sicher: 0.25, schon: 0.6 };
  // takt: Sekunden bis zum nächsten Schlag, holt: bis er trifft, dauer: ganzer Schwung, reich: Reichweite, halb: halber Winkel, breit: beim Stich die halbe Breite der Bahn, stoss: Rückstoß, vor: Schritt nach vorn aus dem Stand
  const SCHLAG = {
    hieb: { takt: 0.3, holt: 0.08, dauer: 0.24, reich: 2.05, halb: 1.2, schaden: 15, stoss: 2, vor: 0.25 },
    rueck: { takt: 0.3, holt: 0.08, dauer: 0.24, reich: 2.05, halb: 1.2, schaden: 15, stoss: 2, vor: 0.25 },
    schluss: { takt: 0.54, holt: 0.14, dauer: 0.4, reich: 2.5, halb: 1.6, schaden: 32, stoss: 7, vor: 0.45 },
    stich: { takt: 0.32, holt: 0.05, dauer: 0.26, reich: 3.1, breit: 0.5, schaden: 26, stoss: 4, vor: 0.7 }
  };
  // Zwei Waffen und was Jost damit lernen kann. Das gilt in der Geschichte und auf dem Übungsplatz (S.technik). Die Reise kennt nur SCHLAG.
  // schild: so weit nach links und rechts (Bogenmaß) deckt der Schild, während Jost ausholt. Der Zweihänder hat keinen, schlägt dafür härter
  // gang: so schnell geht er, während er schwingt. holt: Sekunden bis zum vollen Ausholen. wurf: so stark schleudern schwere Schläge, prall: Schaden beim Anprall danach
  // stich: nach dem Dash, hart, aber schmal. Wölfe weichen ihm aus (siehe wolf in gegner.js), deshalb holt er etwas länger aus als in SCHLAG. rund: nach dem Dash rundum. wucht: nach dem Ausholen. rempler: reich ist der Abstand, in dem ein Dash Gegner umwirft
  const WAFFEN = {
    schwert: { name: 'Schwert', gang: 0.85, holt: 0.9, schild: 1.2, wurf: 21, prall: 18, schlaege: Object.assign({}, SCHLAG, {
      stich: { takt: 0.34, holt: 0.1, dauer: 0.3, reich: 3.1, breit: 0.5, schaden: 68, stoss: 4, vor: 0.7 },
      rund: { takt: 0.46, holt: 0.07, dauer: 0.36, reich: 2.4, halb: Math.PI, schaden: 40, stoss: 6, vor: 0 },
      wucht: { takt: 0.6, holt: 0.07, dauer: 0.42, reich: 2.9, halb: 1.7, schaden: 84, stoss: 9, vor: 0.6 },
      rempler: { reich: 0.3, schaden: 8, stoss: 16 } }) },
    zwei: { name: 'Zweihänder', gang: 0.62, holt: 1.2, wurf: 25, prall: 28, schlaege: {
      hieb: { takt: 0.5, holt: 0.15, dauer: 0.42, reich: 2.6, halb: 1.35, schaden: 22, stoss: 4, vor: 0.35 },
      rueck: { takt: 0.5, holt: 0.15, dauer: 0.42, reich: 2.6, halb: 1.35, schaden: 22, stoss: 4, vor: 0.35 },
      schluss: { takt: 0.84, holt: 0.25, dauer: 0.62, reich: 3.05, halb: 1.6, schaden: 48, stoss: 9, vor: 0.6 },
      stich: { takt: 0.56, holt: 0.14, dauer: 0.42, reich: 3.7, breit: 0.5, schaden: 90, stoss: 6, vor: 0.8 },
      rund: { takt: 0.7, holt: 0.12, dauer: 0.5, reich: 3, halb: Math.PI, schaden: 44, stoss: 8, vor: 0 },
      wucht: { takt: 0.9, holt: 0.1, dauer: 0.56, reich: 3.6, halb: 1.9, schaden: 130, stoss: 12, vor: 0.8 },
      rempler: { reich: 0.5, schaden: 14, stoss: 19 } } }
  };
  // Ausholen: still: so lange steht er, bis es beginnt. mindest: ab diesem Anteil wird es ein Wuchthieb. haelt: so viele Sekunden trägt er ihn im Laufen mit sich, wenn er voll geladen ist, sonst entsprechend kürzer
  // schwach: Anteil von Schaden, den ein Wuchthieb ohne Ausholen hätte. benommen: nach einem Anprall, auch am Schild, liegt: nach einem Rempler
  // SCHWER bricht Angriffe ab und schlägt Schilde zur Seite
  const TECHNIK = { still: 0.1, mindest: 0.4, haelt: 1.5, schwach: 0.25, benommen: 1.5, liegt: 1.1, SCHWER: ['schluss', 'stich', 'rund', 'wucht', 'rempler'], WEIT: ['schluss', 'rund', 'wucht', 'rempler'] };
  // Schmiedekunst: verändert, wie sich das Schwert führt. Jede gibt es einmal
  const KUNST = {
    langklinge: { name: 'Langklinge', text: 'Hiebe und Abschluss reichen <b>einen halben Schritt</b> weiter.' },
    zweitakt: { name: 'Zweitakt', text: 'Der Abschluss kommt schon nach <b>einem Hieb</b> statt nach zweien.' },
    wirbel: { name: 'Wirbelhieb', text: 'Dein Abschluss trifft <b>rundum</b> statt nur nach vorn.' },
    lanzenstich: { name: 'Lanzenstich', text: 'Der Stich nach einem Dash reicht <b>zwei Schritte</b> weiter und macht <b>doppelten</b> Schaden.' },
    klingenwelle: { name: 'Klingenwelle', text: 'Jeder Hieb schickt eine Welle <b>fünf Schritte</b> weit. Sie macht <b>10</b> Schaden.' }
  };
  G.Schwert = {
    HELD, SCHLAG, WAFFEN, TECHNIK, KUNST, FENSTER: 0.9, NACH: 0.32,   // FENSTER: so lange hält die Folge ohne Schlag, NACH: so lange nach dem Dash wird der nächste Schlag ein Stich
    WERTE: { langklinge: 0.5, lanzeWeit: 2, lanzeHart: 2, welle: 10, welleWeit: 5 },
    waffe: S => S.technik ? WAFFEN[S.technik.waffe] : WAFFEN.schwert,
    // Werte eines Schlags mit allem, was Waffe, Technik und Schmiedekunst daran ändern
    werte(S, art) { const T = S.technik, Q = T && WAFFEN[T.waffe], A = Object.assign({}, (T ? Q.schlaege : SCHLAG)[art]), k = S.kunst, W = G.Schwert.WERTE;
      if (T && art === 'wucht') A.schaden = Math.round(A.schaden * (TECHNIK.schwach + (1 - TECHNIK.schwach) * S.held.wucht)); if (T && T.stossen && TECHNIK.WEIT.includes(art)) { A.stoss = Math.max(A.stoss, Q.wurf); A.prall = Q.prall; }
      if (art !== 'stich' && k.includes('langklinge')) A.reich += W.langklinge; if (art === 'schluss' && k.includes('wirbel')) A.halb = Math.PI; if (art === 'stich' && k.includes('lanzenstich')) { A.reich += W.lanzeWeit; A.schaden *= W.lanzeHart; } return A;
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
