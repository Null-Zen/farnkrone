// Fenster und Anzeigen als HTML: Titel, Karten, Pause, Regeln, Ende und die Werte im Spiel.
(function (G) {
  'use strict';
  const $ = s => document.querySelector(s), Zb = G.Zauber, bild = (n, k = '') => `<i class="zeichen ${k}" style="background-image:url(${G.Leinwand.ausschnitt(n)})"></i>`, uhr = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const rang = z => '<u>' + [1, 2, 3].map(i => `<s class="${i <= z.rang ? 'an' : ''}"></s>`).join('') + '</u>';
  const nameVon = z => z.evo ? Zb.ZAUBER[z.id].evo[z.evo].name : Zb.ZAUBER[z.id].name;
  const figur = (n, k = '') => `<i class="figur ${k}" style="background-image:url(${G.Leinwand.ausschnitt(n)})"></i>`;
  const kopfzeile = (t, u) => `<h2>${t}</h2>${u ? `<p class="unter">${u}</p>` : ''}`;
  const FENSTER = {
    titel(A) {
      const l = A.stand.lauf, nacht = (n, gegner, text) => { const b = A.stand.bilanz[n]; return `<button class="nacht" data-tat="beginn:${n}"><div class="gegner">${gegner.map(g => figur(g)).join('')}</div><strong>${G.Level.NAECHTE[n].name}</strong><span>${text}</span><em>${b.siege ? `${b.siege} ${b.siege === 1 ? 'Sieg' : 'Siege'}, beste Zeit ${uhr(b.beste)}` : b.versuche ? 'noch nicht geschafft' : 'neu'}</em></button>`; };
      return `<div class="titel"><h1>Grabwacht</h1>${A.meldung ? `<p class="meldung">${A.meldung}</p>` : ''}${A.fassungNeu ? '<button class="knopf hell" data-tat="erneuern">Neue Fassung laden</button>' : ''}
        ${l ? '<button class="knopf hell gross" data-tat="weiter">Weiterspielen</button>' : ''}
        <div class="naechte">${nacht('schuetzen', ['schuetze_zielt0_1', 'klinge_lauf1_1', 'schuetze_zielt0_3'], 'Viele Schützen, wenig Ruhe.')}${nacht('schilde', ['schild_lauf0_1', 'klinge_lauf1_2', 'schild_lauf0_3'], 'Schilde in dichten Reihen.')}</div>
        <div class="reihe"><button class="knopf" data-tat="regeln">Regeln</button><button class="knopf" data-tat="ton">Ton ${A.stand.optionen.ton ? 'an' : 'aus'}</button><button class="knopf" data-tat="friedhof">Anderer Friedhof</button></div><small>Friedhof ${A.stand.friedhof} · ${G.FASSUNG || ''}</small></div>`;
    },
    karten(A) {
      const S = A.stand.lauf, evo = S.wahl[0].startsWith('evo'); return `<div class="wahl">${kopfzeile(evo ? 'Wähle eine Evolution' : 'Wähle eine Karte', evo ? 'Sie verändert einen deiner Zauber für den Rest der Nacht.' : S.zauber.length ? 'Was hilft gegen die Gegner dieser Nacht?' : 'Dein erster Zauber. Er löst von selbst aus.')}
        <div class="karten n${S.wahl.length}">${S.wahl.map((k, i) => { const z = S.zauber.find(q => q.id === k.split(':')[1]), c = Zb.karte(k, z); return `<button class="karte ${k.split(':')[0]}" data-tat="karte:${i}">${bild('z_' + c.zeichen)}<span class="art">${c.art}</span><strong>${c.name}</strong><span>${c.text}</span>${k.startsWith('rang') ? rang({ rang: z.rang + 1 }) : ''}</button>`; }).join('')}</div></div>`;
    },
    tausch(A) { const S = A.stand.lauf; return `<div class="wahl">${kopfzeile('Alle Plätze sind belegt', `Welchen Zauber ersetzt ${Zb.ZAUBER[S.neuerZauber].name}? Er übernimmt dessen Stufe.`)}<div class="karten n3">${S.zauber.map((z, i) => `<button class="karte" data-tat="karte:${i}">${bild('z_' + z.id)}<strong>${nameVon(z)}</strong>${rang(z)}</button>`).join('')}</div><button class="knopf" data-tat="karte:-1">Zurück</button></div>`; },
    pause(A) { const S = A.stand.lauf; return `<div class="wahl">${kopfzeile('Pause', `${G.Level.NAECHTE[S.nacht].name}, ${uhr(S.zeit / 60)}`)}<div class="liste">${S.zauber.map(z => `<p>${bild('z_' + z.id, 'klein')}<span><strong>${nameVon(z)}</strong> ${z.evo ? Zb.ZAUBER[z.id].evo[z.evo].text : Zb.ZAUBER[z.id].text}</span>${rang(z)}</p>`).join('') || '<p>Noch keine Zauber. Besiege die erste Gruppe.</p>'}</div><div class="reihe"><button class="knopf hell" data-tat="weiter">Weiterspielen</button><button class="knopf" data-tat="regeln">Regeln</button><button class="knopf" data-tat="ton">Ton ${A.stand.optionen.ton ? 'an' : 'aus'}</button><button class="knopf" data-tat="titel">Zum Titel</button></div></div>`; },
    ende(A) { const S = A.stand.lauf, e = S.ergebnis, g = Object.values(S.bilanz.schaden).reduce((a, b) => a + b, 0) || 1, zeile = (n, id) => { const v = Math.round((S.bilanz.schaden[id] || 0) / g * 100); return `<p>${bild(id === 'schwert' ? 'z_klinge' : 'z_' + id, 'klein')}<span>${n}</span><b class="anteil"><i style="width:${v}%"></i></b><em>${v} %</em></p>`; }; return `<div class="wahl">${kopfzeile(e.sieg ? 'Der Friedhof ruht' : 'Du bist gefallen', `${G.Level.NAECHTE[S.nacht].name}, ${uhr(e.zeit)}, ${S.bilanz.besiegt} besiegt, ${S.bilanz.treffer} Treffer eingesteckt, ${S.bilanz.knapp} Mal knapp ausgewichen`)}<div class="liste schmal">${zeile('Schwert', 'schwert')}${S.zauber.map(z => zeile(nameVon(z), z.id)).join('')}</div><div class="reihe"><button class="knopf hell" data-tat="beginn:${S.nacht}">Noch einmal</button><button class="knopf" data-tat="titel">Zum Titel</button></div></div>`; },
    regeln() {
      const z = Zb.LISTE.map(id => { const q = Zb.ZAUBER[id]; return `<p>${bild('z_' + id)}<span><strong>${q.name}</strong> ${q.text}<br><strong>${q.evo.a.name}:</strong> ${q.evo.a.text}<br><strong>${q.evo.b.name}:</strong> ${q.evo.b.text}</span></p>`; }).join('');
      return `<div class="regeln"><div class="rolle">${kopfzeile('Regeln')}
        <h3>Bewegen und ausweichen</h3><p><span>Der erste Finger bewegt dich, egal wo du ihn aufsetzt. Tippst du mit einem weiteren Finger irgendwohin, machst du einen Dash in Laufrichtung. Dabei bist du kurz unverwundbar. Der Dash lädt drei Sekunden. Weichst du einem Treffer damit knapp aus, lädt er schneller.</span></p>
        <h3>Angreifen</h3><p><span>Schwert und Zauber lösen von selbst aus, auch im Laufen. Rote Flächen und Linien zeigen, wo gleich ein Angriff trifft.</span></p>
        <h3>Gegner</h3><p>${figur('klinge_lauf1_1')}<span><strong>Klinge</strong> Schnell, aber zerbrechlich.</span></p><p>${figur('schuetze_zielt0_1')}<span><strong>Schütze</strong> Bleibt beim Zielen stehen. Wird die Linie dick, schießt er. Säulen fangen Pfeile ab.</span></p><p>${figur('schild_lauf0_1')}<span><strong>Schildträger</strong> Von vorn kaum zu verletzen. Er dreht sich langsam und ist nach seinem Hieb offen.</span></p><p>${figur('waechter_lauf0_1', 'breit')}<span><strong>Der Wächter</strong> Lock ihn beim Ansturm gegen eine Säule. Dann ist er benommen und nimmt doppelten Schaden.</span></p>
        <h3>Karten</h3><p><span>Nach jeder besiegten Gruppe wählst du eine Karte. Eine davon passt immer zu den Gegnern dieser Nacht. Drei Zauber haben Platz. Nach dem Grabritter entwickelst du einen davon weiter. Fällst du, beginnt die Nacht von vorn und die Zauber sind weg.</span></p>
        <h3>Zauber</h3>${z}
        <h3>Heilung</h3><p>${bild('z_kugel')}<span>Rote Kugeln heilen dich. Sie stecken in Urnen und in manchen Gegnern. Der Seitenweg führt zu einer starken Gruppe und einer Truhe mit einer weiteren Karte.</span></p>
      </div><button class="knopf hell" data-tat="zurueck">Zurück</button></div>`;
    }
  };
  let zuletzt = {};
  const setzen = (n, v, tun) => { if (zuletzt[n] !== v) { zuletzt[n] = v; tun(v); } };
  G.Menue = {
    zeigen(n, A) { const f = $('#fenster'); f.hidden = !n; f.className = n || ''; f.innerHTML = n ? FENSTER[n](A) : ''; $('#ansage').hidden = !!n; $('#hud').hidden = !['karten', 'tausch', 'pause', null].includes(n || null); },
    vergessen() { zuletzt = {}; },
    // Werte im Spiel. Schreibt nur, was sich geändert hat.
    werte(S, ansage) {
      const h = S.held; setzen('leben', Math.ceil(h.leben / h.voll * 100), v => { $('.leben i').style.width = v + '%'; }); setzen('zahl', Math.ceil(h.leben) + ' / ' + h.voll, v => { $('.leben b').textContent = v; }); setzen('dash', Math.round((1 - h.sprintcd / h.sprintTakt) * 40), v => { $('.dash i').style.width = v * 2.5 + '%'; $('.dash').classList.toggle('voll', v >= 40); });
      setzen('plaetze', S.zauber.map(z => z.id + z.rang + z.evo).join(), () => { $('#plaetze').innerHTML = [0, 1, 2].map(i => { const z = S.zauber[i]; return z ? `<div class="platz ${z.evo ? 'evo' : ''}">${bild('z_' + z.id)}<b></b>${rang(z)}</div>` : '<div class="platz leer"></div>'; }).join(''); });
      S.zauber.forEach((z, i) => setzen('cd' + i, Math.max(0, Math.round(z.cd / G.Zauber.werte(z).takt * 12)), v => { const b = $('#plaetze').children[i].querySelector('b'); if (b) b.style.height = v / 12 * 100 + '%'; }));
      const b = S.gegner.find(e => G.KI.gegner.ARTEN[e.art].gross); setzen('boss', b ? b.art : '', v => { $('#boss').hidden = !v; $('#boss span').textContent = v === 'waechter' ? 'Der Wächter' : v ? 'Grabritter' : ''; }); if (b) setzen('bossleben', Math.ceil(b.leben / b.voll * 200), v => { $('#boss i').style.width = v / 2 + '%'; });
      setzen('ansage', ansage || '', v => { const a = $('#ansage'); a.textContent = v; a.classList.toggle('da', !!v); });
    }
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
