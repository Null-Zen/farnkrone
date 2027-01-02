// Der Prolog: vier Orte, bevor Jost mit dem Kalb aufbricht. Die Farnlichtung am Morgen, Schulterau am Tag, am Abend und in der Nacht.
// S.szene = { n, t }: bei welchem Schritt die Handlung an diesem Ort steht und seit wie vielen Sekunden. Quendel gibt es hier noch nicht (tut: fort), bis Jost es unter der Wurzel findet.
(function (G) {
  'use strict';
  const R = G.Raum, Be = G.Begegnungen, DT = 1 / 60, ORTE = ['farn', 'schulterau', 'abend', 'wurzel'];
  const SZENEN = {
    // Farnlichtung
    morgens: [['dornfels', 'Gürtel?'], ['jost', 'Sitzt.'], ['dornfels', 'Schwert?'], ['jost', 'Scharf.'], ['dornfels', 'Kopf?'], ['jost', 'Auch dabei.']],
    stroh: [['dornfels', 'Das da ist ein Räuber, Jost. Heute ist er aus Stroh.'], ['dornfels', 'Geh hin. Dein Schwert weiß schon, was es tun muss.']],
    hindurch: [['dornfels', 'Gut. Jetzt spring mitten durch den Räuber hindurch.'], ['dornfels', 'Gleich danach sticht dein Schwert am härtesten.']],
    steh: [['dornfels', 'Nun das Schwerste. Stell dich vor ihn und tu nichts.'], ['jost', 'Gar nichts?'], ['dornfels', 'Du holst aus, Jost. Das dauert. Der Räuber hat es nicht eilig.']],
    gretes: [['dornfels', 'Der Räuber war Gretes Frühstück.'], ['jost', 'Grete frisst ihn trotzdem, Herr.']],
    schild: [['dornfels', 'Jetzt ich, Jost. Bleib stehen und halt den Schild hoch.'], ['jost', 'Und dann hält der Schild?'], ['dornfels', 'Einen Schlag. Von vorn. Danach gehst du weg, wo der Boden rot wird.']],
    haelt: [['dornfels', 'Ja. So hält man einen Schild, Jost.']], daneben: [['dornfels', 'Das war rot, Jost.']],
    kratzer: [['dornfels', 'Oh. Ich bin besiegt.'], ['jost', 'Das war höchstens ein Kratzer, Herr.'], ['dornfels', 'Ein sehr tiefer Kratzer, Jost.']],
    los: [['dornfels', 'In Schulterau ist heute Horchtag. Der König will wissen, was man hört.'], ['jost', 'In Schulterau bin ich geboren, Herr.'], ['dornfels', 'Ich weiß. Und Grete biegt nur links ab. Wir gehen zu Fuß.']],
    // Schulterau am Tag
    horchtag: [['dornfels', 'Ich rede mit den Leuten. Dich brauche ich erst am Nachmittag, Jost.'], ['dornfels', 'Falls du hier jemanden besuchen willst.'], ['jost', 'Niemanden, Herr.']],
    mutter: [['jost', 'Da am Brunnen steht meine Mutter.'], ['jost', 'Sie hat genickt. Ich hab auch genickt.']],
    nachbar: [['nachbar', 'Groß bist du geworden, Jost.'], ['jost', 'Danke. Du auch.'], ['jost', 'Warum hab ich das gesagt?']],
    fastritter: [['kind', 'Bist du ein Ritter?'], ['jost', 'Nein. Ich trage nur seine Sachen.'], ['kind', 'Dann bist du ja fast einer.']],
    tanz: [['spielmann', 'Heute Abend spiele ich zum Tanz. Kannst du tanzen?'], ['jost', 'Nein. Ich kann gut danebenstehen.']],
    gans: [['magd', 'Halt die Gans fest, Junge! Die läuft mir an jedem Horchtag weg.']],
    feder: [['jost', 'Ich hab die Gans! Nein. Nur eine Feder.']],
    gefangen: [['magd', 'Danke. Du bist doch Marits Junge.'], ['jost', 'Ja. Früher mal.']],
    hinlegen: [['magd', 'Es geht los! Legt euch alle ins Gras und horcht auf den Hirsch.'], ['dornfels', 'Such dir einen Platz, Jost.']],
    herz: [['jost', 'Das ist das Herz vom Hirsch. So langsam.']], herz2: [['jost', 'Da schlägt noch eins. Ein kleines.']],
    gehoert: [['dornfels', 'Was hast du gehört, Jost?'], ['jost', 'Nichts, Herr.']],
    // Schulterau am Abend
    saite: [['spielmann', 'Mir ist eine Saite gerissen. Und die nächste auch!'], ['magd', 'Und die Milch ist sauer. Eben war sie noch gut!']],
    bebt: [['nachbar', 'Der Boden bewegt sich. Das hat der Hirsch noch nie gemacht.']],
    birke: [['dornfels', 'Jost! Weg von der Birke!']],
    woelfe: [['jost', 'Wölfe, Herr! Die rennen vor etwas davon.'], ['dornfels', 'Mein Bein klemmt unter der Birke. Nimm dein Schwert, Jost!']],
    nochmal: [['dornfels', 'Steh auf, Jost. Die Wölfe sind noch da.']],
    vorbei: [['jost', 'Die Wölfe sind weg, Herr.'], ['dornfels', 'Gut. Dann zieh mich unter diesem Baum hervor.']],
    // Birkenwurzel
    bein: [['dornfels', 'Mit diesem Bein reite ich nirgendwohin.'], ['jost', 'Unter der Wurzel raschelt etwas, Herr.']],
    kalb: [['jost', 'Ein Hirschkalb. Es ist noch ganz nass.'], ['jost', 'Und auf seinem Rücken wächst etwas.']],
    blass: [['dornfels', 'Das ist ein Hirschkalb.'], ['jost', 'Ja, Herr.'], ['dornfels', 'Das ist ein Hirschkalb, Jost.']],
    auftrag: [['dornfels', 'Bring das Kalb zum König, Jost. Halte nicht an. Frag nicht.'], ['dornfels', 'Und lass es nicht rufen. Wenn es ruft, wachen die Hirsche auf.']],
    schal: [['dornfels', 'Komm her, Jost. Dein Schal sitzt nicht.'], ['jost', 'Der Schal ist zu fest, Herr.'], ['dornfels', 'Ich weiß.']]
  };
  // Die Pflichtszene, mit der ein Ort zu Ende ist. Bis dahin kommt Jost hier nicht weg
  const SCHLUSS = { farn: 'los', schulterau: 'gehoert', abend: 'vorbei', wurzel: 'schal' };
  const nah = (a, b, d) => R.abstand(a, b) < d, wer = (S, n) => S.leute.find(p => p.wer === n), zu = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), weiss = (S, id) => !!S.g.gesehen[id];
  const reden = (S, id, K) => G.Geschichte.reden(S, id, K), weiter = S => { S.szene.n++; S.szene.t = 0; }, ding = (L, art) => L.objekte.find(q => q.art === art);
  // Ohne Zutun weiter zum nächsten Ort
  const blende = (S, K) => { S.ziel = 0; S.phase = 'wechsel'; S.rede = null; K.melden(S, { a: 'weiter' }); };
  // Der helle Fleck im Gras, auf den sich Jost legt, und das Loch unter der gestürzten Birke
  const fleck = (S, L) => S.g.ort === 'schulterau' && S.szene.n === 4 ? { x: L.raum.mx - 0.6, y: L.raum.my + 2.7 } : null, loch = L => { const b = ding(L, 'altbirke'); return { x: b.x + 0.3, y: b.y + 0.75 }; };
  // Wie weit die alte Birke gefallen ist: 0 steht, 1 und 2 kippt, 3 liegt
  const FALL = 1.7, birke = S => { const z = S.szene; return S.g.ort === 'wurzel' || S.g.ort === 'abend' && z.n > 3 ? 3 : S.g.ort !== 'abend' || z.n < 3 || z.t < FALL - 0.6 ? 0 : z.t < FALL - 0.25 ? 1 : 2; };
  // Steht die Birke noch, ist ihr Stamm am Boden nicht da, und umgekehrt
  const umgestuerzt = (S, L, liegt) => { S.truemmer = [ding(L, liegt ? 'altbirke' : 'birkenstamm').k]; };

  // Wer ist da, wenn Jost den Ort betritt? Läuft nach besetzen in begegnungen.js
  function besetzen(S, L) {
    const id = S.g.ort, r = L.raum, h = S.held, da = (n, x, y, mehr) => { const p = Be.person(n, r.mx + x, r.my + y, mehr); S.leute.push(p); return p; }, b = ding(L, 'altbirke'), ab = (x, y, w) => Object.assign(h, { x: r.mx + x, y: r.my + y, w });
    if (!ORTE.includes(id)) return; const aus = weiss(S, SCHLUSS[id]); if (aus) S.szene.n = 99;
    if (id === 'farn') { ab(-3.4, 0.9, 0); da('dornfels', -1.3, -0.5, { w: Math.PI * 0.8 }); da('grete', 5, -1.9); }
    if (id === 'schulterau') {
      umgestuerzt(S, L, false); da('dornfels', -9.6, 0.9, { w: 0 }); da('marit', -0.3, -1.7); da('nachbar', -5.4, -1.9); da('kind', 2.9, 1.5); da('spielmann', 3.8, -2.3, { tut: 'spielt' }); da('magd', 7, 1.3); da('gans', 3.4, 3.7, { w: Math.PI, t: 0, griff: 0 });
    }
    if (id === 'abend') {
      const schon = aus || weiss(S, 'woelfe'); umgestuerzt(S, L, schon); const d = da('dornfels', b.x - r.mx - 5.6, 1.4, { w: 0 }); if (schon) { Object.assign(d, liegtDort(b)); if (!aus) S.szene.n = 6; ab(1, 1.5, 0); return; }
      ab(b.x - r.mx - 3.4, 0.2, Math.PI); da('marit', -0.3, -1.7); da('nachbar', -1.6, 1.2); da('kind', 1, 2.2); da('spielmann', 1.4, -1.9, { tut: 'spielt' }); da('magd', -3.6, 0.4);
    }
    if (id === 'wurzel') { umgestuerzt(S, L, true); da('dornfels', b.x - r.mx - 2.6, b.y - r.my + 1.05, { tut: 'sitzt' }); da('marit', -0.3, -1.7); ab(b.x - r.mx - 4.1, b.y - r.my + 2, -0.4); h.leben = h.voll; }
  }
  const liegtDort = b => ({ x: b.x - 3.3, y: b.y + 0.72, tut: 'klemmt' });

  // Hat Jost gerade mit diesem Schlag getroffen?
  const traf = (S, e, schlag) => !!e && S.held.schlag === schlag && S.held.hieb > 0 && !!S.held.traf && e.zug === S.held.zug;
  // In welche Richtung kommt die Gans von hier aus am weitesten weg?
  function weit(S, L, p, h) { let best = 0, m = -1e9; for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8; let d = 0; while (d < 6.5 && L.frei(p.x + Math.cos(w) * (d + 0.5), p.y + Math.sin(w) * (d + 0.5), 0.4)) d += 0.5; const g = d - Math.abs(R.winkel(w, zu(h, p))) * 0.8; if (g > m) { m = g; best = w; } } return best; }
  // Die Gans läuft weg, ein wenig langsamer als Jost, und wird mit der Zeit müde. Der erste Griff bringt nur eine Feder
  function gans(S, L, p, h, K) {
    const z = S.szene, d = R.abstand(p, h), fort = (w, v) => { p.w = w; p.geht = true; return R.schieben(S, L, p, Math.cos(w) * v * DT, Math.sin(w) * v * DT, 0.25) !== -1; };
    if (p.t > 0) { p.t -= DT; p.tut = 'flattert'; if (fort(p.w, 7.5)) p.w += 2; if (p.t <= 0) { p.t = 0; p.tut = 'steht'; } return false; }
    if (d < (h.sprint > 0 ? 1.05 : 0.8)) { if (p.griff) return true; p.griff = 1; p.w = weit(S, L, p, h); p.t = 0.9; K.melden(S, { a: 'feder', x: p.x, y: p.y }); S.rede = null; reden(S, 'feder', K); return false; }
    if (d > 3.6) return false; let best = null, m = -1e9;
    for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8, x = p.x + Math.cos(w) * 1.3, y = p.y + Math.sin(w) * 1.3; if (!L.frei(x, y, 0.35)) continue; const g = Math.hypot(x - h.x, y - h.y) - Math.abs(R.winkel(w, p.w)) * 0.35; if (g > m) { m = g; best = w; } }
    if (best != null) { fort(p.w + R.winkel(best, p.w) * 0.25, z.t > 24 ? 2.8 : 4.3); if (S.zeit % 45 === 0) K.melden(S, { a: 'schnattert', x: p.x, y: p.y }); } return false;
  }
  // Am Abend, bevor die Wölfe kommen. So lange wartet der Kampf
  function vorher(S, L, K) {
    const z = S.szene, h = S.held; if (S.g.ort !== 'abend' || z.n > 5) return; z.t += DT; if (z.n < 5) S.warten = 9; const d = wer(S, 'dornfels'), b = ding(L, 'altbirke'), ruhe = !S.rede;
    if (z.n === 0) { if (S.zeit % 200 === 0) K.melden(S, { a: 'fiedel' }); if (z.t > 2.4) { for (const p of S.leute) if (p.wer === 'spielmann') p.tut = 'kaputt'; K.melden(S, { a: 'saite' }); reden(S, 'saite', K); weiter(S); } }
    else if (z.n === 1) { if (ruhe) { K.melden(S, { a: 'bebt' }); K.melden(S, { a: 'heult' }); reden(S, 'bebt', K); weiter(S); } }
    else if (z.n === 2) { if (S.zeit % 40 === 0) K.melden(S, { a: 'knarrt', x: b.x, y: b.y }); if (ruhe) { S.marken.push({ von: -2, art: 'linie', x: b.x, y: b.y, w: Math.PI, l: 6.2, breit: 2.4, t: 0, dauer: FALL, flaeche: true }); if (d) d.ziel = { x: b.x - 3.3, y: b.y + 1.2 }; reden(S, 'birke', K); weiter(S); } }
    else if (z.n === 3) {
      if (z.t < FALL) return; S.marken = S.marken.filter(m => m.von !== -2); umgestuerzt(S, L, true); K.melden(S, { a: 'stuerzt', x: b.x - 3, y: b.y }); if (d) Object.assign(d, liegtDort(b), { ziel: null });
      if (h.x > b.x - 6.6 && h.x < b.x + 0.8 && Math.abs(h.y - b.y) < 1.5) h.wy = h.y < b.y ? -12 : 12; for (const p of S.leute) if (p.wer !== 'dornfels') p.flieht = true; weiter(S);
    } else if (z.n === 4) { if (z.t > 1) { S.rede = null; reden(S, 'woelfe', K); weiter(S); } } else if (ruhe) { S.warten = 0.5; weiter(S); } else S.warten = 9;
  }
  // Wer vor den Wölfen flieht, läuft zum nächsten Haus und macht die Tür hinter sich zu
  function fliehen(S, L) { for (const p of S.leute) if (p.flieht) { const o = L.objekte.filter(q => q.art.startsWith('haus')).sort((a, c) => R.abstand(a, p) - R.abstand(c, p))[0], t = { x: o.x, y: o.y + 1.45 }; if (nah(p, t, 0.5)) p.weg = true; else if (!p.ziel) p.ziel = t; } S.leute = S.leute.filter(p => !p.weg); }

  const ABLAUF = {
    farn(S, L, K, h) {
      const z = S.szene, r = L.raum, d = wer(S, 'dornfels'), g = wer(S, 'grete'), ruhe = !S.rede; let p = S.gegner.find(e => e.art === 'puppe'), e = S.gegner.find(q => q.art === 'ritter'); z.t += DT; if (z.n > 9) return;
      // Bis zum Wuchthieb hält der Räuber alles aus
      if (z.n < 4 && !p) { p = K.setzen(S, 'puppe', r.mx + 2.5, r.my - 1.2); Object.assign(p, { zu: 'lauf', t: 0 }); } if (p) { p.leben = z.n < 4 ? p.voll : Math.min(p.voll, 82); p.x += (r.mx + 2.5 - p.x) * 4 * DT; p.y += (r.my - 1.2 - p.y) * 4 * DT; }   // die Puppe steckt an einer Stange und schwingt zurück
      if (z.n === 0) { if (z.t > 1.2) { reden(S, 'morgens', K); weiter(S); } }
      else if (z.n === 1) { if (ruhe) { reden(S, 'stroh', K); if (d) d.ziel = { x: r.mx + 0.4, y: r.my - 2.3 }; weiter(S); } }
      else if (z.n === 2) { if (ruhe && traf(S, p, 'schluss')) { K.melden(S, { a: 'gelernt', x: h.x, y: h.y }); reden(S, 'hindurch', K); weiter(S); } }
      else if (z.n === 3) { if ((traf(S, p, 'stich') || z.t > 15 && p && h.sprint > 0 && nah(h, p, 1.4)) && (ruhe || S.rede.i)) { K.melden(S, { a: 'gelernt', x: h.x, y: h.y }); S.rede = null; reden(S, 'steh', K); S.technik.ausholen = true; weiter(S); } }
      else if (z.n === 4) { if (!p) { S.rede = null; K.melden(S, { a: 'gelernt', x: h.x, y: h.y }); if (g) g.tut = 'frisst'; reden(S, 'gretes', K); weiter(S); } }
      else if (z.n === 5) { if (ruhe) { reden(S, 'schild', K); if (d) d.ziel = { x: r.mx + 0.6, y: r.my + 0.2 }; weiter(S); } }
      else if (z.n === 6) { if (ruhe) { const o = d || { x: r.mx, y: r.my }; S.leute = S.leute.filter(q => q !== d); e = K.setzen(S, 'ritter', o.x, o.y); Object.assign(e, { zu: 'lauf', t: 0, cd: 0.7 }); weiter(S); } }
      // Erst muss der Schild einmal gehalten haben. Dornfels gibt auf, bevor es ernst wird, und fällt schlecht getarnt um
      else if (z.n === 7) { if (e && !e.hielt && z.t < 40) e.leben = Math.max(e.leben, e.voll * 0.41); if (e && e.leben > e.voll * 0.4) { if (ruhe) { if (e.hielt) reden(S, 'haelt', K); if (e.traf && !S.rede) reden(S, 'daneben', K); } return; } const o = e || { x: r.mx, y: r.my }; S.gegner = S.gegner.filter(q => q !== e); S.marken = []; S.leute.push(Be.person('dornfels', o.x, o.y, { tut: 'liegt' })); K.melden(S, { a: 'plumpst', x: o.x, y: o.y }); S.rede = null; reden(S, 'kratzer', K); weiter(S); }
      else if (z.n === 8) { if (ruhe) { if (d) d.tut = 'steht'; if (g) g.tut = 'steht'; reden(S, 'los', K); weiter(S); } }
      else if (ruhe) { S.zu = G.Geschichte.riegel(S); K.melden(S, { a: 'tor' }); if (d) d.ziel = { x: L.tueren[0].davor.x, y: L.tueren[0].davor.y }; weiter(S); }
    },
    schulterau(S, L, K, h) {
      const z = S.szene, r = L.raum, d = wer(S, 'dornfels'), m = wer(S, 'marit'), n = wer(S, 'nachbar'), k = wer(S, 'kind'), s = wer(S, 'spielmann'), a = wer(S, 'magd'), q = wer(S, 'gans'), ruhe = !S.rede, id = S.rede && S.rede.id; if (z.n > 6) return; z.t += DT;
      if (m && m.tut !== 'liegt') m.tut = id === 'mutter' ? 'nickt' : 'steht'; if (n && n.tut !== 'liegt') n.tut = id === 'nachbar' && S.rede.i ? 'schreck' : 'steht'; if (a && a.tut !== 'liegt') a.tut = z.n === 2 && !(q && q.griff > 1) ? 'ruft' : 'steht';
      if (z.n < 3) {
        if (S.zeit % 260 === 0 && s && nah(h, s, 8)) K.melden(S, { a: 'fiedel' });
        // Wen Jost im Vorbeigehen trifft. Nur die Mutter verpasst niemand
        if (ruhe && z.n) { if (m && z.n === 1 && !weiss(S, 'mutter') && (nah(h, m, 3.4) || z.t > 9)) { reden(S, 'mutter', K); return; } if (n && nah(h, n, 2)) reden(S, 'nachbar', K); else if (k && nah(h, k, 1.6)) reden(S, 'fastritter', K); else if (s && nah(h, s, 1.9)) reden(S, 'tanz', K); }
      }
      if (z.n === 0) { if (z.t > 1.2) { reden(S, 'horchtag', K); if (d) d.ziel = { x: r.mx - 6.6, y: r.my - 1.3 }; weiter(S); } }
      else if (z.n === 1) { if (!S.rede && weiss(S, 'mutter') && (a && nah(h, a, 4.5) || z.t > 24)) { reden(S, 'gans', K); weiter(S); } }
      else if (z.n === 2) { if (!q || gans(S, L, q, h, K)) { if (q && a) Object.assign(q, { x: a.x - 0.9, y: a.y + 0.35, griff: 2, tut: 'steht', geht: false, w: 0 }); K.melden(S, { a: 'gefangen', x: h.x, y: h.y }); S.rede = null; reden(S, 'gefangen', K); weiter(S); } }
      else if (z.n === 3) { if (ruhe) { K.melden(S, { a: 'glockeweit' }); reden(S, 'hinlegen', K); for (const p of S.leute) if (!['gans', 'dornfels'].includes(p.wer)) p.tut = 'liegt'; if (d) d.ziel = { x: r.mx + 1.1, y: r.my + 3.1 }; weiter(S); } }
      else if (z.n === 4) { const o = fleck(S, L); if (nah(h, o, 0.75) && h.sprint <= 0 && (ruhe || S.rede.i)) { S.rede = null; Object.assign(h, { x: o.x, y: o.y, liegt: 3, w: 0 }); if (d) d.tut = 'liegt'; weiter(S); } }
      else if (z.n === 5) {
        // Zwei Herzen: ein großes, langsames und nach einer Weile dazwischen ein kleines, schnelles
        const schlag = (ab, takt) => z.t >= ab && Math.floor((z.t - ab) / takt) !== Math.floor((z.t - DT - ab) / takt); h.liegt = 3; if (schlag(1, 1.6)) K.melden(S, { a: 'herz', gross: true, x: h.x, y: h.y }); if (schlag(5.6, 0.46)) K.melden(S, { a: 'herz', x: h.x, y: h.y });
        if (z.t > 1.8 && !weiss(S, 'herz')) reden(S, 'herz', K); if (z.t > 7 && ruhe) reden(S, 'herz2', K); if (z.t < 11.5) return; h.liegt = 0.3; for (const p of S.leute) if (p.tut === 'liegt') p.tut = p.wer === 'spielmann' ? 'spielt' : 'steht'; S.rede = null; reden(S, 'gehoert', K); weiter(S);
      } else if (ruhe) blende(S, K);
    },
    abend(S, L, K) { const z = S.szene; if (z.n > 7) return; z.t += DT; if (z.n < 7) { if (S.rede) return; reden(S, 'vorbei', K); z.n = 7; } else if (!S.rede) { z.n = 8; blende(S, K); } },
    wurzel(S, L, K, h, q) {
      const z = S.szene, d = wer(S, 'dornfels'), m = wer(S, 'marit'), o = loch(L), ruhe = !S.rede; if (m) m.tut = nah(h, m, 4) && z.n > 5 ? 'nickt' : 'steht'; if (z.n > 5) return; z.t += DT; const bei = !d || nah(h, d, 2.6);
      if (z.n === 0) { if (z.t > 1.2) { reden(S, 'bein', K); weiter(S); } }
      else if (z.n === 1) { if (S.zeit % 50 === 0) K.melden(S, { a: 'raschelt', x: o.x, y: o.y }); if (S.zeit % 90 === 0) K.melden(S, { a: 'duftet', x: o.x, y: o.y }); if (nah(h, o, 1.5) && (ruhe || S.rede.i)) { G.Quendel.tun(q, 'schaut', 4); Object.assign(q, { x: o.x, y: o.y + 0.25, w: zu(o, h) }); K.melden(S, { a: 'auf', x: o.x, y: o.y }); K.melden(S, { a: 'erschrickt', x: o.x, y: o.y }); S.rede = null; reden(S, 'kalb', K); weiter(S); } }
      else if (z.n === 2) { if (ruhe && bei) { reden(S, 'blass', K); weiter(S); } } else if (z.n === 3) { if (ruhe) { reden(S, 'auftrag', K); weiter(S); } }
      else if (z.n === 4) { if (ruhe && bei) { if (d) d.tut = 'bindet'; h.kniet = true; if (d) h.w = zu(h, d); reden(S, 'schal', K); weiter(S); } }
      else if (ruhe) { if (d) d.tut = 'sitzt'; h.kniet = false; S.zu = G.Geschichte.riegel(S); K.melden(S, { a: 'tor' }); weiter(S); }
    }
  };
  // Was unten steht, solange Jost etwas tun soll
  function hinweis(S) {
    const n = S.szene.n, o = S.g.ort; if (S.rede && !(o === 'farn' && n === 4)) return '';
    if (o === 'farn') return { 2: 'Lauf zur Strohpuppe. Jost schlägt von selbst zu.', 3: 'Lauf los und tipp mit einem zweiten Finger: Dash.', 4: 'Bleib bei der Puppe stehen, bis der Ring voll ist.', 7: S.g.gesehen.haelt ? 'Rot zeigt, wo gleich ein Schlag trifft. Weich aus.' : 'Bleib stehen: Ist der Ring golden, hält der Schild.' }[n] || '';
    if (o === 'schulterau') return { 2: 'Fang die Gans. Ein Dash hilft.', 4: 'Lauf zu der hellen Stelle und leg dich hin.' }[n] || '';
    if (o === 'wurzel') return n === 1 ? 'Sieh unter der Wurzel nach.' : n === 2 || n === 4 ? 'Geh zu Ritter Dornfels.' : ''; return '';
  }
  G.Prolog = { ORTE, SZENEN, SCHLUSS, ABLAUF, FALL, besetzen, vorher, fliehen, fleck, loch, birke, hinweis };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
