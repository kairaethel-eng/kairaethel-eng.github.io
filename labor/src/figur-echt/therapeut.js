// Probe Startbild 3 „Die Behandlung“ (?heim=3, Kai 16.12.2026: „Therapeut hört sich interessant an“).
// Neben der Figur steht eine zweite Gestalt aus warmem Licht, der Therapeut: eine Hand an der Schulter, eine unter dem Arm,
// er führt den Arm der Figur langsam nach oben und zurück. Die Gestalt entsteht aus dem Hautnetz der Figur (haut/koerper), gestellt
// mit pose.js, in geordneten Punkten (shared/netz.js rows: Zeilen über die Oberfläche der Ruhelage – sie folgen dann der Haltung
// wie Nähte), in derselben Projektion wie die Figur und auf ihrer Zeichenfläche. Kleidung nur als Ton: heller Kasack, ruhigere Hose,
// Haut in Bernstein. Verdeckung über den Tiefenpuffer: erst die Netze beider Körper (ohne Farbe), dann die Punkte des Therapeuten –
// so verschwindet, was hinter der Figur oder auf seiner Rückseite liegt (der Arm der Figur liegt sichtbar vor ihm).
// Zwei Haltungen (Arm unten, Arm oben) sind vorgerechnet; dazwischen mischt der Shader (uK). Der Arm der Figur selbst wird in
// ihrem Shader gehoben (gl.js, POSE_GLSL), ihr Hautnetz für die Tiefe hier mit demselben Baustein.
import { rows } from '../shared/netz.js';
import { GEL, M3, armIK, armFrei, stelle, stellePunkt, stelleMitNormale, vorRumpf, sp, unterArmW, POSE_GLSL } from './pose.js';

const deg = Math.PI / 180;
// Die Szene: Arm der Figur (Seite x < 0, vom Betrachter links), Ort und Blickrichtung des Therapeuten, Neigung des Oberkörpers
export const TH = { seite: -1, ab0: 34, ab1: 62, ell: 18, vor: 6, t: [-132, 0, -78], psi: 38, rumpf: 9 };
// Maße der Szene im Bild (Einheiten, bei der Start-Drehung der Figur): links, rechts, oben, unten vom Körpermittelpunkt der Figur
export const TH_MASS = { links: 214, rechts: 90, oben: 214, unten: 214 };
// Armwinkel der Figur für k (0 unten … 1 oben), auf = wie weit der Arm schon gehoben ist (0 … 1)
export const armWinkel = (k, auf = 1) => [(TH.ab0 + (TH.ab1 - TH.ab0) * k) * deg * auf, TH.vor * deg * auf, TH.ell * deg * auf, TH.seite];

function szene(k) {
  const [ab, vor, ell] = armWinkel(k), pat = { arm: [null, armFrei({ ab, vor, ell })] }, pp = (p) => stellePunkt(p, pat);
  const psi = TH.psi * deg, t = TH.t, rumpf = TH.rumpf * deg;
  const Ry = M3.rot([0, 1, 0], psi), RyT = M3.tr(Ry), Rr = M3.rot([1, 0, 0], -rumpf);
  const lokal = (w) => vorRumpf(M3.mv(RyT, [w[0] - t[0], w[1] - t[1], w[2] - t[2]]), rumpf), lokR = (v) => M3.mv(Rr, M3.mv(RyT, v));
  const welt = (p) => { const q = M3.mv(Ry, p); return [q[0] + t[0], q[1] + t[1], q[2] + t[2]]; };
  // Ziele an der gestellten Figur: oben auf der Schulter, unter dem Unterarm
  const schulter = pp([-42, 138.6, -4]), unter = pp([-(GEL.E[0] + 3), GEL.E[1] - 16, GEL.E[2] + 2]);
  const z1 = { ziel: schulter, nrm: [0.1, -1, 0.15], fin: [0.6, -0.25, 0.75], pol: [-0.3, -0.6, -0.8], auto: 0.6, beuge: 0.3 };
  const z2 = { ziel: [unter[0], unter[1] - 7, unter[2]], nrm: [0.25, 1, 0], fin: [0.6, 0, 0.5], pol: [-0.5, -1, 0.3], auto: 0.8, beuge: 0.4 };
  const loese = (z, s) => { const m = (v) => (s < 0 ? sp(v) : v); return armIK({ ziel: m(lokal(z.ziel)), nrm: m(lokR(z.nrm)), fin: m(lokR(z.fin)), pol: m(lokR(z.pol)), beuge: z.beuge, auto: z.auto }); };
  const th = { arm: [loese(z1, 1), loese(z2, -1)], rumpf, kopf: M3.mm(M3.rot([1, 0, 0], 14 * deg), M3.rot([0, 1, 0], -18 * deg)), bein: [{ vor: 10 * deg, knie: 8 * deg }, { vor: -9 * deg, knie: 4 * deg }] };
  return { pat, th, welt, Ry };
}
// Kleidung nach der Ruhelage: 0 Haut · 1 Kasack · 2 Hose · 3 Schuh · 4 Saum
function kleid(p) {
  const q = [Math.abs(p[0]), p[1], p[2]], y = q[1], arm = unterArmW(q) > 0.5;
  if (y > 147) return 0;
  if (arm) return y > 94.4 ? 1 : y > 92.6 ? 4 : 0;
  if (y > -15) { if (y > 124 && p[2] > 0 && q[0] < (y - 124) * 0.4) return 0; if (y > 124 && p[2] > 0 && q[0] < (y - 124) * 0.4 + 1.8) return 4; return y < -13.2 ? 4 : 1; }
  if (y > -176) return 2;
  if (y > -177.8) return 4;
  return y > -188 ? 0 : 3;
}
const WEITE = [0, 1.5, 0.8, 0.6, 1.6]; // Kleidung sitzt etwas über der Haut
// Punkte und Netze der Gestalt in beiden Haltungen (ohne WebGL – auch für Prüfungen in Node)
export function baue(haut, spU) {
  const S0 = szene(0), S1 = szene(1), g = rows(haut, spU), n = g.pts.length / 7;
  const p0 = new Float32Array(n * 3), p1 = new Float32Array(n * 3), n0 = new Float32Array(n * 3), n1 = new Float32Array(n * 3), inf = new Float32Array(n * 4);
  let r = 0x2545F491; const rnd = () => { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; return ((r >>> 0) % 100000) / 100000; };
  for (let i = 0; i < n; i++) {
    const P = [g.pts[i * 7], g.pts[i * 7 + 1], g.pts[i * 7 + 2]], kl = kleid(P), w = WEITE[kl];
    let N = [g.pts[i * 7 + 3], g.pts[i * 7 + 4], g.pts[i * 7 + 5]];
    // Stoff fällt glatt: unter Kasack und Hose zeichnet das Kantenlicht sonst jede Mulde des Körpers nach. Die Normale wird dort zu der
    // eines glatten Rohrs gemischt (Rumpf: Ellipse um die Körperachse, Beine: je ein Rohr) – die Umrisse bleiben, die Fläche wird ruhig.
    if ((kl === 1 || kl === 4) && unterArmW([Math.abs(P[0]), P[1], P[2]]) < 0.5 && P[1] < 122) {
      const k = (P[1] < 40 ? 0.85 : 0.55) * Math.min(1, (122 - P[1]) / 18), c = [P[0] / (36 * 36), 0, (P[2] + 2) / (25 * 25)], l = Math.hypot(c[0], c[2]) || 1;
      N = [N[0] + (c[0] / l - N[0]) * k, N[1] * (1 - k), N[2] + (c[2] / l - N[2]) * k]; const m = Math.hypot(N[0], N[1], N[2]) || 1; N = [N[0] / m, N[1] / m, N[2] / m];
    } else if (kl === 2 && P[1] > -78) {
      const k = 0.85 * Math.min(1, (P[1] + 78) / 26), c = [P[0] - Math.sign(P[0]) * 17.5, 0, P[2] + 3], l = Math.hypot(c[0], c[2]) || 1;
      N = [N[0] + (c[0] / l - N[0]) * k, N[1] * (1 - k), N[2] + (c[2] / l - N[2]) * k]; const m = Math.hypot(N[0], N[1], N[2]) || 1; N = [N[0] / m, N[1] / m, N[2] / m];
    }
    const Pw = [P[0] + N[0] * w, P[1] + N[1] * w, P[2] + N[2] * w];
    [[S0, p0, n0], [S1, p1, n1]].forEach(([S, pa, na]) => {
      const [a, nn] = stelleMitNormale(Pw, N, S.th), q = S.welt(a), m = M3.mv(S.Ry, nn);
      pa[i * 3] = q[0]; pa[i * 3 + 1] = q[1]; pa[i * 3 + 2] = q[2]; na[i * 3] = m[0]; na[i * 3 + 1] = m[1]; na[i * 3 + 2] = m[2];
    });
    inf[i * 4] = kl; inf[i * 4 + 1] = (P[1] + 204) / 408; inf[i * 4 + 2] = rnd(); inf[i * 4 + 3] = rnd();
  }
  // Boden: geordnete Ringe unter dem Paar (Art 5) – warm in der Mitte, sie binden beide Gestalten an einen Ort
  const extra = [];
  const bm = [(TH.t[0] + 0) / 2, -204.5, TH.t[2] / 2];
  for (let rr = 14; rr <= 196; rr += 7) { const cnt = Math.round((2 * Math.PI * rr) / 5.2); for (let j = 0; j < cnt; j++) { const w = ((j + (Math.round(rr / 7) & 1 ? 0.5 : 0)) / cnt) * 2 * Math.PI; extra.push([bm[0] + Math.cos(w) * rr * 1.12, bm[1], bm[2] + Math.sin(w) * rr * 0.9, 5, rr / 196]); } }
  const grow = (a, k) => { const b = new Float32Array((n + extra.length) * k); b.set(a); return b; };
  const P0 = grow(p0, 3), P1 = grow(p1, 3), N0 = grow(n0, 3), N1 = grow(n1, 3), INF = grow(inf, 4);
  extra.forEach((e, j) => { const i = n + j; P0[i * 3] = P1[i * 3] = e[0]; P0[i * 3 + 1] = P1[i * 3 + 1] = e[1]; P0[i * 3 + 2] = P1[i * 3 + 2] = e[2]; N0[i * 3 + 1] = N1[i * 3 + 1] = 1; INF[i * 4] = e[3]; INF[i * 4 + 1] = e[4]; INF[i * 4 + 2] = rnd(); INF[i * 4 + 3] = rnd(); });
  const netz = (S) => { const a = stelle(haut.pos, S.th); for (let i = 0; i < a.length; i += 3) { const q = S.welt([a[i], a[i + 1], a[i + 2]]); a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } return a; };
  return { n: n + extra.length, p0: P0, p1: P1, n0: N0, n1: N1, inf: INF, m0: netz(S0), m1: netz(S1), idx: haut.idx, ruhe: haut.pos };
}

const KOPF = `#version 300 es
uniform vec2 uRes, uAnchor; uniform vec4 uView; uniform float uTilt;
vec3 blick(vec3 P){ float cw = cos(uView.w), sw = sin(uView.w); return vec3(cw*P.x + sw*P.z, P.y - P.z * uTilt, -sw*P.x + cw*P.z); }
vec2 bild(vec3 q){ vec2 s = uAnchor + vec2(q.x - uView.x, -(q.y - uView.y)) * uView.z; return vec2(s.x / uRes.x * 2. - 1., 1. - s.y / uRes.y * 2.); }
`;
const VERT = KOPF + `
in vec3 aP0; in vec3 aP1; in vec3 aN0; in vec3 aN1; in vec4 aInf;
uniform float uDpr, uK, uBau, uFade, uGr;
out vec3 vCol; out float vSize;
void main(){
  float kl = aInf.x, cw = cos(uView.w), sw = sin(uView.w);
  vec3 bern = vec3(1., .72, .36);
  if (kl > 4.5) {
    vec3 P = aP0; float a = 0., gr = 1.5; vec3 col = bern;
    { float r = aInf.y; a = (1. - r) * (1. - r) * 1.05 * smoothstep(r * .7, r * .7 + .3, uBau); col = mix(vec3(.98, .8, .55), vec3(.45, .62, .7), smoothstep(.15, .85, r)); gr = 1.45; } // Boden: warm in der Mitte, läuft nach außen aus; erscheint mit dem Therapeuten
    vec3 q = blick(P);
    vCol = col * a * uFade; vSize = max(1.6, gr * uDpr);
    gl_Position = dot(vCol, vec3(1.)) < .004 ? vec4(2., 2., 2., 1.) : vec4(bild(q), clamp((-q.z - 2.8) / 400., -.99, .99), 1.);
    gl_PointSize = vSize; return;
  }
  vec3 q = blick(mix(aP0, aP1, uK)), n = normalize(mix(aN0, aN1, uK));
  // Auftritt: von den Füßen zum Scheitel sammeln sich die Punkte aus feinem Staub (wie die Figur)
  float li = clamp(uBau * 1.9 - aInf.y * .9, 0., 1.); li = li * li * (3. - 2. * li);
  vec2 dir = vec2(aInf.z, aInf.w) - .5;
  q.xy += dir * (1. - li) * (1. - li) * (46. + aInf.w * 70.);
  vec3 nv = vec3(cw*n.x + sw*n.z, n.y, -sw*n.x + cw*n.z);
  float facing = clamp(nv.z + n.y * uTilt, -1., 1.), rim = pow(1. - clamp(facing, 0., 1.), 1.7);
  float key = clamp(dot(normalize(vec3(.5, .5, .7)), nv), 0., 1.);
  vec3 haut = vec3(1., .66, .3), hell = vec3(.97, .93, .86);
  vec3 base = kl < .5 ? haut : kl < 1.5 ? hell : kl < 2.5 ? vec3(.52, .6, .63) : kl < 3.5 ? hell * .8 : hell;
  float staerke = kl < .5 ? 1.05 : kl < 1.5 ? .9 : kl < 2.5 ? .7 : kl < 3.5 ? .8 : 1.4;
  vec3 col = base * (.15 + .4 * key) + mix(base, bern, .5) * rim * .95;
  float a = staerke * li * uFade * smoothstep(-.2, .05, facing);
  vCol = col * a; vSize = max(1.6, uGr * uDpr);
  gl_Position = dot(vCol, vec3(1.)) < .004 ? vec4(2., 2., 2., 1.) : vec4(bild(q), clamp((-q.z - 2.8) / 400., -.99, .99), 1.);
  gl_PointSize = vSize;
}`;
const FRAG = `#version 300 es
precision mediump float;
in vec3 vCol; in float vSize; out vec4 o;
void main(){
  float d = length(gl_PointCoord - .5), aa = min(.25, 1.3 / vSize), k = 1. - smoothstep(.5 - aa, .5, d);
  if (k < .003) discard;
  o = vec4(vCol * k, 0.);
}`;
// Tiefe: Netz des Therapeuten (zwei Haltungen) und Hautnetz der Figur (Arm über uArmP)
const TIEF_T = KOPF + `
in vec3 aP0; in vec3 aP1; uniform float uK;
void main(){ vec3 q = blick(mix(aP0, aP1, uK)); gl_Position = vec4(bild(q), clamp(-q.z / 400., -.99, .99), 1.); }`;
const TIEF_F = KOPF + POSE_GLSL + `
in vec3 aPos;
void main(){ vec3 n = vec3(0., 0., 1.); vec3 q = blick(armPose(aPos, aPos, n)); gl_Position = vec4(bild(q), clamp(-q.z / 400., -.99, .99), 1.); }`;
const LEER = `#version 300 es
precision mediump float; out vec4 o; void main(){ o = vec4(0.); }`;

function programm(gl, vs, fs, attrs) {
  const mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Therapeut: ' + gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Therapeut: ' + gl.getProgramInfoLog(p));
  const U = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name; U[nm] = gl.getUniformLocation(p, nm); }
  return { p, U };
}
export function therapeutStage(gl, haut) {
  const P = programm(gl, VERT, FRAG, ['aP0', 'aP1', 'aN0', 'aN1', 'aInf']), T = programm(gl, TIEF_T, LEER, ['aP0', 'aP1']), F = programm(gl, TIEF_F, LEER, ['aPos']);
  const puffer = (data, ziel = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(ziel, b); gl.bufferData(ziel, data, gl.STATIC_DRAW); return b; };
  const lege = (i, b, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); };
  let vaoP = null, vaoT = null, vaoF = null, count = 0, px0 = 0, alt = [];
  const nI = haut.idx.length;
  function neu(px) {
    alt.forEach((b) => gl.deleteBuffer(b)); alt = [];
    [vaoP, vaoT, vaoF].forEach((v) => v && gl.deleteVertexArray(v));
    // Punktabstand in Bildpunkten: am Handy feiner (hohe Pixeldichte), am PC etwas weiter
    const abstand = px >= 1.25 ? 2.15 : 1.7, B = baue(haut, abstand / px); count = B.n; px0 = px;
    const mk = (d, z) => { const b = puffer(d, z); alt.push(b); return b; };
    vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP);
    lege(0, mk(B.p0), 3); lege(1, mk(B.p1), 3); lege(2, mk(B.n0), 3); lege(3, mk(B.n1), 3); lege(4, mk(B.inf), 4);
    vaoT = gl.createVertexArray(); gl.bindVertexArray(vaoT);
    lege(0, mk(B.m0), 3); lege(1, mk(B.m1), 3); mk(B.idx, gl.ELEMENT_ARRAY_BUFFER);
    vaoF = gl.createVertexArray(); gl.bindVertexArray(vaoF);
    lege(0, mk(B.ruhe), 3); mk(B.idx, gl.ELEMENT_ARRAY_BUFFER);
    gl.bindVertexArray(null);
  }
  const blick = (Q, u) => { gl.uniform2f(Q.U.uRes, u.W, u.H); gl.uniform2f(Q.U.uAnchor, u.ax, u.ay); gl.uniform4f(Q.U.uView, u.fx, u.fy, u.s, u.sway); gl.uniform1f(Q.U.uTilt, u.tilt); };
  return {
    get count() { return count; },
    // u: W, H, ax, ay, fx, fy, s, sway, tilt, dpr · px (Maßstab des Startbilds) · k (Arm 0 … 1) · arm (uArmP der Figur) · bau, fade
    draw(u) {
      if (!vaoP || Math.abs(u.px / px0 - 1) > 0.06) neu(u.px);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.colorMask(false, false, false, false); gl.disable(gl.BLEND);
      gl.useProgram(T.p); blick(T, u); gl.uniform1f(T.U.uK, u.k); gl.bindVertexArray(vaoT); gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0);
      gl.useProgram(F.p); blick(F, u); gl.uniform4fv(F.U.uArmP, u.arm); gl.bindVertexArray(vaoF); gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0);
      gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.depthMask(false);
      gl.useProgram(P.p); blick(P, u); gl.uniform1f(P.U.uDpr, u.dpr); gl.uniform1f(P.U.uK, u.k); gl.uniform1f(P.U.uBau, u.bau); gl.uniform1f(P.U.uFade, u.fade);
      gl.uniform1f(P.U.uGr, u.px >= 1.25 ? 1.55 : 1.25);
      gl.bindVertexArray(vaoP); gl.drawArrays(gl.POINTS, 0, count);
      gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    },
  };
}
