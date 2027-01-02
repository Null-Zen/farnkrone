// Protokoll einer Reise oder der Geschichte für den Bericht. Liest nur mit und verändert nie den Stand. Enthält ausschließlich Spielwerte.
//   art 2, id, nr, f, saat        Aufbau, Kennung, wievielte Reise, Fassung, Saat der Orte
//   g     je Ort: [Nummer, Art, Thema, Belohnung, Hauptmann 0|1, Beginn in s, Dauer, Leben davor, danach, erlitten, Treffer, Dashs, besiegt]
//   k     je Wahl: [Sekunde, gunst | stein | brot, wer oder '', [angeboten als Kennung:Rang, bei Stufen mit + dahinter], gewählt, Bedenkzeit in s]
//   w     je Weg: [Ort, [Belohnungen zur Wahl, ! davor = Hauptmann], genommen]
//   h     Treffer: [Sekunde, wovon, wie viel, Leben danach, Dashs auf Vorrat]
//   schlag [Hiebe, Abschlüsse, Stiche, getroffene Gegner, Schläge ins Leere, Wuchthiebe]   prall  wie oft Gegner benommen wurden
//   rufe, kauf [Waren]            geht  Prozent der Zeit in Bewegung
//   Am Ende: aus (sieg, tot, auf = aufgegeben), t, rest (Leben), voll, besiegt, wo (Nummer des Ortes), boss (Rest in Prozent), hat (Gaben), kunst, scha (Schaden je Quelle), muenzen, fps
//   urteil  { schwer: leicht | passt | schwer, karten: klar | gut | wirr }, freiwillig danach angetippt
// Die Geschichte (art 3) hat ein eigenes Protokoll. Man kann es jederzeit senden, auch mittendrin, der spätere Stand ersetzt den früheren
//   o     je Aufenthalt: [Ort, Beginn in s, Dauer, davon stehend, k = es wurde gekämpft]
//   k     je Kampf: [Ort, Beginn in s, Dauer, gewonnen 0|1, Leben davor, danach ohne das Verschnaufen, erlitten, Treffer, Dashs, besiegt, Wellen, was Jost dabeihatte]
//   h     Treffer: [Nummer des Kampfs, Sekunde darin, wovon, wie viel, Leben danach, Dashs auf Vorrat]
//   fu    Funde: [Ort, genommen, liegen gelassen oder '', Bedenkzeit in s]
//   schlag, prall, dash, geht, scha, fps  wie oben, im Schaden auch stamm und feuerstein      holz  so viele Gegner trafen die Stämme
//   kniet Sekunden bei Quendel, tot verlorene Kämpfe, weg [versteckter Pfad gefunden, Kirsche gegessen], rueck Besuche an der Linde
//   ga    Gaben: [Ort, Sekunde, lehre | wechsel, gewählt, was Jost danach trägt, Bedenkzeit in s]      fr  gestellte Fragen je Person
//   deck  der Schild: [abgefangene Treffer, davon von Großen, die halb durchgingen]
//   schl  Schlingen: [Jost trat hinein, Hasso trat hinein]      boss  Hassos Rest in Prozent, je verlorenem Kampf gegen ihn      tag  1 | 2, der Abschnitt
//   ohne  so viele der ältesten Treffer fehlen, weil die Adresse sonst zu lang würde. Im kopierten Text stehen alle
//   sprung  von dort aus der Auswahl für die Testphase gestartet, auch bei Reisen (art 2)
//   aus   fertig | mitten, wo Ort, urteil { schwer, weg: ja | meist | nein }
// Berichte mit art 1 stammen aus den Fassungen bis v0.1.7 und bleiben lesbar
(function (G) {
  'use strict';
  const ART = 2, ERZAEHLT = 3, HOECHST = { k: 40, h: 400, g: 14, w: 14, kauf: 12, o: 100, fu: 20, ga: 20, boss: 12 }, FELDER = ['g', 'k', 'w', 'h', 'schlag', 'kauf'];
  const sek = S => Math.round(S.zeit / 6) / 10, leben = S => Math.max(0, Math.round(S.held.leben)), dazu = (P, feld, zeile) => { if (P[feld].length < HOECHST[feld]) P[feld].push(zeile); }, erlitten = P => P.h.reduce((a, h) => a + h[2], 0);
  const neu = (S, id, nr, fassung) => ({ art: ART, id, nr, f: fassung, saat: S.saat, ab: S.zeit, g: [], k: [], w: [], h: [], schlag: [0, 0, 0, 0, 0], kauf: [], prall: 0, rufe: 0, dash: 0, lief: 0, schritte: 0, platz: null });
  function platzEnde(P, S) { const p = P.platz; if (!p) return; dazu(P, 'g', [p.nr, p.art, p.thema, p.lohn, p.haupt, p.ab, Math.round((sek(S) - p.ab) * 10) / 10, p.leben, leben(S), erlitten(P) - p.erlitten, P.h.length - p.h, P.dash - p.dash, S.bilanz.besiegt - p.besiegt]); P.platz = null; }
  // Nach jedem Schritt mit dem, was dabei geschah
  function schritt(P, S, ereignisse) {
    P.schritte++; if (S.held.geht) P.lief++;
    if (!P.platz || P.platz.nr !== S.ort.nr) { platzEnde(P, S); const o = S.ort; P.platz = { nr: o.nr, art: o.art, thema: G.Level.von(S).themen[o.art] || '', lohn: o.lohn, haupt: o.haupt ? 1 : 0, ab: sek(S), leben: leben(S), erlitten: erlitten(P), h: P.h.length, dash: P.dash, besiegt: S.bilanz.besiegt }; }
    for (const e of ereignisse) {
      if (e.a === 'verletzt') dazu(P, 'h', [sek(S), e.was, e.wert, leben(S), S.held.dashs]); else if (e.a === 'sprint') P.dash++; else if (e.a === 'ruf') P.rufe++; else if (e.a === 'prall') P.prall++;
      else if (e.a === 'schlag') { P.schlag[e.art === 'schluss' ? 1 : e.art === 'stich' ? 2 : 0]++; P.schlag[3] += e.n; if (!e.n) P.schlag[4]++; }
      else if (e.a === 'gekauft') dazu(P, 'kauf', e.art);
      else if (e.a === 'weiter') dazu(P, 'w', [S.ort.nr, S.wege.map(w => (w.haupt ? '!' : '') + w.lohn), S.ziel]);
    }
  }
  const karte = (P, S, wahl, i, bedenkzeit) => dazu(P, 'k', [Math.round(S.zeit / 60), wahl.art, wahl.von || '', wahl.karten.map(k => k.id + (k.r != null ? ':' + k.r : '') + (k.stufe ? '+' : '')), i, Math.round(bedenkzeit * 10) / 10]);
  // Schließt ab. bilder: [je Sekunde im Mittel, langsamste Sekunde] oder null
  function ende(P, S, bilder) {
    platzEnde(P, S); const sieg = S.ergebnis && S.ergebnis.sieg, l = { art: ART, id: P.id, nr: P.nr, f: P.f, saat: P.saat, aus: S.ergebnis ? sieg ? 'sieg' : 'tot' : 'auf', t: Math.round(S.zeit / 60), rest: leben(S), voll: S.held.voll, besiegt: S.bilanz.besiegt, wo: S.ort.nr, muenzen: S.muenzen,
      hat: Object.entries(S.gaben).map(([id, g]) => id + ':' + g.r + (g.s > 1 ? '+' + (g.s - 1) : '')), kunst: S.kunst.slice(), scha: Object.fromEntries(Object.entries(S.bilanz.schaden).map(([q, x]) => [q, Math.round(x)])), schlag: P.schlag, prall: P.prall, rufe: P.rufe, dash: P.dash, kauf: P.kauf, geht: Math.round(P.lief / Math.max(1, P.schritte) * 100), g: P.g, k: P.k, w: P.w, h: P.h };
    const b = S.gegner.find(e => G.KI.gegner.ARTEN[e.art].gross); if (b && !sieg) l.boss = Math.max(0, Math.round(b.leben / b.voll * 100)); if (S.sprung) l.sprung = S.sprung; if (P.ab) l.ab = Math.round(P.ab / 60); if (bilder) l.fps = bilder.map(Math.round); return l;
  }
  // ---------- Die Geschichte ----------
  const zehntel = x => Math.round(x * 10) / 10, dabei = S => S.funde.concat(Object.keys(S.gaben)).join('+');
  const neuErzaehlt = (S, id, nr, fassung) => ({ art: ERZAEHLT, id, nr, f: fassung, saat: S.saat, ab: S.zeit, o: [], k: [], h: [], fu: [], ga: [], boss: [], schl: [0, 0], deck: [0, 0], schlag: [0, 0, 0, 0, 0, 0], prall: 0, holz: 0, dash: 0, lief: 0, kniet: 0, schritte: 0, tot: 0, platz: null, kampf: null, seit: 0 });
  const aufenthalt = (P, S) => [P.platz.id, P.platz.ab, zehntel(sek(S) - P.platz.ab), Math.round(P.platz.steht / 60), P.platz.k];
  function erzaehlt(P, S, ereignisse) {
    P.schritte++; const h = S.held, id = S.g.ort; if (h.geht) P.lief++; if (h.kniet) P.kniet++;
    if (!P.platz || P.platz.id !== id) { if (P.platz) dazu(P, 'o', aufenthalt(P, S)); P.platz = { id, ab: sek(S), steht: 0, k: 0 }; } if (!h.geht && h.sprint <= 0) P.platz.steht++;
    if (S.stand === 'kampf' && !P.kampf && S.warten <= 3) { P.platz.k = 1; P.kampf = { id, ab: sek(S), leben: leben(S), dash: P.dash, besiegt: S.bilanz.besiegt, weh: 0, treffer: 0, dabei: dabei(S) }; }
    let geheilt = 0; for (const e of ereignisse) {
      if (e.a === 'verletzt') { const k = P.kampf; if (k) { k.weh += e.wert; k.treffer++; } dazu(P, 'h', [k ? P.k.length : -1, k ? zehntel(sek(S) - k.ab) : 0, e.was, e.wert, leben(S), h.dashs]); } else if (e.a === 'sprint') P.dash++; else if (e.a === 'prall') P.prall++; else if (e.a === 'schlinge') P.schl[e.wer === 'hasso' ? 1 : 0]++; else if (e.a === 'heilung') geheilt += e.wert;
      else if (e.a === 'treffer') { if (e.quelle === 'stamm') P.holz++; } else if (e.a === 'geblockt') { P.deck[0]++; if (e.schwer) P.deck[1]++; } else if (e.a === 'schlag') { P.schlag[e.art === 'wucht' ? 5 : e.art === 'schluss' ? 1 : e.art === 'stich' ? 2 : 0]++; P.schlag[3] += e.n; if (!e.n) P.schlag[4]++; }
      else if (e.a === 'fund') P.seit = P.seit || sek(S); else if (e.a === 'nimmt') { const o = ereignisse.find(q => q.a === 'versinkt'); dazu(P, 'fu', [id, e.id, o ? o.id : '', zehntel(sek(S) - P.seit)]); P.seit = 0; }
      if (P.kampf && (e.a === 'geschafft' || e.a === 'sinkt')) { const k = P.kampf, sieg = e.a === 'geschafft'; if (!sieg) { P.tot++; const b = S.gegner.find(q => q.art === 'hasso'); if (b) dazu(P, 'boss', Math.max(0, Math.round(b.leben / b.voll * 100))); } dazu(P, 'k', [k.id, k.ab, zehntel(sek(S) - k.ab), sieg ? 1 : 0, k.leben, leben(S) - (sieg ? geheilt : 0), k.weh, k.treffer, P.dash - k.dash, S.bilanz.besiegt - k.besiegt, S.wellen.join('/'), k.dabei]); P.kampf = null; }
    }
  }
  const gabe = (P, S, art, id, bedenkzeit) => dazu(P, 'ga', [S.g.ort, sek(S), art, id, Object.keys(S.gaben).join('+'), zehntel(bedenkzeit)]);
  // Der Stand, wie er gerade ist. Verändert das laufende Protokoll nicht
  function standErzaehlt(P, S, bilder, fassung) {
    const g = S.g, l = { art: ERZAEHLT, id: P.id, nr: P.nr, f: P.f, saat: P.saat, aus: g.fertig ? 'fertig' : 'mitten', tag: g.tag, t: Math.round(S.zeit / 60), wo: g.ort, rest: leben(S), voll: S.held.voll, besiegt: S.bilanz.besiegt, tot: P.tot, hat: dabei(S), weg: [g.offen ? 1 : 0, g.kirsche ? 1 : 0], rueck: g.rueck, kniet: Math.round(P.kniet / 60),
      scha: Object.fromEntries(Object.entries(S.bilanz.schaden).map(([q, x]) => [q, Math.round(x)])), schlag: P.schlag, prall: P.prall, holz: P.holz, dash: P.dash, geht: Math.round(P.lief / Math.max(1, P.schritte) * 100), o: P.platz ? P.o.concat([aufenthalt(P, S)]) : P.o, k: P.k, h: P.h, fu: P.fu, ga: P.ga, fr: g.fragen, schl: P.schl, deck: P.deck, boss: P.boss };
    if (fassung && fassung !== P.f) l.fz = fassung; if (S.sprung) l.sprung = S.sprung; if (P.ab) l.ab = Math.round(P.ab / 60); if (bilder) l.fps = bilder.map(Math.round); return JSON.parse(JSON.stringify(l));
  }
  // Kürzer für die Adresse: Die ältesten Treffer fallen weg, die Kämpfe selbst bleiben alle stehen. null, wenn es nichts mehr zu kürzen gibt
  const kuerzen = n => n.art === ERZAEHLT && n.h.length ? Object.assign({}, n, { h: n.h.slice(Math.ceil(n.h.length / 4)), ohne: (n.ohne || 0) + Math.ceil(n.h.length / 4) }) : null;
  const leseErzaehlt = (roh, S) => roh && roh.art === ERZAEHLT && S && ['o', 'k', 'h', 'fu', 'schlag'].every(f => Array.isArray(roh[f])) && ['tot', 'kniet', 'holz', 'prall', 'dash', 'lief', 'schritte', 'ab'].every(f => Number.isFinite(roh[f])) && roh.saat === S.saat && Math.abs(roh.schritte + roh.ab - S.zeit) < 2 ? Object.assign({ ga: [], boss: [], schl: [0, 0], deck: [0, 0] }, roh) : null;

  // Liest ein gespeichertes laufendes Protokoll. Passt es nicht zur Reise, beginnt ein neues
  const lesen = (roh, S) => roh && roh.art === ART && S && FELDER.every(f => Array.isArray(roh[f])) && roh.saat === S.saat && Number.isFinite(roh.schritte) && Math.abs(roh.schritte + roh.ab - S.zeit) < 2 ? roh : null;
  // Taugt ein gespeicherter Bericht noch zum Senden?
  const gut = n => !!n && !!n.id && Number.isFinite(n.t) && (n.art === ERZAEHLT ? ['fertig', 'mitten'].includes(n.aus) && !!G.Geschichte.ORTE[n.wo] && ['o', 'k', 'h', 'fu', 'schlag', 'weg'].every(f => Array.isArray(n[f])) : (n.art === 1 || n.art === ART) && ['sieg', 'tot', 'auf'].includes(n.aus));
  // Eine Zeile zum Lesen, ohne Zeichen, die in einer Adresse viel Platz brauchen
  const dauer = t => `${Math.floor(t / 60)}.${String(t % 60).padStart(2, '0')} min`;
  const ab = l => l.sprung && Object.hasOwn(G.Auswahl.ZIELE, l.sprung) ? ', gestartet bei ' + G.Auswahl.ZIELE[l.sprung][0] : '';
  const kurz = l => l.art === ERZAEHLT ? `Geschichte ${l.nr}, ${l.fz || l.f}, ${dauer(l.t)}, ${l.aus === 'fertig' ? l.tag > 1 ? 'am zweiten Abend' : 'am Feuer angekommen' : 'bis ' + G.Geschichte.name(null, l.wo)}, ${l.tot}x gefallen${ab(l)}` : `Reise ${l.nr}, ${l.f}, ${dauer(l.t)}, ${{ sieg: 'gewonnen', tot: 'gefallen', auf: 'aufgegeben' }[l.aus]}${l.art === ART && l.aus !== 'sieg' ? ' an Ort ' + (l.wo + 1) : ''}, ${l.besiegt} besiegt${ab(l)}`;
  G.Protokoll = { ART, ERZAEHLT, neuErzaehlt, erzaehlt, gabe, kuerzen, standErzaehlt, leseErzaehlt, neu, schritt, karte, ende, lesen, gut, kurz, URTEILE: { schwer: { leicht: 'zu leicht', passt: 'passt', schwer: 'zu schwer' }, karten: { klar: 'zu klar', gut: 'spannend', wirr: 'unklar' }, weg: { ja: 'ja', meist: 'meistens', nein: 'oft nicht' } } };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
