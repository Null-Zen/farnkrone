// Protokoll einer Reise für den Bericht. Liest nur mit und verändert nie den Stand. Enthält ausschließlich Spielwerte.
//   art 2, id, nr, f, saat        Aufbau, Kennung, wievielte Reise, Fassung, Saat der Orte
//   g     je Ort: [Nummer, Art, Thema, Belohnung, Hauptmann 0|1, Beginn in s, Dauer, Leben davor, danach, erlitten, Treffer, Dashs, besiegt]
//   k     je Wahl: [Sekunde, gunst | stein | brot, wer oder '', [angeboten als Kennung:Rang, bei Stufen mit + dahinter], gewählt, Bedenkzeit in s]
//   w     je Weg: [Ort, [Belohnungen zur Wahl, ! davor = Hauptmann], genommen]
//   h     Treffer: [Sekunde, wovon, wie viel, Leben danach, Dashs auf Vorrat]
//   schlag [Hiebe, Abschlüsse, Stiche, getroffene Gegner, Schläge ins Leere]   prall  wie oft Gegner benommen wurden
//   rufe, kauf [Waren]            geht  Prozent der Zeit in Bewegung
//   Am Ende: aus (sieg, tot, auf = aufgegeben), t, rest (Leben), voll, besiegt, wo (Nummer des Ortes), boss (Rest in Prozent), hat (Gaben), kunst, scha (Schaden je Quelle), muenzen, fps
//   urteil  { schwer: leicht | passt | schwer, karten: klar | gut | wirr }, freiwillig danach angetippt
// Die Geschichte schreibt kein Protokoll. Ihre Angriffe (Stämme) und Funde kommen hier deshalb nicht vor
// Berichte mit art 1 stammen aus den Fassungen bis v0.1.7 und bleiben lesbar
(function (G) {
  'use strict';
  const ART = 2, HOECHST = { k: 40, h: 200, g: 14, w: 14, kauf: 12 }, FELDER = ['g', 'k', 'w', 'h', 'schlag', 'kauf'];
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
    const b = S.gegner.find(e => G.KI.gegner.ARTEN[e.art].gross); if (b && !sieg) l.boss = Math.max(0, Math.round(b.leben / b.voll * 100)); if (P.ab) l.ab = Math.round(P.ab / 60); if (bilder) l.fps = bilder.map(Math.round); return l;
  }
  // Liest ein gespeichertes laufendes Protokoll. Passt es nicht zur Reise, beginnt ein neues
  const lesen = (roh, S) => roh && roh.art === ART && S && FELDER.every(f => Array.isArray(roh[f])) && roh.saat === S.saat && Number.isFinite(roh.schritte) && Math.abs(roh.schritte + roh.ab - S.zeit) < 2 ? roh : null;
  // Taugt ein gespeicherter Bericht noch zum Senden?
  const gut = n => !!n && !!n.id && (n.art === 1 || n.art === ART) && Number.isFinite(n.t) && ['sieg', 'tot', 'auf'].includes(n.aus);
  // Eine Zeile zum Lesen, ohne Zeichen, die in einer Adresse viel Platz brauchen
  const kurz = l => `Reise ${l.nr}, ${l.f}, ${Math.floor(l.t / 60)}.${String(l.t % 60).padStart(2, '0')} min, ${{ sieg: 'gewonnen', tot: 'gefallen', auf: 'aufgegeben' }[l.aus]}${l.art === ART && l.aus !== 'sieg' ? ' an Ort ' + (l.wo + 1) : ''}, ${l.besiegt} besiegt`;
  G.Protokoll = { ART, neu, schritt, karte, ende, lesen, gut, kurz, URTEILE: { schwer: { leicht: 'zu leicht', passt: 'passt', schwer: 'zu schwer' }, karten: { klar: 'zu klar', gut: 'spannend', wirr: 'unklar' } } };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
