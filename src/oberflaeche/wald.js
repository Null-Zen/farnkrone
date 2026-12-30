// So sieht der Wald aus. Der Boden ist ein Shader: Er legt Wiese, Erde, Wasser und Dickicht nach den Abstandsfeldern aneinander
// und hebt den Waldboden um eine kleine Böschung an. Bäume, Büsche und Blumen verteilt plan() einmal je Wald.
(function (G) {
  'use strict';
  const K = 28, HOCH = 15 / K;   // so hoch liegt der Waldboden über dem Weg
  const RAUSCHEN = `float h(ivec2 p){uvec2 q=uvec2(p+8192);uint n=q.x*374761393u+q.y*668265263u;n=(n^(n>>13))*1274126177u;return float((n^(n>>16))&65535u)/65535.;}
float vn(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+ivec2(1,0)),f.x),mix(h(i+ivec2(0,1)),h(i+ivec2(1,1)),f.x),f.y);}`;
  // Feld: r Abstand zum Waldsaum, g zum Ufer, b zum Rand der Erde, a: 1 seicht, -1 stehendes Wasser
  const KOPF = `#version 300 es
precision highp float;precision highp int;uniform sampler2D f;uniform sampler2D t;uniform ivec2 k;uniform vec4 g;uniform vec2 karte;uniform float zeit;in vec2 u;out vec4 o;
${RAUSCHEN}
vec4 feld(ivec2 p){return texture(f,(vec2(p)+.5)/28./karte);}`;
  const FB = KOPF + `
uniform ivec2 b[6];const int H=15;
vec3 T(int n,ivec2 p){return texelFetch(t,b[n]+((p%256)+256)%256,0).rgb;}
float w(ivec2 p){return (vn(vec2(p)/9.)-.5)*.34+(h(p/ivec2(2,3))-.5)*.1;}
void main(){ivec2 p=ivec2(int(gl_FragCoord.x),int(g.y)-1-int(gl_FragCoord.y))+k,q=p+ivec2(0,H);vec3 c;
float R=feld(q).r+w(q);
if(R<0.){float r=-R;c=r<.42+(vn(vec2(q)/6.)-.5)*.5?T(0,q)*vec3(.86,.9,.88):T(1,q);if(feld(q+ivec2(0,6)).r>.05){if(r<.075)c=vec3(.66,.87,.38);}else{float a=h(ivec2(q.x/2,3))*.13;if(r<.03+a)c=mix(c,vec3(.5,.76,.34),.75);}vec4 W=feld(q);
if(W.g>.02){c=T(3,q-ivec2(0,int(zeit*34.)))*vec3(.8,.86,.92);if(W.g<.16)c=vec3(.56,.82,.86);else if(feld(q-ivec2(0,6)).g<=.02)c=vec3(.2,.2,.34);}
else if(W.g>-.1)c*=.72;
o=vec4(c,1.);return;}
vec4 F=feld(p);float r=F.r+w(p);
if(r<0.){int d=1;for(;d<H;d++){ivec2 a=q-ivec2(0,d);if(feld(a).r+w(a)<0.)break;}
int l=3+int(h(ivec2(p.x/2,7))*4.);if(d<l)c=d<2?vec3(.52,.77,.34):vec3(.3,.58,.28);else if(d==l)c=vec3(.13,.32,.22);else{c=texelFetch(t,b[5]+ivec2(((p.x%256)+256)%256,min(15,d)),0).rgb;if(d<l+3)c*=.72;}
if(F.g>.02)c=T(3,p-ivec2(0,int(zeit*60.)))*.9+(h(ivec2(p.x/2,p.y/3+int(zeit*14.)))>.7?.18:0.);
o=vec4(c,1.);return;}
float e=F.b+w(p)*.9;
if(F.g>0.){bool still=F.a<-.5;c=still?T(4,p+ivec2(int(sin(zeit*.7)*3.),0)):T(3,p-ivec2(0,int(zeit*34.)));float s=F.g+(vn(vec2(p)/7.+vec2(0.,zeit*.4))-.5)*.12;
if(F.a>.45)c=mix(T(2,p)*vec3(.62,.86,.98),c,.42)+.05;
float n=feld(p-ivec2(0,6)).g;if(n<=0.&&F.a<.45)c=n>-.12&&feld(p-ivec2(0,3)).g>0.?vec3(.17,.26,.44):vec3(.37,.25,.22);else if(s<.13)c=vec3(.83,.95,.97);else if(s<.24)c=mix(c,vec3(.55,.83,.93),.6);
o=vec4(c,1.);return;}
bool ufer=F.g>-.34+w(p);if(ufer)e=max(e,.05);
if(e>0.){c=T(2,p);if(ufer&&F.b<0.)c*=vec3(.93,.92,.95);float n=feld(p-ivec2(0,3)).b+w(p-ivec2(0,3))*.9;if(n<=0.&&!ufer)c*=vec3(.66,.63,.7);else if(e<.09)c*=vec3(.88,.85,.86);}
else{c=T(0,p);float n=feld(p+ivec2(0,2)).b+w(p+ivec2(0,2))*.9;if(n>0.)c=vec3(.27,.53,.27);else if(e>-.11)c=c*1.07+.02;}
if(feld(p-ivec2(0,9)).r+w(p-ivec2(0,9))<0.||feld(p-ivec2(8,5)).r+w(p-ivec2(8,5))<0.)c*=vec3(.7,.76,.88);
o=vec4(c,1.);}`;
  // Licht: im Dickicht dunkel, auf dem Weg wandernde Sonnenflecken, darüber schräge Strahlen
  const FL = KOPF + `
void main(){vec2 p=vec2(gl_FragCoord.x,g.w-gl_FragCoord.y)*2.+vec2(k);float r=texture(f,(p+vec2(0.,14.))/28./karte).r;
vec3 c=mix(vec3(1.),vec3(.4,.5,.66),smoothstep(.5,6.5,-r));vec2 q=p/92.+vec2(zeit*.022,-zeit*.013);float s=vn(q)*.6+vn(q*2.7+3.)*.4;
c*=mix(vec3(.84,.88,.97),vec3(1.1,1.07,.98),smoothstep(.4,.56,s));
float a=vn(vec2((p.x+p.y*.62)/46.,zeit*.07))*vn(vec2((p.x+p.y*.62)/17.,zeit*.11+9.));c+=vec3(.36,.33,.17)*smoothstep(.3,.62,a)*(.55+.45*vn(p/120.));
o=vec4(c*.5,1.);}`;

  let boden = null, helligkeit = null, felder = null, fuer = null;
  const plaene = new WeakMap();
  function plan(Z, L) {
    let p = plaene.get(L); if (p) return p; const { wuerfel: z } = Z, W = G.Wald, lesen = (n, x, y) => W.lesen(L, L[n], x, y), rausch = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (z(i, j, s) * (1 - u) + z(i + 1, j, s) * u) * (1 - v) + (z(i, j + 1, s) * (1 - u) + z(i + 1, j + 1, s) * u) * v; };
    p = { flach: [], steht: [], kronen: [], rauch: [] };
    // Erde: am Weg entlang und in großen Flecken auf den Plätzen
    const b = L.fb, h = L.fh, d = new Float32Array(b * h * 4), teiche = L.raeume.filter(r => L.themen[r.art] === 'tuempel'); for (let j = 0; j < h; j++) for (let i = 0; i < b; i++) { const k = j * b + i, x = (i + 0.5) / L.F, y = (j + 0.5) / L.F; let e = 1.35 - L.spur[k]; for (const r of L.raeume) { const q = Math.hypot((x - r.mx) / r.rx, (y - r.my) / r.ry); if (q < 1.2) e = Math.max(e, Math.min((0.66 - q) * r.ry * 0.7 + (rausch(x / 2.6, y / 2.2, L.saat) * 0.75 + rausch(x / 1.1, y / 1, 9) * 0.25 - 0.6) * 4.4, (L.rand[k] - 1) * 0.9)); } d[k * 4] = L.rand[k]; d[k * 4 + 1] = L.nass[k]; d[k * 4 + 2] = Math.max(-4, Math.min(4, e)); d[k * 4 + 3] = L.seicht[k] ? 1 : teiche.some(r => Math.hypot((x - r.mx) / r.rx, (y - r.my) / r.ry) < 1) ? -1 : 0; }
    p.feld = d; const erde = (x, y) => { const i = Math.max(0, Math.min(b - 1, Math.floor(x * L.F))), j = Math.max(0, Math.min(h - 1, Math.floor(y * L.F))); return d[(j * b + i) * 4 + 2]; };
    const steht = (n, x, y, o) => p.steht.push(Object.assign({ n, x, y }, o)), entfernt = (x, y, m) => L.objekte.every(q => W.naehe(q, x, y) > q.r + m) && L.bruecken.every(q => Math.abs(q.x - x) > 2.4 || Math.abs(q.y - y) > 2);
    // Der Weg und die Plätze: Büschel, Blumen in Flecken, Farne am Fuß der Böschung. Nichts davon sieht wie ein Hindernis aus
    for (let j = 0; j < h / L.F / 0.62; j++) for (let i = 0; i < b / L.F / 0.62; i++) {
      const x = (i + z(i, j, 11)) * 0.62, y = (j + z(i, j, 12)) * 0.62, r = lesen('rand', x, y); if (r < 0.12 || lesen('nass', x, y) > -0.45) continue; const e = erde(x, y), q = z(i, j, 13), bl = rausch(x / 3.4, y / 3, 5);
      if (e > -0.12) { continue; } if (!entfernt(x, y, 0.25)) continue;
      if (bl > 0.62 && q < 0.42) steht(`blume${Math.floor(z(i, j, 14) * 4)}_${Math.floor(rausch(x / 7, y / 7, 6) * 4.99)}`, x, y); else if (q < (e > -0.5 ? 0.34 : 0.2)) steht(q < 0.02 ? 'klee' : 'halm' + Math.floor(z(i, j, 14) * 4), x, y); else if (r < 0.75 && q > 0.95) steht('farn' + Math.floor(z(i, j, 14) * 3), x, y);
    }
    // Der Wald: nichts, was hoch ist, darf den Weg verdecken. Deshalb stehen südlich davon erst Büsche, dann Bäume
    const verdeckt = (x, y, halb, unten, oben, m) => { for (let a = -halb; a <= halb; a += halb / 2) for (let c = unten; c <= oben; c += 0.7) if (lesen('rand', x + a, y - c) > m) return true; return false; }, besetzt = [];
    for (let j = -4; j < L.hoch / 1.35 + 9; j++) for (let i = -10; i < L.breit / 1.9 + 10; i++) {
      const x = (i + (j % 2 ? 0.5 : 0) + (z(i, j, 21) - 0.5) * 0.75) * 1.9, y = (j + (z(i, j, 22) - 0.5) * 0.7) * 1.35, r = lesen('rand', x, y); if (r > -0.75 || lesen('nass', x, y) > -1) continue; const q = z(i, j, 23), hain = rausch(x / 13, y / 11, 8), nadel = hain > 0.6, art = nadel ? (q < 0.8 ? 'tanne' + (i & 1) : 'baum1') : hain < 0.27 ? (q < 0.65 ? 'birke' + (i & 1) : 'baum0') : 'baum' + Math.floor(q * 2.99);
      const [halb, unten, oben] = art[0] === 't' ? [1.15, 0.7, 4.2] : art[1] === 'i' ? [1.15, 2.2, 4.3] : [2, 1.8, 4.6]; if (!verdeckt(x, y, halb, unten + HOCH, oben + HOCH, 0.15) && !(r > -1.1 && lesen('rand', x, y - 1) > 0)) { steht(art, x, y, { baum: true, hoch: HOCH }); if (r > -4) besetzt.push([x, y]); }
    }
    for (let j = 0; j < L.hoch / 0.7; j++) for (let i = 0; i < L.breit / 0.8; i++) {
      const x = (i + z(i, j, 31) * 0.9) * 0.8, y = (j + z(i, j, 32) * 0.9) * 0.7, r = lesen('rand', x, y); if (r > -0.4 || r < -5 || lesen('nass', x, y) > -0.5) continue; const q = z(i, j, 33), nah = besetzt.some(([a, c]) => Math.abs(a - x) < 0.6 && Math.abs(c - y) < 0.4); if (nah) continue;
      if (r < -0.7 && q < 0.4 && !verdeckt(x, y, 0.8, 0.2 + HOCH, 1 + HOCH, 0.1)) steht('busch' + (q < 0.03 ? 4 : q < 0.07 ? 5 : Math.floor(z(i, j, 34) * 4)), x, y, { hoch: HOCH }); else if (q < 0.55) steht('farn' + Math.floor(z(i, j, 34) * 3), x, y, { hoch: HOCH }); else if (q < 0.7) steht(q < 0.62 ? 'halm3' : `blume${Math.floor(z(i, j, 35) * 4)}_${Math.floor(rausch(x / 7, y / 7, 6) * 4.99)}`, x, y, { hoch: HOCH }); else if (q > 0.985 && r < -0.9 && !verdeckt(x, y, 0.8, HOCH, 1.3 + HOCH, 0)) steht(['findling0', 'stumpf', 'riesenpilz', 'findling1'][Math.floor(z(i, j, 34) * 4)], x, y, { hoch: HOCH });
    }
    // Am Wasser: Schilf, Seerosen, Trittsteine in den Furten
    for (let j = 0; j < L.hoch / 0.9; j++) for (let i = 0; i < L.breit / 0.9; i++) { const x = (i + z(i, j, 41)) * 0.9, y = (j + z(i, j, 42)) * 0.9, n = lesen('nass', x, y), q = z(i, j, 43); if (n < 0.02 || !entfernt(x, y, 0.6)) continue; const s = L.seicht[Math.floor(y * L.F) * b + Math.floor(x * L.F)], land = lesen('rand', x, y) > 0; if (s) { if (q < 0.55 && n > 0.25) p.flach.push({ n: 'trittstein', x, y }); } else if (n < 0.4 && q < 0.4) steht('schilf', x, y, { hoch: land ? 0 : HOCH }); else if (n > 0.6 && q < 0.35 && land && teiche.length) p.flach.push({ n: 'seerose', x, y, wiegt: q * 20 }); }
    // Ein Wegweiser, wo es zur Truhe abgeht
    { const l = L.pfade.neben, q = l[Math.min(l.length - 1, 16)], v = l[Math.min(l.length - 1, 18)], w = Math.atan2(v[1] - q[1], v[0] - q[0]); let m = null; for (const s of [1, -1]) for (let a = 1.6; a < 3; a += 0.2) { const x = q[0] - Math.sin(w) * a * s, y = q[1] + Math.cos(w) * a * s, r = lesen('rand', x, y); if (!m && r > 0.2 && r < 0.5) m = [x, y]; } if (m) { p.steht = p.steht.filter(o => Math.hypot(o.x - m[0], o.y - m[1]) > 0.7 || o.baum); steht('wegweiser', m[0], m[1]); } }
    for (const o of L.objekte) p.steht.push({ n: o.art === 'birke' ? 'birke' + (o.k & 1) : o.art, x: o.x, y: o.y, o, sicht: 1 }); for (const q of L.bruecken) { p.flach.push({ n: 'bruecke', x: q.x, y: q.y, zuletzt: 1 }); steht('gelaender', q.x, q.y + 1.5); }
    p.flach.sort((a, c) => (a.zuletzt || 0) - (c.zuletzt || 0)); p.steht.sort((a, c) => a.y - c.y); plaene.set(L, p); return p;
  }
  // Steht jemand hinter dieser Krone? Dann wird sie durchsichtig
  const dahinter = (S, x, y, halb, unten, oben) => { const l = S.gegner; const da = o => Math.abs(o.x - x) < halb && o.y < y - 0.1 && o.y > y - oben; if (da(S.held)) return true; for (const e of l) if (da(e)) return true; for (const s of S.schuesse) if (da(s)) return true; return false; };

  G.Orte = Object.assign(G.Orte || {}, { wald: {
    licht: [0.5, 0.5, 0.5],
    einrichten(Z) { boden = Z.programm(Z.FV, FB); helligkeit = Z.programm(Z.FV, FL); fuer = null; },
    // stufe 0: Boden, 1: Licht
    untergrund(Z, S, L, zeit, stufe) {
      const gl = Z.gl(), P = stufe ? helligkeit : boden, u = n => gl.getUniformLocation(P, n), B = Z.B();
      if (fuer !== L) { if (felder) gl.deleteTexture(felder); fuer = L; felder = Z.textur(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, L.fb, L.fh, 0, gl.RGBA, gl.FLOAT, plan(Z, L).feld); }
      gl.disable(gl.BLEND); gl.useProgram(P); for (const i of [1, 2, 3]) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER, Z.ecken()); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, felder); gl.uniform1i(u('f'), 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, Z.bogen()); gl.uniform1i(u('t'), 0); gl.uniform2i(u('k'), Z.kx, Z.ky); gl.uniform4f(u('g'), Z.W, Z.H, Z.W / 2, Z.H / 2); gl.uniform2f(u('karte'), L.breit, L.hoch); gl.uniform1f(u('zeit'), zeit % 600);
      if (!stufe) gl.uniform2iv(u('b[0]'), ['wiese', 'dickicht', 'erde', 'bach', 'teich', 'hang'].flatMap(n => B['grund_' + n].slice(0, 2))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    boden(Z, S, L, w, zeit) {
      const p = plan(Z, L), { setze, oval, schein, drin } = Z, aus = [], l = p.steht;
      for (const o of p.flach) if (drin(o.x, o.y, 3)) setze(o.n, o.x, o.y + (o.wiegt ? Math.sin(zeit * 1.3 + o.wiegt) * 0.03 : 0));
      let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].y < Z.y0 - 1) a = m + 1; else b = m; }
      // Schatten zuerst, damit sie unter allem liegen
      const da = []; for (; a < l.length && l[a].y < Z.y1 + 6; a++) { const o = l[a]; if (o.x > Z.x0 - 3 && o.x < Z.x1 + 3) da.push(o); }
      for (const o of da) if (o.o && !S.truemmer.includes(o.o.k)) { const q = o.o; oval(o.x + 0.16 + (q.laengs ? 0.15 : 0), o.y + 0.12, (q.laengs ? q.r : q.r + q.l) * 1.3 + 0.12, (q.laengs ? q.r + q.l : q.r) * 0.85 + 0.1, 0.3); } else if (o.baum) oval(o.x + 0.5, o.y - HOCH + 0.1, 1.5, 0.7, 0.28); else if (o.n[0] === 'b' && o.n[1] === 'u') oval(o.x + 0.1, o.y - HOCH + 0.05, 0.75, 0.32, 0.25);
      for (const o of da) {
        const q = o.o; if (q && S.truemmer.includes(q.k)) { for (const [i, x, y] of [[0, -0.4, 0], [1, 0.4, 0.15], [2, 0, 0.35], [0, 0.15, -0.25]]) setze('schutt' + i, o.x + x, o.y + y); continue; }
        if (o.baum && o.n[0] === 'b' || o.n.startsWith('birke')) {
          const wiegt = Math.sin(zeit * 0.9 + o.x) * 0.03; let v = 1; if (!q && o.y - Z.held.y < 6) v = dahinter(S, o.x, o.y - HOCH, 1.6, 1.5, 4.4) ? 0.35 : 1; if (q) v = dahinter(S, o.x, o.y, 1.25, 1.5, 4.3) ? 0.3 : 1;
          o.sicht = (o.sicht ?? 1) + (v - (o.sicht ?? 1)) * 0.12; aus.push({ y: o.y, z: () => { setze(o.n + '_stamm', o.x, o.y, { hoch: o.hoch || 0 }); setze(o.n + '_krone', o.x + wiegt, o.y, { hoch: o.hoch || 0, a: o.sicht }); } }); continue;
        }
        const verdeckt = q && q.hoch && Math.abs(Z.held.x - o.x) < q.r + 0.3 && Z.held.y < o.y && Z.held.y > o.y - 1.9 ? 0.6 : 1; aus.push({ y: o.y, z: () => setze(o.n, o.x, o.y, { hoch: o.hoch || 0, a: verdeckt }) });
      }
      if (S.zu) L.sperren[S.zu].forEach((q, i) => { if (i % 2 === 0 && drin(q.x, q.y, 2)) aus.push({ y: q.y, z: () => setze('dornen', q.x, q.y) }); });
      for (const u of S.urnen) if (drin(u.x, u.y, 1)) { oval(u.x + 0.06, u.y + 0.04, 0.4, 0.2, 0.3); aus.push({ y: u.y, z: () => setze('krug', u.x, u.y) }); }
      if (S.truhe) { const t = S.truhe; oval(t.x, t.y + 0.1, 0.7, 0.35, 0.3); aus.push({ y: t.y, z: () => setze(t.offen ? 'truheoffen' : 'truhe', t.x, t.y) }); schein(t.x, t.y - 0.3, 2.2, Z.F('ffd060'), t.offen ? 0.5 : 0.25 + 0.1 * Math.sin(zeit * 3)); }
      // Wurzeln, die aus dem Boden brechen und wieder versinken
      for (const s of S.wurzeln) if (s.t < 0.1) aus.push({ y: s.y + 0.4, z: () => setze('wurzelspitze', s.x, s.y + 0.4, { teil: Math.max(0.1, 1 - s.t * 10) }) });
      for (const q of w.wurzeln) { const v = q.t < 0.35 ? 1 : 1 - (q.t - 0.35) / 0.3; if (v > 0.05) aus.push({ y: q.y + 0.4, z: () => setze('wurzelspitze', q.x, q.y + 0.4, { teil: v }) }); }
      return aus.sort((x, y) => x.y - y.y);
    },
    // Fallende Blätter und Blütenstaub, hängen nur von der Zeit ab
    darueber(Z, S, L, w, zeit) {
      const { flaeche, F, W, H } = Z, m = (a, n) => ((a % n) + n) % n;
      for (let i = 0; i < 26; i++) { const q = i * 97.3, x = m(q * 13 + zeit * (9 + i % 5 * 3) + Math.sin(zeit * 1.1 + i) * 14 - Z.kx, W + 40) - 20, y = m(q * 7 + zeit * (12 + i % 7 * 2) - Z.ky, H + 40) - 20, f = i % 4; if (f === 0) { const k = Math.sin(zeit * 3 + i) > 0; flaeche(Math.round(x), Math.round(y), k ? 4 : 2, k ? 2 : 3, F(['e8b04a', 'b4e468', 'd98a4a'][i % 3])); flaeche(Math.round(x) + 1, Math.round(y) + (k ? 2 : 3), 2, 1, F('8c5a34'), 0.7); } else flaeche(Math.round(x), Math.round(m(y + Math.sin(zeit * 0.7 + i * 2) * 20, H)), 2, 2, F('fff6c0'), 0.3 + 0.3 * Math.sin(zeit * 1.7 + i)); }
    }
  } });
})(globalThis.Farnkrone = globalThis.Farnkrone || {});
