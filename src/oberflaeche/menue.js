// Fenster und Anzeigen als HTML: Titel, Waffe, Karten, Pause, Regeln, Ende, Bericht und die Werte im Spiel.
(function (G) {
  'use strict';
  const $ = s => document.querySelector(s), Zb = G.Zauber, Wf = G.Waffen, bild = (n, k = '') => `<i class="zeichen ${k}" style="background-image:url(${G.Leinwand.ausschnitt(n)})"></i>`, uhr = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const punkte = (n, von = 3) => '<u>' + Array.from({ length: von }, (_, i) => `<s class="${i < n ? 'an' : ''}"></s>`).join('') + '</u>', rang = z => punkte(z.rang);
  const nameVon = z => z.evo ? Zb.ZAUBER[z.id].evo[z.evo].name : Zb.ZAUBER[z.id].name, WAFFENBILD = { schwert: 'z_klinge', hammer: 'z_hammer' };
  const figur = (n, k = '') => `<i class="figur ${k}" style="background-image:url(${G.Leinwand.ausschnitt(n)})"></i>`;
  const kopfzeile = (t, u) => `<h2>${t}</h2>${u ? `<p class="unter">${u}</p>` : ''}`, knopf = (tat, t, k = '') => `<button class="knopf ${k}" data-tat="${tat}">${t}</button>`, ton = A => knopf('ton', 'Ton ' + (A.stand.optionen.ton ? 'an' : 'aus'));
  const siege = b => b.siege ? `${b.siege} ${b.siege === 1 ? 'Sieg' : 'Siege'}, beste Zeit ${uhr(b.beste)}` : b.versuche ? 'noch nicht geschafft' : 'neu';
  const naechte = n => n === 1 ? 'eine Nacht' : n + ' Nächte', offen = A => A.stand.lauf && A.stand.lauf.phase !== 'ende';
  // Zauber und Gaben als Liste mit ihren Texten
  const gaben = S => Object.entries(S.gaben).map(([id, n]) => `<p>${bild('z_' + id, 'klein')}<span><strong>${Wf.GABEN[id].name}</strong> ${Wf.GABEN[id].text}</span>${Wf.GABEN[id].hoechst > 1 ? punkte(n, Wf.GABEN[id].hoechst) : ''}</p>`).join('');
  // Was du in dieser Nacht schon hast, als Reihe kleiner Zeichen
  const besitz = S => `<div class="besitz"><span>Du hast</span>${bild(WAFFENBILD[S.waffe], 'klein')}${S.zauber.map(z => bild('z_' + z.id, 'klein')).join('')}${Object.keys(S.gaben).map(id => bild('z_' + id, 'klein')).join('')}</div>`;
  const FENSTER = {
    titel(A) {
      const ort = (n, dinge) => { const b = Object.values(A.stand.bilanz[n]), N = G.Level.NAECHTE[n], zeiten = b.map(q => q.beste).filter(Boolean); return `<button class="nacht" data-tat="nacht:${n}"><div class="gegner">${dinge.map(g => figur(g)).join('')}</div><strong>${N.name}</strong><span>${N.text}</span><em>${siege({ versuche: b.reduce((a, q) => a + q.versuche, 0), siege: b.reduce((a, q) => a + q.siege, 0), beste: zeiten.length ? Math.min(...zeiten) : 0 })}</em></button>`; };
      return `<div class="titel"><h1>Grabwacht</h1>${A.meldung ? `<p class="meldung">${A.meldung}</p>` : ''}${A.fassungNeu ? knopf('erneuern', 'Neue Fassung laden', 'hell') : ''}
        ${offen(A) ? knopf('weiter', 'Weiterspielen', 'hell gross') : ''}
        <div class="naechte">${ort('feld', ['grab', 'baum', 'kreuz'])}${ort('gruft', ['saeule', 'sarg', 'saeule'])}</div>
        <div class="reihe">${knopf('regeln', 'Regeln')}${ton(A)}${knopf('friedhof', 'Anderer Friedhof')}${G.Auswertung.alle().length ? knopf('bericht', 'Bericht senden') : ''}</div><small>Friedhof ${A.stand.friedhof} · ${G.FASSUNG || ''}</small></div>`;
    },
    waffe(A) {
      const n = A.nacht; return `<div class="wahl">${kopfzeile('Welche Waffe nimmst du mit?', `${G.Level.NAECHTE[n].name}. Die Waffe gilt für die ganze Nacht.${offen(A) ? ' Deine angefangene Nacht endet damit.' : ''}`)}
        <div class="karten waffen">${Wf.LISTE.map(w => { const W = Wf.WAFFEN[w]; return `<button class="karte" data-tat="beginn:${n}:${w}"><div class="kopf">${figur(w === 'hammer' ? 'hammer_steht0_1' : 'paladin_steht0_1')}<div><strong>${W.name}</strong><span>${W.kurz}</span></div></div><span class="mehr">${W.text}</span><em>${siege(A.stand.bilanz[n][w])}</em></button>`; }).join('')}</div>${knopf('titel', 'Zurück')}</div>`;
    },
    karten(A) {
      const S = A.stand.lauf, evo = S.wahl.some(k => k.startsWith('evo')), erste = !S.zauber.length && !Object.keys(S.gaben).length;
      const unter = evo ? 'Sie verändert einen deiner Zauber für den Rest der Nacht.' : erste ? 'Zauber lösen von selbst aus, genau wie deine Waffe. Karten gelten bis zum Ende der Nacht.' : '';
      return `<div class="wahl">${kopfzeile(evo ? 'Wähle eine Evolution' : 'Wähle eine Karte', unter)}${unter ? '' : besitz(S)}
        <div class="karten n${S.wahl.length}">${S.wahl.map((k, i) => { const [art, id] = k.split(':'), z = S.zauber.find(q => q.id === id), c = G.Karten.karte(k, S), g = Wf.GABEN[id]; return `<button class="karte ${art}" data-tat="karte:${i}">${bild('z_' + c.zeichen)}<span class="art">${c.art}</span><strong>${c.name}</strong><span>${c.text}</span>${art === 'rang' ? punkte(z.rang + 1) : g && g.hoechst > 1 ? punkte(Wf.hat(S, id) + 1, g.hoechst) : ''}</button>`; }).join('')}</div></div>`;
    },
    tausch(A) { const S = A.stand.lauf; return `<div class="wahl">${kopfzeile('Alle Plätze sind belegt', `Welchen Zauber ersetzt ${Zb.ZAUBER[S.neuerZauber].name}? Er übernimmt dessen Stufe.`)}<div class="karten n3">${S.zauber.map((z, i) => `<button class="karte" data-tat="karte:${i}">${bild('z_' + z.id)}<strong>${nameVon(z)}</strong>${rang(z)}</button>`).join('')}</div>${knopf('karte:-1', 'Zurück')}</div>`; },
    pause(A) {
      const S = A.stand.lauf, W = Wf.WAFFEN[S.waffe]; return `<div class="wahl">${kopfzeile('Pause', `${G.Level.NAECHTE[S.nacht].name}, ${uhr(S.zeit / 60)}`)}<div class="liste"><p>${bild(WAFFENBILD[S.waffe], 'klein')}<span><strong>${W.name}</strong> ${W.kurz}</span></p>${S.zauber.map(z => `<p>${bild('z_' + z.id, 'klein')}<span><strong>${nameVon(z)}</strong> ${z.evo ? Zb.ZAUBER[z.id].evo[z.evo].text : Zb.ZAUBER[z.id].text}</span>${rang(z)}</p>`).join('')}${gaben(S)}</div>
        <div class="reihe">${knopf('weiter', 'Weiterspielen', 'hell')}${knopf('regeln', 'Regeln')}${ton(A)}${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    ende(A) {
      const S = A.stand.lauf, e = S.ergebnis, l = Object.entries(S.bilanz.schaden).sort((a, b) => b[1] - a[1]), g = l.reduce((a, b) => a + b[1], 0) || 1;
      const name = id => { if (id === 'waffe') return Wf.WAFFEN[S.waffe].name; if (Wf.GABEN[id]) return Wf.GABEN[id].name; const z = S.zauber.find(q => q.id === id); return z ? nameVon(z) : Zb.ZAUBER[id].name; };
      const n = G.Auswertung.alle().map(x => x.n).find(x => x.id === A.letzte), U = G.Protokoll.URTEILE, frage = (f, t) => `<div class="frage"><span>${t}</span><div>${Object.entries(U[f]).map(([k, w]) => `<button class="antwort${n.urteil && n.urteil[f] === k ? ' an' : ''}" data-tat="urteil:${f}:${k}">${w}</button>`).join('')}</div></div>`;
      return `<div class="wahl">${kopfzeile(e.sieg ? 'Der Friedhof ruht' : 'Du bist gefallen', `${G.Level.NAECHTE[S.nacht].name}, ${uhr(e.zeit)}, ${S.bilanz.besiegt} besiegt, ${S.bilanz.treffer} Treffer eingesteckt, ${S.bilanz.knapp} Mal knapp ausgewichen`)}
        <div class="spalten"><div class="liste">${l.slice(0, 5).map(([id, x]) => { const v = Math.round(x / g * 100); return `<p>${bild(id === 'waffe' ? WAFFENBILD[S.waffe] : 'z_' + id, 'klein')}<span>${name(id)}</span><b class="anteil"><i style="width:${v}%"></i></b><em>${v} %</em></p>`; }).join('')}</div>
        ${n ? `<div class="fragen">${frage('schwer', 'Wie war die Nacht?')}${frage('karten', 'Und die Kartenwahl?')}</div>` : ''}</div>
        <div class="reihe">${knopf(`beginn:${S.nacht}:${S.waffe}`, 'Noch einmal', 'hell')}${knopf('nacht:' + S.nacht, 'Andere Waffe')}${n ? knopf('bericht', 'Bericht senden') : ''}${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    // A.paket: vorbereitet in auswertung.js, undefined solange gepackt wird, null ohne abgeschlossene Nacht
    bericht(A) {
      const p = A.paket; if (!p) return `<div class="wahl">${kopfzeile('Bericht senden', p === null ? 'Es gibt noch keine abgeschlossene Nacht.' : 'Einen Moment, der Bericht wird gepackt.')}${knopf('zurueck', 'Zurück')}</div>`;
      const teil = p.linkIds.length, rest = p.ids.length - teil;
      return `<div class="wahl">${kopfzeile('Bericht senden', p.neu ? `Noch nicht gesendet: ${naechte(p.neu)}.` : `Alles ist schon gesendet. Du kannst ${naechte(p.ids.length)} noch einmal senden.`)}
        <p class="text">GitHub öffnet einen fertigen Eintrag. Schreib gern dazu, was dir aufgefallen ist, und schick ihn dort ab. Du brauchst dafür ein GitHub-Konto. Der Eintrag ist öffentlich und enthält nur Werte aus dem Spiel. Von selbst sendet das Spiel nie etwas.${teil && rest ? ` Auf einmal passen ${naechte(teil)} hinein, der Rest danach.` : ''}</p>
        ${A.kopiert ? `<p class="meldung">${A.kopiert}</p>` : ''}
        <div class="reihe">${teil ? `<a class="knopf hell" href="${p.link.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" target="_blank" rel="noopener" data-tat="gesendet">Auf GitHub öffnen</a>` : ''}${knopf('kopieren', 'Text kopieren')}${knopf('zurueck', 'Zurück')}</div></div>`;
    },
    regeln() {
      const z = Zb.LISTE.map(id => { const q = Zb.ZAUBER[id]; return `<p>${bild('z_' + id)}<span><strong>${q.name}</strong> ${q.text}<br><strong>${q.evo.a.name}:</strong> ${q.evo.a.text}<br><strong>${q.evo.b.name}:</strong> ${q.evo.b.text}</span></p>`; }).join('');
      const karten = art => Object.entries(Wf.GABEN).filter(([, g]) => g.art === art).map(([id, g]) => `<p>${bild('z_' + id)}<span><strong>${g.name}</strong>${g.fuer ? ` (nur ${Wf.WAFFEN[g.fuer].name})` : ''} ${g.text}</span></p>`).join('');
      return `<div class="regeln"><div class="rolle">${kopfzeile('Regeln')}
        <h3>Bewegen und ausweichen</h3><p><span>Der erste Finger bewegt dich, egal wo du ihn aufsetzt. Tippst du mit einem weiteren Finger irgendwohin, machst du einen Dash in Laufrichtung. Dabei bist du kurz unverwundbar. Der Dash lädt drei Sekunden. Weichst du einem Treffer damit knapp aus, lädt er schneller.</span></p>
        <h3>Waffen</h3><p><span>Vor der Nacht wählst du eine Waffe. Sie schlägt von selbst zu, sobald ein Gegner nah genug ist, auch im Laufen. Ein Dash bricht das Ausholen ab, dann kannst du sofort neu zuschlagen.</span></p>${Wf.LISTE.map(w => `<p>${bild(WAFFENBILD[w])}<span><strong>${Wf.WAFFEN[w].name}</strong> ${Wf.WAFFEN[w].text}</span></p>`).join('')}
        <h3>Gegner</h3><p><span>Rote Flächen und Linien zeigen, wo gleich ein Angriff trifft. Die Gegner arbeiten zusammen: Schildträger stellen sich vor ihre Schützen, Klingen kommen von der Seite.</span></p><p>${figur('klinge_lauf1_1')}<span><strong>Klinge</strong> Schnell, aber zerbrechlich.</span></p><p>${figur('schuetze_zielt0_1')}<span><strong>Schütze</strong> Bleibt beim Zielen stehen. Wird die Linie dick, schießt er. Säulen und Bäume fangen Pfeile ab.</span></p><p>${figur('schild_lauf0_1')}<span><strong>Schildträger</strong> Von vorn kaum zu verletzen. Er dreht sich langsam und ist nach seinem Hieb offen.</span></p><p>${figur('waechter_lauf0_1', 'breit')}<span><strong>Der Wächter</strong> Lock ihn beim Ansturm gegen eine Säule. Dann ist er benommen und nimmt doppelten Schaden.</span></p>
        <h3>Karten</h3><p><span>Nach jeder besiegten Gruppe wählst du eine von drei Karten: meist eine für deine Waffe, einen Zauber und eine für dich selbst. Keine davon ist die richtige. Was hilft, hängt von deiner Waffe ab und davon, was du schon hast. Drei Zauber haben Platz. Nach dem Grabritter entwickelst du einen davon weiter. Fällst du, beginnt die Nacht von vorn und alle Karten sind weg.</span></p>
        <h3>Zauber</h3>${z}
        <h3>Karten für deine Waffe</h3>${karten('waffe')}
        <h3>Karten für dich selbst</h3>${karten('frei')}
        <h3>Heilung</h3><p>${bild('z_kugel')}<span>Rote Kugeln heilen dich. Sie stecken in Urnen und in manchen Gegnern. Der Seitenweg führt zu einer starken Gruppe und einer Truhe mit einer weiteren Karte.</span></p>
      </div>${knopf('zurueck', 'Zurück', 'hell')}</div>`;
    }
  };
  let zuletzt = {};
  const setzen = (n, v, tun) => { if (zuletzt[n] !== v) { zuletzt[n] = v; tun(v); } };
  G.Menue = {
    zeigen(n, A) { const f = $('#fenster'); f.hidden = !n; f.className = n || ''; f.innerHTML = n ? FENSTER[n](A) : ''; $('#ansage').hidden = !!n; $('#hud').hidden = !!n; },
    vergessen() { zuletzt = {}; },
    // Werte im Spiel. Schreibt nur, was sich geändert hat.
    werte(S, ansage) {
      const h = S.held; setzen('leben', Math.ceil(h.leben / h.voll * 100), v => { $('.leben i').style.width = v + '%'; }); setzen('zahl', Math.ceil(h.leben) + ' / ' + h.voll, v => { $('.leben b').textContent = v; }); setzen('dash', Math.round((1 - h.sprintcd / h.sprintTakt) * 40), v => { $('.dash i').style.width = v * 2.5 + '%'; $('.dash').classList.toggle('voll', v >= 40); });
      setzen('plaetze', S.waffe + S.zauber.map(z => z.id + z.rang + z.evo).join(), () => { $('#plaetze').innerHTML = `<div class="platz waffe">${bild(WAFFENBILD[S.waffe])}<b></b></div>` + [0, 1, 2].map(i => { const z = S.zauber[i]; return z ? `<div class="platz ${z.evo ? 'evo' : ''}">${bild('z_' + z.id)}<b></b>${rang(z)}</div>` : '<div class="platz leer"></div>'; }).join(''); for (const n in zuletzt) if (n.startsWith('cd')) delete zuletzt[n]; });
      const decke = (i, v) => setzen('cd' + i, Math.max(0, Math.round(v * 12)), q => { const b = $('#plaetze').children[i].querySelector('b'); if (b) b.style.height = q / 12 * 100 + '%'; });
      if (S.waffe === 'hammer') decke(0, h.cd / Wf.WAFFEN.hammer.takt);   // das Schwert ist fast immer bereit, da würde es nur flackern
      S.zauber.forEach((z, i) => decke(i + 1, z.cd / Zb.werte(z).takt));
      const b = S.gegner.find(e => G.KI.gegner.ARTEN[e.art].gross); setzen('boss', b ? b.art : '', v => { $('#boss').hidden = !v; $('#boss span').textContent = v === 'waechter' ? 'Der Wächter' : v ? 'Grabritter' : ''; }); if (b) setzen('bossleben', Math.ceil(b.leben / b.voll * 200), v => { $('#boss i').style.width = v / 2 + '%'; });
      setzen('ansage', ansage || '', v => { const a = $('#ansage'); a.textContent = v; a.classList.toggle('da', !!v); });
    }
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
