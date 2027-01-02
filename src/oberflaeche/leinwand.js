// Zeichnet mit WebGL in niedriger Auflösung: erst Szene und Licht getrennt, dann beides zusammen.
// Wie ein Ort aussieht, steht in land.js, hier liegen die Bausteine und alles, was sich bewegt.
// Das kleine Bild wird vom Browser in ganzen Stufen vergrößert, dadurch bleiben die Pixel scharf.
(function (G) {
  'use strict';
  const K = 28, WERTE = 12, HOECHST = 6000, R = G.Raum, Lv = G.Level;
  let c = null, gl = null, B = null, BB = 1, BH = 1, tex = null, prog = null, fertigP = null, W = 0, H = 0, faktor = 1, ziele = null, bereit = false, puffer = null, ecken = null, kx = 0, ky = 0;
  const kam = { x: 0, y: 0, da: false };
  const stapel = () => ({ d: new Float32Array(HOECHST * 4 * WERTE), n: 0 }), bild = stapel(), licht = stapel(); let ziel = bild;

  // m: 0 Bild, 1 Umriss in Farbe, 2 Fläche, 3 Lichtschein, 4 Kreis, 5 Bogen, 6 Ring ohne Füllung, 7 Schwung des Schwerts (y: wie weit, z: halber Winkel, das Vorzeichen gibt die Richtung), 8 Ring, der sich füllt (z: wie weit, von oben im Uhrzeigersinn)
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
if(m==6||m==8){if(d<vm.y||m==8&&mod(atan(vu.x,-vu.y),6.28318)>vm.z*6.28318)discard;o=vec4(vf.rgb*vf.a,vf.a);return;}
if(m==7){float H=abs(vm.z),a=mod(atan(vu.y,vu.x)-vm.w+3.14159,6.28318)-3.14159;a*=sign(vm.z);float kopf=-H+2.*H*min(1.,vm.y*1.9),ende=-H+2.*H*max(0.,vm.y*1.9-.9);if(a>kopf||a<ende)discard;
float k=(a-ende)/max(.01,kopf-ende),i=1.-.44*sqrt(k)*(1.-.75*smoothstep(.6,1.,abs(a)/H));if(d<i)discard;vec3 c=d>1.-(1.-i)*.45?mix(vf.rgb,vec3(1.),.75):vf.rgb;float q=vf.a*(k>.55?1.:k>.25?.7:.4);o=vec4(c*q,q);return;}
float w=1.;if(m>4){float a=atan(vu.y,vu.x)-vm.w;a=abs(mod(a+3.14159,6.28318)-3.14159);if(a>vm.z)discard;w=a/vm.z;}
float r=d>vm.z&&m==4||m==5&&(d>.95||w>.95)?1.:d<vm.y?.62:.28;o=vec4(vf.rgb*vf.a*r,vf.a*r);}`;
  const FV = `#version 300 es
in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const FF = `#version 300 es
precision highp float;uniform sampler2D a;uniform sampler2D b;uniform vec4 z;uniform float r;in vec2 u;out vec4 o;
void main(){ivec2 q=ivec2(gl_FragCoord.xy);vec3 h=texture(b,u).rgb*2.;h=min(h,1.)+max(h-1.,0.)*.4;vec3 c=texelFetch(a,q,0).rgb*h;
vec2 e=(u-.5)*vec2(1.1,1.2);c*=1.-smoothstep(.34,.95,length(e))*r;c=mix(c,z.rgb,z.a);
int x=q.x&3,y=q.y&3,s=((x^y)&1)*8+(y&1)*4+(((x^y)>>1)&1)*2+((y>>1)&1);o=vec4(floor(clamp(c,0.,1.)*42.+float(s)/16.*.7+.15)/42.,1.);}`;

  function programm(v, f) { const p = gl.createProgram(); for (const [a, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(a); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'u'); gl.bindAttribLocation(p, 2, 'f'); gl.bindAttribLocation(p, 3, 'm'); gl.linkProgram(p); return p; }
  function textur(filter) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
  let bogen = null;
  function einrichten() {
    prog = programm(VS, FS); fertigP = programm(FV, FF);
    tex = textur(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bogen);
    puffer = gl.createBuffer(); const idx = new Uint16Array(HOECHST * 6); for (let i = 0; i < HOECHST; i++) idx.set([0, 1, 2, 2, 1, 3].map(q => q + i * 4), i * 6);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    ecken = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ecken); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    G.Land.einrichten(Z);
    ziele = null; W = 0; groesse();
  }
  async function laden(canvas, adresse, daten) {
    c = canvas; B = daten.bilder; BB = daten.breit; BH = daten.hoch; bogen = new Image(); bogen.src = adresse; await bogen.decode();
    gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) throw new Error('WebGL fehlt');
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); bereit = false; }); c.addEventListener('webglcontextrestored', () => { einrichten(); bereit = true; if (G.App) G.App.neuMalen(); });
    einrichten(); bereit = true;
  }
  // Ganze Vergrößerungsstufe, sodass rund 400 Bildpunkte Höhe bleiben
  function groesse() {
    if (!gl) return; const d = window.devicePixelRatio || 1, b = window.innerWidth * d, h = window.innerHeight * d; const k = Math.max(1, Math.round(h / 420));
    const w2 = Math.ceil(b / k / 2) * 2, h2 = Math.ceil(h / k / 2) * 2; c.style.width = w2 * k / d + 'px'; c.style.height = h2 * k / d + 'px'; if (w2 === W && h2 === H) return; W = Z.W = c.width = w2; H = Z.H = c.height = h2; faktor = k;
    if (ziele) for (const z of ziele) { gl.deleteTexture(z.t); gl.deleteFramebuffer(z.f); }
    ziele = [[W, H, gl.NEAREST], [W / 2, H / 2, gl.LINEAR]].map(([x, y, f]) => { const t = textur(f), fb = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, x, y, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f: fb, b: x, h: y }; });
  }

  // ---------- Bausteine ----------
  const farben = {}, F = h => farben[h] || (farben[h] = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255));
  function viereck(q, u, f, a, m = 0, x = 0, y = 0, z = 0) { if (ziel.n >= HOECHST) return; const d = ziel.d; let o = ziel.n++ * 4 * WERTE; for (let i = 0; i < 4; i++) { d[o++] = q[i * 2]; d[o++] = q[i * 2 + 1]; d[o++] = u[i * 2]; d[o++] = u[i * 2 + 1]; d[o++] = f[0]; d[o++] = f[1]; d[o++] = f[2]; d[o++] = a; d[o++] = m; d[o++] = x; d[o++] = y; d[o++] = z; } }
  const WEISS = [1, 1, 1];
  // Zeichnet ein Bild mit dem Fußpunkt auf (x, y) in Kacheln. teil: sichtbarer Anteil von oben
  function setze(n, x, y, { f = WEISS, a = 1, m = 0, hoch = 0, teil = 1, gross = 1 } = {}) { const s = B[n]; if (!s) return; const h = Math.round(s[3] * teil), px = Math.round(x * K) - kx - s[4] * gross, py = Math.round(y * K) - ky - s[5] * gross - Math.round(hoch * K) + (s[3] - h); if (px > W || py > H || px + s[2] * gross < 0 || py + h * gross < 0) return; const u0 = s[0] / BB, u1 = (s[0] + s[2]) / BB, v0 = s[1] / BH, v1 = (s[1] + h) / BH, w = s[2] * gross, t = h * gross; viereck([px, py, px + w, py, px, py + t, px + w, py + t], [u0, v0, u1, v0, u0, v1, u1, v1], f, a, m); }
  // Wer umgeworfen ist: dasselbe Bild um eine Vierteldrehung gekippt. seite: 1 = Kopf nach rechts, -1 = nach links, 2 = auf dem Rücken
  function liegend(n, x, y, seite, { f = WEISS, a = 1, m = 0, hoch = 0 } = {}) { const s = B[n], quer = seite < 2, b = quer ? s[3] : s[2], h = quer ? s[2] : s[3], px = Math.round(x * K - b / 2) - kx, py = Math.round((y - hoch) * K - h * 0.8) - ky, u0 = s[0] / BB, u1 = (s[0] + s[2]) / BB, v0 = s[1] / BH, v1 = (s[1] + s[3]) / BH; viereck([px, py, px + b, py, px, py + h, px + b, py + h], quer ? seite > 0 ? [u0, v1, u0, v0, u1, v1, u1, v0] : [u1, v0, u1, v1, u0, v0, u0, v1] : [u0, v1, u1, v1, u0, v0, u1, v0], f, a, m); }
  const E = [-1, -1, 1, -1, -1, 1, 1, 1];
  function rund(x, y, r, f, a, m, p = 0, q = 0, w = 0) { const px = x * K - kx, py = y * K - ky, d = r * K; if (px + d < 0 || py + d < 0 || px - d > W || py - d > H) return; viereck([px - d, py - d, px + d, py - d, px - d, py + d, px + d, py + d], E, f, a, m, p, q, w); }
  function balken(x, y, w, l, b, f, a) { const px = x * K - kx, py = y * K - ky, cx = Math.cos(w), sy = Math.sin(w), lx = cx * l * K, ly = sy * l * K, bx = -sy * b * K / 2, by = cx * b * K / 2; viereck([px + bx, py + by, px + lx + bx, py + ly + by, px - bx, py - by, px + lx - bx, py + ly - by], E, f, a, 2); }
  // Weicher Schatten unter allem, was steht
  function oval(x, y, rx, ry, a) { const px = x * K - kx, py = y * K - ky, b = rx * K, h = ry * K; if (px + b < 0 || py + h < 0 || px - b > W || py - h > H) return; viereck([px - b, py - h, px + b, py - h, px - b, py + h, px + b, py + h], E, [0.07, 0.09, 0.2], a * 1.6, 4, 1, 9); }
  function scheibe(x, y, rx, ry, f, a) { const px = x * K - kx, py = y * K - ky, b = rx * K, h = ry * K; if (px + b < 0 || py + h < 0 || px - b > W || py - h > H) return; viereck([px - b, py - h, px + b, py - h, px - b, py + h, px + b, py + h], E, f, a, 4, 1, 0); }
  const flaeche = (px, py, b, h, f, a = 1) => viereck([px, py, px + b, py, px, py + h, px + b, py + h], E, f, a, 2);
  function schein(x, y, r, f, a) { const z = ziel; ziel = licht; rund(x, y, r, f, a, 3); ziel = z; }

  // Eine Flamme aus vier Bildern, dazu ihr Schein. n: mehrere nebeneinander
  function flamme(x, y, hoch, zeit, nr, hell = 1.2, n = 1) { for (let i = 0; i < n; i++) setze('z_flamme' + (Math.floor(zeit * 9 + nr * 3.7 + i * 2) & 3), x + (i - (n - 1) / 2) * 0.24, y, { hoch: hoch + 0.18, gross: n > 1 ? 2 : 1 }); if (hell) schein(x, y - hoch, hell * (1 + 0.05 * Math.sin(zeit * 17 + nr)), F('ffa040'), 0.5); }
  // Zahl aus Pixelziffern, mittig über (x, y)
  function ziffern(v, x, y, f, gross = 1, a = 1) { const b = 7 * gross; let px = Math.round(x * K) - kx - Math.round(v.length * b / 2), py = Math.round(y * K) - ky; for (const c of v) { const s = B['z_n' + c]; if (s) { const w = s[2] * gross, h = s[3] * gross; viereck([px, py, px + w, py, px, py + h, px + w, py + h], [s[0] / BB, s[1] / BH, (s[0] + s[2]) / BB, s[1] / BH, s[0] / BB, (s[1] + s[3]) / BH, (s[0] + s[2]) / BB, (s[1] + s[3]) / BH], f, a); } px += b; } }
  const lohnBild = l => { const [a, w] = l.split(':'); return 'lohn_' + (w || a); }, LOHNFARBE = { stein: 'c5d0ea', herz: 'ff6a6a', brot: 'ffb84a', beutel: 'ffd060', trank: 'ff6a8a', rast: '7fd4ff', mini: 'ff5a5a', boss: 'ff5a5a' }, lohnFarbe = l => { if (!l) return 'ffe9a8'; const [a, w] = l.split(':'); return w ? G.Gunst.LEUTE[w].farbe : LOHNFARBE[a] || 'ffd060'; };

  // Was die Orte zum Zeichnen brauchen. kx, ky: linke obere Ecke des Bildes in Punkten
  const Z = { K, W: 0, H: 0, kx: 0, ky: 0, gl: () => gl, B: () => B, bogen: () => tex, ecken: () => ecken, programm, textur, FV, setze, oval, rund, balken, flaeche, schein, viereck, F, E, flamme, ziffern, lohnBild, lohnFarbe, wuerfel: (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, drin: (x, y, m) => x > Z.x0 - m && x < Z.x1 + m && y > Z.y0 - m && y < Z.y1 + m + 2 };

  // ---------- Figuren ----------
  const richtung = w => ((Math.round(w / (Math.PI / 4)) % 8) + 8) % 8;
  function heldBild(S, ende, ruft) {
    const h = S.held, r = richtung(h.w), T = S.technik, wer = T && T.waffe === 'zwei' ? 'zwei' : 'knappe'; if (ende != null && !(S.ergebnis && S.ergebnis.sieg)) return `knappe_tot${Math.min(2, Math.floor(ende * 7))}_0`; if (h.liegt > 0) return `${wer}_tot${h.liegt > 0.35 ? 2 : 0}_0`; if (h.sitzt) return `knappe_sitzt${S.rede && S.rede.zeilen[S.rede.i][0] === 'lied' ? 1 : 0}_2`; if (h.kniet) return `knappe_kniet0_${r}`; if (ruft) return `knappe_ruft0_${r}`; if (h.sprint > 0) return `${wer}_${wer === 'zwei' && T.dash === 'rempler' ? 'ramme' : 'stoss'}0_${richtung(h.sprintw)}`;
    if (h.hieb > 0) { const d = G.Schwert.waffe(S).schlaege[h.schlag].dauer; if (h.schlag === 'rund') return `${wer}_rund0_${(richtung(h.hiebw) + 16 - Math.floor((d - h.hieb) / d * 10)) % 8}`;   // dreht sich einmal um sich selbst
      const haltung = h.schlag === 'wucht' ? 'hieb' : h.schlag, n = haltung === 'stich' ? 3 : 5, i = Math.max(0, Math.min(n - 1, Math.floor((d - h.hieb) / d * n))); return `${wer}_${haltung}${h.geht && n === 5 ? 'lauf' : ''}${i}_${richtung(h.hiebw)}`; }
    if (h.kraft > 0 && !h.geht) return `${wer === 'zwei' ? 'zwei_holt' : 'knappe_deckt'}${h.kraft < (wer === 'zwei' ? 1 : G.Schwert.TECHNIK.mindest) ? 0 : 1}_${r}`;
    if (h.geht) return `${wer}_lauf${Math.floor(S.zeit / 4) % 8}_${r}`; return `${wer}_steht${S.zeit % 210 < 9 ? 2 : Math.floor(S.zeit / 34) % 2}_${r}`;
  }
  const bilder = {}, zahl = n => { if (bilder[n] != null) return bilder[n]; let k = 0; while (B[n + k + '_2']) k++; return (bilder[n] = k); }, kopfhoehe = e => { const s = B[e.art + '_lauf0_2']; return s[5] / K + 0.14; };
  const HASSO = { netz: 'holt', ruf: 'holt', rempelt: 'schlag', schlag: 'steht', erwacht: 'steht' };   // so steht Hasso bei Angriffen ohne eigenes Bild
  // Die Haltung heißt wie der Zustand. Wer keine eigene hat, läuft
  function gegnerBild(S, e) {
    if (e.liegt && e.zu === 'benommen') return e.art === 'wolf' ? `wolf_lauf0_${e.liegt > 0 ? 0 : 4}` : `${e.art}_benommen0_2`; const A = G.KI.gegner.ARTEN[e.art], r = richtung(e.w), t = S.zeit + e.nr * 7, zu = e.art === 'hasso' && HASSO[e.zu] || e.zu === 'kommt' || e.zu === 'weicht' ? 'sturm' : e.offen > 0 && e.zu === 'lauf' ? 'offen' : e.zu, z = zahl(`${e.art}_${zu}`); if (e.art === 'ritter' && zu === 'benommen') return 'ritter_benommen0_2';
    if (z && zu !== 'lauf') return `${e.art}_${zu}${Math.floor(t / 4) % z}_${r}`; const n = zahl(e.art + '_lauf'); return `${e.art}_lauf${e.geht || A.steht ? Math.floor(t / (A.steht ? 56 : A.gross ? 44 : 32) * n) % n : 0}_${r}`;
  }
  // Quendel: Wie es steht, sagt, was es gerade tut. Im Kampf duckt es sich oder horcht dorthin, wo die nächste Welle herauskommt
  const AM_ZIEL = { schnuppert: 'scharrt', stöbert: 'scharrt', bett: 'liegt', droht: 'droht' }, HALTUNG = { scharrt: 'scharrt', frisst: 'frisst', schlaeft: 'schlaeft', döst: 'schlaeft', genießt: 'geniesst', huepft: 'huepft' };
  function quendelBild(S) {
    const q = S.q, r = richtung(q.w), t = S.zeit; if (q.springt > 0) return `quendel_huepft0_${r}`; if (q.geht) return `quendel_lauf${Math.floor(t / 4) % 6}_${r}`; if (q.tut === 'versteckt') return `quendel_${q.angst || !S.kommt || S.warten > 0 ? 'duckt' : 'horcht'}0_${r}`;
    const h = HALTUNG[q.tut] || AM_ZIEL[q.tut]; if (h) return `quendel_${h}${Math.floor(t / 9) % zahl('quendel_' + h)}_${r}`; return `quendel_steht${t % 170 < 9 ? 2 : Math.floor(t / 34) % 2}_${r}`;
  }
  const kopfzeichen = (n, x, y, zeit) => setze(n, x, y - 0.2 + Math.sin(zeit * 5) * 0.04);

  // Die Leute, denen Jost begegnet. Gesa, ihre Enkelin und der Köhler bleiben, wo sie sind, und haben keine Blickrichtung
  function leuteBild(S, p) {
    const r = richtung(p.w), t = S.zeit; if (p.wer === 'gesa') return 'gesa_' + p.tut; if (p.wer === 'enkelin') return 'enkelin_' + p.tut; if (p.wer === 'koehler') return 'koehler_steht';
    // Die Leute von Schulterau haben keine Blickrichtung. Dornfels ohne Helm heißt im Bilderbogen ritter
    if (p.wer === 'dornfels') return ['sitzt', 'bindet'].includes(p.tut) ? 'ritter_' + p.tut : ['liegt', 'klemmt'].includes(p.tut) ? 'ritter_benommen0_2' : p.geht ? `ritter_lauf${Math.floor(t / 5) % 6}_${r}` : `ritter_steht0_${r}`; if (p.wer === 'gans') return p.tut === 'flattert' ? `gans_flattert${Math.floor(t / 5) % 2}_${r}` : `gans_lauf${p.geht ? Math.floor(t / 5) % 4 : 0}_${r}`;
    if (DORF[p.wer]) return `${p.wer}_${DORF[p.wer].includes(p.tut) ? p.tut : DORF[p.wer][0]}`;
    if (p.tut === 'flieht') return `hasso_flieht${Math.floor(t / 3) % 6}_${r}`; if (p.geht) return `${p.wer}_lauf${Math.floor(t / 4) % 6}_${r}`; if (p.wer === 'hasso') return 'hasso_steht0_' + r;
    if (p.tut === 'hockt') return 'wilda_hockt0_' + r; if (S.rede && S.rede.id.startsWith('spur_')) return 'wilda_zeigt0_' + r; return `wilda_steht${Math.floor(t / 34) % 2}_${r}`;
  }
  const DORF = { marit: ['steht', 'nickt'], nachbar: ['steht', 'schreck'], magd: ['steht', 'ruft'], spielmann: ['spielt', 'kaputt'], kind: ['steht'], grete: ['steht', 'frisst'] };
  // Was es nur im Prolog gibt: die alte Birke, erst stehend, dann gestürzt, das Loch darunter und der Platz im Gras
  function prolog(S, zeit, liste, L) {
    const Pg = G.Prolog, b = L.objekte.find(o => o.art === 'altbirke'), f = Pg.fleck(S, L); if (f) { const v = Math.sin(zeit * 3); rund(f.x, f.y, 0.95 + 0.06 * v, F('ffe9a8'), 0.75, 6, 0.92); rund(f.x, f.y, 0.8, F('ffe9a8'), 0.2, 4, 1, 1); schein(f.x, f.y, 2.2, F('ffe9a8'), 0.5); } if (!b) return;
    const n = Pg.birke(S), knarrt = S.g.ort === 'abend' && S.szene.n > 1 && !n ? Math.sin(zeit * 46) * 0.05 : 0; if (n > 2) { const o = Pg.loch(L); setze('wurzelloch', o.x, o.y); if (S.q.tut === 'fort' && S.g.ort === 'wurzel') schein(o.x, o.y, 1.9 + 0.2 * Math.sin(zeit * 2), F('c69af0'), 0.8); }
    oval(b.x - (n > 2 ? 2.6 : -0.1), b.y + 0.1, n > 2 ? 3.4 : 1, n > 2 ? 0.7 : 0.4, 0.3); liste.push({ y: b.y + (n > 2 ? 0.1 : 0), z: () => setze('altbirke' + n, b.x + knarrt, b.y) });
    if (G.Land.abendlicht(S) > 0) for (const o of L.objekte) if (o.art.startsWith('haus')) { const x = o.x + (o.art === 'haus0' ? 0.98 : -0.73); schein(x, o.y + 0.5, 2, F('ffb84a'), 0.7 * G.Land.abendlicht(S)); }
  }
  function leute(S, ort, zeit, liste, L) {
    if (G.Prolog.ORTE.includes(S.g.ort)) prolog(S, zeit, liste, L);
    for (const s of S.spuren) { setze(s.n, s.x, s.y); if (!s.da && S.g.gesehen.wilda) { rund(s.x, s.y, 0.95 + 0.06 * Math.sin(zeit * 3), F('9be564'), 0.7, 6, 0.92); schein(s.x, s.y, 1.9, F('9be564'), 0.5); } }
    for (const s of S.schlingen) { setze('schlinge', s.x, s.y); rund(s.x, s.y, 0.56, F('ea2c40'), 0.55, 6, 0.9); }
    if (S.hose) setze('hose', S.hose.x, S.hose.y); if (S.held.fest > 0) setze('schlinge', S.held.x, S.held.y + 0.05);
    for (const p of S.leute) { const o = ort(p), n = leuteBild(S, p); if (!p.hoch) oval(o.x, o.y, 0.5, 0.25, 0.3); const liegt = p.tut === 'liegt' || p.tut === 'klemmt'; liste.push({ y: o.y + (p.hoch ? 1.2 : 0), z: () => liegt ? liegend(n, o.x, o.y, p.wer === 'dornfels' ? 1 : p.x < S.held.x ? -1 : 1) : setze(n, o.x, o.y, { hoch: p.hoch }) }); }
    // Wilda ist an die Linde gezogen: eine Hängematte ganz oben und ein Falke, der nicht geht
    if (S.g.ort === G.Geschichte.LAGER && S.g.tragen > 1) { const b = L.objekte.find(q => q.art === 'rastlinde'); liste.push({ y: b.y + 0.05, z: () => { setze('haengematte', b.x + 1.9, b.y, { hoch: 2.35 + 0.03 * Math.sin(zeit) }); setze('falke_sitzt', b.x - 1.5, b.y, { hoch: 2.5 }); } }); }
  }

  // Was es nur in der Geschichte gibt: Quendel, die Glücksfunde, Stämme oben am Hang, die Herzkirsche
  function geschichte(S, ort, w, zeit, liste, h) {
    const q = S.q, o = ort({ nr: 'q', x: q.x, y: q.y }), THYMIAN = F('c69af0'), HORCHT = F('ecdcff'), GLUECK = F('ffe9a8'), n = quendelBild(S), springt = q.springt > 0 ? Math.sin(Math.min(1, q.springt / 0.5) * 3.14) * 0.5 : q.tut === 'huepft' ? Math.abs(Math.sin(zeit * 9)) * 0.45 : 0;
    if (q.tut !== 'fort') oval(o.x, o.y, 0.42, 0.2, 0.3); if (q.tut === 'bett') schein(o.x, o.y - 0.3, 2.4, THYMIAN, 0.55); if (q.tut !== 'fort') liste.push({ y: o.y - 0.02, z: () => {
      setze(n, o.x, o.y, { hoch: springt }); if (q.tut === 'schlaeft' || q.tut === 'döst' || q.tut === 'bett' && !q.geht) for (let k = 0; k < 2; k++) { const v = (zeit * 0.45 + k / 2) % 1; flaeche(Math.round((o.x + 0.35 + v * 0.35) * K) - kx, Math.round((o.y - 1 - v * 0.9) * K) - ky, 3 - k, 3 - k, F('e6ccfc'), Math.sin(v * 3.14)); }
      // Die Ohren zeigen, woher die nächste Welle kommt
      if (S.kommt && q.tut === 'versteckt' && !q.geht && S.warten <= 0) { const a = Math.atan2(S.kommt.y - q.y, S.kommt.x - q.x); for (let k = 0; k < 3; k++) { const v = (zeit * 1.1 + k / 3) % 1; const weit = 0.75 + v * 1.5; for (let j = -3; j <= 3; j++) { const b = a + j * 0.19; flaeche(Math.round((o.x + Math.cos(b) * weit) * K) - kx - 1, Math.round((o.y - 0.9 + Math.sin(b) * weit) * K) - ky - 1, 3, 3, HORCHT, Math.min(1, 1.7 * (1 - v)) * (Math.abs(j) > 2 ? 0.5 : 1)); } } }
    } });
    for (const f of S.fundstuecke) { const v = Math.min(1, f.t / 0.7), nah = Math.hypot(f.x - h.x, f.y - h.y) < 2; setze('mulde', f.x, f.y + 0.1); rund(f.x, f.y, 0.8 + 0.05 * Math.sin(zeit * 3), GLUECK, (nah ? 0.9 : 0.55) * v, 6, 0.91); schein(f.x, f.y - 0.3, 2.2, GLUECK, 0.6 * v); liste.push({ y: f.y, z: () => { setze('fund_' + f.id, f.x, f.y, { teil: Math.max(0.1, v), hoch: 0.16 * v + 0.05 * Math.sin(zeit * 3 + f.x) }); } }); }
    for (const s of S.staemme) if (s.t < 0) { const zittert = Math.sin(zeit * 50) * 0.05; liste.push({ y: s.y, z: () => setze('rolle0', s.x + zittert, s.y + 0.1) }); } else oval(s.x, s.y + 0.15, 1.45, 0.34, 0.34);
    if (S.kirsche && S.kirsche.da) { const k = S.kirsche, v = Math.min(1, k.t / 0.5), rot = F('ff6a6a'); oval(k.x, k.y, 0.5, 0.25, 0.3); rund(k.x, k.y, 0.85, rot, 0.7 * v, 6, 0.92); schein(k.x, k.y - 0.4, 2.6, rot, 0.7 * v); liste.push({ y: k.y, z: () => setze('lohn_herz', k.x, k.y, { hoch: 0.25 + 0.08 * Math.sin(zeit * 3) + (1 - v) * 1.5 }) }); }
  }
  // S: Zustand, ort(e): zwischengerechnete Stelle, w: Wirkungen, zeit in Sekunden
  function malen(S, ort, w, zeit) {
    if (!bereit) return; const L = Lv.von(S), ARTEN = G.KI.gegner.ARTEN, h = ort(S.held), h2 = S.held, r = L.raum;
    // Die Kamera bleibt nah an der Mitte des Platzes, damit man die ganze Runde im Blick hat. Tritt ein Großer auf, schwenkt sie zu ihm
    let zx = h.x * 0.6 + r.mx * 0.4, zy = (h.y - 0.4) * 0.6 + (r.my - 0.6) * 0.4; const auftritt = S.gegner.find(e => e.zu === 'erwacht'); if (auftritt) { zx = zx * 0.35 + auftritt.x * 0.65; zy = zy * 0.35 + auftritt.y * 0.65; }
    // Spricht jemand anderes, schaut die Kamera zu beiden
    const redet = S.g && S.rede && !S.gegner.length && S.leute.find(p => p.wer === S.rede.zeilen[S.rede.i][0]); if (redet && redet.tut !== 'flieht') { zx = (h.x + redet.x) / 2; zy = Math.min(zy, redet.y - (redet.hoch || 0) - 1.2 + (h.y - redet.y) * 0.25); }
    if (w.blick) { zx = w.blick.x; zy = w.blick.y; }
    if (!kam.da) { kam.x = zx; kam.y = zy; kam.da = true; } else { const v = 1 - Math.pow(auftritt ? 0.03 : 0.004, w.dt); kam.x += (zx - kam.x) * v; kam.y += (zy - kam.y) * v; }
    const st = w.stoss > 0 ? w.stoss * w.stoss : 0; kx = Math.round(kam.x * K - W / 2 + Math.sin(zeit * 71) * st * 7); ky = Math.round(kam.y * K - H / 2 + Math.cos(zeit * 83) * st * 7 + Math.sin(w.atem * 2.1) * 5 * Math.min(1, w.atem));
    bild.n = licht.n = 0; ziel = bild; Object.assign(Z, { kx, ky, x0: kx / K - 1, x1: (kx + W) / K, y0: ky / K - 1, y1: (ky + H) / K, held: h }); const drin = Z.drin;
    const steht = G.Land.boden(Z, S, L, w, zeit);   // zeichnet den Boden und gibt zurück, was darauf steht, von hinten nach vorn
    const GOLD = F('ffd060'), ROT = F('ea2c40'), GLUT = F('ff8a3c'), liste = [], figurschatten = (x, y, r) => oval(x, y, r * 1.25, r * 0.62, 0.3);

    // ---------- Am Boden: Feuer, Ankündigungen, Ringe ----------
    for (const f of S.felder) {
      const a = Math.min(1, f.t * 2.5), n = Math.round(f.r * 5), boese = !!f.held; scheibe(f.x, f.y, f.r, f.r * 0.8, F(boese ? '5a1a1a' : '6a2c14'), 0.7 * a); if (boese) rund(f.x, f.y, f.r, ROT, 0.8 * a, 6, 0.93); schein(f.x, f.y, f.r * 1.7, GLUT, 0.6 * a);
      for (let i = 0; i < n; i++) { const q = i * 2.4 + f.x * 3, d = Math.sqrt((i + 0.5) / n) * f.r * 0.85, x = f.x + Math.cos(q) * d, y = f.y + Math.sin(q) * d * 0.85; if (a > (i % 4) * 0.2) liste.push({ y, z: () => flamme(x, y, 0, zeit, i + f.y, 0) }); }
    }
    // Ausholen: Golden zeigt sich, was der Wuchthieb gleich trifft. Angriffe der Gegner liegen darüber. Im Laufen bleibt davon ein Leuchten
    if (h2.kraft > 0) {
      const k = h2.kraft, TE = G.Schwert.TECHNIK, A = G.Schwert.werte(S, 'wucht'), laeuft = h2.geht || h2.sprint > 0, fertig = laeuft || k >= 1, p = fertig ? 0.5 + 0.5 * Math.sin(zeit * 12) : 0, rest = Math.min(1, h2.traegt / TE.haelt);
      const f = F(k < TE.mindest ? 'c5d0ea' : fertig ? 'ffe680' : 'f0b440'); schein(h.x, h.y - 0.4, 1 + k, GOLD, fertig ? 0.3 + p * 0.15 : 0.16 * k); if (!laeuft) rund(h.x, h.y, A.reich, f, 0.3 + 0.14 * k + 0.16 * p, 5, k, A.halb, h2.w);
      // Der Ring: füllt sich im Stehen, silbern, solange es noch nicht reicht, dann golden. Im Laufen leert er sich, kurz vor Schluss blinkt er
      rund(h.x, h.y, 1.02, F('1a1638'), 0.6, 6, 0.74); if (!(laeuft && h2.traegt < 0.45 && Math.sin(zeit * 40) < -0.2)) rund(h.x, h.y, 0.98, f, 1, 8, 0.8, rest);
    }
    for (const m of S.marken) {
      const e = S.gegner.find(q => q.nr === m.von), o = e ? ort(e) : m, v = Math.min(1, m.t / m.dauer), blinkt = m.dauer - m.t < 0.14 ? 1 : 0.8;
      if (m.art === 'kreis') { rund(m.x, m.y, m.r, ROT, blinkt, 4, v, 0.95); schein(m.x, m.y, m.r * 1.3, ROT, 0.4); }
      if (m.art === 'bogen') { rund(o.x, o.y, m.r, ROT, blinkt, 5, v, m.halb, m.w); schein(o.x + Math.cos(m.w) * m.r * 0.5, o.y + Math.sin(m.w) * m.r * 0.5, m.r, ROT, 0.32); }
      if (m.art === 'linie') { if (m.flaeche) { balken(o.x, o.y, m.w, m.l, m.breit, ROT, 0.24); balken(o.x, o.y, m.w, m.l * v, m.breit, ROT, 0.3 * blinkt); for (const s of [-1, 1]) balken(o.x - Math.sin(m.w) * m.breit / 2 * s, o.y + Math.cos(m.w) * m.breit / 2 * s, m.w, m.l, 0.08, ROT, 0.9); } else { const fest = m.dauer - m.t < 0.3; balken(o.x, o.y, m.w, m.l, fest ? 0.14 : 0.06, fest ? F('ff8a6a') : ROT, fest ? 0.95 : 0.6); if (e && e.haupt) for (const s of [-0.22, 0.22]) balken(o.x, o.y, m.w + s, m.l, fest ? 0.12 : 0.05, ROT, 0.5); } for (let q = 1; q < m.l; q += 2) schein(o.x + Math.cos(m.w) * q, o.y + Math.sin(m.w) * q, 1.2 + m.breit, ROT, 0.22); }
    }
    for (const f of S.fallen) { const v = f.t / f.dauer; rund(f.x, f.y, f.r, ROT, v > 0.85 ? 1 : 0.8, 4, v, 0.94); schein(f.x, f.y, f.r * 1.3, ROT, 0.35); }
    for (const q of S.ringe) if (q.r > 0.3) { rund(q.x, q.y, q.r + 0.24, F('7a1428'), 0.7, 6, 1 - 0.62 / (q.r + 0.24)); rund(q.x, q.y, q.r + 0.12, ROT, 1, 6, 1 - 0.3 / (q.r + 0.12)); for (let k = 0; k < 14; k++) schein(q.x + Math.cos(k * 0.449) * q.r, q.y + Math.sin(k * 0.449) * q.r, 1.3, ROT, 0.35); }
    for (const q of w.ringe) { const v = q.t / q.dauer, g = Math.max(0.1, q.r * (0.3 + 0.7 * Math.sqrt(v))); rund(q.x, q.y, g, F(q.f), 1 - v, 6, 0.8 + 0.14 * v); schein(q.x, q.y, q.r * 1.4, F(q.f), 0.6 * (1 - v)); }
    if (S.hart && S.stand !== 'offen') rund(h.x, h.y, 0.62, F('ffb060'), 0.8, 6, 0.86); if (h2.ruf >= 100 && S.phase === 'lauf') { const f = F(G.Wirkung.platzFarbe(S, 'ruf', 'ffd060')), v = 0.5 + 0.3 * Math.sin(zeit * 6); rund(h.x, h.y, 0.8 + 0.06 * Math.sin(zeit * 6), f, v, 6, 0.88); schein(h.x, h.y, 1.8, f, 0.3); }
    if (S.rufen) {
      const q = S.rufen, a = Math.min(1, q.t * 3); if (q.id === 'esse') { rund(h.x, h.y, 2.7, GLUT, 0.35 * a, 6, 0.95); schein(h.x, h.y, 4, GLUT, 0.8 * a); for (let i = 0; i < 18; i++) { const b = i * 0.349 + zeit * 1.6, d = i % 2 ? 2.45 : 2, x = h.x + Math.cos(b) * d, y = h.y + Math.sin(b) * d; liste.push({ y, z: () => flamme(x, y, 0, zeit, i, 0, 1) }); } }
      else { const f = F('7fd4ff'); for (let i = 0; i < 6; i++) { const v = (zeit * 1.1 + i / 6) % 1, R = 5.6 * (1 - v) + 0.4; rund(q.x, q.y, R, i % 2 ? f : F('f4f6ff'), a * v, 7, 0.62, 1.1, zeit * 7 + i * 1.05); } schein(q.x, q.y, 5, f, 0.5 * a); }
    }

    // ---------- Was steht: von hinten nach vorn ----------
    if (S.g) { leute(S, ort, zeit, liste, L); geschichte(S, ort, w, zeit, liste, h); }
    for (const k of S.drops) { const hoch = 0.12 + Math.abs(Math.sin(k.t * 4)) * 0.16 + Math.max(0, 0.35 - k.t) * 2; oval(k.x, k.y, 0.22, 0.12, 0.25); liste.push({ y: k.y, z: () => setze(k.art === 'herz' ? 'z_herz' : Math.floor(k.t * 6) & 1 ? 'muenze1' : 'muenze', k.x, k.y - (k.art === 'herz' ? 0.2 : 0), { hoch }) }); if (k.art === 'herz') schein(k.x, k.y - 0.2, 1.1, F('ff6a6a'), 0.4); }
    for (const l of w.leichen) { const n = `${l.art}_tot${Math.min(2, Math.floor(l.t * 9))}_0`; if (l.t < 1 || Math.floor(l.t * 16) % 2) liste.push({ y: l.y - 0.3, z: () => { setze(n, l.x, l.y); if (l.t < 0.07) setze(n, l.x, l.y, { m: 1, a: 0.8 }); } }); }
    for (const f of S.faesser) { oval(f.x, f.y, 0.46, 0.24, 0.3); const an = f.t > 0 && Math.floor(f.t * 14) % 2; if (f.t > 0) { rund(f.x, f.y, 2.4, GLUT, 0.8, 4, 1 - f.t / f.dauer, 0.95); schein(f.x, f.y, 2.6, GLUT, 0.5); } liste.push({ y: f.y, z: () => { setze('fass', f.x, f.y); if (an) setze('fass', f.x, f.y, { m: 1, a: 0.7 }); if (f.t > 0) flamme(f.x + 0.1, f.y, 0.9, zeit, 1, 0); } }); }
    if (S.lohn) {
      const l = S.lohn, f = F(lohnFarbe(l.art)), v = Math.min(1, l.t / 0.5), p = 0.5 + 0.5 * Math.sin(zeit * 3), hoch = 0.55 + 0.1 * p + (1 - v) * 3; oval(l.x, l.y, 0.6, 0.3, 0.3); rund(l.x, l.y, 0.95 + 0.08 * p, f, 0.75 * v, 6, 0.92); rund(l.x, l.y, 0.7 * v, f, 0.18, 4, 1, 1); schein(l.x, l.y - 0.4, 3.4, f, 0.8 * v);
      { const px = Math.round(l.x * K) - kx, py = Math.round(l.y * K) - ky; for (const [b, a] of [[17, 0.1], [11, 0.13], [5, 0.16]]) for (let i = 0; i < 5; i++) flaeche(px - b, py - 24 * (i + 1), b * 2, 24, f, a * v * (1 - i / 5)); }
      liste.push({ y: l.y, z: () => { setze(lohnBild(l.art), l.x, l.y, { hoch }); for (let k = 0; k < 6; k++) { const q = (zeit * 0.7 + k / 6) % 1, b = k * 1.05 + zeit; flaeche(Math.round((l.x + Math.cos(b) * 0.7) * K) - kx, Math.round((l.y - q * 2.2) * K) - ky, 2, 2, f, 1 - q); } } });
    }
    for (const q of S.laden) if (!q.weg) { const nah = Math.hypot(q.x - h.x, q.y - h.y) < 1.1, f = F(lohnFarbe(q.art)), arm = S.muenzen < q.preis; oval(q.x, q.y, 0.45, 0.22, 0.3); if (nah) rund(q.x, q.y, 0.85, f, 0.8, 6, 0.9); schein(q.x, q.y, 1.5, f, nah ? 0.6 : 0.3); liste.push({ y: q.y, z: () => { setze(lohnBild(q.art), q.x, q.y, { hoch: 0.2 + 0.05 * Math.sin(zeit * 3 + q.x) }); setze('muenze', q.x - 0.42, q.y + 0.62); ziffern(String(q.preis), q.x + 0.18, q.y + 0.24, F(arm ? 'ff7a6a' : 'ffe9a8')); } }); }
    if (S.brunnen && S.brunnen.voll) { const q = S.brunnen, f = F('7fd4ff'); schein(q.x, q.y - 0.8, 2.6, f, 0.55 + 0.15 * Math.sin(zeit * 3)); for (let k = 0; k < 5; k++) { const v = (zeit * 0.6 + k / 5) % 1; liste.push({ y: q.y + 1, z: () => flaeche(Math.round((q.x + Math.sin(k * 2.3 + zeit) * 0.5) * K) - kx, Math.round((q.y - 1.3 - v * 1.4) * K) - ky, 2, 2, F('d8f4ff'), 1 - v) }); } if (h2.leben < h2.voll) rund(q.x, q.y + 0.3, 0.9, f, 0.55, 6, 0.92); }
    for (const e of S.gegner) {
      const o = ort(e), n = gegnerBild(S, e), A = ARTEN[e.art]; if (!drin(o.x, o.y, 3)) continue;
      if (e.zu === 'kommt') {   // springt in den Kampf, die Vogelscheuche wächst aus dem Boden
        const v = 1 - e.t / 0.75; rund(o.x, o.y, 0.75, F('f4f6ff'), 0.5, 6, 0.86); rund(o.x, o.y, 0.75 * v, F('f4f6ff'), 0.25, 4, 1, 1); if (v < 0.45) continue; const q = (v - 0.45) / 0.55;
        if (A.steht) liste.push({ y: o.y, z: () => setze(n, o.x, o.y, { teil: Math.max(0.05, q) }) }); else liste.push({ y: o.y, z: () => setze(n, o.x - Math.cos(e.w) * (1 - q) * 2.4, o.y - Math.sin(e.w) * (1 - q) * 1.6, { hoch: Math.sin((0.35 + q * 0.65) * 3.14) * 2.1 }) }); continue;
      }
      figurschatten(o.x, o.y, e.r); const zittert = ['holt', 'duckt', 'hoch', 'erde'].includes(e.zu) || e.taumelt > 0 ? Math.sin(zeit * 60) * 0.03 : 0, x = o.x + zittert, flug = S.technik && e.wind ? Math.min(0.5, Math.hypot(e.sx, e.sy) * 0.03) : 0; if (e.glut > 0) schein(o.x, o.y - 0.5, 1.5, GLUT, 0.5); if (e.klang > 0) { const v = 1 - e.klang; rund(o.x, o.y, 0.5 + (1 - v) * 0.6, F('d6a2ff'), 0.5 + 0.5 * v, 6, 0.86); }
      const lag = e.liegt && e.zu === 'benommen' ? e.art === 'wolf' ? 2 : e.liegt : 0, figur = m => lag ? liegend(n, x, o.y, lag, m) : setze(n, x, o.y, m);
      liste.push({ y: o.y, z: () => {
        if (e.haupt) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) setze(n, x + a / K, o.y + b / K, { m: 1, f: e.panzer > 0 ? GOLD : F('b8862c') });
        figur({ hoch: flug }); if (e.blitz > 0) figur({ m: 1, a: A.gross ? 0.3 : 0.75, hoch: flug }); else if (e.zu === 'benommen') figur({ m: 1, a: 0.2, f: GOLD, hoch: flug });
        if (e.glut > 0) for (let k = 0; k < (A.gross ? 5 : 2); k++) flamme(o.x + Math.sin(k * 2.6 + e.nr) * e.r * 0.9, o.y, 0.25 + (k * 0.37 % 1) * kopfhoehe(e) * 0.5, zeit, k + e.nr, 0);
        const kopf = lag ? 1 : kopfhoehe(e); if (e.zu === 'benommen') for (let k = 0; k < 3; k++) { const q = zeit * 5 + k * 2.09; flaeche(Math.round((o.x + Math.cos(q) * 0.45) * K) - kx - 1, Math.round((o.y - kopf + Math.sin(q) * 0.16) * K) - ky, 3, 3, GOLD); }
        if (e.spur > 0) kopfzeichen('z_faehrte', o.x, o.y - kopf - 0.15, zeit);
        if (!A.gross && (e.leben < e.voll || e.panzer > 0 || e.haupt)) { const b = e.haupt ? 26 : 18, px = Math.round(o.x * K) - kx - b / 2, py = Math.round((o.y - kopf) * K) - ky; flaeche(px, py, b, 4, F('0d0b1e')); flaeche(px + 1, py + 1, Math.ceil((b - 2) * Math.max(0, e.leben) / e.voll), 2, F('e85a50')); if (e.panzer > 0) { flaeche(px, py - 3, b, 4, F('0d0b1e')); flaeche(px + 1, py - 2, Math.ceil((b - 2) * e.panzer / e.pvoll), 2, GOLD); } }
      } });
    }
    for (const q of S.glocken) { const v = q.t / q.dauer; rund(q.x, q.y, 2.1, F('d6a2ff'), 0.6, 6, 0.95); oval(q.x, q.y, 0.7, 0.36, 0.3 * (1 - v)); liste.push({ y: q.y, z: () => setze('glocke', q.x, q.y, { hoch: v * v * 6 }) }); }
    { const n = heldBild(S, w.ende, w.ruft > 0); figurschatten(h.x, h.y, 0.4); const flackert = h2.schon > 0 && h2.leben > 0 && w.ende == null && Math.floor(S.zeit / 4) % 2; for (const q of w.spuren) liste.push({ y: q.y - 0.05, z: () => setze(q.n, q.x, q.y, { m: 1, a: 0.6 * (1 - q.t / 0.28), f: F(q.f) }) }); liste.push({ y: h.y, held: 1, z: () => { if (S.g && S.g.ort === 'schulterau' && h2.liegt > 0.35) { liegend(n, h.x, h.y, 1); return; }   // am Horchtag liegt Jost mit dem Ohr im Gras
      const k = h2.kraft || 0, hx = h.x + (k > 0 && !h2.geht && !(h2.sprint > 0) ? Math.sin(zeit * 55) * 0.025 * k : 0); if (k >= 1 || k > 0 && (h2.geht || h2.sprint > 0)) for (const [r, f] of [[2, 'ffb030'], [1, 'fff6d0']]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) setze(n, hx + a * r / K, h.y + b * r / K, { m: 1, f: F(f) }); setze(n, hx, h.y); if (k > 0) setze(n, hx, h.y, { m: 1, a: 0.14 * k, f: F('ffe9a8') }); if (h2.laub > 0 && w.ende == null && !(h2.liegt > 0)) for (const [a, b, f] of [[-5, 31, 'e8b04a'], [2, 34, 'd98a4a'], [6, 29, 'b4e468']]) flaeche(Math.round(h.x * K) - kx + a, Math.round(h.y * K) - ky - b, 3, 2, F(f)); if (flackert) setze(n, h.x, h.y, { m: 1, a: 0.45, f: F('e85a50') }); if (w.glanz > 0) setze(n, h.x, h.y, { m: 1, a: w.glanz * 0.7, f: F(G.Wirkung.platzFarbe(S, 'ruf', 'ffd060')) }); } }); }
    liste.sort((a, b) => a.y - b.y); let q = 0; for (const o of liste) { while (q < steht.length && steht[q].y <= o.y) steht[q++].z(); o.z(); } while (q < steht.length) steht[q++].z();

    // ---------- Darüber: Schwünge, Geschosse, Funken, Zahlen ----------
    for (const q of w.hiebe) {
      const v = q.t / q.dauer, x = q.held ? h.x : q.x, y = (q.held ? h.y : q.y) - 0.3, f = F(q.f);
      if (q.art === 'stich') { const a = 1 - v * v, l = q.r * Math.min(1, 0.55 + v * 1.4), c = Math.cos(q.w), s = Math.sin(q.w); for (const [breit, farbe, k] of [[0.62, f, 0.75], [0.3, WEISS, 0.95]]) { const b = breit * (1 - v * 0.6) / 2, p = (u, o) => [(x + c * u - s * o) * K - kx, (y + s * u + c * o) * K - ky]; viereck([...p(0.3, b * 0.3), ...p(l * 0.72, b), ...p(0.3, -b * 0.3), ...p(l * 0.72, -b)], E, farbe, a * k, 2); viereck([...p(l * 0.72, b), ...p(l, 0), ...p(l * 0.72, -b), ...p(l, 0)], E, farbe, a * k, 2); } schein(x + c * l * 0.6, y + s * l * 0.6, 2, f, 0.5 * a); continue; }
      rund(x, y, q.r, f, 0.95, 7, 0.28 + v * 0.72, q.halb, q.w); schein(x + (q.halb > 3 ? 0 : Math.cos(q.w)), y + (q.halb > 3 ? 0 : Math.sin(q.w)), q.r, f, 0.5 * (1 - v));
    }
    for (const s of S.staemme || []) if (s.t >= 0) setze('rolle' + (Math.floor(s.t * 11) & 3), s.x, s.y + 0.1);
    for (const s of S.schuesse) {
      const y = s.y - 0.5, c = Math.cos(s.w), n = Math.sin(s.w);
      if (s.art === 'boee' || s.art === 'welle') { const boee = s.art === 'boee', R = boee ? 1.05 : 0.7, a = Math.min(1, s.t * 6); for (let k = 0; k < (boee ? 3 : 1); k++) rund(s.x - c * (R + k * 0.45), s.y - 0.25 - n * (R + k * 0.45), R * (1 - k * 0.14), F(boee ? k % 2 ? 'f4f6ff' : '7fd4ff' : 'dfe8ff'), a * (0.95 - k * 0.25), 7, 0.55, 1.15, s.w); schein(s.x, s.y, 1.6, F('a8e0ff'), 0.4); continue; }
      oval(s.x, s.y, 0.24, 0.12, 0.3); if (s.art === 'kraehe') { setze(`kraehe_lauf${Math.floor(s.t * 9) & 1}_${richtung(s.w)}`, s.x, s.y, { hoch: 0.35 }); rund(s.x, s.y, 0.36, ROT, 0.7, 6, 0.8); schein(s.x, s.y - 0.4, 1.1, ROT, 0.45); continue; }
      if (s.art === 'klinge') { rund(s.x - c * 0.5, y + 0.2 - n * 0.5, 0.75, F('ff5a5a'), 1, 7, 0.55, 1.1, s.w); schein(s.x, y, 1.4, F('ff5a5a'), 0.6); continue; }
      balken(s.x - c * 0.5, y - n * 0.5, s.w, 0.95, 0.22, F('4a1020'), 1); balken(s.x - c * 0.45, y - n * 0.45, s.w, 0.62, 0.09, F('d8a060'), 1); balken(s.x + c * 0.14, y + n * 0.14, s.w, 0.28, 0.14, WEISS, 1); balken(s.x - c * 0.48, y - n * 0.48, s.w, 0.2, 0.16, F('ff6a5a'), 1); schein(s.x, y, 1.2, F('ff6a5a'), 0.5);
    }
    for (const f of S.fallen) { const v = Math.min(1, f.t / f.dauer), n = { topf: 'topf', sack: 'sack', schwert: 'fallschwert', schlinge: 'schlinge', netz: 'netz' }[f.art]; if (f.art === 'schwert') { if (v > 0.45) setze(n, f.x, f.y, { hoch: (1 - v) * 16 }); } else { const x = f.x0 + (f.x - f.x0) * v, y = f.y0 + (f.y - f.y0) * v; oval(x, y, 0.3, 0.15, 0.3); setze(n, x, y, { hoch: 0.6 + Math.sin(v * 3.14) * 3.4 }); if (f.art === 'topf') schein(x, y - Math.sin(v * 3.14) * 3.4 - 0.6, 1.2, GLUT, 0.6); } }
    for (const q of S.falken) { const v = Math.max(0, q.t / q.dauer); if (v > 0.8) continue; const x = q.x - v * 5, y = q.y - v * 0.5; setze(`falke_lauf${Math.floor(zeit * 12) & 1}_1`, x, y, { hoch: v * 6 + 0.3 }); schein(x, y - v * 6, 1.2, F('9be564'), 0.4); }
    G.Land.darueber(Z, S, L, w, zeit);
    for (const q of w.funken) { const g = q.g || 2; flaeche(Math.round(q.x * K) - kx, Math.round((q.y - q.z) * K) - ky, g, g, F(q.f)); }
    for (const q of w.zahlen) { const v = q.t / q.dauer; ziffern(q.v, q.x, q.y - 0.75 * Math.sqrt(v) - 0.1, F(q.f), q.t < 0.06 ? q.gross + 1 : q.gross, v > 0.7 ? 1 - (v - 0.7) / 0.3 : 1); }
    if (w.blitz) schein(w.blitz.x, w.blitz.y, 8, F(w.blitz.f), Math.max(0, w.blitz.t) * 2.4);

    // Ausgabe
    const anschluss = () => { gl.bindBuffer(gl.ARRAY_BUFFER, puffer); gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(gl.getUniformLocation(prog, 't'), 0); gl.uniform2f(gl.getUniformLocation(prog, 'g'), W, H);
    [2, 2, 4, 4].reduce((o, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, WERTE * 4, o * 4); return o + n; }, 0); }; anschluss();
    const zeichnen = q => { if (!q.n) return; gl.bufferData(gl.ARRAY_BUFFER, q.d.subarray(0, q.n * 4 * WERTE), gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, q.n * 6, gl.UNSIGNED_SHORT, 0); };
    ziele.forEach((z, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, z.f); gl.viewport(0, 0, z.b, z.h); gl.clearColor(...(i ? [0.5, 0.5, 0.5] : [0.05, 0.05, 0.1]), 1); gl.clear(gl.COLOR_BUFFER_BIT);
      G.Land.untergrund(Z, S, L, zeit, i); anschluss(); zeichnen(i ? licht : bild);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(fertigP); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.bindBuffer(gl.ARRAY_BUFFER, ecken); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    [ziele[0].t, ziele[1].t].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(fertigP, 'ab'[i]), i); }); gl.uniform1f(gl.getUniformLocation(fertigP, 'r'), 0.45); const sch = w.schleier || [0, 0, 0, 0]; gl.uniform4f(gl.getUniformLocation(fertigP, 'z'), sch[0], sch[1], sch[2], sch[3]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // Schneidet ein Bild aus dem Bogen aus, für Knöpfe und Karten
  const ausschnitte = {};
  function ausschnitt(n) { if (ausschnitte[n]) return ausschnitte[n]; const s = B[n], k = document.createElement('canvas'); k.width = s[2]; k.height = s[3]; k.getContext('2d').drawImage(bogen, s[0], s[1], s[2], s[3], 0, 0, s[2], s[3]); return (ausschnitte[n] = k.toDataURL()); }
  G.Leinwand = { quendelBild, laden, groesse, malen, ausschnitt, heldBild, bereit: () => bereit, lohnBild, lohnFarbe, neueSicht: () => { kam.da = false; },
    // Stelle in Kacheln → Punkt auf dem Bildschirm, für Schilder über dem Bild
    stelle: (x, y, hoch = 0) => { const s = faktor / (window.devicePixelRatio || 1); return [(x * K - kx) * s, ((y - hoch) * K - ky) * s]; }, masse: () => ({ W, H, faktor, vierecke: bild.n, lichter: licht.n }) };
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
