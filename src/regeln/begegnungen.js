// Wem Jost ab der Rastlinde begegnet: wer wo steht, was gesagt wird, was man fragen kann. Den Rahmen dazu gibt geschichte.js.
// S.leute = [{ wer, nr, x, y, w, tut, hoch, ziel, folgt, geht, frage }]. hoch: steht noch oben auf dem Hochsitz. folgt: kommt zu Jost. frage: welche Liste aus FRAGEN gilt
(function (G) {
  'use strict';
  const R = G.Raum, DT = 1 / 60, TEMPO = 3.4;
  const NAMEN = { jost: 'Jost', dornfels: 'Ritter Dornfels', marit: 'Marit', nachbar: 'Der Nachbar', magd: 'Die Gänsemagd', spielmann: 'Der Spielmann', kind: 'Ein Kind', gans: 'Die Gans', grete: 'Grete', wilda: 'Wilda', gesa: 'Muhme Gesa', enkelin: 'Die Enkelin', koehler: 'Der Köhler', hasso: 'Hasso Schlinge' };
  const GABEN = ['adlerauge', 'faehrte', 'falkenstoss'], RANG = 1;   // was Wilda Jost beibringt. Ränge gibt es in der Geschichte nicht, alle haben denselben Wert
  const SZENEN = {
    morgen: [['jost', 'Meine Glücksfunde sind weg. Quendel, was kaust du da?'], ['jost', 'Alle? Du hast sie wirklich alle gefressen?']],
    wege: [['jost', 'Am oberen Weg hängen Federn. Am unteren höre ich einen Bach.'], ['jost', 'Am mittleren riecht es nach Rauch. Da gehen wir lieber zuletzt hin.']],
    hufe: [['jost', 'Stiefelabdrücke. Und sie laufen neben deinen Hufen her, Quendel.']], trichter: [['jost', 'Der Bach wird lauter. Und dann hört er einfach auf.']],
    dieb: [['wilda', 'Finger weg von meinen Federn, du Dieb!'], ['jost', 'Ich hab gar nichts angefasst.'], ['wilda', 'Dann dreh dich um. Die Wölfe glauben dir auch nicht.']],
    wilda: [['wilda', 'Du bist kein Dieb. Diebe schlagen nicht so laut.'], ['jost', 'Ich heiße Jost. Das Kalb heißt Quendel.'], ['wilda', 'Wilda. Hier liegen drei Spuren. Geh hin und sieh sie dir an.']],
    spur_wolf: [['wilda', 'Der Wolf hat nicht gejagt. So läuft einer, der Angst hat.']],
    spur_stiefel: [['wilda', 'Ein Stiefel, und daneben schleift ein Seil. Das ist Hasso Schlinge.']],
    spur_huf: [['wilda', 'Kleine Hufe, das ist dein Kalb. Und Hasso geht ihm nach.']],
    lehre: [['wilda', 'Der Wald sagt dir alles. Du musst nur wissen wollen.'], ['wilda', 'Ich zeige dir drei Kniffe. Für den Anfang merkst du dir einen.']],
    frag: [['wilda', 'Du siehst aus, als hättest du eine Frage.'], ['jost', 'Ritter Dornfels sagt, ich soll nicht fragen.'], ['wilda', 'Ich bin nicht Ritter Dornfels.']],
    ohr: [['jost', 'Der Ohrenbach. Die Leute flüstern hier ihre Wünsche hinein.'], ['jost', 'Quendel, nicht so nah an den Rand.']],
    ohr2: [['jost', 'Hast du da gerade etwas hineingeflüstert, Quendel?'], ['jost', 'Der ganze Wald war still. Sogar der Bach.']],
    gesa: [['enkelin', 'Oma, da kommt ein Junge mit einem Hirschkalb.'], ['gesa', 'Na endlich. Ich hab schon die Knöpfe herausgesucht.']],
    knoepfe: [['gesa', 'Knöpfe mag es. Wir hatten mal eine Ziege, die war genauso.'], ['enkelin', 'Das war keine Ziege, Oma. Das war Opa.']],
    hirsche: [['gesa', 'Die Hirsche haben sich nicht hingelegt. Umgefallen sind die, so müde.'], ['gesa', 'Und wir sind hinaufgestiegen. Gefragt hat sie keiner.'], ['enkelin', 'Ja, Oma.'], ['gesa', 'Und in der Mitte liegt der Große, mit Farn im Haar.']],
    wachlied: [['gesa', 'Wach, mein Hirsch, der Morgen steigt ...'], ['enkelin', 'Oma! Das singt man nicht!'], ['jost', 'Die Strophe kenne ich gar nicht.'], ['enkelin', 'Gut. Du hast sie auch nicht gehört.']],
    rauch: [['jost', 'Jetzt der mittlere Weg, Quendel. Dahin, wo es nach Rauch riecht.'], ['jost', 'Hasso Schlinge sucht dich. Dann finden wir ihn eben zuerst.']],
    koehler: [['koehler', 'Sind die Kerle weg? Ich saß im Meiler. War schön warm.'], ['koehler', 'Hasso Schlinge wartet am oberen Weg. Am unteren ist eine Quelle.'], ['jost', 'Ist Hasso stark?'], ['koehler', 'Der legt Schlingen und vergisst, wo. Lock ihn hinein, wenn er rennt.']],
    quelle: [['jost', 'Trink nicht alles aus, Quendel. Hier kommen noch andere vorbei.']],
    hasso: [['hasso', 'Da ist ja mein Hirschkalb! Und ein Junge mit zu großem Schwert.'], ['jost', 'Quendel gehört niemandem.'], ['hasso', 'Ich hab fünf Kinder, Junge. Von Moos wird keins davon satt.']],
    falle: [['hasso', 'Wer legt denn hier Schlingen aus?']], leutepfiff: [['hasso', 'Leute! Der Junge haut mich!']],
    hose: [['hasso', 'Behalt dein Kalb! Die Hose lasse ich abholen!'], ['jost', 'Hasso Schlinge hat seine Hose verloren.']],
    wilda2: [['wilda', 'Hasso hab ich auch eine Stunde lang zugesehen.'], ['wilda', 'Hat nichts geholfen. Ich mag ihn immer noch nicht.'], ['jost', 'Kommst du mit uns, Wilda?'], ['wilda', 'Ihr seid so laut, ich finde euch sowieso. Hier, merk dir noch etwas.']],
    heim: [['jost', 'Zurück zur Linde. Quendel gähnt schon.']], oben: [['wilda', 'Ich schlafe oben. Da schnarcht keiner.']],
    abend2: [['wilda', 'Am Feuer sagt jeder, was er verloren und was er gefunden hat.'], ['jost', 'Und was hast du verloren und gefunden, Wilda?'], ['wilda', 'Beides nichts. Und du?'], ['jost', 'Nichts. Auch beides nichts.'], ['wilda', 'Dein Nichts frisst gerade meinen Handschuh.']]
  };
  // Je Liste: Frage und Antwort. Der Knopf sieht bei allen gleich aus, auch wenn die Frage nur komisch ist. Auf eine verpasste Frage weist das Spiel nie hin
  const FRAGEN = {
    wilda: [
      [['jost', 'Wie lange hast du uns schon beobachtet?'], ['wilda', 'Seit heute früh. Ihr wart nicht zu überhören.']],
      [['jost', 'Von wem sind all die Federn an deinem Hochsitz?'], ['wilda', 'Von Vögeln. Ich hebe nur auf, was sie nicht mehr brauchen.']],
      [['jost', 'Jagst du auch Hirsche, Wilda?'], ['wilda', 'Ich jage nichts, dem ich nicht vorher eine Stunde zugesehen habe.'], ['wilda', 'Danach mag ich es meistens nicht mehr jagen.']],
      [['jost', 'Was will Hasso Schlinge mit Quendel?'], ['wilda', 'Geld. Das ist wenigstens ehrlich. Und was will der König mit ihm?'], ['jost', 'Das hat mir niemand gesagt.'], ['wilda', 'Hast du gefragt?']]
    ],
    gesa: [
      [['jost', 'Wie alt bist du, Muhme Gesa?'], ['gesa', 'Einundneunzig. Das Haus ist jünger, aber es steht schlechter.']],
      [['jost', 'Warum ist dein Haus so schief?'], ['gesa', 'Weil der Hirsch darunter noch wächst. Nur die Schulter, sonst ginge es ja.']],
      [['jost', 'Wer ist der Große mit dem Farn im Haar?'], ['gesa', 'Der schläft am tiefsten von allen. Hoffentlich.'], ['enkelin', 'Iss deine Suppe, Oma.']]
    ],
    enkelin: [
      [['jost', 'Stimmt das, was deine Oma über die Hirsche sagt?'], ['enkelin', 'Bei uns antwortet man darauf mit: Ja, Oma.']],
      [['jost', 'Was war das für eine Strophe?'], ['enkelin', 'Eine, für die man früher Ärger bekam. Mehr weiß ich auch nicht.']],
      [['jost', 'Hast du vielleicht einen Knopf übrig?'], ['enkelin', 'Frag dein Kalb.']]
    ],
    koehler: [
      [['jost', 'Warum qualmt hier die Erde?'], ['koehler', 'Das ist ein Meiler. Der brennt nicht, der denkt nach.']],
      [['jost', 'Hast du Angst vor Hasso Schlinge?'], ['koehler', 'Vor Hasso nicht. Aber irgendwer bezahlt ihn. Vor dem schon.']]
    ],
    linde: [
      [['jost', 'Gehört der Falke dir, Wilda?'], ['wilda', 'Nein. Er geht nur nicht weg.']],
      [['jost', 'Warum hängt deine Hängematte so weit oben?'], ['wilda', 'Damit mich niemand fragt, warum sie so weit oben hängt.']],
      [['jost', 'Hat der Falke unseren Käse gestohlen?'], ['wilda', 'Ja. Ich hab ihm eine Stunde dabei zugesehen.']]
    ]
  };
  const nah = (a, b, d) => R.abstand(a, b) < d, wer = (S, n) => S.leute.find(p => p.wer === n), zu = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), weiss = (S, id) => !!S.g.gesehen[id];
  const person = (n, x, y, mehr) => Object.assign({ wer: n, nr: 'l' + n, x, y, w: Math.PI / 2, tut: 'steht', hoch: 0, ziel: null, folgt: 0, geht: false, frage: null }, mehr);
  const LINDE = r => person('wilda', r.mx + 1.5, r.my + 1.7, { w: Math.PI * 0.9, tut: 'hockt', frage: 'linde' });
  // Wer ist da, wenn Jost den Ort betritt?
  function besetzen(S, L, von) {
    const g = S.g, r = L.raum, id = g.ort; S.leute = []; S.spuren = []; S.schlingen = []; S.hose = null; S.stille = 0;
    if (id === 'hochsitz') { const o = L.objekte.find(q => q.art === 'hochsitz'); if (g.tragen < 2) S.leute.push(g.tragen ? person('wilda', o.x - 1.9, o.y + 1.5, { frage: 'wilda' }) : person('wilda', o.x + 0.35, o.y + 0.75, { hoch: 2.35, w: Math.PI * 0.7, frage: 'wilda' })); if (!g.tragen) S.spuren = [['spur_wolf', -5, 1.2], ['spur_stiefel', -0.6, 3.1], ['spur_huf', 5.2, 1.7]].map(([n, x, y]) => ({ n, x: r.mx + x, y: r.my + y, da: weiss(S, n) })); }
    if (id === 'gesa') { const o = L.objekte.find(q => q.art === 'gesastuhl'); S.leute.push(person('gesa', o.x, o.y, { tut: 'sitzt', frage: 'gesa' }), person('enkelin', o.x + 1.05, o.y + 0.1, { frage: 'enkelin' })); }
    if (id === 'koehler1' && g.ruhig[id]) S.leute.push(person('koehler', r.mx - 1.2, r.my - 0.8, { frage: 'koehler' }));
    if (id === 'quelle') S.brunnen = { x: L.brunnen.x, y: L.brunnen.y, voll: true };
    if (id === 'koehler2') { if (!g.ruhig[id]) S.leute.push(person('hasso', L.gross.x, L.gross.y, { w: Math.PI })); else S.hose = { x: L.gross.x, y: L.gross.y }; }
    if (id === G.Geschichte.LAGER && g.tragen > 1) S.leute.push(LINDE(r));
  }
  // Wer ein Ziel hat, geht hin. Wer folgt, bleibt in Josts Nähe
  function gehen(S, L) {
    for (const p of S.leute) {
      p.geht = false; if (p.tut === 'flieht') { p.geht = true; p.x += Math.cos(p.w) * 6.6 * DT; p.y += Math.sin(p.w) * 6.6 * DT; continue; }
      // Wer oben steht, klettert erst herunter
      if (p.hoch > 0 && (p.folgt || p.ziel)) { p.hoch = Math.max(0, p.hoch - 2.8 * DT); p.w = Math.PI / 2; p.geht = true; continue; }
      const z = p.folgt ? nah(p, S.held, p.folgt) ? null : S.held : p.ziel; if (!z) { if (p.folgt) p.w += R.winkel(zu(p, S.held), p.w) * 0.1; continue; }
      if (nah(p, z, 0.12)) { p.ziel = null; continue; } const w = R.richtung(S, L, p, z, 0.3), v = Math.min(TEMPO * DT, R.abstand(p, z)); p.w += R.winkel(w, p.w) * 0.2; p.geht = true; R.schieben(S, L, p, Math.cos(w) * v, Math.sin(w) * v, 0.3);
    }
    S.leute = S.leute.filter(p => p.tut !== 'flieht' || p.x < L.breit + 1);
  }
  // Wen kann Jost hier gerade etwas fragen? Erst wenn alles gesagt ist, was gesagt werden muss
  const FREI = { hochsitz: 'frag', gesa: 'wachlied', koehler1: 'koehler', linde: 'oben' };
  function fragbar(S) { const g = S.g; if (!g || S.stand !== 'offen' || S.phase !== 'lauf' || S.rede || S.held.sitzt || !weiss(S, FREI[g.ort])) return null; return S.leute.filter(p => p.frage && !p.geht && nah(p, S.held, 2.2) && (g.fragen[p.frage] || 0) < FRAGEN[p.frage].length).sort((a, b) => R.abstand(a, S.held) - R.abstand(b, S.held))[0] || null; }
  function fragen(S, K) { const p = fragbar(S); if (!p) return; const n = S.g.fragen[p.frage] || 0; S.g.fragen[p.frage] = n + 1; p.w = zu(p, S.held); S.held.w = zu(S.held, p); S.rede = { id: 'frage', zeilen: FRAGEN[p.frage][n], i: 0, t: 0 }; S.g.still = 0; K.melden(S, { a: 'rede', wer: 'jost' }); K.melden(S, { a: 'frage', wer: p.frage, n }); }
  // ---------- Gaben ----------
  const lehren = (S, K, mehr) => { S.wahl = { art: 'lehre', von: 'wilda', mehr, karten: GABEN.filter(id => !S.gaben[id]).map(id => ({ id, r: RANG })) }; S.phase = 'wahl'; K.melden(S, { a: 'wahl' }); };
  // Gewechselt wird an der Linde und an der Quelle, nie im Kampf
  const wechselbar = S => { const g = S.g; return !!g && g.tragen > 0 && S.stand === 'offen' && S.phase === 'lauf' && !S.held.sitzt && !(S.held.liegt > 0) && (g.ort === G.Geschichte.LAGER || !!S.brunnen && nah(S.held, S.brunnen, 3)); };
  const umlegen = (S, K) => { if (!wechselbar(S)) return; S.wahl = { art: 'wechsel', von: 'wilda', karten: GABEN.map(id => ({ id, r: RANG })) }; S.phase = 'wahl'; K.melden(S, { a: 'wahl' }); };
  // i: welche Karte, -1 = fertig. Beim Wechseln macht die Gabe Platz, die Jost am längsten trägt
  function waehlen(S, i) {
    const w = S.wahl, k = w && w.karten[i]; if (!w) return false; const zu = () => { S.wahl = null; S.phase = 'lauf'; S.held.dashs = Math.min(S.held.dashs, G.Kampf.vorrat(S)); };
    if (w.art === 'wechsel') { if (i === -1) { zu(); return true; } if (!k) return false; if (!S.gaben[k.id]) { const da = Object.keys(S.gaben); while (da.length >= S.g.tragen) delete S.gaben[da.shift()]; S.gaben[k.id] = { r: k.r, s: 1 }; } return true; }
    if (!k) return false; S.gaben[k.id] = { r: k.r, s: 1 }; S.g.tragen = w.mehr; zu(); return true;
  }
  // ---------- Was an den Orten geschieht ----------
  const reden = (S, id, K) => G.Geschichte.reden(S, id, K), auf = (S, K) => { S.zu = G.Geschichte.riegel(S); K.melden(S, { a: 'tor' }); };
  const ABLAUF = {
    hochsitz(S, L, K, h) {
      const g = S.g, w = wer(S, 'wilda'); if (!w) return; if (g.tragen) { w.folgt = 0; if (S.zu === 'alle') auf(S, K); if (!S.rede) reden(S, 'frag', K); return; }
      w.folgt = weiss(S, 'wilda') ? 3 : 1.9; if (S.rede) return; if (!weiss(S, 'wilda')) { if (w.hoch <= 0 && nah(w, h, 2.1)) reden(S, 'wilda', K); return; }
      // Jede Spur erzählt etwas. Erst wer alle gelesen hat, lernt den Rest
      const s = S.spuren.find(q => !q.da && nah(q, h, 1.3)); if (s) { s.da = true; reden(S, s.n, K); return; }
      if (S.spuren.every(q => q.da)) { if (!weiss(S, 'lehre')) reden(S, 'lehre', K); else lehren(S, K, 1); }
    },
    // Quendel beugt sich über den Rand, und der ganze Wald hält den Atem an
    ohrenbach(S, L, K, h, q) {
      const r = L.raum, rand = { x: r.mx - 2.6, y: r.my + 0.95 }; if (weiss(S, 'ohr2')) return;
      if (!weiss(S, 'ohr')) { if (h.x > r.mx - 6.8) { G.Quendel.tun(q, 'lauscht', 0); q.ziel = rand; reden(S, 'ohr', K); } return; }
      if (q.tut !== 'lauscht') { G.Quendel.tun(q, 'lauscht', 0); q.ziel = rand; } if (S.rede || !nah(q, q.ziel, 0.4)) return; q.w = -0.5;
      if (!S.stille) K.melden(S, { a: 'stille' }); S.stille += DT; if (S.stille > 3.4) { S.stille = 0; K.melden(S, { a: 'hauch', x: r.mx, y: r.my - 1.4 }); G.Quendel.tun(q, 'folgt', 0); reden(S, 'ohr2', K); }
    },
    gesa(S, L, K, h, q) {
      const p = wer(S, 'gesa'), e = wer(S, 'enkelin'), id = S.rede && S.rede.id, singt = id === 'wachlied'; p.tut = singt && !S.rede.i ? 'singt' : id === 'knoepfe' ? 'reicht' : 'sitzt'; e.tut = singt && S.rede.i === 1 ? 'haelt' : 'steht';
      if (S.rede) return; if (weiss(S, 'wachlied')) { if (q.tut === 'stöbert') G.Quendel.tun(q, 'folgt', 0); if (S.zu === 'alle') auf(S, K); return; }
      if (!weiss(S, 'gesa')) { if (nah(h, p, 5.5)) reden(S, 'gesa', K); return; }
      if (q.tut !== 'stöbert') { h.kniet = false; G.Quendel.tun(q, 'stöbert', 0); q.ziel = { x: p.x - 0.75, y: p.y + 0.55 }; } if (!nah(q, q.ziel, 0.4)) return; q.w = 0;
      if (reden(S, 'knoepfe', K)) { K.melden(S, { a: 'knopf', x: q.x, y: q.y }); return; } if (reden(S, 'hirsche', K)) return; reden(S, 'wachlied', K);
    },
    koehler1(S, L, K, h) { let p = wer(S, 'koehler'); if (!p) { const o = L.objekte.filter(q => q.art === 'meiler')[0]; p = person('koehler', o.x, o.y + 1.4, { frage: 'koehler', folgt: 2 }); S.leute.push(p); K.melden(S, { a: 'rums', x: o.x, y: o.y }); return; } if (weiss(S, 'koehler')) { p.folgt = 0; return; } if (!p.folgt) p.folgt = 2; if (!S.rede && nah(p, h, 2.3)) reden(S, 'koehler', K); },
    quelle(S, L, K, h) { const b = S.brunnen; if (!b || !nah(h, b, 2)) return; if (!S.rede) reden(S, 'quelle', K); if (h.leben < h.voll) { const n = Math.ceil(h.voll - h.leben); K.heilen(S, n); K.melden(S, { a: 'heilung', x: h.x, y: h.y, wert: n }); } },
    koehler2(S, L, K, h) {
      const g = S.g; if (S.rede) return; if (!weiss(S, 'hose')) { reden(S, 'hose', K); return; } if (g.tragen > 1) { if (S.zu === 'alle') auf(S, K); reden(S, 'heim', K); return; }
      let w = wer(S, 'wilda'); if (!w) { if (!wer(S, 'hasso')) S.leute.push(person('wilda', L.start.x, L.start.y, { w: 0, folgt: 1.9 })); return; }
      if (!weiss(S, 'wilda2')) { if (nah(w, h, 2.1)) reden(S, 'wilda2', K); } else lehren(S, K, 2);
    }
  };
  // Hasso Schlinge hat genug. Er rennt geradewegs davon, nur die Hose bleibt hier
  function flucht(S, e, K) { for (const k of ['schuesse', 'fallen', 'marken', 'ringe', 'schlingen']) S[k] = []; S.gegner = S.gegner.filter(q => q === e); S.hose = { x: e.x, y: e.y }; S.rede = null; S.leute = [person('hasso', e.x, e.y, { tut: 'flieht', w: -0.06 })]; K.melden(S, { a: 'flieht', x: e.x, y: e.y }); }
  // Schlingen am Boden halten fest, wer hineintritt. Ein Dash reißt los. Hasso kennt seine eigenen, nur wenn er rennt, sieht er nicht hin
  const SCHLINGE = { r: 0.5, fest: 0.9, schaden: 6, hoechst: 6, haengt: 3.6 };
  function schlingen(S, L, K) {
    const h = S.held; for (const s of S.schlingen) { s.t += DT; if (s.t < 0.35 || h.sprint > 0 || h.sicher > 0 || h.schon > 0 || !nah(s, h, SCHLINGE.r)) continue; s.weg = true; h.fest = SCHLINGE.fest; K.melden(S, { a: 'schlinge', wer: 'jost', x: s.x, y: s.y }); K.heldTreffen(S, L, SCHLINGE.schaden, 'nah', null, 'schlinge'); if (S.phase !== 'lauf') return; }
    const e = S.gegner.find(q => q.art === 'hasso' && q.zu === 'sturm'), s = e && S.schlingen.find(q => !q.weg && q.t > 0.35 && nah(q, e, 0.85)); if (s) { s.weg = true; e.x = s.x; e.y = s.y; K.prallen(S, e, SCHLINGE.haengt); K.melden(S, { a: 'schlinge', wer: 'hasso', x: s.x, y: s.y }); if (!S.rede) reden(S, 'falle', K); }
    S.schlingen = S.schlingen.filter(q => !q.weg).slice(-SCHLINGE.hoechst);
  }
  G.Begegnungen = { person, NAMEN, GABEN, RANG, SZENEN, FRAGEN, ABLAUF, SCHLINGE, LINDE, besetzen, gehen, fragbar, fragen, wechselbar, umlegen, waehlen, flucht, schlingen, wer };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
