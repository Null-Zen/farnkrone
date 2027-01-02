// Die Auswahl für die Testphase: an jede Stelle der Geschichte springen oder gleich gegen einen der Großen antreten.
// S.sprung merkt sich, wo jemand eingestiegen ist. Solche Läufe zählen nicht für Bestzeiten, und der Bericht nennt den Sprung.
(function (G) {
  'use strict';
  const { zahl, waehle } = G.Zufall, Gu = G.Gunst, Ge = () => G.Geschichte;
  // Die Geschichte der Reihe nach: was nach jedem Ort gesagt ist und was sich geändert hat. Wer springt, hat alles davor erlebt und nichts verpasst
  // fund: Dort hat Quendel etwas freigescharrt. tun: was sonst bleibt
  const FOLGE = [
    { ort: 'farn', gesehen: ['morgens', 'stroh', 'hindurch', 'steh', 'gretes', 'schild', 'haelt', 'kratzer', 'los'], tun: S => { S.technik.ausholen = true; } },
    { ort: 'schulterau', gesehen: ['horchtag', 'mutter', 'gans', 'feder', 'gefangen', 'hinlegen', 'herz', 'herz2', 'gehoert'] },
    { ort: 'abend', gesehen: ['saite', 'bebt', 'birke', 'woelfe', 'vorbei'] },
    { ort: 'wurzel', gesehen: ['bein', 'kalb', 'blass', 'auftrag', 'schal'] },
    { ort: 'fuss', gesehen: ['erinnert', 'kommst', 'knopf', 'halt'], tun: S => { S.g.knoepfe--; } },
    { ort: 'wald1', fund: true, gesehen: ['was', 'name'] },
    { ort: 'hang', fund: true, gesehen: ['spur', 'pfad'], tun: S => { S.g.offen = true; } },
    { ort: 'lichtung', gesehen: ['kirschen', 'busch', 'kirsche'], tun: S => { S.g.kirsche = true; S.held.voll += Ge().WERTE.kirsche; } },
    { ort: 'wald2', fund: true, gesehen: ['nach'] },
    { ort: 'steg', gesehen: ['steg', 'schlaf', 'wach'] },
    { ort: 'wald3', fund: true },
    { ort: 'kamm', gesehen: ['strolche', 'baum'] },
    { ort: 'linde', gesehen: ['hohl', 'tasche', 'eimer', 'lied'], tun: S => { Object.assign(S.g, { tasche: true, feuer: 1, tag: 2 }); S.funde = []; } },
    { ort: 'linde', tag: 2, gesehen: ['morgen', 'aufbruch', 'wege'] },
    { ort: 'pirsch', fund: true, gesehen: ['hufe'] },
    { ort: 'hochsitz', gesehen: ['dieb', 'wilda', 'spur_wolf', 'spur_stiefel', 'spur_huf', 'lehre', 'frag'], tun: S => { S.g.tragen = 1; S.gaben[waehle(S, G.Begegnungen.GABEN)] = { r: G.Begegnungen.RANG, s: 1 }; } },
    { ort: 'senke', fund: true, gesehen: ['trichter'] },
    { ort: 'ohrenbach', gesehen: ['ohr', 'ohr2'] },
    { ort: 'gesa', gesehen: ['gesa', 'knoepfe', 'hirsche', 'wachlied'], tun: S => { S.g.knoepfe--; } },
    { ort: 'koehler1', fund: true, gesehen: ['rauch', 'koehler', 'quelle'] },
    { ort: 'koehler2' }
  ];
  // Kennung: [Aufschrift, Ort, mehr]. gaben: So viele hat man auf der Reise bis dorthin etwa bekommen
  const ABSCHNITTE = [
    { name: 'Prolog', ziele: { farn: ['Farnlichtung', 'farn'], schulterau: ['Schulterau', 'schulterau'], abend: ['Der Abend', 'abend'], wurzel: ['Birkenwurzel', 'wurzel'] } },
    { name: 'Erster Tag', ziele: { nackensteig: ['Nackensteig', 'fuss'], hang: ['Rutschhang', 'hang'], steg: ['Birkensteg', 'steg'], kamm: ['Kamm', 'kamm'], linde: ['Rastlinde', 'linde'] } },
    { name: 'Zweiter Tag', ziele: { morgen: ['Der Morgen', 'linde', { tag: 2 }], hochsitz: ['Hochsitz', 'hochsitz'], ohrenbach: ['Ohrenbach', 'ohrenbach'], koehler: ['Köhler', 'koehler1'] } },
    { name: 'Bosskämpfe', ziele: { hasso: ['Hasso Schlinge', 'koehler2', { boss: true }], zoellner: ['Der Zöllner', 5, { boss: true, gaben: 4 }], dornfels: ['Ritter Dornfels', 11, { boss: true, gaben: 7 }] } }
  ];
  const ZIELE = Object.assign({}, ...ABSCHNITTE.map(a => a.ziele));
  const reise = id => typeof ZIELE[id][1] === 'number';

  function geschichte(id, saat, wuerfel) {
    const S = Ge().neu(saat, wuerfel), g = S.g, [, ort, mehr = {}] = ZIELE[id], bis = FOLGE.findIndex(q => q.ort === ort && (q.tag || 1) === (mehr.tag || 1)), vor = FOLGE.slice(0, bis);
    for (const q of vor) {
      if (Ge().ORTE[q.ort].art === 'kampf') g.ruhig[q.ort] = 1; for (const n of q.gesehen || []) g.gesehen[n] = 1;
      if (q.fund) { const l = Object.keys(Gu.FUNDE).filter(f => !S.funde.includes(f)); S.funde.push(waehle(S, l)); } if (q.tun) q.tun(S);
    }
    S.held.leben = S.held.voll; S.rede = null; Ge().betreten(S, ort, mehr.tag ? 'schlaf' : null); S.held.dashs = G.Kampf.vorrat(S); return S;
  }
  // Ein Großer der Reise, mit gewürfelten Gaben, als hätte man den Weg dorthin gespielt
  function boss(id, saat, wuerfel) {
    const S = G.Kampf.neu(saat, wuerfel), [, nr, { gaben }] = ZIELE[id]; for (let i = 0; i < gaben; i++) { const l = Gu.ziehen(S, waehle(S, Object.keys(Gu.LEUTE)), false); if (l.length) Gu.nehmen(S, l[0]); }
    if (nr > 5) { S.kunst.push(waehle(S, Object.keys(G.Schwert.KUNST))); S.held.voll += 25; S.held.leben = S.held.voll; }
    S.ort.nr = nr - 1; S.wege = [{ art: G.Level.REISE[nr], lohn: nr > 5 ? 'boss' : 'stein', haupt: false }]; S.ziel = 0; G.Kampf.wechseln(S); S.held.dashs = G.Kampf.vorrat(S); return S;
  }
  G.Auswahl = {
    ABSCHNITTE, ZIELE, FOLGE, reise,
    springen(id, saat, wuerfel = saat) { const S = (reise(id) ? boss : geschichte)(id, saat, wuerfel); S.sprung = id; return S; },
    // Wer aus der Auswahl direkt in einen Bosskampf geht, beginnt ihn nach einer Niederlage gleich dort neu
    gleichNeu: S => { const z = Object.hasOwn(ZIELE, S.sprung || '') && ZIELE[S.sprung]; return !!z && !!S.g && !!z[2] && !!z[2].boss && S.g.verloren === z[1]; }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
