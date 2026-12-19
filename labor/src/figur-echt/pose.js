// Probe Startbild 3 „Die Behandlung“ (?heim=3, Auftrag Kai 16.12.2026: „auf den ersten Blick Physiotherapie“).
// Stellt das Hautnetz der Figur (haut/koerper aus figur-echt.bin) in eine Haltung: Arme über Schulter, Ellbogen, Unterarm-Drehung
// und Handgelenk, dazu Finger, Kopf, Rumpfneigung und Schrittstellung. Daraus entsteht die zweite Gestalt (Therapeut).
// Die Gewichte sind reine Formeln über die Ruhelage (keine Daten je Ecke) – dieselben Formeln stehen als GLSL in POSE_GLSL,
// damit die Punkt-Figur im Shader genauso gestellt wird wie ihr Hautnetz für die Verdeckung (seit Startbild 4 auch der Therapeut).
// Alle Maße in Grundriss-Einheiten der Figur (Körpermitte x = 0, y oben, z zum Betrachter; Sohle −204, Scheitel +204).
// Gelenke aus den Knochen gemessen (rechte Seite der Daten, x > 0; die andere Seite gespiegelt).
export const GEL = {
  S: [38.5, 126.5, -2.9],  // Schulter (Oberarmkopf)
  E: [50.5, 61, -5.3],     // Ellbogen
  W: [60, 7, 6.5],         // Handgelenk
  T: [65.8, -30, 24.5],    // Spitze des Mittelfingers
  H: [18.2, 8.4, -2.7],    // Hüfte
  K: [17.4, -94.1, -3.5],  // Knie
  N: [0, 152, -4],         // Halsansatz
  L: [0, 30, -8],          // Lendenwirbelsäule (Rumpfneigung)
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]), norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 3×3 zeilenweise
const mv = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
const mm = (A, B) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; };
const tr = (M) => [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export function rot(axis, w) { // Drehung um eine Achse (Rodrigues)
  const [x, y, z] = norm(axis), c = Math.cos(w), s = Math.sin(w), t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}
// Rahmen aus Hauptrichtung a und Hilfsrichtung b (wird senkrecht gestellt): Spalten a, b⊥, a × b⊥
const frame = (a, b) => { const x = norm(a), y = norm(sub(b, mul(x, dot(b, x)))), z = cross(x, y); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
const winkel = (M) => Math.acos(Math.min(1, Math.max(-1, (M[0] + M[4] + M[8] - 1) / 2)));
export const M3 = { mv, mm, tr, rot, frame, ID };

// Ruhelage des Arms (rechte Seite)
const A1 = norm(sub(GEL.E, GEL.S)), A2 = norm(sub(GEL.W, GEL.E)), A3 = norm(sub(GEL.T, GEL.W));
const L1 = len(sub(GEL.E, GEL.S)), L2 = len(sub(GEL.W, GEL.E));
const HR = norm(cross(A1, A2));                       // Achse des Ellbogens (Beugen bringt die Hand nach vorn)
const NP = norm(cross(A3, [1, 0, 0]));                // aus der Handfläche heraus (zeigt nach vorn)
const QH = norm(cross(A3, NP));                       // quer über die Hand
const PALM = add(add(GEL.W, mul(A3, 15)), mul(NP, 3.2)); // Mitte der Handfläche
const MCP = 19.5, PIP = 29;                           // Fingergrund- und Mittelgelenke, Abstand vom Handgelenk entlang der Hand
export const ARM = { A1, A2, A3, L1, L2, HR, NP, QH, PALM };

// Gewichte in der Ruhelage, q = (|x|, y, z)
// Grenze zwischen Arm und Rumpf: unter der Achsel (y < 78) liegen beide getrennt und dicht beieinander – scharfe Grenze in der Lücke;
// darüber sind sie verwachsen (Hautfalte der Achsel) – dort geht das Gewicht weich über, die Falte dehnt sich mit.
const seiteW = (q) => { const xb = 36.3 + Math.max(0, 78 - q[1]) * 0.07, hw = 0.4 + 4.6 * sm(76, 84, q[1]); return sm(xb - hw, xb + hw, q[0]); };
export const wArm = (q) => {
  const seite = seiteW(q);
  if (q[1] < 97) return seite;
  const t = (q[0] - GEL.S[0]) * 0.985 - (q[1] - GEL.S[1]) * 0.17;
  return sm(-6, 6, t) * (1 - (1 - seite) * (1 - sm(97, 110, q[1])));
};
const unterArm = (q) => (q[1] < 97 ? seiteW(q) : 0);
export const wFore = (q) => unterArm(q) * sm(GEL.E[1] + 6, GEL.E[1] - 6, q[1]);
export const wHand = (q) => unterArm(q) * sm(GEL.W[1] + 3.5, GEL.W[1] - 3.5, q[1]);
// Bein: die Grenze läuft schräg durch die Leiste (außen höher, innen tiefer); im Schritt bleibt die Innenseite beim Becken,
// damit zwischen einem vorgestellten und einem zurückgestellten Bein nichts aufreißt
const wLeg = (q) => { const a = sm(0, 1, ((8 - q[1]) + (q[0] - 18) * 0.9) / 34), m = sm(0, 9, q[0]), u = sm(-24, -48, q[1]); return a * (m + (1 - m) * u) * (1 - unterArm(q)); };
const wShin = (q) => sm(-86, -102, q[1]) * (1 - unterArm(q));
const wHead = (q) => sm(146, 160, q[1]);
const wRumpf = (q) => { const r = sm(12, 62, q[1]); return r + (1 - r) * wArm(q); }; // die Arme hängen an den Schultern: sie neigen sich ganz mit

// Arm-Lösung: Handfläche an den Ort ziel legen, Handfläche zeigt nach nrm, Finger nach fin; pol = wohin der Ellbogen ausweicht.
// Alles im Raum der rechten Seite (für die andere Seite vorher spiegeln). Ergebnis: Drehungen je Gelenk und die Lage der Gelenke.
export function armIK({ ziel, nrm, fin, pol = [0.3, -1, -0.6], beuge = 0, auto = 0 }) {
  let fd = norm(fin), out = null;
  // auto (0…1): die Finger drehen sich in die Richtung des Unterarms (so weit die Handfläche es zulässt) – das Handgelenk knickt dann kaum
  for (let it = 0; it < (auto > 0 ? 4 : 1); it++) {
    const GH = mm(frame(fd, nrm), tr(frame(A3, NP)));
    let Wt = sub(ziel, mv(GH, sub(PALM, GEL.W)));
    let v = sub(Wt, GEL.S), d = len(v);
    const dmax = (L1 + L2) * 0.995, dmin = Math.abs(L1 - L2) + 2;
    if (d > dmax) { v = mul(v, dmax / d); d = dmax; Wt = add(GEL.S, v); } else if (d < dmin) { v = mul(v, dmin / d); d = dmin; Wt = add(GEL.S, v); }
    const ax = mul(v, 1 / d), a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const pp = norm(sub(pol, mul(ax, dot(pol, ax)))), Ep = add(add(GEL.S, mul(ax, a)), mul(pp, h));
    const d1 = norm(sub(Ep, GEL.S)), d2 = norm(sub(Wt, Ep));
    let hp = cross(d1, d2); if (len(hp) < 1e-4) hp = cross(d1, pp); hp = norm(hp);
    const GU = mm(frame(d1, hp), tr(frame(A1, HR))), GF0 = mm(frame(d2, hp), tr(frame(A2, HR)));
    // Unterarm-Drehung so wählen, dass das Handgelenk am wenigsten abknicken muss
    let rho = 0, best = 1e9, Rw = ID;
    for (let k = -180; k < 180; k += 2) { const r = k * Math.PI / 180, R = mm(tr(mm(GF0, rot(A2, r))), GH), w = winkel(R); if (w < best) { best = w; rho = r; Rw = R; } }
    out = { Rs: GU, Re: mm(tr(GU), GF0), Rw, rho, beuge, E: Ep, W: Wt, knick: best, reich: d / (L1 + L2) };
    if (auto > 0) { const n = norm(nrm), f2 = norm(sub(d2, mul(n, dot(d2, n)))); fd = norm(add(mul(fd, 1 - auto), mul(f2, auto))); }
  }
  return out;
}
// Arm frei stellen (ohne Ziel): ab = seitlich heben, vor = nach vorn heben, ell = Ellbogen beugen (alles Bogenmaß)
export const armFrei = ({ ab = 0, vor = 0, ell = 0, rho = 0, beuge = 0 }) => ({ Rs: mm(rot([0, 0, 1], ab), rot([-1, 0, 0], vor)), Re: rot(HR, ell), Rw: ID, rho, beuge });

const um = (p, c, M) => add(mv(M, sub(p, c)), c);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Einen Punkt der Ruhelage stellen. pose: { arm: [rechts (x > 0), links], bein: [{ vor, knie }, …], kopf: 3×3, rumpf: Bogenmaß (vornüber) }
export function stellePunkt(p0, pose) {
  const s = p0[0] < 0 ? -1 : 1, si = s > 0 ? 0 : 1;
  let p = [Math.abs(p0[0]), p0[1], p0[2]];
  const q = p, a = pose.arm && pose.arm[si];
  if (a) {
    const wa = wArm(q);
    if (wa > 0) {
      const wf = wFore(q), wh = wHand(q);
      if (wh > 0) {
        if (a.beuge) { // Finger leicht schließen: zwei Gelenke quer über die Hand
          const u = dot(sub(p, GEL.W), A3), c2 = add(GEL.W, mul(A3, PIP)), c1 = add(GEL.W, mul(A3, MCP));
          const daumen = sm(8, 3, dot(sub(p, GEL.W), QH) * -1 - 4); // der Daumen bleibt
          p = mix(p, um(p, c2, rot(QH, -a.beuge * 0.9)), sm(PIP - 2.5, PIP + 2.5, u) * wh * daumen);
          p = mix(p, um(p, c1, rot(QH, -a.beuge)), sm(MCP - 3, MCP + 3, u) * wh * daumen);
        }
        p = mix(p, um(p, GEL.W, a.Rw), wh);
      }
      if (wf > 0) {
        if (a.rho) { const f = Math.min(1, Math.max(0, dot(sub(q, GEL.E), A2) / L2)); p = mix(p, um(p, GEL.E, rot(A2, a.rho * f)), wf); }
        p = mix(p, um(p, GEL.E, a.Re), wf);
      }
      p = mix(p, um(p, GEL.S, a.Rs), wa);
    }
  }
  const b = pose.bein && pose.bein[si];
  if (b) {
    const wl = wLeg(q);
    // Winkel mischen, nicht Orte: bei großen Winkeln (Sitzen, 90 Grad) bleibt der Querschnitt erhalten, die Beuge wird ein Bogen
    if (wl > 0) { if (b.knie) p = um(p, GEL.K, rot([1, 0, 0], b.knie * wShin(q))); p = um(p, GEL.H, rot([-1, 0, 0], (b.vor || 0) * wl)); }
  }
  p[0] *= s;
  if (pose.kopf) p = mix(p, um(p, GEL.N, pose.kopf), wHead(q));
  if (pose.rumpf) p = mix(p, um(p, GEL.L, rot([1, 0, 0], pose.rumpf)), wRumpf(q));
  if (pose.versatz) p = add(p, pose.versatz);
  if (pose.global) p = add(mv(pose.global.R, p), pose.global.t);
  return p;
}
// Punkt mit Normale stellen (Normale über einen kleinen Schritt entlang der Normale)
export function stelleMitNormale(p0, n0, pose) {
  const a = stellePunkt(p0, pose), b = stellePunkt([p0[0] + n0[0] * 0.6, p0[1] + n0[1] * 0.6, p0[2] + n0[2] * 0.6], pose);
  return [a, norm(sub(b, a))];
}
export function stelle(pos, pose) {
  const out = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) { const p = stellePunkt([pos[i], pos[i + 1], pos[i + 2]], pose); out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2]; }
  return out;
}
// Ort im Raum der Gestalt → Ruhelage vor der Rumpfneigung (für Ziele der Hände, die am geneigten Oberkörper hängen)
export const vorRumpf = (p, rumpf) => (rumpf ? um(p, GEL.L, rot([1, 0, 0], -rumpf)) : p);
// Spiegeln für die linke Seite (x < 0): Ziel und Richtungen an x = 0 spiegeln, lösen wie rechts
export const sp = (v) => [-v[0], v[1], v[2]];

// Teil einer Drehung (k = 0 … 1): gleiche Achse, Winkel · k – damit lässt sich jede gelöste Haltung weich ein- und ausblenden
export function teil(R, k) {
  if (k >= 1) return R; const w = winkel(R); if (k <= 0 || w < 1e-5) return ID;
  return rot([R[7] - R[5], R[2] - R[6], R[3] - R[1]], w * k);
}
export const armTeil = (a, k) => (a ? { Rs: teil(a.Rs, k), Re: teil(a.Re, k), Rw: teil(a.Rw || ID, k), rho: (a.rho || 0) * k, beuge: (a.beuge || 0) * k } : null);

// Dieselbe Haltung als GLSL (Shader der Figur, des Therapeuten und der Tiefen-Netze). Uniforms setzt poseSetzen():
//   uPO an/aus · uPA[6] Arme (Schulter, Ellbogen, Handgelenk; erst die Seite x > 0, dann x < 0, im gespiegelten Raum)
//   uPR Unterarm-Drehung (x > 0, x < 0), Finger schließen (x > 0, x < 0) · uPB Hüfte, Knie (x > 0), Hüfte, Knie (x < 0)
//   uPK Kopf · uPL Rumpf vornüber · uPV Versatz der ganzen Gestalt (Einheiten)
//   uPGm, uPGt, uPGk (19.12.2026, Liegen): die ganze gestellte Gestalt wird am Ende gedreht und verschoben (pose.global = { R, t })
// r = Ort in der Ruhelage (für die Gewichte), p = Ort (nach kleinen Bewegungen wie dem Atmen), n = Normale; beide werden gestellt.
const f3 = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(', ')})`;
export const POSE_GLSL = `
uniform float uPO, uPL, uPS; uniform mat3 uPA[6]; uniform mat3 uPK; uniform vec4 uPR, uPB; uniform vec3 uPV; uniform mat3 uPGm; uniform vec3 uPGt; uniform float uPGk;
float smP(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
mat3 rotP(vec3 k, float w){ float c = cos(w), s = sin(w), t = 1. - c;
  return mat3(t*k.x*k.x + c, t*k.x*k.y + s*k.z, t*k.x*k.z - s*k.y,  t*k.x*k.y - s*k.z, t*k.y*k.y + c, t*k.y*k.z + s*k.x,  t*k.x*k.z + s*k.y, t*k.y*k.z - s*k.x, t*k.z*k.z + c); }
vec3 rxP(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z); }
vec3 koerperPose(vec3 p, vec3 r, inout vec3 n){
  if (uPO == 0.) return p;
  vec3 q = vec3(abs(r.x), r.yz); bool li = r.x < 0.; float sg = li ? -1. : 1.;
  float xb = 36.3 + max(0., 78. - q.y) * .07, hw = .4 + 4.6 * smP(76., 84., q.y), seite = smP(xb - hw, xb + hw, q.x), ua = q.y < 97. ? seite : 0., wa;
  if (q.y < 97.) wa = seite; else { float t = (q.x - ${GEL.S[0].toFixed(1)}) * .985 - (q.y - ${GEL.S[1].toFixed(1)}) * .17; wa = smP(-6., 6., t) * (1. - (1. - seite) * (1. - smP(97., 110., q.y))); }
  vec3 m = vec3(p.x * sg, p.yz), nm = vec3(n.x * sg, n.yz);
  if (wa > 0.) {
    vec3 E = ${f3(GEL.E)}, S = ${f3(GEL.S)}, W = ${f3(GEL.W)}, A2 = ${f3(A2)}, A3 = ${f3(A3)}, QH = ${f3(QH)};
    mat3 Rs = li ? uPA[3] : uPA[0], Re = li ? uPA[4] : uPA[1], Rw = li ? uPA[5] : uPA[2];
    float rho = li ? uPR.y : uPR.x, bg = li ? uPR.w : uPR.z;
    float wf = ua * smP(${(GEL.E[1] + 6).toFixed(1)}, ${(GEL.E[1] - 6).toFixed(1)}, q.y), wh = ua * smP(${(GEL.W[1] + 3.5).toFixed(1)}, ${(GEL.W[1] - 3.5).toFixed(1)}, q.y);
    if (wh > 0.) {
      if (bg != 0.) { float u = dot(q - W, A3), dau = smP(8., 3., -dot(q - W, QH) - 4.); vec3 c2 = W + A3 * ${PIP.toFixed(1)}, c1 = W + A3 * ${MCP.toFixed(1)};
        mat3 F2 = rotP(QH, -bg * .9), F1 = rotP(QH, -bg); float w2 = smP(${(PIP - 2.5).toFixed(1)}, ${(PIP + 2.5).toFixed(1)}, u) * wh * dau, w1 = smP(${(MCP - 3).toFixed(1)}, ${(MCP + 3).toFixed(1)}, u) * wh * dau;
        m = mix(m, F2 * (m - c2) + c2, w2); nm = mix(nm, F2 * nm, w2); m = mix(m, F1 * (m - c1) + c1, w1); nm = mix(nm, F1 * nm, w1); }
      m = mix(m, Rw * (m - W) + W, wh); nm = mix(nm, Rw * nm, wh);
    }
    if (wf > 0.) {
      if (rho != 0.) { mat3 Rr = rotP(A2, rho * clamp(dot(q - E, A2) / ${L2.toFixed(3)}, 0., 1.)); m = mix(m, Rr * (m - E) + E, wf); nm = mix(nm, Rr * nm, wf); }
      m = mix(m, Re * (m - E) + E, wf); nm = mix(nm, Re * nm, wf);
    }
    if (uPS > .5 && wa < 1.) { // glatte Flächen (Probe ?glatt=1): in der Naht dreht jede Ecke um ihren Anteil des Winkels – die Schulter beugt sich, statt einzufallen
      float th = acos(clamp((Rs[0][0] + Rs[1][1] + Rs[2][2] - 1.) * .5, -1., 1.)); vec3 ax = vec3(Rs[1][2] - Rs[2][1], Rs[2][0] - Rs[0][2], Rs[0][1] - Rs[1][0]); float sl = length(ax);
      if (sl > 1e-4) { mat3 Rp = rotP(ax / sl, th * wa); m = Rp * (m - S) + S; nm = Rp * nm; }
    } else { m = mix(m, Rs * (m - S) + S, wa); nm = mix(nm, Rs * nm, wa); }
  }
  vec2 b = li ? uPB.zw : uPB.xy;
  if (b.x != 0. || b.y != 0.) {
    float mi = smP(0., 9., q.x), wl = smP(0., 1., ((8. - q.y) + (q.x - 18.) * .9) / 34.) * (mi + (1. - mi) * smP(-24., -48., q.y)) * (1. - ua);
    if (wl > 0.) { vec3 K = ${f3(GEL.K)}, H = ${f3(GEL.H)}; float ws = smP(-86., -102., q.y) * (1. - ua);
      m = rxP(m - K, b.y * ws) + K; nm = rxP(nm, b.y * ws); m = rxP(m - H, -b.x * wl) + H; nm = rxP(nm, -b.x * wl); }
  }
  vec3 o = vec3(m.x * sg, m.yz), no = vec3(nm.x * sg, nm.yz);
  float wk = smP(146., 160., q.y); if (wk > 0.) { vec3 N = ${f3(GEL.N)}; o = mix(o, uPK * (o - N) + N, wk); no = mix(no, uPK * no, wk); }
  if (uPL != 0.) { vec3 L = ${f3(GEL.L)}; float rr = smP(12., 62., q.y), wr = rr + (1. - rr) * wa; o = mix(o, rxP(o - L, uPL) + L, wr); no = mix(no, rxP(no, uPL), wr); }
  n = no; o += uPV;
  if (uPGk > .5) { o = uPGm * o + uPGt; n = uPGm * n; }
  return o;
}
`;
// Haltung an ein Programm geben (pose wie bei stellePunkt; null = keine Haltung). U = Uniform-Orte nach Namen (uPA oder uPA[0]).
const PM = new Float32Array(54), PKM = new Float32Array(9), NULL3 = [0, 0, 0];
export function poseSetzen(gl, U, pose) {
  if (!pose) { gl.uniform1f(U.uPO, 0); return; }
  const R = [0, 0, 0, 0], B = [0, 0, 0, 0];
  for (let s = 0; s < 2; s++) {
    const a = pose.arm && pose.arm[s], b = pose.bein && pose.bein[s];
    PM.set(a ? a.Rs : ID, s * 27); PM.set(a ? a.Re : ID, s * 27 + 9); PM.set(a && a.Rw ? a.Rw : ID, s * 27 + 18);
    R[s] = a ? a.rho || 0 : 0; R[2 + s] = a ? a.beuge || 0 : 0; B[s * 2] = b ? b.vor || 0 : 0; B[s * 2 + 1] = b ? b.knie || 0 : 0;
  }
  PKM.set(pose.kopf || ID);
  gl.uniform1f(U.uPO, 1); gl.uniform1f(U.uPL, pose.rumpf || 0);
  gl.uniformMatrix3fv(U.uPA || U['uPA[0]'], true, PM); gl.uniformMatrix3fv(U.uPK, true, PKM); gl.uniform4fv(U.uPR, R); gl.uniform4fv(U.uPB, B); gl.uniform3fv(U.uPV, pose.versatz || NULL3);
  gl.uniform1f(U.uPGk, pose.global ? 1 : 0); if (pose.global) { gl.uniformMatrix3fv(U.uPGm, true, pose.global.R); gl.uniform3fv(U.uPGt, pose.global.t); }
}
export const unterArmW = unterArm;
