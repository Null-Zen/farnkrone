// Ablauf: Fenster, Spielschleife, Speichern, neue Fassungen.
(function (G) {
  'use strict';
  const ORT = 'farnkrone.stand', DT = G.Kampf.DT, A = { stand: null, ansicht: 'titel', meldung: '', fassungNeu: false, tempo: 1, ansage: '', ansageT: 0 };
  let rest = 0, letzte = 0, vor = new Map(), laeuft = false, wirkungen = null, offenSeit = 0, vorher = 'titel', gespeichert = 0, zeit = 0, schaukasten = null, P = null, bilder = null, verdeckt = 0;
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
  function protokoll() { bilder = BILDER(); return Pr.neu(S(), Math.random().toString(36).slice(2, 10), A.stand.naechte, G.FASSUNG || ''); }
  // Schließt die Reise ab und merkt sie für den Bericht. Ganz kurze abgebrochene Reisen sagen nichts aus
  function abschliessen() { if (!P) return; const b = bilder, n = Pr.ende(P, S(), b && b.t > 5 ? [b.n / b.t, b.tief || b.n / b.t] : null); P = null; if (n.aus !== 'auf' || n.t > 20) { Aw.merken(n); A.letzte = n.id; } }

  // ---------- Fenster ----------
  function oeffnen(n) { A.ansicht = n || 'spiel'; offenSeit = performance.now(); G.Menue.zeigen(n, A); if (n) G.Finger.loslassen(); else starten(); neuMalen(); }
  // Welches Fenster gehört zum Stand?
  const passend = () => S().phase === 'lauf' ? null : S().phase;
  const sagen = (t, dauer) => { A.ansage = t; A.ansageT = dauer; };
  function beginnen(nacht, waffe = G.Waffen.DABEI[0]) {
    if (S() && S().phase !== 'ende') abschliessen(); const g = A.stand.gelernt; A.stand.lauf = G.Kampf.neu(G.Stand.wuerfeln(A.stand), nacht, waffe, wuerfeln()); A.stand.bilanz[nacht][waffe].versuche++; A.stand.naechte++; P = protokoll(); A.meldung = ''; G.Wirkung.zuruecksetzen(); G.Leinwand.neueSicht(); G.Menue.vergessen(); vor.clear();
    if (g.sprint) sagen(G.Level.NAECHTE[nacht].name, 2); speichern(); oeffnen(null);
  }
  const TATEN = {
    // Eine angefangene Reise geht nie ungefragt verloren
    nacht(n) { A.nacht = n; if (S() && S().phase !== 'ende') oeffnen('aufbruch'); else beginnen(n); }, beginn: beginnen, weiter() { G.Leinwand.neueSicht(); G.Menue.vergessen(); vor.clear(); oeffnen(passend()); }, pause() { if (A.ansicht !== 'spiel' || S().phase !== 'lauf') return; speichern(); oeffnen('pause'); },
    titel() { if (S() && S().phase === 'ende') A.stand.lauf = null; speichern(); G.Wirkung.zuruecksetzen(); G.Leinwand.neueSicht(); schaukasten = null; oeffnen('titel'); }, regeln() { vorher = A.ansicht; oeffnen('regeln'); }, zurueck() { oeffnen(vorher); },
    urteil(frage, antwort) { Aw.urteilen(A.letzte, frage, antwort); oeffnen('ende'); },
    bericht() { if (A.ansicht !== 'bericht') vorher = A.ansicht; A.kopiert = ''; packen(); }, gesendet() { const p = A.paket; if (p) setTimeout(() => { Aw.abhaken(p.linkIds); if (A.ansicht === 'bericht') packen(); }, 600); },
    kopieren() { const p = A.paket; if (p) Aw.kopieren(p.text).then(ging => { A.kopiert = ging ? 'Kopiert. Du kannst den Text jetzt überall einfügen.' : 'Kopieren geht hier nicht.'; if (ging) Aw.abhaken(p.ids); if (A.ansicht === 'bericht') oeffnen('bericht'); }); },
    loeschen() { oeffnen('loeschen'); }, loeschenja() { Aw.loeschen(false); A.kopiert = ''; packen(); }, berichtda() { oeffnen('bericht'); },
    leeren() { oeffnen('leeren'); }, leerenja() { P = null; G.Stand.zuruecksetzen(A.stand); Aw.loeschen(true); A.meldung = 'Alles ist zurückgesetzt.'; TATEN.titel(); A.meldung = ''; },
    ton() { const o = A.stand.optionen; o.ton = !o.ton; G.Ton.schalten(o.ton); speichern(); oeffnen(A.ansicht); },
    karte(i) { if (performance.now() - offenSeit < 350) return; if (!waehlen(S(), +i)) return; speichern(); const p = S().phase; oeffnen(p === 'lauf' ? null : p); }, erneuern() { speichern(); location.reload(); }
  };
  function packen() { A.paket = undefined; oeffnen('bericht'); Aw.paket().then(p => { A.paket = p; if (A.ansicht === 'bericht') oeffnen('bericht'); }); }
  function waehlen(s, i) {
    const tausch = s.phase === 'tausch', wahl = tausch ? s.zauber.map(z => z.id) : s.wahl, anlass = tausch ? 'tausch' : s.anlass; if (!G.Kampf.waehlen(s, i)) return false;
    if (P) { if (i < 0) P.k.pop(); else Pr.karte(P, s, anlass, wahl, i, (performance.now() - offenSeit) / 1000); } return true;   // zurück aus dem Tausch: Die Wahl gilt nicht
  }
  // Pause wirkt schon beim Berühren: Liegt der Lauffinger auf, meldet das iPhone für einen zweiten Finger oft kein Tippen
  const druecken = e => { e.preventDefault(); if (A.ansicht !== 'spiel') return; G.Ton.wecken(); G.Ton.spiele('tippen'); TATEN.pause(); };
  document.addEventListener('click', e => { const k = e.target.closest('[data-tat]'); if (!k || k.id === 'pause' && A.ansicht !== 'spiel') return; G.Ton.wecken(); G.Ton.spiele('tippen'); const [t, ...r] = k.dataset.tat.split(':'); TATEN[t](...r); });

  // ---------- Schleife ----------
  const merken = s => { vor.clear(); vor.set(0, [s.held.x, s.held.y]); for (const e of s.gegner) vor.set(e.nr, [e.x, e.y]); };
  function lernen(s, ein) {
    const g = A.stand.gelernt; if (!g.laufen) { if (ein.x || ein.y) { if (!A.gelaufen) A.gelaufen = s.zeit; if (s.zeit - A.gelaufen > 50) { g.laufen = true; A.ansage = ''; A.gelaufen = 0; } } else if (!A.gelaufen) sagen('Leg einen Finger auf und zieh, um zu laufen.', 1); return; }
    if (!g.sprint) { if (s.held.sprint > 0) { g.sprint = true; sagen('Gut. Dein Knappe schlägt von selbst zu.', 3.5); } else sagen('Tipp dabei mit einem zweiten Finger: Dash.', 1); }
  }
  function ansagen(l, s) {
    const N = G.Level.NAECHTE[s.nacht], g = A.stand.gelernt;
    for (const e of l) {
      if (e.a === 'ritter') sagen(N.naht, 2.5); if (e.a === 'boss') sagen(N.lockt, 4); if (e.a === 'truheda') sagen('Eine Truhe erscheint', 2); if (e.a === 'findling') sagen('Benommen! Jetzt zuschlagen', 2);
      if (e.a === 'prall' && e.klein && !g.benommen) { g.benommen = true; sagen('Benommen! Jetzt trifft alles doppelt so hart', 3); }
      if (e.a === 'geschafft' && e.raum === 'zwei' && s.gruppen.find(q => q.raum === 'neben').stand === 'wartet') A.hinweis = 1;
    }
    if (A.hinweis && s.phase === 'lauf' && !s.warten) { A.hinweis = 0; const L = G.Level.von(s), oben = G.Level.raum(L, 'neben').my < G.Level.raum(L, 'zwei').my; sagen(`${oben ? 'Oben' : 'Unten'} führt ein Seitenweg zu einer Truhe`, 3.5); }
  }
  function schritt() {
    const s = S(), ein = G.Finger.lesen(); merken(s); lernen(s, ein); const l = G.Kampf.schritt(s, ein); if (P) Pr.schritt(P, s, l); if (l.length) { G.Wirkung.aus(l); ansagen(l, s); }
    if (A.ansageT > 0) { A.ansageT -= DT; if (A.ansageT <= 0) A.ansage = ''; }
    if (s.phase === 'karten') { speichern(); oeffnen(passend()); } else if (s.phase === 'ende') { const b = A.stand.bilanz[s.nacht][s.waffe], e = s.ergebnis; abschliessen(); if (e.sieg) { b.siege++; b.beste = b.beste ? Math.min(b.beste, e.zeit) : e.zeit; } speichern(); }
    if (s.zeit - gespeichert > 300 || s.zeit < gespeichert) { gespeichert = s.zeit; speichern(); }
  }
  const zwischen = anteil => e => { const v = vor.get(e.nr || 0); return v ? { x: v[0] + (e.x - v[0]) * anteil, y: v[1] + (e.y - v[1]) * anteil } : e; };
  // Hinter dem Titel steht der Knappe am Bach, nur Wasser, Licht und Laub bewegen sich
  function hintergrund() { if (S()) return S(); if (!schaukasten) { schaukasten = G.Kampf.neu(5, 'wald', 'schwert'); const b = G.Level.von(schaukasten).bruecken[0], h = schaukasten.held; h.x = b.x - 0.4; h.y = b.y + 0.2; h.w = 0.9; } return schaukasten; }
  function bildLauf(t) {
    if (!laeuft) return; requestAnimationFrame(bildLauf); if (!G.Leinwand.bereit()) return;
    if (A.ansicht !== 'spiel') { if (t - letzte < (A.ansicht === 'titel' ? 100 : 1e9) && !A.neu) return; A.neu = false; const dt = Math.min(0.1, (t - letzte) / 1000); letzte = t; zeit += dt; G.Leinwand.malen(hintergrund(), e => e, G.Wirkung.weiter(hintergrund(), 0.001), zeit); return; }
    const echt = Math.max(0, (t - letzte) / 1000), dt = Math.min(0.1, echt); letzte = t; zeit += dt; const s = S(); if (s.phase === 'lauf') zaehlen(echt);
    if (s.phase === 'lauf' && !G.Wirkung.haelt(dt * A.tempo)) { rest += dt * A.tempo; let n = 0; while (rest >= DT && n++ < 6 * A.tempo && A.ansicht === 'spiel' && s.phase === 'lauf') { rest -= DT; schritt(); } if (rest > DT) rest = 0; }
    const w = G.Wirkung.weiter(s, dt * Math.min(4, A.tempo)); G.Leinwand.malen(s, zwischen(s.phase === 'lauf' ? rest / DT : 1), w, zeit); G.Menue.werte(s, A.ansage);
    if (s.phase === 'ende' && w.ende > 1.6 && A.ansicht === 'spiel') oeffnen(passend());
  }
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
    document.getElementById('pause').addEventListener('pointerdown', druecken); G.Finger.einrichten(document.getElementById('flaeche'), G.Ton.wecken); addEventListener('resize', passt); addEventListener('orientationchange', () => setTimeout(passt, 200)); passt(); oeffnen('titel'); starten(); A.bereit = true;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { verdeckt = performance.now(); TATEN.pause(); speichern(); G.Ton.ruhen(); laeuft = false; } else { offenSeit += performance.now() - verdeckt; starten(); neuMalen(); pruefen(); } }); addEventListener('pagehide', speichern);
    for (const n of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest || !e.target.closest('.rolle, .liste')) e.preventDefault(); }, { passive: false });
    if ('serviceWorker' in navigator && G.KENNUNG && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); pruefen();
  }
  G.App = { A, speichern, neuMalen, pruefen };
  los().catch(e => { document.body.classList.add('fehler'); const f = document.getElementById('fenster'); f.hidden = false; f.className = 'titel'; f.innerHTML = '<div class="titel"><h1>Farnkrone</h1><p class="meldung">Das Spiel startet auf diesem Gerät nicht. Es braucht WebGL 2, auf dem iPhone ab iOS 15.</p></div>'; console.error(e); });
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
