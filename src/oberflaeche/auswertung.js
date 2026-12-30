// Berichte der letzten Reisen: merken, verpacken, als Eintrag auf GitHub vorbereiten oder kopieren.
// Das Spiel sendet nie von selbst. Es braucht darum keinen Schlüssel und läuft offline wie immer.
(function (G) {
  'use strict';
  const LAUFEND = 'farnkrone.protokoll', FERTIG = 'farnkrone.berichte', HOECHSTENS = 20;
  const ZIEL = 'https://github.com/Null-Zen/grabwacht/issues/new', LAENGE = 7600;   // längere Adressen nimmt GitHub nicht an. Der alte Name des Projekts gilt auch nach dem Umbenennen, GitHub leitet weiter
  const lesen = (k, sonst) => { try { return JSON.parse(localStorage.getItem(k)) || sonst; } catch (e) { return sonst; } };
  const schreiben = (k, x) => { try { if (x == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(x)); } catch (e) { /* kein Speicher verfügbar */ } };
  // Gespeichert ist je Reise { n: Protokoll, weg: schon gesendet oder kopiert }
  const alle = () => { const l = lesen(FERTIG, []); return Array.isArray(l) ? l.filter(x => x && x.n && x.n.id && G.Level.NAECHTE[x.n.ort] && G.Waffen.WAFFEN[x.n.waffe]) : []; };
  const merken = n => schreiben(FERTIG, alle().concat({ n, weg: false }).slice(-HOECHSTENS));
  const abhaken = ids => schreiben(FERTIG, alle().map(x => ids.includes(x.n.id) ? { n: x.n, weg: true } : x));
  // Löscht, was noch nicht gesendet ist, oder alles
  const loeschen = ganz => schreiben(FERTIG, ganz ? null : alle().filter(x => x.weg));
  // Ein Urteil gehört zur letzten Reise. Wer es nach dem Senden ändert, kann noch einmal senden
  const urteilen = (id, frage, antwort) => schreiben(FERTIG, alle().map(x => x.n.id === id ? { n: Object.assign({}, x.n, { urteil: Object.assign({}, x.n.urteil, { [frage]: antwort }) }), weg: false } : x));

  // JSON zusammenpressen und so schreiben, dass es unverändert in eine Adresse passt. Kann der Browser das nicht, bleibt es ungepresst
  async function verpacken(naechte) {
    let art = 'farnkrone-0:', d = new TextEncoder().encode(JSON.stringify(naechte));
    if (typeof CompressionStream !== 'undefined') try { d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); art = 'farnkrone-1:'; } catch (e) { /* ungepresst */ }
    let s = ''; for (const b of d) s += String.fromCharCode(b); return art + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const FRAGE = 'Was ist dir aufgefallen? (freiwillig)';
  const text = async l => FRAGE + '\n\n\n\n' + l.map(G.Protokoll.kurz).join('\n') + '\n\n```\n' + await verpacken(l) + '\n```\n';
  const adresse = (l, t) => ZIEL + '?title=' + encodeURIComponent('Bericht Reise ' + (l.length > 1 ? l[0].nr + ' bis ' : '') + l[l.length - 1].nr) + '&body=' + encodeURIComponent(t);
  // Was als Nächstes hinausgeht: alles Ungesendete, sonst alles. In die Adresse kommen davon so viele, wie passen, die ältesten zuerst
  async function paket() {
    const da = alle(), neu = da.filter(x => !x.weg), l = (neu.length ? neu : da).map(x => x.n); if (!l.length) return null;
    let n = l.length, link = ''; for (; n > 0; n--) { link = adresse(l.slice(0, n), await text(l.slice(0, n))); if (link.length <= LAENGE) break; }
    return { neu: neu.length, link: n ? link : '', linkIds: l.slice(0, n).map(x => x.id), text: await text(l), ids: l.map(x => x.id) };
  }
  async function kopieren(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* dann auf die alte Art */ }
    const f = document.createElement('textarea'); f.value = t; f.style.cssText = 'position:fixed;top:0;opacity:0;user-select:text'; document.body.append(f); f.select(); f.setSelectionRange(0, t.length); let ging = false; try { ging = document.execCommand('copy'); } catch (e) { /* geht nicht */ } f.remove(); return ging;
  }
  G.Auswertung = { alle, merken, abhaken, loeschen, urteilen, paket, kopieren, laufend: () => lesen(LAUFEND, null), sichern: p => schreiben(LAUFEND, p) };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
