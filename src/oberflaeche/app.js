// Ablauf: Fenster, Spielschleife, Speichern, neue Fassungen.
(function (G) {
  'use strict';
  const ORT = 'grabwacht.stand', DT = G.Kampf.DT, A = { stand: null, ansicht: 'titel', meldung: '', fassungNeu: false, tempo: 1, ansage: '', ansageT: 0 };
  let rest = 0, letzte = 0, vor = new Map(), laeuft = false, wirkungen = null, offenSeit = 0, vorRegeln = 'titel', gespeichert = 0, zeit = 0, schaukasten = null;
  const S = () => A.stand.lauf, wuerfeln = () => (Math.random() * 2 ** 31) | 0;

  // ---------- Speichern ----------
  function speichern() { try { localStorage.setItem(ORT, G.Stand.schreiben(A.stand)); } catch (e) { /* Speicher voll oder gesperrt: Es geht ohne weiter */ } }
  function laden() {
    let t = null; try { t = localStorage.getItem(ORT); } catch (e) { /* gesperrt */ } const { stand, meldung } = G.Stand.lesen(t, wuerfeln()); A.stand = stand;
    if (meldung === 'defekt' || meldung === 'zukunft') { try { localStorage.setItem(ORT + '.alt', t); } catch (e) { /* voll */ } }
    A.meldung = { defekt: 'Der alte Spielstand war nicht lesbar. Du fängst neu an.', zukunft: 'Der Spielstand stammt aus einer neueren Fassung. Du fängst neu an.', laufweg: 'Die angefangene Nacht passte nicht mehr zu dieser Fassung.' }[meldung] || '';
    if (S() && S().phase === 'ende') A.stand.lauf = null;
  }

  // ---------- Fenster ----------
  function oeffnen(n) { A.ansicht = n || 'spiel'; offenSeit = performance.now(); G.Menue.zeigen(n, A); if (n) G.Finger.loslassen(); else starten(); neuMalen(); }
  const sagen = (t, dauer) => { A.ansage = t; A.ansageT = dauer; };
  function beginnen(nacht) { A.stand.lauf = G.Kampf.neu(A.stand.friedhof, nacht, wuerfeln()); A.stand.bilanz[nacht].versuche++; A.meldung = ''; G.Wirkung.zuruecksetzen(); G.Leinwand.neueSicht(); G.Menue.vergessen(); vor.clear(); speichern(); oeffnen(null); if (A.stand.gelernt.sprint) sagen(G.Level.NAECHTE[nacht].name, 2); }
  const TATEN = {
    beginn: beginnen, weiter() { G.Leinwand.neueSicht(); G.Menue.vergessen(); vor.clear(); const p = S().phase; oeffnen(p === 'lauf' ? null : p); }, pause() { if (A.ansicht !== 'spiel' || S().phase !== 'lauf') return; speichern(); oeffnen('pause'); },
    titel() { if (S() && S().phase === 'ende') A.stand.lauf = null; speichern(); G.Wirkung.zuruecksetzen(); G.Leinwand.neueSicht(); schaukasten = null; oeffnen('titel'); }, regeln() { vorRegeln = A.ansicht; oeffnen('regeln'); }, zurueck() { oeffnen(vorRegeln); },
    ton() { const o = A.stand.optionen; o.ton = !o.ton; G.Ton.schalten(o.ton); speichern(); oeffnen(A.ansicht); }, friedhof() { A.stand.friedhof = Math.floor(Math.random() * 100000); schaukasten = null; G.Leinwand.neueSicht(); speichern(); oeffnen('titel'); },
    karte(i) { if (performance.now() - offenSeit < 350) return; if (!G.Kampf.waehlen(S(), +i)) return; speichern(); const p = S().phase; oeffnen(p === 'lauf' ? null : p); }, erneuern() { speichern(); location.reload(); }
  };
  document.addEventListener('click', e => { const k = e.target.closest('[data-tat]'); if (!k) return; G.Ton.wecken(); G.Ton.spiele('tippen'); const [t, ...r] = k.dataset.tat.split(':'); TATEN[t](...r); });

  // ---------- Schleife ----------
  const merken = s => { vor.clear(); vor.set(0, [s.held.x, s.held.y]); for (const e of s.gegner) vor.set(e.nr, [e.x, e.y]); };
  function lernen(s, ein) {
    const g = A.stand.gelernt; if (!g.laufen) { if (ein.x || ein.y) { if (!A.gelaufen) A.gelaufen = s.zeit; if (s.zeit - A.gelaufen > 50) { g.laufen = true; A.ansage = ''; A.gelaufen = 0; } } else if (!A.gelaufen) sagen('Leg einen Finger auf und zieh, um zu laufen.', 1); return; }
    if (!g.sprint) { if (s.held.sprint > 0) { g.sprint = true; sagen('Gut. Dein Paladin schlägt von selbst zu.', 3.5); } else sagen('Tipp dabei mit einem zweiten Finger: Dash.', 1); }
  }
  function ansagen(l, s) {
    for (const e of l) { if (e.a === 'ritter') sagen('Ein Grabritter erhebt sich', 2.5); if (e.a === 'boss') sagen('Lock den Wächter gegen eine Säule!', 4); if (e.a === 'truheda') sagen('Eine Truhe erscheint', 2); if (e.a === 'geschafft' && e.raum === 'zwei' && s.gruppen.find(g => g.raum === 'neben').stand === 'wartet') A.hinweis = 1; if (e.a === 'saeule') sagen('Benommen! Jetzt zuschlagen', 2); }
    if (A.hinweis && s.phase === 'lauf' && !s.warten) { A.hinweis = 0; const L = G.Level.holen(s.saat), oben = G.Level.raum(L, 'neben').y < G.Level.raum(L, 'zwei').y; sagen(`${oben ? 'Oben' : 'Unten'} führt ein Seitenweg zu einer Truhe`, 3.5); }
  }
  function schritt() {
    const s = S(), ein = G.Finger.lesen(); merken(s); lernen(s, ein); const l = G.Kampf.schritt(s, ein); if (l.length) { G.Wirkung.aus(l); ansagen(l, s); }
    if (A.ansageT > 0) { A.ansageT -= DT; if (A.ansageT <= 0) A.ansage = ''; }
    if (s.phase === 'karten') { speichern(); oeffnen('karten'); } else if (s.phase === 'ende') { const b = A.stand.bilanz[s.nacht], e = s.ergebnis; if (e.sieg) { b.siege++; b.beste = b.beste ? Math.min(b.beste, e.zeit) : e.zeit; } speichern(); }
    if (s.zeit - gespeichert > 300 || s.zeit < gespeichert) { gespeichert = s.zeit; speichern(); }
  }
  const zwischen = anteil => e => { const v = vor.get(e.nr || 0); return v ? { x: v[0] + (e.x - v[0]) * anteil, y: v[1] + (e.y - v[1]) * anteil } : e; };
  // Hinter dem Titel steht der Friedhof still, nur das Feuer flackert
  function hintergrund() { if (S()) return S(); if (!schaukasten) schaukasten = G.Kampf.neu(A.stand.friedhof, 'schuetzen'); return schaukasten; }
  function bildLauf(t) {
    if (!laeuft) return; requestAnimationFrame(bildLauf); if (!G.Leinwand.bereit()) return;
    if (A.ansicht !== 'spiel') { if (t - letzte < (A.ansicht === 'titel' ? 100 : 1e9) && !A.neu) return; A.neu = false; const dt = Math.min(0.1, (t - letzte) / 1000); letzte = t; zeit += dt; G.Leinwand.malen(hintergrund(), e => e, G.Wirkung.weiter(hintergrund(), 0.001), zeit); return; }
    const dt = Math.min(0.1, Math.max(0, (t - letzte) / 1000)); letzte = t; zeit += dt; const s = S();
    if (s.phase === 'lauf') { rest += dt * A.tempo; let n = 0; while (rest >= DT && n++ < 6 * A.tempo && A.ansicht === 'spiel' && s.phase === 'lauf') { rest -= DT; schritt(); } if (rest > DT) rest = 0; }
    const w = G.Wirkung.weiter(s, dt * Math.min(4, A.tempo)); G.Leinwand.malen(s, zwischen(s.phase === 'lauf' ? rest / DT : 1), w, zeit); G.Menue.werte(s, A.ansage);
    if (s.phase === 'ende' && w.ende > 1.6 && A.ansicht === 'spiel') oeffnen('ende');
  }
  function starten() { letzte = performance.now(); if (!laeuft) { laeuft = true; requestAnimationFrame(bildLauf); } }
  const neuMalen = () => { A.neu = true; };

  // ---------- Rahmen ----------
  const passt = () => { const quer = innerWidth > innerHeight; document.body.classList.toggle('hoch', !quer); if (!quer && A.stand) TATEN.pause(); G.Leinwand.groesse(); neuMalen(); };
  // Neue Fassung: nur außerhalb einer Partie anbieten, nie von selbst laden
  async function pruefen() { if (!G.KENNUNG || !/^http/.test(location.protocol)) return; try { const f = await (await fetch('fassung.json', { cache: 'no-store' })).json(); if (f.kennung && f.kennung !== G.KENNUNG) { A.fassungNeu = true; if (A.ansicht === 'titel') oeffnen('titel'); } } catch (e) { /* offline */ } }
  async function los() {
    laden(); G.Ton.schalten(A.stand.optionen.ton); await Promise.all([G.Leinwand.laden(document.getElementById('bild'), G.BOGEN.adresse, G.BOGEN.daten), document.fonts ? Promise.all([document.fonts.load('20px Jersey'), document.fonts.load('20px Jacquard')]) : 0]);
    G.Finger.einrichten(document.getElementById('flaeche'), G.Ton.wecken); addEventListener('resize', passt); addEventListener('orientationchange', () => setTimeout(passt, 200)); passt(); oeffnen('titel'); starten(); A.bereit = true;
    document.addEventListener('visibilitychange', () => { if (document.hidden) { TATEN.pause(); speichern(); G.Ton.ruhen(); laeuft = false; } else { starten(); neuMalen(); pruefen(); } }); addEventListener('pagehide', speichern);
    for (const n of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest || !e.target.closest('.rolle, .liste')) e.preventDefault(); }, { passive: false });
    if ('serviceWorker' in navigator && G.KENNUNG && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); pruefen();
  }
  G.App = { A, speichern, neuMalen, pruefen };
  los().catch(e => { document.body.classList.add('fehler'); const f = document.getElementById('fenster'); f.hidden = false; f.className = 'titel'; f.innerHTML = '<div class="titel"><h1>Grabwacht</h1><p class="meldung">Das Spiel startet auf diesem Gerät nicht. Es braucht WebGL 2, auf dem iPhone ab iOS 15.</p></div>'; console.error(e); });
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
