// Spielstand: lesen, prüfen, umwandeln, schreiben. Alte Fassungen werden umgewandelt, Unlesbares verworfen.
(function (G) {
  'use strict';
  const VERSION = 1;
  // Je Ort und Waffe: Versuche, Siege, beste Zeit
  const leer = () => Object.fromEntries(Object.keys(G.Level.NAECHTE).map(n => [n, Object.fromEntries(G.Waffen.LISTE.map(w => [w, { versuche: 0, siege: 0, beste: 0 }]))]));
  // zufall würfelt für jede Reise einen neuen Ort
  const neu = saat => ({ version: VERSION, zufall: saat | 0, optionen: { ton: true }, gelernt: { laufen: false, sprint: false, benommen: false }, bilanz: leer(), naechte: 0, lauf: null });
  // Umwandlungen von Fassung n nach n + 1. Wer das Format ändert, erhöht VERSION und ergänzt hier.
  const UMWANDELN = {};
  const zahlen = (o, k) => k.every(n => Number.isFinite(o[n]));
  function laufGut(S) { return !!S && typeof S === 'object' && zahlen(S, ['saat', 'zufall', 'zeit', 'nr']) && G.Level.NAECHTE[S.nacht] && G.Waffen.DABEI.includes(S.waffe) && S.held && zahlen(S.held, ['x', 'y', 'leben', 'voll', 'w', 'cd', 'hieb', 'sprintcd', 'sprintTakt']) && ['zauber', 'gegner', 'schuesse', 'marken', 'wurzeln', 'felder', 'schilde', 'kugeln', 'urnen', 'truemmer', 'gruppen'].every(k => Array.isArray(S[k])) && S.gaben && Object.keys(S.gaben).every(g => G.Waffen.GABEN[g]) && S.zauber.every(z => G.Zauber.ZAUBER[z.id]) && S.gegner.every(e => G.KI.gegner.ARTEN[e.art]) && ['lauf', 'karten', 'tausch', 'ende'].includes(S.phase); }
  G.Stand = {
    VERSION, neu,
    // Zurück auf Anfang. Ton und Gelerntes bleiben
    zuruecksetzen: s => Object.assign(s, { bilanz: leer(), naechte: 0, lauf: null }),
    // Neuer Ort für den nächsten Aufbruch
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
      if (Number.isInteger(s.naechte)) aus.naechte = s.naechte;
      for (const k in n.bilanz) for (const w in n.bilanz[k]) { const b = s.bilanz && s.bilanz[k] && s.bilanz[k][w]; if (b && zahlen(b, ['versuche', 'siege', 'beste'])) aus.bilanz[k][w] = b; }
      if (s.lauf) { let gut = false; try { gut = laufGut(s.lauf); } catch (e) { /* kaputt */ } if (gut) aus.lauf = s.lauf; else meldung = 'laufweg'; }
      return { stand: aus, meldung };
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
