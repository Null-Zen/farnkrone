// Macht aus den Ereignissen der Regeln sichtbare und hörbare Wirkungen. Nichts davon beeinflusst das Spiel.
(function (G) {
  'use strict';
  const Gu = G.Gunst, ton = n => G.Ton.spiele(n);
  const neu = () => ({ dt: 0, stoss: 0, ringe: [], leichen: [], spuren: [], hiebe: [], funken: [], zahlen: [], blitz: null, ende: null, schleier: null, schleierT: 0, blende: 1, spurT: 0, halt: 0, lupe: 0, ruft: 0, glanz: 0, atem: 0 });
  // Woraus die Funken bestehen
  const ERDE = ['a8784a', '7a5138', '7cc650'], KORN = ['eec452', 'b8882e', 'fce47c'], STEIN = ['9ba8d0', '7580b0', '585d92'], GOLD = ['ffd060', 'fff0a8', 'f4f6ff'], FEUER = ['ff8a3c', 'ffe06a', 'f4f6ff'], WIND = ['7fd4ff', 'f4f6ff'], KLANG = ['d6a2ff', 'f4f6ff'], GRUEN = ['9be564', 'f4f6ff'], THYMIAN = ['c69af0', 'e6ccfc', '9c70d6'], LAUB = ['78c04a', 'c2e868', 'e8b04a'], BIRKE = ['faf6ea', 'c8bfbe', '8f6a48'], GLUECK = ['ffe9a8', 'f4f6ff', 'ffd060'];
  const STOFF = { wolf: ['7580b0', '585d92', 'c5d0ea'], strolch: ['a8784a', 'c23a46', '7a5138'], wilderer: ['5f9a4a', 'a8784a', '3f8a3c'], zuendler: ['ff8a3c', 'e8b04a', '7a5138'], schildner: ['9ba8d0', 'c23a46', 'f4f6ff'], scheuche: KORN, puppe: KORN, ritter: ['9ba8d0', 'c23a46', 'ffd060'], zoellner: ['c23a46', 'f4f6ff', 'ffd060'], dornfels: ['9ba8d0', 'c23a46', 'ffd060'], hasso: ['a8784a', '5f9a4a', 'f4f6ff'] };
  const FARBE = { schwert: 'f4f6ff', klingenwelle: 'c5d0ea', glut: 'ff8a3c', topf: 'ff8a3c', fass: 'ffb060', anprall: '7fd4ff', rempler: 'c5d0ea', stamm: 'eae2d4', feuerstein: 'ffb84a', feder: '72baf8' };
  const farbeVon = q => FARBE[q] || (Gu.GABEN[q] && Gu.GABEN[q].von ? Gu.LEUTE[Gu.GABEN[q].von].farbe : 'f4f6ff');
  // Der Schwung trägt die Farbe der Gabe, die auf dem Platz liegt
  const platzFarbe = (S, platz, sonst) => { const id = Gu.imPlatz(S, platz); return id ? Gu.LEUTE[Gu.GABEN[id].von].farbe : sonst; };
  let w = neu(); const zu = (a, b) => a + Math.random() * (b - a);
  function funken(x, y, n, f, kraft = 3, hoch = 0.5, g = 2) { for (let i = 0; i < n && w.funken.length < 260; i++) { const a = zu(0, 6.28), v = zu(0.3, 1) * kraft; w.funken.push({ x, y, z: hoch, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: zu(1, 4), t: 0, dauer: zu(0.25, 0.6), f: Array.isArray(f) ? f[i % f.length] : f, g }); } }
  const ring = (x, y, r, f, dauer = 0.35) => w.ringe.push({ x, y, r, f, t: 0, dauer }), stoss = v => { w.stoss = Math.max(w.stoss, v); }, halt = v => { w.halt = Math.max(w.halt, v); };
  const zahl = (x, y, v, f, gross = 1) => { if (w.zahlen.length > 44) w.zahlen.shift(); w.zahlen.push({ x: x + zu(-0.3, 0.3), y: y - 0.9 + zu(-0.15, 0.15), v: String(v), f, gross, t: 0, dauer: gross > 1 ? 0.85 : 0.6 }); };
  const staub = (x, y, n = 6) => funken(x, y, n, ERDE, 2, 0.1);
  // Feiner Duft, der aufsteigt, ohne zu fallen
  const duft = (x, y, n) => { for (let i = 0; i < n && w.funken.length < 260; i++) w.funken.push({ x: x + zu(-0.35, 0.35), y: y - 0.1, z: zu(0.5, 0.9), vx: zu(-0.3, 0.3), vy: 0, vz: zu(4, 6.5), t: 0, dauer: zu(0.6, 1.1), f: THYMIAN[i % 3], g: 2 }); };
  const TUN = {
    // ---------- Geschichte ----------
    rede: e => ton(e.wer === 'dornfels' ? 'redetief' : e.wer === 'lied' ? 'lied' : 'rede'), knopf: e => { funken(e.x, e.y, 6, GOLD, 2, 0.8); ton('knopf'); }, erschrickt: e => { duft(e.x, e.y, 14); ton('fiept'); }, niest: e => { funken(e.x, e.y, 5, THYMIAN, 2.5, 0.8, 1); ton('niest'); }, huepft: e => { duft(e.x, e.y, 5); ton('fiept'); }, duftet: e => duft(e.x, e.y, 5), schlaeft: () => ton('schlaeft'), scharrt: e => { funken(e.x, e.y, 4, ERDE, 2.6, 0.1); ton('scharrt'); },
    raschelt: e => { funken(e.x, e.y, 3, LAUB, 1.6, 0.5); ton('raschelt'); }, farn: e => { funken(e.x, e.y, 34, LAUB, 5, 0.5, 3); ton('raschelt'); ton('karten'); }, rums: e => { funken(e.x, e.y, 26, LAUB, 5, 0.9, 3); stoss(0.5); ton('wucht'); ton('fiept'); }, auf: e => { funken(e.x, e.y, 10, GLUECK, 2.5, 0.5); ton('truhe'); }, feuer: e => { funken(e.x, e.y, 20, FEUER, 3, 0.3); ton('lunte'); ton('topf'); }, abend: () => ton('abend'),
    fund: e => { for (let i = 1; i < 6; i++) funken(e.x0 + (e.x - e.x0) * i / 6, e.y0 + (e.y - e.y0) * i / 6, 2, ERDE, 1.6, 0.1); funken(e.x, e.y, 10, GLUECK, 2.5, 0.2); ton('fund'); }, nimmt: e => { w.blitz = { x: e.x, y: e.y, f: 'ffe9a8', t: 0.5 }; ring(e.x, e.y, 2, 'ffe9a8', 0.4); funken(e.x, e.y, 30, GLUECK, 5, 0.6, 3); ton('truhe'); }, versinkt: e => { staub(e.x, e.y, 10); ton('scharrt'); },
    atem: () => { w.atem = 3; stoss(0.25); ton('atem'); }, holz: e => { funken(e.x, e.y, 24, BIRKE, 5, 0.6, 3); stoss(0.4); ton('holz'); }, sinkt: () => { w.ende = 0; w.lupe = 0.5; ton('sinkt'); },
    // ---------- Prolog ----------
    herz: e => { if (e.gross) { ring(e.x, e.y, 9, 'ffe9a8', 1.3); ring(e.x, e.y, 6, 'ffd060', 1); stoss(0.3); ton('herz'); } else { ring(e.x, e.y, 2, 'c69af0', 0.4); ton('herzklein'); } }, gelernt: e => { ring(e.x, e.y, 2, 'ffe9a8', 0.4); funken(e.x, e.y, 18, GLUECK, 4, 0.8); ton('fund'); }, klaps: e => { staub(e.x, e.y, 10); stoss(0.35); ton('wucht'); }, plumpst: e => { staub(e.x, e.y, 22); stoss(0.5); ton('einschlag'); },
    feder: e => { funken(e.x, e.y, 16, ['f4f6ff', 'eae2d4'], 3, 0.7, 2); ton('gans'); }, gefangen: e => { funken(e.x, e.y, 14, GLUECK, 3.5, 0.8); ton('gans'); ton('fund'); }, schnattert: () => ton('gans'), glockeweit: () => ton('glocke'), fiedel: () => ton('fiedel'), saite: () => ton('saite'), heult: () => ton('heult'), bebt: () => { stoss(1); w.atem = 3; ton('atem'); ton('grollen'); }, knarrt: e => { stoss(0.3); funken(e.x, e.y - 1, 3, LAUB, 2, 2.4, 1); ton('knarrt'); },
    stuerzt: e => { stoss(1.3); halt(0.06); for (let k = -3; k < 4; k++) { staub(e.x + k, e.y + 0.4, 7); funken(e.x + k, e.y, 8, k < 0 ? LAUB : BIRKE, 5, 0.8, 3); } ton('findling'); ton('holz'); },
    // ---------- Kampf ----------
    geblockt: e => { funken(e.x, e.y, 16, ['f4f6ff', 'ffe9a8', 'c5d0ea'], 5.5, 0.6); ring(e.x, e.y, 1.3, 'fff0c8', 0.25); halt(0.07); stoss(0.4); w.hiebe.push({ x: e.x - Math.cos(e.w) * 0.5, y: e.y - Math.sin(e.w) * 0.5, w: e.w, r: 1.1, halb: 1.2, f: 'ffe9a8', t: 0, dauer: 0.22 }); ton('geblockt'); },
    kommt: () => ton('kommt'), landet: e => { staub(e.x, e.y, 6); ring(e.x, e.y, 0.8, 'c5d0ea', 0.2); }, sprung: () => ton('sprung'), weicht: e => { staub(e.x, e.y, 9); ton('sprung'); }, sturm: e => ton(e.gross ? 'sturm' : 'sprung'), wurf: () => ton('wurf'), grollen: () => ton('grollen'), schuss: e => ton(e.art === 'kraehe' ? 'kraehe' : e.art === 'klinge' ? 'schwert' : 'pfeil'),
    wucht: e => { staub(e.x, e.y, 8); ring(e.x, e.y, e.r, 'f58a5c', 0.25); stoss(0.22); ton('wucht'); },
    hieb: e => { w.hiebe.push({ x: e.x, y: e.y, w: e.w, r: e.r, halb: 1.6, f: 'ff5a5a', t: 0, dauer: 0.24 }); stoss(0.3); ton('schwer'); },
    rundschlag: e => { w.hiebe.push({ x: e.x, y: e.y, w: 0, r: e.r, halb: 3.14, f: 'ff5a5a', t: 0, dauer: 0.34 }); staub(e.x, e.y, 14); stoss(0.55); ton('schwer'); },
    schlagbaum: e => { for (let k = 0.8; k < e.l; k += 0.6) funken(e.x + Math.cos(e.w) * k, e.y + Math.sin(e.w) * k, 3, ERDE, 2, 0.1); stoss(0.7); ton('einschlag'); },
    erdstoss: e => { staub(e.x, e.y, 20); stoss(0.8); ton('findling'); }, ruft: e => { ton('boss'); stoss(0.5); },
    splittert: e => funken(e.x, e.y, 3, e.eigen ? 'c5d0ea' : 'c99a68', 2, 0.5, 1),
    einschlag: e => { if (e.art === 'topf') { funken(e.x, e.y, 16, FEUER, 4, 0.2); ring(e.x, e.y, e.r, 'ff8a3c', 0.3); ton('topf'); } else { staub(e.x, e.y, 8); if (e.art === 'sack') funken(e.x, e.y, 6, GOLD, 3); ring(e.x, e.y, e.r, 'f58a5c', 0.28); ton(e.art === 'schwert' ? 'gedeckt' : 'wucht'); } stoss(0.3); },
    findling: e => { stoss(1); halt(0.08); funken(e.x, e.y, 34, STEIN, 6, 1.2, 3); ring(e.x, e.y, 2.2, 'c5d0ea', 0.4); ton('findling'); }, lunte: () => ton('lunte'),
    explosion: e => { const f = e.von === 'fass'; funken(e.x, e.y, f ? 40 : 18, FEUER, f ? 7 : 5, 0.5, f ? 3 : 2); ring(e.x, e.y, e.r, 'ff8a3c', 0.35); ring(e.x, e.y, e.r * 0.6, 'ffe06a', 0.25); w.blitz = { x: e.x, y: e.y, f: 'ff8a3c', t: f ? 0.5 : 0.25 }; stoss(f ? 0.9 : 0.35); ton(f ? 'findling' : 'explosion'); },
    // Techniken
    holtaus: () => ton('spannt'), geladen: e => { w.glanz = 0.5; ring(e.x, e.y, 2.4, 'ffe9a8', 0.4); ring(e.x, e.y, 1.5, 'ffffff', 0.25); funken(e.x, e.y, 22, GLUECK, 5, 0.6); stoss(0.3); ton('geladen'); }, verpufft: e => { funken(e.x, e.y, 8, ['9ba8d0', 'c5d0ea'], 1.6, 0.4); ton('verpufft'); }, umgefallen: e => { staub(e.x, e.y, 14); stoss(0.6); ton('sinkt'); },
    rempelt: e => { halt(0.035); stoss(0.35); staub(e.x, e.y, 9); funken(e.x, e.y, 8, ['f4f6ff', 'c5d0ea'], 5); ton('wucht'); },
    gedeckt: e => { funken(e.x - Math.cos(e.w) * 0.5, e.y - Math.sin(e.w) * 0.5, 5, ['c5d0ea', 'fff0a8'], 4); ton('gedeckt'); }, schildweg: e => { funken(e.x, e.y, 14, GOLD, 5); halt(0.05); ton('gebrochen'); }, spur: e => { funken(e.x, e.y, 10, GRUEN, 4); },
    treffer(e, S) {
      const schwer = ['schluss', 'rund', 'wucht'].includes(e.schlag) || !!S.technik && e.schlag === 'stich', f = e.krit ? 'ffd060' : farbeVon(e.quelle); zahl(e.x, e.y, e.wert, f, e.krit ? 2 : 1); if (e.still) return;
      funken(e.x, e.y, e.krit ? 12 : e.schlag === 'wucht' ? 16 : schwer ? 9 : 4, e.panzer ? GOLD : [f, 'ffd060'], schwer ? 4.5 : 3); if (e.krit) { halt(0.04); stoss(0.3); ton('krit'); } else ton(schwer ? 'wucht' : 'treffer');
    },
    gebrochen: e => { funken(e.x, e.y, 26, GOLD, 6, 0.8, 3); ring(e.x, e.y, 1.6, 'ffd060', 0.35); halt(0.09); stoss(0.6); ton('gebrochen'); }, bricht: e => { funken(e.x, e.y, 6, 'f4f6ff', 4); }, prall: e => { stoss(0.5); funken(e.x, e.y, 12, ERDE, 4); ton('wucht'); }, anprall: e => { stoss(0.3); funken(e.x, e.y, 9, WIND, 4); ton('wucht'); },
    // Hasso fällt nicht, er rennt ohne Hose davon
    flieht: e => { w.lupe = 1.2; stoss(0.8); staub(e.x, e.y, 24); funken(e.x, e.y, 30, STOFF.hasso, 6, 0.6, 3); ton('findling'); ton('wurf'); },
    schlinge: e => { ring(e.x, e.y, 1.1, e.wer === 'hasso' ? 'ffd060' : 'ff5a5a', 0.3); staub(e.x, e.y, 8); ton('wurf'); if (e.wer === 'hasso') { stoss(0.6); w.lupe = 0.5; ton('krit'); } },
    ruftleute: () => ton('grollen'), stille: () => ton('atem'), hauch: e => { ring(e.x, e.y, 5, 'bfe8ff', 1.1); ring(e.x, e.y, 3, 'f4f6ff', 0.8); funken(e.x, e.y, 30, ['bfe8ff', 'f4f6ff', '9be564'], 3, 1.1, 2); stoss(0.3); ton('atem'); },
    tod(e) { if (e.art === 'hasso') return; const gross = e.art === 'zoellner' || e.art === 'dornfels'; w.leichen.push({ art: e.art, x: e.x, y: e.y, t: 0 }); funken(e.x, e.y, gross ? 44 : e.haupt ? 22 : 10, STOFF[e.art], gross ? 7 : 3.5, 0.5, gross ? 3 : 2); ton(gross ? 'findling' : 'tod'); if (gross || e.letzter) { w.lupe = gross ? 1.1 : 0.55; stoss(gross ? 1 : 0.4); } },
    rufbereit: e => { w.glanz = 1; ton('rufbereit'); }, ausholen: (e, S) => ton(e.art === 'stich' ? 'stich' : ['hieb', 'rueck'].includes(e.art) && !(S.technik && S.technik.waffe === 'zwei') ? 'schwert' : 'schwer'),
    ruf(e, S) { const f = Gu.LEUTE[Gu.GABEN[e.id].von].farbe; w.ruft = 0.45; halt(0.12); w.blitz = { x: e.x, y: e.y, f, t: 0.7 }; ring(e.x, e.y, e.id === 'gelaeut' ? 12 : 4, f, e.id === 'gelaeut' ? 0.7 : 0.45); if (e.id === 'gelaeut') ring(e.x, e.y, 8, 'f4f6ff', 0.55); funken(e.x, e.y, 30, [f, 'f4f6ff'], 7, 0.6, 3); stoss(0.7); ton('ruf'); if (e.id === 'gelaeut') ton('glocke'); },
    schlag(e, S) {
      const A = G.Schwert.werte(S, e.art), schluss = e.art === 'schluss', f = e.art === 'wucht' ? 'ffe06a' : platzFarbe(S, schluss ? 'schluss' : 'hieb', 'dfe8ff');
      w.hiebe.push({ held: true, art: e.art, w: e.w, r: A.reich + 0.15, halb: (A.halb || 0) * (e.art === 'rueck' ? -1 : 1), breit: A.breit, f: e.art === 'stich' ? platzFarbe(S, 'dash', 'dfe8ff') : f, t: 0, dauer: e.art === 'wucht' || e.art === 'rund' ? 0.34 : schluss ? 0.26 : 0.18 });
      if (schluss && e.n) { halt(0.055); stoss(0.32); } if (e.art === 'rund') { staub(e.x, e.y, 10); if (e.n) { halt(0.04); stoss(0.3); } }
      if (e.art === 'wucht') { staub(e.x + Math.cos(e.w) * 1.4, e.y + Math.sin(e.w) * 1.4, 16); ring(e.x, e.y, A.reich, 'ffe06a', 0.3); stoss(e.n ? 0.75 : 0.4); if (e.n) halt(0.1); ton('einschlag'); }
    },
    sprint: e => { staub(e.x, e.y, 7); ton('sprint'); }, nachgeladen: () => {}, wind: e => { ring(e.x, e.y, e.r, '7fd4ff', 0.35); funken(e.x, e.y, 16, WIND, 7); ton('wind'); }, boee: () => ton('wind'), klang: e => { ring(e.x, e.y, e.r, 'd6a2ff', 0.4); ring(e.x, e.y, e.r * 0.65, 'f4f6ff', 0.3); if (e.glocke) { staub(e.x, e.y, 8); stoss(0.3); } ton('glocke'); }, falke: e => { funken(e.x, e.y, 9, GRUEN, 4); ton('falke'); }, nachklang: e => { ring(e.x, e.y, 0.9, 'd6a2ff', 0.3); ton('nachklang'); },
    abgewehrt: e => { ring(e.x, e.y, 1.4, 'ffb060', 0.4); funken(e.x, e.y, 20, GOLD, 5); halt(0.06); ton('gedeckt'); },
    verletzt: e => { funken(e.x, e.y, 12, ['c23a46', 'e85a50'], 4); zahl(e.x, e.y, e.wert, 'ff5a5a', 2); stoss(0.6); halt(0.07); w.schleierT = 0.24; ton('verletzt'); },
    engel: e => { w.lupe = 0.9; w.blitz = { x: e.x, y: e.y, f: 'd6a2ff', t: 0.9 }; ring(e.x, e.y, 4, 'd6a2ff', 0.7); funken(e.x, e.y, 40, KLANG, 6, 0.6, 3); ton('glocke'); ton('heilung'); }, heilung: e => { zahl(e.x, e.y, e.wert, '7cf0a0', e.wert > 9 && !e.kugel ? 2 : 1); funken(e.x, e.y, e.kugel ? 6 : 20, ['7cf0a0', 'f4f6ff'], 2, 0.8); ton('heilung'); },
    muenze: e => { funken(e.x, e.y, 3, GOLD, 1.5, 0.8); ton('muenze'); }, beutel: e => { funken(e.x, e.y, 24, GOLD, 4, 0.8); ton('truhe'); }, urne: e => { funken(e.x, e.y, 9, ['a36a48', 'c07c30', '7a4a38'], 3, 0.3); ton('urne'); }, boss: () => { ton('boss'); stoss(0.6); },
    gewaehlt: e => { w.blitz = { x: e.x, y: e.y, f: e.f, t: 0.6 }; ring(e.x, e.y, 2.6, e.f, 0.45); funken(e.x, e.y, 34, [e.f, 'f4f6ff'], 6, 0.6, 3); ton('truhe'); },
    geschafft: () => ton('geschafft'), lohn: e => { funken(e.x, e.y, 26, GOLD, 4, 0.8); w.blitz = { x: e.x, y: e.y, f: 'ffd060', t: 0.5 }; }, wahl: () => ton('karten'), gekauft: () => ton('muenze'), weiter: () => ton('weiter'),
    tor(e, S) { for (const q of G.Level.von(S).sperren.alle) if (!G.Level.von(S).sperren.hinten.includes(q)) staub(q.x, q.y, 3); stoss(0.25); ton('tor'); }, ende: e => { w.ende = 0; if (!e.sieg) w.lupe = 0.8; ton(e.sieg ? 'sieg' : 'tot'); }
  };
  G.Wirkung = {
    farbeVon, platzFarbe,
    // Wie schnell das Spiel gerade läuft: 0 bei einem kurzen Innehalten nach schweren Treffern, langsam beim letzten Gegner. Nur Anzeige, die Regeln merken nichts davon
    tempo(dt) { if (w.halt > 0) { w.halt -= dt; return 0; } if (w.lupe > 0) { w.lupe -= dt; return 0.35; } return 1; },
    zuruecksetzen() { w = neu(); }, aus(l, S) { for (const e of l) if (TUN[e.a]) TUN[e.a](e, S); },
    // Blende zwischen zwei Orten: 1 ist schwarz
    blenden(v) { w.blende = v; }, blende: () => w.blende,
    weiter(S, dt) {
      w.dt = dt; if (w.blitz && (w.blitz.t -= dt) <= 0) w.blitz = null; w.stoss = Math.max(0, w.stoss - dt * 3); w.ruft = Math.max(0, w.ruft - dt); w.glanz = Math.max(0, w.glanz - dt); w.atem = Math.max(0, w.atem - dt); if (w.ende != null) w.ende += dt; w.schleierT = Math.max(0, w.schleierT - dt);
      w.schleier = w.blende > 0 ? [0.04, 0.03, 0.09, w.blende] : w.schleierT > 0 ? [0.76, 0.16, 0.2, w.schleierT * 0.95] : null;
      for (const [n, d] of [['ringe', 0], ['leichen', 1.6], ['spuren', 0.28], ['hiebe', 0], ['zahlen', 0], ['funken', 0]]) { for (const q of w[n]) q.t += dt; w[n] = w[n].filter(q => q.t < (d || q.dauer)); }
      if (S.held.kraft > 0 && Math.random() < dt * (20 + 40 * S.held.kraft)) w.funken.push({ x: S.held.x + zu(-0.8, 0.8), y: S.held.y + zu(-0.4, 0.4), z: 0, vx: 0, vy: 0, vz: zu(3, 5.5), t: 0, dauer: 0.5, f: Math.random() < 0.5 ? 'ffe9a8' : 'ffd060', g: 2 });
      for (const s of S.staemme || []) if (s.t >= 0 && Math.random() < dt * 30) funken(s.x + zu(-1.2, 1.2), s.y, 1, ERDE, 1.5, 0.1);
      for (const q of w.funken) { q.x += q.vx * dt; q.y += q.vy * dt; q.z = Math.max(0, q.z + q.vz * dt); q.vz -= 11 * dt; }
      if (S.held.sprint > 0) { w.spurT -= dt; if (w.spurT <= 0) { w.spurT = 0.025; w.spuren.push({ x: S.held.x, y: S.held.y, n: G.Leinwand.heldBild(S, null), f: platzFarbe(S, 'dash', '9ba8d0'), t: 0 }); } } return w;
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
