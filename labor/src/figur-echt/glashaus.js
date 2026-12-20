// Entwurf „Das Haus ordnet, der Körper führt“ (?haus=1, 20.12.2026, Go Kai: „go für deine letzte Idee … als eigenen Entwurf“).
// Um die Behandlung des Startbilds steht ein Haus aus Glas und Licht: die Rückwand mit Giebel hinter den Gestalten (nichts kreuzt sie),
// die Dachlinie doppelt in Bernstein, Kanten, die zum Betrachter hin auslaufen (offene Front), eine Tür rechts, das Fenster der Szene
// liegt in dieser Wand, die Lampe hängt am Dach. Die Wand leuchtet leise wie Glas im Lampenlicht.
// Gezeichnet wird auf der Zeichenfläche der Figur, vor ihr (draw: u.vor) – die glatten Körper verdecken, was hinter ihnen liegt.
// Projektion wie der Therapeut (therapeut.js, blick/bild): Bildschirm = Anker + (Punkt − Blickpunkt) · Maßstab, Drehung um die
// Hochachse, y − z · Neigung. Körper-Einheiten: Mitte der Figur x = 0, y nach oben, z zum Betrachter; Boden der Szene bei −207.
// Vier Teile führen zu den vier Themen (Kennzahl „Teil“): 1 Dach · 2 Fenster · 3 Tür · 4 Figur.

const Y0 = -207, ZB = -334, XL = -203, XR = 492, YE = 192, RISE = 80, OV = 14; // Boden, Rückwand, linke und rechte Wand, Traufe, Dachhöhe, Dachüberstand
const XM = (XL + XR) / 2, HALB = (XR - XL) / 2, YR = YE + RISE;
const FEN = { x0: -176, x1: -72, y0: 34, y1: 170 }; // Fenster der Szene (therapeut.js, FEN) – liegt in der Rückwand
const LAM = [94, 196, -24];                         // Lampe der Szene (therapeut.js, LAM)
const TUER = { x0: 318, x1: 438, y1: 166 }, BLATT = [-0.26, 0.966]; // Türöffnung in der Rückwand; Türblatt: am rechten Pfosten, steht offen in den Raum (x, z je Einheit Breite)
const dach = (x) => YR - Math.abs(x - XM) / HALB * RISE;

// Maße der Projektion für das Layout (Blick des Sitzbilds: Drehung 0,52, Neigung 0,16) – links, rechts, oben, unten um die Körpermitte
export const GH_MASS = { links: 351, rechts: 277, oben: 332, unten: 212 }; // mit dem kleinen Wiegen der Szene (± 0,021 um die Hochachse)
// Orte der vier Teile für die antippbaren Flächen: je Teil zwei Ecken (unten links, oben rechts) im Raum der Figur
export const GH_ORTE = [
  { teil: 1, a: [XM - 215, YE + 24, ZB], b: [XM + 215, YR + 6, ZB] },
  { teil: 2, a: [FEN.x0 - 14, FEN.y0 - 14, ZB], b: [FEN.x1 + 14, FEN.y1 + 14, ZB] },
  { teil: 3, a: [TUER.x0 - 8, Y0, ZB], b: [TUER.x1 + 30, TUER.y1 + 10, ZB] },
  { teil: 4, a: [-52, -150, 30], b: [84, 206, 30] },
];
// Ort im Raum → Bildschirm (CSS-Bildpunkte der Bühne); u: ax, ay, fx, fy, s, sway, tilt
export const ghBild = (u, P) => { const cw = Math.cos(u.sway), sw = Math.sin(u.sway); return [u.ax + (cw * P[0] + sw * P[2] - u.fx) * u.s, u.ay - (P[1] - P[2] * u.tilt - u.fy) * u.s]; };

const AMBER = [0.91, 0.61, 0.19], BONE = [0.894, 0.89, 0.847], KEY = [1, 0.85, 0.63];

// Strecken des Hauses: a, b (Raum), Farbe, Breite (CSS-Bildpunkte), Helligkeit am Anfang und Ende, Reihenfolge beim Aufbau (0 … 1),
// Teil (0 = keiner), hi = zusätzliche Helligkeit, wenn der Teil gewählt ist
export function hausStrecken() {
  const S = [], seg = (a, b, col, w, f0, f1, ord, teil = 0, hi = 0) => S.push({ a, b, col, w, f0, f1, ord, teil, hi });
  const xa = XL - OV, xb = XR + OV, ya = dach(xa), yb = dach(xb);
  // 1 · Giebel der Rückwand: die Dachlinie doppelt in Bernstein – daran liest man sofort das Haus
  seg([xa, ya, ZB], [XM, YR, ZB], AMBER, 2.4, 1.08, 1.08, 0.1, 1, 0.9); seg([xb, yb, ZB], [XM, YR, ZB], AMBER, 2.4, 1.08, 1.08, 0.1, 1, 0.9);
  seg([xa + 9, ya - 7, ZB], [XM, YR - 9.2, ZB], AMBER, 1.2, 0.5, 0.5, 0.16, 1, 0.6); seg([xb - 9, yb - 7, ZB], [XM, YR - 9.2, ZB], AMBER, 1.2, 0.5, 0.5, 0.16, 1, 0.6);
  // 2 · Wände und Boden der Rückwand: leise, sie liegen hinter den Gestalten
  seg([XL, Y0, ZB], [XL, YE, ZB], BONE, 1.4, 0.5, 0.42, 0, 0); seg([XR, Y0, ZB], [XR, YE, ZB], BONE, 1.4, 0.5, 0.42, 0, 0);
  seg([XL, Y0, ZB], [XR, Y0, ZB], BONE, 1.3, 0.4, 0.4, 0, 0);
  // 3 · Kanten zum Betrachter hin: sie laufen aus (offene Front) – Boden und Traufe links, First; rechts verlassen sie das Bild
  const vor = (x, y, len, col, w, f, ord, teil = 0, hi = 0) => { const n = 6; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, g = (t) => f * Math.pow(1 - t, 1.5); seg([x, y, ZB + len * t0], [x, y, ZB + len * t1], col, w, g(t0), g(t1), ord + 0.1 * t0, teil, hi * (1 - t0)); } };
  vor(XL, Y0, 190, BONE, 1.3, 0.46, 0.2); vor(XR, Y0, 44, BONE, 1.3, 0.4, 0.2);
  vor(xa, ya, 200, AMBER, 1.6, 0.7, 0.26, 1, 0.6); vor(xb, yb, 40, AMBER, 1.6, 0.6, 0.26, 1, 0.6);
  vor(XM, YR, 250, AMBER, 1.9, 0.9, 0.26, 1, 0.7);
  // 4 · Die Lampe hängt am Dach: ihr Kabel reicht im Bild bis an die Dachlinie der Rückwand (Blick des Sitzbilds: Drehung 0,52, Neigung 0,16;
  //     die Lampe hängt weiter vorn als die Wand – ihr Kabel endet dort, wo es im Bild die Dachlinie trifft, und läuft nach oben aus)
  { const cw = Math.cos(0.52), sw = Math.sin(0.52), xw = (cw * LAM[0] + sw * LAM[2] - sw * ZB) / cw, yTop = dach(xw) - ZB * 0.16 + LAM[2] * 0.16;
    seg([LAM[0], LAM[1] + 30, LAM[2]], [LAM[0], yTop, LAM[2]], BONE, 1.1, 0.36, 0.16, 0.5); }
  // 5 · Tür in der Rückwand: Zarge, offenes Blatt mit Klinke
  { const { x0, x1, y1 } = TUER, w = x1 - x0, bx = x1 + BLATT[0] * w, bz = ZB + BLATT[1] * w, c = KEY;
    seg([x0, Y0, ZB], [x0, y1, ZB], c, 1.7, 0.72, 0.72, 0.36, 3, 0.9); seg([x0, y1, ZB], [x1, y1, ZB], c, 1.7, 0.72, 0.72, 0.4, 3, 0.9); seg([x1, y1, ZB], [x1, Y0, ZB], c, 1.7, 0.72, 0.72, 0.44, 3, 0.9);
    seg([x1, y1, ZB], [bx, y1, bz], c, 1.3, 0.6, 0.5, 0.48, 3, 0.8); seg([bx, y1, bz], [bx, Y0, bz], c, 1.3, 0.5, 0.5, 0.5, 3, 0.8); seg([bx, Y0, bz], [x1, Y0, ZB], c, 1.3, 0.5, 0.6, 0.52, 3, 0.8);
    const kx = x1 + BLATT[0] * w * 0.8, kz = ZB + BLATT[1] * w * 0.8, ky = Y0 + (y1 - Y0) * 0.5; seg([kx, ky, kz], [kx - 5, ky, kz + 18], c, 2.2, 0.9, 0.9, 0.56, 3, 0.8); }
  // 6 · Fenster: ein Rahmen aus Licht um das Fenster der Szene – nur zu sehen, wenn der Teil gewählt ist
  { const { x0, x1, y0, y1 } = FEN, d = 9, z = ZB + 2; const P = [[x0 - d, y0 - d - 4, z], [x1 + d, y0 - d - 4, z], [x1 + d, y1 + d, z], [x0 - d, y1 + d, z]];
    P.forEach((p, i) => seg(p, P[(i + 1) % 4], KEY, 1.6, 0, 0, 0.6, 2, 1.2)); }
  // 7 · Figur: ein Ring am Boden um Liege und Figur – nur zu sehen, wenn der Teil gewählt ist
  { const n = 40, cx = 6, cz = 34, rx = 128, rz = 96; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
    seg([cx + Math.cos(a0) * rx, Y0 + 1, cz + Math.sin(a0) * rz], [cx + Math.cos(a1) * rx, Y0 + 1, cz + Math.sin(a1) * rz], KEY, 1.6, 0, 0, 0.7, 4, 1.2); } }
  return S;
}

const VERT = `#version 300 es
in vec3 aA; in vec3 aB; in vec4 aK; in vec4 aC; in vec3 aF;
uniform vec2 uRes, uAnchor; uniform vec4 uView; uniform float uTilt, uBau, uLicht, uFade; uniform vec2 uTeil; uniform vec3 uTeilC;
out vec3 vCol; out float vQ; out vec2 vW;
vec2 pr(vec3 P){ float cw = cos(uView.w), sw = sin(uView.w); return uAnchor + vec2(cw*P.x + sw*P.z - uView.x, -(P.y - P.z * uTilt - uView.y)) * uView.z; }
void main(){
  vec2 a = pr(aA), b = pr(aB), d = b - a; float len = max(length(d), .001); vec2 dir = d / len, n = vec2(-dir.y, dir.x);
  float t = aK.x, halb = aK.z * .5 + 4.5;                                  // Kern + weicher Schein (CSS-Bildpunkte)
  vec2 p = mix(a, b, t) + dir * (t * 2. - 1.) * aK.z * .5 + n * aK.y * halb; // Enden um die halbe Breite verlängert: Ecken schließen
  float an = abs(aC.a - uTeil.x) < .5 ? uTeil.y : 0.;
  float hell = mix(aF.x, aF.y, t) * mix(.42, 1., uLicht) * (1. + .9 * an) + aF.z * an;
  vec3 col = mix(mix(vec3(.5, .71, .88), aC.rgb, .25 + .75 * uLicht), uTeilC, an * .85);
  float da = smoothstep(0., .1, uBau * 1.2 - aK.w - t * .12);                 // Aufbau: die Linien zeichnen sich der Reihe nach
  vCol = col * hell * da * uFade; vQ = aK.y * halb; vW = vec2(aK.z * .5, halb);
  gl_Position = dot(vCol, vec3(1.)) < .002 ? vec4(2., 2., 2., 1.) : vec4(p.x / uRes.x * 2. - 1., 1. - p.y / uRes.y * 2., 0., 1.);
}`;
const FRAG = `#version 300 es
precision mediump float;
in vec3 vCol; in float vQ; in vec2 vW; out vec4 o;
void main(){
  float d = abs(vQ), kern = 1. - smoothstep(vW.x - .55, vW.x + .55, d), r = d / vW.y, schein = (1. - r) * (1. - r) * .3;
  o = vec4(vCol * (kern + schein), 0.);
}`;

// Wand aus Glas: das Licht der Lampe liegt weich auf der Rückwand (am hellsten nahe der Lampe), zwei leise Glanzstreifen wie auf einer
// Scheibe; Fenster und Türöffnung bleiben Nacht. Je Bildpunkt gerechnet – die Wand ist eine Ebene, ihr Ort folgt aus dem Bildpunkt.
const WAND_VERT = `#version 300 es
in vec2 aQ; void main(){ gl_Position = vec4(aQ, 0., 1.); }`;
const WAND_FRAG = `#version 300 es
precision highp float;
uniform vec2 uAnchor; uniform vec4 uView; uniform float uTilt, uDpr, uHoch, uLicht, uFade, uBau; uniform vec2 uTeil; uniform vec3 uTeilC;
out vec4 o;
const float Y0 = ${Y0.toFixed(1)}, ZB = ${ZB.toFixed(1)}, XL = ${XL.toFixed(1)}, XR = ${XR.toFixed(1)}, YE = ${YE.toFixed(1)}, YR = ${YR.toFixed(1)}, XM = ${XM.toFixed(1)}, HALB = ${HALB.toFixed(1)}, RISE = ${RISE.toFixed(1)}, COSR = ${(HALB / Math.hypot(HALB, RISE)).toFixed(4)};
float kasten(vec2 p, vec2 a, vec2 b, float w){ vec2 d = max(a - p, p - b); return 1. - smoothstep(-w, w, max(d.x, d.y)); }
float band(float s, float a, float b, float w){ return smoothstep(a - w, a + w, s) * (1. - smoothstep(b - w, b + w, s)); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uHoch - gl_FragCoord.y) / uDpr; float cw = cos(uView.w), sw = sin(uView.w);
  float X = (px.x - uAnchor.x) / uView.z + uView.x, Y = (uAnchor.y - px.y) / uView.z + uView.y;
  float x = (X - sw * ZB) / cw, y = Y + ZB * uTilt;                           // Ort in der Wand
  float roof = YR - abs(x - XM) / HALB * RISE, dDach = (roof - y) * COSR;
  float de = min(min(x - XL, XR - x), min(y - Y0, dDach));                    // Abstand zur nächsten Kante der Wand (innen > 0)
  float innen = smoothstep(-1.5, 1.5, de);
  if (innen < .003) discard;
  // Licht der Lampe auf der Wand: am hellsten hinter den beiden Gestalten – sie stehen davor als klare Umrisse
  float r = length(vec2(x - ${(LAM[0] - 24).toFixed(1)}, (y - ${(LAM[1] - 70).toFixed(1)}) * 1.12)), I = 1. / (1. + (r / 172.) * (r / 172.));
  // Glas: das Licht läuft in der Scheibe bis an ihre Kanten (sie leuchten nach), zwei schräge Spiegelstreifen
  float rand = exp(-de / 13.) * .62 + exp(-de / 64.) * .3, s = x + y * .56;
  float streif = band(s, 40., 138., 7.) * .8 + band(s, 196., 226., 5.) * .5 + band(s, -300., -262., 5.) * .35;
  streif *= .55 + .45 * smoothstep(Y0, YE, y);
  vec3 kalt = vec3(.3, .52, .8), warm = mix(vec3(.92, .46, .16), vec3(1., .83, .58), I);
  vec3 c = kalt * (.034 + .055 * rand + .026 * streif) * (1. - .5 * uLicht)
         + warm * (.014 + .2 * I * I + .06 * I + .042 * rand + .024 * streif) * uLicht;
  c += vec3(.91, .61, .19) * exp(-max(dDach, 0.) / 24.) * (.03 + .055 * uLicht);  // unter der Dachlinie liegt ihr Bernstein auf dem Glas
  float fen = kasten(vec2(x, y), vec2(${FEN.x0.toFixed(1)}, ${FEN.y0.toFixed(1)}), vec2(${FEN.x1.toFixed(1)}, ${FEN.y1.toFixed(1)}), 2.);
  float tuer = kasten(vec2(x, y), vec2(${TUER.x0.toFixed(1)}, Y0 - 9.), vec2(${TUER.x1.toFixed(1)}, ${TUER.y1.toFixed(1)}), 2.);
  c = mix(c, vec3(.05, .1, .24) * .5, fen);                                    // Fenster: Nacht
  c = mix(c, vec3(.1, .2, .44) * (.1 + .1 * smoothstep(Y0, ${TUER.y1.toFixed(1)}, y)), tuer); // durch die offene Tür sieht man die Nacht
  float an1 = abs(uTeil.x - 1.) < .5 ? uTeil.y : 0., an2 = abs(uTeil.x - 2.) < .5 ? uTeil.y : 0., an3 = abs(uTeil.x - 3.) < .5 ? uTeil.y : 0.;
  c += uTeilC * (.1 * an1 * smoothstep(YE - 40., YE + 30., y) + .2 * an2 * fen + .2 * an3 * tuer);
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  o = vec4(max(c * innen * uFade * smoothstep(.05, .5, uBau) + n / 300., 0.), 0.);
}`;

// Bühne des Hauses auf der Zeichenfläche der Figur (eigene Programme, eigene Puffer). draw() hinterlässt Programm und Attribut-Satz.
export function glashausStage(gl) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const bau = (v, f, bind) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); if (bind) bind(p); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const prog = bau(VERT, FRAG), U = {}; for (const n of ['uRes', 'uAnchor', 'uView', 'uTilt', 'uBau', 'uLicht', 'uFade', 'uTeil', 'uTeilC']) U[n] = gl.getUniformLocation(prog, n);
  const progW = bau(WAND_VERT, WAND_FRAG, (p) => gl.bindAttribLocation(p, 0, 'aQ')), UW = {}; for (const n of ['uAnchor', 'uView', 'uTilt', 'uDpr', 'uHoch', 'uLicht', 'uFade', 'uBau', 'uTeil', 'uTeilC']) UW[n] = gl.getUniformLocation(progW, n);
  // Strecken → je Strecke zwei Dreiecke; je Ecke: Anfang, Ende, (t, Seite, Breite, Reihenfolge), (Farbe, Teil), (Helligkeit a, b, gewählt)
  const S = hausStrecken(), F = 17, data = new Float32Array(S.length * 6 * F); let o = 0;
  for (const s of S) for (const [t, side] of [[0, -1], [1, -1], [0, 1], [0, 1], [1, -1], [1, 1]]) { data.set([...s.a, ...s.b, t, side, s.w, s.ord, ...s.col, s.teil, s.f0, s.f1, s.hi], o); o += F; }
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  let off = 0; for (const [name, size] of [['aA', 3], ['aB', 3], ['aK', 4], ['aC', 4], ['aF', 3]]) { const loc = gl.getAttribLocation(prog, name); if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, F * 4, off * 4); } off += size; }
  const vaoW = gl.createVertexArray(), bufW = gl.createBuffer(), quad = new Float32Array(8);
  gl.bindVertexArray(vaoW); gl.bindBuffer(gl.ARRAY_BUFFER, bufW); gl.bufferData(gl.ARRAY_BUFFER, quad, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  const ECK = [[XL - 4, Y0 - 4], [XR + 4, Y0 - 4], [XL - 4, YR + 4], [XR + 4, YR + 4]];
  return {
    count: S.length,
    // u: W, H, ax, ay, fx, fy, s, sway, tilt, dpr, bau (0 … 1 Aufbau), licht (0 … 1 Lampe), fade, teil (0 … 4), teilK (0 … 1), farbe [r, g, b]
    draw(u) {
      const c = u.farbe || KEY;
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      // Wand zuerst (unter den Linien): ein Rechteck um die Rückwand, gerechnet wird je Bildpunkt
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of ECK) { const q = ghBild(u, [x, y, ZB]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      const cx = (x) => x / u.W * 2 - 1, cy = (y) => 1 - y / u.H * 2; quad.set([cx(x0), cy(y0), cx(x1), cy(y0), cx(x0), cy(y1), cx(x1), cy(y1)]);
      gl.useProgram(progW); gl.bindVertexArray(vaoW); gl.bindBuffer(gl.ARRAY_BUFFER, bufW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, quad);
      gl.uniform2f(UW.uAnchor, u.ax, u.ay); gl.uniform4f(UW.uView, u.fx, u.fy, u.s, u.sway); gl.uniform1f(UW.uTilt, u.tilt); gl.uniform1f(UW.uDpr, u.dpr); gl.uniform1f(UW.uHoch, gl.drawingBufferHeight);
      gl.uniform1f(UW.uLicht, u.licht); gl.uniform1f(UW.uFade, u.fade); gl.uniform1f(UW.uBau, u.bau); gl.uniform2f(UW.uTeil, u.teil || 0, u.teilK || 0); gl.uniform3f(UW.uTeilC, c[0], c[1], c[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(prog); gl.bindVertexArray(vao);
      gl.uniform2f(U.uRes, u.W, u.H); gl.uniform2f(U.uAnchor, u.ax, u.ay); gl.uniform4f(U.uView, u.fx, u.fy, u.s, u.sway); gl.uniform1f(U.uTilt, u.tilt);
      gl.uniform1f(U.uBau, u.bau); gl.uniform1f(U.uLicht, u.licht); gl.uniform1f(U.uFade, u.fade); gl.uniform2f(U.uTeil, u.teil || 0, u.teilK || 0); gl.uniform3f(U.uTeilC, c[0], c[1], c[2]);
      gl.drawArrays(gl.TRIANGLES, 0, S.length * 6);
      gl.bindVertexArray(null);
    },
  };
}
