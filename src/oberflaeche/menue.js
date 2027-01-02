// Fenster und Anzeigen als HTML: Titel, Aufbruch, Auswahl, Pause, Regeln, Ende, Bericht und die Werte im Spiel.
(function (G) {
  'use strict';
  const $ = s => document.querySelector(s), Gu = G.Gunst, Sw = G.Schwert, Lv = G.Level, GABEN = Gu.GABEN, ARTEN = G.KI.gegner.ARTEN;
  const bild = (n, k = '') => `<i class="zeichen ${k}" style="background-image:url(${G.Leinwand.ausschnitt(n)})"></i>`, figur = (n, k = '') => `<i class="figur ${k}" style="background-image:url(${G.Leinwand.ausschnitt(n)})"></i>`, uhr = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const kopfzeile = (t, u) => `<h2>${t}</h2>${u ? `<p class="unter">${u}</p>` : ''}`, knopf = (tat, t, k = '') => `<button class="knopf ${k}" data-tat="${tat}">${t}</button>`, ton = A => knopf('ton', 'Ton ' + (A.stand.optionen.ton ? 'an' : 'aus'));
  const berichte = n => n === 1 ? 'ein Bericht' : n + ' Berichte', offen = A => A.stand.lauf && A.stand.lauf.phase !== 'ende', punkte = (n, von) => '<u>' + Array.from({ length: von }, (_, i) => `<s class="${i < n ? 'an' : ''}"></s>`).join('') + '</u>';
  // Farbe einer Gabe: die ihres Fürsprechers, bei einem Bündnis beide
  const farben = id => { const g = GABEN[id]; return (g.bund || [g.von, g.von]).map(w => '#' + Gu.LEUTE[w].farbe); }, stil = id => { const [a, b] = farben(id); return `--a:${a};--b:${b}`; };
  const PLAETZE = ['hieb', 'schluss', 'dash', 'ruf'], ortName = nr => Lv.LAENDER[Lv.landVon(nr)].name;
  const Ge = G.Geschichte, FUNDFARBE = '--a:#ffe9a8;--b:#ffe9a8', fett = t => t.replace(/\*(.+?)\*/g, '<b>$1</b>'), fundZeile = id => `<div class="ding" style="${FUNDFARBE}">${bild('fund_' + id, 'klein')}<div><strong>${Gu.FUNDE[id].name}</strong><p>${fett(Gu.FUNDE[id].text)}</p></div></div>`;
  const gabeText = (S, id) => Gu.text({ id, r: S.gaben[id].r, s: S.gaben[id].s });
  // Zeile einer Gabe in Pause und Regeln
  const zeile = (z, name, text, dazu = '', st = '') => `<div class="ding" style="${st}">${bild('z_' + z, 'klein')}<div><strong>${name}</strong>${dazu}<p>${text}</p></div></div>`;
  const besessen = (S, id) => zeile(id, GABEN[id].name, gabeText(S, id), S.gaben[id].s > 1 ? ` <em>Stufe ${S.gaben[id].s}</em>` : '', stil(id));
  // Der ganze Weg als Punktreihe. bis: hier steht der Knappe gerade
  const weg = (bis, sieg) => Lv.REISE.map((a, i) => `<s class="${a}${i < bis || sieg ? ' da' : ''}${i === bis && !sieg ? ' hier' : ''}"></s>`).join('');
  const sicher = (titel, text, ja, nein) => `<div class="wahl">${kopfzeile(titel)}<p class="text">${text} Das lässt sich nicht rückgängig machen.</p><div class="reihe">${knopf(ja, 'Löschen', 'hell')}${knopf(nein, 'Abbrechen')}</div></div>`;
  const TOD = { wolf: 'von einem Grauwolf', strolch: 'von einem Strolch', pfeil: 'von einem Pfeil', topf: 'von einem Feuertopf', feuer: 'von den Flammen', schildner: 'von einem Schildknecht', kraehe: 'von einer Krähe', fass: 'von einem Pulverfass', zoellnerrund: 'vom Rundschlag des Zöllners', schlagbaum: 'vom Schlagbaum', sack: 'von einem Münzsack', ausfall: 'vom Ausfall des Ritters', breitschlag: 'vom Breitschlag des Ritters', ring: 'vom Erdstoß des Ritters', klinge: 'von den Klingen des Ritters', schwert: 'von einem fallenden Schwert' };

  // Freiwillige Frage zu einem Bericht
  const frage = (x, f, t) => `<div class="frage"><span>${t}</span><div>${Object.entries(G.Protokoll.URTEILE[f]).map(([k, w]) => `<button class="antwort${x.urteil && x.urteil[f] === k ? ' an' : ''}" data-tat="urteil:${f}:${k}">${w}</button>`).join('')}</div></div>`;

  // ---------- Auswahl ----------
  function karte(S, k, i) {
    if (S.wahl.art === 'stein') { const g = Sw.KUNST[k.id]; return `<button class="gabe stein" data-tat="karte:${i}" style="--a:#c5d0ea;--b:#c5d0ea;--rang:#c5d0ea;--i:${i}">${bild('z_' + k.id)}<span class="mitte"><span class="oben"><strong>${g.name}</strong><em>Schwert</em></span><span class="text">${g.text}</span></span></button>`; }
    const g = GABEN[k.id], R = Gu.RANG[g.bund ? 3 : k.r], alt = !k.stufe && Gu.imPlatz(S, g.platz), fest = !g.w && !g.bund;
    const rand = k.stufe ? `<span class="rang">Stufe ${k.stufe}</span>` : fest ? '' : `<span class="rang">${R.name}</span>`;
    return `<button class="gabe r${g.bund ? 3 : k.r}" data-tat="karte:${i}" style="${stil(k.id)};--rang:#${fest ? 'c5d0ea' : R.farbe};--i:${i}">${bild('z_' + k.id)}<span class="mitte"><span class="oben"><strong>${g.name}</strong><em>${g.bund ? g.bund.map(w => Gu.LEUTE[w].name.split(' ').pop()).join(' und ') : Gu.PLATZ[g.platz]}</em>${rand}</span><span class="text">${Gu.text(k)}</span>${alt ? `<span class="ersetzt">ersetzt ${GABEN[alt].name}</span>` : ''}</span></button>`;
  }
  // In der Geschichte gibt es keine Ränge und Stufen. Was Jost gelernt hat, behält er
  const karteGeschichte = (S, k, i) => { const g = GABEN[k.id], an = !!S.gaben[k.id]; return `<button class="gabe${an ? ' an' : ''}" data-tat="karte:${i}" style="${stil(k.id)};--rang:#fff;--i:${i}">${bild('z_' + k.id)}<span class="mitte"><span class="oben"><strong>${g.name}</strong><em>${Gu.PLATZ[g.platz]}</em>${an ? '<span class="rang">trägst du</span>' : ''}</span><span class="text">${Gu.erzaehlt(k)}</span></span></button>`; };
  const besitzt = (S, id) => zeile(id, GABEN[id].name, Gu.erzaehlt({ id, r: S.gaben[id].r }), ` <em>${Gu.PLATZ[GABEN[id].platz]}</em>`, stil(id));
  function wahlGeschichte(S) {
    const W = S.wahl, p = Gu.LEUTE[W.von], viele = S.g.tragen > 1 ? 'zwei Gaben' : 'eine Gabe', lehre = W.art === 'lehre';
    return `<div class="gunst" style="--f:#${p.farbe}"><div class="wer"><i class="schein"></i><img src="${G.Leinwand.ausschnitt('bild_' + W.von)}" alt="" class="${W.von}"></div>
      <div class="gaben"><header><h2>${lehre ? p.name : 'Deine Gaben'}</h2><em>${lehre ? p.amt : `Du kannst ${viele} tragen`}</em></header><p class="spruch">${lehre ? W.mehr > 1 ? 'Ab jetzt trägst du zwei Gaben. Welche kommt dazu?' : 'Alle drei kannst du lernen, aber nur eine trägst du. Welche zuerst?' : 'Tipp auf eine Gabe, um sie zu tragen.'}</p>
      ${W.karten.map((k, i) => karteGeschichte(S, k, i)).join('')}${lehre ? '<p class="regel">An der Rastlinde und an Brunnen kannst du jederzeit wechseln.</p>' : `<div class="reihe">${knopf('fertig', 'Fertig', 'hell')}</div>`}</div></div>`;
  }
  const ANLASS = { stein: { name: 'Schleifstein', amt: 'Neue Kunst für dein Schwert', spruch: 'Der Stein dreht sich noch. Was soll deine Klinge lernen?', farbe: 'c5d0ea', bild: 'stein' }, brot: { name: 'Honigbrot', amt: 'Eine Gabe steigt eine Stufe', spruch: 'Ein Bissen für dich, einer für deine Kraft.', farbe: 'ffb84a', bild: 'brot' } };

  const FENSTER = {
    titel(A) {
      const b = A.stand.bilanz, g = A.stand.geschichte, siege = `${b.siege} ${b.siege === 1 ? 'Sieg' : 'Siege'} auf der Reise, beste Zeit ${uhr(b.beste)}`, stand = g ? '' : !A.stand.reisen ? 'Bring das Kalb zum König. Halte nicht an. Frag nicht.' : b.siege ? siege : b.versuche ? `Weiteste Reise: Ort ${b.weit} von ${Lv.REISE.length}` : 'Trag die Krone aus Farn über die Grenzbrücke.';
      return `<div class="titel"><h1>Farnkrone</h1><p class="stand">${stand || (b.siege ? siege : '')}</p>${A.meldung ? `<p class="meldung">${A.meldung}</p>` : ''}${A.fassungNeu ? knopf('erneuern', 'Neue Fassung laden', 'hell') : ''}
        <div class="reihe">${knopf('geschichte', g ? `Weiterspielen <small>${Ge.name(g, g.g.ort).replace(/^(Der|Die|Das) /, '')}</small>` : 'Geschichte beginnen', 'hell gross')}${offen(A) ? knopf('weiter:reise', `Reise fortsetzen <small>Ort ${A.stand.lauf.ort.nr + 1}</small>`, 'gross') : knopf('neu', 'Auf Reise gehen', 'gross')}</div>
        <div class="reihe klein">${knopf('auswahl', 'Kapitel wählen')}${offen(A) ? knopf('neu', 'Neue Reise') : ''}${knopf('uebung', 'Übungsplatz')}${knopf('regeln', 'Regeln')}${ton(A)}${G.Auswertung.alle().length || g ? knopf('bericht', 'Bericht senden') : ''}${A.stand.reisen || g || G.Auswertung.alle().length ? knopf('leeren', 'Zurücksetzen') : ''}</div><small>${G.FASSUNG || ''}</small></div>`;
    },
    aufbruch() { return `<div class="wahl">${kopfzeile('Neu aufbrechen?')}<p class="text">Deine angefangene Reise endet damit.</p><div class="reihe">${knopf('beginn', 'Aufbrechen', 'hell')}${knopf('titel', 'Abbrechen')}</div></div>`; },
    wahl(A) {
      if (A.spielt === 'geschichte') return wahlGeschichte(A.stand.geschichte);
      const S = A.stand.lauf, W = S.wahl, p = W.art === 'gunst' ? Object.assign({ bild: W.von }, Gu.LEUTE[W.von]) : ANLASS[W.art];
      return `<div class="gunst" style="--f:#${p.farbe}"><div class="wer"><i class="schein"></i><img src="${G.Leinwand.ausschnitt('bild_' + p.bild)}" alt="" class="${p.bild}"></div>
        <div class="gaben"><header><h2>${p.name}</h2><em>${p.amt}</em></header><p class="spruch">${W.art === 'gunst' ? A.spruch || p.gruss[0] : p.spruch}</p>
        ${W.karten.map((k, i) => karte(S, k, i)).join('')}${p.regel ? `<p class="regel">${p.regel}</p>` : ''}</div></div>`;
    },
    // Nur für die Testphase: an jede Stelle springen
    auswahl() {
      return `<div class="wahl">${kopfzeile('Kapitel wählen', 'Für die Testphase. Ein Sprung ersetzt deinen angefangenen Stand.')}<div class="schalter spruenge">${G.Auswahl.ABSCHNITTE.map(a => `<div><h3>${a.name}</h3><span>${Object.entries(a.ziele).map(([id, [t]]) => `<button class="antwort" data-tat="springen:${id}">${t}</button>`).join('')}</span></div>`).join('')}</div>
        <div class="reihe">${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    // Der Übungsplatz: alle Schalter auf einen Blick. Dasselbe Fenster dient als Pause
    uebung(A) {
      const e = G.Uebung.einstellungen(A.stand.optionen.uebung), da = A.spielt === 'uebung';
      return `<div class="wahl">${kopfzeile('Der Übungsplatz')}<div class="schalter">${Object.entries(G.Uebung.WAHL).map(([k, w]) => `<div><h3>${w.name}</h3><span>${Object.entries(w.werte).map(([v, [t]]) => `<button class="antwort${e[k] === v ? ' an' : ''}" data-tat="stellen:${k}:${v}">${t}</button>`).join('')}</span>${w.werte[e[k]][1] ? `<p>${w.werte[e[k]][1]}</p>` : ''}</div>`).join('')}</div>
        <div class="reihe">${knopf('ueben', da ? 'Weiter üben' : 'Üben', 'hell')}${ton(A)}${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    pause(A) {
      if (A.spielt === 'uebung') return FENSTER.uebung(A); if (A.spielt === 'geschichte') return pauseGeschichte(A); const S = A.stand.lauf, neben = Object.keys(S.gaben).filter(id => GABEN[id].platz === 'neben');
      const platz = p => { const id = Gu.imPlatz(S, p); return id ? `<h3>${Gu.PLATZ[p]}</h3>` + besessen(S, id) : `<h3>${Gu.PLATZ[p]}</h3><div class="ding leer">${bild('z_' + p, 'klein')}<div><p>${{ hieb: 'Noch keine Gabe', schluss: 'Noch keine Gabe', dash: 'Noch keine Gabe', ruf: 'Noch keine Gabe. Ein Ruf lädt sich auf, wenn du kämpfst.' }[p]}</p></div></div>`; };
      return `<div class="wahl">${kopfzeile('Pause', `${ortName(S.ort.nr)}, Ort ${S.ort.nr + 1} von ${Lv.REISE.length}, ${uhr(S.zeit / 60)}`)}<div class="sorten"><section>${platz('hieb')}${platz('schluss')}</section><section>${platz('dash')}${platz('ruf')}</section><section><h3>Nebenher</h3>${neben.map(id => besessen(S, id)).join('') + S.kunst.map(k => zeile(k, Sw.KUNST[k].name, Sw.KUNST[k].text, '', '--a:#c5d0ea;--b:#c5d0ea')).join('') || '<div class="ding leer"><p>Noch nichts</p></div>'}</section></div>
        <div class="reihe">${knopf('weiter', 'Weiterspielen', 'hell')}${knopf('regeln', 'Regeln')}${ton(A)}${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    ende(A) {
      const S = A.stand.lauf, e = S.ergebnis, NAMEN = { schwert: 'Schwert', glut: 'Glut', anprall: 'Anprall', fass: 'Pulverfass', topf: 'Feuertopf', klingenwelle: 'Klingenwelle' }, l = Object.entries(S.bilanz.schaden).sort((a, b) => b[1] - a[1]), g = l.reduce((a, b) => a + b[1], 0) || 1;
      const x = G.Auswertung.alle().map(q => q.n).find(q => q.id === A.letzte);
      const art = { schwert: 'hieb', glut: 'glutklinge', anprall: 'prallschlag', fass: 'funkenschlag', topf: 'feuerspur' };
      return `<div class="wahl schluss">${kopfzeile(e.sieg ? 'Die Brücke ist frei' : 'Du bist gefallen', e.sieg ? `Ritter Dornfels senkt das Schwert. Die Farnkrone zieht über die Grenze. ${uhr(e.zeit)}` : `${S.zuletzt && TOD[S.zuletzt] ? `Bezwungen ${TOD[S.zuletzt]}. ` : ''}${ortName(S.ort.nr)}, Ort ${S.ort.nr + 1} von ${Lv.REISE.length}, ${uhr(e.zeit)}`)}<div class="weg">${weg(S.ort.nr, e.sieg)}</div>
        <div class="spalten"><div class="liste">${l.slice(0, 4).map(([id, v]) => { const p = Math.round(v / g * 100); return `<p>${bild('z_' + (art[id] || id), 'klein')}<span>${NAMEN[id] || GABEN[id].name}</span><b class="anteil"><i style="width:${p}%;background:#${G.Wirkung.farbeVon(id)}"></i></b><em>${p} %</em></p>`; }).join('')}</div>
        ${x ? `<div class="fragen">${frage(x, 'schwer', 'Wie war die Reise?')}${frage(x, 'karten', 'Und die Auswahl der Gaben?')}</div>` : ''}</div>
        <div class="reihe">${knopf(S.sprung ? 'springen:' + S.sprung : 'beginn', 'Noch einmal', 'hell')}${x ? knopf('bericht', 'Bericht senden') : ''}${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    vorn() { return `<div class="wahl">${kopfzeile('Die Geschichte von vorn beginnen?')}<p class="text">Dein Stand in der Geschichte geht dabei verloren.</p><div class="reihe">${knopf('vornja', 'Von vorn', 'hell')}${knopf('zurueck', 'Abbrechen')}</div></div>`; },
    abend(A) {
      const S = A.stand.geschichte, g = S.g;
      if (g.tag > 1) return `<div class="wahl schluss">${kopfzeile('Der zweite Abend', `Jost, Quendel und Wilda sitzen am Feuer. ${uhr(S.zeit / 60)} unterwegs.`)}
        <div class="sorten zwei"><section><h3>Was ihr dabeihabt</h3><p>${Object.keys(S.gaben).map(id => GABEN[id].name).join(' und ')} von Wilda, ${g.knoepfe} von 6 Knöpfen und eine fremde Hose.</p>${S.funde.length ? `<div class="sammlung">${S.funde.map(id => bild('fund_' + id)).join('')}</div>` : ''}</section>
        <section><h3>Wie es weitergeht</h3><p>Irgendwer bezahlt Hasso Schlinge. Hier endet, was von der Geschichte schon gebaut ist.</p></section></div>
        <div class="reihe">${knopf('umsehen', 'Noch umsehen', 'hell')}${knopf('bericht', 'Bericht senden')}${knopf('vorn', 'Von vorn beginnen')}${knopf('titel', 'Zum Titel')}</div></div>`;
      return `<div class="wahl schluss">${kopfzeile('Der erste Abend', `Jost und Quendel haben einen Schlafplatz. ${uhr(S.zeit / 60)} unterwegs.`)}
        <div class="sorten zwei"><section><h3>Was ihr dabeihabt</h3><p>${g.knoepfe} von 6 Knöpfen. ${g.kirsche ? 'Und die Herzkirsche im Bauch.' : 'Am rutschenden Hang hat Quendel etwas gerochen, das noch dort ist.'}</p>${S.funde.length ? `<div class="sammlung">${S.funde.map(id => bild('fund_' + id)).join('')}</div>` : ''}</section>
        <section><h3>Wie es weitergeht</h3><p>Morgen führen drei Wege weiter. Deine Glücksfunde halten nur bis zum Morgen.</p></section></div>
        <div class="reihe">${knopf('morgen', 'Am nächsten Morgen', 'hell')}${knopf('umsehen', 'Noch umsehen')}${knopf('bericht', 'Bericht senden')}${knopf('titel', 'Zum Titel')}</div></div>`;
    },
    // A.paket: vorbereitet in auswertung.js, undefined solange gepackt wird, null ohne abgeschlossene Reise
    bericht(A) {
      const p = A.paket; if (!p) return `<div class="wahl">${kopfzeile('Bericht senden', p === null ? 'Es gibt noch nichts zu berichten. Spiel erst ein Stück.' : 'Einen Moment, der Bericht wird gepackt.')}${knopf('zurueck', 'Zurück')}</div>`;
      const teil = p.linkIds.length, rest = p.ids.length - teil, x = A.erzaehlt && G.Auswertung.alle().map(q => q.n).find(q => q.id === A.erzaehlt);
      return `<div class="wahl">${kopfzeile('Bericht senden', p.neu ? `Noch nicht gesendet: ${berichte(p.neu)}.` : `Alles ist schon gesendet. Noch einmal senden geht trotzdem.`)}
        ${x ? `<div class="fragen zwei">${frage(x, 'schwer', 'Wie schwer sind die Kämpfe?')}${frage(x, 'weg', 'Weißt du immer, wohin?')}</div>` : ''}
        <p class="text">GitHub öffnet einen fertigen Eintrag, den du dort abschickst. Schreib gern dazu, was dir aufgefallen ist. Er ist öffentlich und enthält nur Werte aus dem Spiel. Von selbst sendet das Spiel nie etwas.${teil && rest ? ` Auf einmal passen ${berichte(teil)} hinein, der Rest danach.` : ''}</p>
        ${A.kopiert ? `<p class="meldung">${A.kopiert}</p>` : ''}
        <div class="reihe">${teil ? `<a class="knopf hell" href="${p.link.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" target="_blank" rel="noopener" data-tat="gesendet">Auf GitHub öffnen</a>` : ''}${knopf('kopieren', 'Text kopieren')}${p.neu ? knopf('loeschen', 'Löschen') : ''}${knopf('zurueck', 'Zurück')}</div></div>`;
    },
    loeschen(A) { return sicher('Nicht gesendete Berichte löschen?', `Gelöscht wird, was du noch nicht gesendet hast: ${berichte(A.paket.neu)}. Die Geschichte, Bestzeiten und eine angefangene Reise bleiben erhalten.`, 'loeschenja', 'berichtda'); },
    leeren() { return sicher('Alles zurücksetzen?', 'Die Geschichte, Siege, Bestzeiten, eine angefangene Reise und alle Berichte auf diesem Gerät werden gelöscht. Schon gesendete Berichte bleiben auf GitHub, der Ton bleibt eingestellt.', 'leerenja', 'titel'); },
    regeln() {
      const alle = m => Object.keys(GABEN).filter(m).map(id => zeile(id, GABEN[id].name, Gu.text({ id, r: 0 }), ` <em>${GABEN[id].bund ? 'Bündnis' : Gu.PLATZ[GABEN[id].platz]}</em>`, stil(id))).join('');
      const wesen = (b, name, text) => `<p>${figur(b)}<span><strong>${name}</strong> ${text}</span></p>`, lohn = (b, name, text) => `<p>${bild('lohn_' + b)}<span><strong>${name}</strong> ${text}</span></p>`;
      return `<div class="regeln"><div class="rolle">${kopfzeile('Regeln')}
        <h3>Bewegen und ausweichen</h3><p><span>Der erste Finger bewegt dich, egal wo du ihn aufsetzt. Tippst du mit einem weiteren Finger irgendwohin, machst du einen Dash in Laufrichtung. Dabei bist du kurz unverwundbar und läufst durch Gegner hindurch. Du hast zwei Dashs auf Vorrat, jeder lädt gut eine Sekunde.</span></p>
        <h3>Dein Schwert</h3><p>${bild('z_hieb')}<span>Es schlägt von selbst zu, sobald ein Gegner nah genug ist: zwei <b>Hiebe</b>, dann der <b>Abschluss</b>. Der trifft härter und weiter und unterbricht kleine Gegner mitten im Angriff. Gleich nach einem Dash wird der nächste Schlag ein <b>Stich</b>, lang und schmal. In der Geschichte trifft er besonders hart, doch Wölfe springen zur Seite, wenn sie ihn kommen sehen.</span></p>
        <p>${figur('knappe_deckt1_1')}<span><strong>Ausholen</strong> Bleibst du in der Geschichte stehen, holt Jost zu einem <b>Wuchthieb</b> aus. Der Ring um ihn zeigt, wie weit er ist. Läufst du los, trägt er ihn noch kurz mit sich.</span></p>
        <p><span><strong>Der Schild</strong> Dabei hält Jost den Schild vor sich. Ist der Ring golden, fängt der Schild <b>einen Treffer von vorn</b> ab und der Ring ist leer. Wer gegen den Schild springt, ist benommen. Große drücken ihn weg, dann bleibt die Hälfte. Im Rücken schützt er nicht.</span></p>
        <h3>Die Geschichte</h3><p>${figur('quendel_steht0_1')}<span>Jost soll ein Hirschkalb zum König bringen. Quendel läuft mit, niemand greift es an, und wegen Quendel kannst du nie verlieren. Im Kampf versteckt es sich. Hebt es den Kopf und horcht, kommt aus dieser Richtung die nächste Gruppe. Bleibst du stehen, kommt es zu dir.</span></p>
        <p>${bild('mulde')}<span><strong>Glücksfunde</strong> Nach manchem Kampf scharrt Quendel zwei Dinge frei. Lauf zu einem, der andere versinkt. Funde halten bis zum nächsten Morgen, auch wenn du einen Kampf verlierst.</span></p>
        ${Object.keys(Gu.FUNDE).map(fundZeile).join('')}
        <p><span><strong>Verschnaufen</strong> Jeder gewonnene Kampf bringt ${Ge.WERTE.heilt} Leben zurück.</span></p>
        <p>${bild('rolle0')}<span><strong>Rutschendes Holz</strong> Am Hang atmet der Boden. Dann zeigt eine rote Bahn, wo gleich ein Stamm herunterkommt. Er trifft auch deine Gegner und wirft sie um. Große Steine halten ihn auf.</span></p>
        <p><span><strong>Zu Boden gehen</strong> Du wachst an der Rastlinde auf und verlierst nichts. Nur der verlorene Kampf beginnt neu.</span></p>
        <p>${figur('wilda_steht0_1')}<span><strong>Gaben</strong> bekommst du von Menschen und behältst sie, auch wenn du verlierst. Tragen kannst du erst eine, später mehr. An der Rastlinde und an Brunnen wechselst du mit dem Knopf unten rechts.</span></p>
        <p><span><strong>Fragen</strong> Stehst du neben jemandem, erscheint unten rechts ein Knopf. Was du erfährst, hilft nicht im Kampf.</span></p>
        <p>${bild('schlinge')}<span><strong>Schlingen</strong> halten dich kurz fest. Ein Dash trägt dich darüber hinweg oder reißt dich los. Hasso Schlinge vergisst im Rennen, wo er sie hingelegt hat. Lock ihn hinein, dann hängt er kopfüber am Seil und ist benommen.</span></p>
        <h3>Die Reise</h3><p><span>Ein Spiel für sich, ohne die Geschichte. Zwölf Orte führen vom Alten Wald durchs Kornland zur Grenzbrücke. Ist ein Platz gewonnen, erscheint seine Belohnung. Danach öffnen sich die Wege, und jeder zeigt an einer Tafel, was es am nächsten Ort zu holen gibt. Unter einer Krone wartet dort ein Hauptmann in goldener Rüstung. Er ist zäher, dafür fällt die Gunst danach oft edler aus. Fällst du, beginnt die Reise von vorn.</span></p>
        <h3>Gunst</h3><p><span>Vier Leute im Königsland helfen dir. Jeder bietet drei Gaben an, eine darfst du nehmen. Hieb, Abschluss, Dash und Ruf fassen je eine Gabe, eine neue ersetzt die alte. Alles andere wirkt nebenher. Hast du Gaben von zweien, bieten sie manchmal ein Bündnis an.</span></p>
        <p>${bild('z_ruf')}<span><strong>Ruf</strong> Hast du eine Gabe für den Ruf, füllt sich unten rechts ein Knopf, während du kämpfst und getroffen wirst. Ist er voll, tipp darauf.</span></p>
        <h3>Was es zu holen gibt</h3>${lohn('stein', 'Schleifstein', 'Verändert, wie dein Schwert sich führt.')}${lohn('herz', 'Herzkirsche', 'Bringt 25 mehr Leben.')}${lohn('brot', 'Honigbrot', 'Hebt eine deiner Gaben eine Stufe an.')}${lohn('beutel', 'Münzbeutel', 'Bringt 60 Münzen. Der Krämer am Rastplatz nimmt sie gern.')}${lohn('rast', 'Rastplatz', 'Der Brunnen heilt dich einmal. Zum Kaufen stell dich vor eine Ware.')}
        <h3>Gegner</h3><p><span>Rote Flächen und Linien zeigen, wo gleich ein Angriff trifft. Wer <b>benommen</b> ist, über dem kreisen Sterne: Er wehrt sich nicht und nimmt doppelten Schaden.</span></p>
        ${wesen('wolf_lauf1_1', 'Grauwolf', 'Umkreist dich und springt geradeaus. Danach steht er kurz still.')}${wesen('strolch_lauf1_1', 'Strolch', 'Holt mit der Keule weit aus. Ein Schritt zur Seite genügt.')}${wesen('wilderer_lauf0_1', 'Wilderer', 'Zielt von weitem. Hinter Hohem wie Findlingen, Ruinen und Heuballen bist du sicher.')}${wesen('zuendler_lauf0_1', 'Zündler', 'Wirft Feuertöpfe. Die Flammen verbrennen jeden, auch seine Leute.')}${wesen('schildner_lauf0_1', 'Schildknecht', 'Sein Schild hält Hiebe von vorn ab. Abschluss und Stich schlagen ihn beiseite. Rennt er gegen etwas, ist er benommen.')}${wesen('scheuche_lauf0_2', 'Vogelscheuche', 'Steht fest und schickt Krähen im Kreis. Zwischen ihnen ist Platz.')}
        ${wesen('zoellner_lauf0_1', 'Der Zöllner', 'Langsam, aber wuchtig. Er wartet auf halbem Weg.')}${wesen('dornfels_lauf0_1', 'Ritter Dornfels', 'Der Hüter der Grenzbrücke. Lock seinen Ausfall gegen einen Grenzstein. Der zerbricht, und der Ritter ist benommen.')}
        <p>${bild('fass')}<span><strong>Pulverfass</strong> Ein Schlag zündet die Lunte. Kurz darauf trifft die Explosion alle im Umkreis, dich auch.</span></p>
        ${Object.entries(Gu.LEUTE).map(([w, p]) => `<h3 style="color:#${p.farbe}">${p.name}, ${p.amt.toLowerCase().replace(/^der|^die/, m => m).replace(/ (.)/, (m, c) => ' ' + c.toUpperCase())}</h3><p><span>${p.regel}</span></p>${alle(id => GABEN[id].von === w)}`).join('')}
        <h3>Bündnisse</h3>${alle(id => GABEN[id].bund)}
        <h3>Schmiedekunst</h3>${Object.entries(Sw.KUNST).map(([k, g]) => zeile(k, g.name, g.text, '', '--a:#c5d0ea;--b:#c5d0ea')).join('')}
      </div>${knopf('zurueck', 'Zurück', 'hell')}</div>`;
    }
  };

  function pauseGeschichte(A) {
    const S = A.stand.geschichte, g = S.g, f = S.funde.map(fundZeile);
    return `<div class="wahl">${kopfzeile('Pause', `${Ge.name(S, g.ort)}, ${uhr(S.zeit / 60)}`)}<div class="sorten"><section><h3>Glücksfunde</h3>${f.slice(0, 2).join('') || '<div class="ding leer"><p>Noch nichts. Quendel findet nach manchem Kampf etwas.</p></div>'}</section>
      <section>${Object.keys(S.gaben).length ? '<h3>Gaben</h3>' + Object.keys(S.gaben).map(id => besitzt(S, id)).join('') + (f.length > 2 ? '<h3>Glücksfunde</h3>' + f.slice(2).join('') : '') : f.length > 2 ? '<h3>&nbsp;</h3>' + f.slice(2).join('') : `<h3>Dein Schwert</h3><div class="ding"><div><p>Zwei Hiebe, dann der Abschluss. Gleich nach einem Dash ein Stich.${S.technik.ausholen ? ' Im Stehen holt Jost aus und hält den Schild hoch.' : ''}</p></div></div>`}</section>
      <section><h3>${g.gesehen.kalb ? 'Jost und Quendel' : 'Jost'}</h3><div class="ding">${figur(g.gesehen.kalb ? 'quendel_steht0_1' : 'knappe_steht0_1')}<div><p>${!g.gesehen.kalb ? 'Knappe von Ritter Dornfels. Trägt alles und fragt nichts.' : g.gesehen.name ? 'Quendel riecht nach Thymian, wenn es Angst hat.' : 'Ein Hirschkalb. Es hat noch keinen Namen.'} ${g.knoepfe < 6 ? `Josts Wams hat noch ${g.knoepfe} von 6 Knöpfen.` : ''}${g.kirsche ? ' Die Herzkirsche gab 25 mehr Leben.' : ''}</p></div></div></section></div>
      <div class="reihe">${knopf('weiter', 'Weiterspielen', 'hell')}${knopf('regeln', 'Regeln')}${ton(A)}${knopf('bericht', 'Bericht')}${knopf('vorn', 'Von vorn')}${knopf('titel', 'Zum Titel')}</div></div>`;
  }

  // ---------- Werte im Spiel ----------
  let zuletzt = {}, schilder = [];
  const setzen = (n, v, tun) => { if (zuletzt[n] !== v) { zuletzt[n] = v; tun(v); } };
  function schilderGeschichte(S, L) {
    if (S.rede && S.rede.zeilen[S.rede.i][0] === 'dornfels') return [];   // erst der Auftrag, dann der Weg
    const G8 = 'ffe9a8', l = S.fundstuecke.filter(f => f.t > 0.5).map(f => [f.x, f.y, 1.75, G8, Gu.FUNDE[f.id].name, fett(Gu.FUNDE[f.id].text), '', 0, 'fund', f.id]); if (S.stand !== 'offen' || S.held.sitzt) return l;
    if (S.zu === 'alle' && S.g.ort !== Ge.LAGER) return l; const tag = S.g.tag, ZU = tag < 2 ? 'Geh erst schlafen' : S.g.tragen > 1 ? 'Dort warst du schon' : 'Geh erst die beiden anderen Wege';
    L.tueren.forEach((t, i) => { const w = S.wege[i]; if (S.zu === 'geheim' && i === Ge.ORTE[S.g.ort].geheim) return; if (w.nach) l.push([t.tor.x + 2.4, t.tor.y, 0.3, G8, Ge.name(S, w.nach), S.g.ruhig[w.nach] || Ge.ORTE[w.nach].art === 'ruhig' ? '' : 'Dort wird gekämpft', '', 1]); else if (Math.hypot(S.held.x - t.tor.x, S.held.y - t.tor.y) < 5) l.push([t.tor.x + 2.4, t.tor.y, 0.3, '9ba8d0', tag > 1 ? Ge.name(S, Ge.WEGE[i]) : 'Zugewachsen', ZU, '', 1]); });
    if (G.Land.zurueckNah(S, L)) l.push([L.eingang.tor.x - 1.6, L.eingang.tor.y, 1.6, '9ba8d0', Ge.name(S, Ge.zurueck(S)), S.g.ort !== Ge.LAGER ? 'Zurück' : S.g.verloren ? 'Der Kampf beginnt neu' : 'Dort riecht es nach Kirschen', '']); return l;
  }
  // Was gerade gesagt wird: wer da ist, über seinem Kopf, Erinnerungen und das Lied oben in der Mitte
  function reden(S) {
    const r = S.g && S.phase !== 'abend' ? Ge.sagt(S) : null, e = $('#rede'), p = !r || r.wer === 'jost' ? null : S.leute.find(q => q.wer === r.wer) || S.gegner.find(q => q.art === (r.wer === 'dornfels' ? 'ritter' : r.wer)), fern = !!r && !p && ['dornfels', 'lied'].includes(r.wer);
    setzen('rede', r ? r.wer + (fern ? 1 : 0) + r.text : '', v => { e.className = v ? 'da ' + (fern ? r.wer : 'jost') : ''; if (v) { if (fern && r.wer === 'dornfels') { if (!e.querySelector('.kopf')) e.innerHTML = `<i class="kopf" style="background-image:url(${G.Leinwand.ausschnitt('bild_dornfels')})"></i><div><em>Ritter Dornfels</em><span></span></div>`; e.querySelector('span').textContent = r.text; } else if (r.wer === 'lied') e.innerHTML = `<em>Jost singt</em>${r.text}`; else if (r.wer !== 'jost') e.innerHTML = `<em>${Ge.NAMEN[r.wer]}</em>${r.text}`; else e.textContent = r.text; $('#banner').className = ''; } zuletzt.redeB = e.offsetWidth / 2; zuletzt.redeH = e.offsetHeight; }); if (!r) return; if (r.wer !== 'jost' && !p) { e.style.transform = `translate(${Math.round(innerWidth / 2 - zuletzt.redeB)}px, ${r.wer === 'dornfels' ? 12 : 44}px)`; return; }
    const [x, y] = p ? G.Leinwand.stelle(p.x, p.y, (p.hoch || 0) + (['sitzt', 'hockt', 'bindet'].includes(p.tut) ? 1.5 : ['liegt', 'klemmt'].includes(p.tut) ? 0.9 : p.wer === 'kind' ? 1.35 : 1.85)) : G.Leinwand.stelle(S.held.x, S.held.y, S.held.sitzt || S.held.kniet ? 1.25 : 1.6), b = zuletzt.redeB; e.style.transform = `translate(${Math.round(Math.max(b + 10, Math.min(innerWidth - b - 10, x)) - b)}px, ${Math.round(Math.max(10, y - zuletzt.redeH - 8))}px)`;
  }
  // Schilder über Wegen, Waren und Belohnungen. [Stelle x, y, Höhe, Farbe, Überschrift, Text, Zusatz, 1 = Weg hinaus, Klasse, Fund]. Pergament heißt: Such dir eins aus
  function schildListe(S, L) {
    if (S.phase !== 'lauf') return []; if (S.g) return schilderGeschichte(S, L); if (S.stand === 'lohn' && S.lohn.t > 0.4) { const l = Lv.lohn(S.lohn.art) || Lv.LOHN.gunst; return [[S.lohn.x, S.lohn.y, 2.5, G.Leinwand.lohnFarbe(S.lohn.art), l.name, l.text, '']]; }
    if (S.stand !== 'offen') return []; const l = L.tueren.map((t, i) => { const w = S.wege[i], z = Lv.lohn(w.lohn); return [t.tor.x + 2.4, t.tor.y, 0.3, G.Leinwand.lohnFarbe(w.lohn), z.name, z.text, w.haupt ? 'Hauptmann' : '', 1]; });
    const w = G.Kampf.ware(S); if (w) { const z = w.art === 'trank' ? { name: 'Heiltrank', text: '40 Leben zurück' } : Lv.lohn(w.art); l.push([w.x, w.y, 1.6, G.Leinwand.lohnFarbe(w.art), z.name, z.text, '']); } return l;
  }
  function schilderZeigen(S) {
    const l = schildListe(S, Lv.von(S)), k = l.map(q => q.join('|')).join('#'); setzen('schilder', k, () => { $('#schilder').innerHTML = l.map(q => q[9] ? `<div class="schild fund">${bild('fund_' + q[9])}<div><strong>${q[4]}</strong><span>${q[5]}</span></div><u></u></div>` : `<div class="schild ${q[8] || ''}" style="--f:#${q[3]}">${q[6] ? `<em>${q[6]}</em>` : ''}<strong>${q[4]}</strong>${q[5] ? `<span>${q[5]}</span>` : ''}</div>`).join(''); schilder = [...$('#schilder').children].map(e => ({ e, b: 0, h: 0 })); });
    // Zwei Funde nah beieinander oder am Rand: Ihre Schilder weichen einander aus
    const neben = []; if (l.length === 2 && l.every(q => q[8] === 'fund')) { const m = l.map((q, i) => { const s = schilder[i]; if (!s.b) { s.b = s.e.offsetWidth / 2; s.h = s.e.offsetHeight; } return { i, b: s.b, x: G.Leinwand.stelle(q[0], q[1], q[2])[0] }; }).sort((a, b) => a.x - b.x), [A, B] = m, eng = A.b + B.b + 16 - (B.x - A.x); if (eng > 0) { A.x -= eng / 2; B.x += eng / 2; } const links = Math.max(0, A.b + 8 - A.x), rechts = Math.max(0, B.x + B.b + 8 - innerWidth); for (const q of m) neben[q.i] = q.x; if (links) { neben[A.i] = A.b + 8; neben[B.i] = Math.max(B.x, 2 * A.b + B.b + 24); } else if (rechts) { neben[B.i] = innerWidth - B.b - 8; neben[A.i] = Math.min(A.x, innerWidth - 2 * B.b - A.b - 24); } }
    // Unten rechts gehört der Platz dem Ruf. Funde dürfen neben Leben und Pause bis ganz nach oben, damit ihr Schild sie nicht verdeckt
    const ecke = Gu.imPlatz(S, 'ruf') || S.g && zuletzt.tun ? 140 : 0; let unten = 0; l.forEach((q, i) => { const s = schilder[i]; if (!s.b) { s.b = s.e.offsetWidth / 2; s.h = s.e.offsetHeight; } if (q[9] && !s.links) { s.links = $('.leben').getBoundingClientRect().right + 10; s.rechts = $('#pause').getBoundingClientRect().left - 10; } const [x, y] = G.Leinwand.stelle(q[0], q[1], q[2]), weg = q[7]; const mitte = neben[i] ?? x; let oben = Math.max(q[9] && mitte - s.b > s.links && mitte + s.b < s.rechts ? 12 : 44, weg ? y - s.h / 2 : y - s.h); if (weg) { oben = Math.max(oben, unten + 6); unten = oben + s.h; } const rand = ecke && oben + s.h > innerHeight - ecke ? ecke : 8; s.e.style.transform = `translate(${Math.round(Math.max(s.b + 8, Math.min(innerWidth - s.b - rand, neben[i] ?? x)) - s.b)}px, ${Math.round(oben)}px)`; if (q[9]) { const m = Math.max(s.b + 8, Math.min(innerWidth - s.b - rand, neben[i] ?? x)); s.e.style.setProperty('--z', Math.round(Math.max(14, Math.min(2 * s.b - 14, x - m + s.b))) + 'px'); const nah = Math.hypot(q[0] - S.held.x, q[1] - S.held.y); s.e.classList.toggle('nah', nah < 2.6 && l.every(o => o === q || Math.hypot(o[0] - S.held.x, o[1] - S.held.y) > nah)); } });
  }
  // Die Leiste der Großen, in der Reise und in der Geschichte gleich
  function leiste(S) { const b = S.gegner.find(e => ARTEN[e.art].gross && e.zu !== 'erwacht'); setzen('boss', b ? b.art : '', v => { $('#boss').hidden = !v; $('#boss span').textContent = v ? ARTEN[v].name : ''; }); if (b) setzen('bossleben', Math.ceil(b.leben / b.voll * 200), v => { $('#boss i').style.width = v / 2 + '%'; }); }
  const ansagen = v => { const a = $('#ansage'); if (v) a.textContent = v; a.classList.toggle('da', !!v); };
  let bannerT = 0;
  G.Menue = {
    zeigen(n, A) { const f = $('#fenster'); f.hidden = !n; f.className = n || ''; f.innerHTML = n ? FENSTER[n](A) : ''; $('#hud').hidden = !!n; },
    vergessen() { zuletzt = {}; $('#ruf').hidden = $('#kaufen').hidden = $('#frage').hidden = $('#gaben').hidden = $('#boss').hidden = true; },
    // Großer Schriftzug beim Betreten eines Ortes und wenn ein Großer auftritt
    banner(titel, text, gross) { const b = $('#banner'); b.children[0].textContent = titel; b.children[1].textContent = text || ''; b.className = ''; void b.offsetWidth; b.className = 'da' + (gross ? ' gross' : ''); $('#schilder').hidden = !!gross; clearTimeout(bannerT); bannerT = setTimeout(() => { b.className = ''; $('#schilder').hidden = false; }, gross ? 2600 : 2100); },
    // Schreibt nur, was sich geändert hat
    werte(S, ansage) {
      const h = S.held; setzen('leben', Math.ceil(h.leben / h.voll * 200), v => { $('.leben i').style.width = v / 2 + '%'; $('.leben').classList.toggle('knapp', v <= 60); }); setzen('zahl', Math.ceil(h.leben) + ' / ' + h.voll, v => { $('.leben b').textContent = v; }); setzen('voll', h.voll, v => { $('.leben').style.width = Math.min(270, innerWidth * 0.33, 130 + v * 0.55) + 'px'; });
      const vorrat = G.Kampf.vorrat(S); setzen('dashs', h.dashs + '/' + vorrat, () => { $('#dashs').innerHTML = Array.from({ length: vorrat }, (_, i) => `<i class="${i < h.dashs ? 'an' : ''}"><b></b></i>`).join(''); delete zuletzt.lade; }); if (h.dashs < vorrat) setzen('lade', Math.round(h.lade / G.Schwert.HELD.dashTakt * 10), v => { const b = $('#dashs').children[h.dashs]; if (b) b.firstChild.style.width = v * 10 + '%'; });
      setzen('spielt', S.g ? 'geschichte' : S.uebung ? 'uebung' : 'reise', v => { $('#hud').className = v; }); reden(S);
      if (S.g) { setzen('funde', S.funde.join() + Object.keys(S.gaben), () => { $('#plaetze').innerHTML = Object.keys(S.gaben).map(id => `<div class="platz" style="${stil(id)}">${bild('z_' + id)}</div>`).join('') + S.funde.map(id => `<div class="platz" style="${FUNDFARBE}">${bild('fund_' + id)}</div>`).join(''); }); setzen('tun', Ge.fragbar(S) ? 'frage' : Ge.wechselbar(S) && !S.rede ? 'gaben' : '', v => { $('#frage').hidden = v !== 'frage'; $('#gaben').hidden = v !== 'gaben'; }); leiste(S); setzen('ansage', ansage || '', ansagen); schilderZeigen(S); return; }
      if (S.uebung) { setzen('funde', '', () => { $('#plaetze').innerHTML = ''; }); setzen('ansage', ansage || '', ansagen); schilderZeigen(S); return; }
      setzen('muenzen', S.muenzen, v => { $('#muenzen').innerHTML = `${bild('z_muenze', 'winzig')}${v}`; });
      const da = PLAETZE.map(p => Gu.imPlatz(S, p)); setzen('plaetze', da.join() + JSON.stringify(S.gaben), () => { $('#plaetze').innerHTML = da.map((id, i) => id ? `<div class="platz" style="${stil(id)}">${bild('z_' + id)}${S.gaben[id].s > 1 ? `<b>${S.gaben[id].s}</b>` : ''}</div>` : `<div class="platz leer">${bild('z_' + PLAETZE[i])}</div>`).join(''); });
      setzen('reise', S.ort.nr, v => { $('#reise').innerHTML = weg(v); });
      const ruf = da[3]; setzen('rufart', ruf || '', v => { const k = $('#ruf'); k.hidden = !v; if (v) { k.style.cssText = stil(v); k.querySelector('i').style.backgroundImage = `url(${G.Leinwand.ausschnitt('z_' + v)})`; } }); if (ruf) { setzen('ruf', Math.floor(h.ruf / 2), v => { $('#ruf b').style.height = v * 2 + '%'; }); setzen('rufvoll', h.ruf >= 100, v => { $('#ruf').classList.toggle('voll', v); }); }
      const w = G.Kampf.ware(S); setzen('ware', w ? w.art + (S.muenzen >= w.preis) : '', v => { const k = $('#kaufen'); k.hidden = !v; if (v) { k.innerHTML = S.muenzen >= w.preis ? `Kaufen ${bild('z_muenze', 'winzig')} ${w.preis}` : `Dir fehlen ${bild('z_muenze', 'winzig')} ${w.preis - S.muenzen}`; k.classList.toggle('arm', S.muenzen < w.preis); } });
      leiste(S); setzen('ansage', ansage || '', ansagen); schilderZeigen(S);
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
