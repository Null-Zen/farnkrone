// Bedienung mit den Fingern, Fenster, Drehen, Tutorial
const test = require('node:test'), assert = require('node:assert/strict'), { starten, ART } = require('./browser');
const held = l => l(() => { const h = Farnkrone.App.A.stand.lauf.held; return { x: h.x, y: h.y, cd: h.sprintcd, sprint: h.sprint }; });
test('Erster Finger läuft, zweiter ist Dash, der zweite übernimmt nie', async () => {
  const s = await starten(), { p, lesen, tippen, finger, schritte, beginnen } = s; try {
    await beginnen('wald'); await schritte(3); const a = await held(lesen);
    await finger.runter(760, 300); await finger.zu(760, 340); await schritte(20); const b = await held(lesen); assert.ok(b.y > a.y + 0.5, 'rechte Hälfte, nach unten'); assert.ok(Math.abs(b.x - a.x) < 0.3); assert.equal(b.cd, 0, 'ohne zweiten Finger kein Dash');
    await finger.zu(720, 300); await finger.runter(120, 120, 1); await schritte(6); const c = await held(lesen); assert.ok(c.cd > 2, 'zweiter Finger: Dash');
    await finger.hoch(0); await schritte(20); const d = await held(lesen); await finger.zu(200, 220, 1); await schritte(20); const e = await held(lesen); assert.ok(Math.hypot(e.x - d.x, e.y - d.y) < 0.01, 'liegender Dash-Finger bewegt nicht');
    await finger.hoch(1); await finger.runter(100, 300); await finger.zu(140, 300); await schritte(20); const f = await held(lesen); assert.ok(f.x > e.x + 0.5, 'nächster erster Finger läuft wieder, auch links'); await finger.hoch(0); await schritte(20); const g = await held(lesen); await schritte(10); assert.equal((await held(lesen)).x, g.x); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Pause, Regeln, Ton und Hintergrund halten die Reise an', async () => {
  const s = await starten(), { p, lesen, tippen, schritte, beginnen } = s; try {
    await beginnen('wald'); await schritte(5); await tippen('#pause'); const z = await lesen(() => Farnkrone.App.A.stand.lauf.zeit); await tippen('[data-tat=regeln]'); assert.ok(await p.getByText('Bewegen und ausweichen').isVisible());
    const b = await p.locator('.rolle').boundingBox(); assert.ok(b.width > 500 && b.height > 250); assert.ok(await lesen(() => { const r = document.querySelector('.rolle'); r.scrollTop = 200; return r.scrollTop; }) > 100); await tippen('[data-tat=zurueck]'); await tippen('[data-tat=ton]'); assert.equal(await lesen(() => Farnkrone.App.A.stand.optionen.ton), false); await p.waitForTimeout(150); assert.equal(await lesen(() => Farnkrone.App.A.stand.lauf.zeit), z);
    await tippen('[data-tat=weiter]'); await schritte(5); await p.setViewportSize({ width: 428, height: 926 }); await p.waitForFunction(() => Farnkrone.App.A.ansicht === 'pause'); assert.ok(await p.getByText('ins Querformat').isVisible()); await p.setViewportSize({ width: 926, height: 428 }); await p.waitForFunction(() => !document.body.classList.contains('hoch')); await tippen('[data-tat=titel]'); assert.ok(await p.locator('[data-tat=weiter]').isVisible()); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Pause reagiert beim Berühren, auch wenn der Lauffinger aufliegt', async () => {
  const s = await starten(), { p, lesen, tippen, finger, schritte, beginnen } = s, ansicht = () => lesen(() => Farnkrone.App.A.ansicht); try {
    await beginnen('wald'); await finger.runter(230, 260); await finger.zu(272, 260); await schritte(10); const b = await p.locator('#pause').boundingBox(); assert.ok(b.width >= 80 && b.height >= 70 && b.x + b.width >= 925 && b.y <= 0, 'reicht bis in die Ecke');
    if (ART === 'chromium') await finger.runter(b.x + 12, b.height - 10, 1); else await p.locator('#pause').dispatchEvent('pointerdown', { pointerId: 11, pointerType: 'touch' });
    assert.equal(await ansicht(), 'pause', 'ohne loszulassen'); assert.equal(await lesen(() => Farnkrone.App.A.stand.lauf.held.sprintcd), 0, 'kein Dash'); await finger.hoch(1); await finger.hoch(0); await p.waitForTimeout(100); assert.equal(await ansicht(), 'pause', 'Loslassen schließt nicht');
    await tippen('[data-tat=weiter]'); const x = await lesen(() => Farnkrone.App.A.stand.lauf.held.x); await schritte(15); assert.equal(await lesen(() => Farnkrone.App.A.stand.lauf.held.x), x, 'läuft nicht von allein weiter'); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Neu aufbrechen: fragt nach, solange eine Reise läuft, und merkt sie als aufgegeben', async () => {
  const s = await starten(), { p, lesen, tippen, schritte, beginnen } = s; try {
    await beginnen('wald'); assert.deepEqual(await lesen(() => [Farnkrone.App.A.ansicht, Farnkrone.App.A.stand.lauf.waffe]), ['spiel', 'schwert'], 'geht sofort los'); await lesen(() => { Farnkrone.App.A.stand.lauf.held.leben = 1e5; Farnkrone.App.A.tempo = 6; }); await schritte(1500); const saat = await lesen(() => Farnkrone.App.A.stand.lauf.saat); await tippen('#pause'); await tippen('[data-tat=titel]');
    await beginnen('wald'); assert.ok(await p.getByText('Deine angefangene Reise endet damit').isVisible()); await tippen('[data-tat=titel]'); assert.ok(await p.locator('[data-tat=weiter]').isVisible(), 'Abbrechen behält sie'); await beginnen('wald'); await tippen('[data-tat="beginn:wald"]'); await schritte(5); assert.notEqual(await lesen(() => Farnkrone.App.A.stand.lauf.saat), saat, 'andere Kampfplätze'); assert.deepEqual(await lesen(() => { const A = Farnkrone.App.A; return [A.stand.lauf.waffe, A.stand.lauf.nacht, A.stand.naechte, Farnkrone.Auswertung.alle().map(x => x.n.aus).join()]; }), ['schwert', 'wald', 2, 'auf']); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Löschen: erst nach Rückfrage, Ungesendetes einzeln oder alles zusammen', async () => {
  const s = await starten(), { p, lesen, tippen } = s; try {
    const da = () => lesen(() => Farnkrone.Auswertung.alle().map(x => x.n.id).join()), stand = () => lesen(() => { const T = JSON.parse(localStorage.getItem('farnkrone.stand')); return [T.naechte, T.bilanz.wald.schwert.siege, !!T.lauf, T.optionen.ton].join(); });
    const fuellen = () => lesen(() => { const G = Farnkrone, A = G.App.A, S = A.stand.lauf = G.Kampf.neu(1, 'wald', 'schwert'); for (const id of ['alt', 'neu']) G.Auswertung.merken(G.Protokoll.ende(G.Protokoll.neu(S, id, 1, 'v'), S, null)); G.Auswertung.abhaken(['alt']); A.stand.naechte = 2; A.stand.bilanz.wald.schwert = { versuche: 2, siege: 1, beste: 200 }; A.stand.optionen.ton = false; G.Menue.zeigen('titel', A); });
    await fuellen(); await tippen('[data-tat=bericht]'); await tippen('[data-tat=loeschen]'); assert.ok(await p.getByText('eine Reise.').isVisible()); await tippen('[data-tat=berichtda]'); assert.equal(await da(), 'alt,neu', 'Abbrechen löscht nichts');
    await tippen('[data-tat=loeschen]'); await tippen('[data-tat=loeschenja]'); await p.getByText('schon gesendet').waitFor(); assert.equal(await da(), 'alt'); assert.equal(await p.locator('[data-tat=loeschen]').count(), 0); await tippen('[data-tat=zurueck]');
    await tippen('[data-tat=leeren]'); await tippen('[data-tat=titel]'); assert.equal(await da(), 'alt'); assert.equal(await stand(), '2,1,true,false'); await tippen('[data-tat=leeren]'); await tippen('[data-tat=leerenja]'); assert.ok(await p.getByText('Alles ist zurückgesetzt').isVisible());
    assert.equal(await da(), ''); assert.equal(await stand(), '0,0,false,false'); assert.equal(await p.locator('[data-tat=weiter], [data-tat=leeren]').count(), 0); await p.reload(); await s.bereit(); assert.equal(await da(), ''); assert.equal(await stand(), '0,0,false,false');
    // Aus dem Ende-Fenster heraus gelöscht: Das Fenster kommt ohne den Bericht zurecht
    await lesen(() => { const G = Farnkrone, A = G.App.A, S = A.stand.lauf = G.Kampf.neu(1, 'wald', 'schwert'); S.phase = 'ende'; S.ergebnis = { sieg: true, zeit: 200 }; G.Auswertung.merken(G.Protokoll.ende(G.Protokoll.neu(S, 'x', 1, 'v'), S, null)); A.letzte = 'x'; A.ansicht = 'ende'; G.Menue.zeigen('ende', A); });
    await tippen('[data-tat=bericht]'); await tippen('[data-tat=loeschen]'); await tippen('[data-tat=loeschenja]'); await tippen('[data-tat=zurueck]'); assert.ok(await p.getByText('Der Wald atmet auf').isVisible()); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Tutorial: erst laufen, dann Dash', async () => {
  const s = await starten({ gelernt: false }), { p, lesen, tippen, finger, schritte, beginnen } = s; try {
    await beginnen('wald'); await p.getByText('Leg einen Finger auf').waitFor(); await finger.runter(300, 200); await finger.zu(300, 160); await p.waitForFunction(() => Farnkrone.App.A.stand.gelernt.laufen); await p.getByText('zweiten Finger: Dash').waitFor(); await finger.runter(600, 200, 1); await finger.hoch(1); await p.waitForFunction(() => Farnkrone.App.A.stand.gelernt.sprint); await finger.hoch(0); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Alle Fenster passen auf kleine und große Handys', async () => {
  const s = await starten(), { p, lesen, tippen } = s; try {
    for (const [width, height] of [[667, 375], [812, 375], [844, 390], [926, 428], [956, 440]]) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(80);
      const zeigen = async (n, f) => { await lesen(f); const l = await lesen(() => [...document.querySelectorAll('#fenster button')].map(k => { const r = k.getBoundingClientRect(); return [k.textContent.slice(0, 20), r.left, r.top, r.right, r.bottom]; })); assert.ok(l.length); for (const [t, x, y, r, u] of l) { assert.ok(x >= 0 && y >= 0 && r <= width && u <= height, `${n} ${width}×${height}: „${t}“ ragt hinaus (${[x, y, r, u].map(Math.round)})`); assert.ok(u - y >= 44, `${t} zu niedrig`); } };
      const lauf = zu => `(() => { const G = Farnkrone, A = G.App.A, S = A.stand.lauf = G.Kampf.neu(1003, 'wald', 'hammer'); S.zauber = ['schildwurf', 'boden', 'lanze'].map(id => ({ id, rang: 2, evo: null, cd: 0 })); S.gaben = { kraft: 2, beben: 1, kegel: 1, leben: 1, atem: 1, licht: 1, nachhall: 1, segen: 1 }; ${zu}; })()`;
      await zeigen('titel', lauf("A.meldung = 'Der alte Spielstand war nicht lesbar. Du fängst neu an.'; G.Menue.zeigen('titel', A); A.meldung = ''")); await zeigen('loeschen', lauf("A.paket = { neu: 12 }; G.Menue.zeigen('loeschen', A)")); await zeigen('leeren', lauf("G.Menue.zeigen('leeren', A)")); await zeigen('titel voll', lauf("A.stand.naechte = 3; G.Auswertung.merken(G.Protokoll.ende(G.Protokoll.neu(S, 'y', 1, 'v'), S, null)); A.fassungNeu = true; G.Menue.zeigen('titel', A); A.fassungNeu = false")); await zeigen('aufbruch', lauf("A.nacht = 'wald'; G.Menue.zeigen('aufbruch', A)"));
      await zeigen('karten', lauf("S.wahl = ['neu:aura', 'rang:boden', 'frei:leben']; G.Menue.zeigen('karten', A)")); await zeigen('evo', lauf("S.wahl = ['evo:boden:a', 'evo:boden:b', 'evo:schildwurf:a', 'evo:schildwurf:b']; G.Menue.zeigen('karten', A)")); await zeigen('tausch', lauf("S.neuerZauber = 'aura'; G.Menue.zeigen('tausch', A)")); await zeigen('pause', lauf("G.Menue.zeigen('pause', A)")); await zeigen('evo mit Waffe', lauf("S.wahl = ['evo:lanze:a', 'evo:lanze:b', 'waffe:nachhall']; G.Menue.zeigen('karten', A)")); await zeigen('ende', lauf("S.ergebnis = { sieg: false, zeit: 200 }; S.bilanz.schaden = { waffe: 4000, boden: 900, schildwurf: 800, lanze: 600, nachhall: 300, kegel: 100, licht: 50 }; G.Auswertung.merken(G.Protokoll.ende(G.Protokoll.neu(S, 'x', 1, 'v'), S, null)); A.letzte = 'x'; G.Menue.zeigen('ende', A)")); await zeigen('bericht', lauf("A.paket = { neu: 12, link: 'https://github.com/', linkIds: [1, 2], ids: [1, 2, 3], text: '' }; A.kopiert = 'Kopieren geht hier nicht.'; G.Menue.zeigen('bericht', A)")); await zeigen('regeln', lauf("G.Menue.zeigen('regeln', A)"));
      const m = await lesen(() => Farnkrone.Leinwand.masse()); assert.ok(m.W >= width / m.faktor && m.H >= height / m.faktor);
    } assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
