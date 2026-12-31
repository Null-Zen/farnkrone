// Ablauf: Fenster, Spielschleife, Speichern, neue Fassungen.
(function (G) {
  'use strict';
  const ORT = 'farnkrone.stand', DT = G.Kampf.DT, A = { stand: null, ansicht: 'titel', meldung: '', fassungNeu: false, tempo: 1, ansage: '', ansageT: 0 };
  let rest = 0, letzte = 0, vor = new Map(), laeuft = false, wirkungen = null, offenSeit = 0, vorher = 'titel', gespeichert = 0, gelaufen = 0, zeit = 0, schaukasten = null, P = null, bilder = null, verdeckt = 0;
  const S = () => A.stand.lauf, wuerfeln = () => (Math.random() * 2 ** 31) | 0, Pr = G.Protokoll, Aw = G.Auswertung, BILDER = () => ({ n: 0, t: 0, sn: 0, st: 0, tief: 0 });

  // ---------- Speichern ----------
  function speichern() { try { localStorage.setItem(ORT, G.Stand.schreiben(A.stand)); } catch (e) { /* Speicher voll oder gesperrt: Es geht ohne weiter */ } Aw.sichern(P); }
  function laden() {
    let t = null; try { t = localStorage.getItem(ORT); } catch (e) { /* gesperrt */ } const { stand, meldung } = G.Stand.lesen(t, wuerfeln()); A.stand = stand;
    if (meldung === 'defekt' || meldung === 'zukunft') { try { localStorage.setItem(ORT + '.alt', t); } catch (e) { /* voll */ } }
    A.meldung = { defekt: 'Der alte Spielstand war nicht lesbar. Du fängst neu an.', zukunft: 'Der Spielstand stammt aus einer neueren Fassung. Du fängst neu an.', laufweg: 'Die angefangene Reise passte nicht mehr zu dieser Fassung.' }[meldung] || '';
    if (S() && S().phase === 'ende') A.stand.lauf = null; if (S()) P = Pr.lesen(Aw.laufend(), S()) || protokoll();
  }
  // ---------- Protokoll für den Bericht ----------
  function protokoll() { bilder = BILDER(); return Pr.neu(S(), Math.random().toString(36).slice(2, 10), A.stand.reisen, G.FASSUNG || ''); }
  // Schließt die Reise ab und merkt sie für den Bericht. Ganz kurze abgebrochene Reisen sagen nichts aus
  function abschliessen() { if (!P) return; const b = bilder, n = Pr.ende(P, S(), b && b.t > 5 ? [b.n / b.t, b.tief || b.n / b.t] : null); P = null; if (n.aus !== 'auf' || n.t > 20) { Aw.merken(n); A.letzte = n.id; } }

  // ---------- Fenster ----------
  function oeffnen(n) { A.ansicht = n || 'spiel'; offenSeit = performance.now(); G.Menue.zeigen(n, A); if (n) G.Finger.loslassen(); else starten(); neuMalen(); }
  // Welches Fenster gehört zum Stand?
  const passend = () => ({ wahl: 'wahl', ende: 'ende' })[S().phase] || null;
  const sagen = (t, dauer) => { A.ansage = t; A.ansageT = dauer; };
  function beginnen() {
    if (S() && S().phase !== 'ende') abschliessen(); A.stand.lauf = G.Kampf.neu(G.Stand.wuerfeln(A.stand), wuerfeln()); A.stand.bilanz.versuche++; A.stand.reisen++; P = protokoll(); A.meldung = ''; angekommen(); speichern(); oeffnen(null);
  }
  // Neuer Ort: Blende auf, Schriftzug, frische Sicht
  function angekommen() {
    const s = S(), nr = s.ort.nr, L = G.Level.von(s), neu = !nr || G.Level.landVon(nr) !== G.Level.landVon(nr - 1); G.Wirkung.zuruecksetzen(); G.Leinwand.neueSicht(); G.Menue.vergessen(); vor.clear(); rest = 0; A.ansage = '';
    A.stand.bilanz.weit = Math.max(A.stand.bilanz.weit, nr + 1); const o = { rast: 'Der Rastplatz', mini: 'Das Zollhaus', boss: '', start: 'Dein Lager' }[s.ort.art]; G.Menue.banner(neu ? G.Level.LAENDER[s.ort.land].name : o || L.raum.thema || '', neu ? o ?? L.raum.thema ?? '' : '', neu);
  }
  const TATEN = {
    // Eine angefangene Reise geht nie ungefragt verloren
    neu() { if (S() && S().phase !== 'ende') oeffnen('aufbruch'); else beginnen(); }, beginn: beginnen, weiter() { G.Leinwand.neueSicht(); G.Menue.vergessen(); vor.clear(); oeffnen(passend()); }, pause() { if (A.ansicht !== 'spiel' || S().phase !== 'lauf') return; speichern(); oeffnen('pause'); },
    titel() { if (S() && S().phase === 'ende') A.stand.lauf = null; speichern(); G.Wirkung.zuruecksetzen(); G.Leinwand.neueSicht(); schaukasten = null; oeffnen('titel'); }, regeln() { vorher = A.ansicht; oeffnen('regeln'); }, zurueck() { oeffnen(vorher); },
    urteil(frage, antwort) { Aw.urteilen(A.letzte, frage, antwort); oeffnen('ende'); },
    bericht() { if (A.ansicht !== 'bericht') vorher = A.ansicht; A.kopiert = ''; packen(); }, gesendet() { const p = A.paket; if (p) setTimeout(() => { Aw.abhaken(p.linkIds); if (A.ansicht === 'bericht') packen(); }, 600); },
    kopieren() { const p = A.paket; if (p) Aw.kopieren(p.text).then(ging => { A.kopiert = ging ? 'Kopiert. Du kannst den Text jetzt überall einfügen.' : 'Kopieren geht hier nicht.'; if (ging) Aw.abhaken(p.ids); if (A.ansicht === 'bericht') oeffnen('bericht'); }); },
    loeschen() { oeffnen('loeschen'); }, loeschenja() { Aw.loeschen(false); A.kopiert = ''; packen(); }, berichtda() { oeffnen('bericht'); },
    leeren() { oeffnen('leeren'); }, leerenja() { P = null; G.Stand.zuruecksetzen(A.stand); Aw.loeschen(true); A.meldung = 'Alles ist zurückgesetzt.'; TATEN.titel(); A.meldung = ''; },
    ton() { const o = A.stand.optionen; o.ton = !o.ton; G.Ton.schalten(o.ton); speichern(); oeffnen(A.ansicht); },
    karte(i) { if (performance.now() - offenSeit < 450) return; if (!waehlen(S(), +i)) return; speichern(); vor.clear(); oeffnen(passend()); }, erneuern() { speichern(); location.reload(); }
  };
  function packen() { A.paket = undefined; oeffnen('bericht'); Aw.paket().then(p => { A.paket = p; if (A.ansicht === 'bericht') oeffnen('bericht'); }); }
  function waehlen(s, i) { const w = s.wahl, k = w && w.karten[i], g = k && G.Gunst.GABEN[k.id]; if (!G.Kampf.waehlen(s, i)) return false; if (P) Pr.karte(P, s, w, i, (performance.now() - offenSeit) / 1000); G.Wirkung.aus([{ a: 'gewaehlt', x: s.held.x, y: s.held.y, f: g ? G.Gunst.LEUTE[g.von || g.bund[0]].farbe : 'c5d0ea' }], s); return true; }
  // Ruf und Kaufen wirken beim nächsten Schritt
  const taste = n => e => { e.preventDefault(); G.Ton.wecken(); A[n] = true; };
  // Wer spricht, sagt beim ersten Mal etwas anderes als später
  function begegnen(s) { const w = s.wahl; if (w.art !== 'gunst') return; const g = A.stand.getroffen, n = g[w.von] = (g[w.von] || 0) + 1, q = G.Gunst.LEUTE[w.von]; A.spruch = n === 1 ? q.erst : q.gruss[(n + s.ort.nr) % q.gruss.length]; }
  // Pause wirkt schon beim Berühren: Liegt der Lauffinger auf, meldet das iPhone für einen zweiten Finger oft kein Tippen
  const druecken = e => { e.preventDefault(); if (A.ansicht !== 'spiel') return; G.Ton.wecken(); G.Ton.spiele('tippen'); TATEN.pause(); };
  // Lag ein Finger schon auf, als das Fenster aufging, gilt sein Loslassen nicht als Tippen. Sonst wählt langes Drücken auf Kaufen blind eine Gabe
  const unten = new Map(); let fremd = -1e9;
  document.addEventListener('pointerdown', e => { unten.set(e.pointerId, performance.now()); fremd = -1e9; }, true);
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { if (unten.get(e.pointerId) < offenSeit) fremd = performance.now(); unten.delete(e.pointerId); }, true);
  document.addEventListener('click', e => { const k = e.target.closest('[data-tat]'); if (!k || k.id === 'pause' && A.ansicht !== 'spiel' || performance.now() - fremd < 300) return; G.Ton.wecken(); G.Ton.spiele('tippen'); const [t, ...r] = k.dataset.tat.split(':'); TATEN[t](...r); });

  // ---------- Schleife ----------
  const merken = s => { vor.clear(); vor.set(0, [s.held.x, s.held.y]); for (const e of s.gegner) vor.set(e.nr, [e.x, e.y]); };
  // Das Tutorial: kurze Hinweise, jeder nur, bis man es einmal getan hat
  function lernen(s, ein) {
    const g = A.stand.gelernt, h = s.held;
    if (!g.laufen) { if (ein.x || ein.y) { if (!gelaufen) gelaufen = s.zeit; if (s.zeit - gelaufen > 50) { g.laufen = true; A.ansage = ''; gelaufen = 0; } } else if (!gelaufen) sagen('Leg einen Finger auf und zieh, um zu laufen.', 1); return; }
    if (!g.sprint) { if (h.sprint > 0) { g.sprint = true; sagen('Gut. Dein Schwert schlägt später von selbst zu.', 3); } else sagen('Tipp dabei mit einem zweiten Finger: Dash.', 1); return; }
    if (!g.lohn && s.stand === 'lohn' && A.ansageT <= 0.5) sagen('Lauf zum leuchtenden Zeichen.', 1);
    if (g.lohn && !g.wege && s.stand === 'offen' && A.ansageT <= 0.5) sagen('Folge einem Weg. Die Tafel zeigt, was dich am nächsten Ort erwartet.', 1);
    if (!g.ruf && h.ruf >= 100 && s.stand === 'kampf' && A.ansageT <= 0.5) sagen('Dein Ruf ist bereit. Tipp unten rechts auf den Knopf.', 1);
  }
  function ansagen(l, s) {
    const g = A.stand.gelernt, N = G.KI.gegner.ARTEN;
    for (const e of l) { if (e.a === 'boss') G.Menue.banner(N[e.art].name, N[e.art].titel, true); if (e.a === 'findling' && s.ort.art === 'boss') sagen('Benommen! Jetzt zuschlagen', 2); if (e.a === 'weiter') g.wege = true; if (e.a === 'ruf') g.ruf = true; if (e.a === 'wahl') { g.lohn = true; begegnen(s); } }
  }
  function schritt() {
    const s = S(), ein = Object.assign(G.Finger.lesen(), { ruf: A.ruf, kaufen: A.kaufen }); A.ruf = A.kaufen = false; merken(s); lernen(s, ein); const l = G.Kampf.schritt(s, ein); if (P) Pr.schritt(P, s, l); if (l.length) { G.Wirkung.aus(l, s); ansagen(l, s); }
    if (A.ansageT > 0) { A.ansageT -= DT; if (A.ansageT <= 0) A.ansage = ''; }
    if (s.phase === 'wahl') { speichern(); A.wahlT = A.tempo > 1 ? 0 : 0.3; } else if (s.phase === 'ende') { const b = A.stand.bilanz, e = s.ergebnis; abschliessen(); if (e.sieg) { b.siege++; b.beste = b.beste ? Math.min(b.beste, e.zeit) : e.zeit; } speichern(); }
    if (s.zeit - gespeichert > 300 || s.zeit < gespeichert) { gespeichert = s.zeit; speichern(); }
  }
  const zwischen = anteil => e => { const v = vor.get(e.nr || 0); return v ? { x: v[0] + (e.x - v[0]) * anteil, y: v[1] + (e.y - v[1]) * anteil } : e; };
  // Hinter dem Titel steht der Knappe an seinem Lagerfeuer, nur Feuer, Licht und Laub bewegen sich
  function hintergrund() { if (S()) return S(); if (!schaukasten) { schaukasten = G.Kampf.neu(7); const r = G.Level.von(schaukasten).raum, h = schaukasten.held; h.x = r.mx + 0.7; h.y = r.my + 1.1; h.w = 2.6; schaukasten.lohn = schaukasten.zu = null; schaukasten.stand = 'ruhe'; } return schaukasten; }
  function bildLauf(t) {
    if (!laeuft) return; requestAnimationFrame(bildLauf); if (!G.Leinwand.bereit()) return;
    if (A.ansicht !== 'spiel') { if (t - letzte < (A.ansicht === 'titel' ? 100 : 1e9) && !A.neu) return; A.neu = false; const dt = Math.min(0.1, (t - letzte) / 1000); letzte = t; zeit += dt; G.Wirkung.blenden(0); const s = hintergrund(), w = G.Wirkung.weiter(s, 0.001); w.blick = S() ? null : { x: s.held.x + 6.5, y: s.held.y - 0.6 }; G.Leinwand.malen(s, e => e, w, zeit); return; }
    const echt = Math.max(0, (t - letzte) / 1000), dt = Math.min(0.1, echt); letzte = t; zeit += dt; const s = S(); if (s.phase === 'lauf') zaehlen(echt);
    wechseln(s, dt * A.tempo); const v = A.tempo > 1 ? 1 : G.Wirkung.tempo(dt);
    if (s.phase === 'lauf' && v) { rest += dt * A.tempo * v; let n = 0; while (rest >= DT && n++ < 6 * A.tempo && A.ansicht === 'spiel' && s.phase === 'lauf') { rest -= DT; schritt(); } if (rest > DT) rest = 0; }
    const w = G.Wirkung.weiter(s, dt * Math.min(4, A.tempo) * (v || 0.15)); G.Leinwand.malen(s, zwischen(s.phase === 'lauf' ? rest / DT : 1), w, zeit); G.Menue.werte(s, A.ansage);
    if (s.phase === 'ende' && w.ende == null) w.ende = 9; if (s.phase === 'ende' && w.ende > (s.ergebnis.sieg ? 1.8 : 1.2) && A.ansicht === 'spiel') oeffnen('ende'); if (s.phase === 'wahl' && (A.wahlT -= dt) <= 0) oeffnen('wahl');
  }
  // Am Ende eines Weges wird es dunkel, am nächsten Ort wieder hell
  function wechseln(s, dt) { const b = G.Wirkung.blende(); if (s.phase !== 'wechsel') { if (b > 0) G.Wirkung.blenden(Math.max(0, b - dt * 3)); return; } if (b < 1) { G.Wirkung.blenden(Math.min(1, b + dt * 5)); return; } G.Kampf.wechseln(s); angekommen(); speichern(); }
  // Bilder je Sekunde im Mittel und in der langsamsten Sekunde
  function zaehlen(dt) { const b = bilder || (bilder = BILDER()); b.n++; b.t += dt; b.sn++; b.st += dt; if (b.st >= 1) { const f = b.sn / b.st; b.tief = b.tief ? Math.min(b.tief, f) : f; b.sn = b.st = 0; } }
  function starten() { letzte = performance.now(); if (bilder) bilder.sn = bilder.st = 0; if (!laeuft) { laeuft = true; requestAnimationFrame(bildLauf); } }
  const neuMalen = () => { A.neu = true; };

  // ---------- Rahmen ----------
  const passt = () => { const quer = innerWidth > innerHeight; document.body.classList.toggle('hoch', !quer); if (!quer && A.stand) TATEN.pause(); G.Leinwand.groesse(); neuMalen(); };
  // Neue Fassung: nur außerhalb einer Partie anbieten, nie von selbst laden
  async function pruefen() { if (!G.KENNUNG || !/^http/.test(location.protocol)) return; try { const f = await (await fetch('fassung.json', { cache: 'no-store' })).json(); if (f.kennung && f.kennung !== G.KENNUNG) { A.fassungNeu = true; if (A.ansicht === 'titel') oeffnen('titel'); } } catch (e) { /* offline */ } }
  async function los() {
    laden(); G.Ton.schalten(A.stand.optionen.ton); await Promise.all([G.Leinwand.laden(document.getElementById('bild'), G.BOGEN.adresse, G.BOGEN.daten), document.fonts ? Promise.all([document.fonts.load('20px Jersey'), document.fonts.load('20px Jacquard')]) : 0]);
    document.getElementById('pause').addEventListener('pointerdown', druecken); for (const n of ['ruf', 'kaufen']) document.getElementById(n).addEventListener('pointerdown', taste(n)); G.Finger.einrichten(document.getElementById('flaeche'), G.Ton.wecken); addEventListener('resize', passt); addEventListener('orientationchange', () => setTimeout(passt, 200)); passt(); oeffnen('titel'); starten(); A.bereit = true;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { verdeckt = performance.now(); TATEN.pause(); speichern(); G.Ton.ruhen(); laeuft = false; } else { offenSeit += performance.now() - verdeckt; starten(); neuMalen(); pruefen(); } }); addEventListener('pagehide', speichern);
    for (const n of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest || !e.target.closest('.rolle, .liste')) e.preventDefault(); }, { passive: false });
    if ('serviceWorker' in navigator && G.KENNUNG && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); pruefen();
  }
  G.App = { A, speichern, neuMalen, pruefen };
  los().catch(e => { document.body.classList.add('fehler'); const f = document.getElementById('fenster'); f.hidden = false; f.className = 'titel'; f.innerHTML = '<div class="titel"><h1>Farnkrone</h1><p class="meldung">Das Spiel startet auf diesem Gerät nicht. Es braucht WebGL 2, auf dem iPhone ab iOS 15.</p></div>'; console.error(e); });
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
