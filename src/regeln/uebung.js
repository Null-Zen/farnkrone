// Der Übungsplatz: Waffe und Techniken ausprobieren, jede für sich an- und ausschaltbar. Er gehört weder zur Geschichte noch zur Reise,
// wird nicht gespeichert, und verlieren kann man hier nicht.
(function (G) {
  'use strict';
  const { waehle } = G.Zufall, DT = G.Kampf.DT, W = G.Kampf.WERK, FEST = G.Wald.FEST.uebung;
  // Jede Zeile des Fensters: Name und was zur Wahl steht, je [Aufschrift, was es bedeutet]
  const WAHL = {
    waffe: { name: 'Waffe', werte: { schwert: ['Schwert', 'Schnell und beweglich. Beim Ausholen fängt der <b>Schild</b> einen Treffer von vorn ab, sobald der Ring golden ist.'], zwei: ['Zweihänder', 'Trifft härter und <b>einen halben Schritt</b> weiter. Dafür schlägt er langsam, bremst dich und schützt nicht.'] } },
    dash: { name: 'Nach dem Dash', werte: { stich: ['Stich', 'Der nächste Schlag trifft <b>hart</b>, aber schmal. Wölfe weichen aus, wenn sie ihn <b>kommen sehen</b>.'], rund: ['Rundumschlag', 'Der nächste Schlag trifft <b>alle rundum</b>, dafür jeden schwächer als ein Stich.'], rempler: ['Rempler', 'Der Dash wirft Gegner um. Am Boden nehmen sie <b>doppelten</b> Schaden.'] } },
    stossen: { name: 'Stoßen', werte: { aus: ['Aus', 'Schwere Schläge schieben Gegner nur ein Stück.'], an: ['An', 'Schwere Schläge schleudern Gegner fort. Prallen sie gegen etwas oder jemanden, sind sie <b>benommen</b>.'] } },
    ausholen: { name: 'Ausholen', werte: { aus: ['Aus', 'Jost schlägt auch im Stehen schnell zu.'], an: ['An', 'Stehst du, lädt Jost einen <b>Wuchthieb</b>. Läufst du los, hält er, bis der goldene Ring leer ist.'] } },
    gegner: { name: 'Gegner', werte: { puppen: ['Puppen'], woelfe: ['Wölfe'], strolche: ['Strolche'], schilde: ['Schilde'], starke: ['Hauptleute'], gemischt: ['Gemischt'] } }
  };
  const NORMAL = { waffe: 'zwei', dash: 'rund', stossen: 'an', ausholen: 'an', gegner: 'puppen' };
  const TRUPPS = { woelfe: ['wwwww'], strolche: ['sssss'], schilde: ['dddd'], gemischt: ['wwssb', 'sswwz', 'wwsdb', 'ssdwb'], starke: ['SD', 'DB', 'SB', 'DS'] };   // groß geschrieben: Hauptleute
  // Wo die Puppen stehen: zwei dicht beieinander, zwei vor etwas Festem, eine frei
  const PUPPEN = [[1.6, -1], [2.7, -0.7], [1.2, -2.6], [4.6, 1.9], [-2.6, 1.2]];
  // Was gemerkt ist, kann fehlen oder aus einer anderen Fassung stammen
  const einstellungen = o => Object.fromEntries(Object.keys(WAHL).map(k => [k, o && typeof o === 'object' && typeof o[k] === 'string' && Object.hasOwn(WAHL[k].werte, o[k]) ? o[k] : NORMAL[k]]));
  const leeren = S => { for (const k of ['gegner', 'schuesse', 'fallen', 'marken', 'ringe', 'felder', 'drops']) S[k] = []; };
  // e: Einstellungen. Waffe und Technik gelten sofort, andere Gegner kommen nach einem Augenblick
  function stellen(S, e) {
    S.technik = { waffe: e.waffe, dash: e.dash, stossen: e.stossen === 'an', ausholen: e.ausholen === 'an' }; const h = S.held; h.kraft = h.still = h.wucht = h.hieb = h.nach = h.folge = 0; h.traf = 1; h.schlag = 'hieb';
    if (S.uebung.gegner !== e.gegner) { S.uebung.gegner = e.gegner; S.uebung.laeuft = false; leeren(S); S.warten = 0.6; }
  }
  function neu(e, wuerfel) {
    const S = G.Kampf.leer(FEST.saat, wuerfel); S.ort = { nr: 2, art: 'kampf', land: 'wald', tueren: 0, fest: 'uebung', saat: FEST.saat, lohn: null, haupt: false }; S.uebung = { gegner: '', laeuft: false, t: 0, treffer: 0, faellt: false };
    const L = G.Level.von(S), r = L.raum; W.raeumen(S, L, { x: r.mx - 1, y: r.my + 0.2 }); S.urnen = []; S.faesser = []; S.zu = 'alle'; S.stand = 'kampf'; stellen(S, e); S.warten = 0.9; return S;
  }
  function aufstellen(S, L) {
    const u = S.uebung, r = L.raum; u.laeuft = true; u.t = 0; u.treffer = S.bilanz.treffer;
    if (u.gegner === 'puppen') for (const [x, y] of PUPPEN) W.setzen(S, 'puppe', r.mx + x, r.my + y); else W.truppe(S, L, waehle(S, TRUPPS[u.gegner]));
  }
  // Jost geht zu Boden und steht gleich wieder auf. Aufgeräumt wird erst am Ende des Schritts, weil gerade noch jemand zuschlägt
  function umfallen(S) { S.uebung.faellt = true; S.held.schon = 3; }
  function ablauf(S, L) {
    const u = S.uebung, h = S.held; if (h.liegt > 0) { h.liegt -= DT; if (h.liegt <= 0) { h.liegt = 0; W.heilen(S, h.voll); } return; }
    if (u.faellt) { u.faellt = u.laeuft = false; leeren(S); h.liegt = 1.3; h.hieb = h.kraft = 0; S.warten = 1; W.melden(S, { a: 'umgefallen', x: h.x, y: h.y }); return; }
    if (S.gegner.length) { u.t += DT; return; }
    if (u.laeuft) { u.laeuft = false; leeren(S); W.heilen(S, h.voll); S.warten = 2; W.melden(S, { a: 'geschafft', zeit: u.t, treffer: S.bilanz.treffer - u.treffer }); return; }
    if ((S.warten -= DT) <= 0) aufstellen(S, L);
  }
  G.Uebung = { WAHL, NORMAL, TRUPPS, PUPPEN, einstellungen, neu, stellen, ablauf, umfallen };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
