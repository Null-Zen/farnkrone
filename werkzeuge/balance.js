// Spielt viele Reisen mit dem Testspieler und zeigt, wie schwer sie sind und was die Gaben bringen.
// Aufruf: npm run balance                    ganze Reisen mit verschiedenen Reaktionszeiten
//         npm run balance -- gaben           dieselben Reisen mit einer geschenkten Gabe von Beginn an: was ist jede wert?
//         npm run balance -- boss            nur der letzte Kampf, mit einer üblichen Ausstattung
//         npm run balance -- geschichte      die Geschichte bis zum zweiten Abend, auch mit jemandem, der kaum ausweicht
//         ... --laeufe 40  --verzug 12       Zahl der Läufe je Zeile, Reaktionszeit in Schritten zu 1/60 s
const os = require('os'), { fork } = require('child_process'), G = require('./regeln-laden');
const schenken = (S, id) => { if (G.Schwert.KUNST[id]) S.kunst.push(id); else { const g = G.Gunst.GABEN[id]; for (const b of g.braucht ? [g.braucht[0]] : []) S.gaben[b] = { r: 0, s: 1 }; for (const w of g.bund || []) if (!G.Gunst.von(S, w).length) S.gaben[{ brand: 'haertung', ava: 'windsprung', wilda: 'erstschlag', odo: 'andacht' }[w]] = { r: 0, s: 1 }; S.gaben[id] = { r: 0, s: 1 }; } };
// verzug: So viele Schritte vergehen im Kampf, bis eine Entscheidung ankommt. Beim Laufen zwischen den Kämpfen gibt es nichts, worauf man reagieren müsste
function spielen(saat, { verzug = 0, geschick = 1, jeder = null, geschenk = '', ab = 0, wunsch = '' } = {}) {
  const S = G.Kampf.neu(saat); if (geschenk) for (const g of geschenk.split(',')) schenken(S, g);
  if (ab) { S.ort.nr = ab - 1; S.wege = [{ art: G.Level.REISE[ab], lohn: 'beutel', haupt: false }]; S.ziel = 0; G.Kampf.wechseln(S); }
  const plan = []; let ein = { x: 0, y: 0 }, n = 0;
  while (S.phase !== 'ende' && S.zeit < 60 * 60 * 20) {
    if (S.phase === 'wahl') { G.Kampf.waehlen(S, G.KI.spieler.karte(S, wunsch)); continue; } if (S.phase === 'wechsel') { G.Kampf.wechseln(S); plan.length = 0; continue; }
    if (n % 5 === 0) plan.push([n + (S.gegner.length ? verzug : 0), G.KI.spieler.bewegung(S, geschick)]); while (plan.length && plan[0][0] <= n) ein = plan.shift()[1]; n++;
    const l = G.Kampf.schritt(S, ein); if (jeder) jeder(S, l); ein = { x: ein.x, y: ein.y };
  }
  return S;
}
// Spielt die Geschichte bis zum zweiten Abend, mit abend: 1 nur bis zum ersten. jeder bekommt auch die Wechsel zwischen den Orten zu sehen
function erzaehlen(saat, { verzug = 0, geschick = 1, jeder = null, S = G.Geschichte.neu(saat, saat * 7 + 3), bis = 60 * 60 * 30, abend = 2 } = {}) {
  const plan = []; let ein = { x: 0, y: 0 }, n = 0;
  while (n < bis) {
    if (S.phase === 'abend') { if (S.g.tag >= abend) break; G.Geschichte.morgen(S); plan.length = 0; ein = { x: 0, y: 0 }; if (jeder) jeder(S, [{ a: 'morgen' }]); continue; } if (S.phase === 'wahl') { const art = S.wahl.art, k = S.wahl.karten[S.saat % S.wahl.karten.length]; G.Kampf.waehlen(S, S.saat % S.wahl.karten.length); if (jeder) jeder(S, [{ a: 'gabe', art, id: k.id }]); continue; }
    if (S.phase === 'wechsel') { const von = S.g.ort, sinkt = S.g.sinkt; G.Kampf.wechseln(S); plan.length = 0; ein = { x: 0, y: 0 }; if (jeder) jeder(S, [{ a: 'ort', von, sinkt }]); continue; }
    if (n % 5 === 0) plan.push([n + (S.gegner.some(e => e.art !== 'puppe') ? verzug : 0), G.KI.spieler.bewegung(S, geschick)]); while (plan.length && plan[0][0] <= n) ein = plan.shift()[1]; n++;
    const l = G.Kampf.schritt(S, ein); if (jeder) jeder(S, l); ein = { x: ein.x, y: ein.y };
  }
  return S;
}
// Je Kampf: wie oft gekämpft und verloren, übriges Leben in Prozent, Dauer
function abschnitt(a) {
  const je = {}; let ab = 0; const S = erzaehlen(a.saat, Object.assign({}, a, { jeder: (S, l) => { const id = S.g.ort; for (const e of l) { if (e.a === 'ort') { if (e.sinkt) je[e.von].tot++; ab = S.zeit; if (S.stand === 'kampf') (je[id] = je[id] || { kampf: 0, tot: 0, rest: 0, zeit: 0 }).kampf++; } if (e.a === 'geschafft') { const h = l.find(q => q.a === 'heilung'); je[id].rest = (S.held.leben - (h ? h.wert : 0)) / S.held.voll; je[id].zeit = (S.zeit - ab) / 60; } } } }));
  return { je, fertig: S.phase === 'abend' && S.g.tag > 1, zeit: S.zeit / 60 };
}
// Das Wichtigste eines Laufs in wenigen Zahlen
function lauf(a) {
  const o = { von: {}, ort: {}, benommen: 0, dash: 0, rufe: 0 }; let nr = -1, seit = 0, leben = 0;
  const zu = S => { if (nr >= 0) o.ort[nr] = [(S.zeit - seit) / 60, leben - S.held.leben]; nr = S.ort.nr; seit = S.zeit; leben = S.held.leben; };
  const S = spielen(a.saat, Object.assign({}, a, { jeder: (S, l) => { if (S.ort.nr !== nr) zu(S); for (const e of l) { if (e.a === 'verletzt') o.von[e.was] = (o.von[e.was] || 0) + e.wert; if (e.a === 'prall') o.benommen++; if (e.a === 'sprint') o.dash++; if (e.a === 'ruf') o.rufe++; } } })); zu(S);
  const boss = S.gegner.find(e => G.KI.gegner.ARTEN[e.art].gross);
  return Object.assign(o, { sieg: !!(S.ergebnis && S.ergebnis.sieg), zeit: S.zeit / 60, rest: Math.round(S.held.leben / S.held.voll * 100), nr: S.ort.nr, boss: boss ? boss.leben / boss.voll : 0, treffer: S.bilanz.treffer, besiegt: S.bilanz.besiegt, schaden: S.bilanz.schaden, muenzen: S.muenzen, wo: S.phase !== 'ende' ? 'zeit' + S.ort.nr : S.ergebnis.sieg ? '' : 'Ort ' + S.ort.nr, hat: [...Object.keys(S.gaben), ...S.kunst] });
}
// Verteilt die Läufe auf alle Kerne
function viele(l) {
  const n = Math.min(os.cpus().length, 8, l.length), aus = new Array(l.length); let k = 0;
  return Promise.all(Array.from({ length: n }, () => new Promise((ja, nein) => { const p = fork(__filename, ['--helfer']), geben = () => { if (k >= l.length) { p.kill(); return ja(); } const i = k; k += 6; p.send({ i, l: l.slice(i, i + 6) }); }; p.on('message', m => { m.l.forEach((x, j) => { aus[m.i + j] = x; }); geben(); }); p.on('error', nein); p.on('exit', c => { if (c) nein(new Error('Helfer abgestürzt')); }); geben(); }))).then(() => aus);
}
module.exports = { spielen, lauf, viele, erzaehlen };
if (process.argv.includes('--helfer')) process.on('message', m => process.send({ i: m.i, l: m.l.map(a => a.geschichte ? abschnitt(a) : lauf(a)) }));
else if (require.main === module) (async () => {
  const w = process.argv.slice(2), zahl = (n, sonst) => { const i = w.indexOf('--' + n); return i < 0 ? sonst : +w[i + 1]; }, mittel = (l, f) => l.reduce((a, x) => a + f(x), 0) / (l.length || 1), kurz = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v)).join(', ');
  const summe = (l, f) => { const o = {}; for (const x of l) for (const [k, v] of Object.entries(f(x))) o[k] = (o[k] || 0) + v / l.length; return o; }, reihe = (n, a) => Array.from({ length: n }, (_, i) => Object.assign({ saat: 1000 + i }, a));
  // Wert eines Laufs: wie weit er kam, in Orten, und das übrige Leben. Zählt feiner als nur Siege
  const wert = x => x.sieg ? 12 + x.rest / 50 : x.nr + (x.boss ? 1 - x.boss : 0);
  if (w[0] === 'geschichte') {
    const n = zahl('laeufe', 40), arten = [['übt', 12, 1], ['träge', 18, 0], ['weicht kaum aus', 30, -0.5], ['weicht nie aus', 45, -0.55]], l = await viele(arten.flatMap(([, verzug, geschick]) => reihe(n, { geschichte: true, verzug, geschick })));
    arten.forEach(([name], i) => { const t = l.slice(i * n, i * n + n); console.log(`${name}: fertig ${t.filter(x => x.fertig).length}/${n}, ${(mittel(t, x => x.zeit) / 60).toFixed(1)} min. Je Kampf verloren, Leben übrig, Dauer: ` + [...G.Geschichte.PROLOG, ...G.Geschichte.ABSCHNITT, ...G.Geschichte.ZWEITER].map(id => { const z = t.map(x => x.je[id]).filter(Boolean), k = f => z.reduce((a, x) => a + f(x), 0); return `${id} ${k(x => x.tot)}/${k(x => x.kampf)} ${Math.round(k(x => x.rest) / (z.length || 1) * 100)} % ${Math.round(k(x => x.zeit) / (z.length || 1))} s`; }).join(', ')); }); return;
  }
  if (w[0] === 'gaben') {
    const n = zahl('laeufe', 40), verzug = zahl('verzug', 16), k = ['', ...Object.keys(G.Gunst.GABEN), ...Object.keys(G.Schwert.KUNST)], l = await viele(k.flatMap(geschenk => reihe(n, { verzug, geschenk }))), teil = i => l.slice(i * n, i * n + n), ohne = teil(0);
    console.log(`Ohne Geschenk ${Math.round(mittel(ohne, x => +x.sieg) * 100)} % Siege, kam im Mittel bis ${mittel(ohne, wert).toFixed(1)}. Vorsprung in Orten mit geschenkter Gabe (Fehler), Siege`);
    console.log(k.slice(1).map((id, i) => { const d = teil(i + 1).map((x, j) => wert(x) - wert(ohne[j])), m = mittel(d, x => x); return [id, m, Math.sqrt(mittel(d, x => (x - m) ** 2) / d.length), mittel(teil(i + 1), x => +x.sieg)]; }).sort((a, b) => b[1] - a[1]).map(([k, m, f, s]) => `  ${k.padEnd(14)} ${((m >= 0 ? '+' : '') + m.toFixed(1)).padStart(5)} (${f.toFixed(1)})   ${Math.round(s * 100)} %`).join('\n')); return;
  }
  const n = zahl('laeufe', 40), nur = w.includes('--verzug') ? [zahl('verzug')] : [0, 12, 18], boss = w[0] === 'boss' ? { ab: 11, geschenk: 'glutklinge,falkenstoss,glockenschlag,fluegel' } : {}, l = await viele(nur.flatMap(verzug => reihe(n, Object.assign({ verzug }, boss))));
  nur.forEach((verzug, i) => { const t = l.slice(i * n, i * n + n), wo = {}; for (const x of t) if (!x.sieg) wo[x.wo] = (wo[x.wo] || 0) + 1;
    console.log(`${(verzug / 60).toFixed(1)} s: Siege ${Math.round(mittel(t, x => +x.sieg) * 100)} %, ${(mittel(t, x => x.zeit) / 60).toFixed(1)} min, Treffer ${mittel(t, x => x.treffer).toFixed(1)}, Dash ${mittel(t, x => x.dash).toFixed(0)}, Rufe ${mittel(t, x => x.rufe).toFixed(1)}, besiegt ${mittel(t, x => x.besiegt).toFixed(0)}, benommen ${mittel(t, x => x.benommen).toFixed(1)}, Münzen übrig ${mittel(t, x => x.muenzen).toFixed(0)}, gefallen: ${kurz(wo) || '-'}`);
    if (w.includes('--voll')) { console.log('   erlitten: ' + kurz(summe(t, x => x.von)) + '\n   Schaden:  ' + kurz(summe(t, x => x.schaden))); console.log('   Orte (s, Leben): ' + G.Level.REISE.map((_, q) => { const z = t.filter(x => x.ort[q]); return z.length ? `${q}: ${mittel(z, x => x.ort[q][0]).toFixed(0)}/${mittel(z, x => x.ort[q][1]).toFixed(0)}` : ''; }).filter(Boolean).join(', ')); } });
})();
