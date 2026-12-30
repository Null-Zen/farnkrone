// Liest gesendete Berichte und fasst sie zusammen. Was die Felder bedeuten, steht in src/regeln/protokoll.js.
// Aufruf: npm run berichte                      alle offenen Einträge des Besitzers auf GitHub (braucht gh)
//         npm run berichte -- datei.txt         ein kopierter Text, - liest von der Standardeingabe
//         ... --voll                            dazu Plätze, Karten und Treffer jeder Reise
const fs = require('fs'), zlib = require('zlib'), { execFileSync } = require('child_process'), G = require('./regeln-laden');
const PROJEKT = 'Null-Zen/grabwacht', U = G.Protokoll.URTEILE;
const UEBERGEHEN = [1];   // Einträge, die der Nutzer nicht mehr gewertet haben will. 1: aus v0.1.3 und v0.1.4, vor dem Neuanfang

// Alle Reisen aus einem Text. Doppelt gesendete zählen einmal, die spätere gilt. Unlesbares wird übergangen
function auspacken(text) {
  const da = new Map();
  for (const [, art, daten] of String(text).matchAll(/farnkrone-([01]):([\w-]+)/g)) try {
    const roh = Buffer.from(daten, 'base64url'), l = JSON.parse(art === '1' ? zlib.inflateRawSync(roh, { maxOutputLength: 5e6 }) : roh);
    for (const n of l) if (n && n.art === 1 && n.id && G.Level.NAECHTE[n.ort] && G.Waffen.WAFFEN[n.waffe] && ['g', 'k', 'h', 'dash', 'schlag', 'heil', 'hat'].every(f => Array.isArray(n[f]))) da.set(n.id, n);
  } catch (e) { console.error('Übergangen, nicht lesbar:', e.message); }
  return [...da.values()].sort((a, b) => a.nr - b.nr);
}
// Was der Spieler selbst dazu geschrieben hat
const anmerkungen = text => String(text).replace(/```[\s\S]*?```/g, '').split('\n').map(z => z.trim()).filter(z => z && !/^Reise \d+, /.test(z) && !z.startsWith('Was ist dir aufgefallen?')).join('\n');
const min = s => Math.floor(s / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0'), prozent = (a, b) => b ? Math.round(a / b * 100) + ' %' : '-';
const sortiert = o => Object.entries(o).sort((a, b) => b[1] - a[1]), anteile = o => { const g = Object.values(o).reduce((a, b) => a + b, 0) || 1; return sortiert(o).map(([k, v]) => `${k} ${Math.round(v / g * 100)} %`).join(', '); };
const wovon = n => { const o = {}; for (const h of n.h) o[h[1]] = (o[h[1]] || 0) + h[2]; return o; };
const urteil = n => n.urteil ? ['schwer', 'karten'].filter(f => n.urteil[f] && U[f][n.urteil[f]]).map(f => ({ schwer: 'Schwierigkeit', karten: 'Karten' })[f] + ': ' + U[f][n.urteil[f]]).join(', ') : '';

function bericht(l, voll) {
  const aus = [], karten = {}, summe = {}, je = {}, stimmen = {}; let bereit = 0, treffer = 0;
  for (const n of l) {
    aus.push(`Reise ${n.nr} (${n.f}): ${G.Level.NAECHTE[n.ort].name}, ${G.Waffen.WAFFEN[n.waffe].name}, ${n.aus}${n.wo ? ' bei ' + n.wo : ''}${n.boss != null ? ', letzter Gegner noch ' + n.boss + ' %' : ''} nach ${min(n.t)}, Leben ${n.rest}/${n.voll}, besiegt ${n.besiegt}${n.truhe ? ', mit Truhe' : ''}${n.atem ? ', Zweiter Atem verbraucht' : ''}${n.ab ? ', Protokoll erst ab ' + min(n.ab) : ''}`);
    if (urteil(n)) aus.push('  Urteil:   ' + urteil(n));
    aus.push('  Hatte:    ' + (n.hat.join(', ') || 'nichts'), '  Schaden:  ' + anteile(n.scha), '  Erlitten: ' + (anteile(wovon(n)) || 'nichts') + `, ${n.h.length} Treffer, bei ${n.h.filter(h => h[4]).length} war der Dash bereit, bei ${n.h.filter(h => h[5]).length} holte die Waffe aus`);
    aus.push(`  Dash ${n.dash[0]}, Schlag abgebrochen ${n.dash[2]} | Schläge ${n.schlag[0]}, je Schlag ${(n.schlag[1] / Math.max(1, n.schlag[0])).toFixed(2)} getroffen, ins Leere ${n.schlag[2]} | Kugeln ${n.heil[0]}, Krüge ${n.heil[1]} von ${n.heil[1] + n.heil[2]} | Findlinge ${n.findlinge} | läuft ${n.geht} %${n.fps ? ` | Bilder ${n.fps[0]}/s, tiefst ${n.fps[1]}` : ''}`);
    if (voll) aus.push('  Plätze:   ' + n.g.map(g => `${g[0]} ${g[2]} s, Leben ${g[3]}→${g[4]}, erlitten ${g[5]} (${g[6]}x), Dash ${g[7]}, besiegt ${g[9]}`).join('\n            '), '  Karten:   ' + n.k.map(k => `${min(k[0])} ${k[1]} ${k[2].map((c, i) => i === k[3] ? '[' + c + ']' : c).join(' / ')} (${k[4]} s)`).join('\n            '), '  Treffer:  ' + n.h.map(h => `${min(h[0])} ${h[1]} -${h[2]}→${h[3]}${h[4] ? ' Dash bereit' : ''}`).join('; '));
    const j = je[n.ort + ' ' + n.waffe] || (je[n.ort + ' ' + n.waffe] = { n: 0, sieg: 0, auf: 0, t: [] }); j.n++; j.t.push(n.t); if (n.aus === 'sieg') j.sieg++; if (n.aus === 'auf') j.auf++;
    for (const [q, x] of Object.entries(wovon(n))) summe[q] = (summe[q] || 0) + x; treffer += n.h.length; bereit += n.h.filter(h => h[4]).length;
    for (const k of n.k) if (k[1] !== 'tausch') k[2].forEach((c, i) => { const z = karten[c] || (karten[c] = { an: 0, ja: 0, zeit: 0 }); z.an++; if (i === k[3]) { z.ja++; z.zeit += k[4]; } });
    for (const f in n.urteil || {}) if (U[f] && U[f][n.urteil[f]]) { const s = f + ' ' + U[f][n.urteil[f]]; stimmen[s] = (stimmen[s] || 0) + 1; }
  }
  aus.push('', `Zusammen: ${l.length} Reisen`, ...Object.entries(je).map(([k, j]) => `  ${k}: ${j.sieg} von ${j.n} gewonnen${j.auf ? `, ${j.auf} aufgegeben` : ''}, mittlere Dauer ${min(j.t.sort((a, b) => a - b)[j.t.length >> 1])}`), 'Erlitten: ' + anteile(summe), `Treffer bei bereitem Dash: ${prozent(bereit, treffer)}`);
  if (Object.keys(stimmen).length) aus.push('Urteile: ' + sortiert(stimmen).map(([k, v]) => `${k} ${v}x`).join(', '));
  const wahl = l.flatMap(n => n.k.map(k => k[4])).sort((a, b) => a - b); if (wahl.length) aus.push(`Bedenkzeit je Karte: Mitte ${wahl[wahl.length >> 1]} s, kürzeste ${wahl[0]} s, längste ${wahl[wahl.length - 1]} s`);
  aus.push('Gewählt von angeboten (Bedenkzeit): ' + Object.entries(karten).sort((a, b) => b[1].ja / b[1].an - a[1].ja / a[1].an || b[1].an - a[1].an).map(([k, z]) => `${k} ${z.ja}/${z.an}${z.ja ? ` (${(z.zeit / z.ja).toFixed(1)} s)` : ''}`).join(', ')); return aus.join('\n');
}
// Nur Einträge des Besitzers: In einem öffentlichen Projekt kann jeder etwas schreiben
const vonGithub = () => JSON.parse(execFileSync('gh', ['api', `repos/${PROJEKT}/issues?state=open&per_page=100&creator=${PROJEKT.split('/')[0]}`], { encoding: 'utf8', maxBuffer: 5e7 })).filter(i => !UEBERGEHEN.includes(i.number)).map(i => ({ nr: i.number, text: i.body || '' }));

module.exports = { auspacken, bericht, anmerkungen };
if (require.main === module) {
  const w = process.argv.slice(2), datei = w.find(x => x !== '--voll'), quellen = datei ? [{ nr: 0, text: fs.readFileSync(datei === '-' ? 0 : datei, 'utf8') }] : vonGithub(), l = auspacken(quellen.map(q => q.text).join('\n'));
  console.log(l.length ? bericht(l, w.includes('--voll')) : 'Keine Berichte gefunden.'); for (const q of quellen) { const a = anmerkungen(q.text); if (a) console.log(`\nAnmerkung${q.nr ? ' in Eintrag ' + q.nr : ''}:\n${a}`); }
}
