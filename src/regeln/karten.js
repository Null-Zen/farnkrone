// Karten: welche angeboten werden und was auf ihnen steht.
// Kennung: neu:id (Zauber), rang:id, evo:id:a, waffe:id und frei:id (Gaben)
(function (G) {
  'use strict';
  const { zahl, waehle } = G.Zufall, Zb = G.Zauber, Wf = G.Waffen;
  G.Karten = {
    // anlass: gruppe | truhe | mini. Je eine Karte für die Waffe, einen Zauber und frei. Keine Karte ist als richtige gesetzt.
    ziehen(S, anlass) {
      const hat = id => S.zauber.some(z => z.id === id), aus = [], nimm = l => { const f = l.filter(k => !aus.includes(k)); if (f.length) aus.push(waehle(S, f)); return f.length > 0; };
      const neue = Zb.LISTE.filter(id => !hat(id)).map(id => 'neu:' + id), raenge = S.zauber.filter(z => z.rang < Zb.HOECHST).map(z => 'rang:' + z.id), waffe = Wf.offen(S, 'waffe').map(g => 'waffe:' + g), frei = Wf.offen(S, 'frei').map(g => 'frei:' + g);
      if (anlass === 'mini') {   // Evolutionen für bis zu zwei Zauber. Wer nur einen hat, kann stattdessen seine Waffe verbessern
        const l = S.zauber.filter(z => !z.evo); while (l.length > 2) l.splice(Math.floor(zahl(S) * l.length), 1); for (const z of l) aus.push('evo:' + z.id + ':a', 'evo:' + z.id + ':b');
        if (l.length) { if (l.length < 2) nimm(waffe.filter(k => Wf.GABEN[k.split(':')[1]].fuer).concat(waffe).slice(0, 3)); return aus; }
      }
      const platz = S.zauber.length < Zb.PLAETZE;
      nimm(waffe); nimm(zahl(S) < (platz ? 0.55 : 0.2) && neue.length ? neue : raenge.length ? raenge : neue);
      if (!S.zauber.length && !Object.keys(S.gaben).length) nimm(neue);   // erste Auswahl der Reise: zwei Zauber zum Einstieg
      else { const w = zahl(S); nimm(w < 0.65 ? frei : w < 0.85 ? [...neue, ...raenge] : waffe); }
      while (aus.length < 3 && nimm([...frei, ...neue, ...raenge, ...waffe]));
      for (let i = aus.length - 1; i > 0; i--) { const j = Math.floor(zahl(S) * (i + 1)); [aus[i], aus[j]] = [aus[j], aus[i]]; } return aus;
    },
    // Name, Text und Zeichen einer Karte. S: damit eine Verstärkung zur gewählten Evolution passt
    karte(k, S) {
      const [art, id, e] = k.split(':'), z = Zb.ZAUBER[id], g = Wf.GABEN[id];
      if (g) return { zeichen: id, art: art === 'frei' ? 'Für dich selbst' : g.fuer ? 'Nur ' + Wf.WAFFEN[g.fuer].name : 'Deine Waffe', name: g.name, text: g.text };
      if (art === 'neu') return { zeichen: id, art: 'Neuer Zauber', name: z.name, text: z.text };
      const da = S && S.zauber.find(q => q.id === id); if (art === 'rang') return { zeichen: id, art: 'Verstärkung', name: z.name, text: (da && da.evo && z.evo[da.evo].rang || z.rang) + '.' };
      return { zeichen: id, art: 'Evolution: ' + z.name, name: z.evo[e].name, text: z.evo[e].text };
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
