// Protokoll einer Reise für den Bericht. Liest nur mit und verändert nie den Stand. Enthält ausschließlich Spielwerte.
//   id, nr, f, ort, waffe, saat   Kennung, wievielte Reise, Fassung, Ort, Waffe, Saat des Ortes
//   g     je Platz: [Name, Beginn in s, Dauer, Leben davor, Leben danach, erlitten, Treffer, Dashs, frei, besiegt]
//   k     je Wahl: [Sekunde, gruppe | truhe | mini | tausch, [angeboten], gewählt, Bedenkzeit in s], bei tausch: welcher Zauber geht
//   h     Treffer: [Sekunde, wovon, wie viel, Leben danach, Dash war bereit 0|1, holte gerade aus 0|1]
//   dash  [Dashs, frei, dabei Schlag abgebrochen]      schlag  [Schläge, getroffene Gegner, Schläge ins Leere]
//   heil  [Kugeln geholt, Urnen zerschlagen, Urnen übrig]           geht    Prozent der Zeit in Bewegung
//   Am Ende: aus (sieg, tot, auf = aufgegeben), t, rest (Leben), voll, besiegt, wo (Platz des Todes), truhe, findlinge (zerbrochene), hat (Zauber und Gaben), scha (Schaden je Quelle), fps
//   urteil  { schwer: leicht | passt | schwer, karten: klar | gut | wirr }, freiwillig danach angetippt
//   frei: immer 0, war bis v0.1.4 das knappe Ausweichen. Bleibt stehen, damit alte Berichte lesbar sind
(function (G) {
  'use strict';
  const ART = 1, HOECHST = { k: 40, h: 160, g: 12 }, FELDER = ['g', 'k', 'h', 'dash', 'schlag', 'heil'];
  const sek = S => Math.round(S.zeit / 6) / 10, leben = S => Math.max(0, Math.round(S.held.leben)), dazu = (P, feld, zeile) => { if (P[feld].length < HOECHST[feld]) P[feld].push(zeile); };
  const erlitten = P => P.h.reduce((a, h) => a + h[2], 0);
  const neu = (S, id, nr, fassung) => ({ art: ART, id, nr, f: fassung, ort: S.nacht, waffe: S.waffe, saat: S.saat, ab: S.zeit, g: [], k: [], h: [], dash: [0, 0, 0], schlag: [0, 0, 0], heil: [0, 0, 0], findlinge: 0, lief: 0, schritte: 0, platz: null, dabei: 0 });
  function platzEnde(P, S) { const p = P.platz; if (!p) return; dazu(P, 'g', [p.raum, p.ab, Math.round((sek(S) - p.ab) * 10) / 10, p.leben, leben(S), erlitten(P) - p.erlitten, P.h.length - p.h, P.dash[0] - p.dash, 0, S.bilanz.besiegt - p.besiegt]); P.platz = null; }
  // Nach jedem Schritt mit dem, was dabei geschah
  function schritt(P, S, ereignisse) {
    P.schritte++; if (S.held.geht) P.lief++;
    const g = S.gruppen.find(q => q.stand === 'laeuft'), raum = g ? g.raum : null;
    for (const e of ereignisse) {
      if (e.a === 'verletzt') dazu(P, 'h', [sek(S), e.was, e.wert, leben(S), S.held.sprintcd <= 0 ? 1 : 0, S.held.hieb > 0 && !S.held.traf ? 1 : 0]);
      else if (e.a === 'sprint') { P.dash[0]++; if (e.brach) P.dash[2]++; }
      else if (e.a === 'schlag') { P.schlag[0]++; P.schlag[1] += e.n; if (!e.n) P.schlag[2]++; } else if (e.a === 'heilung') P.heil[0]++; else if (e.a === 'urne') P.heil[1]++; else if (e.a === 'findling') P.findlinge++; else if (e.a === 'atem') P.dabei = 1;
    }
    if (P.platz && P.platz.raum !== raum) platzEnde(P, S);
    if (raum && !P.platz) P.platz = { raum, ab: sek(S), leben: leben(S), erlitten: erlitten(P), h: P.h.length, dash: P.dash[0], besiegt: S.bilanz.besiegt };
  }
  const karte = (P, S, anlass, wahl, i, bedenkzeit) => dazu(P, 'k', [Math.round(sek(S)), anlass, wahl.slice(), i, Math.round(bedenkzeit * 10) / 10]);
  // Schließt ab. bilder: [je Sekunde im Mittel, langsamste Sekunde] oder null
  function ende(P, S, bilder) {
    const g = S.gruppen.find(q => q.stand === 'laeuft'), wo = S.ergebnis && S.ergebnis.sieg ? '' : g ? g.raum : 'weg'; platzEnde(P, S);
    const l = { art: ART, id: P.id, nr: P.nr, f: P.f, ort: P.ort, waffe: P.waffe, saat: P.saat, aus: S.ergebnis ? S.ergebnis.sieg ? 'sieg' : 'tot' : 'auf', t: Math.round(sek(S)), rest: leben(S), voll: S.held.voll, besiegt: S.bilanz.besiegt, wo, truhe: S.truhe && S.truhe.offen ? 1 : 0, findlinge: P.findlinge,
      hat: S.zauber.map(z => z.id + z.rang + (z.evo || '')).concat(Object.entries(S.gaben).map(([n, x]) => n + (x > 1 ? x : ''))), scha: Object.fromEntries(Object.entries(S.bilanz.schaden).map(([q, x]) => [q, Math.round(x)])), dash: P.dash, schlag: P.schlag, heil: [P.heil[0], P.heil[1], S.urnen.length], geht: Math.round(P.lief / Math.max(1, P.schritte) * 100), g: P.g, k: P.k, h: P.h };
    const w = S.gegner.find(e => G.KI.gegner.rolle(e) === 'waechter'); if (w && l.aus !== 'sieg') l.boss = Math.max(0, Math.round(w.leben / w.voll * 100)); if (P.dabei) l.atem = 1; if (P.ab) l.ab = Math.round(P.ab / 60); if (bilder) l.fps = bilder.map(Math.round); return l;
  }
  // Liest ein gespeichertes laufendes Protokoll. Passt es nicht zur Reise, beginnt ein neues
  const lesen = (roh, S) => roh && roh.art === ART && S && FELDER.every(f => Array.isArray(roh[f])) && roh.ort === S.nacht && roh.waffe === S.waffe && roh.saat === S.saat && Number.isFinite(roh.schritte) && Math.abs(roh.schritte + roh.ab - S.zeit) < 2 ? roh : null;
  // Eine Zeile zum Lesen, ohne Zeichen, die in einer Adresse viel Platz brauchen
  const kurz = l => `Reise ${l.nr}, ${l.f}, ${G.Level.NAECHTE[l.ort].name.replace('ä', 'ae')}, ${G.Waffen.WAFFEN[l.waffe].name}, ${Math.floor(l.t / 60)}.${String(l.t % 60).padStart(2, '0')} min, ${{ sieg: 'gewonnen', tot: 'gefallen', auf: 'aufgegeben' }[l.aus]}, ${l.besiegt} besiegt`;
  G.Protokoll = { neu, schritt, karte, ende, lesen, kurz, URTEILE: { schwer: { leicht: 'zu leicht', passt: 'passt', schwer: 'zu schwer' }, karten: { klar: 'zu klar', gut: 'spannend', wirr: 'unklar' } } };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
