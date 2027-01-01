// Bewegung, Sicht und Wegsuche zwischen runden Körpern.
(function (G) {
  'use strict';
  const { an, HOHES } = G.Level, RASTER = 2, GERADE = 5, SCHRAEG = 7;   // RASTER: Wegpunkte je Kachel
  // Die vier Nachbarn, dazu je der nächste im Uhrzeigersinn für die Schräge
  let kreuzB = 0, kreuz = null; const KREUZ = b => b === kreuzB ? kreuz : (kreuzB = b, kreuz = [[1, b], [b, -1], [-1, -b], [-b, 1]]);
  const winkel = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  // Zuletzt berechnete Wegkarten je Körpergröße. platz: wo der Körper hinpasst, w: Weg bis zum Ziel, GERADE je Wegpunkt, schräg SCHRAEG, -1 = kommt man nicht hin
  const karten = new Map();
  function platz(S, L, r) {
    const W = G.Wald, b = L.breit * RASTER, h = L.hoch * RASTER, p = new Uint8Array(b * h);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < b - 1; i++) p[j * b + i] = W.lesen(L, L.geh, (i + 0.5) / RASTER, (j + 0.5) / RASTER) >= r ? 1 : 0;
    const sperren = q => { const m = r + q.r, x = m + (q.laengs ? 0 : q.l), y = m + (q.laengs ? q.l : 0); for (let j = Math.max(0, Math.floor((q.y - y) * RASTER)); j < Math.min(h, (q.y + y) * RASTER); j++) for (let i = Math.max(0, Math.floor((q.x - x) * RASTER)); i < Math.min(b, (q.x + x) * RASTER); i++) if (W.naehe(q, (i + 0.5) / RASTER, (j + 0.5) / RASTER) < m) p[j * b + i] = 0; };
    for (const q of L.objekte) if (!S.truemmer.includes(q.k)) sperren(q); if (S.zu) for (const q of L.sperren[S.zu]) sperren(q); return p;
  }
  // Rechnet nur so weit, wie bisher gebraucht: bis der Weg von einem der Punkte in da fertig ist und was höchstens WEITER länger ist auch.
  // Gibt die Punkte mit fertigem Weg zurück. So hängt das Ergebnis nie davon ab, wer vorher gefragt hat
  const WEITER = 40;
  function wegkarte(S, L, ziel, r, da) {
    let k = karten.get(r); if (!k || k.L !== L || k.zu !== S.zu || k.kaputt !== S.truemmer.length) karten.set(r, k = { L, zu: S.zu, kaputt: S.truemmer.length, platz: platz(S, L, r), ziel: -1, w: new Int16Array(L.breit * L.hoch * RASTER * RASTER), stapel: Array.from({ length: 8 }, () => []), offen: 0, x: 0 });
    const b = L.breit * RASTER, h = L.hoch * RASTER, p = k.platz, w = k.w, zi = Math.floor(ziel.x * RASTER), zj = Math.floor(ziel.y * RASTER), z = zj * b + zi, setzen = (n, x) => { w[n] = x; k.stapel[x & 7].push(n); k.offen++; };
    if (k.ziel !== z) {
      k.ziel = z; w.fill(-1); for (const l of k.stapel) l.length = 0; k.offen = k.x = 0;
      // Steht das Ziel so eng, dass der Körper nicht hinpasst, geht es zu den nächsten Punkten, an denen er Platz hat
      for (let weit = 0; weit < 8 && !k.offen; weit++) for (let j = Math.max(0, zj - weit); j <= Math.min(h - 1, zj + weit); j++) for (let i = Math.max(0, zi - weit); i <= Math.min(b - 1, zi + weit); i++) if (Math.max(Math.abs(i - zi), Math.abs(j - zj)) === weit && p[j * b + i]) setzen(j * b + i, 0);
    }
    const kurz = () => { let m = 1e9; for (const n of da) if (w[n] >= 0 && w[n] < m) m = w[n]; return m; };
    // Immer die nächste Entfernung zuerst. Acht Stapel reichen, weil kein Schritt länger als sieben ist
    while (k.offen && k.x <= kurz() + WEITER) {
      const x = k.x, l = k.stapel[x & 7]; while (l.length) { const n = l.pop(); k.offen--; if (w[n] !== x) continue; for (const [a, c] of KREUZ(b)) { const m = n + a; if (!p[m]) continue; if (w[m] < 0 || w[m] > x + GERADE) setzen(m, x + GERADE); const q = m + c; if (p[n + c] && p[q] && (w[q] < 0 || w[q] > x + SCHRAEG)) setzen(q, x + SCHRAEG); } } k.x++;
    }
    const m = kurz() + WEITER; return { w, da: da.filter(n => w[n] >= 0 && w[n] <= m) };
  }
  // Runde Körper, geschlossene Dornen und der Rand des Begehbaren. Gibt den Körper zurück, den man berührt, RAND für alles andere, sonst -1
  const RAND = 1e9;
  const R = G.Raum = {
    winkel, abstand: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    // Verschiebt einen Kreis und schiebt ihn aus allem Festen heraus
    schieben(S, L, o, dx, dy, r) {
      const W = G.Wald, weg = q => { const x = q.l && !q.laengs ? Math.max(q.x - q.l, Math.min(q.x + q.l, o.x)) : q.x, y = q.l && q.laengs ? Math.max(q.y - q.l, Math.min(q.y + q.l, o.y)) : q.y, ax = o.x - x, ay = o.y - y, d = Math.hypot(ax, ay), m = r + q.r; if (d >= m) return false; if (d < 1e-6) o.y = y + m; else { o.x = x + ax / d * m; o.y = y + ay / d * m; } return true; };
      o.x = Math.max(0.3, Math.min(L.breit - 0.3, o.x + dx)); o.y = Math.max(0.3, Math.min(L.hoch - 0.3, o.y + dy)); let b = -1; for (let n = 0; n < 3; n++) {
        let ruhig = true; const l = L.nahe[Math.floor(o.y) * L.breit + Math.floor(o.x)]; if (l) for (const q of l) if (!(S.truemmer.length && S.truemmer.includes(q.k)) && weg(q)) { b = q.k; ruhig = false; }
        if (S.zu) for (const q of L.sperren[S.zu]) if (weg(q)) { b = b < 0 ? RAND : b; ruhig = false; }
        for (const q of S.faesser) if (q !== o && weg({ x: q.x, y: q.y, r: 0.34 })) { b = b < 0 ? RAND : b; ruhig = false; }
        const f = W.lesen(L, L.geh, o.x, o.y); if (f < r) { const e = 0.2, gx = W.lesen(L, L.geh, o.x + e, o.y) - W.lesen(L, L.geh, o.x - e, o.y), gy = W.lesen(L, L.geh, o.x, o.y + e) - W.lesen(L, L.geh, o.x, o.y - e), g = Math.hypot(gx, gy); if (g > 1e-4) { o.x += gx / g * (r - f); o.y += gy / g * (r - f); } if (r - f > 0.01) { b = b < 0 ? RAND : b; ruhig = false; } }
        if (ruhig) break;
      }
      return b;
    },
    // Wie weit reicht der Blick von (x, y) in Richtung w, höchstens l?
    strecke(S, L, x, y, w, l) { const c = Math.cos(w), s = Math.sin(w); for (let d = 0; d < l; d += 0.2) if (an(S, L, x + c * d, y + s * d) === HOHES) return d; return l; },
    sieht(S, L, a, b) { const d = R.abstand(a, b); return R.strecke(S, L, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d; },
    // Freie Bahn für einen Kreis, auch an Niedrigem vorbei. Woran er schon anliegt, das stört nicht, solange er sich davon entfernt.
    // locker: Zwischenpunkte dürfen knapp hinter Rundem liegen, dort gleitet man entlang. In eine Engstelle am Rand passt niemand hinein
    bahn(S, L, a, b, r, locker) {
      const W = G.Wald, n = Math.ceil(R.abstand(a, b) / 0.25), g0 = W.lesen(L, L.geh, a.x, a.y), eng = locker ? r - 0.14 : r, rand = locker ? r - 0.04 : r; let x, y; const stoesst = q => { const d = W.naehe(q, x, y); return d < q.r + eng && d < W.naehe(q, a.x, a.y); };
      for (let i = 1; i <= n; i++) {
        x = a.x + (b.x - a.x) * i / n; y = a.y + (b.y - a.y) * i / n; const g = W.lesen(L, L.geh, x, y); if (g < rand && g < g0) return false;
        const l = L.nahe[Math.floor(y) * L.breit + Math.floor(x)]; if (l) for (const q of l) if (stoesst(q) && !S.truemmer.includes(q.k)) return false; if (S.zu) for (const q of L.sperren[S.zu]) if (stoesst(q)) return false;
      }
      return true;
    },
    // Richtung zum Ziel: geradeaus, sonst um Hindernisse herum. Vom günstigsten Wegpunkt in freier Bahn geht es zu dem fernsten, zu dem sie noch frei ist.
    richtung(S, L, a, ziel, r) {
      const zu = p => Math.atan2(p.y - a.y, p.x - a.x); if (R.bahn(S, L, a, ziel, r)) return zu(ziel);
      const b = L.breit * RASTER, h = L.hoch * RASTER, i = Math.floor(a.x * RASTER), j = Math.floor(a.y * RASTER), punkt = n => ({ x: (n % b + 0.5) / RASTER, y: (Math.floor(n / b) + 0.5) / RASTER }), offen = p => R.bahn(S, L, a, p, r, true), um = [];
      for (let y = Math.max(0, j - 2); y <= Math.min(h - 1, j + 2); y++) for (let x = Math.max(0, i - 2); x <= Math.min(b - 1, i + 2); x++) um.push(y * b + x);
      const { w, da } = wegkarte(S, L, ziel, r > 0.45 ? r : r > 0.35 ? 0.42 : 0.38, um); if (!da.length) return zu(ziel);
      const nah = da.map(n => [w[n] + GERADE * RASTER * R.abstand(a, punkt(n)), n]).sort((p, q) => p[0] - q[0] || p[1] - q[1]), l = [(nah.find(q => offen(punkt(q[1]))) || nah[0])[1]];
      for (let n = l[0]; l.length < 10 && w[n] > 0;) { let t = -1; for (const [p, q] of KREUZ(b)) { if (w[n + p] >= 0 && w[n + q] >= 0 && w[n + p + q] >= 0 && w[n + p + q] === w[n] - SCHRAEG) { t = n + p + q; break; } if (t < 0 && w[n + p] >= 0 && w[n + p] === w[n] - GERADE) t = n + p; } if (t < 0) break; l.push(n = t); }
      for (const k of [9, 6, 4, 2, 1]) if (k < l.length) { const p = punkt(l[k]); if (offen(p)) return zu(p); }
      const p = punkt(l[0]); return R.abstand(a, p) > 0.08 || l.length < 2 ? zu(p) : zu(punkt(l[1]));
    }
  };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
