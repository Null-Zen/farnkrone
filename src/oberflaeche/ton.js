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
    heben: [0.1, () => zischen(0.3, 0.05, 500, 1400)], hammer: [0.1, () => { klang(130, 0.28, 0.24, 'sine', 42); klang(620, 0.05, 0.05, 'square', 200); zischen(0.18, 0.13, 1400, 260); }],
    schwert: [0.1, () => { zischen(0.12, 0.07, 2600, 5200); }],
    treffer: [0.05, () => { klang(230 + Math.random() * 60, 0.07, 0.08, 'square', 110); zischen(0.05, 0.08, 3200, 1500); }],
    gedeckt: [0.08, () => { glas(1100 + Math.random() * 200, 0.04); klang(330, 0.05, 0.05, 'square', 220); }],
    tod: [0.05, () => { for (let i = 0; i < 4; i++) klang(700 + Math.random() * 900, 0.04, 0.05, 'triangle', 400, i * 0.035); zischen(0.15, 0.06, 1800, 500); }],
    hieb: [0.08, () => zischen(0.13, 0.07, 1500, 3000)], schwer: [0.1, () => { zischen(0.2, 0.12, 700, 2200); klang(120, 0.15, 0.1, 'sine', 60); }],
    schuss: [0.06, () => { klang(420, 0.08, 0.07, 'triangle', 160); zischen(0.1, 0.05, 3500, 1600); }],
    sprint: [0.1, () => zischen(0.2, 0.12, 900, 3800)], knapp: [0.1, () => { glas(1319, 0.09); glas(1760, 0.09, 0.06); }],
    verletzt: [0.12, () => { klang(190, 0.18, 0.16, 'square', 80); zischen(0.08, 0.1, 1200, 400); }],
    wurf: [0.1, () => { zischen(0.25, 0.07, 1500, 2600); glas(880, 0.04); }], lanze: [0.1, () => { klang(880, 0.3, 0.06, 'sine', 1760); klang(1320, 0.25, 0.04, 'triangle', 2200, 0.02); }],
    boden: [0.2, () => { [392, 523, 659].forEach((f, i) => klang(f, 0.5, 0.045, 'sine', f * 1.01, i * 0.05)); }], aura: [0.1, () => { glas(1480, 0.07); klang(440, 0.2, 0.06, 'sine', 880); }], vergeltung: [0.1, () => { zischen(0.18, 0.12, 1800, 6000); glas(988, 0.08); }],
    sturm: [0.2, () => { zischen(0.5, 0.15, 300, 1200); klang(70, 0.5, 0.18, 'sawtooth', 110); }], grollen: [0.3, () => klang(75, 0.7, 0.2, 'sawtooth', 48)],
    einschlag: [0.08, () => { klang(150, 0.3, 0.2, 'sine', 40); zischen(0.25, 0.15, 900, 200); }], saeule: [0.2, () => { klang(90, 0.7, 0.3, 'sine', 30); zischen(0.5, 0.22, 2200, 160); for (let i = 0; i < 5; i++) klang(300 + Math.random() * 300, 0.06, 0.05, 'square', 120, 0.1 + i * 0.07); }],
    steigt: [0.1, () => { zischen(0.3, 0.05, 300, 700); klang(98, 0.3, 0.05, 'triangle', 130); }], urne: [0.05, () => { for (let i = 0; i < 4; i++) glas(1500 + Math.random() * 1500, 0.035, i * 0.025); zischen(0.12, 0.08, 2800, 1000); }],
    heilung: [0.08, () => { klang(523, 0.14, 0.08, 'sine', 784); klang(784, 0.18, 0.06, 'sine', 1047, 0.06); }], tor: [0.3, () => { klang(110, 0.25, 0.18, 'square', 70); glas(620, 0.06, 0.08); }],
    geschafft: [0.4, () => [440, 554, 659].forEach((f, i) => klang(f, 0.35, 0.08, 'triangle', 0, i * 0.08))], karten: [0.2, () => { glas(880, 0.1); glas(1175, 0.08, 0.08); zischen(0.2, 0.05, 1500, 4000); }], truhe: [0.2, () => { klang(160, 0.12, 0.15, 'square', 110); [659, 880, 1175].forEach((f, i) => glas(f, 0.1, 0.1 + i * 0.07)); }],
    boss: [1, () => { [65, 69, 98].forEach((f, i) => klang(f, 1.6, 0.2, 'sawtooth', f * 0.8, i * 0.12)); }], sieg: [1, () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => glas(f, 0.15, i * 0.14))], tot: [1, () => [392, 330, 262, 196].forEach((f, i) => klang(f, 0.6, 0.14, 'triangle', f * 0.94, i * 0.22))],
    tippen: [0.04, () => klang(620, 0.05, 0.06, 'sine', 480)]
  };
  function spielen(n) {
    if (!an || !ac || ac.state !== 'running' || !TOENE[n]) return;
    const t = ac.currentTime; if (t - (zuletzt[n] || -9) < TOENE[n][0]) return;
    zuletzt[n] = t; try { TOENE[n][1](); } catch (e) { /* Ton ist entbehrlich */ }
  }
  G.Ton = { wecken, spiele: spielen, schalten(x) { an = x; if (!x && ac) ac.suspend().catch(() => {}); else if (x) wecken(); }, ruhen() { if (ac) ac.suspend().catch(() => {}); } };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
