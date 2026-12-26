// Bedienung mit den Fingern, Fenster, Drehen, Tutorial
const test = require('node:test'), assert = require('node:assert/strict'), { starten } = require('./browser');
const held = l => l(() => { const h = Grabwacht.App.A.stand.lauf.held; return { x: h.x, y: h.y, cd: h.sprintcd, sprint: h.sprint }; });
test('Erster Finger läuft, zweiter ist Dash, der zweite übernimmt nie', async () => {
  const s = await starten(), { p, lesen, tippen, finger, schritte } = s; try {
    await tippen('[data-tat="beginn:schilde"]'); await schritte(3); const a = await held(lesen);
    await finger.runter(760, 300); await finger.zu(760, 340); await schritte(20); const b = await held(lesen); assert.ok(b.y > a.y + 0.5, 'rechte Hälfte, nach unten'); assert.ok(Math.abs(b.x - a.x) < 0.3); assert.equal(b.cd, 0, 'ohne zweiten Finger kein Dash');
    await finger.zu(720, 300); await finger.runter(120, 120, 1); await schritte(6); const c = await held(lesen); assert.ok(c.cd > 2, 'zweiter Finger: Dash');
    await finger.hoch(0); await schritte(20); const d = await held(lesen); await finger.zu(200, 220, 1); await schritte(20); const e = await held(lesen); assert.ok(Math.hypot(e.x - d.x, e.y - d.y) < 0.01, 'liegender Dash-Finger bewegt nicht');
    await finger.hoch(1); await finger.runter(100, 300); await finger.zu(140, 300); await schritte(20); const f = await held(lesen); assert.ok(f.x > e.x + 0.5, 'nächster erster Finger läuft wieder, auch links'); await finger.hoch(0); await schritte(20); const g = await held(lesen); await schritte(10); assert.equal((await held(lesen)).x, g.x); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Pause, Regeln, Ton und Hintergrund halten die Nacht an', async () => {
  const s = await starten(), { p, lesen, tippen, schritte } = s; try {
    await tippen('[data-tat="beginn:schuetzen"]'); await schritte(5); await tippen('#pause'); const z = await lesen(() => Grabwacht.App.A.stand.lauf.zeit); await tippen('[data-tat=regeln]'); assert.ok(await p.getByText('Bewegen und ausweichen').isVisible());
    const b = await p.locator('.rolle').boundingBox(); assert.ok(b.width > 500 && b.height > 250); assert.ok(await lesen(() => { const r = document.querySelector('.rolle'); r.scrollTop = 200; return r.scrollTop; }) > 100); await tippen('[data-tat=zurueck]'); await tippen('[data-tat=ton]'); assert.equal(await lesen(() => Grabwacht.App.A.stand.optionen.ton), false); await p.waitForTimeout(150); assert.equal(await lesen(() => Grabwacht.App.A.stand.lauf.zeit), z);
    await tippen('[data-tat=weiter]'); await schritte(5); await p.setViewportSize({ width: 428, height: 926 }); await p.waitForFunction(() => Grabwacht.App.A.ansicht === 'pause'); assert.ok(await p.getByText('ins Querformat').isVisible()); await p.setViewportSize({ width: 926, height: 428 }); await p.waitForFunction(() => !document.body.classList.contains('hoch')); await tippen('[data-tat=titel]'); assert.ok(await p.locator('[data-tat=weiter]').isVisible()); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Tutorial: erst laufen, dann Dash', async () => {
  const s = await starten({ gelernt: false }), { p, lesen, tippen, finger, schritte } = s; try {
    await tippen('[data-tat="beginn:schuetzen"]'); await p.getByText('Leg einen Finger auf').waitFor(); await finger.runter(300, 200); await finger.zu(300, 160); await p.waitForFunction(() => Grabwacht.App.A.stand.gelernt.laufen); await p.getByText('Dash').waitFor(); await finger.runter(600, 200, 1); await finger.hoch(1); await p.waitForFunction(() => Grabwacht.App.A.stand.gelernt.sprint); await finger.hoch(0); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
test('Alle Fenster passen auf kleine und große Handys', async () => {
  const s = await starten(), { p, lesen, tippen } = s; try {
    for (const [width, height] of [[667, 375], [812, 375], [844, 390], [926, 428], [956, 440]]) {
      await p.setViewportSize({ width, height }); await p.waitForTimeout(80);
      const zeigen = async (n, f) => { await lesen(f); const l = await lesen(() => [...document.querySelectorAll('#fenster button')].map(k => { const r = k.getBoundingClientRect(); return [k.textContent.slice(0, 20), r.left, r.top, r.right, r.bottom]; })); assert.ok(l.length); for (const [t, x, y, r, u] of l) { assert.ok(x >= 0 && y >= 0 && r <= width && u <= height, `${n} ${width}×${height}: „${t}“ ragt hinaus (${[x, y, r, u].map(Math.round)})`); assert.ok(u - y >= 44, `${t} zu niedrig`); } };
      const lauf = zu => `(() => { const G = Grabwacht, A = G.App.A, S = A.stand.lauf = G.Kampf.neu(1003, 'schilde'); S.zauber = ['schildwurf', 'boden', 'lanze'].map(id => ({ id, rang: 2, evo: null, cd: 0 })); ${zu}; })()`;
      await zeigen('titel', lauf("A.meldung = 'Der alte Spielstand war nicht lesbar. Du fängst neu an.'; G.Menue.zeigen('titel', A); A.meldung = ''"));
      await zeigen('karten', lauf("S.wahl = ['neu:aura', 'rang:boden', 'passiv:leben']; G.Menue.zeigen('karten', A)")); await zeigen('evo', lauf("S.wahl = ['evo:boden:a', 'evo:boden:b', 'evo:schildwurf:a', 'evo:schildwurf:b']; G.Menue.zeigen('karten', A)")); await zeigen('tausch', lauf("S.neuerZauber = 'aura'; G.Menue.zeigen('tausch', A)")); await zeigen('pause', lauf("G.Menue.zeigen('pause', A)")); await zeigen('ende', lauf("S.ergebnis = { sieg: false, zeit: 200 }; G.Menue.zeigen('ende', A)")); await zeigen('regeln', lauf("G.Menue.zeigen('regeln', A)"));
      const m = await lesen(() => Grabwacht.Leinwand.masse()); assert.ok(m.W >= width / m.faktor && m.H >= height / m.faktor);
    } assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
