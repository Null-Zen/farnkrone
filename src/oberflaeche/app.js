// Ablauf: Fenster, Spielschleife, Speichern, neue Fassungen.
(function (G) {
  'use strict';
  const ORT = 'farnkrone.stand', DT = G.Kampf.DT, A = { stand: null, ansicht: 'titel', meldung: '', fassungNeu: false, tempo: 1, ansage: '', ansageT: 0, spielt: 'geschichte' };
  let rest = 0, letzte = 0, vor = new Map(), laeuft = false, wirkungen = null, offenSeit = 0, vorher = 'titel', gespeichert = 0, gelaufen = 0, zeit = 0, schaukasten = null, P = null, E = null, bilder = null, bilderE = null, verdeckt = 0, amTitel = true;
  // Zwei Spiele, ein Ablauf: die Geschichte und die Reise, jedes mit eigenem Zustand. A.spielt sagt, welches gerade dran ist
  // Dazu der Übungsplatz: Sein Zustand steht nur hier und weder im Spielstand noch im Bericht, gemerkt werden nur die Einstellungen
  const S = () => A.spielt === 'reise' ? A.stand.lauf : A.spielt === 'uebung' ? A.uebung : A.stand.geschichte, reise = () => A.spielt === 'reise', uebt = () => A.spielt === 'uebung', wuerfeln = () => (Math.random() * 2 ** 31) | 0, Pr = G.Protokoll, Aw = G.Auswertung, BILDER = () => ({ n: 0, t: 0, sn: 0, st: 0, tief: 0 });

  // ---------- Speichern ----------
  function speichern() { try { localStorage.setItem(ORT, G.Stand.schreiben(A.stand)); } catch (e) { /* Speicher voll oder gesperrt: Es geht ohne weiter */ } Aw.sichern(P); Aw.sichern(E, true); }
  function laden() {
    let t = null; try { t = localStorage.getItem(ORT); } catch (e) { /* gesperrt */ } const { stand, meldung } = G.Stand.lesen(t, wuerfeln()); A.stand = stand;
    if (meldung === 'defekt' || meldung === 'zukunft') { try { localStorage.setItem(ORT + '.alt', t); } catch (e) { /* voll */ } }
    A.meldung = { defekt: 'Der alte Spielstand war nicht lesbar. Du fängst neu an.', zukunft: 'Der Spielstand stammt aus einer neueren Fassung. Du fängst neu an.', laufweg: 'Die angefangene Reise passte nicht mehr zu dieser Fassung.', geschichteweg: 'Der Stand deiner Geschichte passte nicht mehr zu dieser Fassung.' }[meldung] || '';
    const l = A.stand.lauf; if (l && l.phase === 'ende') A.stand.lauf = null; else if (l) P = Pr.lesen(Aw.laufend(), l) || protokoll(); if (A.stand.geschichte) E = Pr.leseErzaehlt(Aw.laufend(true), A.stand.geschichte) || mitschrift(); A.spielt = A.stand.lauf && !A.stand.geschichte ? 'reise' : 'geschichte';
  }
  // ---------- Protokoll für den Bericht ----------
  function protokoll() { bilder = BILDER(); return Pr.neu(A.stand.lauf, Math.random().toString(36).slice(2, 10), A.stand.reisen, G.FASSUNG || ''); }
  // P schreibt die Reise mit, E die Geschichte
  function mitschrift() { bilderE = BILDER(); return Pr.neuErzaehlt(A.stand.geschichte, Math.random().toString(36).slice(2, 10), A.stand.geschichten || 1, G.FASSUNG || ''); }
  const mittel = b => b && b.t > 5 ? [b.n / b.t, b.tief || b.n / b.t] : null;
  // Legt den jetzigen Stand der Geschichte zu den Berichten. Die ersten Sekunden sagen nichts aus
  function festhalten() { if (E && A.stand.geschichte && E.schritte > 20 * 60) { Aw.merken(Pr.standErzaehlt(E, A.stand.geschichte, mittel(bilderE), G.FASSUNG || '')); return true; } return false; }
  // Schließt die Reise ab und merkt sie für den Bericht. Ganz kurze abgebrochene Reisen sagen nichts aus
  function abschliessen() { if (!P) return; const n = Pr.ende(P, A.stand.lauf, mittel(bilder)); P = null; if (n.aus !== 'auf' || n.t > 20) { Aw.merken(n); A.letzte = n.id; } }

  // ---------- Fenster ----------
  function oeffnen(n) { A.ansicht = n || 'spiel'; if (!n || n === 'titel') amTitel = !!n; offenSeit = performance.now(); G.Menue.zeigen(n, A); if (n) G.Finger.loslassen(); else starten(); neuMalen(); }
  // Welches Fenster gehört zum Stand?
  const passend = () => ({ wahl: 'wahl', ende: 'ende', abend: 'abend' })[S().phase] || null;
  const sagen = (t, dauer) => { A.ansage = t; A.ansageT = dauer; };
  function beginnen() {
    A.spielt = 'reise'; if (S() && S().phase !== 'ende') abschliessen(); A.stand.lauf = G.Kampf.neu(G.Stand.wuerfeln(A.stand), wuerfeln()); A.stand.bilanz.versuche++; A.stand.reisen++; P = protokoll(); A.meldung = ''; angekommen(); speichern(); oeffnen(null);
  }
  // Neuer Ort: Blende auf, Schriftzug, frische Sicht
  function angekommen(titel) {
    const s = S(), nr = s.ort.nr, L = G.Level.von(s); G.Wirkung.zuruecksetzen(); G.Leinwand.neueSicht(); G.Menue.vergessen(); vor.clear(); rest = 0; A.ansage = '';
    if (s.uebung) { G.Menue.banner('Der Übungsplatz', 'Verlieren kannst du hier nicht'); return; } if (s.g) { const O = G.Geschichte.ORTE[s.g.ort], k = '@' + s.g.ort, erst = !!O.fest && !s.g.gesehen[k]; s.g.gesehen[k] = 1; G.Menue.banner(titel || G.Geschichte.name(s, s.g.ort), erst || s.ergebnis ? O.unter || '' : '', erst); return; }
    const neu = !nr || G.Level.landVon(nr) !== G.Level.landVon(nr - 1);
    if (!s.sprung) A.stand.bilanz.weit = Math.max(A.stand.bilanz.weit, nr + 1); const o = { rast: 'Der Rastplatz', mini: 'Das Zollhaus', boss: '', start: 'Dein Lager' }[s.ort.art]; G.Menue.banner(neu ? G.Level.LAENDER[s.ort.land].name : o || L.raum.thema || '', neu ? o ?? L.raum.thema ?? '' : '', neu);
  }
  const TATEN = {
    // Eine angefangene Reise geht nie ungefragt verloren
    neu() { const l = A.stand.lauf; if (l && l.phase !== 'ende') oeffnen('aufbruch'); else beginnen(); }, beginn: beginnen,
    geschichte() { A.spielt = 'geschichte'; if (S()) TATEN.weiter(); else TATEN.vornja(); }, vorn() { vorher = A.ansicht; oeffnen('vorn'); }, vornja() { festhalten(); A.spielt = 'geschichte'; A.stand.geschichten++; A.stand.geschichte = G.Geschichte.neu(G.Stand.wuerfeln(A.stand), wuerfeln()); E = mitschrift(); A.meldung = ''; angekommen(); speichern(); oeffnen(null); }, umsehen() { S().phase = 'lauf'; speichern(); oeffnen(null); },
    morgen() { G.Geschichte.morgen(S()); angekommen('Der nächste Morgen'); speichern(); oeffnen(null); }, fertig() { if (!G.Kampf.waehlen(S(), -1)) return; speichern(); vor.clear(); oeffnen(passend()); },
    // Im Titel führt „weiter“ immer zur Reise, die Geschichte hat dort ihren eigenen Knopf
    weiter(was) { if (was === 'reise') A.spielt = 'reise'; G.Leinwand.neueSicht(); G.Menue.vergessen(); vor.clear(); oeffnen(passend()); }, pause() { if (A.ansicht !== 'spiel' || S().phase !== 'lauf') return; speichern(); oeffnen('pause'); },
    // Die Auswahl für die Testphase: Der Sprung ersetzt den angefangenen Stand des Spiels, zu dem er gehört
    auswahl() { oeffnen('auswahl'); },
    springen(id) {
      const r = G.Auswahl.reise(id), neu = () => G.Auswahl.springen(id, G.Stand.wuerfeln(A.stand), wuerfeln()); A.meldung = '';
      if (r) { A.spielt = 'reise'; if (S() && S().phase !== 'ende') abschliessen(); A.stand.lauf = neu(); A.stand.reisen++; P = protokoll(); } else { festhalten(); A.spielt = 'geschichte'; A.stand.geschichten++; A.stand.geschichte = neu(); E = mitschrift(); }
      angekommen(); speichern(); oeffnen(null);
    },
    // Der Übungsplatz. uebung: das Fenster mit den Schaltern, ueben: los oder weiter, stellen: ein Schalter
    uebung() { oeffnen('uebung'); },
    ueben() { if (uebt()) { TATEN.weiter(); return; } A.spielt = 'uebung'; A.uebung = G.Uebung.neu(G.Uebung.einstellungen(A.stand.optionen.uebung), wuerfeln()); A.meldung = ''; geholt = gehalten = false; angekommen(); speichern(); oeffnen(null); },
    stellen(was, wert) { const e = A.stand.optionen.uebung = G.Uebung.einstellungen(Object.assign({}, A.stand.optionen.uebung, { [was]: wert })); if (uebt()) G.Uebung.stellen(A.uebung, e); speichern(); oeffnen(A.ansicht); },
    titel() { if (uebt()) { A.uebung = null; A.spielt = 'geschichte'; } if (A.stand.lauf && A.stand.lauf.phase === 'ende') A.stand.lauf = null; if (!S()) A.spielt = A.stand.geschichte || !A.stand.lauf ? 'geschichte' : 'reise'; speichern(); G.Wirkung.zuruecksetzen(); G.Leinwand.neueSicht(); schaukasten = null; oeffnen('titel'); }, regeln() { vorher = A.ansicht; oeffnen('regeln'); }, zurueck() { oeffnen(vorher); },
    urteil(frage, antwort) { if (A.ansicht === 'bericht') { Aw.urteilen(E.id, frage, antwort); packen(); return; } Aw.urteilen(A.letzte, frage, antwort); oeffnen('ende'); },
    bericht() { if (A.ansicht !== 'bericht') vorher = A.ansicht; festhalten(); A.erzaehlt = E ? E.id : ''; A.kopiert = ''; packen(); }, gesendet() { const p = A.paket; if (p) setTimeout(() => { Aw.abhaken(p.linkIds); if (A.ansicht === 'bericht') packen(); }, 600); },
    kopieren() { const p = A.paket; if (p) Aw.kopieren(p.text).then(ging => { A.kopiert = ging ? 'Kopiert. Du kannst den Text jetzt überall einfügen.' : 'Kopieren geht hier nicht.'; if (ging) Aw.abhaken(p.ids); if (A.ansicht === 'bericht') oeffnen('bericht'); }); },
    loeschen() { oeffnen('loeschen'); }, loeschenja() { Aw.loeschen(false); A.kopiert = ''; packen(); }, berichtda() { oeffnen('bericht'); },
    leeren() { oeffnen('leeren'); }, leerenja() { P = E = null; G.Stand.zuruecksetzen(A.stand); Aw.loeschen(true); A.meldung = 'Alles ist zurückgesetzt.'; TATEN.titel(); A.meldung = ''; },
    ton() { const o = A.stand.optionen; o.ton = !o.ton; G.Ton.schalten(o.ton); speichern(); oeffnen(A.ansicht); },
    karte(i) { if (performance.now() - offenSeit < 450) return; if (!waehlen(S(), +i)) return; speichern(); vor.clear(); oeffnen(passend()); }, erneuern() { speichern(); location.reload(); }
  };
  function packen() { A.paket = undefined; oeffnen('bericht'); Aw.paket().then(p => { A.paket = p; if (A.ansicht === 'bericht') oeffnen('bericht'); }); }
  function waehlen(s, i) { const w = s.wahl, k = w && w.karten[i], g = k && G.Gunst.GABEN[k.id]; const art = w && w.art; if (!G.Kampf.waehlen(s, i)) return false; if (s.g) { if (E) Pr.gabe(E, s, art, k.id, (performance.now() - offenSeit) / 1000); } else if (P) Pr.karte(P, s, w, i, (performance.now() - offenSeit) / 1000); G.Wirkung.aus([{ a: 'gewaehlt', x: s.held.x, y: s.held.y, f: g ? G.Gunst.LEUTE[g.von || g.bund[0]].farbe : 'c5d0ea' }], s); return true; }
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
  const merken = s => { vor.clear(); vor.set(0, [s.held.x, s.held.y]); if (s.q) { vor.set('q', [s.q.x, s.q.y]); for (const p of s.leute) vor.set(p.nr, [p.x, p.y]); } for (const e of s.gegner) vor.set(e.nr, [e.x, e.y]); };
  // Das Tutorial: kurze Hinweise, jeder nur, bis man es einmal getan hat
  function lernen(s, ein) {
    const g = A.stand.gelernt, h = s.held; if (s.rede && !(ein.x || ein.y)) return;
    if (!g.laufen) { if (ein.x || ein.y) { if (!gelaufen) gelaufen = s.zeit; if (s.zeit - gelaufen > 50) { g.laufen = true; A.ansage = ''; gelaufen = 0; } } else if (!gelaufen) sagen('Leg einen Finger auf und zieh, um zu laufen.', 1); return; }
    // Im Prolog sagt Dornfels, was zu tun ist. Unten steht es noch einmal in einem Satz
    if (s.g && G.Prolog.ORTE.includes(s.g.ort)) { if (h.sprint > 0) g.sprint = true; const t = G.Prolog.hinweis(s); if (t && A.ansageT <= 0.5) sagen(t, 1); return; }
    if (s.g && !s.g.gesehen.knopf) { if (s.g.gesehen.kommst && !s.rede) sagen('Lauf zurück zu dem Kalb.', 1); return; }
    if (!g.sprint) { if (h.sprint > 0) { g.sprint = true; sagen('Gut. Dein Schwert schlägt von selbst zu.', 3); } else sagen('Tipp dabei mit einem zweiten Finger: Dash.', 1); return; }
    if (s.g) { lernenGeschichte(s, g, h); return; } if (s.uebung) { if (!geholt && !(h.kraft > 0) && s.technik.ausholen && s.gegner.length && A.ansageT <= 0.5) sagen('Bleib stehen: Dann holt Jost aus.', 1); return; }
    if (!g.lohn && s.stand === 'lohn' && A.ansageT <= 0.5) sagen('Lauf zum leuchtenden Zeichen.', 1);
    if (g.lohn && !g.wege && s.stand === 'offen' && A.ansageT <= 0.5) sagen('Folge einem Weg. Die Tafel zeigt, was dich am nächsten Ort erwartet.', 1);
    if (!g.ruf && h.ruf >= 100 && s.stand === 'kampf' && A.ansageT <= 0.5) sagen('Dein Ruf ist bereit. Tipp unten rechts auf den Knopf.', 1);
  }
  // Auf dem Übungsplatz: Ausholen sieht man nicht, bevor man es einmal getan hat
  let geholt = false, gehalten = false;
  const BLEIB = 'Bleib stehen, dann kommt Quendel zu dir.';
  function lernenGeschichte(s, g, h) {
    const k = s.g; if (h.kniet) { g.kalb = true; if (A.ansage === BLEIB) A.ansageT = 0.01; } if (A.ansageT > 0.5) return; if (h.fest > 0 && !g.schlinge) { if (h.sprint > 0) g.schlinge = true; else sagen('Du hängst in einer Schlinge. Ein Dash reißt dich los.', 1); return; } if (s.rede) return;
    if (!g.fund && s.stand === 'lohn' && s.fundstuecke.length) sagen('Lauf zu einem der beiden Funde. Der andere versinkt wieder.', 1); else if (s.stand !== 'offen') return;
    else if (!g.frage && G.Geschichte.fragbar(s)) sagen('Tipp unten rechts auf Fragen.', 1);
    else if (k.ort === 'hochsitz' && !k.tragen && k.gesehen.wilda && s.spuren.some(q => !q.da)) sagen('Lauf zu den drei Spuren und sieh sie dir an.', 1);
    else if (!g.kalb && k.gesehen.name && k.ort === 'wald1') sagen(BLEIB, 1);
    else if (s.q.tut === 'döst' && Math.hypot(h.x - s.q.x, h.y - s.q.y) > 1.5) sagen('Bleib kurz bei Quendel, bis es aufwacht.', 1);
    else if (k.ort === G.Geschichte.LAGER && !k.fertig && k.gesehen.hohl | k.gesehen.laub && (k.tag > 1 ? k.tragen > 1 : G.Geschichte.geschafft(k)) && (k.gesehen.tasche || s.zeit % 1500 > 1100)) sagen('Setz dich ans Lagerfeuer.', 1);
  }
  function ansagen(l, s) {
    const g = A.stand.gelernt, N = G.KI.gegner.ARTEN;
    for (const e of l) { if (e.a === 'geschafft' && s.uebung) sagen(`Geschafft in ${e.zeit.toFixed(1).replace('.', ',')} Sekunden, ${e.treffer ? e.treffer === 1 ? 'ein Treffer ging durch' : e.treffer + ' Treffer gingen durch' : 'ohne einen Kratzer'}.`, 2.4); if (e.a === 'geladen' && !geholt) { geholt = true; sagen('Aufgeladen! Läufst du los, hält es, bis der Ring leer ist.', 3.2); } if (e.a === 'geblockt' && !gehalten) { gehalten = true; sagen('Der Schild hat gehalten! Jetzt füllt sich der Ring neu.', 2.6); } if (e.a === 'umgefallen') sagen('Aufstehen, Staub abklopfen, noch einmal.', 2.2); if (e.a === 'boss') G.Menue.banner(N[e.art].name, N[e.art].titel, true); if (e.a === 'findling' && s.ort.art === 'boss') sagen('Benommen! Jetzt zuschlagen', 2); if (e.a === 'weiter') g.wege = true; if (e.a === 'ruf') g.ruf = true; if (e.a === 'nimmt') g.fund = true; if (e.a === 'schlinge' && e.wer === 'hasso') sagen('Hasso hängt fest! Jetzt zuschlagen', 2); if (e.a === 'frage') g.frage = true; if (e.a === 'wahl') { g.lohn = true; begegnen(s); } }
  }
  function schritt() {
    const s = S(), ein = Object.assign(G.Finger.lesen(), { ruf: A.ruf, kaufen: A.kaufen, frage: A.frage, gaben: A.gaben }); A.ruf = A.kaufen = A.frage = A.gaben = false; merken(s); lernen(s, ein); const l = G.Kampf.schritt(s, ein); if (P && reise()) Pr.schritt(P, s, l); else if (E && s.g) Pr.erzaehlt(E, s, l); if (l.length) { G.Wirkung.aus(l, s); ansagen(l, s); }
    if (A.ansageT > 0) { A.ansageT -= DT; if (A.ansageT <= 0) A.ansage = ''; }
    if (s.phase === 'abend') { festhalten(); speichern(); A.wahlT = A.tempo > 1 ? 0 : 1.6; } else if (s.phase === 'wahl') { speichern(); A.wahlT = A.tempo > 1 ? 0 : 0.3; } else if (s.phase === 'ende') { const b = A.stand.bilanz, e = s.ergebnis; abschliessen(); if (e.sieg && !s.sprung) { b.siege++; b.beste = b.beste ? Math.min(b.beste, e.zeit) : e.zeit; } speichern(); }
    if (s.zeit - gespeichert > 300 || s.zeit < gespeichert) { gespeichert = s.zeit; speichern(); }
  }
  const zwischen = anteil => e => { const v = vor.get(e.nr || 0); return v ? { x: v[0] + (e.x - v[0]) * anteil, y: v[1] + (e.y - v[1]) * anteil } : e; };
  // Hinter dem Titel sitzt Jost am Lagerfeuer unter der Rastlinde, Quendel schläft in seiner Kuhle. Nur Feuer, Licht und Laub bewegen sich
  function hintergrund() { if (!amTitel && S()) return S(); if (!schaukasten) { const s = schaukasten = G.Geschichte.neu(7), g = s.g; G.Geschichte.betreten(s, G.Geschichte.LAGER, null); const r = G.Level.von(s).raum; Object.assign(s.held, { x: r.mx - 1.2, y: r.my + 0.9, w: 1.2, sitzt: true }); Object.assign(s.q, { x: r.mx - 4, y: r.my - 1.5, w: 0, tut: 'bett', ziel: null }); g.feuer = 1; s.abend = 1.3; } return schaukasten; }
  // Das Lager links neben den Knöpfen, egal wie breit das Handy ist
  const lagerblick = s => { const { W } = G.Leinwand.masse(), knoepfe = 490 / innerWidth * W; return { x: s.held.x - 1.1 + (W / 2 - Math.min(118, (W - knoepfe) / 2 - 66)) / 28, y: s.held.y - 0.5 }; };
  function bildLauf(t) {
    if (!laeuft) return; requestAnimationFrame(bildLauf); if (!G.Leinwand.bereit()) return;
    if (A.ansicht !== 'spiel') { if (t - letzte < (A.ansicht === 'titel' ? 100 : 1e9) && !A.neu) return; A.neu = false; const dt = Math.min(0.1, (t - letzte) / 1000); letzte = t; zeit += dt; G.Wirkung.blenden(0); const s = hintergrund(), w = G.Wirkung.weiter(s, 0.001); w.blick = amTitel ? lagerblick(s) : null; G.Leinwand.malen(s, e => e, w, zeit); return; }
    const echt = Math.max(0, (t - letzte) / 1000), dt = Math.min(0.1, echt); letzte = t; zeit += dt; const s = S(); if (s.phase === 'lauf') zaehlen(echt);
    wechseln(s, dt * A.tempo); const v = A.tempo > 1 ? 1 : G.Wirkung.tempo(dt);
    if (s.phase === 'lauf' && v) { rest += dt * A.tempo * v; let n = 0; while (rest >= DT && n++ < 6 * A.tempo && A.ansicht === 'spiel' && s.phase === 'lauf') { rest -= DT; schritt(); } if (rest > DT) rest = 0; }
    const w = G.Wirkung.weiter(s, dt * Math.min(4, A.tempo) * (v || 0.15)); w.blick = null; G.Leinwand.malen(s, zwischen(s.phase === 'lauf' ? rest / DT : 1), w, zeit); G.Menue.werte(s, A.ansage);
    if (s.phase === 'abend' && (A.wahlT -= dt) <= 0) oeffnen('abend'); if (s.phase === 'ende' && w.ende == null) w.ende = 9; if (s.phase === 'ende' && w.ende > (s.ergebnis.sieg ? 1.8 : 1.2) && A.ansicht === 'spiel') oeffnen('ende'); if (s.phase === 'wahl' && (A.wahlT -= dt) <= 0) oeffnen('wahl');
  }
  // Am Ende eines Weges wird es dunkel, am nächsten Ort wieder hell
  function wechseln(s, dt) { const b = G.Wirkung.blende(); if (s.phase !== 'wechsel') { if (b > 0) G.Wirkung.blenden(Math.max(0, b - dt * 3)); return; } if (b < 1) { G.Wirkung.blenden(Math.min(1, b + dt * (s.g && s.g.sinkt ? 0.85 : 5))); return; } G.Kampf.wechseln(s); angekommen(); speichern(); }
  // Bilder je Sekunde im Mittel und in der langsamsten Sekunde
  function zaehlen(dt) { if (uebt()) return; const b = reise() ? bilder || (bilder = BILDER()) : bilderE || (bilderE = BILDER()); b.n++; b.t += dt; b.sn++; b.st += dt; if (b.st >= 1) { const f = b.sn / b.st; b.tief = b.tief ? Math.min(b.tief, f) : f; b.sn = b.st = 0; } }
  function starten() { letzte = performance.now(); for (const b of [bilder, bilderE]) if (b) b.sn = b.st = 0; if (!laeuft) { laeuft = true; requestAnimationFrame(bildLauf); } }
  const neuMalen = () => { A.neu = true; };

  // ---------- Rahmen ----------
  const passt = () => { const quer = innerWidth > innerHeight; document.body.classList.toggle('hoch', !quer); if (!quer && A.stand) TATEN.pause(); G.Leinwand.groesse(); neuMalen(); };
  // Neue Fassung: nur außerhalb einer Partie anbieten, nie von selbst laden
  async function pruefen() { if (!G.KENNUNG || !/^http/.test(location.protocol)) return; try { const f = await (await fetch('fassung.json', { cache: 'no-store' })).json(); if (f.kennung && f.kennung !== G.KENNUNG) { A.fassungNeu = true; if (A.ansicht === 'titel') oeffnen('titel'); } } catch (e) { /* offline */ } }
  async function los() {
    laden(); G.Ton.schalten(A.stand.optionen.ton); await Promise.all([G.Leinwand.laden(document.getElementById('bild'), G.BOGEN.adresse, G.BOGEN.daten), document.fonts ? Promise.all([document.fonts.load('20px Jersey'), document.fonts.load('20px Jacquard')]) : 0]);
    document.getElementById('pause').addEventListener('pointerdown', druecken); for (const n of ['ruf', 'kaufen', 'frage', 'gaben']) document.getElementById(n).addEventListener('pointerdown', taste(n)); G.Finger.einrichten(document.getElementById('flaeche'), G.Ton.wecken); addEventListener('resize', passt); addEventListener('orientationchange', () => setTimeout(passt, 200)); passt(); oeffnen('titel'); starten(); A.bereit = true;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { verdeckt = performance.now(); TATEN.pause(); speichern(); G.Ton.ruhen(); laeuft = false; } else { offenSeit += performance.now() - verdeckt; starten(); neuMalen(); pruefen(); } }); addEventListener('pagehide', speichern);
    for (const n of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest || !e.target.closest('.rolle, .liste')) e.preventDefault(); }, { passive: false });
    if ('serviceWorker' in navigator && G.KENNUNG && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); pruefen();
  }
  G.App = { A, speichern, neuMalen, pruefen };
  los().catch(e => { document.body.classList.add('fehler'); const f = document.getElementById('fenster'); f.hidden = false; f.className = 'titel'; f.innerHTML = '<div class="titel"><h1>Farnkrone</h1><p class="meldung">Das Spiel startet auf diesem Gerät nicht. Es braucht WebGL 2, auf dem iPhone ab iOS 15.</p></div>'; console.error(e); });
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
