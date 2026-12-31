// Eine ganze Reise mit Ziehen und Tippen, vom Titel bis zum Sieg
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path'), { starten } = require('./browser'), Werkzeug = require('../werkzeuge/auswertung');
test('Ganze Reise spielen: laufen, ausweichen, Gaben wählen, rufen, kaufen, neu laden, siegen, Bericht senden', { timeout: 420000 }, async () => {
  const s = await starten(), { p, lesen, tippen, finger, druecken, beginnen } = s, spieler = path.join(__dirname, '../src/ki/spieler.js');
  try {
    await p.addScriptTag({ path: spieler }); await beginnen();
    const stark = () => lesen(() => { const A = Farnkrone.App.A, S = A.stand.lauf; S.held.voll = 100000; S.held.leben = 90000; S.muenzen += 200; }); await stark();
    let wahlen = 0, neu = false, dash = 0, rufe = 0, gekauft = 0; const M = [230, 260], ende = Date.now() + 360000, inhalt = () => lesen(() => { const S = Farnkrone.App.A.stand.lauf; return { g: S.gaben, k: S.kunst, o: S.ort }; });
    while (Date.now() < ende) {
      const z = await lesen(() => { const G = Farnkrone, A = G.App.A, S = A.stand.lauf; if (A.ansicht !== 'spiel') return { a: A.ansicht }; if (S.phase !== 'lauf') return { a: 'warten' }; if (!Object.keys(S.gaben).some(id => G.Gunst.GABEN[id].platz === 'ruf') && S.ort.nr === 2) S.gaben.esse = { r: 1, s: 1 }; A.tempo = S.stand === 'kampf' ? 4 : 1.5; for (const e of S.gegner) e.leben = Math.min(e.leben, e.voll * 0.6); return { a: 'spiel', e: G.KI.spieler.bewegung(S, 0.6), nr: S.ort.nr }; });
      if (z.a === 'wahl') { if (finger.liegt(0)) await finger.hoch(0); await p.waitForTimeout(480); const l = await p.locator('.gabe').count(); await tippen(`[data-tat="karte:${wahlen % l}"]`); wahlen++; continue; }
      if (z.a === 'ende') break; if (z.a !== 'spiel') { await p.waitForTimeout(40); continue; }
      if (!neu && z.nr === 3) { neu = true; await finger.hoch(0); await lesen(() => { Farnkrone.App.speichern(); }); const vor = await inhalt(); await p.reload(); await s.bereit(); await p.addScriptTag({ path: spieler }); assert.deepEqual(await inhalt(), vor); await tippen('[data-tat=weiter]'); await stark(); continue; }
      if (z.e.x || z.e.y) { if (!finger.liegt(0)) await finger.runter(...M); await finger.zu(M[0] + z.e.x * 45, M[1] + z.e.y * 45); } else if (finger.liegt(0)) await finger.hoch(0);
      if (z.e.sprint && finger.liegt(0)) { await finger.runter(600, 200, 1); await finger.hoch(1); dash++; } if (z.e.ruf && await p.locator('#ruf.voll').count()) { await druecken('#ruf'); rufe++; } if (z.e.kaufen && await p.locator('#kaufen:not([hidden]):not(.arm)').count()) { await druecken('#kaufen'); gekauft++; await p.waitForTimeout(60); }
    }
    assert.equal(await lesen(() => Farnkrone.App.A.ansicht), 'ende'); assert.ok(await p.getByText('Die Brücke ist frei').isVisible()); assert.ok(neu, 'zwischendurch neu geladen'); assert.ok(wahlen >= 5, `${wahlen} Auswahlen`); assert.ok(dash > 0, 'mindestens ein Dash'); assert.ok(rufe > 0, 'mindestens ein Ruf'); assert.ok(gekauft > 0, 'mindestens ein Kauf');
    assert.deepEqual(await lesen(() => { const b = Farnkrone.App.A.stand.bilanz; return [b.siege, b.weit, b.versuche]; }), [1, 12, 1]);
    // Der Bericht: ganze Reise trotz Neuladen, Urteil, fertiger Eintrag auf GitHub, Kopieren
    await tippen('[data-tat="urteil:schwer:passt"]'); await tippen('[data-tat="urteil:karten:gut"]'); assert.equal(await p.locator('.antwort.an').count(), 2); await tippen('[data-tat=bericht]'); await p.locator('a.knopf').waitFor(); const adresse = await p.locator('a.knopf').getAttribute('href'); assert.ok(adresse.startsWith('https://github.com/Null-Zen/farnkrone/issues/new?') && adresse.length <= 7600);
    const [n, ...rest] = Werkzeug.auspacken(new URL(adresse).searchParams.get('body')), da = await lesen(() => { const S = Farnkrone.App.A.stand.lauf; return { t: Math.round(S.zeit / 60), b: S.bilanz.besiegt, d: S.bilanz.treffer }; }); assert.equal(rest.length, 0); assert.deepEqual([n.aus, n.t, n.besiegt, n.h.length, n.nr, n.g.length, n.k.length], ['sieg', da.t, da.b, da.d, 1, 12, wahlen]); assert.ok(n.k.every(k => k[5] > 0.3)); assert.ok(n.rufe > 0 && n.kauf.length > 0); assert.equal(n.ab, undefined, 'Protokoll ab Beginn'); assert.deepEqual(n.urteil, { schwer: 'passt', karten: 'gut' }); assert.ok(n.fps[0] > 0);
    await s.c.route('https://github.com/**', r => r.fulfill({ body: 'Eintrag' })); const neu2 = s.c.waitForEvent('page'); await tippen('a.knopf'); await (await neu2).close(); await p.getByText('Alles ist schon gesendet').waitFor(); await tippen('[data-tat=zurueck]'); assert.equal(await lesen(() => Farnkrone.App.A.ansicht), 'ende');
    await tippen('[data-tat=titel]'); assert.ok(await p.getByText('1 Sieg,').isVisible()); assert.deepEqual(s.fehler, []);
  } finally { await s.ende(); }
});
