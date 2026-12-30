// Macht aus den Ereignissen der Regeln sichtbare und hörbare Wirkungen. Nichts davon beeinflusst das Spiel.
(function (G) {
  'use strict';
  const neu = () => ({ dt: 0, stoss: 0, ringe: [], leichen: [], spuren: [], hiebe: [], strahlen: [], funken: [], blitz: null, ende: null, schleier: null, spurT: 0, wurzeln: [] });
  // Woraus die Funken bestehen
  const ERDE = ['a8784a', '7a5138', '7cc650'], STOFF = { keiler: ['8c5a34', 'c08a50', '5a3a30'], sporling: ['cb9af2', 'f4e6c8', 'a468dc'], wurzelwicht: ['a8784a', '7cc650', '5a3a30'], raubritter: ['9ba8d0', 'c23a46', 'ffd060'], wurzelkoenig: ['a8784a', '7cc650', 'ffb84a'] };
  let w = neu(); const zu = (a, b) => a + Math.random() * (b - a);
  function funken(x, y, n, f, kraft = 3, hoch = 0.5, g = 2) { for (let i = 0; i < n && w.funken.length < 220; i++) { const a = zu(0, 6.28), v = zu(0.3, 1) * kraft; w.funken.push({ x, y, z: hoch, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: zu(1, 4), t: 0, dauer: zu(0.25, 0.6), f: Array.isArray(f) ? f[i % f.length] : f, g }); } }
  const ring = (x, y, r, f, dauer = 0.35, innen = false) => w.ringe.push({ x, y, r, f, t: 0, dauer, innen });
  const TUN = {
    treffer: e => { funken(e.x, e.y, e.stark ? 7 : 4, ['f4f6ff', 'ffd060'], 3); G.Ton.spiele('treffer'); },
    gedeckt: e => { funken(e.x - Math.cos(e.w) * 0.4, e.y - Math.sin(e.w) * 0.4, 4, ['c5d0ea', 'fff0a8'], 4); G.Ton.spiele('gedeckt'); },
    tod: e => { const letzter = G.KI.gegner.rolle(e) === 'waechter'; w.leichen.push({ art: e.art, x: e.x, y: e.y, t: 0 }); funken(e.x, e.y, letzter ? 40 : 9, STOFF[e.art], letzter ? 6 : 3); G.Ton.spiele(letzter ? 'findling' : 'tod'); if (letzter) w.stoss = 1; },
    ausholen: e => G.Ton.spiele(e.stark ? 'vergeltung' : e.waffe === 'hammer' ? 'heben' : 'schwert'),
    schlag: e => { if (e.waffe !== 'hammer') return; w.stoss = Math.max(w.stoss, e.n ? 0.5 : 0.25); if (e.n) w.halt = 0.05; ring(e.x, e.y, e.r, 'c5d0ea', 0.28); funken(e.x, e.y, e.n ? 14 : 8, ERDE, 5, 0.1); G.Ton.spiele('hammer'); },
    beben: e => { w.strahlen.push({ x: e.x, y: e.y, w: e.w, l: e.l, breit: 1.5, t: 0, riss: true }); for (let k = 0.5; k < e.l; k += 0.7) funken(e.x + Math.cos(e.w) * k, e.y + Math.sin(e.w) * k, 3, ERDE, 1.6, 0.1); },
    nachhall: e => { ring(e.x, e.y, e.r, 'ffd060', 0.4); G.Ton.spiele('boden'); }, parade: e => { funken(e.x, e.y, 7, ['f4f6ff', 'fff0a8'], 4); G.Ton.spiele('gedeckt'); },
    atem: e => { ring(e.x, e.y, 3, 'ffd060', 0.7); funken(e.x, e.y, 30, ['ffd060', 'fff0a8', 'f4f6ff'], 5, 0.5, 3); w.blitz = { x: e.x, y: e.y, f: 'ffd060', t: 0.6 }; G.Ton.spiele('sieg'); },
    sprint: e => { funken(e.x, e.y, 7, ERDE, 2, 0.1); G.Ton.spiele('sprint'); },
    verletzt: e => { funken(e.x, e.y, 10, ['c23a46', 'e85a50'], 3.5); w.stoss = Math.max(w.stoss, 0.55); w.schleierT = 0.22; G.Ton.spiele('verletzt'); },
    hieb: e => { w.hiebe.push({ x: e.x, y: e.y, w: e.w, r: e.r || (e.schwer ? 1.75 : 1.7), t: 0 }); G.Ton.spiele(e.schwer ? 'schwer' : 'hieb'); if (e.r) w.stoss = Math.max(w.stoss, 0.35); },
    schuss: e => G.Ton.spiele('schuss'), splittert: e => { funken(e.x, e.y, 3, ['c99a68', '7a4a38'], 2, 0.5, 1); },
    sturm: e => G.Ton.spiele(e.klein ? 'hieb' : 'sturm'), grollen: () => G.Ton.spiele('grollen'), prall: e => { w.stoss = 0.6; funken(e.x, e.y, 12, ERDE, 4); G.Ton.spiele('einschlag'); },
    findling: e => { w.stoss = 1; funken(e.x, e.y, 34, ['9ba8d0', '7580b0', '585d92'], 6, 1.2, 3); ring(e.x, e.y, 2.2, 'c5d0ea', 0.4); G.Ton.spiele('findling'); },
    stampfen: e => { w.stoss = 0.9; ring(e.x, e.y, e.r, 'f58a5c', 0.4); funken(e.x, e.y, 16, ERDE, 6, 0.1); G.Ton.spiele('einschlag'); }, einschlag: e => { w.stoss = Math.max(w.stoss, 0.45); ring(e.x, e.y, e.r, 'f58a5c', 0.3); funken(e.x, e.y, 9, ERDE, 4, 0.1); w.wurzeln.push({ x: e.x, y: e.y, t: 0 }); G.Ton.spiele('einschlag'); },
    steigt: e => { funken(e.x, e.y, 6, ERDE, 1.6, 0.1); G.Ton.spiele('steigt'); }, urne: e => { funken(e.x, e.y, 9, ['a36a48', 'c07c30', '7a4a38'], 3, 0.3); G.Ton.spiele('urne'); }, heilung: e => { funken(e.x, e.y, 7, ['e85a50', 'f58a5c'], 1.6, 0.8); G.Ton.spiele('heilung'); },
    schildwurf: () => G.Ton.spiele('wurf'), boden: e => { ring(e.x, e.y, e.r, 'ffd060', 0.4); G.Ton.spiele('boden'); }, lanze: e => { w.strahlen.push({ x: e.x, y: e.y, w: e.w, l: e.l, breit: e.breit, t: 0 }); G.Ton.spiele('lanze'); }, bruch: e => { ring(e.x, e.y, e.r, 'fff0a8', 0.35); funken(e.x, e.y, 14, ['ffd060', 'fff0a8'], 5); G.Ton.spiele('einschlag'); },
    aura: e => { ring(e.x, e.y, e.r, '6bf0c8', 0.35); funken(e.x, e.y, 9, ['6bf0c8', 'c5d0ea'], 4); G.Ton.spiele('aura'); }, tor: () => G.Ton.spiele('tor'), truheda: () => G.Ton.spiele('geschafft'), truhe: e => { funken(e.x, e.y, 18, ['ffd060', 'fff0a8'], 3, 0.5); G.Ton.spiele('truhe'); },
    geschafft: () => G.Ton.spiele('geschafft'), karten: () => G.Ton.spiele('karten'), boss: () => { G.Ton.spiele('boss'); w.stoss = 0.7; }, ritter: () => G.Ton.spiele('boss'), ende: e => { w.ende = 0; G.Ton.spiele(e.sieg ? 'sieg' : 'tot'); }
  };
  G.Wirkung = {
    // Kurzes Innehalten nach einem Hammerschlag, nur in der Anzeige. Gibt zurück, ob das Bild noch steht
    haelt(dt) { if (!(w.halt > 0)) return false; w.halt -= dt; return true; },
    zuruecksetzen() { w = neu(); }, aus(l) { for (const e of l) if (TUN[e.a]) TUN[e.a](e); },
    weiter(S, dt) {
      w.dt = dt; if (w.blitz && (w.blitz.t -= dt) <= 0) w.blitz = null; w.stoss = Math.max(0, w.stoss - dt * 3); if (w.ende != null) w.ende += dt; w.schleierT = Math.max(0, (w.schleierT || 0) - dt); w.schleier = w.schleierT > 0 ? [0.76, 0.23, 0.27, w.schleierT] : null;
      for (const [n, d] of [['ringe', 0], ['leichen', 1.6], ['spuren', 0.25], ['hiebe', 0.2], ['strahlen', 0.3], ['wurzeln', 0.65], ['funken', 0]]) { for (const q of w[n]) q.t += dt; w[n] = w[n].filter(q => q.t < (d || q.dauer)); }
      for (const q of w.funken) { q.x += q.vx * dt; q.y += q.vy * dt; q.z = Math.max(0, q.z + q.vz * dt); q.vz -= 11 * dt; }
      if (S.held.sprint > 0) { w.spurT -= dt; if (w.spurT <= 0) { w.spurT = 0.035; w.spuren.push({ x: S.held.x, y: S.held.y, n: G.Leinwand.heldBild(S, null), t: 0 }); } } return w;
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
