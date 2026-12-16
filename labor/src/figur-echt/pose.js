// Probe Startbild 3 „Die Behandlung“ (?heim=3, Auftrag Kai 16.12.2026: „auf den ersten Blick Physiotherapie“).
// Stellt das Hautnetz der Figur (haut/koerper aus figur-echt.bin) in eine Haltung: Arme über Schulter, Ellbogen, Unterarm-Drehung
// und Handgelenk, dazu Finger, Kopf, Rumpfneigung und Schrittstellung. Daraus entsteht die zweite Gestalt (Therapeut).
// Die Gewichte sind reine Formeln über die Ruhelage (keine Daten je Ecke) – dieselben Formeln stehen als GLSL in POSE_GLSL,
// damit der Arm der Punkt-Figur im Shader genauso gehoben wird wie ihr Hautnetz für die Verdeckung.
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
    if (wl > 0) { if (b.knie) p = mix(p, um(p, GEL.K, rot([1, 0, 0], b.knie)), wShin(q)); p = mix(p, um(p, GEL.H, rot([-1, 0, 0], b.vor || 0)), wl); }
  }
  p[0] *= s;
  if (pose.kopf) p = mix(p, um(p, GEL.N, pose.kopf), wHead(q));
  if (pose.rumpf) p = mix(p, um(p, GEL.L, rot([1, 0, 0], pose.rumpf)), wRumpf(q));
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

// Dieselbe Armhaltung als GLSL (Shader der Figur und Tiefen-Netz): uArmP = (seitlich heben, nach vorn heben, Ellbogen beugen, Seite −1 | +1; 0 = aus).
// r = Ort in der Ruhelage (für die Gewichte), p = Ort (nach kleinen Bewegungen wie dem Atmen), n = Normale; beide werden gestellt.
const f3 = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(', ')})`;
export const POSE_GLSL = `
uniform vec4 uArmP;
float smP(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
mat3 rotP(vec3 k, float w){ float c = cos(w), s = sin(w), t = 1. - c;
  return mat3(t*k.x*k.x + c, t*k.x*k.y + s*k.z, t*k.x*k.z - s*k.y,  t*k.x*k.y - s*k.z, t*k.y*k.y + c, t*k.y*k.z + s*k.x,  t*k.x*k.z + s*k.y, t*k.y*k.z - s*k.x, t*k.z*k.z + c); }
vec3 armPose(vec3 p, vec3 r, inout vec3 n){
  if (uArmP.w == 0. || r.x * uArmP.w <= 0.) return p;
  vec3 q = vec3(abs(r.x), r.yz);
  float xb = 36.3 + max(0., 78. - q.y) * .07, hw = .4 + 4.6 * smP(76., 84., q.y), seite = smP(xb - hw, xb + hw, q.x), wa;
  if (q.y < 97.) wa = seite; else { float t = (q.x - ${GEL.S[0].toFixed(1)}) * .985 - (q.y - ${GEL.S[1].toFixed(1)}) * .17; wa = smP(-6., 6., t) * (1. - (1. - seite) * (1. - smP(97., 110., q.y))); }
  if (wa <= 0.) return p;
  float sg = sign(r.x), wf = (q.y < 97. ? seite : 0.) * smP(${(GEL.E[1] + 6).toFixed(1)}, ${(GEL.E[1] - 6).toFixed(1)}, q.y);
  vec3 m = vec3(p.x * sg, p.yz), nm = vec3(n.x * sg, n.yz), E = ${f3(GEL.E)}, S = ${f3(GEL.S)};
  mat3 Re = rotP(${f3(HR)}, uArmP.z), Rs = rotP(vec3(0., 0., 1.), uArmP.x) * rotP(vec3(-1., 0., 0.), uArmP.y);
  m = mix(m, Re * (m - E) + E, wf); nm = mix(nm, Re * nm, wf);
  m = mix(m, Rs * (m - S) + S, wa); nm = mix(nm, Rs * nm, wa);
  n = vec3(nm.x * sg, nm.yz); return vec3(m.x * sg, m.yz);
}
`;
export const unterArmW = unterArm;
