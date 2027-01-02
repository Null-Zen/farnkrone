// Der Prolog: Jost lernt kämpfen, der Abend geht schief, das Kalb wird gefunden. Dazu der Schild, den er hier bekommt
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../werkzeuge/regeln-laden');
const { Kampf, Level, Schwert, Geschichte: Ge, Prolog: Pg, KI, Raum } = G, STILL = { x: 0, y: 0 }, TE = Schwert.TECHNIK, hat = (l, a) => l.some(e => e.a === a);
// Spielt bis zu einer Stelle. jeder(S, Meldungen, Ort) nach jedem Schritt
function spielen(saat, { bis = () => false, jeder = () => {}, S = Ge.neu(saat), laenge = 60 * 400 } = {}) { for (let i = 0; i < laenge && !bis(S); i++) { if (S.phase === 'wechsel') { Kampf.wechseln(S); continue; } const ort = S.g.ort, e = KI.spieler.bewegung(S, 0.6), l = Kampf.schritt(S, e); jeder(S, l, ort); } return S; }
const laufen = (S, n, ein = STILL) => { const l = []; for (let i = 0; i < n && S.phase === 'lauf'; i++) l.push(...Kampf.schritt(S, { x: ein.x, y: ein.y })); return l; };
const geladen = S => { const r = G.Stand.lesen(G.Stand.schreiben(Object.assign(G.Stand.neu(1), { geschichte: S })), 1); assert.equal(r.meldung, null, `${S.g.ort}, Schritt ${S.szene.n}`); return r.stand.geschichte; };

test('Der Prolog läuft immer durch: vier Orte in der richtigen Folge, danach folgt Quendel', () => {
  for (let saat = 1; saat <= 8; saat++) {
    const orte = [], texte = [], arten = new Set(); const S = spielen(saat, { bis: S => S.g.ort === 'fuss', jeder: (S, l, ort) => { if (orte.at(-1) !== ort) orte.push(ort); for (const e of l) arten.add(e.a); const s = S.rede && S.rede.id; if (s && texte.at(-1) !== s) texte.push(s); } });
    assert.equal(S.g.ort, 'fuss', `Saat ${saat} bleibt in ${S.g.ort} hängen, Schritt ${S.szene.n}`); assert.deepEqual(orte, Pg.ORTE); assert.ok(S.zeit < 60 * 330, 'zu lang'); assert.ok(S.technik.ausholen); assert.notEqual(S.q.tut, 'fort'); assert.ok(S.g.ruhig.abend);
    const pflicht = ['morgens', 'stroh', 'hindurch', 'steh', 'gretes', 'schild', 'haelt', 'kratzer', 'los', 'horchtag', 'mutter', 'gans', 'feder', 'gefangen', 'hinlegen', 'herz', 'herz2', 'gehoert', 'saite', 'bebt', 'birke', 'woelfe', 'vorbei', 'bein', 'kalb', 'blass', 'auftrag', 'schal']; assert.deepEqual(texte.filter(t => pflicht.includes(t)), pflicht, `Saat ${saat}`);
    for (const a of ['gelernt', 'plumpst', 'feder', 'gefangen', 'glockeweit', 'herz', 'saite', 'bebt', 'heult', 'knarrt', 'stuerzt']) assert.ok(arten.has(a), a);
  }
});
test('Der Prolog lässt sich überall speichern, und wer nichts oder Unsinn tut, bleibt nirgends stecken', () => {
  let letzter = ''; const staende = []; spielen(3, { bis: S => S.g.ort === 'fuss', jeder: S => { const k = S.g.ort + S.szene.n; if (k !== letzter) { letzter = k; staende.push(JSON.stringify(geladen(S))); } } }); assert.ok(staende.length > 25, `${staende.length} Schritte`);
  for (const s of staende) {
    const ruht = JSON.parse(s); for (let i = 0; i < 1200; i++) { if (ruht.phase === 'wechsel') Kampf.wechseln(ruht); Kampf.schritt(ruht, STILL); }
    const wild = JSON.parse(s); let z = staende.indexOf(s) + 1, e = STILL; for (let i = 0; i < 1200; i++) { if (wild.phase === 'wechsel') Kampf.wechseln(wild); if (i % 20 === 0) { z = Math.imul(z, 1103515245) + 12345 & 0x7fffffff; const w = z / 0x7fffffff * 6.28; e = { x: Math.cos(w), y: Math.sin(w), sprint: z % 3 === 0 }; } Kampf.schritt(wild, e); if (e.sprint) e = { x: e.x, y: e.y }; }
    for (const T of [ruht, wild]) { const ab = T.g.ort, n = T.szene.n; spielen(0, { S: T, bis: S => S.g.ort === 'fuss' }); assert.equal(T.g.ort, 'fuss', `hängt nach ${ab} ${n}`); }
  }
});
test('Solange Jost etwas tun soll, steht unten, was', () => {
  const da = {}; spielen(4, { bis: S => S.g.ort === 'fuss', jeder: S => { const t = Pg.hinweis(Object.assign({}, S, { rede: null })); if (t) { (da[S.g.ort + S.szene.n] = da[S.g.ort + S.szene.n] || new Set()).add(t); assert.ok(t.length < 62, t); assert.match(t, /\.$/); } } });
  for (const k of ['farn2', 'farn3', 'farn4', 'farn7', 'schulterau2', 'schulterau4', 'wurzel1']) assert.ok(da[k], `${k}: kein Hinweis`);
});
test('Die Strohpuppe hält bis zum Wuchthieb, ohne Dash geht es nicht weiter', () => {
  const S = spielen(5, { bis: S => S.szene.n === 3 }), h = S.held, p = S.gegner[0]; S.rede = null; assert.ok(!S.technik.ausholen); for (let i = 0; i < 60 * 25; i++) { const d = Raum.abstand(h, p); Kampf.schritt(S, d > 1.3 ? { x: (p.x - h.x) / d, y: (p.y - h.y) / d } : STILL); } assert.equal(S.szene.n, 3); assert.equal(p.leben, p.voll);
});
test('Der Abend: Ohne Zutun kommen keine Wölfe, bevor die Birke liegt. Wer verliert, steht sofort wieder dort', () => {
  const S = spielen(6, { bis: S => S.g.ort === 'abend' }), h = S.held; let baum = 0; for (let i = 0; i < 60 * 40 && !S.gegner.length; i++) for (const e of Kampf.schritt(S, STILL)) if (e.a === 'stuerzt') baum = S.zeit; assert.ok(baum && S.gegner.length); assert.ok(S.gegner.every(e => e.art === 'wolf')); assert.ok(h.leben === h.voll, 'die Birke tut nicht weh'); assert.ok(!S.leute.some(p => p.wer !== 'dornfels') || S.leute.every(p => p.wer === 'dornfels' || p.flieht), 'die anderen laufen in die Häuser');
  for (let mal = 0; mal < 2; mal++) { S.held.leben = 1; S.held.schon = S.held.sicher = 0; S.schuesse.push({ x: S.held.x + 0.4, y: S.held.y, w: Math.PI / 2 + Math.PI, v: 0.1, t: 2, schaden: 50, art: 'bolzen', von: 'wolf' }); S.held.kraft = S.held.still = 0; for (let i = 0; i < 60 * 40 && S.phase === 'lauf'; i++) { S.held.leben = Math.min(S.held.leben, 1); Kampf.schritt(S, { x: 0.01, y: 0 }); } assert.equal(S.phase, 'wechsel'); geladen(S); Kampf.wechseln(S); assert.deepEqual([S.g.ort, S.held.leben, S.rede.id, Pg.birke(S), S.g.verloren], ['abend', S.held.voll, 'nochmal', 3, null]); geladen(S); for (let i = 0; i < 400 && !S.gegner.length; i++) Kampf.schritt(S, STILL); assert.ok(S.gegner.length, 'der Kampf beginnt ohne neue Szene'); }
  spielen(0, { S, bis: S => S.g.ort === 'fuss' }); assert.equal(S.g.ort, 'fuss');
});
test('Die Birke: erst steht ihr Stamm im Weg, dann liegt er quer, und niemand steckt darin fest', () => {
  for (let saat = 1; saat < 5; saat++) { const S = spielen(saat, { bis: S => S.g.ort === 'abend' && S.szene.n === 3 }), L = Level.von(S), b = L.objekte.find(o => o.art === 'altbirke'); Object.assign(S.held, { x: b.x - 1 - saat, y: b.y + (saat % 2 ? 0.1 : -0.1) }); laufen(S, 300); const o = L.objekte.find(o => o.art === 'birkenstamm'), x = S.held.x; assert.ok(!S.truemmer.includes(o.k) && S.truemmer.includes(b.k)); let weit = 0; for (const e of [{ x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 }]) { const c = JSON.parse(JSON.stringify(S)), y = c.held.y; laufen(c, 30, e); weit = Math.max(weit, Math.hypot(c.held.x - x, c.held.y - y)); } assert.ok(weit > 1, `Saat ${saat}: steckt fest`); }
});

// ---------- Der Schild ----------
// Jost steht mit vollem Ring auf einem leeren Platz und schaut nach rechts
function bereit({ waffe = 'schwert', kraft = 1 } = {}) { const S = Ge.neu(3); Ge.betreten(S, 'kamm', null); const L = Level.von(S), h = S.held; S.truemmer = L.objekte.map(o => o.k); S.urnen = []; S.faesser = []; S.atem = null; S.warten = 0.5; Object.assign(S.technik, { ausholen: true, waffe }); Object.assign(h, { x: L.raum.mx, y: L.raum.my, w: 0, kraft, still: 1, traegt: TE.haelt, cd: 9 }); return { S, L, h }; }
const wer = (p, art, w, d = 1) => Object.assign(Kampf.setzen(p.S, art, p.h.x + Math.cos(w) * d, p.h.y + Math.sin(w) * d, false), { zu: 'schlag', t: 9, w: w + Math.PI }), treffer = (p, e, schaden = 20) => { Kampf.WERK.heldTreffen(p.S, p.L, schaden, 'nah', e, 'probe'); return p.h.voll - p.h.leben; };
test('Der Schild hält einen Treffer von vorn, nicht von der Seite oder von hinten, und kostet den Ring', () => {
  for (const [w, halt] of [[0, true], [1.1, true], [-1.1, true], [1.35, false], [-1.35, false], [Math.PI, false]]) { const p = bereit(), weh = treffer(p, wer(p, 'strolch', w)); assert.equal(weh, halt ? 0 : 20, `Winkel ${w}`); assert.equal(p.h.kraft, halt ? 0 : 1); assert.equal(p.S.bilanz.treffer, halt ? 0 : 1); p.h.schon = p.h.sicher = 0; if (halt) assert.equal(treffer(p, p.S.gegner[0]), 20, 'der zweite geht durch'); }
  for (const [kraft, halt] of [[TE.mindest - 0.05, false], [TE.mindest + 0.01, true]]) { const p = bereit({ kraft }); assert.equal(treffer(p, wer(p, 'strolch', 0)), halt ? 0 : 20, `Ring ${kraft}`); }
  const lauf = bereit(); lauf.h.geht = true; assert.equal(treffer(lauf, wer(lauf, 'strolch', 0)), 20, 'im Laufen nicht');
});
test('Geschosse von vorn hält er auf, der Zweihänder schützt nicht, und die Reise kennt keinen Schild', () => {
  for (const [w, halt] of [[Math.PI, true], [0, false]]) { const p = bereit(), q = { x: p.h.x - Math.cos(w) * 0.3, y: p.h.y, w, v: 9, t: 2, schaden: 12, art: 'bolzen', von: 'wilderer' }; assert.equal(treffer(p, q, 12), halt ? 0 : 12); }
  const z = bereit({ waffe: 'zwei' }); assert.equal(treffer(z, wer(z, 'strolch', 0)), 20); const R = Kampf.neu(3), h = R.held; Object.assign(h, { kraft: 1, still: 1, w: 0, schon: 0, sicher: 0 }); const e = Kampf.setzen(R, 'strolch', h.x + 1, h.y, false); Kampf.WERK.heldTreffen(R, Level.von(R), 20, 'nah', e, 'probe'); assert.equal(h.voll - h.leben, 20);
});
test('Große drücken den Schild weg: Der halbe Schaden geht durch', () => { for (const art of ['zoellner', 'dornfels', 'hasso']) { const p = bereit(), e = wer(p, art, 0, 1.4); assert.equal(treffer(p, e, 30), 15, art); assert.equal(p.h.kraft, 0); assert.ok(p.h.wx < -3, 'er wird zurückgestoßen'); } });
test('Ein Wolf, der gegen den Schild springt, ist benommen, einer von hinten trifft', () => {
  for (const [w, halt] of [[0, true], [Math.PI, false]]) { const p = bereit(), e = wer(p, 'wolf', w, 2.2); Object.assign(e, { zu: 'sturm', t: 0.27, traf: 0, leben: 400, voll: 400 }); const l = laufen(p.S, 14); assert.equal(hat(l, 'geblockt'), halt); assert.equal(hat(l, 'verletzt'), !halt); assert.equal(e.zu === 'benommen', halt); assert.ok(l.filter(m => m.a === 'prall').length < 2); }
});
