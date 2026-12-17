// Glattes Gehirn (17.12.2026, „Die Behandlung“ Etappe 3). Kai 11.12.: das Gehirn wirkt „verpixelt“; sein Vorbild vom 13.12.: eine glatte,
// geschlossene, glänzende Form mit klaren Windungen und weichem Farbverlauf, kein einziger Punkt. Deshalb wird das feine Gehirn-Netz
// (Art brain2, assets/hirn-echt.bin) hier nicht gerastert, sondern als Fläche gezeichnet: weiche Normalen über alle Lappen hinweg,
// Furchen dunkel aus der Verdeckung je Ecke (aus der Datei), ein enger Glanzpunkt und ein breiter Schimmer, kühler Rand.
// Farbe: ein ruhiger Verlauf rund um das Gehirn in den Farben der Seite (Gelb, Orange, Karmin, Magenta, Violett, Blau, Türkis, Grün);
// das Areal des Halts leuchtet in voller Farbe, der Rest tritt etwas zurück. Nichts pulsiert – der Glanz wandert nur mit dem Wiegen.
// Gezeichnet wird auf die Fläche der Figur, an der Stelle der Gehirn-Punkte (gl.js, u.glatt): erst nur die Tiefe, dann die Farbe –
// so blendet die Form sauber ein, ohne dass Rückseiten durchscheinen. Der Rand läuft weich in den Grund (keine Treppen ohne Kantenglättung).

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec2 aInf;
uniform vec2 uRes, uAnchor; uniform vec4 uView; uniform float uTilt;
out vec3 vN; out vec3 vP; out vec2 vInf;
void main(){
  float cw = cos(uView.w), sw = sin(uView.w);
  vec3 p = vec3(cw*aPos.x + sw*aPos.z, aPos.y - aPos.z * uTilt, -sw*aPos.x + cw*aPos.z);
  vec2 s = uAnchor + vec2(p.x - uView.x, -(p.y - uView.y)) * uView.z;
  vN = vec3(cw*aNrm.x + sw*aNrm.z, aNrm.y, -sw*aNrm.x + cw*aNrm.z); vP = aPos; vInf = aInf;
  gl_Position = vec4(s.x/uRes.x*2. - 1., 1. - s.y/uRes.y*2., clamp(-p.z/90., -.98, .98), 1.);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vP; in vec2 vInf; out vec4 o;
uniform float uK, uAreaK; uniform vec4 uArea; uniform vec3 uMit;
vec3 farbe(float t){
  vec3 c0 = vec3(1., .79, .30), c1 = vec3(1., .55, .22), c2 = vec3(.93, .28, .36), c3 = vec3(.80, .27, .62);
  vec3 c4 = vec3(.52, .38, .88), c5 = vec3(.24, .53, .92), c6 = vec3(.16, .74, .73), c7 = vec3(.47, .80, .42);
  float x = fract(t) * 8., f = fract(x); f = f * f * (3. - 2. * f);
  vec3 a = x < 1. ? c0 : x < 2. ? c1 : x < 3. ? c2 : x < 4. ? c3 : x < 5. ? c4 : x < 6. ? c5 : x < 7. ? c6 : c7;
  vec3 b = x < 1. ? c1 : x < 2. ? c2 : x < 3. ? c3 : x < 4. ? c4 : x < 5. ? c5 : x < 6. ? c6 : x < 7. ? c7 : c0;
  return mix(a, b, f);
}
void main(){
  vec3 n = normalize(vN); float hinten = step(n.z, 0.); n = mix(n, -n, hinten);
  float ao = vInf.x, lb = vInf.y;
  vec3 d = vP - uMit;
  float t = atan(d.y * 1.2, d.z) / 6.2832 + d.x * .0035;
  vec3 col = farbe(t);
  col = mix(col, vec3(.93, .90, .84), step(5.5, lb) * (1. - step(6.5, lb)) * .94);
  col = mix(col, col * .55 + vec3(.05, .09, .11), step(6.5, lb));
  float f = 1. - smoothstep(uArea.w * .9, uArea.w * 2.5, distance(vP, uArea.xyz)), rest = uAreaK * (1. - f);
  float grau = dot(col, vec3(.3, .55, .15));
  col = mix(col, mix(vec3(grau), col, .8) * .78, rest) * (1. + .12 * uAreaK * f);
  vec3 L = normalize(vec3(-.42, .68, .6)), Hh = normalize(L + vec3(0., 0., 1.));
  float licht = clamp((dot(n, L) + .42) / 1.42, 0., 1.), frei = 1. - ao;
  float tal = mix(.2, 1., frei * frei * (3. - 2. * frei));
  float nh = max(dot(n, Hh), 0.), glanz = pow(nh, 70.) * .85 + pow(nh, 14.) * .16;
  float rand = pow(1. - n.z, 3.);
  vec3 c = col * (.2 + .86 * licht) * tal + vec3(1., .97, .92) * glanz * tal * tal + vec3(.3, .6, .74) * rand * .3 * tal;
  c *= mix(1., .32, hinten);
  float a = uK * smoothstep(.03, .24, n.z);
  o = vec4(min(c, vec3(1.)) * a, a);
}`;

function programm(gl, vs, fs) {
  const mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Gehirn glatt: ' + gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Gehirn glatt: ' + gl.getProgramInfoLog(p));
  const U = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name; U[nm] = gl.getUniformLocation(p, nm); }
  return { p, U };
}

const LAPPEN = { stirn: 0, zentral: 1, schlaefe: 2, scheitel: 3, hinterhaupt: 4, kleinhirn: 5, stamm: 6, innen: 7 };

// parts: die Teile der Art brain2 ({ id, pos, idx, ao }) im Grundriss der Figur
export function hirnGlattStage(gl, parts) {
  let nv = 0, ni = 0; for (const p of parts) { nv += p.pos.length / 3; ni += p.idx.length; }
  if (!nv || !ni) return null;
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), inf = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  // Normalen über die Nähte der Lappen hinweg: Ecken am selben Ort teilen sich eine Normale (sonst zeigt der Glanz jede Naht)
  const ort = new Map(), gruppe = new Uint32Array(nv); let ng = 0, v0 = 0, i0 = 0;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of parts) {
    const n = p.pos.length / 3, lb = LAPPEN[p.id.split('/')[1]] ?? 0;
    for (let i = 0; i < n; i++) {
      const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], k = v0 + i;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; inf[k * 2] = p.ao ? p.ao[i] / 255 : 0; inf[k * 2 + 1] = lb;
      if (lb < 5) { if (x < lo[0]) lo[0] = x; if (x > hi[0]) hi[0] = x; if (y < lo[1]) lo[1] = y; if (y > hi[1]) hi[1] = y; if (z < lo[2]) lo[2] = z; if (z > hi[2]) hi[2] = z; }
      const key = Math.round(x * 400) + ':' + Math.round(y * 400) + ':' + Math.round(z * 400);
      let g = ort.get(key); if (g === undefined) { g = ng++; ort.set(key, g); } gruppe[k] = g;
    }
    for (let j = 0; j < p.idx.length; j++) idx[i0 + j] = p.idx[j] + v0;
    v0 += n; i0 += p.idx.length;
  }
  const N = new Float32Array(ng * 3);
  for (let k = 0; k < ni; k += 3) {
    const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const e of [idx[k], idx[k + 1], idx[k + 2]]) { const g = gruppe[e] * 3; N[g] += nx; N[g + 1] += ny; N[g + 2] += nz; }
  }
  for (let k = 0; k < nv; k++) { const g = gruppe[k] * 3, l = Math.hypot(N[g], N[g + 1], N[g + 2]) || 1; nrm[k * 3] = N[g] / l; nrm[k * 3 + 1] = N[g + 1] / l; nrm[k * 3 + 2] = N[g + 2] / l; }
  const mit = [(lo[0] + hi[0]) / 2, lo[1] + (hi[1] - lo[1]) * 0.42, (lo[2] + hi[2]) / 2];
  const P = programm(gl, VERT, FRAG);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const lege = (i, data, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); };
  lege(0, pos, 3); lege(1, nrm, 3); lege(2, inf, 2);
  const bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {
    ecken: nv, dreiecke: ni / 3,
    // u: W, H, ax, ay, fx, fy, s, sway, tilt · k (0 … 1 sichtbar) · area [x, y, z, r], areaK (Areal des Halts)
    // Danach gilt: Tiefe an (LEQUAL, schreibend), Mischen aus, Mischart der Figur (ONE, ONE) – so erwartet es der deckende Durchgang in gl.js.
    draw(u) {
      const k = Math.max(0, Math.min(1, u.k || 0));
      if (k < 0.004) return;
      gl.useProgram(P.p); gl.bindVertexArray(vao);
      gl.uniform2f(P.U.uRes, u.W, u.H); gl.uniform2f(P.U.uAnchor, u.ax, u.ay); gl.uniform4f(P.U.uView, u.fx, u.fy, u.s, u.sway); gl.uniform1f(P.U.uTilt, u.tilt);
      gl.uniform1f(P.U.uK, k); gl.uniform1f(P.U.uAreaK, u.areaK || 0); gl.uniform4fv(P.U.uArea, u.area || [0, 0, 0, 1]); gl.uniform3fv(P.U.uMit, mit);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, ni, gl.UNSIGNED_INT, 0);
      gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.drawElements(gl.TRIANGLES, ni, gl.UNSIGNED_INT, 0);
      gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null);
    },
  };
}
