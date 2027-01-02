// Liest gesendete Berichte und fasst sie zusammen. Was die Felder bedeuten, steht in src/regeln/protokoll.js.
// Aufruf: npm run berichte                      alle offenen Einträge des Besitzers auf GitHub (braucht gh)
//         npm run berichte -- datei.txt         ein kopierter Text, - liest von der Standardeingabe
//         ... --voll                            dazu Orte, Gaben, Wege und Treffer jeder Reise
const fs = require('fs'), zlib = require('zlib'), { execFileSync } = require('child_process'), G = require('./regeln-laden');
const PROJEKT = 'Null-Zen/farnkrone', U = G.Protokoll.URTEILE;
const UEBERGEHEN = [1];   // Einträge, die der Nutzer nicht mehr gewertet haben will. 1: aus v0.1.3 und v0.1.4, vor dem Neuanfang

// Alle Reisen aus einem Text. Doppelt gesendete zählen einmal, die spätere gilt. Unlesbares wird übergangen
function auspacken(text) {
  const da = new Map();
  for (const [, art, daten] of String(text).matchAll(/farnkrone-([01]):([\w-]+)/g)) try {
    const roh = Buffer.from(daten, 'base64url'), l = JSON.parse(art === '1' ? zlib.inflateRawSync(roh, { maxOutputLength: 5e6 }) : roh);
    for (const n of l) if (G.Protokoll.gut(n) && (n.art === 1 || n.art === G.Protokoll.ERZAEHLT || ['g', 'k', 'w', 'h', 'schlag', 'kauf', 'hat', 'kunst'].every(f => Array.isArray(n[f])))) da.set(n.id, n);
  } catch (e) { console.error('Übergangen, nicht lesbar:', e.message); }
  return [...da.values()].sort((a, b) => a.nr - b.nr);
}
// Was der Spieler selbst dazu geschrieben hat
const anmerkungen = text => String(text).replace(/```[\s\S]*?```/g, '').split('\n').map(z => z.trim()).filter(z => z && !/^(Reise|Geschichte) \d+, /.test(z) && !z.startsWith('Was ist dir aufgefallen?')).join('\n');
const min = s => Math.floor(s / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0'), prozent = (a, b) => b ? Math.round(a / b * 100) + ' %' : '-';
const sortiert = o => Object.entries(o).sort((a, b) => b[1] - a[1]), anteile = o => { const g = Object.values(o).reduce((a, b) => a + b, 0) || 1; return sortiert(o).map(([k, v]) => `${k} ${Math.round(v / g * 100)} %`).join(', '); };
const wovon = n => { const o = {}; for (const h of n.h) o[h[1]] = (o[h[1]] || 0) + h[2]; return o; };
const FRAGEN = { schwer: 'Schwierigkeit', karten: 'Auswahl', weg: 'Weg klar' };
const urteil = n => n.urteil ? Object.keys(FRAGEN).filter(f => n.urteil[f] && U[f][n.urteil[f]]).map(f => FRAGEN[f] + ': ' + U[f][n.urteil[f]]).join(', ') : '';

const sprung = n => n.sprung ? `, GESPRUNGEN zu ${n.sprung}` : '';
const ort = nr => `Ort ${nr + 1}`, paar = (o, k, ja) => { const z = o[k] || (o[k] = { an: 0, ja: 0, zeit: 0 }); z.an++; if (ja) z.ja++; return z; }, quoten = o => Object.entries(o).sort((a, b) => b[1].ja / b[1].an - a[1].ja / a[1].an || b[1].an - a[1].an).map(([k, z]) => `${k} ${z.ja}/${z.an}${z.zeit ? ` (${(z.zeit / z.ja).toFixed(1)} s)` : ''}`).join(', ');

// Die Geschichte: jeder Kampf einzeln, denn hier zählt, wo es hakt. Lange Aufenthalte ohne Kampf zeigen, wo jemand nicht weiterwusste
function erzaehlt(n, voll) {
  const ortName = id => G.Geschichte.ORTE[id] ? G.Geschichte.name(null, id) + ' (' + id + ')' : id, aus = [`Geschichte ${n.nr} (${n.f}${n.fz ? ' bis ' + n.fz : ''}): ${n.aus === 'fertig' ? (n.tag > 1 ? 'am zweiten Abend' : 'am Feuer angekommen') : 'steht an ' + ortName(n.wo)} nach ${min(n.t)}, ${n.tot}x gefallen, Leben ${n.rest}/${n.voll}, besiegt ${n.besiegt}${n.ab ? ', Protokoll erst ab ' + min(n.ab) : ''}${sprung(n)}`]; if (urteil(n)) aus.push('  Urteil:   ' + urteil(n));
  aus.push('  Hat:      ' + (n.hat || 'nichts') + `, Pfad ${n.weg[0] ? 'gefunden' : 'nicht gefunden'}, Kirsche ${n.weg[1] ? 'ja' : 'nein'}, ${n.rueck}x zurück an der Linde, ${n.kniet} s bei Quendel gekniet`);
  n.k.forEach((k, i) => { const h = n.h.filter(h => h[0] === i), o = {}; for (const t of h) o[t[2]] = (o[t[2]] || 0) + t[3]; aus.push(`  Kampf:    ${ortName(k[0])} ${k[3] ? 'gewonnen' : 'VERLOREN'} in ${k[2]} s, Leben ${k[4]}→${k[5]}, erlitten ${k[6]} (${k[7]}x${h.length ? ': ' + anteile(o) : ''}), ${h.filter(t => t[5]).length}x war ein Dash bereit, Dash ${k[8]}, besiegt ${k[9]}, Wellen ${k[10]}, dabei ${k[11] || 'nichts'}`); });
  for (const f of n.fu) aus.push(`  Fund:     ${ortName(f[0])}: ${f[1]}${f[2] ? ' statt ' + f[2] : ''} nach ${f[3]} s`);
  for (const a of n.ga || []) aus.push(`  Gabe:     ${ortName(a[0])}: ${a[2] === 'lehre' ? 'lernt' : 'wechselt zu'} ${a[3]}, trägt danach ${a[4]}, nach ${a[5]} s`); if (n.fr && Object.keys(n.fr).length) aus.push('  Gefragt:  ' + Object.entries(n.fr).map(([w, z]) => `${w} ${z}x`).join(', '));
  if (n.schl && n.schl[0] + n.schl[1] || n.boss && n.boss.length) aus.push(`  Hasso:    Jost trat in ${n.schl[0]} Schlingen, Hasso in ${n.schl[1]}${n.boss.length ? ', bei Niederlagen hatte Hasso noch ' + n.boss.join(' %, ') + ' %' : ''}`); if (n.ohne) aus.push(`  Gekürzt:  die ersten ${n.ohne} Treffer fehlen in der Adresse`);
  aus.push('  Schaden:  ' + anteile(n.scha) + `, Stämme trafen ${n.holz} Gegner`, `  Hiebe ${n.schlag[0]}, Abschlüsse ${n.schlag[1]}, Stiche ${n.schlag[2]}, Wuchthiebe ${n.schlag[5] || 0}, ins Leere ${n.schlag[4]} | Schild hielt ${n.deck ? n.deck[0] : 0}x, davon ${n.deck ? n.deck[1] : 0}x halb | Dash ${n.dash}, benommen ${n.prall}x | läuft ${n.geht} %${n.fps ? ` | Bilder ${n.fps[0]}/s, tiefst ${n.fps[1]}` : ''}`);
  const lang = n.o.filter(o => !o[4] && o[2] > 45); if (lang.length) aus.push('  Lange da: ' + lang.map(o => `${ortName(o[0])} ${Math.round(o[2])} s, davon ${o[3]} s stehend`).join(', '));
  if (voll) aus.push('  Orte:     ' + n.o.map(o => `${min(o[1])} ${o[0]} ${Math.round(o[2])} s`).join(', '), '  Treffer:  ' + n.h.map(h => `Kampf ${h[0] + 1} ${h[1]} s ${h[2]} -${h[3]}→${h[4]}${h[5] ? ' Dash bereit' : ''}`).join('; ')); return aus;
}
function bericht(alle, voll) {
  // Reisen aus den Fassungen bis v0.1.7 hatten andere Karten und Gegner. Sie werden nur aufgezählt
  const alt = alle.filter(n => n.art === 1), l = alle.filter(n => n.art === G.Protokoll.ART), aus = alle.filter(n => n.art === G.Protokoll.ERZAEHLT).flatMap(n => erzaehlt(n, voll)).concat(alt.map(n => 'Alte Fassung, nicht gewertet: ' + G.Protokoll.kurz(n))), gaben = {}, wege = {}, summe = {}, ende = {}, stimmen = {}; let bereit = 0, treffer = 0;
  for (const n of l) {
    aus.push(`Reise ${n.nr} (${n.f}): ${n.aus}${n.aus === 'sieg' ? '' : ' an ' + ort(n.wo)}${n.boss != null ? ', der Große hatte noch ' + n.boss + ' %' : ''} nach ${min(n.t)}, Leben ${n.rest}/${n.voll}, besiegt ${n.besiegt}, Münzen übrig ${n.muenzen}${n.ab ? ', Protokoll erst ab ' + min(n.ab) : ''}${sprung(n)}`);
    if (urteil(n)) aus.push('  Urteil:   ' + urteil(n));
    aus.push('  Hatte:    ' + ([...n.hat, ...n.kunst].join(', ') || 'nichts'), '  Schaden:  ' + anteile(n.scha), '  Erlitten: ' + (anteile(wovon(n)) || 'nichts') + `, ${n.h.length} Treffer, bei ${n.h.filter(h => h[4]).length} war ein Dash bereit`);
    aus.push(`  Hiebe ${n.schlag[0]}, Abschlüsse ${n.schlag[1]}, Stiche ${n.schlag[2]}, ins Leere ${n.schlag[4]} | Dash ${n.dash}, Rufe ${n.rufe}, benommen ${n.prall}x | gekauft: ${n.kauf.join(', ') || 'nichts'} | läuft ${n.geht} %${n.fps ? ` | Bilder ${n.fps[0]}/s, tiefst ${n.fps[1]}` : ''}`);
    if (voll) aus.push('  Orte:     ' + n.g.map(g => `${ort(g[0])} ${g[1]}${g[2] ? ' ' + g[2] : ''}${g[4] ? ' mit Hauptmann' : ''} (${g[3]}) ${g[6]} s, Leben ${g[7]}→${g[8]}, erlitten ${g[9]} (${g[10]}x), Dash ${g[11]}, besiegt ${g[12]}`).join('\n            '), '  Gaben:    ' + n.k.map(k => `${min(k[0])} ${k[1]}${k[2] ? ' ' + k[2] : ''} ${k[3].map((c, i) => i === k[4] ? '[' + c + ']' : c).join(' / ')} (${k[5]} s)`).join('\n            '), '  Wege:     ' + n.w.map(w => `${ort(w[0])}: ${w[1].map((c, i) => i === w[2] ? '[' + c + ']' : c).join(' / ')}`).join('\n            '), '  Treffer:  ' + n.h.map(h => `${min(h[0])} ${h[1]} -${h[2]}→${h[3]}${h[4] ? ' Dash bereit' : ''}`).join('; '));
    if (n.sprung) continue;   // zählt nicht mit, der Anfang fehlt
    if (n.aus !== 'sieg') ende[ort(n.wo)] = (ende[ort(n.wo)] || 0) + 1; for (const [q, x] of Object.entries(wovon(n))) summe[q] = (summe[q] || 0) + x; treffer += n.h.length; bereit += n.h.filter(h => h[4]).length;
    for (const k of n.k) k[3].forEach((c, i) => { const z = paar(gaben, c.replace(/[:+].*/, ''), i === k[4]); if (i === k[4]) z.zeit += k[5]; }); for (const w of n.w) if (w[1].length > 1) w[1].forEach((c, i) => paar(wege, c, i === w[2]));
    for (const f in n.urteil || {}) if (U[f] && U[f][n.urteil[f]]) { const s = f + ' ' + U[f][n.urteil[f]]; stimmen[s] = (stimmen[s] || 0) + 1; }
  }
  const ganze = l.filter(n => !n.sprung); if (!ganze.length) return aus.join('\n'); const zeiten = ganze.map(n => n.t).sort((a, b) => a - b), wahl = ganze.flatMap(n => n.k.map(k => k[5])).sort((a, b) => a - b);
  aus.push('', `Zusammen: ${ganze.length} Reisen, ${ganze.filter(n => n.aus === 'sieg').length} gewonnen, mittlere Dauer ${min(zeiten[zeiten.length >> 1])}${Object.keys(ende).length ? ', zu Ende an: ' + sortiert(ende).map(([k, v]) => `${k} ${v}x`).join(', ') : ''}`, 'Erlitten: ' + anteile(summe), `Treffer bei bereitem Dash: ${prozent(bereit, treffer)}`);
  if (Object.keys(stimmen).length) aus.push('Urteile: ' + sortiert(stimmen).map(([k, v]) => `${k} ${v}x`).join(', ')); if (wahl.length) aus.push(`Bedenkzeit je Auswahl: Mitte ${wahl[wahl.length >> 1]} s, kürzeste ${wahl[0]} s, längste ${wahl[wahl.length - 1]} s`);
  aus.push('Gaben, gewählt von angeboten (Bedenkzeit): ' + quoten(gaben), 'Wege, genommen von angeboten: ' + quoten(wege)); return aus.join('\n');
}
// Nur Einträge des Besitzers: In einem öffentlichen Projekt kann jeder etwas schreiben
const vonGithub = () => JSON.parse(execFileSync('gh', ['api', `repos/${PROJEKT}/issues?state=open&per_page=100&creator=${PROJEKT.split('/')[0]}`], { encoding: 'utf8', maxBuffer: 5e7 })).filter(i => !UEBERGEHEN.includes(i.number)).map(i => ({ nr: i.number, text: i.body || '' }));

module.exports = { auspacken, bericht, anmerkungen };
if (require.main === module) {
  const w = process.argv.slice(2), datei = w.find(x => x !== '--voll'), quellen = datei ? [{ nr: 0, text: fs.readFileSync(datei === '-' ? 0 : datei, 'utf8') }] : vonGithub(), l = auspacken(quellen.map(q => q.text).join('\n'));
  console.log(l.length ? bericht(l, w.includes('--voll')) : 'Keine Berichte gefunden.'); for (const q of quellen) { const a = anmerkungen(q.text); if (a) console.log(`\nAnmerkung${q.nr ? ' in Eintrag ' + q.nr : ''}:\n${a}`); }
}
