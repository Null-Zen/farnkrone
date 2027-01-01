// Berichte der letzten Reisen und der Geschichte: merken, verpacken, als Eintrag auf GitHub vorbereiten oder kopieren.
// Das Spiel sendet nie von selbst. Es braucht darum keinen Schlüssel und läuft offline wie immer.
(function (G) {
  'use strict';
  const LAUFEND = 'farnkrone.protokoll', ERZAEHLT = 'farnkrone.protokoll.geschichte', FERTIG = 'farnkrone.berichte', HOECHSTENS = 20;
  const ZIEL = 'https://github.com/Null-Zen/farnkrone/issues/new', LAENGE = 7600;   // längere Adressen nimmt GitHub nicht an
  const lesen = (k, sonst) => { try { return JSON.parse(localStorage.getItem(k)) || sonst; } catch (e) { return sonst; } };
  const schreiben = (k, x) => { try { if (x == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(x)); } catch (e) { /* kein Speicher verfügbar */ } };
  // Gespeichert ist je Reise { n: Protokoll, weg: schon gesendet oder kopiert }
  const alle = () => { const l = lesen(FERTIG, []); return Array.isArray(l) ? l.filter(x => x && G.Protokoll.gut(x.n)) : []; };
  // Gibt es den Bericht schon, ersetzt der neue Stand den alten. Das Urteil bleibt. Hat sich nichts getan, gilt er weiter als gesendet
  const merken = n => { const l = alle(), i = l.findIndex(x => x.n.id === n.id); if (i < 0) { schreiben(FERTIG, l.concat({ n, weg: false }).slice(-HOECHSTENS)); return; } const alt = l[i]; if (alt.n.t === n.t && alt.n.aus === n.aus) return; l[i] = { n: alt.n.urteil ? Object.assign({}, n, { urteil: alt.n.urteil }) : n, weg: false }; schreiben(FERTIG, l); };
  const abhaken = ids => schreiben(FERTIG, alle().map(x => ids.includes(x.n.id) ? { n: x.n, weg: true } : x));
  // Löscht, was noch nicht gesendet ist, oder alles
  const loeschen = ganz => schreiben(FERTIG, ganz ? null : alle().filter(x => x.weg));
  // Ein Urteil gehört zur letzten Reise. Wer es nach dem Senden ändert, kann noch einmal senden
  const urteilen = (id, frage, antwort) => schreiben(FERTIG, alle().map(x => x.n.id === id ? { n: Object.assign({}, x.n, { urteil: Object.assign({}, x.n.urteil, { [frage]: antwort }) }), weg: false } : x));

  // JSON zusammenpressen und so schreiben, dass es unverändert in eine Adresse passt. Kann der Browser das nicht, bleibt es ungepresst
  async function verpacken(reisen) {
    let art = 'farnkrone-0:', d = new TextEncoder().encode(JSON.stringify(reisen));
    if (typeof CompressionStream !== 'undefined') try { d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); art = 'farnkrone-1:'; } catch (e) { /* ungepresst */ }
    let s = ''; for (const b of d) s += String.fromCharCode(b); return art + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const FRAGE = 'Was ist dir aufgefallen? (freiwillig)';
  const text = async l => FRAGE + '\n\n\n\n' + l.map(G.Protokoll.kurz).join('\n') + '\n\n```\n' + await verpacken(l) + '\n```\n';
  const titel = l => { const r = l.filter(n => n.art !== G.Protokoll.ERZAEHLT), g = l.filter(n => n.art === G.Protokoll.ERZAEHLT), teil = (was, q) => q.length ? `${was} ${q.length > 1 ? q[0].nr + ' bis ' : ''}${q[q.length - 1].nr}` : ''; return 'Bericht ' + [teil('Geschichte', g), teil('Reise', r)].filter(Boolean).join(', '); };
  const adresse = (l, t) => ZIEL + '?title=' + encodeURIComponent(titel(l)) + '&body=' + encodeURIComponent(t);
  // Was als Nächstes hinausgeht: alles Ungesendete, sonst alles. In die Adresse kommen davon so viele, wie passen, die ältesten zuerst
  async function paket() {
    const da = alle(), neu = da.filter(x => !x.weg), l = (neu.length ? neu : da).map(x => x.n); if (!l.length) return null;
    let n = l.length, link = ''; for (; n > 0; n--) { link = adresse(l.slice(0, n), await text(l.slice(0, n))); if (link.length <= LAENGE) break; }
    // Ein langes Abenteuer passt allein nicht hinein: dann ohne seine ältesten Treffer
    if (!n) for (let k = G.Protokoll.kuerzen(l[0]); k; k = G.Protokoll.kuerzen(k)) { const a = adresse([k], await text([k])); if (a.length <= LAENGE) { link = a; n = 1; break; } }
    return { neu: neu.length, link: n ? link : '', linkIds: l.slice(0, n).map(x => x.id), text: await text(l), ids: l.map(x => x.id) };
  }
  async function kopieren(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* dann auf die alte Art */ }
    const f = document.createElement('textarea'); f.value = t; f.style.cssText = 'position:fixed;top:0;opacity:0;user-select:text'; document.body.append(f); f.select(); f.setSelectionRange(0, t.length); let ging = false; try { ging = document.execCommand('copy'); } catch (e) { /* geht nicht */ } f.remove(); return ging;
  }
  G.Auswertung = { alle, merken, abhaken, loeschen, urteilen, paket, kopieren, laufend: geschichte => lesen(geschichte ? ERZAEHLT : LAUFEND, null), sichern: (p, geschichte) => schreiben(geschichte ? ERZAEHLT : LAUFEND, p) };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
