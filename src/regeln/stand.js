// Spielstand: lesen, prüfen, umwandeln, schreiben. Alte Fassungen werden umgewandelt, Unlesbares verworfen.
(function (G) {
  'use strict';
  const VERSION = 2;
  // weit: wie viele Orte die beste Reise geschafft hat
  const leer = () => ({ versuche: 0, siege: 0, beste: 0, weit: 0 });
  // getroffen: wie oft der Knappe schon wem begegnet ist. zufall würfelt für jede Reise neue Orte
  const neu = saat => ({ version: VERSION, zufall: saat | 0, optionen: { ton: true }, gelernt: { laufen: false, sprint: false, lohn: false, wege: false, ruf: false }, bilanz: leer(), getroffen: {}, reisen: 0, lauf: null });
  // Umwandlungen von Fassung n nach n + 1. Wer das Format ändert, erhöht VERSION und ergänzt hier.
  // 1 → 2: Karten, Zauber und Gegner sind andere, die alte Reise und ihre Bestzeiten passen nicht mehr. Ton, Gelerntes und die Zählung der Reisen bleiben
  const UMWANDELN = { 1: s => ({ version: 2, zufall: s.zufall, optionen: s.optionen, gelernt: s.gelernt && { laufen: !!s.gelernt.laufen, sprint: !!s.gelernt.sprint }, reisen: s.naechte, lauf: s.lauf ? {} : null }) };
  const zahlen = (o, k) => k.every(n => Number.isFinite(o[n])), LISTEN = ['kunst', 'gegner', 'schuesse', 'marken', 'fallen', 'felder', 'ringe', 'falken', 'glocken', 'drops', 'urnen', 'faesser', 'truemmer', 'laden', 'wellen', 'wege'];
  const wahlGut = S => !!S.wahl && Array.isArray(S.wahl.karten) && S.wahl.karten.length > 0 && S.wahl.karten.every(k => S.wahl.art === 'stein' ? G.Schwert.KUNST[k.id] : G.Gunst.GABEN[k.id]) && (S.wahl.art !== 'gunst' || G.Gunst.LEUTE[S.wahl.von]);
  const ortGut = (o, k) => o === null || !!o && typeof o === 'object' && zahlen(o, k);
  function laufGut(S) {
    return !!S && typeof S === 'object' && zahlen(S, ['saat', 'zufall', 'zeit', 'nr', 'muenzen', 'welle', 'warten', 'engel', 'hart']) && S.ort && zahlen(S.ort, ['nr', 'tueren']) && G.Level.REISE[S.ort.nr] === S.ort.art && G.Level.LAENDER[S.ort.land] && S.held && zahlen(S.held, ['x', 'y', 'leben', 'voll', 'w', 'cd', 'hieb', 'dashs', 'lade', 'ruf', 'folge', 'ruhe']) && G.Schwert.SCHLAG[S.held.schlag] && LISTEN.every(k => Array.isArray(S[k])) && S.wege.length === S.ort.tueren && ['ruhe', 'kampf', 'lohn', 'offen'].includes(S.stand) && [null, 'alle', 'hinten'].includes(S.zu)
      && S.gaben && typeof S.gaben === 'object' && Object.entries(S.gaben).every(([id, g]) => G.Gunst.GABEN[id] && Number.isInteger(g.r) && Number.isInteger(g.s)) && S.kunst.every(k => G.Schwert.KUNST[k]) && S.gegner.every(e => G.KI.gegner.ARTEN[e.art]) && S.bilanz && zahlen(S.bilanz, ['besiegt', 'treffer']) && typeof S.bilanz.schaden === 'object' && S.bilanz.schaden && ortGut(S.rufen, ['x', 'y', 't', 'takt', 'v']) && ortGut(S.lohn, ['x', 'y', 't']) && ortGut(S.brunnen, ['x', 'y']) && (S.stand !== 'lohn' || S.lohn && G.Level.lohn(S.lohn.art)) && ['lauf', 'wahl', 'wechsel', 'ende'].includes(S.phase) && (S.phase !== 'wahl' || wahlGut(S)) && (S.phase !== 'wechsel' || S.wege[S.ziel]);
  }
  G.Stand = {
    VERSION, neu,
    // Zurück auf Anfang. Ton und Gelerntes bleiben
    zuruecksetzen: s => Object.assign(s, { bilanz: leer(), getroffen: {}, reisen: 0, lauf: null }),
    // Neue Orte für den nächsten Aufbruch
    wuerfeln(s) { const o = { zufall: s.zufall }, saat = Math.floor(G.Zufall.zahl(o) * 100000); s.zufall = o.zufall; return saat; },
    schreiben: s => JSON.stringify(s),
    // Gibt {stand, meldung} zurück. meldung: null | neu | defekt | zukunft | laufweg
    lesen(text, saat) {
      if (!text) return { stand: neu(saat), meldung: 'neu' };
      let s; try { s = JSON.parse(text); } catch (e) { return { stand: neu(saat), meldung: 'defekt' }; }
      if (!s || typeof s !== 'object' || !Number.isInteger(s.version)) return { stand: neu(saat), meldung: 'defekt' };
      if (s.version > VERSION) return { stand: neu(saat), meldung: 'zukunft' };
      try { while (s.version < VERSION) { s = UMWANDELN[s.version](s); } } catch (e) { return { stand: neu(saat), meldung: 'defekt' }; }
      const n = neu(saat), aus = Object.assign({}, n, { zufall: Number.isFinite(s.zufall) ? s.zufall | 0 : n.zufall, optionen: Object.assign(n.optionen, s.optionen), gelernt: Object.assign(n.gelernt, s.gelernt) }); let meldung = null;
      if (Number.isInteger(s.reisen)) aus.reisen = s.reisen; if (s.bilanz && zahlen(s.bilanz, ['versuche', 'siege', 'beste', 'weit'])) aus.bilanz = s.bilanz; if (s.getroffen && typeof s.getroffen === 'object') for (const w in G.Gunst.LEUTE) if (Number.isInteger(s.getroffen[w])) aus.getroffen[w] = s.getroffen[w];
      if (s.lauf) { let gut = false; try { gut = laufGut(s.lauf); } catch (e) { /* kaputt */ } if (gut) aus.lauf = s.lauf; else meldung = 'laufweg'; }
      return { stand: aus, meldung };
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
