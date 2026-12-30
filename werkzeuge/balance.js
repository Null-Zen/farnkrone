// Spielt viele Reisen mit dem Testspieler und zeigt, wie schwer sie sind und was die Karten bringen.
// Aufruf: npm run balance                    das Schwert an jedem Ort, mit verschiedenen Reaktionszeiten
//         npm run balance -- karten          was jede Karte wert ist: Siege mit und ohne sie bei zufälliger Wahl
//         npm run balance -- geschenk hammer dieselben Reisen mit einer geschenkten Karte von Beginn an, genauer als „karten“, ohne Evolutionen
//         ... wald hammer                nur dieser Ort, diese Waffe (auch solche, die es im Spiel noch nicht gibt)
//         ... --laeufe 40  --verzug 12       Zahl der Läufe je Zeile, Reaktionszeit in Schritten zu 1/60 s
const os = require('os'), { fork } = require('child_process'), G = require('./regeln-laden');
// verzug: So viele Schritte vergehen im Kampf, bis eine Entscheidung ankommt. Beim Laufen zwischen den Plätzen gibt es nichts, worauf man reagieren müsste
function spielen(saat, nacht, waffe, karten = 'zufall', { neben = true, verzug = 0, geschick = 1, jeder = null, geschenk = '' } = {}) {
  const S = G.Kampf.neu(saat, nacht, waffe); if (geschenk) { S.phase = 'karten'; S.wahl = [geschenk]; G.Kampf.waehlen(S, 0); }
  const plan = []; let ein = { x: 0, y: 0 }, n = 0;
  while (S.phase !== 'ende' && S.zeit < 60 * 60 * 12) {
    if (S.phase !== 'lauf') { G.Kampf.waehlen(S, G.KI.spieler.karte(S, karten)); continue; }
    if (n % 6 === 0) plan.push([n + (S.gegner.length ? verzug : 0), G.KI.spieler.bewegung(S, geschick, neben)]); while (plan.length && plan[0][0] <= n) ein = plan.shift()[1]; n++;
    const l = G.Kampf.schritt(S, ein); if (jeder) jeder(S, l); ein = { x: ein.x, y: ein.y, sprint: false };
  }
  return S;
}
// Das Wichtigste eines Laufs in wenigen Zahlen
function lauf(a) {
  const o = { von: {}, raum: {}, benommen: 0, dash: 0, schlaege: 0, traf: 0 }; let raum = null, seit = 0, leben = 0;
  const S = spielen(a.saat, a.nacht, a.waffe, a.karten, { verzug: a.verzug, neben: a.neben !== false, geschenk: a.geschenk, jeder: (S, l) => {
    for (const e of l) { if (e.a === 'verletzt') o.von[e.was] = (o.von[e.was] || 0) + e.wert; if (e.a === 'findling') o.benommen++; if (e.a === 'sprint') o.dash++; if (e.a === 'schlag') { o.schlaege++; o.traf += e.n; } }
    const g = S.gruppen.find(q => q.stand === 'laeuft'), r = g ? g.raum : null; if (r !== raum) { if (raum) o.raum[raum] = [(S.zeit - seit) / 60, leben - S.held.leben]; raum = r; seit = S.zeit; leben = S.held.leben; }
  } });
  const g = S.gruppen.find(q => q.stand === 'laeuft'); if (raum && !o.raum[raum]) o.raum[raum] = [(S.zeit - seit) / 60, leben - S.held.leben];
  return Object.assign(o, { sieg: !!(S.ergebnis && S.ergebnis.sieg), zeit: S.zeit / 60, rest: Math.round(S.held.leben / S.held.voll * 100), boss: Math.round((S.gegner.find(e => G.KI.gegner.rolle(e) === 'waechter') || { leben: 0, voll: 1 }).leben / 23), treffer: S.bilanz.treffer, schaden: S.bilanz.schaden, wo: S.phase !== 'ende' ? 'zeit' : g ? g.raum : '', hat: [...Object.keys(S.gaben), ...S.zauber.flatMap(z => z.evo ? [z.id, z.id + ':' + z.evo] : [z.id])] });
}
// Verteilt die Läufe auf alle Kerne
function viele(l) {
  const n = Math.min(os.cpus().length, 8, l.length), aus = new Array(l.length); let k = 0;
  return Promise.all(Array.from({ length: n }, () => new Promise((ja, nein) => { const p = fork(__filename, ['--helfer']), geben = () => { if (k >= l.length) { p.kill(); return ja(); } const i = k; k += 12; p.send({ i, l: l.slice(i, i + 12) }); }; p.on('message', m => { m.l.forEach((x, j) => { aus[m.i + j] = x; }); geben(); }); p.on('error', nein); geben(); }))).then(() => aus);
}
module.exports = { spielen, lauf, viele };
if (process.argv.includes('--helfer')) process.on('message', m => process.send({ i: m.i, l: m.l.map(lauf) }));
else if (require.main === module) (async () => {
  const w = process.argv.slice(2), zahl = (n, sonst) => { const i = w.indexOf('--' + n); return i < 0 ? sonst : +w[i + 1]; }, aus = (l, sonst) => { const q = l.filter(x => w.includes(x)); return q.length ? q : sonst; }, orte = aus(Object.keys(G.Level.NAECHTE), Object.keys(G.Level.NAECHTE)), waffen = aus(G.Waffen.LISTE, G.Waffen.DABEI), mittel = (l, f) => l.reduce((a, x) => a + f(x), 0) / (l.length || 1), kurz = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v)).join(', ');
  const summe = (l, f) => { const o = {}; for (const x of l) for (const [k, v] of Object.entries(f(x))) o[k] = (o[k] || 0) + v / l.length; return o; };
  if (w[0] === 'karten') {
    const n = zahl('laeufe', 300), verzug = zahl('verzug', 12), plan = orte.flatMap(nacht => waffen.flatMap(waffe => Array.from({ length: n }, (_, i) => ({ saat: 20000 + i, nacht, waffe, karten: 'zufall', verzug })))), l = await viele(plan);
    // Wert eines Laufs: übriges Leben in Prozent nach einem Sieg, sonst das restliche Leben des Endgegners als Minus. Zählt feiner als nur Siege
    const wert = x => x.sieg ? x.rest : -x.boss;
    for (const waffe of waffen) {
      const da = l.filter((_, i) => plan[i].waffe === waffe), im = da.filter(x => x.raum.boss), z = new Set(im.flatMap(x => x.hat)); console.log(`\n${G.Waffen.WAFFEN[waffe].name}: ${Math.round(mittel(da, x => +x.sieg) * 100)} % Siege bei zufälligen Karten. Je Karte: Vorsprung am Ende mit ihr gegen ohne sie (Fehler), Siege mit und ohne sie`);
      const streu = Math.sqrt(mittel(im, x => wert(x) ** 2) - mittel(im, wert) ** 2);
      console.log([...z].map(k => { const m = im.filter(x => x.hat.includes(k)), o = im.filter(x => !x.hat.includes(k)); return [k, mittel(m, wert) - mittel(o, wert), streu * Math.sqrt(1 / m.length + 1 / o.length), mittel(m, x => +x.sieg), mittel(o, x => +x.sieg)]; }).sort((a, b) => b[1] - a[1]).map(([k, d, f, a, b]) => `  ${k.padEnd(14)} ${((d >= 0 ? '+' : '') + d.toFixed(0)).padStart(4)} (${f.toFixed(0)})   ${Math.round(a * 100)} % / ${Math.round(b * 100)} %`).join('\n'));
    }
    return;
  }
  if (w[0] === 'geschenk') {
    const n = zahl('laeufe', 100), verzug = zahl('verzug', 16), wert = x => x.sieg ? x.rest : -x.boss - (x.raum.boss ? 0 : 50), nur = w.includes('--nur') ? w[w.indexOf('--nur') + 1].split(',') : null;
    for (const waffe of waffen) {
      const S = G.Kampf.neu(1, orte[0], waffe), k = ['', ...G.Waffen.offen(S, 'waffe').map(g => 'waffe:' + g), ...G.Waffen.offen(S, 'frei').map(g => 'frei:' + g), ...G.Zauber.LISTE.map(z => 'neu:' + z)].filter(x => !x || !nur || nur.includes(x.split(':')[1]));
      const l = await viele(k.flatMap(geschenk => orte.flatMap(nacht => Array.from({ length: n }, (_, i) => ({ saat: 40000 + i, nacht, waffe, karten: 'zufall', verzug, geschenk }))))), teil = i => l.slice(i * n * orte.length, (i + 1) * n * orte.length), ohne = teil(0);
      console.log(`\n${G.Waffen.WAFFEN[waffe].name}: ohne Geschenk ${Math.round(mittel(ohne, x => +x.sieg) * 100)} % Siege. Vorsprung mit geschenkter Karte (Fehler), Siege`);
      console.log(k.slice(1).map((name, i) => { const d = teil(i + 1).map((x, j) => wert(x) - wert(ohne[j])), m = mittel(d, x => x); return [name, m, Math.sqrt(mittel(d, x => (x - m) ** 2) / d.length), mittel(teil(i + 1), x => +x.sieg)]; }).sort((a, b) => b[1] - a[1]).map(([k, m, f, s]) => `  ${k.padEnd(16)} ${((m >= 0 ? '+' : '') + m.toFixed(0)).padStart(4)} (${f.toFixed(0)})   ${Math.round(s * 100)} %`).join('\n'));
    }
    return;
  }
  const n = zahl('laeufe', 40), nur = w.indexOf('--verzug') >= 0 ? [zahl('verzug')] : [0, 12, 18], reihen = orte.flatMap(nacht => waffen.flatMap(waffe => nur.map(verzug => ({ nacht, waffe, verzug })))), l = await viele(reihen.flatMap(r => Array.from({ length: n }, (_, i) => Object.assign({ saat: 1000 + i, karten: w.includes('--karte') ? w[w.indexOf('--karte') + 1] : 'zufall' }, r))));
  reihen.forEach((r, i) => { const t = l.slice(i * n, i * n + n), wo = {}; for (const x of t) if (!x.sieg) wo[x.wo] = (wo[x.wo] || 0) + 1;
    console.log(`${r.nacht} ${r.waffe} ${(r.verzug / 60).toFixed(1)} s: Siege ${Math.round(mittel(t, x => +x.sieg) * 100)} %, ${(mittel(t, x => x.zeit) / 60).toFixed(1)} min, Treffer ${mittel(t, x => x.treffer).toFixed(1)}, Dash ${mittel(t, x => x.dash).toFixed(0)}, je Schlag ${(mittel(t, x => x.traf) / mittel(t, x => x.schlaege)).toFixed(2)}, benommen ${mittel(t, x => x.benommen).toFixed(1)}, gefallen: ${kurz(wo) || '-'}`);
    if (w.includes('--voll')) { console.log('   erlitten: ' + kurz(summe(t, x => x.von)) + '\n   Schaden:  ' + kurz(summe(t, x => x.schaden))); console.log('   Plätze (s, Leben): ' + ['eins', 'zwei', 'neben', 'mini', 'drei', 'vier', 'boss'].map(q => { const z = t.filter(x => x.raum[q]); return `${q} ${mittel(z, x => x.raum[q][0]).toFixed(0)}/${mittel(z, x => x.raum[q][1]).toFixed(0)}`; }).join(', ')); } });
})();
