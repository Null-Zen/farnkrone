// Die Geschichte: welche Orte aufeinander folgen, was dort geschieht, wer was sagt. Gekämpft wird nach den Regeln in kampf.js.
// Der Prolog hat seine eigene Datei (prolog.js), die Menschen ab der Linde auch (begegnungen.js).
// S.g merkt sich alles, was bleibt: { ort, ruhig, saaten, gesehen, verloren, sinkt, kirsche, knoepfe, offen, feuer, still, rueck, reste, tag, tragen, fragen }
// reste: welche Krüge und Fässer an gewonnenen Orten noch stehen. tag: 1 = der Weg zur Linde, 2 = alles danach bis zu Hasso. tragen: wie viele Gaben Jost tragen darf. fragen: wie viele Fragen er wem gestellt hat
(function (G) {
  'use strict';
  const { zahl, zwischen, waehle } = G.Zufall, R = G.Raum, Lv = G.Level, Gu = G.Gunst, Be = G.Begegnungen, Pg = G.Prolog, DT = 1 / 60;
  // Erster Abschnitt. nr: wie stark die Gegner sind. fest: Ort der Geschichte, sieht immer gleich aus. Ohne fest wird der Platz gewürfelt.
  // zurueck: nur wo Umkehren einen Sinn hat. Sonst schließt sich der Weg hinter Jost, niemand läuft durch leere Orte
  // wellen: je Welle eine Auswahl, Großbuchstabe = Hauptmann. atem: Holz rutscht, wenn der Hirsch atmet. geheim: welcher Weg erst gefunden werden muss
  const ORTE = {
    // Prolog. Hier steht Jost nie vor der Wahl, es geht von selbst weiter. Die drei Orte in Schulterau haben dieselbe Zahl, sonst sähen sie verschieden aus
    farn: { fest: 'farn', art: 'ruhig', weiter: ['schulterau'], unter: 'Ein Morgen wie jeder andere' },
    schulterau: { fest: 'schulterau', art: 'ruhig', nr: 1, weiter: ['abend'], unter: 'Ein Dorf auf der Schulter eines schlafenden Hirsches' },
    abend: { fest: 'abend', art: 'kampf', nr: 1, weiter: ['wurzel'], wellen: [['ww'], ['wwww'], ['wwwww']], unter: 'Alle tanzen. Noch.' },
    wurzel: { fest: 'wurzel', art: 'ruhig', nr: 1, weiter: ['fuss'], unter: 'In derselben Nacht' },
    // Kapitel 1, erster Tag
    fuss: { fest: 'fuss', art: 'ruhig', weiter: ['wald1'] },
    wald1: { art: 'kampf', nr: 1, weiter: ['hang'], fund: true, wellen: [['ww'], ['www'], ['wwww', 'wwws']] },
    hang: { fest: 'hang', art: 'kampf', nr: 3, weiter: ['wald2', 'lichtung'], geheim: 1, fund: true, atem: true, wellen: [['wws', 'wwww'], ['ssw', 'sww'], ['sssw', 'wwwss']], unter: 'Wenn der Hirsch atmet, kommt das Holz' },
    lichtung: { fest: 'lichtung', art: 'ruhig', weiter: [], zurueck: 'hang' },
    wald2: { art: 'kampf', nr: 4, weiter: ['steg'], fund: true, wellen: [['sss', 'ssww'], ['wwwws', 'swwws'], ['ssssw', 'wwwwss']] },
    steg: { fest: 'steg', art: 'ruhig', weiter: ['wald3'] },
    wald3: { art: 'kampf', nr: 6, weiter: ['kamm'], fund: true, wellen: [['ssbww', 'wwwbs'], ['ssswwb', 'wwwwsb'], ['ssssbww', 'sswwwbb']] },
    kamm: { fest: 'kamm', art: 'kampf', nr: 9, weiter: ['linde'], atem: true, wellen: [['ssww', 'sswb'], ['wwwwsbs', 'ssswbb'], ['ssswwbS', 'sswwwbS']], unter: 'Der letzte steile Platz' },
    linde: { fest: 'linde', art: 'ruhig', weiter: [], tueren: 3, unter: 'Hierher trägt das Moos, wer sich verläuft' },
    // Zweiter Abschnitt. Die Linde ist die Mitte, von dort führen drei Wege. Gewonnene Waldplätze werden übersprungen
    pirsch: { name: 'Der Federpfad', art: 'kampf', nr: 6, weiter: ['hochsitz'], fund: true, wellen: [['wwww', 'wwws'], ['wwwwb', 'swwwb'], ['wwwwwb', 'wwwwbb']] },
    hochsitz: { fest: 'hochsitz', art: 'kampf', nr: 7, weiter: [], zurueck: 'linde', rede: 'dieb', wellen: [['wwwb', 'wwwwb'], ['wwwbb', 'swwbb'], ['wwwwbB', 'wwwsbB']], unter: 'Gebaut aus lauter abgeworfenen Zweigen' },
    senke: { name: 'Die Bachsenke', art: 'kampf', nr: 6, weiter: ['ohrenbach'], fund: true, wellen: [['wwww', 'ssww'], ['ssswb', 'swwwb'], ['sssswb', 'wwwwss']] },
    ohrenbach: { fest: 'ohrenbach', art: 'ruhig', weiter: ['gesa'], zurueck: 'linde', unter: 'Hier verschwindet ein ganzer Bach' },
    gesa: { fest: 'gesa', art: 'ruhig', weiter: [], zurueck: 'linde', unter: 'Das Haus steht schief, und das hat einen Grund' },
    koehler1: { fest: 'koehler1', art: 'kampf', nr: 8, weiter: ['koehler2', 'quelle'], fund: true, wellen: [['ssbb', 'sssb'], ['ssszb', 'sswbb'], ['ssssbB', 'sszbbS']], unter: 'Die Meiler rauchen, und in den Bäumen hängen Netze' },
    quelle: { fest: 'quelle', art: 'ruhig', weiter: [], zurueck: 'koehler1' },
    koehler2: { fest: 'koehler2', art: 'kampf', nr: 7, weiter: [], zurueck: 'linde', rede: 'hasso', wellen: [['!']], unter: 'Überall Seile' }
  };
  const ZWEITER = ['pirsch', 'hochsitz', 'senke', 'koehler1', 'koehler2'];
  // Wohin die drei Wege der Linde führen: oben Wilda, in der Mitte die Köhler, unten Ohrenbach und Gesa. null: zugewachsen
  const bereit = g => !!g.ruhig.hochsitz && g.tragen > 0 && !!g.gesehen.wachlied;
  const LINDENWEGE = [g => !g.ruhig.pirsch ? 'pirsch' : g.tragen < 2 ? 'hochsitz' : null, g => !bereit(g) ? null : !g.ruhig.koehler1 ? 'koehler1' : g.tragen < 2 ? 'koehler2' : null, g => !g.ruhig.senke ? 'senke' : 'ohrenbach'], HERVON = { pirsch: 0, hochsitz: 0, koehler1: 1, koehler2: 1, senke: 2, ohrenbach: 2, gesa: 2 };
  const ANFANG = 'farn', PROLOG = ['abend'], LAGER = 'linde', ABSCHNITT = ['wald1', 'hang', 'wald2', 'wald3', 'kamm'];
  // heilt: nach jedem gewonnenen Kampf. kirsche: mehr Leben für immer. atem: Sekunden zwischen zwei Atemzügen
  const WERTE = { heilt: 25, kirsche: 25, atem: 8.5, stamm: 18, stammHart: 45, stammTempo: 7.5, stammLang: 1.35, stammWarnt: 1.15, still: 14 };
  // Wer spricht: jost über seinem Kopf, dornfels nur als Erinnerung am Himmel, lied singt Jost. Ist Dornfels da, hat er eine Blase wie alle. Jeder Satz nennt beim Namen, wen oder was er meint. Pflichtszenen höchstens zwei Sätze am Stück
  const SZENEN = Object.assign({
    erinnert: [['dornfels', 'Bring das Kalb zum König, Jost. Halte nicht an. Frag nicht.']],
    kommst: [['jost', 'Kommst du?']], wohl: [['jost', 'Das heißt dann wohl nein.']],
    ohne: [['jost', 'Nicht ohne dich.']],
    knopf: [['jost', 'He. Das war mein Knopf.']], halt: [['jost', 'Ach, jetzt kannst du laufen.']],
    was: [['jost', 'Was hast du da?']],
    name: [['jost', 'Du riechst nach Thymian, wenn du Angst hast.'], ['jost', 'Quendel. So heißt das bei uns zu Hause.']],
    spur: [['jost', 'Quendel, hör auf zu schnüffeln. Wir müssen weiter.'], ['jost', 'Du hast ja Kirschsaft am Maul. Was wächst denn hinter dem Farn?']], pfad: [['jost', 'Ein Pfad. Davon hat Ritter Dornfels nichts gesagt.']],
    kirschen: [['jost', 'Kirschen. Um diese Jahreszeit.']], busch: [['jost', 'Nur eine Kirsche. Danke trotzdem, Quendel.']], kirsche: [['jost', 'Halte nicht an, hat Dornfels gesagt.'], ['jost', 'Wir halten ja nicht an. Wir essen.']],
    nach: [['jost', 'Machst du mir etwa nach, wie ich gehe?'], ['jost', 'So geht das nicht. Du hast gar kein Schwert.']],
    steg: [['jost', 'Bleib nicht stehen. Nicht mitten auf der Brücke.']], schlaf: [['jost', 'Quendel schläft. Im Stehen.']], wach: [['jost', 'Guten Morgen.']],
    strolche: [['jost', 'Das waren keine Räuber. Die haben nur dich angesehen, Quendel.']], baum: [['jost', 'Da vorne steht ein Baum. Ein sehr alter.']],
    hohl: [['jost', 'Der Baum ist hohl. Aber trocken.']], laub: [['jost', 'Wo sind wir hier?'], ['jost', 'Und wieso hab ich Laub im Haar?']],
    tasche: [['jost', 'Wollsocken. Eine Dose Tee. Und ein Hirsch aus Holz, glaub ich.'], ['jost', 'Ritter Dornfels schnitzt wirklich schlecht.']], eimer: [['jost', 'Quendel, der Eimer hat keinen Boden. Da ist nichts drin.'], ['jost', 'Von der anderen Seite auch nicht.']],
    lied: [['lied', 'Schlaf, mein Hirsch, der Abend fällt, Moos wächst dir auf deinem Rücken.'], ['lied', 'Trag uns still durch diese Welt, lass uns deine Beeren pflücken.'], ['jost', 'Das war falsch gesungen. Aber gründlich.']]
  }, Pg.SZENEN, Be.SZENEN);
  // Jede Rückkehr an die Linde bringt eine davon, egal ob Jost verloren hat oder nur vorbeikommt
  const RUECKKEHR = [
    [['jost', 'Heute früh hatte ich noch sechs Knöpfe.']], [['jost', 'Acht Jahre war ich nicht zu Hause.'], ['jost', 'Und dann hab ich meiner Mutter nur zugenickt.']],
    [['jost', 'Ritter Dornfels fragt jeden Morgen, ob ich meinen Kopf dabeihabe.'], ['jost', 'Bisher war er immer dabei.']], [['jost', 'Ritter Dornfels lässt seinen Tee sieben Minuten ziehen.'], ['jost', 'Danach schmeckt der Tee nach Gartenzaun.']],
    [['jost', 'Quendel, was kaust du da?'], ['jost', 'Ach so. Noch einen Knopf von mir.']], [['jost', 'Ich hab im Herbst einmal einen ganzen Tag nichts gesagt.'], ['jost', 'Es ist niemandem aufgefallen.']],
    [['jost', 'Ich hab von Kuchen geträumt.'], ['jost', 'Der Kuchen wusste, wie ich heiße.']], [['jost', 'Quendel, das ist meine Socke.'], ['jost', 'Die andere übrigens auch.']],
    [['jost', 'Der Eimer ist umgefallen. Ganz von allein, was, Quendel?'], ['jost', 'Du musst mich dabei nicht so ansehen.']]
  ];
  const WICHTIG = ['erinnert', 'name', 'tasche', 'wege'];   // wird nachgeholt, wenn Jost mittendrin weitergeht
  const lang = zeile => 1.3 + zeile[1].length * 0.058;

  function neu(saat, wuerfel = saat) {
    const S = G.Kampf.leer(saat, wuerfel); S.g = { ort: ANFANG, ruhig: {}, saaten: {}, gesehen: {}, verloren: null, sinkt: false, kirsche: false, knoepfe: 6, offen: false, tasche: false, feuer: 0, fertig: false, still: 0, rueck: 0, reste: {}, tag: 1, tragen: 0, fragen: {} };
    // Was Jost beim Kämpfen kann. Ausholen lernt er auf der Farnlichtung
    S.technik = { waffe: 'schwert', dash: 'stich', stossen: false, ausholen: false };
    for (const id in ORTE) if (!ORTE[id].fest) S.g.saaten[id] = Math.floor(zahl(S) * 1e5);
    betreten(S, ANFANG, null); return S;
  }
  // ---------- Von Ort zu Ort ----------
  // von: woher er kommt. null: er beginnt hier, 'moos': das Moos hat ihn hergetragen
  function betreten(S, id, von) {
    if (S.rede && WICHTIG.includes(S.rede.id)) S.g.gesehen[S.rede.id] = 0;
    const O = ORTE[id], g = S.g, K = G.Kampf.WERK, kampf = O.art === 'kampf' && !g.ruhig[id]; if (S.ort && g.ruhig[g.ort]) g.reste[g.ort] = { urnen: S.urnen, faesser: S.faesser.filter(f => !(f.t > 0)) }; g.ort = id;
    // Ist der Steig geschafft, führt der Hang geradewegs zur Linde
    S.wege = O.weiter.map((nach, i) => ({ nach: id === 'hang' && !i && geschafft(g) ? LAGER : nach })); if (id === LAGER) S.wege = LINDENWEGE.map(f => ({ nach: g.tag > 1 ? f(g) : null }));
    S.ort = { id, nr: O.nr || 0, art: O.art, land: 'wald', tueren: S.wege.length, fest: O.fest || null, saat: O.fest ? G.Wald.FEST[O.fest].saat : g.saaten[id], lohn: null, haupt: false };
    const L = Lv.von(S), i = !von ? -1 : id === LAGER ? HERVON[von] ?? -1 : S.wege.findIndex(w => w.nach === von), r = L.raum; K.raeumen(S, L, i >= 0 ? L.tueren[i].davor : L.start); if (!kampf && g.reste[id]) Object.assign(S, JSON.parse(JSON.stringify(g.reste[id]))); const h = S.held; if (i >= 0) h.w = Math.PI;
    Object.assign(S, { rede: null, fundstuecke: [], staemme: [], atem: null, kommt: null, kirsche: null, da: 0, hart: Gu.fund(S, 'nuss') ? 1 : 0, lager: null, tasche: null, abend: 0, leute: [], spuren: [], schlingen: [], hose: null, stille: 0, szene: { n: 0, t: 0 } }); g.still = 0; Object.assign(h, { fest: 0, kraft: 0, still: 0, traegt: 0, kniet: false }); Be.besetzen(S, L, von);
    if (kampf) {
      S.stand = 'kampf'; S.zu = 'alle'; S.warten = 0.9; S.wellen = O.wellen.map(l => waehle(S, l)); S.kommt = id === 'koehler2' ? null : heraus(S, L); if (O.atem) S.atem = 5;
      // Wer hier schon wartet, sagt beim ersten Mal etwas. Der Kampf beginnt danach
      if (O.rede && !g.gesehen[O.rede]) S.warten = 1.2 + SZENEN[O.rede].reduce((a, z) => a + lang(z), 0);
    } else { S.stand = 'offen'; S.zu = riegel(S); if (O.geheim != null && !g.offen) g.gesehen.spur = 0; }
    if (id === 'fuss' && (von === null || von === 'wurzel')) { h.x = r.mx - 2.6; h.y = r.my + 0.7; }
    if (id === LAGER) {
      S.tasche = { x: r.mx - 1.9, y: r.my - 2.3 }; S.lager = { x: r.mx - 0.3, y: r.my + 1.5 };
      if (von === 'moos') { h.x = r.mx - 2.2; h.y = r.my - 0.4; h.w = Math.PI * 0.75; h.liegt = 2.4; h.leben = h.voll; h.laub = 20; S.ergebnis = null; } else if (!g.gesehen.hohl || von === 'schlaf') h.leben = h.voll;
      if (von === 'schlaf') { h.x = r.mx - 1.9; h.y = r.my + 0.7; h.w = Math.PI * 0.75; h.liegt = 1.6; } else if (g.gesehen.hohl || g.gesehen.laub) g.rueck++;
    }
    if (id === 'lichtung' && !g.kirsche) S.kirsche = { x: r.mx + 2.6, y: r.my - 0.9, t: 0, da: false };
    Pg.besetzen(S, L); G.Quendel.setzen(S, L, von); if (id === 'abend' && kampf) { S.warten = S.szene.n ? 2.6 : 9; if (S.szene.n) { g.gesehen.nochmal = 0; S.rede = { id: 'nochmal', zeilen: SZENEN.nochmal, i: 0, t: 0 }; } }
  }
  function wechseln(S) {
    const g = S.g, hier = g.ort, O = ORTE[hier]; if (g.sinkt) { g.sinkt = false; if (PROLOG.includes(hier) || G.Auswahl.gleichNeu(S)) { S.ergebnis = null; if (PROLOG.includes(hier)) g.verloren = null; S.held.leben = S.held.voll; betreten(S, hier, null); return; } betreten(S, LAGER, 'moos'); return; }
    if (S.ziel >= 0) { betreten(S, S.wege[S.ziel].nach, hier); return; }
    const z = zurueck(S) || hier; betreten(S, z, z === g.verloren || z === hier ? null : hier);
  }
  // Nach dem ersten Abend: Die Wege hinter der Linde sind offen, und das Glück von gestern ist gefressen
  function morgen(S) { const g = S.g; g.tag = 2; g.fertig = false; S.funde = []; S.ergebnis = null; betreten(S, LAGER, 'schlaf'); }
  const geschafft = g => ABSCHNITT.every(id => g.ruhig[id]);
  // Wohin führt der Weg, auf dem man gekommen ist? Von der Linde zum verlorenen Kampf oder zu den verpassten Kirschen
  const zurueck = S => { const g = S.g; return g.ort === LAGER ? ABSCHNITT.includes(g.verloren) && g.verloren || (geschafft(g) && !g.kirsche ? 'hang' : null) : gebunden(g) ? null : ORTE[g.ort].zurueck || null; };
  // Hier geht es erst weiter, wenn alles gesagt ist
  const gebunden = g => Pg.ORTE.includes(g.ort) ? !g.gesehen[Pg.SCHLUSS[g.ort]] : g.ort === 'hochsitz' ? !g.tragen : g.ort === 'gesa' ? !g.gesehen.wachlied : g.ort === 'koehler2' ? g.tragen < 2 : g.ort === LAGER && g.tag > 1 && !g.gesehen.aufbruch;
  // Was an einem ruhigen Ort zugewachsen ist
  const riegel = S => { const g = S.g, O = ORTE[g.ort], hin = zurueck(S); return O.geheim != null && !g.offen ? 'geheim' : gebunden(g) ? 'alle' : g.ort === LAGER ? g.tag > 1 ? 'w' + S.wege.reduce((a, w, i) => a + (w.nach ? 2 << i : 0), hin ? 1 : 0) : hin ? 'vorn' : 'alle' : hin ? null : 'hinten'; };
  // Ein Ort, den man nicht kennt, hat noch keinen Namen auf dem Schild
  const name = (S, id) => ORTE[id].fest ? G.Wald.FEST[ORTE[id].fest].name : ORTE[id].name || 'Alter Wald';
  // Der Knappe geht zu Boden. Er verliert nichts, das Moos trägt ihn zur Linde
  function sinken(S, K) { S.g.verloren = S.g.ort; S.g.sinkt = true; S.ergebnis = { sieg: false, zeit: 0 }; S.marken = []; S.rede = null; S.phase = 'wechsel'; K.melden(S, { a: 'sinkt', x: S.held.x, y: S.held.y }); }
  // Dort kommt die nächste Welle heraus: am Rand, nicht beim Knappen
  function heraus(S, L) { const r = L.raum; let best = null, m = -1; for (let i = 0; i < 12; i++) { const w = zwischen(S, 0, 6.283), x = r.mx + Math.cos(w) * r.rx * 0.72, y = r.my + Math.sin(w) * r.ry * 0.66; if (!L.frei(x, y, 0.5)) continue; const d = Math.min(7, Math.hypot(x - S.held.x, y - S.held.y)) + zahl(S); if (d > m) { m = d; best = { x, y }; } } return best || { x: L.gross.x, y: L.gross.y }; }

  // ---------- Reden ----------
  function reden(S, id, K, zeilen = SZENEN[id]) { if (S.g.gesehen[id]) return false; S.g.gesehen[id] = 1; S.rede = { id, zeilen, i: 0, t: 0 }; S.g.still = 0; K.melden(S, { a: 'rede', wer: zeilen[0][0] }); return true; }
  // Im Kampf redet nur, wer hier ist
  function weiterreden(S, K) { const q = S.rede; if (!q) return; S.g.still = 0; q.t += DT; if (q.t < lang(q.zeilen[q.i])) return; q.t = 0; if (++q.i >= q.zeilen.length) S.rede = null; else K.melden(S, { a: 'rede', wer: q.zeilen[q.i][0] }); }
  const sagt = S => { const q = S.rede; return q ? { wer: q.zeilen[q.i][0], text: q.zeilen[q.i][1] } : null; };
  // Was an einem ruhigen Ort der Reihe nach geschieht. Gibt es gerade nichts zu sagen, prüft das jeder Schritt neu
  const nah = (a, b, d) => R.abstand(a, b) < d;
  const ABLAUF = {
    fuss(S, L, K, h, q) {
      const g = S.g; if (!g.gesehen.erinnert) { if (S.da > 2.1) reden(S, 'erinnert', K); return; } if (S.rede && S.rede.id === 'erinnert') return;
      if (q.tut === 'bockt') { if (!S.rede && !nah(h, q, 4.2)) reden(S, 'kommst', K); else if (!S.rede && g.gesehen.kommst && !nah(h, q, 7)) reden(S, 'wohl', K); if (nah(h, q, 1.25)) { knopf(S, K); G.Quendel.tun(q, 'frisst', 1.1); q.dann = 'vor'; reden(S, 'knopf', K); } return; }
      if (q.tut === 'vor' && !S.rede) reden(S, 'halt', K);
    },
    // Quendel läuft voraus, bleibt mitten auf der Brücke stehen und schläft ein. Wer bei ihm bleibt, weckt es am schnellsten
    steg(S, L, K, h, q) {
      const g = S.g, b = L.bruecken[0]; if (g.gesehen.wach) return; if (!g.gesehen.steg) { if (h.x > L.raum.mx - 6.6) { G.Quendel.tun(q, 'nickt', 0); q.ziel = { x: b.x, y: b.y }; reden(S, 'steg', K); } return; }
      if (q.tut === 'nickt' && nah(q, q.ziel, 0.3)) { S.abend += DT; if (S.abend > 0.7) { G.Quendel.tun(q, 'döst', 0); S.abend = 0; K.melden(S, { a: 'schlaeft', x: q.x, y: q.y }); S.rede = null; reden(S, 'schlaf', K); } }
      if (q.tut === 'döst') { S.abend += DT * (nah(h, q, 1.5) && !h.geht ? 4 : 1); if (S.abend > 12) { G.Quendel.tun(q, 'folgt', 0); K.melden(S, { a: 'erschrickt', x: q.x, y: q.y }); S.rede = null; reden(S, 'wach', K); } }
    },
    lichtung(S, L, K, h, q) {
      const k = S.kirsche, g = S.g; if (!k) return; if (!g.gesehen.kirschen && S.da > 1.8 && nah(h, k, 7.5)) reden(S, 'kirschen', K);
      // Der Busch raschelt, und Quendel wirft sich dazwischen
      if (!k.da) { if (nah(h, k, 4) && q.tut !== 'droht') { G.Quendel.tun(q, 'droht', 9); q.ziel = { x: k.x - 1.1, y: k.y + 0.75 }; } if (q.tut === 'droht') { if (S.zeit % 24 === 0) K.melden(S, { a: 'raschelt', x: k.x, y: k.y - 0.6 }); if (nah(q, q.ziel, 0.45)) { k.t += DT; q.w = Math.atan2(k.y - q.y, k.x - q.x); if (k.t > 1.1) { k.da = true; k.y += 1.15; k.t = 0; G.Quendel.tun(q, 'folgt', 0); K.melden(S, { a: 'rums', x: k.x, y: k.y - 1 }); reden(S, 'busch', K); } } } return; }
      k.t += DT; if (k.t > 0.5 && nah(h, k, 0.95)) { S.kirsche = null; g.kirsche = true; h.voll += WERTE.kirsche; K.heilen(S, WERTE.kirsche); K.melden(S, { a: 'lohn', art: 'herz', x: k.x, y: k.y }); K.melden(S, { a: 'heilung', x: h.x, y: h.y, wert: WERTE.kirsche }); S.rede = null; reden(S, 'kirsche', K); }
    },
    linde(S, L, K, h, q) {
      const g = S.g, fertig = geschafft(g); if (h.liegt > 0 || S.da < 2.2) return;
      if (!S.rede && !g.gesehen.hohl && !g.gesehen.laub) { reden(S, h.laub ? 'laub' : 'hohl', K); return; }
      if (g.tag > 1) { if (!S.rede && reden(S, 'morgen', K)) return; if (!g.gesehen.aufbruch) { if (S.rede && !S.rede.i) return; g.gesehen.aufbruch = 1; S.zu = riegel(S); K.melden(S, { a: 'tor' }); } if (!S.rede && !g.ruhig.pirsch && !g.ruhig.senke && reden(S, 'wege', K)) return; if (!S.rede && bereit(g) && g.tragen < 2 && reden(S, 'rauch', K)) return; if (!S.rede && g.tragen > 1 && reden(S, 'oben', K)) return; }
      // Jede Rückkehr erzählt weiter
      if (!S.rede && g.rueck > 0 && RUECKKEHR[g.rueck - 1]) { const n = g.rueck; if (reden(S, 'rueck' + n, K, RUECKKEHR[n - 1]) && (n === 1 || n === 5)) knopf(S, K); }
      if (!g.tasche && nah(h, S.tasche, 1.35) && (!S.rede || S.rede.i || S.rede.t > 1.6)) { g.tasche = true; K.melden(S, { a: 'auf', x: S.tasche.x, y: S.tasche.y }); S.rede = null; reden(S, 'tasche', K); }
      // Quendel untersucht den Eimer ohne Boden, erst von der einen, dann von der anderen Seite
      const e = { x: L.raum.mx + 3.7, y: L.raum.my - 1.9 }, seite = s => ({ x: e.x + s * 0.85, y: e.y + 0.3 }); if (!S.rede && !g.gesehen.eimer && !g.fertig && ['folgt', 'genießt'].includes(q.tut)) { h.kniet = false; G.Quendel.tun(q, 'stöbert', 0); q.ziel = seite(-1); q.ruht = 0; }
      if (q.tut === 'stöbert') { if (nah(q, q.ziel, 0.35)) { q.w = Math.atan2(e.y - q.y, e.x - q.x); q.ruht += DT; if (q.ruht > 0.6 && !S.rede) reden(S, 'eimer', K); } if (g.gesehen.eimer) { if (!S.rede || S.rede.id !== 'eimer') G.Quendel.tun(q, 'folgt', 0); else if (S.rede.i && q.ziel.x < e.x) { q.ziel = seite(1); } } }
      // Ist der Weg geschafft, wird es am Feuer Abend
      const amFeuer = nah(h, S.lager, 1.5) && !h.geht && h.sprint <= 0; if ((g.tag > 1 ? g.tragen > 1 : fertig) && amFeuer && g.fertig && !h.sitzt && S.lager.weg && !S.rede) { S.lager.weg = false; S.phase = 'abend'; K.melden(S, { a: 'abend' }); return; }
      if (!nah(h, S.lager, 2.4)) S.lager.weg = true;   // wer schon einmal dort saß und wiederkommt, kann schlafen gehen
      if ((g.tag > 1 ? g.tragen > 1 : fertig) && amFeuer && !g.fertig && !S.rede && q.tut !== 'stöbert') { S.abend += DT; if (!g.feuer && S.abend > 0.3) { g.feuer = 1; K.melden(S, { a: 'feuer', x: S.lager.x, y: S.lager.y }); } if (S.abend > 1) { h.sitzt = true; S.lager.weg = false; G.Quendel.tun(q, 'bett', 0); q.ziel = { x: L.raum.mx - 4, y: L.raum.my - 1.5 }; reden(S, g.tag > 1 ? 'abend2' : 'lied', K); g.fertig = true; } }
      if (h.sitzt) { S.abend = Math.min(3, S.abend + DT * 0.3); if (!S.rede || h.geht) { h.sitzt = false; S.rede = null; S.abend = 3; S.phase = 'abend'; K.melden(S, { a: 'abend' }); } }
    }
  };
  Object.assign(ABLAUF, Pg.ABLAUF, Be.ABLAUF);
  const knopf = (S, K) => { const g = S.g; if (g.knoepfe < 2) return; g.knoepfe--; K.melden(S, { a: 'knopf', x: S.q.x, y: S.q.y }); };

  // ---------- Ablauf ----------
  function ablauf(S, L, K) {
    const h = S.held, q = S.q, g = S.g, O = ORTE[g.ort]; S.da += DT; if (h.liegt > 0) { h.liegt -= DT; if (h.geht || h.sprint > 0) h.liegt = 0; } if (h.laub > 0) h.laub = Math.max(0, h.laub - DT);
    if (O.rede && S.stand === 'kampf' && S.da > 0.7 && !S.rede) reden(S, O.rede, K); weiterreden(S, K); if (S.stand === 'kampf') Pg.vorher(S, L, K); Pg.fliehen(S, L); Be.gehen(S, L); atmen(S, L, K); if (S.phase !== 'lauf') return; Be.schlingen(S, L, K); if (S.phase !== 'lauf') return; G.Quendel.schritt(S, L, K);
    if (S.stand === 'kampf') {
      g.still = 0; if (S.warten > 0) { S.warten -= DT; if (S.warten <= 0) welle(S, L, K); return; } if (S.welle < S.wellen.length) { if (S.gegner.length <= 1) { K.melden(S, { a: 'welle' }); welle(S, L, K); } return; } if (S.gegner.length) return;
      for (const k of ['schuesse', 'fallen', 'marken', 'ringe', 'felder', 'staemme', 'schlingen']) S[k] = []; S.atem = S.kommt = null; g.ruhig[g.ort] = 1; if (g.verloren === g.ort) g.verloren = null;
      const n = WERTE.heilt + (Gu.fund(S, 'wabe') ? Gu.FUNDWERT.wabe : 0), fehlt = Math.min(n, Math.ceil(h.voll - h.leben)); if (fehlt > 0) { K.heilen(S, n); K.melden(S, { a: 'heilung', x: h.x, y: h.y, wert: fehlt }); } K.melden(S, { a: 'geschafft' });
      if (O.fund) { S.stand = 'lohn'; S.warten = 0; G.Quendel.tun(q, 'sucht', 0); q.ziel = { x: L.auf.x, y: L.auf.y }; } else oeffnen(S, K); return;
    }
    if (S.stand === 'lohn') { g.still = 0; funde(S, L, K); return; }
    if (ABLAUF[g.ort]) ABLAUF[g.ort](S, L, K, h, q); else plaudern(S, L, K, h, q); if (S.phase !== 'lauf') return;
    // Nie lange nichts: Wer nur läuft, erlebt spätestens nach 14 Sekunden etwas mit Quendel
    if (!S.rede && h.geht) { g.still += DT; if (g.still > WERTE.still) { g.still = 0; G.Quendel.einfall(S, K); } }
    // Der versteckte Pfad: Quendel riecht ihn, Jost ruft es zurück. Warten muss hier niemand. Wer hingeht, biegt den Farn beiseite
    if (S.zu === 'geheim') { const t = L.tueren[O.geheim].tor; if (q.tut === 'schnuppert') { if (!g.gesehen.spur) { if (!S.rede && q.ruht > 0.9) reden(S, 'spur', K); } else if (!S.rede || S.rede.id !== 'spur' || S.rede.t > 1.8) G.Quendel.tun(q, 'folgt', 0); } if (nah(h, t, 2.7)) { g.offen = true; S.zu = riegel(S); K.melden(S, { a: 'farn', x: t.x, y: t.y }); S.rede = null; reden(S, 'pfad', K); } }
    hinaus(S, L, K, h, q);
  }
  function hinaus(S, L, K, h, q) {
    const raus = i => { S.ziel = i; S.phase = 'wechsel'; S.rede = null; K.melden(S, { a: 'weiter' }); };
    const i = Lv.ausgang(L, h); if (i == null) return; const ohne = ['bockt', 'nickt', 'döst', 'lauscht'].includes(q.tut), geht = i >= 0 ? S.wege[i].nach : zurueck(S); if (geht && !ohne) { raus(i); return; }
    // Hier geht es nicht weiter: Er bleibt am Rand stehen, statt ins Leere zu laufen
    if (geht && !S.rede) { S.g.gesehen.ohne = 0; reden(S, 'ohne', K); } const w = L.hinaus(h.x, h.y); if (w) R.schieben(S, L, h, w.zurueck[0], w.zurueck[1], G.Schwert.HELD.r);
  }
  const oeffnen = (S, K) => { S.stand = 'offen'; S.zu = riegel(S); K.melden(S, { a: 'tor' }); };
  function welle(S, L, K) { if (S.wellen[S.welle] === '!') { S.welle++; S.leute = []; K.setzen(S, 'hasso', L.gross.x, L.gross.y); K.melden(S, { a: 'boss', art: 'hasso' }); return; } K.truppe(S, L, S.wellen[S.welle++], S.kommt); S.kommt = S.welle < S.wellen.length ? heraus(S, L) : null; }
  // Was Jost unterwegs einfällt
  function plaudern(S, L, K, h) {
    const g = S.g, ist = id => g.ort === id && g.ruhig[id]; if (S.rede) return;
    if (!g.gesehen.name && g.ruhig[g.ort]) reden(S, 'name', K); else if (ist('pirsch') && !g.gesehen.hufe) reden(S, 'hufe', K); else if (ist('senke') && !g.gesehen.trichter) reden(S, 'trichter', K); else if (ist('wald2') && !g.gesehen.nach && h.geht) reden(S, 'nach', K); else if (ist('kamm')) { if (!g.gesehen.strolche) reden(S, 'strolche', K); else if (h.x > L.raum.mx + 4) reden(S, 'baum', K); }
  }

  // ---------- Glücksfunde ----------
  // Nie unter den Füßen des Knappen: Steht er zu nah, rückt der Fund an die nächste freie Stelle
  function fundstelle(S, L, p, andere) {
    const h = S.held, gut = q => R.abstand(q, h) > 2.4 && R.abstand(q, andere) > 3.2; if (R.abstand(p, h) > 2.4) return p; let best = null, m = 1e9;
    for (let a = -7; a <= 7; a += 0.5) for (let b = -4; b <= 4; b += 0.5) { const q = { x: p.x + a, y: p.y + b }, d = Math.hypot(a, b); if (d < m && gut(q) && L.frei(q.x, q.y, 0.6)) { m = d; best = q; } } return best || p;
  }
  function funde(S, L, K) {
    const q = S.q, h = S.held; S.warten += DT;
    if (q.tut === 'sucht') { if (nah(q, q.ziel, 0.6) || S.warten > 3.2) { G.Quendel.tun(q, 'scharrt', 1.5); reden(S, 'was', K); } return; }
    if (!S.fundstuecke.length) { if (q.tut === 'scharrt') return; S.rede = null; const l = Object.keys(Gu.FUNDE).filter(id => !Gu.fund(S, id)); const [a, b] = L.funde, a2 = fundstelle(S, L, a, b); for (const p of [a2, fundstelle(S, L, b, a2)]) if (l.length) { const id = l.splice(Math.floor(zahl(S) * l.length), 1)[0]; S.fundstuecke.push({ id, x: p.x, y: p.y, t: 0 }); K.melden(S, { a: 'fund', x: p.x, y: p.y, x0: q.x, y0: q.y }); } return; }
    // Erst wer einmal neben einem sichtbaren Fund stand, kann ihn nehmen. Sonst wählt, wer nur zufällig dort steht oder hineinläuft
    for (const f of S.fundstuecke) { f.t += DT; if (f.t > 0.7 && !nah(f, h, 0.95)) f.frei = true; } const f = S.fundstuecke.find(f => f.frei && nah(f, h, 0.95)); if (!f) return;
    S.funde.push(f.id); if (f.id === 'ahorn') h.dashs++; if (f.id === 'nuss') S.hart = 1; for (const o of S.fundstuecke) K.melden(S, { a: o === f ? 'nimmt' : 'versinkt', id: o.id, x: o.x, y: o.y }); S.fundstuecke = []; oeffnen(S, K);
  }

  // ---------- Der Hirsch atmet ----------
  // Bei jedem Atemzug rutschen ein, zwei Stämme den Hang hinab. Findlinge halten sie auf, Gegner nicht
  function atmen(S, L, K) {
    const h = S.held, r = L.raum, W = WERTE;
    if (S.atem != null && S.stand === 'kampf') { S.atem -= DT; if (S.atem <= 0) { S.atem = W.atem; K.melden(S, { a: 'atem' }); const da = []; for (let n = 0; n < (S.welle > 1 ? 2 : 1); n++) { const mitte = n ? zwischen(S, -0.72, 0.72) * r.rx + r.mx : h.x + zwischen(S, -0.8, 0.8), x = Math.max(r.mx - r.rx * 0.7, Math.min(r.mx + r.rx * 0.7, mitte)); if (da.some(q => Math.abs(q - x) < 3)) continue; da.push(x); const halb = r.ry * Math.sqrt(1 - ((x - r.mx) / r.rx) ** 2) + 0.9; S.staemme.push({ x, y: r.my - halb, bis: r.my + halb, t: -W.stammWarnt, traf: [] }); S.marken.push({ von: -1, art: 'linie', x, y: r.my - halb, w: Math.PI / 2, l: halb * 2, breit: W.stammLang * 2, t: 0, dauer: W.stammWarnt, flaeche: true }); } } }
    if (!S.staemme.length) return; S.marken = S.marken.filter(m => m.von !== -1 || m.t < m.dauer);
    for (const s of S.staemme) {
      s.t += DT; if (s.t < 0) continue; s.y += W.stammTempo * DT; const trifft = (o, k) => Math.abs(o.x - s.x) < W.stammLang + k && Math.abs(o.y - s.y) < 0.38 + k;
      if (s.t > 0.25 && L.objekte.some(o => o.hoch && !S.truemmer.includes(o.k) && trifft(o, o.r * 0.7))) { s.y = 1e6; K.melden(S, { a: 'holz', x: s.x, y: s.y0 || h.y }); continue; } s.y0 = s.y;
      if (!s.traf.includes(0) && trifft(h, 0.26) && h.sicher <= 0) { s.traf.push(0); if (K.heldTreffen(S, L, W.stamm, 'nah', null, 'stamm')) { h.wy = 9; if (S.phase !== 'lauf') return; } }
      for (const e of K.wach(S)) if (!s.traf.includes(e.nr) && trifft(e, e.r * 0.8)) { s.traf.push(e.nr); if (K.treffen(S, L, e, W.stammHart, { x: e.x, y: e.y - 1, quelle: 'stamm', stoss: 7 }) && !(e.panzer > 0)) K.prallen(S, e, 1.2, true); }
    }
    S.staemme = S.staemme.filter(s => s.y < s.bis);
  }
  G.Geschichte = { ORTE, WERTE, SZENEN, RUECKKEHR, PROLOG, ABSCHNITT, ZWEITER, LAGER, WEGE: ['hochsitz', 'koehler1', 'ohrenbach'], geschafft, bereit, morgen, riegel, neu, betreten, wechseln, zurueck, name, sinken, ablauf, sagt, lang, reden, NAMEN: Be.NAMEN, fragbar: Be.fragbar, wechselbar: Be.wechselbar };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
