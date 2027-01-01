// Die Leute des Königslands und ihre Gunst. Wer dem Knappen begegnet, bietet drei Gaben an, eine darf er nehmen.
// Vier Plätze: Hieb, Abschluss, Dash und Ruf. Jeder fasst eine Gabe, eine neue ersetzt die alte. Alles andere wirkt nebenher.
(function (G) {
  'use strict';
  const { zahl, waehle } = G.Zufall;
  const LEUTE = {
    brand: { name: 'Meister Brand', amt: 'Der Schmied', farbe: 'ff8a3c', kern: 'Glut', regel: 'Glut brennt drei Sekunden lang.',
      erst: 'Die Farnkrone soll über die Grenzbrücke? Dann gib dein Schwert her, Junges. So kommst du keine Meile weit.', gruss: ['Heiß genug ist es. Schlag zu, bevor es abkühlt.', 'Eisen vergisst nichts. Der Zöllner wird es auch nicht.', 'Ein stumpfes Schwert ist nur ein teurer Knüppel.', 'Hörst du es zischen? So klingt gute Arbeit.'] },
    wilda: { name: 'Wilda', amt: 'Die Falknerin', farbe: '9be564', kern: 'Jagd', regel: 'Kritische Treffer machen dreifachen Schaden.',
      erst: 'Du trampelst durch den Wald wie ein Ochse, Knappe. Bleib stehen, ich zeig dir, wie man jagt.', gruss: ['Such die Stelle, an der es wehtut. Dann triff sie.', 'Mein Falke mag dich. Das kommt selten vor.', 'Wölfe springen geradeaus. Du nicht, wenn du klug bist.', 'Wer zuerst zuschlägt, schlägt oft auch zuletzt.'] },
    ava: { name: 'Ava', amt: 'Die Müllerin', farbe: '7fd4ff', kern: 'Wind', regel: 'Wer fortgestoßen gegen etwas prallt, nimmt Schaden.',
      erst: 'Eine Krone aus Farn, und die trägst ausgerechnet du? Na komm, der Wind weht heute in deine Richtung.', gruss: ['Stell dich nie gegen den Wind. Lass andere dagegenstehen.', 'Der Müller schläft, die Mühle nicht. Nimm, was du brauchst.', 'Ein Heuballen im Rücken tut mehr weh, als man denkt.', 'Leichte Füße, Knappe. Der Rest kommt von allein.'] },
    odo: { name: 'Bruder Odo', amt: 'Der Glöckner', farbe: 'd6a2ff', kern: 'Klang', regel: 'Nachklang trifft eine Sekunde später noch einmal.',
      erst: 'Ich habe die Glocken geläutet, als du aufgebrochen bist. Hast du sie gehört? Nein? Dann noch einmal, näher.', gruss: ['Geduld. Der zweite Schlag ist immer der lautere.', 'Dornfels hört auf keinen König. Auf eine Glocke vielleicht.', 'Hab keine Angst, mein Kind. Hab eine Glocke.', 'Wer lange nachklingt, muss nicht schreien.'] }
  };
  const PLATZ = { hieb: 'Hieb', schluss: 'Abschluss', dash: 'Dash', ruf: 'Ruf', neben: 'Nebenher' };
  // Rang: schlicht, edel, königlich. Ein Bündnis braucht Gaben von zwei Leuten
  const RANG = [{ name: 'Schlicht', farbe: 'c5d0ea' }, { name: 'Edel', farbe: '6fb4ff' }, { name: 'Königlich', farbe: 'ffc845' }, { name: 'Bündnis', farbe: 'ff7ab0' }];
  // w: Wert je Rang. Ohne w ist die Wirkung immer gleich. text: # steht für den Wert. braucht: eine davon muss da sein
  const GABEN = {
    glutklinge: { von: 'brand', platz: 'hieb', name: 'Glühende Klinge', w: [36, 48, 60], text: 'Hiebe legen Glut: # Schaden in drei Sekunden.' },
    funkenschlag: { von: 'brand', platz: 'schluss', name: 'Funkenschlag', w: [26, 35, 44], text: 'Der Abschluss sprengt Funken um das Ziel: # Schaden im Umkreis.' },
    feuerspur: { von: 'brand', platz: 'dash', name: 'Feuerspur', w: [32, 43, 54], text: 'Dein Dash hinterlässt zwei Sekunden lang Flammen: # Schaden je Sekunde.' },
    esse: { von: 'brand', platz: 'ruf', name: 'Die Esse', w: [70, 92, 114], text: 'Fünf Sekunden lang brennt ein Feuerring um dich: # Schaden je Sekunde.' },
    weissglut: { von: 'brand', platz: 'neben', name: 'Weißglut', w: [44, 59, 74], braucht: ['glutklinge'], text: 'Fällt ein Gegner mit Glut, explodiert er: # Schaden im Umkreis.' },
    haertung: { von: 'brand', platz: 'neben', name: 'Gehärtet', text: 'Der erste Treffer auf jedem Kampfplatz schadet dir nicht.' },
    adlerauge: { von: 'wilda', platz: 'hieb', name: 'Falkenauge', w: [14, 19, 24], text: 'Hiebe sind mit # % Chance kritisch.', erzaehlt: 'Jeder dritte Treffer hintereinander auf denselben Gegner macht *doppelten Schaden*.' },
    faehrte: { von: 'wilda', platz: 'schluss', name: 'Fährte', w: [30, 40, 50], text: 'Der Abschluss markiert alle, die er trifft. Der nächste Treffer macht # Schaden mehr.', erzaehlt: 'Dein Abschluss markiert alle, die er trifft. Der *nächste Treffer* macht # Schaden mehr.' },
    falkenstoss: { von: 'wilda', platz: 'dash', name: 'Falkenstoß', w: [30, 40, 50], text: 'Nach jedem Dash stößt dein Falke auf den nächsten Gegner: # Schaden.', erzaehlt: 'Nach *jedem Dash* stößt Wildas Falke auf den nächsten Gegner: # Schaden.' },
    schwarm: { von: 'wilda', platz: 'ruf', name: 'Der ganze Schwarm', w: [50, 66, 82], text: 'Zehn Falken stürzen nacheinander auf die Gegner: je # Schaden.' },
    jagdfieber: { von: 'wilda', platz: 'neben', name: 'Jagdfieber', text: 'Jeder besiegte Gegner lädt sofort einen Dash nach.' },
    erstschlag: { von: 'wilda', platz: 'neben', name: 'Aus dem Hinterhalt', w: [22, 30, 38], text: 'Der erste Treffer auf einen unverletzten Gegner macht # Schaden mehr.' },
    rueckenwind: { von: 'ava', platz: 'hieb', name: 'Rückenwind', w: [16, 22, 28], text: 'Hiebe stoßen kräftig fort. Wer gegen etwas prallt, nimmt # Schaden.' },
    boee: { von: 'ava', platz: 'schluss', name: 'Böe', w: [28, 38, 48], text: 'Der Abschluss schickt eine Böe durch alle hindurch: # Schaden, und sie stößt fort.' },
    windsprung: { von: 'ava', platz: 'dash', name: 'Windsprung', w: [30, 40, 50], text: 'Am Ende des Dashs bläst ein Windstoß alle fort, auch Geschosse: # Schaden.' },
    muehlsturm: { von: 'ava', platz: 'ruf', name: 'Mühlsturm', w: [55, 73, 91], text: 'Vier Sekunden lang zieht ein Wirbel alle zu sich: # Schaden je Sekunde.' },
    fluegel: { von: 'ava', platz: 'neben', name: 'Mühlenflügel', text: 'Du hast einen Dash mehr.' },
    prallschlag: { von: 'ava', platz: 'neben', name: 'Harter Anprall', braucht: ['rueckenwind', 'boee', 'windsprung'], text: 'Wer fortgestoßen gegen etwas prallt, ist anderthalb Sekunden benommen.' },
    nachklang: { von: 'odo', platz: 'hieb', name: 'Nachklang', w: [32, 43, 54], text: 'Eine Sekunde nach dem Hieb erklingt er noch einmal: # Schaden.' },
    glockenschlag: { von: 'odo', platz: 'schluss', name: 'Glockenschlag', w: [22, 30, 38], text: 'Der Abschluss sendet einen weiten Klangring um dich: # Schaden.' },
    droehnen: { von: 'odo', platz: 'dash', name: 'Dröhnen', w: [28, 38, 48], text: 'Wo dein Dash beginnt, fällt eine Glocke: # Schaden, und kleine Gegner sind kurz benommen.' },
    gelaeut: { von: 'odo', platz: 'ruf', name: 'Sturmläuten', w: [90, 120, 150], text: 'Alle Gegner nehmen # Schaden und sind drei Sekunden benommen. Große nur eine.' },
    andacht: { von: 'odo', platz: 'neben', name: 'Morgenandacht', w: [5, 7, 9], text: 'An jedem neuen Ort heilst du dich um #.' },
    schutzengel: { von: 'odo', platz: 'neben', name: 'Schutzengel', w: [35, 50, 65], text: 'Einmal je Reise fällst du nicht, sondern stehst mit # Leben wieder auf.' },
    funkenflug: { bund: ['brand', 'ava'], platz: 'neben', name: 'Funkenflug', braucht: ['rueckenwind', 'boee', 'windsprung', 'muehlsturm'], text: 'Dein Wind trägt Glut: Wen er trifft, der brennt für 45 Schaden.' },
    beutezug: { bund: ['brand', 'wilda'], platz: 'neben', name: 'Glühende Fährte', text: 'Treffer auf Gegner mit Glut sind mit 20 % Chance kritisch.' },
    schmiedeglocke: { bund: ['brand', 'odo'], platz: 'neben', name: 'Schmiedeglocke', braucht: ['nachklang'], text: 'Nachklang trifft auch alle dicht daneben.' },
    aufwind: { bund: ['wilda', 'ava'], platz: 'neben', name: 'Aufwind', braucht: ['falkenstoss', 'schwarm'], text: 'Jeder Falke stößt zweimal zu.' },
    weckruf: { bund: ['wilda', 'odo'], platz: 'neben', name: 'Weckruf', braucht: ['nachklang'], text: 'Nachklang ist immer kritisch.' },
    kirchweih: { bund: ['ava', 'odo'], platz: 'neben', name: 'Kirchweih', text: 'Benommene Gegner lassen beim Fallen immer eine Münze und manchmal ein Herz fallen.' }
  };
  // Glücksfunde der Geschichte: Das Land legt sie hin, Quendel scharrt sie frei. Sie halten bis zum Ende des Abschnitts und sind schwächer als Gaben. Zahlen in Texten müssen zu den Werten passen (Test prüft das). *So* wird das Wichtigste hervorgehoben
  const FUNDWERT = { feder: 22, kaefer: 8, kaeferStoss: 13, stein: 30, wabe: 15, klee: 35 };
  const FUNDE = {
    ahorn: { name: 'Ahornflügel', text: 'Du hast *einen Dash mehr*.' },
    zahn: { name: 'Wolfszahn', text: 'Jeder besiegte Gegner *lädt einen Dash* nach.' },
    nuss: { name: 'Harte Nuss', text: 'Der erste Treffer in jedem Kampf *schadet dir nicht*.' },
    feder: { name: 'Häherfeder', text: 'Dein Treffer auf unverletzte Gegner macht *22 Schaden mehr*.' },
    kaefer: { name: 'Hirschkäfer', text: 'Dein Abschluss stößt weit fort. Wer anprallt, nimmt 8 Schaden und ist *benommen*.' },
    stein: { name: 'Feuerstein', text: 'Fällt ein Gegner durch den Abschluss: *30 Schaden* ringsum.' },
    wabe: { name: 'Honigwabe', text: 'Jeder gewonnene Kampf heilt dich um *15 Leben mehr*.' },
    klee: { name: 'Glücksklee', text: 'Fällst du, stehst du einmal mit *35 Leben* wieder auf.' }
  };
  const fund = (S, id) => S.funde.includes(id);
  const STUFE = 0.3, HOECHST = 4;   // je Stufe so viel mehr vom Grundwert
  const hat = (S, id) => !!S.gaben[id], von = (S, wer) => Object.keys(S.gaben).filter(id => GABEN[id].von === wer);
  // Wert einer Gabe bei Rang r und Stufe s
  const rechne = (id, r, s) => GABEN[id].w ? Math.round(GABEN[id].w[r] * (1 + STUFE * (s - 1))) : 0;
  const wert = (S, id) => { const g = S.gaben[id]; return g ? rechne(id, g.r, g.s) : 0; };
  const imPlatz = (S, platz) => Object.keys(S.gaben).find(id => GABEN[id].platz === platz && platz !== 'neben');
  const offen = (S, id) => { const g = GABEN[id]; return !hat(S, id) && (!g.braucht || g.braucht.some(q => hat(S, q))) && (!g.bund || g.bund.every(w => von(S, w).length)) && !(id === 'schutzengel' && S.engel); };
  // edel: die Chancen auf hohe Ränge sind besser (nach dem Zöllner und bei Hauptleuten)
  const rang = (S, edel) => { const w = zahl(S); return edel ? w < 0.25 ? 0 : w < 0.72 ? 1 : 2 : w < 0.62 ? 0 : w < 0.9 ? 1 : 2; };
  G.Gunst = {
    LEUTE, PLATZ, RANG, GABEN, FUNDE, FUNDWERT, fund, STUFE, HOECHST, hat, wert, rechne, imPlatz, von, offen,
    // Drei Gaben von wer. Solange Hieb, Abschluss oder Dash leer sind, ist mindestens eine dafür dabei
    ziehen(S, wer, edel) {
      const aus = [], l = Object.keys(GABEN).filter(id => GABEN[id].von === wer && offen(S, id)), nimm = m => { const f = m.filter(id => !aus.some(k => k.id === id)); if (f.length && aus.length < 3) { const id = waehle(S, f); aus.push({ id, r: GABEN[id].w ? rang(S, edel) : 1 }); } };
      nimm(l.filter(id => ['hieb', 'schluss', 'dash'].includes(GABEN[id].platz) && !imPlatz(S, GABEN[id].platz)));
      const bund = Object.keys(GABEN).filter(id => GABEN[id].bund && GABEN[id].bund.includes(wer) && offen(S, id)); if (bund.length && zahl(S) < 0.4) aus.push({ id: waehle(S, bund), r: 3 });
      while (aus.length < 3 && l.some(id => !aus.some(k => k.id === id))) nimm(l);
      // Gibt es zu wenig Neues, wird Vorhandenes eine Stufe besser
      for (const id of von(S, wer)) if (aus.length < 3 && GABEN[id].w && S.gaben[id].s < HOECHST) aus.push({ id, r: S.gaben[id].r, stufe: S.gaben[id].s + 1 });
      for (let i = aus.length - 1; i > 0; i--) { const j = Math.floor(zahl(S) * (i + 1)); [aus[i], aus[j]] = [aus[j], aus[i]]; } return aus;
    },
    // Honigbrot: bis zu drei Gaben, die eine Stufe steigen können
    brot(S) { const l = Object.keys(S.gaben).filter(id => GABEN[id].w && S.gaben[id].s < HOECHST), aus = []; while (l.length && aus.length < 3) { const id = l.splice(Math.floor(zahl(S) * l.length), 1)[0]; aus.push({ id, r: S.gaben[id].r, stufe: S.gaben[id].s + 1 }); } return aus; },
    nehmen(S, k) { const g = GABEN[k.id]; if (k.stufe) { S.gaben[k.id].s = k.stufe; return; } const alt = imPlatz(S, g.platz); if (alt) delete S.gaben[alt]; S.gaben[k.id] = { r: k.r, s: 1 }; },
    // So steht sie in der Geschichte da, ohne Ränge und Stufen
    erzaehlt: k => GABEN[k.id].erzaehlt.replace(/\*(.+?)\*/g, '<b>$1</b>').replace('#', `<b>${rechne(k.id, k.r, 1)}</b>`),
    // Text mit eingesetztem Wert. Bei einer höheren Stufe stehen beide Werte da
    text(k) { const s = k.stufe || k.s || 1, neu = rechne(k.id, k.r, s); return GABEN[k.id].text.replace('#', k.stufe ? `<s>${rechne(k.id, k.r, s - 1)}</s> <b>${neu}</b>` : `<b>${neu}</b>`); }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
