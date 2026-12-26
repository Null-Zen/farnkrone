// Bedienung: Der erste Finger bewegt, egal wo er aufsetzt. Jedes weitere Antippen ist ein Dash.
(function (G) {
  'use strict';
  const TOT = 7, WEIT = 46;   // Punkte: so weit muss gezogen werden, ab hier wandert der Mittelpunkt mit
  let lauf = null, dash = false; const da = new Set();
  G.Finger = {
    einrichten(el, beruehrt) {
      el.addEventListener('pointerdown', e => { e.preventDefault(); beruehrt(); da.add(e.pointerId); if (!lauf) lauf = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; else if (e.pointerId !== lauf.id) dash = true; });
      el.addEventListener('pointermove', e => { if (!lauf || e.pointerId !== lauf.id) return; lauf.x = e.clientX; lauf.y = e.clientY; const dx = lauf.x - lauf.x0, dy = lauf.y - lauf.y0, d = Math.hypot(dx, dy); if (d > WEIT) { lauf.x0 = lauf.x - dx / d * WEIT; lauf.y0 = lauf.y - dy / d * WEIT; } });
      // Liegt beim Loslassen des Lauffingers noch ein anderer auf, übernimmt dieser die Bewegung nicht
      const weg = e => { da.delete(e.pointerId); if (lauf && e.pointerId === lauf.id) lauf = null; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, weg);
    },
    // Eingabe für den nächsten Schritt
    lesen() { const d = dash; dash = false; if (!lauf) return { x: 0, y: 0, sprint: d }; const x = lauf.x - lauf.x0, y = lauf.y - lauf.y0; return Math.hypot(x, y) < TOT ? { x: 0, y: 0, sprint: d } : { x, y, sprint: d }; },
    loslassen() { lauf = null; dash = false; da.clear(); }, liegt: () => da.size
  };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
