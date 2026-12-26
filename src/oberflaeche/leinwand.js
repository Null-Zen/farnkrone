// Zeichnet mit WebGL in niedriger Auflösung: erst Szene und Licht getrennt, dann beides zusammen, auf die Palette gerundet.
// Das kleine Bild wird vom Browser in ganzen Stufen vergrößert, dadurch bleiben die Pixel scharf.
(function (G) {
  'use strict';
  const K = 28, WERTE = 12, HOECHST = 6000, R = G.Raum, Lv = G.Level;
  let c = null, gl = null, B = null, BB = 1, BH = 1, tex = null, prog = null, fertigP = null, W = 0, H = 0, faktor = 1, ziele = null, fern = false, bereit = false, puffer = null, ecken = null, kx = 0, ky = 0;
  const kam = { x: 0, y: 0, da: false };
  const stapel = () => ({ d: new Float32Array(HOECHST * 4 * WERTE), n: 0 }), bild = stapel(), licht = stapel(); let ziel = bild;

  // m: 0 Bild, 1 Umriss in Farbe, 2 Fläche, 3 Lichtschein, 4 Kreis, 5 Bogen, 6 Hiebspur
  const VS = `#version 300 es
in vec2 p;in vec2 u;in vec4 f;in vec4 m;uniform vec2 g;out vec2 vu;out vec4 vf;flat out vec4 vm;
void main(){vu=u;vf=f;vm=m;gl_Position=vec4(p.x/g.x*2.-1.,1.-p.y/g.y*2.,0.,1.);}`;
  const FS = `#version 300 es
precision mediump float;uniform sampler2D t;in vec2 vu;in vec4 vf;flat in vec4 vm;out vec4 o;
void main(){int m=int(vm.x+.5);
if(m<2){vec4 c=texture(t,vu);if(c.a<.5)discard;o=vec4((m==0?c.rgb*vf.rgb:vf.rgb)*vf.a,vf.a);return;}
if(m==2){o=vec4(vf.rgb*vf.a,vf.a);return;}
float d=length(vu);if(d>1.)discard;
if(m==3){float k=1.-d;o=vec4(vf.rgb*vf.a*k*k*(3.-2.*k),0.);return;}
float w=1.;if(m>4){float a=atan(vu.y,vu.x)-vm.w;a=abs(mod(a+3.14159,6.28318)-3.14159);if(a>vm.z)discard;w=a/vm.z;}
if(m==6){float i=.62+.38*w;if(d<i)discard;o=vec4(vf.rgb*vf.a,vf.a);return;}
float r=d>vm.z&&m==4||m==5&&(d>.95||w>.95)?1.:d<vm.y?.62:.28;o=vec4(vf.rgb*vf.a*r,vf.a*r);}`;
  const FV = `#version 300 es
in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const FF = `#version 300 es
precision highp float;uniform sampler2D a;uniform sampler2D b;uniform sampler2D l;uniform vec2 g;uniform vec4 z;in vec2 u;out vec4 o;
void main(){ivec2 q=ivec2(gl_FragCoord.xy);vec3 h=texture(b,u).rgb*2.;h=min(h,1.)+max(h-1.,0.)*.4;vec3 c=texelFetch(a,q,0).rgb*h;
vec2 e=(u-.5)*vec2(1.15,1.3);c*=1.-smoothstep(.32,.95,length(e))*.75;c=mix(c,z.rgb,z.a);
int x=q.x&3,y=q.y&3,s=((x^y)&1)*8+(y&1)*4+(((x^y)>>1)&1)*2+((y>>1)&1);c+=(float(s)/16.-.47)*.045;
ivec3 k=ivec3(clamp(c,0.,1.)*63.+.5);o=vec4(texelFetch(l,ivec2(k.r+(k.b&7)*64,k.g+(k.b>>3)*64),0).rgb,1.);}`;

  function programm(v, f) { const p = gl.createProgram(); for (const [a, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(a); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'u'); gl.bindAttribLocation(p, 2, 'f'); gl.bindAttribLocation(p, 3, 'm'); gl.linkProgram(p); return p; }
  function textur(filter) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
  let tabelle = null;
  function farbtabelle() {   // zu jeder von 64³ Farben die nächste der Palette
    if (tabelle) return tabelle; const pal = G.Palette.map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16))), d = new Uint8Array(512 * 512 * 4);
    for (let b = 0; b < 64; b++) for (let g = 0; g < 64; g++) for (let r = 0; r < 64; r++) { let m = 1e9, w = 0; for (let i = 0; i < pal.length; i++) { const p = pal[i], dr = r * 4.048 - p[0], dg = g * 4.048 - p[1], db = b * 4.048 - p[2], e = dr * dr * 0.9 + dg * dg * 1.4 + db * db * 0.8; if (e < m) { m = e; w = i; } } const o = ((g + (b >> 3) * 64) * 512 + r + (b & 7) * 64) * 4; d[o] = pal[w][0]; d[o + 1] = pal[w][1]; d[o + 2] = pal[w][2]; d[o + 3] = 255; }
    return (tabelle = d);
  }
  let bogen = null, tabTex = null;
  function einrichten() {
    prog = programm(VS, FS); fertigP = programm(FV, FF);
    tex = textur(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bogen);
    tabTex = textur(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, farbtabelle());
    puffer = gl.createBuffer(); const idx = new Uint16Array(HOECHST * 6); for (let i = 0; i < HOECHST; i++) idx.set([0, 1, 2, 2, 1, 3].map(q => q + i * 4), i * 6);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    ecken = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ecken); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    ziele = null; W = 0; groesse();
  }
  async function laden(canvas, adresse, daten) {
    c = canvas; B = daten.bilder; BB = daten.breit; BH = daten.hoch; bogen = new Image(); bogen.src = adresse; await bogen.decode();
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) throw new Error('WebGL fehlt');
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); bereit = false; }); c.addEventListener('webglcontextrestored', () => { einrichten(); bereit = true; if (G.App) G.App.neuMalen(); });
    einrichten(); bereit = true;
  }
  // Ganze Vergrößerungsstufe, sodass rund 310 Bildpunkte Höhe bleiben. Beim Wächter eine Stufe weiter weg.
  function groesse() {
    if (!gl) return; const d = window.devicePixelRatio || 1, b = window.innerWidth * d, h = window.innerHeight * d; let k = Math.max(1, Math.round(h / 310)); if (fern && k > 2) k--;
    const w2 = Math.ceil(b / k / 2) * 2, h2 = Math.ceil(h / k / 2) * 2; c.style.width = w2 * k / d + 'px'; c.style.height = h2 * k / d + 'px'; if (w2 === W && h2 === H) return; W = c.width = w2; H = c.height = h2; faktor = k;
    if (ziele) for (const z of ziele) { gl.deleteTexture(z.t); gl.deleteFramebuffer(z.f); }
    ziele = [[W, H, gl.NEAREST], [W / 2, H / 2, gl.LINEAR]].map(([x, y, f]) => { const t = textur(f), fb = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, x, y, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f: fb, b: x, h: y }; });
  }

  // ---------- Bausteine ----------
  const farben = {}, F = h => farben[h] || (farben[h] = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255));
  function viereck(q, u, f, a, m = 0, x = 0, y = 0, z = 0) { if (ziel.n >= HOECHST) return; const d = ziel.d; let o = ziel.n++ * 4 * WERTE; for (let i = 0; i < 4; i++) { d[o++] = q[i * 2]; d[o++] = q[i * 2 + 1]; d[o++] = u[i * 2]; d[o++] = u[i * 2 + 1]; d[o++] = f[0]; d[o++] = f[1]; d[o++] = f[2]; d[o++] = a; d[o++] = m; d[o++] = x; d[o++] = y; d[o++] = z; } }
  const WEISS = [1, 1, 1];
  // Zeichnet ein Bild mit dem Fußpunkt auf (x, y) in Kacheln. teil: sichtbarer Anteil von oben
  function setze(n, x, y, { f = WEISS, a = 1, m = 0, hoch = 0, teil = 1, gross = 1 } = {}) { const s = B[n]; if (!s) return; const h = Math.round(s[3] * teil), px = Math.round(x * K) - kx - s[4] * gross, py = Math.round(y * K) - ky - s[5] * gross - Math.round(hoch * K) + (s[3] - h); if (px > W || py > H || px + s[2] * gross < 0 || py + h * gross < 0) return; const u0 = s[0] / BB, u1 = (s[0] + s[2]) / BB, v0 = s[1] / BH, v1 = (s[1] + h) / BH, w = s[2] * gross, t = h * gross; viereck([px, py, px + w, py, px, py + t, px + w, py + t], [u0, v0, u1, v0, u0, v1, u1, v1], f, a, m); }
  // Langer Schatten: das Bild als dunkle Fläche, nach rechts hinten umgelegt
  function schatten(n, x, y, a = 0.34) { const s = B[n]; if (!s) return; const px = Math.round(x * K) - kx, py = Math.round(y * K) - ky, l = px - s[4], r = l + s[2], o = -s[5], u = s[3] - s[5], sx = 0.75, sy = 0.36; if (r < -40 || l > W + 40 || py < -40 || py > H + 60) return; const u0 = s[0] / BB, u1 = (s[0] + s[2]) / BB, v0 = s[1] / BH, v1 = (s[1] + s[3]) / BH; viereck([l - o * sx, py + o * sy, r - o * sx, py + o * sy, l - u * sx, py + u * sy, r - u * sx, py + u * sy], [u0, v0, u1, v0, u0, v1, u1, v1], [0.05, 0.043, 0.118], a, 1); }
  const E = [-1, -1, 1, -1, -1, 1, 1, 1];
  function rund(x, y, r, f, a, m, p = 0, q = 0, w = 0) { const px = x * K - kx, py = y * K - ky, d = r * K; if (px + d < 0 || py + d < 0 || px - d > W || py - d > H) return; viereck([px - d, py - d, px + d, py - d, px - d, py + d, px + d, py + d], E, f, a, m, p, q, w); }
  function balken(x, y, w, l, b, f, a) { const px = x * K - kx, py = y * K - ky, cx = Math.cos(w), sy = Math.sin(w), lx = cx * l * K, ly = sy * l * K, bx = -sy * b * K / 2, by = cx * b * K / 2; viereck([px + bx, py + by, px + lx + bx, py + ly + by, px - bx, py - by, px + lx - bx, py + ly - by], E, f, a, 2); }
  const flaeche = (px, py, b, h, f, a = 1) => viereck([px, py, px + b, py, px, py + h, px + b, py + h], E, f, a, 2);
  function schein(x, y, r, f, a) { const z = ziel; ziel = licht; rund(x, y, r, f, a, 3); ziel = z; }

  // ---------- Friedhof ----------
  const plaene = new WeakMap(), wuerfel = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function plan(L) {
    let p = plaene.get(L); if (p) return p; const gruft = L.nacht === 'gruft'; p = { boden: [], wand: [], deko: [], pfad: [] }; const da = (i, j) => i >= 0 && j >= 0 && i < L.breit && j < L.hoch && L.boden[j * L.breit + i] === 1;
    for (let j = -10; j < L.hoch + 10; j++) for (let i = -14; i < L.breit + 14; i++) {
      const z = wuerfel(i, j, L.saat); if (da(i, j)) { p.boden.push([i, j, (gruft ? 'gruft' : 'boden') + (z < 0.86 ? Math.floor(z / 0.86 * 5) : 5 + Math.floor((z - 0.86) / 0.14 * 3))]); continue; }
      p.boden.push([i, j, (gruft ? 'fels' : 'gras') + (z < 0.5 ? 0 : Math.floor((z - 0.5) * 8))]);
      let vorn = da(i, j + 1) || da(i + 1, j + 1) && !da(i + 1, j) || da(i - 1, j + 1) && !da(i - 1, j), rand = false; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) rand = rand || da(i + u, j + v);
      if (rand) { const y = wuerfel(i, j, 5); p.wand.push([i, j, vorn ? (i % 6 === 2 ? 'pfeiler' : i % 6 === 5 && y < 0.55 ? 'banner' : 'mauer' + Math.floor(y * 4)) : 'brueste']); continue; }
      if (gruft) continue; let nah = false; for (let v = -1; v < 5 && !nah; v++) for (let u = -2; u < 3; u++) if (da(i + u, j + v)) { nah = true; break; }
      if (!nah && z < 0.1) p.deko.push([i + 0.5, j + 0.5, z < 0.035 ? 'baum' : z < 0.07 ? 'grab' : 'kreuz']);
    }
    // Pfad: breit von Platz zu Platz, mit Lücken. Zur Truhe schmaler, daneben Knochen und abgebrannte Kerzen
    Lv.pfad(L).forEach((q, i) => {
      const z = wuerfel(i, 3, L.saat), y = wuerfel(i, 7, L.saat), v = Math.floor(z * 4), wo = gruft ? 'gruft' : 'feld'; if (y > 0.12) p.pfad.push([q.x + (z - 0.5) * 0.3, q.y + (y - 0.5) * 0.3, (q.neben ? 'spur' : 'pfad') + wo + v]);
      if (!q.neben || i % 3) return; const s = i % 2 ? 0.75 : -0.75, x = q.x - Math.sin(q.w) * s, b = q.y + Math.cos(q.w) * s; if (da(Math.floor(x), Math.floor(b)) && !L.fest[Math.floor(b) * L.breit + Math.floor(x)]) p.pfad.push([x, b, y < 0.4 ? 'gebein' : 'stummel' + (z < 0.5 ? 0 : 1)]);
    });
    plaene.set(L, p); return p;
  }

  // ---------- Figuren ----------
  const richtung = w => ((Math.round(w / (Math.PI / 4)) % 8) + 8) % 8;
  // Bild des Schlags. Der Hammer liegt genau dann am Boden, wenn er trifft
  function hiebBild(S) { const A = G.Waffen.WAFFEN[S.waffe], t = A.dauer - S.held.hieb; if (S.waffe !== 'hammer') return Math.max(0, Math.min(4, Math.floor(t / A.dauer * 5))); return t < A.holt - 0.06 ? t < A.holt * 0.4 ? 0 : 1 : t < A.holt ? 2 : t < A.holt + 0.22 ? 3 : 4; }
  function heldBild(S, ende) {
    const h = S.held, n = S.waffe === 'hammer' ? 'hammer' : 'paladin'; if (ende != null && !S.ergebnis.sieg) return `${n}_tot${Math.min(2, Math.floor(ende * 7))}_0`; if (h.sprint > 0) return `${n}_stoss0_${richtung(h.sprintw)}`;
    if (h.hieb > 0) return `${n}_${h.geht ? 'hieblauf' : 'hieb'}${hiebBild(S)}_${richtung(h.hiebw)}`; if (h.geht) return `${n}_lauf${Math.floor(S.zeit / 5.5) % 6}_${richtung(h.w)}`; return `${n}_steht${Math.floor(S.zeit / 34) % 2}_${richtung(h.w)}`;
  }
  const HALTUNG = { waechter: { holt: 'holt', schlag: 'schlag', duckt: 'duckt', sturm: 'duckt', wurf: 'wurf', benommen: 'benommen', erwacht: 'benommen' }, ritter: { holt: 'holt', schlag: 'schlag', duckt: 'holt', sturm: 'schlag' }, schuetze: { holt: 'zielt' }, klinge: { holt: 'holt', schlag: 'schlag' }, schild: { holt: 'holt', schlag: 'schlag' } };
  function gegnerBild(S, e) { if (e.liegt) return `${e.art}_tot${e.bann > 0.14 ? 1 : 0}_0`; const z = HALTUNG[e.art][e.zu], r = richtung(e.w); if (z) return `${e.art}_${z}0_${r}`; return `${e.art}_lauf${e.geht ? Math.floor((S.zeit + e.nr * 7) / (e.art === 'waechter' ? 11 : 8)) % 4 : 0}_${r}`; }

  // S: Zustand, ort(e): zwischengerechnete Stelle, w: Wirkungen, zeit in Sekunden
  function malen(S, ort, w, zeit) {
    if (!bereit) return; const L = Lv.von(S), p = plan(L), h = ort(S.held), h2 = S.held;
    const boss = S.gegner.find(e => e.art === 'waechter'), r = boss && Lv.raum(L, 'boss'), fernNeu = !!r; if (fernNeu !== fern) { fern = fernNeu; groesse(); }
    let zx = h.x + Math.cos(h2.w) * (h2.geht ? 0.7 : 0), zy = h.y - 0.5; if (r) { zx = zx * 0.6 + (r.x + r.b / 2) * 0.4; zy = zy * 0.35 + (r.y + r.h / 2 - 0.5) * 0.65; }
    const nah = Math.hypot(zx - kam.x, zy - kam.y); if (!kam.da || nah > 14) { kam.x = zx; kam.y = zy; kam.da = true; } else { const v = 1 - Math.pow(0.002, w.dt); kam.x += (zx - kam.x) * v; kam.y += (zy - kam.y) * v; }
    const st = w.stoss > 0 ? w.stoss : 0; kx = Math.round(kam.x * K - W / 2 + Math.sin(zeit * 71) * st * 5); ky = Math.round(kam.y * K - H / 2 + Math.cos(zeit * 83) * st * 5);
    bild.n = licht.n = 0; ziel = bild; const x0 = kx / K - 1, x1 = (kx + W) / K, y0 = ky / K - 1, y1 = (ky + H) / K, drin = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m + 2;
    for (const [i, j, n] of p.boden) if (i > x0 && i < x1 && j > y0 && j < y1) setze(n, i, j);
    for (const [x, y, n] of p.pfad) if (drin(x, y, 1)) setze(n, x, y);
    for (const o of L.objekte) if (o.flach && drin(o.x, o.y, 1)) setze(o.art, o.x + 0.5, o.y + 0.5);
    for (const f of w.flecken) if (drin(f.x, f.y, 2)) setze(f.n, f.x, f.y, { f: [0.8, 0.8, 0.8] });
    // Geweihter Boden, Ankündigungen und Steinschlag liegen auf dem Boden und leuchten
    const GOLD = F('ffd060'), ROT = F('e85a50'), GRUEN = F('6bf0c8');
    for (const f of S.felder) { const a = Math.min(1, f.t * 2, (f.dauer - f.t) * 5 + 0.2), farbe = f.heilt ? GRUEN : GOLD; rund(f.x, f.y, f.r, farbe, 0.5 * a, 4, 0, 0.95); rund(f.x, f.y, f.r * 0.62, farbe, 0.4 * a, 4, 0, 0.93); for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4 + zeit * 0.4; balken(f.x + Math.cos(q) * f.r * 0.66, f.y + Math.sin(q) * f.r * 0.66, q, f.r * 0.26, 0.09, farbe, 0.6 * a); } balken(f.x, f.y - f.r * 0.4, Math.PI / 2, f.r * 0.85, 0.14, farbe, 0.7 * a); balken(f.x - f.r * 0.27, f.y - f.r * 0.12, 0, f.r * 0.54, 0.14, farbe, 0.7 * a); schein(f.x, f.y, f.r * 1.5, farbe, 0.36 * a); }
    for (const m of S.marken) {
      const e = S.gegner.find(q => q.nr === m.von), o = e ? ort(e) : m, v = Math.min(1, m.t / m.dauer), blinkt = m.dauer - m.t < 0.14 ? 1 : 0.8;
      if (m.art === 'kreis') { rund(m.x, m.y, m.r, ROT, blinkt, 4, v, 0.95); schein(m.x, m.y, m.r * 1.3, ROT, 0.4); }
      if (m.art === 'bogen') { rund(o.x, o.y, m.r, ROT, blinkt, 5, v, m.halb, m.w); schein(o.x + Math.cos(m.w) * m.r * 0.5, o.y + Math.sin(m.w) * m.r * 0.5, m.r, ROT, 0.32); }
      if (m.art === 'linie') { if (m.flaeche) { balken(o.x, o.y, m.w, m.l, m.breit, ROT, 0.24); balken(o.x, o.y, m.w, m.l * v, m.breit, ROT, 0.3 * blinkt); for (const s of [-1, 1]) balken(o.x - Math.sin(m.w) * m.breit / 2 * s, o.y + Math.cos(m.w) * m.breit / 2 * s, m.w, m.l, 0.08, ROT, 0.9); } else { const fest = m.dauer - m.t < 0.45; balken(o.x, o.y, m.w, m.l, fest ? 0.14 : 0.06, fest ? F('f58a5c') : ROT, fest ? 0.95 : 0.6); } for (let q = 1; q < m.l; q += 2) schein(o.x + Math.cos(m.w) * q, o.y + Math.sin(m.w) * q, 1.2 + m.breit, ROT, 0.22); }
    }
    for (const s of S.steine) { const v = 1 - s.t / s.dauer; rund(s.x, s.y, s.r, ROT, 0.85, 4, v, 0.9); schein(s.x, s.y, s.r * 1.4, ROT, 0.32); }
    for (const q of w.ringe) { const v = q.t / q.dauer; rund(q.x, q.y, Math.max(0.1, q.r * (q.innen ? 1 : 0.3 + 0.7 * v)), F(q.f), (1 - v) * 0.9, 4, 0, 0.86); schein(q.x, q.y, q.r * 1.4, F(q.f), 0.6 * (1 - v)); }
    // Beben: Risse, die als Pfeilspitzen nach vorn laufen
    for (const q of w.strahlen) if (q.riss) { const v = q.t / 0.3, c = Math.cos(q.w), s = Math.sin(q.w); for (let k = 0.4; k < Math.min(q.l, v * 3 * q.l); k += 0.55) for (const z of [-1, 1]) balken(q.x + c * (k + 0.35), q.y + s * (k + 0.35), q.w + z * 2.35, q.breit * 0.62, 0.13, F('c5d0ea'), (1 - v) * (0.5 + 0.5 * k / q.l)); schein(q.x + c * q.l * v, q.y + s * q.l * v, 1.6, F('c5d0ea'), 0.4 * (1 - v)); }
    // Der Hammer zeigt beim Ausholen, wo er einschlägt
    if (S.waffe === 'hammer' && h2.hieb > 0 && !h2.traf) { const A = G.Waffen.WAFFEN.hammer, v = Math.min(1, (A.dauer - h2.hieb) / A.holt), f = h2.vergeltung || h2.anlauf ? GOLD : F('c5d0ea'); rund(h.x + Math.cos(h2.hiebw) * h2.hiebd, h.y + Math.sin(h2.hiebw) * h2.hiebd, A.radius, f, 0.25 + 0.35 * v, 4, 0, 0.93); }
    // Schutzaura: heller Ring, wenn sie bereit ist
    const au = S.zauber.find(z => z.id === 'aura'); if (au && S.phase !== 'ende') { const v = G.Zauber.werte(au), an = au.cd <= 0; rund(h.x, h.y, 0.85, GRUEN, an ? 0.75 : 0.25, 4, 0, an ? 0.86 : 0.93); if (an) schein(h.x, h.y, 1.8, GRUEN, 0.22); }
    // Was steht, wird von hinten nach vorn gezeichnet
    const liste = [];
    for (const [i, j, n] of p.wand) if (drin(i, j, 2)) liste.push({ y: j + 1 - (n === 'brueste' ? 0.6 : 0), z: () => setze(n, i + 0.5, j + 1) });
    for (const [x, y, n] of p.deko) if (drin(x, y, 3)) { schatten(n, x, y); liste.push({ y, z: () => setze(n, x, y, { f: [0.8, 0.8, 0.9] }) }); }
    if (S.zu) for (const k of L.tore[S.zu]) { const x = k % L.breit + 0.5, y = Math.floor(k / L.breit) + 0.9; liste.push({ y, z: () => setze('gitter', x, y) }); }
    for (const o of L.objekte) {
      if (o.flach || !drin(o.x, o.y, 3)) continue; const x = o.x + (o.art === 'sarg' ? 1 : 0.5), y = o.y + 0.5;
      if (S.truemmer.includes(o.y * L.breit + o.x)) { setze('schutt0', x - 0.25, y - 0.1); setze('schutt1', x + 0.25, y + 0.15); setze('schutt2', x, y + 0.3); continue; }
      schatten(o.art, x, y); const deckt = (o.art === 'saeule' || o.art === 'baum') && Math.abs(h.x - x) < 0.75 && h.y < y && h.y > y - 2.3;
      liste.push({ y, z: () => { setze(o.art, x, y, { a: deckt ? 0.5 : 1 }); if (o.art === 'schale') { setze('flamme' + Math.floor(zeit * 8 + o.x) % 4, x, y - 0.55); } } });
    }
    for (const q of L.lichter) if (drin(q.x, q.y, 6)) schein(q.x, q.y - 0.3, q.r * (1 + 0.04 * Math.sin(zeit * 9 + q.x)), [1, 0.66, 0.42], 0.55);
    for (const u of S.urnen) if (drin(u.x, u.y, 1)) { schatten('urne', u.x, u.y); liste.push({ y: u.y, z: () => setze('urne', u.x, u.y) }); }
    if (S.truhe) { const t = S.truhe; liste.push({ y: t.y, z: () => setze(t.offen ? 'truheoffen' : 'truhe', t.x, t.y) }); schein(t.x, t.y, 3, GOLD, t.offen ? 0.6 : 0.4 + 0.1 * Math.sin(zeit * 3)); }
    for (const k of S.kugeln) { liste.push({ y: k.y, z: () => setze('z_kugel', k.x, k.y, { hoch: 0.25 + 0.08 * Math.sin(k.t * 5) }) }); schein(k.x, k.y - 0.2, 1.1, F('e85a50'), 0.4); }
    for (const l of w.leichen) { const n = `${l.art}_tot${Math.min(2, Math.floor(l.t * 9))}_0`; if (l.t < 1 || Math.floor(l.t * 16) % 2) liste.push({ y: l.y - 0.3, z: () => setze(n, l.x, l.y) }); }
    for (const e of S.gegner) {
      const o = ort(e), n = gegnerBild(S, e); if (!drin(o.x, o.y, 3)) continue;
      if (e.zu === 'steigt') { const v = Math.max(0.05, 1 - e.t / 0.9); rund(o.x, o.y, 0.55 + e.r * 0.3, F('141d30'), 0.9, 4, 1, 0); liste.push({ y: o.y, z: () => setze(n, o.x, o.y, { teil: v }) }); schein(o.x, o.y, 1.3, GRUEN, 0.35 * (1 - v)); continue; }
      schein(o.x, o.y - 0.5, e.r + 1.5, [0.85, 0.85, 1], 0.2); schatten(n, o.x, o.y); const zittert = e.zu === 'holt' || e.zu === 'duckt' ? Math.sin(zeit * 60) * 0.025 : 0;
      liste.push({ y: o.y, z: () => {
        setze(n, o.x + zittert, o.y); if (e.blitz > 0) setze(n, o.x + zittert, o.y, { m: 1, a: G.KI.gegner.ARTEN[e.art].gross ? 0.25 : 0.6 }); else if (e.bann > 0) setze(n, o.x, o.y, { m: 1, a: 0.3, f: GOLD });
        const kopf = { waechter: 3.1, ritter: 2.5 }[e.art] || 1.65; if (e.bann > 0 || e.zu === 'benommen') for (let k = 0; k < 3; k++) { const q = zeit * 5 + k * 2.09; flaeche(Math.round((o.x + Math.cos(q) * 0.45) * K) - kx - 1, Math.round((o.y - kopf + Math.sin(q) * 0.16) * K) - ky, 3, 3, F('ffd060')); }
        if (e.leben < e.voll && !G.KI.gegner.ARTEN[e.art].gross) { const x = Math.round(o.x * K) - kx - 9, y = Math.round((o.y - kopf) * K) - ky; flaeche(x, y, 18, 4, F('0d0b1e')); flaeche(x + 1, y + 1, Math.ceil(16 * e.leben / e.voll), 2, F('e85a50')); }
      } });
    }
    { const n = heldBild(S, w.ende); schatten(n, h.x, h.y); const flackert = h2.schon > 0 && h2.leben > 0 && Math.floor(S.zeit / 4) % 2; for (const q of w.spuren) liste.push({ y: q.y - 0.05, z: () => setze(q.n, q.x, q.y, { m: 1, a: 0.5 * (1 - q.t / 0.25), f: F('9ba8d0') }) }); liste.push({ y: h.y, z: () => { setze(n, h.x, h.y); if (flackert) setze(n, h.x, h.y, { m: 1, a: 0.45, f: F('e85a50') }); if (h2.vergeltung || h2.anlauf) setze(S.waffe === 'hammer' ? 'z_hammer' : 'z_klinge', h.x, h.y, { hoch: 2 }); } }); }
    liste.sort((a, b) => a.y - b.y); for (const o of liste) o.z();
    // Geschosse, Hiebe und Funken liegen darüber
    if (S.waffe === 'schwert' && h2.hieb > 0.04 && h2.hieb < 0.24) { const v = (0.24 - h2.hieb) / 0.2, f = h2.vergeltung ? GOLD : F('f4f6ff'), rundum = S.gaben.wirbel; rund(h.x, h.y - 0.35, rundum ? 2.5 : 2, f, 0.85 * (1 - v * v), 6, 0, (rundum ? 3.14 : 1.15) * Math.min(1, 0.45 + v), h2.hiebw + (1 - v) * -0.5); schein(h.x + Math.cos(h2.hiebw), h.y - 0.3 + Math.sin(h2.hiebw), 1.8, f, 0.35 * (1 - v)); }
    for (const q of w.hiebe) { const v = q.t / 0.2; rund(q.x, q.y - 0.3, q.r, F('f58a5c'), 0.85 * (1 - v), 6, 0, q.r > 2 ? 1.75 : 0.95, q.w); }
    for (const s of S.schuesse) { const x = s.x - Math.cos(s.w) * 0.3, y = s.y - 0.5 - Math.sin(s.w) * 0.3, f = s.eigen ? GOLD : s.art === 'splitter' ? GRUEN : F('f58a5c'); rund(s.x, s.y, 0.2, F('0d0b1e'), 0.45, 4, 1, 0); if (s.art === 'splitter') { rund(s.x, s.y - 0.5, 0.26, F('0d0b1e'), 1, 4, 1, 0); rund(s.x, s.y - 0.5, 0.2, f, 1.6, 4, 1, 0); } else { balken(x, y, s.w, 0.72, 0.2, F('0d0b1e'), 1); balken(x, y, s.w, 0.55, 0.09, s.eigen ? GOLD : F('e8c890'), 1); balken(x + Math.cos(s.w) * 0.5, y + Math.sin(s.w) * 0.5, s.w, 0.2, 0.15, f, 1); } schein(s.x, s.y - 0.5, 1.3, f, 0.5); }
    for (const s of S.schilde) { setze('wurfschild', s.x, s.y - 0.4); schein(s.x, s.y - 0.4, 1.8, GOLD, 0.6); }
    for (const q of w.strahlen) { const v = q.t / 0.3; if (q.riss) continue; balken(q.x, q.y - 0.4, q.w, q.l, q.breit * (1 - v), GOLD, 0.8); balken(q.x, q.y - 0.4, q.w, q.l, q.breit * 0.4 * (1 - v), WEISS, 1); for (let k = 0; k < q.l; k += 1.5) schein(q.x + Math.cos(q.w) * k, q.y + Math.sin(q.w) * k, 2, GOLD, 0.5 * (1 - v)); }
    for (const s of S.steine) if (s.t < 0.35) setze('brocken', s.x, s.y, { hoch: s.t * 16 });
    for (const q of w.funken) { const g = q.g || 2; flaeche(Math.round(q.x * K) - kx, Math.round((q.y - q.z) * K) - ky, g, g, F(q.f)); }
    schein(h.x, h.y - 0.3, 6.5, [0.95, 0.9, 0.85], 0.24); if (w.blitz) schein(w.blitz.x, w.blitz.y, 7, F(w.blitz.f), Math.max(0, w.blitz.t) * 2);

    // Ausgabe
    gl.bindBuffer(gl.ARRAY_BUFFER, puffer); gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(gl.getUniformLocation(prog, 't'), 0); gl.uniform2f(gl.getUniformLocation(prog, 'g'), W, H);
    [2, 2, 4, 4].reduce((o, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, WERTE * 4, o * 4); return o + n; }, 0);
    for (const [z, s, f] of [[ziele[0], bild, [0.05, 0.05, 0.1]], [ziele[1], licht, L.nacht === 'gruft' ? [0.26, 0.265, 0.35] : [0.27, 0.275, 0.36]]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.viewport(0, 0, z.b, z.h); gl.clearColor(f[0], f[1], f[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); if (s.n) { gl.bufferData(gl.ARRAY_BUFFER, s.d.subarray(0, s.n * 4 * WERTE), gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, s.n * 6, gl.UNSIGNED_SHORT, 0); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(fertigP); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.bindBuffer(gl.ARRAY_BUFFER, ecken); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    [ziele[0].t, ziele[1].t, tabTex].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(fertigP, 'abl'[i]), i); }); const sch = w.schleier || [0, 0, 0, 0]; gl.uniform4f(gl.getUniformLocation(fertigP, 'z'), sch[0], sch[1], sch[2], sch[3]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // Schneidet ein Bild aus dem Bogen aus, für Knöpfe und Karten
  const ausschnitte = {};
  function ausschnitt(n) { if (ausschnitte[n]) return ausschnitte[n]; const s = B[n], k = document.createElement('canvas'); k.width = s[2]; k.height = s[3]; k.getContext('2d').drawImage(bogen, s[0], s[1], s[2], s[3], 0, 0, s[2], s[3]); return (ausschnitte[n] = k.toDataURL()); }
  G.Leinwand = { laden, groesse, malen, ausschnitt, heldBild, bereit: () => bereit, neueSicht: () => { kam.da = false; }, masse: () => ({ W, H, faktor, vierecke: bild.n, lichter: licht.n }) };
})(globalThis.Grabwacht = globalThis.Grabwacht || {});
