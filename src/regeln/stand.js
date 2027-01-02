// Spielstand: lesen, prüfen, umwandeln, schreiben. Alte Fassungen werden umgewandelt, Unlesbares verworfen.
(function (G) {
  'use strict';
  const VERSION = 6;
  // weit: wie viele Orte die beste Reise geschafft hat
  const leer = () => ({ versuche: 0, siege: 0, beste: 0, weit: 0 });
  // lauf: die angefangene Reise, geschichte: die Geschichte. getroffen: wie oft der Knappe schon wem begegnet ist. zufall würfelt für jede Reise neue Orte
  const neu = saat => ({ version: VERSION, zufall: saat | 0, optionen: { ton: true }, gelernt: { laufen: false, sprint: false, lohn: false, wege: false, ruf: false, fund: false, kalb: false, frage: false, schlinge: false }, bilanz: leer(), getroffen: {}, reisen: 0, geschichten: 0, lauf: null, geschichte: null });
  // Umwandlungen von Fassung n nach n + 1. Wer das Format ändert, erhöht VERSION und ergänzt hier.
  // 1 → 2: Karten, Zauber und Gegner sind andere, die alte Reise und ihre Bestzeiten passen nicht mehr. Ton, Gelerntes und die Zählung der Reisen bleiben
  const UMWANDELN = { 1: s => ({ version: 2, zufall: s.zufall, optionen: s.optionen, gelernt: s.gelernt && { laufen: !!s.gelernt.laufen, sprint: !!s.gelernt.sprint }, reisen: s.naechte, lauf: s.lauf ? {} : null }),
    // 2 → 3: Die Geschichte bekommt einen eigenen Platz neben der Reise. Eine angefangene Reise läuft weiter
    2: s => Object.assign({}, s, { version: 3, geschichte: null, lauf: s.lauf && Object.assign({}, s.lauf, { funde: [], g: null }) }),
    // 3 → 4: An gewonnenen Orten bleiben zerschlagene Krüge zerschlagen, und der Bericht zählt auch Geschichten
    3: s => Object.assign({}, s, { version: 4, geschichten: s.geschichte ? 1 : 0, geschichte: s.geschichte && Object.assign({}, s.geschichte, { g: Object.assign({}, s.geschichte.g, { reste: {} }) }) }),
    // 4 → 5: Es geht hinter der Linde weiter, mit Menschen und Gaben. Wer den ersten Abend erreicht hat, macht am nächsten Morgen weiter
    4: s => Object.assign({}, s, { version: 5, geschichte: s.geschichte && Object.assign({}, s.geschichte, { leute: [], spuren: [], schlingen: [], hose: null, stille: 0, g: Object.assign({}, s.geschichte.g, { tag: 1, tragen: 0, fragen: {} }) }) }),
    // 5 → 6: Der Prolog ist da, und Jost kann ausholen. Wer schon unterwegs ist, hat beides hinter sich
    5: s => Object.assign({}, s, { version: 6, geschichte: s.geschichte && Object.assign({}, s.geschichte, { szene: { n: 0, t: 0 }, technik: { waffe: 'schwert', dash: 'stich', stossen: false, ausholen: true } }) }) };
  const zahlen = (o, k) => k.every(n => Number.isFinite(o[n])), LISTEN = ['funde', 'kunst', 'gegner', 'schuesse', 'marken', 'fallen', 'felder', 'ringe', 'falken', 'glocken', 'drops', 'urnen', 'faesser', 'truemmer', 'laden', 'wellen', 'wege'];
  const wahlGut = S => !!S.wahl && Array.isArray(S.wahl.karten) && S.wahl.karten.length > 0 && S.wahl.karten.every(k => S.wahl.art === 'stein' ? G.Schwert.KUNST[k.id] : G.Gunst.GABEN[k.id]) && (S.wahl.art !== 'gunst' || G.Gunst.LEUTE[S.wahl.von]);
  const ortGut = (o, k) => o === null || !!o && typeof o === 'object' && zahlen(o, k);
  const rumpfGut = S => !!S && typeof S === 'object' && (S.sprung === undefined || typeof S.sprung === 'string' && Object.hasOwn(G.Auswahl.ZIELE, S.sprung)) && zahlen(S, ['saat', 'zufall', 'zeit', 'nr', 'muenzen', 'welle', 'warten', 'engel', 'hart']) && S.ort && zahlen(S.ort, ['nr', 'tueren']) && G.Level.LAENDER[S.ort.land] && S.held && zahlen(S.held, ['x', 'y', 'leben', 'voll', 'w', 'cd', 'hieb', 'dashs', 'lade', 'ruf', 'folge', 'ruhe']) && (S.technik ? G.Schwert.waffe(S).schlaege : G.Schwert.SCHLAG)[S.held.schlag] && LISTEN.every(k => Array.isArray(S[k])) && S.wege.length === S.ort.tueren && ['ruhe', 'kampf', 'lohn', 'offen'].includes(S.stand) && ortGut(S.rufen, ['x', 'y', 't', 'takt', 'v'])
    && S.funde.every(f => G.Gunst.FUNDE[f]) && S.gaben && typeof S.gaben === 'object' && Object.entries(S.gaben).every(([id, g]) => G.Gunst.GABEN[id] && Number.isInteger(g.r) && Number.isInteger(g.s)) && S.kunst.every(k => G.Schwert.KUNST[k]) && S.gegner.every(e => G.KI.gegner.ARTEN[e.art]) && S.bilanz && zahlen(S.bilanz, ['besiegt', 'treffer']) && typeof S.bilanz.schaden === 'object' && !!S.bilanz.schaden;
  // Die Geschichte: dazu muss es den Ort noch geben, und Quendel muss irgendwo stehen
  const leuteGut = S => ['leute', 'spuren', 'schlingen'].every(k => Array.isArray(S[k]) && S[k].every(p => p && zahlen(p, ['x', 'y']))) && S.leute.every(p => zahlen(p, ['w', 'hoch']) && !!G.Begegnungen.NAMEN[p.wer] && (p.frage === null || !!G.Begegnungen.FRAGEN[p.frage]));
  const technikGut = T => !!T && typeof T === 'object' && !!G.Schwert.WAFFEN[T.waffe] && ['stich', 'rund', 'rempler'].includes(T.dash);
  function geschichteGut(S) {
    const g = S && S.g, O = g && G.Geschichte.ORTE[g.ort]; return !!O && rumpfGut(S) && S.ort.id === g.ort && (S.ort.fest || null) === (O.fest || null) && Number.isFinite(S.ort.saat) && ['ruhig', 'saaten', 'gesehen', 'reste', 'fragen'].every(k => g[k] && typeof g[k] === 'object') && Object.values(g.reste).every(q => q && Array.isArray(q.urnen) && Array.isArray(q.faesser)) && zahlen(g, ['knoepfe', 'still', 'rueck', 'feuer', 'tag', 'tragen']) && zahlen(S, ['da', 'abend']) && technikGut(S.technik) && ortGut(S.szene, ['n', 't']) && !!S.szene && (g.verloren === null || !!G.Geschichte.ORTE[g.verloren]) && S.wege.every(w => w.nach === null || G.Geschichte.ORTE[w.nach]) && ([null, 'alle', 'vorn', 'hinten', 'geheim'].includes(S.zu) || typeof S.zu === 'string' && !!O.fest && !!G.Level.von(S).sperren[S.zu]) && S.q && zahlen(S.q, ['x', 'y', 'w', 't', 'klemmt', 'springt', 'ruht']) && !!G.Quendel.TUN[S.q.tut] && (S.q.dann === null || !!G.Quendel.TUN[S.q.dann]) && ortGut(S.q.ziel, ['x', 'y']) && (!!S.q.ziel || !['versteckt', 'sucht', 'nickt', 'droht', 'bett', 'stöbert', 'lauscht'].includes(S.q.tut))
      && ['lager', 'tasche', 'kirsche', 'kommt', 'hose', 'brunnen'].every(k => ortGut(S[k], ['x', 'y'])) && (g.ort !== G.Geschichte.LAGER || !!S.lager && !!S.tasche) && Array.isArray(S.fundstuecke) && S.fundstuecke.every(f => G.Gunst.FUNDE[f.id]) && Array.isArray(S.staemme) && ['lauf', 'wechsel', 'abend', 'wahl'].includes(S.phase) && (S.phase !== 'wahl' || wahlGut(S)) && leuteGut(S) && (S.phase !== 'wechsel' || g.sinkt || S.ziel === -1 || !!S.wege[S.ziel]) && (!S.rede || Array.isArray(S.rede.zeilen) && !!S.rede.zeilen[S.rede.i]);
  }
  function laufGut(S) {
    return rumpfGut(S) && !S.g && !S.technik && G.Level.REISE[S.ort.nr] === S.ort.art && [null, 'alle', 'hinten'].includes(S.zu) && ortGut(S.lohn, ['x', 'y', 't']) && ortGut(S.brunnen, ['x', 'y']) && (S.stand !== 'lohn' || S.lohn && G.Level.lohn(S.lohn.art)) && ['lauf', 'wahl', 'wechsel', 'ende'].includes(S.phase) && (S.phase !== 'wahl' || wahlGut(S)) && (S.phase !== 'wechsel' || S.wege[S.ziel]);
  }
  G.Stand = {
    VERSION, neu,
    // Zurück auf Anfang. Ton und Gelerntes bleiben
    zuruecksetzen: s => Object.assign(s, { bilanz: leer(), getroffen: {}, reisen: 0, geschichten: 0, lauf: null, geschichte: null }),
    // Neue Orte für den nächsten Aufbruch
    wuerfeln(s) { const o = { zufall: s.zufall }, saat = Math.floor(G.Zufall.zahl(o) * 100000); s.zufall = o.zufall; return saat; },
    schreiben: s => JSON.stringify(s),
    // Gibt {stand, meldung} zurück. meldung: null | neu | defekt | zukunft | laufweg | geschichteweg
    lesen(text, saat) {
      if (!text) return { stand: neu(saat), meldung: 'neu' };
      let s; try { s = JSON.parse(text); } catch (e) { return { stand: neu(saat), meldung: 'defekt' }; }
      if (!s || typeof s !== 'object' || !Number.isInteger(s.version)) return { stand: neu(saat), meldung: 'defekt' };
      if (s.version > VERSION) return { stand: neu(saat), meldung: 'zukunft' };
      try { while (s.version < VERSION) { s = UMWANDELN[s.version](s); } } catch (e) { return { stand: neu(saat), meldung: 'defekt' }; }
      const n = neu(saat), aus = Object.assign({}, n, { zufall: Number.isFinite(s.zufall) ? s.zufall | 0 : n.zufall, optionen: Object.assign(n.optionen, s.optionen), gelernt: Object.assign(n.gelernt, s.gelernt) }); let meldung = null;
      for (const k of ['reisen', 'geschichten']) if (Number.isInteger(s[k])) aus[k] = s[k]; if (s.bilanz && zahlen(s.bilanz, ['versuche', 'siege', 'beste', 'weit'])) aus.bilanz = s.bilanz; if (s.getroffen && typeof s.getroffen === 'object') for (const w in G.Gunst.LEUTE) if (Number.isInteger(s.getroffen[w])) aus.getroffen[w] = s.getroffen[w];
      if (s.lauf) { let gut = false; try { gut = laufGut(s.lauf); } catch (e) { /* kaputt */ } if (gut) aus.lauf = s.lauf; else meldung = 'laufweg'; }
      if (s.geschichte) { let gut = false; try { gut = geschichteGut(s.geschichte); } catch (e) { /* kaputt */ } if (gut) aus.geschichte = s.geschichte; else meldung = 'geschichteweg'; }
      return { stand: aus, meldung };
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
