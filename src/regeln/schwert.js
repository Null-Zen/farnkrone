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
  // Schmiedekunst: verändert, wie sich das Schwert führt. Jede gibt es einmal
  const KUNST = {
    langklinge: { name: 'Langklinge', text: 'Hiebe und Abschluss reichen <b>einen halben Schritt</b> weiter.' },
    zweitakt: { name: 'Zweitakt', text: 'Der Abschluss kommt schon nach <b>einem Hieb</b> statt nach zweien.' },
    wirbel: { name: 'Wirbelhieb', text: 'Dein Abschluss trifft <b>rundum</b> statt nur nach vorn.' },
    lanzenstich: { name: 'Lanzenstich', text: 'Der Stich nach einem Dash reicht <b>zwei Schritte</b> weiter und macht <b>doppelten</b> Schaden.' },
    klingenwelle: { name: 'Klingenwelle', text: 'Jeder Hieb schickt eine Welle <b>fünf Schritte</b> weit. Sie macht <b>10</b> Schaden.' }
  };
  G.Schwert = {
    HELD, SCHLAG, KUNST, FENSTER: 0.9, NACH: 0.32,   // FENSTER: so lange hält die Folge ohne Schlag, NACH: so lange nach dem Dash wird der nächste Schlag ein Stich
    WERTE: { langklinge: 0.5, lanzeWeit: 2, lanzeHart: 2, welle: 10, welleWeit: 5 },
    // Werte eines Schlags mit allem, was die Schmiedekunst daran ändert
    werte(S, art) { const A = Object.assign({}, SCHLAG[art]), k = S.kunst, W = G.Schwert.WERTE; if (art !== 'stich' && k.includes('langklinge')) A.reich += W.langklinge; if (art === 'schluss' && k.includes('wirbel')) A.halb = Math.PI; if (art === 'stich' && k.includes('lanzenstich')) { A.reich += W.lanzeWeit; A.schaden *= W.lanzeHart; } return A; }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
