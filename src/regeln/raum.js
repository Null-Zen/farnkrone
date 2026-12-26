// Bewegung und Sicht auf dem Kachelfeld.
(function (G) {
  'use strict';
  const { zelle, HOHES } = G.Level;
  const winkel = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const felder = {};   // zuletzt berechnete Wegkarten, je eine für schmale und breite Körper
  // Abstand jeder Kachel zum Ziel. Breite Körper brauchen zwei freie Kacheln nebeneinander, sonst bleiben sie in Lücken hängen
  function wegkarte(S, L, zi, zj, breit) {
    const k = [L.saat, L.nacht, zi, zj, S.zu, S.truemmer.length].join(), da = felder[breit]; if (da && da.k === k) return da.w;
    const frei = (i, j) => !zelle(S, L, i, j), platz = (i, j) => frei(i, j) && (!breit || [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([a, b]) => frei(i + a, j + b) && frei(i + a + 1, j + b) && frei(i + a, j + b + 1) && frei(i + a + 1, j + b + 1)));
    const w = new Int16Array(L.breit * L.hoch).fill(-1), q = [zj * L.breit + zi]; w[q[0]] = 0;
    for (let n = 0; n < q.length; n++) { const p = q[n], i = p % L.breit, j = (p / L.breit) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = (j + dj) * L.breit + i + di; if (i + di < 0 || i + di >= L.breit || j + dj < 0 || j + dj >= L.hoch || w[t] >= 0 || !platz(i + di, j + dj)) continue; w[t] = w[p] + 1; q.push(t); } }
    felder[breit] = { k, w }; return w;
  }
  const R = G.Raum = {
    winkel, abstand: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    // Verschiebt einen Kreis und schiebt ihn aus allem Festen heraus. Gibt die berührte Zelle zurück oder -1.
    schieben(S, L, o, dx, dy, r) {
      o.x += dx; o.y += dy; let beruehrt = -1;
      for (let n = 0; n < 2; n++) for (let j = Math.floor(o.y - r); j <= Math.floor(o.y + r); j++) for (let i = Math.floor(o.x - r); i <= Math.floor(o.x + r); i++) {
        if (!zelle(S, L, i, j)) continue;
        const nx = Math.max(i, Math.min(o.x, i + 1)), ny = Math.max(j, Math.min(o.y, j + 1)); let ax = o.x - nx, ay = o.y - ny; const d = Math.hypot(ax, ay);
        if (d >= r) continue; beruehrt = j * L.breit + i;
        if (d > 1e-6) { o.x = nx + ax / d * r; o.y = ny + ay / d * r; }
        else { const w = [o.x - i, i + 1 - o.x, o.y - j, j + 1 - o.y], k = w.indexOf(Math.min(...w)); if (k === 0) o.x = i - r; else if (k === 1) o.x = i + 1 + r; else if (k === 2) o.y = j - r; else o.y = j + 1 + r; }
      }
      return beruehrt;
    },
    // Wie weit reicht der Blick von (x, y) in Richtung w, höchstens l?
    strecke(S, L, x, y, w, l) { const c = Math.cos(w), s = Math.sin(w); for (let d = 0; d < l; d += 0.2) if (zelle(S, L, Math.floor(x + c * d), Math.floor(y + s * d)) === HOHES) return d; return l; },
    sieht(S, L, a, b) { const d = R.abstand(a, b); return R.strecke(S, L, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d; },
    // Freie Bahn für einen Kreis, auch an Niedrigem vorbei
    bahn(S, L, a, b, r) { const d = R.abstand(a, b), n = Math.ceil(d / 0.35), qx = -(b.y - a.y) / (d || 1) * r, qy = (b.x - a.x) / (d || 1) * r; for (let i = 1; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; if (zelle(S, L, Math.floor(x + qx), Math.floor(y + qy)) || zelle(S, L, Math.floor(x - qx), Math.floor(y - qy))) return false; } return true; },
    // Richtung zum Ziel: geradeaus, sonst um Hindernisse herum
    richtung(S, L, a, ziel, r) {
      if (R.bahn(S, L, a, ziel, r)) return Math.atan2(ziel.y - a.y, ziel.x - a.x);
      const w = wegkarte(S, L, Math.floor(ziel.x), Math.floor(ziel.y), r > 0.5);
      const i = Math.floor(a.x), j = Math.floor(a.y); let best = null, m = 1e9;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const n = i + di, t = j + dj; if (n < 0 || t < 0 || n >= L.breit || t >= L.hoch) continue; const v = w[t * L.breit + n]; if (v < 0) continue; if (di && dj && (zelle(S, L, n, j) || zelle(S, L, i, t))) continue; const e = v + (di && dj ? 0.4 : 0); if (e < m) { m = e; best = [n + 0.5, t + 0.5]; } }
      return best ? Math.atan2(best[1] - a.y, best[0] - a.x) : Math.atan2(ziel.y - a.y, ziel.x - a.x);
    }
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
