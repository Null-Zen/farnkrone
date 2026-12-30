// Fenster und Anzeigen als HTML: Titel, Aufbruch, Karten, Pause, Regeln, Ende, Bericht und die Werte im Spiel.
(function (G) {
  'use strict';
  const $ = s => document.querySelector(s), Zb = G.Zauber, Wf = G.Waffen, bild = (n, k = '') => `<i class="zeichen ${k}" style="background-image:url(${G.Leinwand.ausschnitt(n)})"></i>`, uhr = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const punkte = (n, von = 3) => '<u>' + Array.from({ length: von }, (_, i) => `<s class="${i < n ? 'an' : ''}"></s>`).join('') + '</u>', rang = z => punkte(z.rang);
  const nameVon = z => z.evo ? Zb.ZAUBER[z.id].evo[z.evo].name : Zb.ZAUBER[z.id].name, WAFFENBILD = { schwert: 'z_klinge', hammer: 'z_hammer' };
  const figur = (n, k = '') => `<i class="figur ${k}" style="background-image:url(${G.Leinwand.ausschnitt(n)})"></i>`;
  const kopfzeile = (t, u) => `<h2>${t}</h2>${u ? `<p class="unter">${u}</p>` : ''}`, knopf = (tat, t, k = '') => `<button class="knopf ${k}" data-tat="${tat}">${t}</button>`, ton = A => knopf('ton', 'Ton ' + (A.stand.optionen.ton ? 'an' : 'aus'));
  const siege = b => b.siege ? `${b.siege} ${b.siege === 1 ? 'Sieg' : 'Siege'}, beste Zeit ${uhr(b.beste)}` : b.versuche ? 'noch nicht geschafft' : 'neu';
  const NAME = a => G.KI.gegner.ARTEN[a].name;
  const naechte = n => n === 1 ? 'eine Reise' : n + ' Reisen', offen = A => A.stand.lauf && A.stand.lauf.phase !== 'ende';
  // Drei Sorten, überall in derselben Reihenfolge und Farbe: Waffe, Zauber, für dich selbst
  const vonArt = (S, art) => Object.entries(S.gaben).filter(([id]) => Wf.GABEN[id].art === art);
  const zeile = (z, name, text, stufe = '') => `<div class="ding">${bild(z, 'klein')}<div><strong>${name}</strong>${stufe}<p>${text}</p></div></div>`;
  const gaben = (S, art) => vonArt(S, art).map(([id, n]) => { const g = Wf.GABEN[id]; return zeile('z_' + id, g.name, g.text, g.hoechst > 1 ? punkte(n, g.hoechst) : ''); }).join('');
  const zauber = S => S.zauber.map(z => { const q = Zb.ZAUBER[z.id]; return zeile('z_' + z.id, nameVon(z), (z.evo ? `<em>Evolution von ${q.name}.</em> ` : '') + (z.evo ? q.evo[z.evo].text : q.text), rang(z)); }).join('') + '<div class="ding frei">Freier Platz</div>'.repeat(Zb.PLAETZE - S.zauber.length);
  const spalte = (sorte, titel, inhalt) => `<section class="${sorte}"><h3>${titel}</h3>${inhalt}</section>`;
  // Was du auf dieser Reise schon hast, als Reihe kleiner Zeichen
  const besitz = S => { const gruppe = (sorte, l) => l.length ? `<div class="${sorte}">${l.map(n => bild(n, 'klein')).join('')}</div>` : '', von = art => vonArt(S, art).map(([id]) => 'z_' + id); return `<div class="besitz"><span>Du hast</span>${gruppe('waffe', [WAFFENBILD[S.waffe], ...von('waffe')])}${gruppe('zauber', S.zauber.map(z => 'z_' + z.id))}${gruppe('frei', von('frei'))}</div>`; };
  const sicher = (titel, text, ja, nein) => `<div class="wahl">${kopfzeile(titel)}<p class="text">${text} Das lässt sich nicht rückgängig machen.</p><div class="reihe">${knopf(ja, 'Löschen', 'hell')}${knopf(nein, 'Abbrechen')}</div></div>`;
  const FENSTER = {
    titel(A) {
      const stand = n => { const b = Object.values(A.stand.bilanz[n]), zeiten = b.map(q => q.beste).filter(Boolean); return siege({ versuche: b.reduce((a, q) => a + q.versuche, 0), siege: b.reduce((a, q) => a + q.siege, 0), beste: zeiten.length ? Math.min(...zeiten) : 0 }); };
      const ort = (n, dinge) => { const N = G.Level.NAECHTE[n]; return `<button class="ort" data-tat="nacht:${n}"><div class="gegner">${dinge.map(g => figur(g)).join('')}</div><div><strong>${N.name}</strong><span>${N.text}</span><em>${stand(n)}</em></div></button>`; };
      return `<div class="titel"><h1>Farnkrone</h1>${A.meldung ? `<p class="meldung">${A.meldung}</p>` : ''}${A.fassungNeu ? knopf('erneuern', 'Neue Fassung laden', 'hell') : ''}
        ${offen(A) ? knopf('weiter', 'Weiterspielen', 'hell gross') : ''}
        ${ort('wald', ['keiler_lauf1_1', 'knappe_lauf1_2', 'sporling_lauf0_3'])}
        <div class="reihe">${knopf('regeln', 'Regeln')}${ton(A)}${G.Auswertung.alle().length ? knopf('bericht', 'Bericht senden') : ''}${A.stand.naechte || G.Auswertung.alle().length ? knopf('leeren', 'Zurücksetzen') : ''}</div><small>${G.FASSUNG || ''}</small></div>`;
    },
    aufbruch(A) { return `<div class="wahl">${kopfzeile('Neu aufbrechen?', G.Level.NAECHTE[A.nacht].name)}<p class="text">Deine angefangene Reise endet damit.</p><div class="reihe">${knopf('beginn:' + A.nacht, 'Aufbrechen', 'hell')}${knopf('titel', 'Abbrechen')}</div></div>`; },
    karten(A) {
      const S = A.stand.lauf, evo = S.wahl.some(k => k.startsWith('evo')), erste = !S.zauber.length && !Object.keys(S.gaben).length;
      const unter = evo ? 'Sie verändert einen deiner Zauber für den Rest der Reise.' : erste ? 'Zauber lösen von selbst aus, genau wie deine Waffe. Karten gelten bis zum Ende der Reise.' : '';
      return `<div class="wahl">${kopfzeile(evo ? 'Wähle eine Evolution' : 'Wähle eine Karte', unter)}${unter ? '' : besitz(S)}
        <div class="karten n${S.wahl.length}">${S.wahl.map((k, i) => { const [art, id] = k.split(':'), z = S.zauber.find(q => q.id === id), c = G.Karten.karte(k, S), g = Wf.GABEN[id]; return `<button class="karte ${g ? art : 'zauber'}" data-tat="karte:${i}">${bild('z_' + c.zeichen)}<span class="art">${c.art}</span><strong>${c.name}</strong><span>${c.text}</span>${art === 'rang' ? punkte(z.rang + 1) : g && g.hoechst > 1 ? punkte(Wf.hat(S, id) + 1, g.hoechst) : ''}</button>`; }).join('')}</div></div>`;
    },
    tausch(A) { const S = A.stand.lauf; return `<div class="wahl">${kopfzeile('Alle Plätze sind belegt', `Welchen Zauber ersetzt ${Zb.ZAUBER[S.neuerZauber].name}? Er übernimmt dessen Stufe.`)}<div class="karten n3">${S.zauber.map((z, i) => `<button class="karte zauber" data-tat="karte:${i}">${bild('z_' + z.id)}<strong>${nameVon(z)}</strong>${rang(z)}</button>`).join('')}</div>${knopf('karte:-1', 'Zurück')}</div>`; },
    pause(A) {
      const S = A.stand.lauf, W = Wf.WAFFEN[S.waffe]; return `<div class="wahl">${kopfzeile('Pause', `${G.Level.NAECHTE[S.nacht].name}, ${uhr(S.zeit / 60)}`)}<div class="sorten">${spalte('waffe', 'Waffe', zeile(WAFFENBILD[S.waffe], W.name, W.kurz) + gaben(S, 'waffe'))}${spalte('zauber', 'Zauber', zauber(S))}${spalte('frei', 'Für dich selbst', gaben(S, 'frei') || '<div class="ding frei">Noch keine Karte</div>')}</div>
        <div class="reihe">${knopf('weiter', 'Weiterspielen', 'hell')}${knopf('regeln', 'Regeln')}${ton(A)}${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    ende(A) {
      const S = A.stand.lauf, e = S.ergebnis, l = Object.entries(S.bilanz.schaden).sort((a, b) => b[1] - a[1]), g = l.reduce((a, b) => a + b[1], 0) || 1;
      const name = id => { if (id === 'waffe') return Wf.WAFFEN[S.waffe].name; if (Wf.GABEN[id]) return Wf.GABEN[id].name; const z = S.zauber.find(q => q.id === id); return z ? nameVon(z) : Zb.ZAUBER[id].name; };
      const n = G.Auswertung.alle().map(x => x.n).find(x => x.id === A.letzte), U = G.Protokoll.URTEILE, frage = (f, t) => `<div class="frage"><span>${t}</span><div>${Object.entries(U[f]).map(([k, w]) => `<button class="antwort${n.urteil && n.urteil[f] === k ? ' an' : ''}" data-tat="urteil:${f}:${k}">${w}</button>`).join('')}</div></div>`;
      return `<div class="wahl">${kopfzeile(e.sieg ? G.Level.NAECHTE[S.nacht].sieg : 'Du bist gefallen', `${G.Level.NAECHTE[S.nacht].name}, ${uhr(e.zeit)}, ${S.bilanz.besiegt} besiegt, ${S.bilanz.treffer} Treffer eingesteckt`)}
        <div class="spalten"><div class="liste">${l.slice(0, 5).map(([id, x]) => { const v = Math.round(x / g * 100); return `<p>${bild(id === 'waffe' ? WAFFENBILD[S.waffe] : 'z_' + id, 'klein')}<span>${name(id)}</span><b class="anteil"><i style="width:${v}%"></i></b><em>${v} %</em></p>`; }).join('')}</div>
        ${n ? `<div class="fragen">${frage('schwer', 'Wie war die Reise?')}${frage('karten', 'Und die Kartenwahl?')}</div>` : ''}</div>
        <div class="reihe">${knopf('beginn:' + S.nacht, 'Noch einmal', 'hell')}${n ? knopf('bericht', 'Bericht senden') : ''}${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    // A.paket: vorbereitet in auswertung.js, undefined solange gepackt wird, null ohne abgeschlossene Reise
    bericht(A) {
      const p = A.paket; if (!p) return `<div class="wahl">${kopfzeile('Bericht senden', p === null ? 'Es gibt noch keine abgeschlossene Reise.' : 'Einen Moment, der Bericht wird gepackt.')}${knopf('zurueck', 'Zurück')}</div>`;
      const teil = p.linkIds.length, rest = p.ids.length - teil;
      return `<div class="wahl">${kopfzeile('Bericht senden', p.neu ? `Noch nicht gesendet: ${naechte(p.neu)}.` : `Alles ist schon gesendet. Du kannst ${naechte(p.ids.length)} noch einmal senden.`)}
        <p class="text">GitHub öffnet einen fertigen Eintrag. Schreib gern dazu, was dir aufgefallen ist, und schick ihn dort ab. Du brauchst dafür ein GitHub-Konto. Der Eintrag ist öffentlich und enthält nur Werte aus dem Spiel. Von selbst sendet das Spiel nie etwas.${teil && rest ? ` Auf einmal passen ${naechte(teil)} hinein, der Rest danach.` : ''}</p>
        ${A.kopiert ? `<p class="meldung">${A.kopiert}</p>` : ''}
        <div class="reihe">${teil ? `<a class="knopf hell" href="${p.link.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" target="_blank" rel="noopener" data-tat="gesendet">Auf GitHub öffnen</a>` : ''}${knopf('kopieren', 'Text kopieren')}${p.neu ? knopf('loeschen', 'Nicht gesendete löschen') : ''}${knopf('zurueck', 'Zurück')}</div></div>`;
    },
    loeschen(A) { return sicher('Nicht gesendete Berichte löschen?', `Gelöscht wird, was du noch nicht gesendet hast: ${naechte(A.paket.neu)}. Bestzeiten und eine angefangene Reise bleiben erhalten.`, 'loeschenja', 'berichtda'); },
    leeren() { return sicher('Alles zurücksetzen?', 'Siege, Bestzeiten, eine angefangene Reise und alle Berichte auf diesem Gerät werden gelöscht. Schon gesendete Berichte bleiben auf GitHub, der Ton bleibt eingestellt.', 'leerenja', 'titel'); },
    regeln() {
      const z = Zb.LISTE.map(id => { const q = Zb.ZAUBER[id]; return `<p>${bild('z_' + id)}<span><strong>${q.name}</strong> ${q.text}<br><strong>${q.evo.a.name}:</strong> ${q.evo.a.text}<br><strong>${q.evo.b.name}:</strong> ${q.evo.b.text}</span></p>`; }).join('');
      const karten = art => Object.entries(Wf.GABEN).filter(([, g]) => g.art === art && (!g.fuer || Wf.DABEI.includes(g.fuer))).map(([id, g]) => `<p>${bild('z_' + id)}<span><strong>${g.name}</strong> ${g.text}</span></p>`).join('');
      return `<div class="regeln"><div class="rolle">${kopfzeile('Regeln')}
        <h3>Bewegen und ausweichen</h3><p><span>Der erste Finger bewegt dich, egal wo du ihn aufsetzt. Tippst du mit einem weiteren Finger irgendwohin, machst du einen Dash in Laufrichtung. Dabei bist du kurz unverwundbar. Der Dash lädt drei Sekunden.</span></p>
        <h3>Dein Schwert</h3><p>${bild('z_klinge')}<span>Es schlägt von selbst zu, sobald ein Gegner nah genug ist, auch im Laufen. ${Wf.WAFFEN.schwert.text}</span></p>
        <h3>Gegner</h3><p><span>Rote Flächen und Linien zeigen, wo gleich ein Angriff trifft. Die Gegner arbeiten zusammen: Sporlinge halten Abstand, Wurzelwichte stellen sich vor sie, Keiler kommen von der Seite. Wer benommen ist, über dem kreisen Sterne. Er wehrt sich nicht und nimmt doppelten Schaden.</span></p>
        <p>${figur('keiler_lauf1_1')}<span><strong>Keiler</strong> Schnell und stur. Lock seinen Ansturm gegen einen Baum, einen Stein oder den Waldrand, dann ist er benommen.</span></p><p>${figur('sporling_lauf0_1')}<span><strong>Sporling</strong> Bleibt beim Zielen stehen. Wird die Linie dick, schießt er.</span></p><p>${figur('wurzelwicht_lauf0_1')}<span><strong>Wurzelwicht</strong> Seine Rinde hält von vorn fast alles ab. Er dreht sich langsam und ist nach seinem Hieb offen.</span></p><p>${figur('wurzelkoenig_lauf0_1', 'breit')}<span><strong>Der Wurzelkönig</strong> Lock ihn beim Ansturm gegen einen Findling. Der zerbricht, und der König ist benommen.</span></p>
        <h3>Deckung</h3><p><span>Hohes wie Findlinge, Birken und Ruinen fängt Geschosse ab. Über Niedriges und über Wasser fliegen sie hinweg.</span></p>
        <h3>Karten</h3><p><span>Nach jeder besiegten Gruppe wählst du eine von drei Karten: meist eine für deine Waffe, einen Zauber und eine für dich selbst. Keine davon ist die richtige. Was hilft, hängt davon ab, was du schon hast. Drei Zauber haben Platz. Nach dem Raubritter auf halbem Weg entwickelst du einen davon weiter. Fällst du, beginnt die Reise von vorn und alle Karten sind weg.</span></p>
        <h3>Zauber</h3>${z}
        <h3>Karten für deine Waffe</h3>${karten('waffe')}
        <h3>Karten für dich selbst</h3>${karten('frei')}
        <h3>Heilung</h3><p>${bild('z_kugel')}<span>Rote Kugeln heilen dich. Sie stecken in Krügen und in manchen Gegnern. Der Seitenweg führt zu einer starken Gruppe und einer Truhe mit einer weiteren Karte.</span></p>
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
      const b = S.gegner.find(e => G.KI.gegner.ARTEN[e.art].gross); setzen('boss', b ? b.art : '', v => { $('#boss').hidden = !v; $('#boss span').textContent = v ? NAME(v) : ''; }); if (b) setzen('bossleben', Math.ceil(b.leben / b.voll * 200), v => { $('#boss i').style.width = v / 2 + '%'; });
      setzen('ansage', ansage || '', v => { const a = $('#ansage'); a.textContent = v; a.classList.toggle('da', !!v); });
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
