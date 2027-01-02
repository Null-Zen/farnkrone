// Töne aus dem Rechner: kurze Klänge mit WebAudio, keine Dateien.
(function (G) {
  'use strict';
  let ac = null, aus = null, an = true, rausch = null;
  const zuletzt = {};
  // Muss aus einer Berührung heraus aufgerufen werden, sonst bleibt iOS stumm
  function wecken() {
    if (!an) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        aus = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.5; aus.connect(g); g.connect(ac.destination);
        rausch = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  function klang(f, dauer, laut, art, nach, wann) {
    const t = ac.currentTime + (wann || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = art || 'triangle'; o.frequency.setValueAtTime(f, t); if (nach) o.frequency.exponentialRampToValueAtTime(nach, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(laut, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(aus); o.start(t); o.stop(t + dauer + 0.02);
  }
  function zischen(dauer, laut, von, bis, wann) {
    const t = ac.currentTime + (wann || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = rausch; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); s.connect(f); f.connect(g); g.connect(aus); s.start(t); s.stop(t + dauer);
  }
  const glas = (f, laut, wann) => { klang(f, 0.35, laut, 'sine', 0, wann); klang(f * 2.76, 0.2, laut * 0.4, 'sine', 0, wann); klang(f * 5.4, 0.1, laut * 0.2, 'sine', 0, wann); };
  // [Mindestabstand in s, Klang]
  const TOENE = {
    schwert: [0.08, () => { zischen(0.12, 0.08, 2300 + Math.random() * 700, 5200); }], stich: [0.08, () => { zischen(0.14, 0.1, 1800, 7000); klang(520, 0.08, 0.03, 'triangle', 1100); }],
    krit: [0.05, () => { klang(300, 0.1, 0.1, 'square', 90); glas(1320 + Math.random() * 120, 0.06); zischen(0.08, 0.1, 4200, 1200); }], wucht: [0.06, () => { klang(150, 0.18, 0.18, 'sine', 50); zischen(0.12, 0.1, 1600, 400); }],
    kommt: [0.12, () => zischen(0.22, 0.04, 600, 2200)], sprung: [0.08, () => { zischen(0.18, 0.09, 700, 3000); klang(150, 0.12, 0.05, 'sawtooth', 220); }], pfeil: [0.06, () => { klang(900, 0.06, 0.05, 'triangle', 300); zischen(0.12, 0.06, 4500, 2000); }], kraehe: [0.3, () => { for (const t of [0, 0.13]) klang(620, 0.1, 0.06, 'sawtooth', 380, t); }],
    topf: [0.08, () => { glas(700, 0.04); zischen(0.4, 0.14, 500, 1800); klang(110, 0.2, 0.12, 'sine', 50); }], lunte: [0.1, () => zischen(0.5, 0.06, 5000, 7000)], explosion: [0.08, () => { klang(120, 0.3, 0.2, 'sine', 38); zischen(0.32, 0.16, 1800, 200); }],
    gebrochen: [0.1, () => { [1560, 1180, 880].forEach((f, i) => glas(f, 0.07, i * 0.04)); klang(180, 0.2, 0.14, 'square', 60); }], wind: [0.1, () => { zischen(0.4, 0.13, 500, 2600); }], falke: [0.06, () => { klang(1900, 0.12, 0.05, 'triangle', 1250); zischen(0.08, 0.06, 3000, 1000); }],
    glocke: [0.1, () => { for (const [f, l] of [[262, 0.12], [524, 0.08], [628, 0.05], [786, 0.04]]) klang(f, 1.1, l, 'sine', f * 0.996); }], nachklang: [0.05, () => { klang(660, 0.4, 0.06, 'sine', 655); klang(990, 0.25, 0.03, 'sine'); }],
    rufbereit: [0.5, () => [392, 587, 784].forEach((f, i) => klang(f, 0.3, 0.08, 'triangle', 0, i * 0.07))], ruf: [0.3, () => { for (const [f, t] of [[196, 0], [294, 0.1], [392, 0.2]]) klang(f, 0.7, 0.13, 'sawtooth', f * 1.01, t); zischen(0.6, 0.12, 400, 3000); }], muenze: [0.04, () => { klang(1180, 0.06, 0.05, 'square'); klang(1570, 0.14, 0.05, 'square', 0, 0.05); }], weiter: [0.3, () => { zischen(0.35, 0.07, 600, 2000); klang(330, 0.25, 0.05, 'triangle', 495); }],
    treffer: [0.05, () => { klang(230 + Math.random() * 60, 0.07, 0.08, 'square', 110); zischen(0.05, 0.08, 3200, 1500); }],
    gedeckt: [0.08, () => { glas(1100 + Math.random() * 200, 0.04); klang(330, 0.05, 0.05, 'square', 220); }],
    tod: [0.05, () => { for (let i = 0; i < 4; i++) klang(700 + Math.random() * 900, 0.04, 0.05, 'triangle', 400, i * 0.035); zischen(0.15, 0.06, 1800, 500); }],
    verpufft: [0.3, () => { zischen(0.3, 0.06, 1400, 300); klang(260, 0.25, 0.05, 'sine', 120); }],
    spannt: [0.3, () => { klang(70, 0.9, 0.09, 'sawtooth', 190); zischen(0.9, 0.05, 300, 1900); }], geladen: [0.3, () => { glas(1046, 0.13); glas(1568, 0.1, 0.06); glas(2093, 0.07, 0.12); klang(85, 0.3, 0.18, 'sine', 48); }],
    schwer: [0.1, () => { zischen(0.2, 0.12, 700, 2200); klang(120, 0.15, 0.1, 'sine', 60); }],
    sprint: [0.1, () => zischen(0.2, 0.12, 900, 3800)],
    verletzt: [0.12, () => { klang(190, 0.18, 0.16, 'square', 80); zischen(0.08, 0.1, 1200, 400); }],
    wurf: [0.1, () => { zischen(0.25, 0.07, 1500, 2600); glas(880, 0.04); }], sturm: [0.2, () => { zischen(0.5, 0.15, 300, 1200); klang(70, 0.5, 0.18, 'sawtooth', 110); }], grollen: [0.3, () => klang(75, 0.7, 0.2, 'sawtooth', 48)],
    einschlag: [0.08, () => { klang(150, 0.3, 0.2, 'sine', 40); zischen(0.25, 0.15, 900, 200); }], findling: [0.2, () => { klang(90, 0.7, 0.3, 'sine', 30); zischen(0.5, 0.22, 2200, 160); for (let i = 0; i < 5; i++) klang(300 + Math.random() * 300, 0.06, 0.05, 'square', 120, 0.1 + i * 0.07); }],
    urne: [0.05, () => { for (let i = 0; i < 4; i++) glas(1500 + Math.random() * 1500, 0.035, i * 0.025); zischen(0.12, 0.08, 2800, 1000); }],
    heilung: [0.08, () => { klang(523, 0.14, 0.08, 'sine', 784); klang(784, 0.18, 0.06, 'sine', 1047, 0.06); }], tor: [0.3, () => { klang(110, 0.25, 0.18, 'square', 70); glas(620, 0.06, 0.08); }],
    geschafft: [0.4, () => [440, 554, 659].forEach((f, i) => klang(f, 0.35, 0.08, 'triangle', 0, i * 0.08))], karten: [0.2, () => { glas(880, 0.1); glas(1175, 0.08, 0.08); zischen(0.2, 0.05, 1500, 4000); }], truhe: [0.2, () => { klang(160, 0.12, 0.15, 'square', 110); [659, 880, 1175].forEach((f, i) => glas(f, 0.1, 0.1 + i * 0.07)); }],
    boss: [1, () => { [65, 69, 98].forEach((f, i) => klang(f, 1.6, 0.2, 'sawtooth', f * 0.8, i * 0.12)); }], sieg: [1, () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => glas(f, 0.15, i * 0.14))], tot: [1, () => [392, 330, 262, 196].forEach((f, i) => klang(f, 0.6, 0.14, 'triangle', f * 0.94, i * 0.22))],
    // Geschichte: Jost murmelt, Quendel fiept, und das Lied stimmt an zwei Stellen nicht
    // Zwei Herzen: das des Hirsches, tief und langsam, und ein kleines, schnelles
    herz: [0.5, () => { klang(62, 0.3, 0.4, 'sine', 42); klang(124, 0.16, 0.12, 'sine', 70); klang(54, 0.42, 0.3, 'sine', 36, 0.26); }], herzklein: [0.1, () => { klang(210, 0.07, 0.13, 'sine', 150); klang(180, 0.08, 0.1, 'sine', 130, 0.12); }],
    gans: [0.25, () => { for (let i = 0; i < 2; i++) klang(470 + Math.random() * 60, 0.11, 0.06, 'sawtooth', 330, i * 0.15); }], fiedel: [1.5, () => [392, 494, 587, 494, 659, 587].forEach((f, i) => klang(f, 0.3, 0.05, 'triangle', f * 0.99, i * 0.19))], saite: [0.5, () => { klang(1180, 0.5, 0.1, 'sawtooth', 140); glas(1760, 0.07); klang(880, 0.4, 0.07, 'sawtooth', 110, 0.35); }],
    heult: [1, () => { for (const [f, t] of [[300, 0], [262, 0.5]]) { klang(f, 0.7, 0.06, 'triangle', f * 1.7, t); klang(f * 1.7, 0.9, 0.06, 'triangle', f * 1.2, t + 0.65); } }], knarrt: [0.35, () => { for (let i = 0; i < 5; i++) klang(70 + Math.random() * 40, 0.05, 0.1, 'square', 55, i * 0.06); zischen(0.3, 0.08, 500, 260); }], geblockt: [0.06, () => { glas(1320, 0.1); klang(240, 0.16, 0.2, 'square', 90); zischen(0.12, 0.16, 3000, 700); }],
    rede: [0.3, () => { for (let i = 0; i < 3; i++) klang(300 + Math.random() * 90, 0.06, 0.035, 'triangle', 260, i * 0.075); }], redetief: [0.3, () => { for (let i = 0; i < 4; i++) klang(118 + Math.random() * 26, 0.1, 0.07, 'triangle', 100, i * 0.11); }],
    lied: [1, () => [[392, 0], [523, 0.5], [523, 1], [587, 1.5], [659, 2], [622, 2.75], [587, 3.25], [523, 3.75], [494, 4.25], [555, 4.75]].forEach(([f, t]) => klang(f, 0.62, 0.06, 'triangle', f * 0.985, t))], abend: [1, () => [523, 659, 784, 1047].forEach((f, i) => glas(f, 0.07, i * 0.32))],
    fiept: [0.25, () => { klang(980, 0.12, 0.06, 'sine', 1480); klang(1400, 0.16, 0.05, 'sine', 1050, 0.12); }], niest: [0.3, () => { klang(900, 0.07, 0.04, 'sine', 1500); zischen(0.1, 0.09, 3800, 1800, 0.1); }], schlaeft: [0.5, () => klang(620, 0.5, 0.04, 'sine', 380)], knopf: [0.3, () => { klang(1250, 0.04, 0.05, 'square', 900); klang(760, 0.05, 0.05, 'square', 520, 0.12); }],
    scharrt: [0.09, () => zischen(0.09, 0.07, 1100 + Math.random() * 500, 500)], raschelt: [0.2, () => { for (let i = 0; i < 3; i++) zischen(0.09, 0.045, 3200 + Math.random() * 1800, 2200, i * 0.06); }], fund: [0.2, () => { glas(784, 0.06); glas(1047, 0.05, 0.09); }],
    atem: [1, () => { zischen(1, 0.16, 160, 420); klang(58, 1.5, 0.16, 'sine', 44); zischen(1.1, 0.12, 420, 130, 0.9); }], holz: [0.1, () => { klang(210, 0.12, 0.16, 'square', 70); klang(160, 0.16, 0.14, 'triangle', 60, 0.05); zischen(0.2, 0.14, 1400, 300); }], sinkt: [1, () => [392, 330, 294, 330].forEach((f, i) => klang(f, 0.7, 0.09, 'sine', f * 0.98, i * 0.26))],
    tippen: [0.04, () => klang(620, 0.05, 0.06, 'sine', 480)]
  };
  function spielen(n) {
    if (!an || !ac || ac.state !== 'running' || !TOENE[n]) return;
    const t = ac.currentTime; if (t - (zuletzt[n] || -9) < TOENE[n][0]) return;
    zuletzt[n] = t; try { TOENE[n][1](); } catch (e) { /* Ton ist entbehrlich */ }
  }
  G.Ton = { wecken, spiele: spielen, schalten(x) { an = x; if (!x && ac) ac.suspend().catch(() => {}); else if (x) wecken(); }, ruhen() { if (ac) ac.suspend().catch(() => {}); } };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
