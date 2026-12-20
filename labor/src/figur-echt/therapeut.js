// Startbilder 3 und 4 „Die Behandlung“ (?heim=3, Kai 16.12.2026: „Therapeut hört sich interessant an“; ?heim=4, Kai 17.12.2026:
// „farbige Figur, sitzend auf der Manuthera und Therapeut daneben“).
// Neben der Figur steht eine zweite Gestalt aus warmem Licht, der Therapeut: eine Hand an der Schulter, eine unter dem Arm,
// er führt den Arm der Figur langsam nach oben und zurück. Die Gestalt entsteht aus dem Hautnetz der Figur (haut/koerper) in
// geordneten Punkten (shared/netz.js rows: Zeilen über die Oberfläche der Ruhelage – sie folgen dann der Haltung wie Nähte),
// in derselben Projektion wie die Figur und auf ihrer Zeichenfläche. Kleidung nur als Ton: heller Kasack, ruhigere Hose,
// Haut in Bernstein. Verdeckung über den Tiefenpuffer: erst die Netze (ohne Farbe), dann die Punkte – so verschwindet, was
// hinter der Figur, hinter der Liege oder auf einer Rückseite liegt.
// Seit Startbild 4 werden beide Körper im Shader gestellt (pose.js, POSE_GLSL): die Haltung ist je Bild frei (posen()), die
// Hände des Therapeuten werden je Bild neu an die Figur gelegt. Startbild 4: die Figur sitzt am Fußende der Liege (Hüfte und
// Knie gebeugt, Rumpf und Kopf bleiben, wo sie stehend sind – alle Blicke der Fahrt passen weiter), eine Hand ruht auf dem
// Oberschenkel. Die Liege ist die Manuthera aus Kapitel 04 (../manu/formen.js), ihre Säule ist auf Sitzhöhe ausgefahren.
import { rows } from '../shared/netz.js';
import { manuFormen } from '../manu/formen.js';
import * as RA from '../shared/raster.js';
import { GEL, M3, armIK, armFrei, armTeil, stellePunkt, vorRumpf, sp, unterArmW, POSE_GLSL, poseSetzen } from './pose.js';

const deg = Math.PI / 180;
// Die Szene: Arm der Figur (Seite x < 0, vom Betrachter links), Ort und Blickrichtung des Therapeuten, Neigung des Oberkörpers
export const TH = { seite: -1, ab0: 34, ab1: 62, ell: 18, vor: 6, t: [-132, 0, -78], psi: 38, rumpf: 9 };
// Maße der Szene im Bild (Einheiten, bei der Start-Drehung der Figur): links, rechts, oben, unten vom Körpermittelpunkt der Figur
export const TH_MASS = { links: 214, rechts: 90, oben: 214, unten: 214 };
// Startbild 4: Sitzen. Hüfte und Knie (Grad; die Seiten leicht verschieden – niemand sitzt spiegelgleich), Drehung der Figur im Startbild,
// Liege: Maßstab (Liege-Einheit → Körper-Einheit), Oberkante, vordere Kante (z), Auszug der Säule
export const SITZ = { hueft: [86, 84], knie: [88, 82], dreh: 0.52, S: 110, top: -15, kante: 58, hub: 1.45, steh: 68 }; // steh: so weit vor der Liege steht sie, bevor sie sich setzt
export const SITZ_MASS = { links: 316, rechts: 112, oben: 232, unten: 212 };
// Ein Hauch Zuhause (Kai 17.12.2026: „vielleicht nur einen Hauch zuhause“): ein Fenster mit Nacht an der Rückwand und eine Hängelampe
// mit warmem Licht – beide im freien Raum neben den Köpfen, nichts liegt über den Körpern. Orte im Raum der Figur.
const FEN = { x0: -176, x1: -72, y0: 34, y1: 170, z: -330 }, LAM = [94, 196, -24];

// Ruhender Arm der sitzenden Figur (Seite x > 0): Hand auf dem Oberschenkel. Einmal gelöst, je Bild mit sitz (0 … 1) eingeblendet.
let RUHE = null;
function ruheArm(haut) {
  if (RUHE) return RUHE;
  const bein = [{ vor: SITZ.hueft[0] * deg, knie: SITZ.knie[0] * deg }, null];
  // Vorderseite des Oberschenkels in der Ruhelage suchen (größtes z nahe x = 21, y = −40) – im Sitzen ist sie die Oberseite
  let zv = 14; const P = haut.pos; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - 21) < 5 && Math.abs(P[i + 1] + 40) < 5 && P[i + 2] > zv) zv = P[i + 2];
  const ort = stellePunkt([21, -40, zv], { bein });
  RUHE = armIK({ ziel: [ort[0], ort[1] + 2.2, ort[2]], nrm: [0, -1, 0], fin: [-0.22, -0.05, 1], pol: [0.75, -0.25, -0.6], auto: 0.35, beuge: 0.22 });
  return RUHE;
}
// Haltungen je Bild. k = Arm der Figur (0 unten … 1 oben), auf = wie weit der Arm schon gehoben ist, sitz = wie weit sie sitzt (0 … 1),
// steh = wie weit sie noch vor der Liege steht (Ankommen: 1 → 0, während sie sich setzt)
// kopf (0 … 1, Etappe 3): der Therapeut lässt ihren Arm sinken und legt die Hände an ihren Kopf – eine an den Hinterkopf, eine an die
// Schläfe; er tritt dazu ein Stück näher. Die Ziele der Hände wandern in einem flachen Bogen (nicht durch ihre Schulter).
export const AMKOPF = {
  h1: { ziel: [-5, 177, -27.5], nrm: [0.12, 0.1, 1], fin: [0.5, 0.8, 0.15], pol: [-0.4, -0.7, -0.6], auto: 0.5, beuge: 0.35, bogen: [-6, 2, -10] },
  h2: { ziel: [-19.5, 184, 3], nrm: [1, 0, 0.12], fin: [0.1, 0.3, 0.95], pol: [-0.6, -0.8, 0.1], auto: 0.5, beuge: 0.3, bogen: [-16, 0, 10] },
  schritt: [20, 0, 14], rumpf: 4,
};
const mixV = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const zielMix = (a, b, k) => { const h = Math.sin(Math.PI * k); return { ziel: mixV(a.ziel, b.ziel, k).map((v, i) => v + b.bogen[i] * h), nrm: mixV(a.nrm, b.nrm, k), fin: mixV(a.fin, b.fin, k), pol: mixV(a.pol, b.pol, k), auto: a.auto + (b.auto - a.auto) * k, beuge: a.beuge + (b.beuge - a.beuge) * k }; };
// los (0 … 1, Runde 2, Schlussbild): er nimmt die Hände weg, richtet sich auf und tritt einen Schritt zurück
// rueck (0 … 1, Bedienung „Sie führen die Hand“): er lässt ihren Arm sinken und legt die Hand von der Schulter zwischen ihre Schulterblätter
export const AMRUECKEN = { x: -9, y: 121, nrm: [0.05, 0.05, 1], fin: [0.5, 0.82, 0.12], pol: [-0.4, -0.7, -0.6], auto: 0.5, beuge: 0.3, bogen: [-9, 0, -13], schritt: [6, 0, -12] };
export function posen(haut, { k = 0, auf = 1, sitz = 0, steh = 0, kopf = 0, los = 0, rueck = 0 } = {}) {
  auf *= (1 - kopf) * (1 - rueck);
  const ab = (TH.ab0 + (TH.ab1 - TH.ab0) * k) * deg * auf, vor = TH.vor * deg * auf, ell = TH.ell * deg * auf;
  const fig = { arm: [sitz > 0 ? armTeil(ruheArm(haut), sitz) : null, armFrei({ ab, vor, ell })] };
  if (sitz > 0) fig.bein = [0, 1].map((s) => ({ vor: SITZ.hueft[s] * deg * sitz, knie: SITZ.knie[s] * deg * sitz }));
  if (steh > 0) fig.versatz = [0, 0, SITZ.steh * steh];
  const pp = (p) => stellePunkt(p, fig);
  const psi = TH.psi * deg, t = TH.t.map((v, i) => v + AMKOPF.schritt[i] * kopf + AMRUECKEN.schritt[i] * rueck), rumpf = (TH.rumpf + AMKOPF.rumpf * kopf) * deg;
  const Ry = M3.rot([0, 1, 0], psi), RyT = M3.tr(Ry), Rr = M3.rot([1, 0, 0], -rumpf);
  const lokal = (w) => vorRumpf(M3.mv(RyT, [w[0] - t[0], w[1] - t[1], w[2] - t[2]]), rumpf), lokR = (v) => M3.mv(Rr, M3.mv(RyT, v));
  // Ziele an der gestellten Figur: oben auf der Schulter, unter dem Unterarm
  const schulter = pp([-42, 138.6, -4]), unter = pp([-(GEL.E[0] + 3), GEL.E[1] - 16, GEL.E[2] + 2]);
  const z1 = { ziel: schulter, nrm: [0.1, -1, 0.15], fin: [0.6, -0.25, 0.75], pol: [-0.3, -0.6, -0.8], auto: 0.6, beuge: 0.3 };
  const z2 = { ziel: [unter[0], unter[1] - 7, unter[2]], nrm: [0.25, 1, 0], fin: [0.6, 0, 0.5], pol: [-0.5, -1, 0.3], auto: 0.8, beuge: 0.4 };
  const loese = (z, s) => { const m = (v) => (s < 0 ? sp(v) : v); return armIK({ ziel: m(lokal(z.ziel)), nrm: m(lokR(z.nrm)), fin: m(lokR(z.fin)), pol: m(lokR(z.pol)), beuge: z.beuge, auto: z.auto }); };
  const zr = rueck > 0 ? { ...AMRUECKEN, ziel: pp([AMRUECKEN.x, AMRUECKEN.y, rueckenZ(haut, AMRUECKEN.y) - 1.5]) } : null;
  const th = { arm: [loese(kopf > 0 ? zielMix(z1, AMKOPF.h1, kopf) : zr ? zielMix(z1, zr, rueck) : z1, 1), loese(kopf > 0 ? zielMix(z2, AMKOPF.h2, kopf) : z2, -1)], rumpf, kopf: M3.mm(M3.rot([1, 0, 0], 14 * deg), M3.rot([0, 1, 0], -18 * deg)), bein: [{ vor: 10 * deg, knie: 8 * deg }, { vor: -9 * deg, knie: 4 * deg }] };
  if (los > 0) { th.arm = th.arm.map((a) => armTeil(a, 1 - los)); th.rumpf = rumpf * (1 - 0.7 * los); return { fig, th, ort: [t[0] - 15 * los, t[1], t[2] - 20 * los, psi] }; }
  return { fig, th, ort: [t[0], t[1], t[2], psi] };
}
// Etappe 4 („Die Hand wandert die Wirbelsäule hinunter“): im Blick auf die Wirbelsäule ist vom Therapeuten nur die Hand mit dem Unterarm
// zu sehen. Die Haltung des Arms ist fest (flache Hand, Finger nach oben); der ganze Körper wird so verschoben, dass die Handfläche auf
// der Höhe y am Rücken der Figur liegt – die Hand gleitet, ohne dass sich der Arm neu beugt. rueckenZ: hinterste Hautlinie über der Wirbelsäule.
const HAND = { ziel: [12, 118, 62], nrm: [0, 0, 1], fin: [0, 1, 0.06], pol: [0.5, -1, -0.5], auto: 0.3, beuge: 0.12 };
let ruecken = null, handArm = null;
export function rueckenZ(haut, y) {
  if (!ruecken || ruecken.haut !== haut) {
    const y0 = -30, dy = 4, n = 56, z = new Float32Array(n).fill(1e9), p = haut.pos;
    for (let i = 0; i < p.length; i += 3) { if (Math.abs(p[i]) > 9) continue; const k = Math.round((p[i + 1] - y0) / dy); if (k >= 0 && k < n && p[i + 2] < z[k]) z[k] = p[i + 2]; }
    for (let k = 0; k < n; k++) if (z[k] > 1e8) z[k] = k ? z[k - 1] : -20;
    ruecken = { haut, y0, dy, n, z };
  }
  const f = Math.min(ruecken.n - 1.001, Math.max(0, (y - ruecken.y0) / ruecken.dy)), k = Math.floor(f);
  return ruecken.z[k] + (ruecken.z[k + 1] - ruecken.z[k]) * (f - k);
}
export function handPosen(haut, y) {
  if (!handArm) handArm = armIK(HAND);
  return { fig: null, th: { arm: [handArm, null] }, ort: [-HAND.ziel[0], y - HAND.ziel[1], rueckenZ(haut, y) - HAND.ziel[2] - 1.2, 0] };
}
// Etappe 5 (Schlussbild zum Leitsatz „Der Körper heilt sich selbst, nicht ich.“): der Therapeut ist einen Schritt zurückgetreten, die Hände
// hängen; die Figur steht allein und hebt ihren Arm selbst (k: 0 … 1 wie beim geführten Arm). Die Figur wird hier als zweite Gestalt aus
// Punkten gezeichnet (kühl, ohne Kleidung) – ihr eigenes Bild ist am Ende der Strecke nur noch ein Hauch.
export function schlussPosen(k = 0) {
  // sie hebt den Arm, der dem Betrachter zugewandt ist, nach vorn und etwas zur Seite – im Seitenblick des Schlussbilds gut zu sehen
  const fig = { arm: [armFrei({ ab: (16 + 22 * k) * deg, vor: (12 + 62 * k) * deg, ell: (10 + 8 * k) * deg }), null] };
  const th = { arm: [null, null], kopf: M3.rot([0, 1, 0], -12 * deg), bein: [{ vor: 5 * deg, knie: 3 * deg }, { vor: -4 * deg, knie: 2 * deg }] };
  return { fig, th, ort: [-104, 0, -74, TH.psi * deg] }; // hinter ihr, so nah, dass er auch am PC ganz im Bild steht (die Figur steht dort groß am linken Rand)
}
// Runde 2 (?heim=5, Kai 18.12.2026: „der Patient legt sich hin, der Therapeut setzt sich ans Kopfende und hält den Hinterkopf“).
// Die Figur liegt auf der Liege: ihre ganze gestellte Gestalt wird gedreht und verschoben (pose.global) – Kopf auf dem Kopfteil, Schulterblätter
// und Gesäß auf dem Polster. Der Therapeut sitzt auf einem Hocker am Kopfende, die Unterarme auf dem Kopfteil, beide Hände mit der Handfläche
// nach oben unter ihrem Hinterkopf. g (0 … 1): die Hände gleiten vom Rand des Kopfteils unter den Kopf, der Kopf hebt sich dabei eine Spur.
// LAGE: Drehung des Blicks von der Seite · Höhe und Längs-Ort der liegenden Figur · Ort des sitzenden Therapeuten
export const LAGE = { dreh: 1.3, td: 0.2, ty: SITZ.top + 31, tz: -225, sitzY: -102, sitzZ: -510 };
// art 2, Bauchlage (Kai 18.12.: „Patient liegend auf der Bank – Bauchlage – Therapeut legt seine Hände dann auf die Wirbelsäule“): sie liegt mit
// dem Gesicht im Kopfteil, die Hände auf den Armauflagen der Manuthera. Er steht an der abgewandten Seite der Liege, dem Betrachter zugewandt:
// eine Hand ruht am Kreuzbein, die andere gleitet mit g (0 … 1) vom Nacken die Wirbelsäule hinunter.
const RUECKEN = [1, 0, 0, 0, 0, 1, 0, -1, 0], BAUCH = [-1, 0, 0, 0, 0, -1, 0, -1, 0];
function bauchPosen(haut, g) {
  const G = { R: BAUCH, t: [0, SITZ.top + 32.5, LAGE.tz] }, S = SITZ.S;
  const ruhe = (w) => [-(w[0] - G.t[0]), -(w[2] - G.t[2]), -(w[1] - G.t[1])], richt = (v) => [-v[0], -v[2], -v[1]];
  const arm = (s) => { const m = (v) => (s < 0 ? sp(v) : v); // s: Seite der Ruhelage; in der Bauchlage liegt x > 0 auf der Seite des Betrachters
    return armIK({ ziel: m(ruhe([-s * 0.86 * S, SITZ.top - 0.5 * S + 0.6, -396])), nrm: m(richt([0, -1, 0])), fin: m(richt([0.12 * s, 0, -1])), pol: m(richt([-s, -0.2, 0.5])), auto: 0.4, beuge: 0.3 }); };
  const fig = { arm: [arm(1), arm(-1)], kopf: M3.rot([1, 0, 0], 8 * deg), global: G };
  const psi = -Math.PI / 2, t = [97, 0, -298], rumpf = 25 * deg;
  const Ry = M3.rot([0, 1, 0], psi), RyT = M3.tr(Ry), Rr = M3.rot([1, 0, 0], -rumpf);
  const lokal = (w) => vorRumpf(M3.mv(RyT, [w[0] - t[0], w[1] - t[1], w[2] - t[2]]), rumpf), lokR = (v) => M3.mv(Rr, M3.mv(RyT, v));
  const amRuecken = (y) => { const p = stellePunkt([0, y, rueckenZ(haut, y)], fig); return [p[0], p[1] + 0.8, p[2]]; };
  const loese = (z, s) => { const m = (v) => (s < 0 ? sp(v) : v); return armIK({ ziel: m(lokal(z.ziel)), nrm: m(lokR([0, -1, 0])), fin: m(lokR(z.fin)), pol: m(lokR(z.pol)), beuge: 0.14, auto: 0.45 }); };
  const yG = 140 - 82 * g; // gleitende Hand: Nacken → Lende (Höhe in der Ruhelage)
  const th = { arm: [loese({ ziel: amRuecken(26), fin: [-1, 0, 0.18], pol: [0.5, 0.35, 0.8] }, 1), loese({ ziel: amRuecken(yG), fin: [-1, 0, -0.22], pol: [0.5, 0.35, -0.8] }, -1)], rumpf,
    kopf: M3.mm(M3.rot([1, 0, 0], 20 * deg), M3.rot([0, 1, 0], -12 * deg)), bein: [{ vor: 7 * deg, knie: 7 * deg }, { vor: -3 * deg, knie: 3 * deg }] };
  return { fig, th, ort: [t[0], t[1], t[2], psi], lage: 2 };
}
export function lagePosen(haut, art, { g = 1 } = {}) {
  if (art === 2) return bauchPosen(haut, g);
  const arm = armFrei({ ab: -4 * deg, vor: -16 * deg });
  const fig = { arm: [arm, arm], kopf: M3.rot([1, 0, 0], 6 * deg * g), global: { R: RUECKEN, t: [0, LAGE.ty, LAGE.tz] } };
  const t = [0, LAGE.sitzY, LAGE.sitzZ], rumpf = 13 * deg, Rr = M3.rot([1, 0, 0], -rumpf);
  const lokal = (w) => vorRumpf([w[0] - t[0], w[1] - t[1], w[2] - t[2]], rumpf), lokR = (v) => M3.mv(Rr, v);
  const zO = rueckenZ(haut, 177);
  const hand = (s) => {
    const an = stellePunkt([s * 5.5, 177, zO], fig), von = [s * 15, SITZ.top + 1, -437];
    const ziel = mixV(von, [an[0], an[1] - 0.8, an[2] - 1], g), m = (v) => (s < 0 ? sp(v) : v);
    return armIK({ ziel: m(lokal(ziel)), nrm: m(lokR([0, 1, 0])), fin: m(lokR([-0.3 * s, 0.04, 1])), pol: m(lokR([0.8 * s, -0.7, -0.25])), auto: 0.3, beuge: 0.28 });
  };
  const th = { arm: [hand(1), hand(-1)], rumpf, kopf: M3.rot([1, 0, 0], 13 * deg), bein: [{ vor: 88 * deg, knie: 88 * deg }, { vor: 86 * deg, knie: 84 * deg }] };
  return { fig, th, ort: [t[0], t[1], t[2], 0], lage: 1 };
}
// Hocker des Therapeuten am Kopfende: Sitzpolster (Art 13), Säule und Fuß (Art 14)
function hocker(spU) {
  const out = [], sp = spU * 1.3, put = (g, kind) => { for (let i = 0; i < g.pts.length; i += 7) out.push(g.pts[i], g.pts[i + 1], g.pts[i + 2], g.pts[i + 3], g.pts[i + 4], g.pts[i + 5], kind, g.pts[i + 6] === undefined ? 1 : g.pts[i + 6]); };
  const yS = LAGE.sitzY + GEL.H[1] - 12.5, z = LAGE.sitzZ - 6, boden = -204.5;
  put(RA.cyl([0, yS - 3.5, z], 17, 7, sp), 13); put(RA.disc([0, yS, z], 17, sp), 13);
  put(RA.cyl([0, (yS - 7 + boden + 3) / 2, z], 2.6, yS - 7 - boden - 3, sp), 14);
  put(RA.cyl([0, boden + 2, z], 20, 3, sp), 14);
  return out;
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

// Liege (Startbild 4): Punkte und Kern-Dreiecke der Manuthera aus Kapitel 04, in den Raum der Figur gelegt.
// Liege-Raum: x längs (Fußende +2,23), y hoch (Polster-Oberkante 0), z quer → Figur: quer = x, hoch = y, längs = z (Fußende zum Betrachter).
// Die Säule ist ausgefahren (hub): der Bereich der mittleren Säule wird gestreckt, alles darunter rückt nach unten.
function liege(spU) {
  const { S, top, kante, hub } = SITZ, F = manuFormen((spU * 1.45) / S, { figur: false });
  const hoch = (y) => (y >= -0.65 ? y : y >= -1.03 ? -0.65 + (y + 0.65) * hub : -0.65 - 0.38 * hub + (y + 1.03));
  const ort = (x, y, z) => [z * S, top + hoch(y) * S, kante - (2.23 - x) * S];
  const pts = [], tris = [];
  for (const q of F.parts) {
    const kind = q.kind === 0 ? 6 : q.kind === 3 ? 8 : 7, A = q.r.pts, T = q.r.tris;
    for (let i = 0; i < A.length; i += 7) { const o = ort(A[i], A[i + 1], A[i + 2]); pts.push(o[0], o[1], o[2], A[i + 5], A[i + 4], A[i + 3], kind, A[i + 6] === undefined ? 1 : A[i + 6]); }
    if (q.kind !== 3 && T) for (let i = 0; i < T.length; i += 6) { const o = ort(T[i], T[i + 1], T[i + 2]); tris.push(o[0], o[1], o[2]); }
  }
  return { pts, tris: new Float32Array(tris), boden: top + hoch(-1.575) * S };
}
// Fenster und Lampe als Punkte: je Punkt [x, y, z, a, b, c, Art, w] – Art 9 Rahmen · 10 Nacht in der Scheibe (w > 1: Stern) ·
// 11 Lampenschirm und Kabel (a, b, c = Normale) · 12 weiches Licht (a = Stärke, b = Durchmesser in Einheiten, c = 0 warm … 1 weiß, w: 1 Lampe · 2 Mond)
function zuhause(spU) {
  const out = [], sp = spU * 1.25, put = (g, kind, f = 1) => { for (let i = 0; i < g.pts.length; i += 7) out.push(g.pts[i], g.pts[i + 1], g.pts[i + 2], g.pts[i + 3], g.pts[i + 4], g.pts[i + 5], kind, (g.pts[i + 6] === undefined ? 1 : g.pts[i + 6]) * f); };
  const { x0, x1, y0, y1, z } = FEN, xm = (x0 + x1) / 2, ym = y0 + (y1 - y0) * 0.56;
  for (const [a, b] of [[[x0, y0, z], [x1, y0, z]], [[x1, y0, z], [x1, y1, z]], [[x1, y1, z], [x0, y1, z]], [[x0, y1, z], [x0, y0, z]]]) put(RA.seg(a, b, sp * 0.62), 9);
  put(RA.seg([xm, y0, z], [xm, y1, z], sp * 0.62), 9, 0.8); put(RA.seg([x0, ym, z], [x1, ym, z], sp * 0.62), 9, 0.8);
  put(RA.seg([x0 - 7, y0 - 4, z + 4], [x1 + 7, y0 - 4, z + 4], sp * 0.62), 9, 1.1); // Fensterbank
  // Nacht: geordnete Punkte in den vier Scheiben, nach oben etwas heller; ein paar feste Sterne
  const dy = sp * 1.15 * 0.866, dx = sp * 1.15;
  for (let r = 0, y = y0 + dy; y < y1 - dy * 0.6; y += dy, r++) for (let x = x0 + dx * (r & 1 ? 1 : 0.5); x < x1 - dx * 0.4; x += dx) {
    if (Math.abs(x - xm) < dx * 0.6 || Math.abs(y - ym) < dy * 0.6) continue;
    out.push(x, y, z - 1, 0, 0, 1, 10, 0.34 + 0.4 * ((y - y0) / (y1 - y0)));
  }
  for (const [u, v] of [[0.2, 0.82], [0.72, 0.9], [0.84, 0.68], [0.33, 0.66], [0.62, 0.74]]) out.push(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z - 0.5, 0, 0, 1, 10, 2.6);
  out.push(xm, (y0 + y1) / 2, z - 2, 0.07, 190, 0, 12, 2); // Mondlicht um das Fenster
  // Hängelampe: Kabel läuft nach oben aus, Schirm als offener Kegel, darin die Birne
  const [lx, ly, lz] = LAM;
  put(RA.line((t) => [lx, ly + 18 + t * 34, lz], sp * 0.62, { w: (t) => (1 - t) * (1 - t) }), 11, 0.7);
  put(RA.tube([{ p: [lx, ly + 18, lz], r: 7.5 }, { p: [lx, ly - 5, lz], r: 29 }], sp * 0.9, { capA: false, capB: false }), 11);
  put(RA.line((t) => [lx + Math.cos(t * 6.2831853) * 29, ly - 5, lz + Math.sin(t * 6.2831853) * 29], sp * 0.62), 11, 1.5); // Rand des Schirms
  out.push(lx, ly - 2, lz, 1.0, 15, 1, 12, 1); out.push(lx, ly - 2, lz, 0.5, 46, 0.5, 12, 1); out.push(lx, ly - 12, lz, 0.13, 230, 0, 12, 1); // Birne, Schein, Lichthof
  return out;
}

// Punkte der Szene (ohne WebGL – auch für Prüfungen in Node): Therapeut in der Ruhelage (gestellt wird im Shader), Boden, Liege
export function baue(haut, spU, { sitz = false, lage = false } = {}) {
  const g = rows(haut, spU), n = g.pts.length / 7;
  const pos = [], nrm = [], inf = [];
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
    pos.push(P[0] + N[0] * w, P[1] + N[1] * w, P[2] + N[2] * w); nrm.push(N[0], N[1], N[2]); inf.push(kl, (P[1] + 204) / 408, rnd(), rnd());
  }
  // Boden: geordnete Ringe unter dem Paar (Art 5) – warm in der Mitte, sie binden beide Gestalten an einen Ort
  const bm = sitz ? [-52, -204.5, -52] : [TH.t[0] / 2, -204.5, TH.t[2] / 2], R = sitz ? 224 : 196;
  for (let rr = 14; rr <= R; rr += 7) { const cnt = Math.round((2 * Math.PI * rr) / 5.2); for (let j = 0; j < cnt; j++) { const w = ((j + (Math.round(rr / 7) & 1 ? 0.5 : 0)) / cnt) * 2 * Math.PI; pos.push(bm[0] + Math.cos(w) * rr * 1.12, bm[1], bm[2] + Math.sin(w) * rr * 0.9); nrm.push(0, 1, 0); inf.push(5, rr / R, rnd(), rnd()); } }
  let kern = new Float32Array(0);
  if (sitz) { const L = liege(spU); kern = L.tris; L.pts.push(...zuhause(spU)); if (lage) L.pts.push(...hocker(spU)); for (let i = 0; i < L.pts.length; i += 8) { pos.push(L.pts[i], L.pts[i + 1], L.pts[i + 2]); nrm.push(L.pts[i + 3], L.pts[i + 4], L.pts[i + 5]); inf.push(L.pts[i + 6], L.pts[i + 7], rnd(), rnd()); } }
  return { nk: n, n: pos.length / 3, pos: new Float32Array(pos), nrm: new Float32Array(nrm), inf: new Float32Array(inf), kern, ruhe: haut.pos, idx: haut.idx };
}

const KOPF = `#version 300 es
uniform vec2 uRes, uAnchor; uniform vec4 uView, uOrt; uniform float uTilt, uTiltD; // uTiltD (Runde 2): Neigung entlang der Tiefe des gedrehten Blicks
vec3 blick(vec3 P){ float cw = cos(uView.w), sw = sin(uView.w), t = -sw*P.x + cw*P.z; return vec3(cw*P.x + sw*P.z, P.y - P.z * uTilt - t * uTiltD, t); }
vec2 bild(vec3 q){ vec2 s = uAnchor + vec2(q.x - uView.x, -(q.y - uView.y)) * uView.z; return vec2(s.x / uRes.x * 2. - 1., 1. - s.y / uRes.y * 2.); }
vec3 dreh(vec3 p){ float c = cos(uOrt.w), s = sin(uOrt.w); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); } // Gestalt an ihren Ort: Drehung um die Hochachse
` + POSE_GLSL;
const VERT = KOPF + `
in vec3 aPos; in vec3 aNrm; in vec4 aInf; in vec3 aZiel; // aZiel (Runde 2, Schlussbild): Ort in der Schrift (Bildpunkte der Bühne), z = Reihenfolge 0 … 1; x < −9000: kein Ziel
uniform vec3 uFlug; // x Flug (0 … 1) · y die gelandeten Punkte blenden aus · z Größe eines Schriftpunkts
uniform float uDpr, uBau, uFade, uGr, uLiege, uHeim, uLicht, uMax, uGanz, uHock, uGrK, uKp; uniform vec3 uBod; uniform vec4 uHand; uniform float uArt, uOhne; // uArt 1: die Figur als kühle Gestalt (Schlussbild) · uOhne 1: ohne Boden, Liege, Zuhause // uHand (Etappe 4): x an · y Seite des Arms · z, w: der Unterarm blendet zwischen diesen Höhen der Ruhelage ein
out vec3 vCol; out float vSize; out float vSoft;
void main(){
  float kl = aInf.x, cw = cos(uView.w), sw = sin(uView.w);
  vec3 bern = vec3(1., .72, .36);
  vSoft = 0.;
  if (kl > 4.5) {
    vec3 n = aNrm, nv = vec3(cw*n.x + sw*n.z, n.y, -sw*n.x + cw*n.z), col; float a, gr = 1.45, tief = 2.8;
    if (kl < 5.5) { float r = aInf.y; a = (1. - r) * (1. - r) * 1.05 * smoothstep(r * .7, r * .7 + .3, uBau); col = mix(vec3(.98, .8, .55), vec3(.45, .62, .7), smoothstep(.15, .85, r)); } // Boden: warm in der Mitte, läuft nach außen aus; erscheint mit dem Therapeuten
    else if (kl < 8.5) {
      // Liege: ruhiger als die beiden Körper. Polster in Petrol mit weichem Licht von oben vorn, Gestell dunkler, Nähte als helle Perlen.
      float key = clamp(dot(normalize(vec3(.34, .62, .7)), nv), 0., 1.), facing = nv.z + n.y * uTilt;
      float fern = smoothstep(-316., -190., aPos.z); // zum Kopfende hin läuft die Liege aus
      if (kl < 6.5) { col = mix(vec3(.2, .42, .52), vec3(.62, .8, .86), key) * (.3 + .7 * key); a = .78; }
      else if (kl < 7.5) { col = vec3(.4, .5, .56) * (.22 + .6 * key); a = .62; gr = 1.3; }
      else { col = vec3(.93, .9, .82); a = .5; gr = 1.25; facing = 1.; }
      // Auftritt: die Liege zeichnet sich vom Fußende nach hinten; ohne Lampe steht sie kühl und leiser da
      a *= aInf.y * mix(clamp(uLiege * 1.7 - (58. - aPos.z) / 380., 0., 1.) * fern, uLiege, uGanz) * smoothstep(-.25, .0, facing) * (.55 + .45 * uLicht);
    }
    else if (kl < 9.5) { col = vec3(.93, .9, .82); a = .6 * aInf.y * uHeim; gr = 1.25; }
    else if (kl < 10.5) { col = aInf.y > 1.5 ? vec3(.9, .93, 1.) : vec3(.3, .46, .78); a = (aInf.y > 1.5 ? .8 : aInf.y) * uHeim; gr = aInf.y > 1.5 ? 1.7 : 1.3; }
    else if (kl < 11.5) { float facing = abs(nv.z + n.y * uTilt), rim = pow(1. - clamp(facing, 0., 1.), 1.4); bool linie = dot(n, n) < .01;
      col = mix(vec3(.5, .56, .6), bern, uLicht) * (linie ? .9 : .28 + .9 * rim); a = aInf.y * uHeim * (linie ? .6 : .85); gr = linie ? 1.2 : 1.35; }
    else if (kl > 12.5) { // Hocker (Runde 2): Polster wie die Liege, Säule und Fuß wie ihr Gestell
      float key = clamp(dot(normalize(vec3(.34, .62, .7)), nv), 0., 1.), facing = nv.z + n.y * uTilt;
      if (kl < 13.5) { col = mix(vec3(.2, .42, .52), vec3(.62, .8, .86), key) * (.3 + .7 * key); a = .78; } else { col = vec3(.4, .5, .56) * (.22 + .6 * key); a = .62; gr = 1.3; }
      a *= aInf.y * uHock * smoothstep(-.25, .0, facing);
    }
    else { bool mond = aInf.y > 1.5; col = mond ? vec3(.3, .46, .78) : mix(bern, vec3(1., .95, .85), aNrm.z); a = aNrm.x * uHeim * (mond ? 1. : uLicht); vSoft = 1.; tief = mond ? 0. : 6.; }
    vec3 q = blick(kl < 5.5 ? aPos + uBod : aPos);
    vCol = col * a * uFade * (1. - uHand.x) * (1. - uOhne); vSize = vSoft > .5 ? clamp(aNrm.y * uView.z * uDpr, 2., uMax) : max(1.6, gr * uDpr * uGrK);
    gl_Position = dot(vCol, vec3(1.)) < .004 ? vec4(2., 2., 2., 1.) : vec4(bild(q), clamp((-q.z - tief) / 400., -.99, .99), 1.);
    gl_PointSize = vSize; return;
  }
  vec3 n = aNrm, P = koerperPose(aPos, aPos, n); P = dreh(P) + uOrt.xyz; n = dreh(normalize(n));
  vec3 q = blick(P);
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
  if (uArt > .5) { vec3 kuehl = mix(vec3(.24, .56, .66), vec3(.93, .9, .84), key); col = kuehl * (.12 + .5 * key) + mix(kuehl, vec3(.7, .9, .95), .5) * rim * .9; staerke = .95; }
  float a = staerke * li * uFade * uKp * smoothstep(-.2, .05, facing); // uKp (Probe „glatt“): steht die glatte Gestalt, treten ihre Punkte zurück
  vec2 sB = uAnchor + vec2(q.x - uView.x, -(q.y - uView.y)) * uView.z; float gr = uGr * uDpr, flug = 0.;
  if (uFlug.x > 0.) { // der Therapeut löst sich auf: ein Teil seiner Punkte fliegt in Bögen in die Schrift „nicht ich.“, der Rest verweht als feiner Staub
    if (aZiel.x > -9000.) { float e = clamp(uFlug.x * 1.6 - aZiel.z * .6, 0., 1.); e = e * e * (3. - 2. * e); float bg = sin(e * 3.14159);
      sB = mix(sB, aZiel.xy, e) + vec2((aInf.z - .5) * 46., -(18. + aInf.w * 42.)) * bg;
      col = mix(col, bern, e); a = mix(a, .92 * uFade, smoothstep(0., .25, e)) * (1. - uFlug.y); gr = mix(gr, uFlug.z * uDpr, e); flug = e; }
    else { float e = clamp(uFlug.x * 2.4 - aInf.w * .9, 0., 1.); sB += (vec2(aInf.z, aInf.w) - .5) * e * 80. + vec2(0., -e * e * 34.); a *= (1. - e) * (1. - e); }
  }
  { float xb = mix(46., 35., smoothstep(30., 55., aPos.y)); // Grenze zum Rumpf: neben der Hüfte liegt die Hand weiter außen als der Oberschenkel
    a *= mix(1., step(0., aPos.x * uHand.y) * smoothstep(xb - 2., xb + 2., abs(aPos.x)) * step(-48., aPos.y) * step(aPos.y, 80.) * (1. - smoothstep(uHand.z, uHand.w, aPos.y)), uHand.x); }
  vCol = col * a; vSize = max(1.6, gr);
  gl_Position = dot(vCol, vec3(1.)) < .004 ? vec4(2., 2., 2., 1.) : vec4(sB.x / uRes.x * 2. - 1., 1. - sB.y / uRes.y * 2., flug > .02 ? -.98 : clamp((-q.z - 2.8) / 400., -.99, .99), 1.);
  gl_PointSize = vSize;
}`;
const FRAG = `#version 300 es
precision mediump float;
in vec3 vCol; in float vSize; in float vSoft; out vec4 o;
void main(){
  float d = length(gl_PointCoord - .5), aa = min(.25, 1.3 / vSize), k = vSoft > .5 ? exp(-d * d * 17.) * (1. - smoothstep(.4, .5, d)) : 1. - smoothstep(.5 - aa, .5, d);
  if (k < .003) discard;
  o = vec4(vCol * k, 0.);
}`;
// Tiefe: das Hautnetz in der Ruhelage, gestellt im Shader – einmal als Therapeut (Haltung + Ort), einmal als Figur (ihre Haltung, Ort 0);
// dazu der Kern der Liege (ohne Haltung: uPO = 0, uOrt = 0)
const TIEF = KOPF + `
in vec3 aPos;
void main(){ vec3 n = vec3(0., 0., 1.); vec3 q = blick(dreh(koerperPose(aPos, aPos, n)) + uOrt.xyz); gl_Position = vec4(bild(q), clamp(-q.z / 400., -.99, .99), 1.); }`;
const LEER = `#version 300 es
precision mediump float; out vec4 o; void main(){ o = vec4(0.); }`;

// ---- Glatte Körper (Probe ?glatt=1; Kai 19.12.2026: „zu viele Partikel … Figuren, Therapeut, Wirbelsäule im Stil wie das Gehirn …
// gewisse Übergänge mit Partikeln beibehalten, wie eine Mischung/Fusion“). Regel: was man anfassen kann, ist glatt; was sich wandelt, ist Staub.
// Beide Gestalten sind dasselbe Hautnetz, das schon für die Verdeckung im Shader gestellt wird – hier bekommt es Farbe und Licht:
// die Figur glänzend in den Farben der Seite (wie das glatte Gehirn, hirnglatt.js), der Therapeut matt und ruhig (Kasack, Hose, Haut als Töne).
// Licht: warm von der Lampe (rechts oben, folgt uLichtG – vor dem Einschalten steht alles im kühlen Licht des Fensters), kühle Kante von links.
// Der Rand läuft weich in den Grund (keine Treppen ohne Kantenglättung); Mulden sind dunkler (Krümmung je Ecke, einmal gerechnet).
const KLEID_GLSL = `
float uaG(vec3 q){ float xb = 36.3 + max(0., 78. - q.y) * .07, hw = .4 + 4.6 * smP(76., 84., q.y); return q.y < 97. ? smP(xb - hw, xb + hw, q.x) : 0.; }
float kleidG(vec3 p){ vec3 q = vec3(abs(p.x), p.yz); float y = q.y;
  if (y > 147.) return 0.;
  if (uaG(q) > .5) return y > 94.4 ? 1. : y > 92.6 ? 4. : 0.;
  if (y > -15.) { if (y > 124. && p.z > 0. && q.x < (y - 124.) * .4) return 0.; if (y > 124. && p.z > 0. && q.x < (y - 124.) * .4 + 1.8) return 4.; return y < -13.2 ? 4. : 1.; }
  if (y > -176.) return 2.;
  if (y > -177.8) return 4.;
  return y > -188. ? 0. : 3.; }
`;
const GL_VERT = KOPF + KLEID_GLSL + `
in vec3 aPos; in vec3 aNrm; in float aKr; in float aCov; // aCov (nur Haut der Figur): 1 = hier liegt Muskel dicht unter der Haut
uniform vec4 uHandG; // x an (nur Hand und Unterarm, Etappe 4) · y Seite · z, w: der Unterarm blendet zwischen diesen Höhen ein
out float vHand;
uniform float uKappe; // Größe der Schulterkappe der Figur (1; in Bauchlage größer – der Arm hängt nach vorn, die Achsel liegt offen im Blick)
uniform float uWer, uMusk; // uWer: 0 Therapeut (Kleidung sitzt über der Haut, Stoff fällt glatt) · 1 Haut der Figur · 2 Muskel-Hülle der Figur
out vec3 vN; out vec3 vR; out float vKr; out float vCov; out float vNaht; out vec3 vQ;
// Gewicht des Arms wie in koerperPose (0 Rumpf … 1 Arm): dazwischen liegt die Hautfalte der Achsel, die sich mit dem gehobenen Arm dehnt
float waG(vec3 q){ float xb = 36.3 + max(0., 78. - q.y) * .07, hw = .4 + 4.6 * smP(76., 84., q.y), seite = smP(xb - hw, xb + hw, q.x); if (q.y < 97.) return seite;
  float t = (q.x - 38.5) * .985 - (q.y - 126.5) * .17; return smP(-6., 6., t) * (1. - (1. - seite) * (1. - smP(97., 110., q.y))); }
// Kopf, Hände und Füße der Figur bleiben Haut (Kai 25.11.: keine dunklen Stellen wie an den Augen; die Sehnen der Hände und Füße wären als Fläche nur Fäden)
float hautOrt(vec3 r){ float kopf = smP(134., 141., r.y) * (1. - smP(34., 38., abs(r.x))), hand = smP(16., 9., r.y) * smP(45., 49., abs(r.x)), fuss = smP(-176., -183., r.y); return max(kopf, max(hand, fuss)); }
void main(){
  vec3 p = aPos, n = aNrm;
  if (uWer < .5) {
    float kl = kleidG(p), ua = uaG(vec3(abs(p.x), p.yz));
    if ((kl > .5 && kl < 1.5 || kl > 3.5) && ua < .5 && p.y < 124.) {
      float k = (p.y < 40. ? .88 : .8) * min(1., (124. - p.y) / 14.); vec2 c = normalize(vec2(p.x / 1296., (p.z + 2.) / 625.) + 1e-6);
      n = normalize(vec3(mix(n.x, c.x, k), n.y * (1. - k), mix(n.z, c.y, k)));
    } else if (kl > 1.5 && kl < 2.5 && p.y > -78.) {
      float k = .85 * min(1., (p.y + 78.) / 26.); vec2 c = normalize(vec2(p.x - sign(p.x) * 17.5, p.z + 3.) + 1e-6);
      n = normalize(vec3(mix(n.x, c.x, k), n.y * (1. - k), mix(n.z, c.y, k)));
    }
    // Der Stoff steht über der Haut: der Abstand läuft über weiche Rampen (nicht je Klasse in Stufen – das gäbe gezackte Säume, weil die
    // Stufe je Ecke fällt); die scharfe Grenze der Farbe rechnet das Bild je Bildpunkt (kleidG im Fragment)
    { float y = p.y, ax = abs(p.x), aermel = 1.5 * smP(89., 95.5, y);
      float hals = (1. - smP(141., 147., y)) * mix(1., smP(-.5, 3., ax - (y - 124.) * .4), smP(124., 128., y) * smP(-2., 2., p.z));
      float rumpf = mix(.8 * smP(-183., -175., y), 1.5 * hals, smP(-22., -14., y)) + .6 * (1. - smP(-190., -187., y));
      p += aNrm * mix(rumpf, aermel, uaG(vec3(ax, p.yz))); }
  }
  // Figur mit Muskeln: wo Muskel dicht unter der Haut liegt, taucht die Haut unter ihn (die Muskeln stehen frei); in den Lücken der Hülle
  // (Knie, Schienbein, Leiste) und an Kopf, Händen, Füßen bleibt sie an ihrem Ort und schließt die Gestalt
  // In der Naht zwischen Rumpf und Arm (Schulter, Achsel) dehnt die Haltung jedes Netz: dort bleibt die Haut an der Oberfläche und
  // schließt die Gestalt glatt, die Muskel-Hülle entfällt (ihre Teile rissen sonst zu Zacken)
  float wa0 = waG(vec3(abs(aPos.x), aPos.yz)), naht = wa0 * (1. - wa0) * 4.;
  // … und rund um das Schultergelenk (Kappe um den Oberarmkopf, bis in die Achsel): dort faltet jede Armhaltung die Muskelteile
  naht = max(naht, 1. - smP(12. * uKappe, 22. * uKappe, length((vec3(abs(aPos.x), aPos.yz) - vec3(38.5, 118., -2.9)) * vec3(1., .72, 1.))));
  float tauch = uMusk > .5 && uWer > .5 && uWer < 1.5 ? smP(.15, .85, aCov) * (1. - hautOrt(aPos)) * (1. - smP(.03, .12, naht)) : 0.;
  p -= aNrm * 8. * tauch;
  vec3 P = koerperPose(p, aPos, n); P = dreh(P) + uOrt.xyz; n = dreh(normalize(n));
  vec3 q = blick(P); float cw = cos(uView.w), sw = sin(uView.w);
  vN = vec3(cw*n.x + sw*n.z, n.y, -sw*n.x + cw*n.z); vR = aPos; vKr = aKr; vCov = tauch; vNaht = naht; vQ = q;
  { float xb = mix(46., 35., smP(30., 55., aPos.y));
    vHand = mix(1., step(0., aPos.x * uHandG.y) * smP(xb - 2., xb + 2., abs(aPos.x)) * step(-48., aPos.y) * step(aPos.y, 80.) * (1. - smP(uHandG.z, uHandG.w, aPos.y)), uHandG.x); }
  gl_Position = vec4(bild(q), clamp(-q.z / 400., -.99, .99), 1.);
}`;
const GL_FRAG = `#version 300 es
precision highp float;
const float VZ = 1.;
in vec3 vN; in vec3 vR; in float vKr; in float vCov; in float vNaht; in float vHand; in vec3 vQ; out vec4 o;
uniform float uWer, uK, uLichtG, uNeig, uMusk, uTiefe, uStilT; // uMusk 1: die Figur zeigt ihre Muskeln, Haut nur an Kopf, Händen, Füßen und in den Lücken · uTiefe 1: Durchgang nur für die Tiefe
float smP(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
` + KLEID_GLSL + `
vec3 farbe(float t){
  vec3 c0 = vec3(1., .79, .30), c1 = vec3(1., .55, .22), c2 = vec3(.93, .28, .36), c3 = vec3(.80, .27, .62);
  vec3 c4 = vec3(.52, .38, .88), c5 = vec3(.24, .53, .92), c6 = vec3(.16, .74, .73), c7 = vec3(.47, .80, .42);
  float x = fract(t) * 8., f = fract(x); f = f * f * (3. - 2. * f);
  vec3 a = x < 1. ? c0 : x < 2. ? c1 : x < 3. ? c2 : x < 4. ? c3 : x < 5. ? c4 : x < 6. ? c5 : x < 7. ? c6 : c7;
  vec3 b = x < 1. ? c1 : x < 2. ? c2 : x < 3. ? c3 : x < 4. ? c4 : x < 5. ? c5 : x < 6. ? c6 : x < 7. ? c7 : c0;
  return mix(a, b, f);
}
void main(){
  if (vHand < .04) discard; // Etappe 4: nur Hand und Unterarm
  if (uWer > 1.5 && vNaht > .1) discard; // Muskel-Hülle: nicht in der Naht zwischen Rumpf und Arm
  vec3 n = normalize(vN); n = normalize(vec3(n.x, n.y, n.z + n.y * uNeig));
  // Rückseiten und der auslaufende Rand schreiben keine Tiefe: durch die Lücken der Muskel-Hülle sieht man, was dahinter liegt
  // (die Haut darunter), nicht den leeren Grund – und ein Arm vor dem Rumpf bekommt keinen dunklen Saum
  // Vorder- oder Rückseite sagt die Fläche selbst (aus ihrer Lage im Bild), nicht die geglättete Normale: in gebeugten Gelenken zeigt die
  // Normale manchmal weg, obwohl die Fläche vorn liegt – dort entstünde sonst ein Loch
  vec3 ng = cross(dFdx(vQ), dFdy(vQ)); float gl2 = length(ng);
  if (gl2 > 0. && uWer > .5) { ng /= gl2 * VZ; // nur die Figur – die Kleidung des Therapeuten trägt bewusst geglättete Normalen
    // in der Schulterkappe der Figur stülpt die Haltung die Haut stellenweise um: dort zählen beide Seiten (sonst klafft die Achsel)
    if (ng.z < 0.) { if (uWer > .5 && uWer < 1.5 && vNaht > .1) ng = -ng; else discard; }
    if (uWer < 1.5 && vNaht > .1 && (dot(n, ng) < .2 || n.z < .22)) n = normalize(n + ng * 1.2); }
  float az = smoothstep(.02, .22, n.z);
  if (az <= 0.) discard;
  if (uTiefe > .5) { if (az < .5) discard; o = vec4(0.); return; }
  vec3 Lw = normalize(vec3(.5, .62, .6)), Lk = normalize(vec3(-.62, .3, .42)), Hw = normalize(Lw + vec3(0., 0., 1.));
  float warm = clamp((dot(n, Lw) + .35) / 1.35, 0., 1.), kuehl = clamp((dot(n, Lk) + .2) / 1.2, 0., 1.);
  float tal = 1. - .55 * smoothstep(.02, .5, vKr), grat = smoothstep(.0, .5, -vKr);
  if (uWer > 1.5) { float frei = 1. - vKr; tal = mix(.26, 1., frei * frei * (3. - 2. * frei)); grat = 0.; }
  float nh = max(dot(n, Hw), 0.), rand = pow(1. - clamp(n.z, 0., 1.), 3.);
  vec3 lw = vec3(1., .9, .76) * uLichtG, lk = vec3(.42, .62, .86) * (.5 + .5 * (1. - uLichtG));
  vec3 c;
  if (uWer > .5) {
    float t = .93 - vR.y / 408. * .86 + atan(vR.x, vR.z + 6.) / 6.2832 * .2;
    vec3 col = farbe(t);
    if (uMusk > .5 && uWer < 1.5) col = mix(vec3(dot(col, vec3(.3, .55, .15))), col, mix(.86, 1., vCov)) * mix(.94, .6, vCov); // Haut: dieselben Farben, ruhiger – die Muskeln führen; unter den Muskeln liegt sie im Schatten
    float kopfF = uWer < 1.5 ? smP(134., 141., vR.y) * (1. - smP(34., 38., abs(vR.x))) : 0.; // der Kopf: ruhiger – weniger Glanz, flachere Schatten in den Augenhöhlen
    tal = mix(tal, 1., .6 * kopfF);
    float glanz = (pow(nh, 60.) * .7 + pow(nh, 12.) * .14) * (uMusk > .5 && uWer < 1.5 ? mix(.5, .15, vCov) : 1.) * (1. - .6 * kopfF);
    float li = .1 + .8 * warm * (.25 + .75 * uLichtG) + .22 * kuehl;
    // die Haut unter den Muskeln ist nur der Grund der Rinnen: gleichmäßig im Halbschatten (nie schwarz, auch wo sie vom Licht weg zeigt)
    if (uMusk > .5 && uWer < 1.5) { li = mix(li, .5, vCov * .85); tal = mix(tal, 1., vCov); }
    c = col * li * tal + lw * glanz * tal + vec3(.3, .62, .78) * rand * .34 * tal + col * grat * .05;
  } else {
    float kl = kleidG(vR);
    float weich = clamp((dot(n, Lw) + .7) / 1.7, 0., 1.);
    if (uStilT > .5) { // Vergleich ?th=2: matt wie Porzellan – Kasack hell, Hose in ruhigem Petrol, Haut als warmer Steinton
      vec3 col = kl < .5 ? (vR.y < -150. ? vec3(.74, .75, .73) : vec3(.66, .58, .52)) : kl < 1.5 ? vec3(.88, .88, .85) : kl < 2.5 ? vec3(.2, .3, .36) : kl < 3.5 ? vec3(.74, .75, .73) : vec3(.6, .64, .64);
      c = col * (.1 + .62 * weich * lw + .2 * kuehl * lk) * mix(1., tal, .5) + lw * pow(nh, 7.) * .05 + mix(vec3(.36, .6, .76), lw, .35) * rand * .26;
    } else { // aus Licht: ein Körper aus dunklem Glas, den nur seine Kanten zeichnen – warm zur Lampe, kühl zum Fenster; die Kleidung ist nur ein Ton
      vec3 ton = kl < .5 ? vec3(.95, .7, .46) : kl < 1.5 ? vec3(.86, .9, .92) : kl < 2.5 ? vec3(.36, .56, .68) : kl < 3.5 ? vec3(.8, .84, .86) : vec3(.9, .93, .94);
      float innen = kl < .5 ? .2 : kl < 1.5 ? .26 : kl < 2.5 ? .13 : kl < 3.5 ? .2 : .36, fr = pow(1. - clamp(n.z, 0., 1.), 2.1);
      vec3 kante = mix(lk * 1.05, lw * 1.2, smoothstep(-.35, .45, dot(n, Lw)));
      c = vec3(.035, .075, .095) + ton * innen * (.3 + .7 * weich * (.4 + .6 * uLichtG)) * mix(1., tal, .4) + mix(ton, kante, .7) * fr * 1.05;
    }
  }
  float a = uK * az * vHand;
  o = vec4(min(c, vec3(1.)) * a, a);
}`;
// Muskel-Hülle (muskel/huelle): Normalen über gleiche Orte verschweißt (die Hülle besteht aus vielen Teilen – sonst zeigt der Glanz jede Naht);
// statt der Krümmung trägt sie die gemessene Verdeckung je Ecke aus der Datei (Rinnen zwischen den Muskeln, 0 frei … 1 tief)
function huelleGlatt(h) {
  const P = h.pos, I = h.idx, nv = P.length / 3, ort = new Map(), gr = new Uint32Array(nv); let ng = 0;
  for (let i = 0; i < nv; i++) { const k = Math.round(P[i * 3] * 50) + ':' + Math.round(P[i * 3 + 1] * 50) + ':' + Math.round(P[i * 3 + 2] * 50); let g = ort.get(k); if (g === undefined) { g = ng++; ort.set(k, g); } gr[i] = g; }
  const A = new Float32Array(ng * 3), N = new Float32Array(nv * 3), kr = new Float32Array(nv);
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const e of [I[k], I[k + 1], I[k + 2]]) { const g = gr[e] * 3; A[g] += nx; A[g + 1] += ny; A[g + 2] += nz; }
  }
  for (let i = 0; i < nv; i++) { const g = gr[i] * 3, l = Math.hypot(A[g], A[g + 1], A[g + 2]) || 1; N[i * 3] = A[g] / l; N[i * 3 + 1] = A[g + 1] / l; N[i * 3 + 2] = A[g + 2] / l; kr[i] = h.ao[i] / 255; }
  return { nrm: N, kr };
}
// Wo liegt Muskel dicht unter der Haut? Je Ecke der Haut entlang der Normalen nach innen gemessen (bis 8 Einheiten tief, 3 seitlich) gegen
// die Ecken der Muskel-Hülle; danach weich über die Kanten verteilt. Dort tritt die Haut zurück und die Muskeln stehen frei (wie figur.js).
function hautBedeckt(haut, hu, N) {
  const P = haut.pos, I = haut.idx, nv = P.length / 3, Q = hu.pos, CG = 6, G = new Map(), gk = (x, y, z) => (Math.floor(x / CG) + 512) + (Math.floor(y / CG) + 512) * 1024 + (Math.floor(z / CG) + 512) * 1048576;
  for (let i = 0; i < Q.length; i += 3) { const k = gk(Q[i], Q[i + 1], Q[i + 2]), l = G.get(k); if (l) l.push(i); else G.set(k, [i]); }
  let cov = new Float32Array(nv);
  for (let v = 0; v < nv; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2]; let da = 0;
    for (let s = 0; s < 2 && !da; s++) { const px = x - nx * 4 * s, py = y - ny * 4 * s, pz = z - nz * 4 * s;
      for (let a = -1; a <= 1 && !da; a++) for (let b = -1; b <= 1 && !da; b++) for (let c = -1; c <= 1 && !da; c++) {
        const l = G.get(gk(px + a * CG, py + b * CG, pz + c * CG)); if (!l) continue;
        for (const i of l) { const dx = Q[i] - x, dy = Q[i + 1] - y, dz = Q[i + 2] - z, t = -(dx * nx + dy * ny + dz * nz); if (t > -1.5 && t < 8 && dx * dx + dy * dy + dz * dz - t * t < 9) { da = 1; break; } }
      } }
    cov[v] = da;
  }
  for (let d = 0; d < 2; d++) {
    const s = new Float32Array(nv), z = new Float32Array(nv);
    for (let k = 0; k < I.length; k += 3) for (let j = 0; j < 3; j++) { const v = I[k + j], w = I[k + (j + 1) % 3]; s[v] += cov[w]; z[v]++; s[w] += cov[v]; z[w]++; }
    const o = new Float32Array(nv); for (let i = 0; i < nv; i++) o[i] = cov[i] * 0.5 + (z[i] ? s[i] / z[i] : cov[i]) * 0.5; cov = o;
  }
  return cov;
}
// Normalen und Krümmung des Hautnetzes in der Ruhelage (einmal): Krümmung > 0 = Mulde (Achsel, Schritt, Hals), < 0 = Grat
function hautGlatt(haut) {
  if (haut.glatt) return haut.glatt;
  if (haut.ao) return (haut.glatt = huelleGlatt(haut));
  const P = haut.pos, I = haut.idx, nv = P.length / 3, N = new Float32Array(nv * 3), M = new Float32Array(nv * 3), cnt = new Float32Array(nv), len = new Float32Array(nv);
  for (let k = 0; k < I.length; k += 3) {
    const e = [I[k], I[k + 1], I[k + 2]], a = e[0] * 3, b = e[1] * 3, c = e[2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (let j = 0; j < 3; j++) {
      const v = e[j] * 3, o1 = e[(j + 1) % 3] * 3, o2 = e[(j + 2) % 3] * 3;
      N[v] += nx; N[v + 1] += ny; N[v + 2] += nz;
      M[v] += P[o1] + P[o2]; M[v + 1] += P[o1 + 1] + P[o2 + 1]; M[v + 2] += P[o1 + 2] + P[o2 + 2]; cnt[e[j]] += 2;
      len[e[j]] += Math.hypot(P[o1] - P[v], P[o1 + 1] - P[v + 1], P[o1 + 2] - P[v + 2]) + Math.hypot(P[o2] - P[v], P[o2 + 1] - P[v + 1], P[o2 + 2] - P[v + 2]);
    }
  }
  let kr = new Float32Array(nv);
  for (let i = 0; i < nv; i++) {
    const v = i * 3, l = Math.hypot(N[v], N[v + 1], N[v + 2]) || 1, c = cnt[i] || 1; N[v] /= l; N[v + 1] /= l; N[v + 2] /= l;
    kr[i] = ((M[v] / c - P[v]) * N[v] + (M[v + 1] / c - P[v + 1]) * N[v + 1] + (M[v + 2] / c - P[v + 2]) * N[v + 2]) / ((len[i] / c) || 1);
  }
  // weich verteilen (drei Durchgänge über die Kanten): aus dem Rauschen einzelner Ecken wird die Form der Mulde
  for (let d = 0; d < 3; d++) {
    const s = new Float32Array(nv), z = new Float32Array(nv);
    for (let k = 0; k < I.length; k += 3) for (let j = 0; j < 3; j++) { const v = I[k + j], w = I[k + (j + 1) % 3]; s[v] += kr[w]; z[v]++; s[w] += kr[v]; z[w]++; }
    const o = new Float32Array(nv); for (let i = 0; i < nv; i++) o[i] = kr[i] * 0.4 + (z[i] ? s[i] / z[i] : kr[i]) * 0.6; kr = o;
  }
  return (haut.glatt = { nrm: N, kr });
}

function programm(gl, vs, fs, attrs) {
  const mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Therapeut: ' + gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Therapeut: ' + gl.getProgramInfoLog(p));
  const U = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name; U[nm.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, nm); }
  return { p, U };
}
// opt.sitz: Startbild 4 – mit Liege · opt.lage: Runde 2 – dazu der Hocker am Kopfende · opt.glatt: Probe „glatt“ – beide Körper auch als Fläche
export function therapeutStage(gl, haut, opt = {}) {
  const P = programm(gl, VERT, FRAG, ['aPos', 'aNrm', 'aInf', 'aZiel']), T = programm(gl, TIEF, LEER, ['aPos']);
  const G = opt.glatt ? programm(gl, GL_VERT, GL_FRAG, ['aPos', 'aNrm', 'aKr', 'aCov']) : null, HG = G ? hautGlatt(haut) : null;
  if (G) { gl.useProgram(G.p); gl.uniform1f(G.U.uPS, 1); }
  const HU = G && opt.huelle ? opt.huelle : null, HUG = HU ? hautGlatt(HU) : null, COV = HU ? haut.covWo || (haut.covWo = hautBedeckt(haut, HU, HG.nrm)) : null; let vaoH = null; // covWo: einmal rechnen, „Wo zwickt es?“ (figurStage) nimmt dasselbe Feld
  const puffer = (data, ziel = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(ziel, b); gl.bufferData(ziel, data, gl.STATIC_DRAW); return b; };
  const lege = (i, b, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); };
  let vaoP = null, vaoN = null, vaoK = null, count = 0, nK = 0, px0 = 0, alt = [], nKoerper = 0, zielB = null, zielT = null, zielAlt = true;
  const nI = haut.idx.length, maxPt = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64;
  function neu(px) {
    alt.forEach((b) => gl.deleteBuffer(b)); alt = [];
    [vaoP, vaoN, vaoK, vaoH].forEach((v) => v && gl.deleteVertexArray(v)); vaoH = null;
    // Punktabstand in Bildpunkten: am Handy feiner (hohe Pixeldichte), am PC etwas weiter
    const abstand = px >= 1.25 ? 2.15 : 1.7, B = baue(haut, abstand / px, opt); count = B.n; px0 = px;
    const mk = (d, z) => { const b = puffer(d, z); alt.push(b); return b; };
    vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP);
    lege(0, mk(B.pos), 3); lege(1, mk(B.nrm), 3); lege(2, mk(B.inf), 4);
    nKoerper = B.nk; zielB = mk(new Float32Array(count * 3).fill(-1e5)); lege(3, zielB, 3); zielAlt = true;
    vaoN = gl.createVertexArray(); gl.bindVertexArray(vaoN);
    lege(0, mk(B.ruhe), 3); if (HG) { lege(1, mk(HG.nrm), 3); lege(2, mk(HG.kr), 1); if (COV) lege(3, mk(COV), 1); } mk(B.idx, gl.ELEMENT_ARRAY_BUFFER);
    nK = B.kern.length / 3; vaoK = null;
    if (nK) { vaoK = gl.createVertexArray(); gl.bindVertexArray(vaoK); lege(0, mk(B.kern), 3); }
    if (HU) { vaoH = gl.createVertexArray(); gl.bindVertexArray(vaoH); lege(0, mk(HU.pos), 3); lege(1, mk(HUG.nrm), 3); lege(2, mk(HUG.kr), 1); mk(HU.idx, gl.ELEMENT_ARRAY_BUFFER); }
    gl.bindVertexArray(null);
  }
  // Runde 2: lage (0/1) – Liege ganz, Boden unter der Liege, Hocker; grK: Punktgröße folgt dem Maßstab des Blicks
  const szene = (lage, grK, F) => { gl.uniform3f(P.U.uFlug, F ? F[0] : 0, F ? F[1] : 0, F ? F[2] : 2); gl.uniform1f(P.U.uGanz, lage ? 1 : 0); gl.uniform1f(P.U.uHock, lage === 1 ? 1 : 0); gl.uniform3f(P.U.uBod, lage ? 52 : 0, 0, lage ? -228 : 0); gl.uniform1f(P.U.uGrK, grK); };
  const blick = (Q, u) => { gl.uniform2f(Q.U.uRes, u.W, u.H); gl.uniform2f(Q.U.uAnchor, u.ax, u.ay); gl.uniform4f(Q.U.uView, u.fx, u.fy, u.s, u.sway); gl.uniform1f(Q.U.uTilt, u.tilt); gl.uniform1f(Q.U.uTiltD, u.tiltD || 0); };
  // Ziele in der Schrift auf die Punkte des Körpers verteilen: gleichmäßig über die ganze Gestalt, Reihenfolge = Lage in der Zeile (links zuerst)
  function zieleLegen() {
    zielAlt = false; if (!zielB) return;
    const A = new Float32Array(count * 3).fill(-1e5), T = zielT || [], Nt = Math.min(T.length, nKoerper >> 1), schritt = Nt ? Math.floor(nKoerper / Nt) : 1;
    for (let j = 0; j < Nt; j++) { const i = j * schritt + ((j * 7919) % schritt); A[i * 3] = T[j][0]; A[i * 3 + 1] = T[j][1]; A[i * 3 + 2] = j / Nt; }
    gl.bindBuffer(gl.ARRAY_BUFFER, zielB); gl.bufferData(gl.ARRAY_BUFFER, A, gl.DYNAMIC_DRAW);
  }
  return {
    get count() { return count; },
    ziele(T) { zielT = T; zielAlt = true; }, // T: [[x, y], …] in Bildpunkten der Bühne
    // u: W, H, ax, ay, fx, fy, s, sway, tilt, dpr · px (Maßstab des Startbilds) · posen (Ergebnis von posen()) · bau, fade · liege, heim, licht (0 … 1)
    draw(u) {
      if (!vaoP || Math.abs(u.px / px0 - 1) > 0.06) neu(u.px);
      if (zielAlt) zieleLegen();
      const Z = u.posen, F = u.flug || null;
      if (u.schluss) { // Etappe 5: beide Gestalten mit Tiefe, dazu nur der Boden
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.colorMask(false, false, false, false); gl.disable(gl.BLEND);
        gl.useProgram(T.p); blick(T, u); gl.bindVertexArray(vaoN);
        poseSetzen(gl, T.U, Z.th); gl.uniform4fv(T.U.uOrt, Z.ort); gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0);
        poseSetzen(gl, T.U, Z.fig); gl.uniform4f(T.U.uOrt, 0, 0, 0, 0); gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0);
        gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.depthMask(false);
        gl.useProgram(P.p); blick(P, u);
        gl.uniform1f(P.U.uDpr, u.dpr); gl.uniform1f(P.U.uBau, 1); gl.uniform1f(P.U.uFade, u.fade); gl.uniform1f(P.U.uLiege, 0); gl.uniform1f(P.U.uHeim, 0); gl.uniform1f(P.U.uLicht, 1); gl.uniform1f(P.U.uMax, maxPt);
        gl.uniform1f(P.U.uGr, (u.px >= 1.25 ? 1.55 : 1.25) * Math.min(2, Math.max(0.8, u.s / u.px))); gl.uniform4f(P.U.uHand, 0, 1, 0, 1); szene(0, 1); gl.uniform1f(P.U.uKp, 1);
        gl.bindVertexArray(vaoP);
        poseSetzen(gl, P.U, Z.th); gl.uniform4fv(P.U.uOrt, Z.ort); gl.uniform1f(P.U.uArt, 0); gl.uniform1f(P.U.uOhne, 0); gl.drawArrays(gl.POINTS, 0, count);
        poseSetzen(gl, P.U, Z.fig); gl.uniform4f(P.U.uOrt, 0, 0, 0, 0); gl.uniform1f(P.U.uArt, 1); gl.uniform1f(P.U.uOhne, 1); gl.drawArrays(gl.POINTS, 0, count);
        gl.uniform1f(P.U.uArt, 0); gl.uniform1f(P.U.uOhne, 0);
        gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
        return;
      }
      if (u.nurHand && G && u.glatt) { // Etappe 4 in der Probe „glatt“: Hand und Unterarm als Fläche (aus Glas und Licht wie der Therapeut), über der Hülle
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.useProgram(G.p); blick(G, u); gl.bindVertexArray(vaoN); poseSetzen(gl, G.U, Z.th); gl.uniform4fv(G.U.uOrt, Z.ort);
        gl.uniform1f(G.U.uWer, 0); gl.uniform1f(G.U.uMusk, 0); gl.uniform4f(G.U.uHandG, 1, 1, 26, 60);
        gl.colorMask(false, false, false, false); gl.disable(gl.BLEND); gl.uniform1f(G.U.uTiefe, 1); gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0);
        gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1f(G.U.uTiefe, 0); gl.uniform1f(G.U.uK, u.fade); gl.uniform1f(G.U.uLichtG, 1); gl.uniform1f(G.U.uNeig, (u.tilt || 0) + (u.tiltD || 0)); gl.uniform1f(G.U.uStilT, opt.glatt === 2 ? 1 : 0);
        gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0);
        gl.uniform4f(G.U.uHandG, 0, 1, 0, 1); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
        return;
      }
      if (u.nurHand) { // Etappe 4: nur Hand und Unterarm, leuchtend über der Hülle (keine Tiefe – die Figur ist dort durchscheinend)
        gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.useProgram(P.p); blick(P, u); poseSetzen(gl, P.U, Z.th); gl.uniform4fv(P.U.uOrt, Z.ort);
        gl.uniform1f(P.U.uDpr, u.dpr); gl.uniform1f(P.U.uBau, 1); gl.uniform1f(P.U.uFade, u.fade); gl.uniform1f(P.U.uLiege, 0); gl.uniform1f(P.U.uHeim, 0); gl.uniform1f(P.U.uLicht, 1); gl.uniform1f(P.U.uMax, maxPt);
        gl.uniform1f(P.U.uGr, (u.px >= 1.25 ? 1.55 : 1.25) * Math.min(4.2, Math.max(1, 0.86 * u.s / u.px))); gl.uniform4f(P.U.uHand, 1, 1, 26, 60); szene(0, 1); gl.uniform1f(P.U.uKp, 1); // die Punkte wachsen mit dem Maßstab des Blicks – die Hand bleibt geschlossen
        gl.bindVertexArray(vaoP); gl.drawArrays(gl.POINTS, 0, count); gl.bindVertexArray(null);
        return;
      }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.colorMask(false, false, false, false); gl.disable(gl.BLEND);
      // Probe „glatt“: gT, gF (0 … 1) = wie weit Therapeut und Figur als Fläche stehen. Tiefe und Farbe kommen dann aus demselben Programm
      // (gleiche Rechnung, gleiche Tiefe); die Kleidung des Therapeuten sitzt über der Haut.
      // (im Schlussbild blendet die Fläche des Therapeuten bis Flug 0,1 aus – so lange verdeckt er noch, dann sind es nur noch seine Punkte)
      const gT = G ? (u.gT || 0) * u.fade : 0, gF = G ? (u.gF || 0) * u.fade : 0, thDa = u.bau > 0.35 && !(F && F[0] > (G && u.gT !== undefined ? 0.1 : 0.02)), glattDa = gT > 0.004 || gF > 0.004;
      const koerper = (Q, wer) => { // wer: 0 Therapeut · 1 Figur
        if (wer === 0) { poseSetzen(gl, Q.U, Z.th); gl.uniform4fv(Q.U.uOrt, Z.ort); } else { poseSetzen(gl, Q.U, Z.fig); gl.uniform4f(Q.U.uOrt, 0, 0, 0, 0); }
        if (Q === G) { gl.uniform1f(G.U.uWer, wer); gl.uniform1f(G.U.uMusk, wer === 1 && vaoH ? 1 : 0); gl.uniform1f(G.U.uKappe, Z.lage === 2 ? 2.2 : 1); }
        // die Figur: erst die Muskel-Hülle, dann die Haut darüber (nur wo kein Muskel liegt; ihr Saum läuft weich aus)
        if (Q === G && wer === 1 && vaoH) { gl.uniform1f(G.U.uWer, 2); gl.bindVertexArray(vaoH); gl.drawElements(gl.TRIANGLES, HU.idx.length, gl.UNSIGNED_INT, 0); gl.bindVertexArray(vaoN); gl.uniform1f(G.U.uWer, 1); }
        gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0);
      };
      const Q0 = glattDa ? G : T;
      gl.useProgram(Q0.p); blick(Q0, u); gl.bindVertexArray(vaoN); if (Q0 === G) gl.uniform1f(G.U.uTiefe, 1);
      if (thDa) koerper(Q0, 0); // solange der Therapeut noch Staub ist, verdeckt er nichts
      koerper(Q0, 1);
      if (vaoK && (u.liege || 0) > 0.5) { gl.useProgram(T.p); blick(T, u); poseSetzen(gl, T.U, null); gl.uniform4f(T.U.uOrt, 0, 0, 0, 0); gl.bindVertexArray(vaoK); gl.drawArrays(gl.TRIANGLES, 0, nK); }
      gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.depthMask(false);
      if (glattDa) { // die Flächen: deckend gemischt, der Rand läuft weich aus; danach gilt wieder die Mischart der Punkte
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(G.p); gl.bindVertexArray(vaoN); gl.uniform1f(G.U.uTiefe, 0); gl.uniform1f(G.U.uLichtG, u.licht === undefined ? 1 : u.licht); gl.uniform1f(G.U.uNeig, (u.tilt || 0) + (u.tiltD || 0)); gl.uniform1f(G.U.uStilT, opt.glatt === 2 ? 1 : 0);
        if (thDa && gT > 0.004) { gl.uniform1f(G.U.uK, gT); koerper(G, 0); }
        if (gF > 0.004) { gl.uniform1f(G.U.uK, gF); koerper(G, 1); }
        gl.blendFunc(gl.ONE, gl.ONE);
      }
      gl.useProgram(P.p); blick(P, u); poseSetzen(gl, P.U, Z.th); gl.uniform4fv(P.U.uOrt, Z.ort);
      gl.uniform1f(P.U.uDpr, u.dpr); gl.uniform1f(P.U.uBau, u.bau); gl.uniform1f(P.U.uFade, u.fade); gl.uniform1f(P.U.uLiege, u.liege || 0); gl.uniform1f(P.U.uHeim, u.heim || 0); gl.uniform1f(P.U.uLicht, u.licht === undefined ? 1 : u.licht); gl.uniform1f(P.U.uMax, maxPt);
      const grK = Z.lage ? Math.min(1.8, Math.max(0.85, u.s / u.px)) : 1;
      gl.uniform1f(P.U.uGr, (u.px >= 1.25 ? 1.55 : 1.25) * grK); gl.uniform4f(P.U.uHand, 0, 1, 0, 1); szene(Z.lage || 0, grK, F);
      const kp = G ? 1 - (u.gT || 0) : 1; gl.uniform1f(P.U.uKp, kp); // steht der Therapeut als Fläche, werden seine Punkte gar nicht erst gezeichnet
      gl.bindVertexArray(vaoP); if (kp > 0.004) gl.drawArrays(gl.POINTS, 0, count); else gl.drawArrays(gl.POINTS, nKoerper, count - nKoerper);
      gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    },
  };
}

// ---- Entwurf ?haus=1, Etappe 4 „Wo zwickt es?“ (20.12.2026; Kai 8:35: „Der Leitfaden als Körper gefällt mir aber auch sehr gut“) ----
// Die Figur allein, stehend in der Ruhelage, als glatte Fläche (Muskel-Hülle und Haut – dasselbe Programm wie im Startbild), ohne Punkte,
// Liege und Therapeut. Sie steht auf einer eigenen kleinen Zeichenfläche (wo.js) und wird nur gezeichnet, wenn sich der Blick ändert.
// Nur dieses Programm kennt uOrtW (Ort einer Stelle in der Ruhelage: |x|, y, z und ihr Halbmesser), uOrtS (Stauchung je Achse) und uOrtK
// (Stärke 0 … 1): dort leuchtet die Fläche in Bernstein (beide Körperseiten), der übrige Körper tritt etwas zurück. uRahmen (Mitte und
// halbe Maße in Bildpunkten der Zeichenfläche) mit uRahmenK: im nahen Blick läuft die Figur zum Rand des Ausschnitts weich aus, statt an
// der Kante der Zeichenfläche abzubrechen. Das Programm des Startbilds bleibt Zeichen für Zeichen, wie es ist – die Zeilen kommen über
// zwei Marken dazu.
const GL_FRAG_WO = (() => {
  const kopf = 'void main(){', ende = 'float a = uK * az * vHand;', rund = 'atan(vR.x, vR.z + 6.) / 6.2832 * .2';
  if (GL_FRAG.split(kopf).length !== 2 || GL_FRAG.split(ende).length !== 2 || GL_FRAG.split(rund).length !== 2) throw new Error('Therapeut: Marken für „Wo zwickt es?“ fehlen');
  // Farbton rund um den Körper: im Startbild springt er hinten in der Mitte (atan) – dort schaut nie jemand hin. Hier dreht sich die Figur
  // auch von hinten ins Bild (Nacken, Rücken), darum derselbe Verlauf ohne Sprung: vorn und an den Seiten gleich, hinten zurück zur Mitte.
  return GL_FRAG.replace(rund, 'vR.x / max(length(vec2(vR.x, vR.z + 6.)), .001) * .05').replace(kopf, 'uniform vec4 uOrtW, uRahmen; uniform vec3 uOrtS; uniform float uOrtK, uRahmenK;\n' + kopf).replace(ende, `if (uOrtK > 0.) {
    vec3 dq = (vec3(abs(vR.x), vR.yz) - uOrtW.xyz) * uOrtS / uOrtW.w; float g = exp(-dot(dq, dq)) * uOrtK, rest = uOrtK * (1. - g);
    vec3 bern = vec3(1., .66, .26);
    // der übrige Körper tritt zurück (dunkler, etwas entfärbt), damit die Stelle auch an den warm gefärbten Beinen trägt
    c = mix(c, vec3(dot(c, vec3(.3, .55, .15))), .28 * rest) * (1. - .42 * rest);
    c = mix(c, bern * (.5 + .52 * warm) * mix(1., tal, .5) + lw * pow(nh, 40.) * .35, g * .82) + bern * rand * g * .3;
  }
  ` + ende + `
  if (uRahmenK > 0.) { vec2 dr = abs(gl_FragCoord.xy - uRahmen.xy) / uRahmen.zw; a *= mix(1., (1. - smoothstep(.7, 1., dr.x)) * (1. - smoothstep(.72, 1., dr.y)), uRahmenK); }`);
})();
export function figurStage(gl, haut, huelle) {
  const G = programm(gl, GL_VERT, GL_FRAG_WO, ['aPos', 'aNrm', 'aKr', 'aCov']), HG = hautGlatt(haut), HUG = huelle ? hautGlatt(huelle) : null;
  const COV = huelle ? haut.covWo || (haut.covWo = hautBedeckt(haut, huelle, HG.nrm)) : null;
  const puffer = (data, ziel = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(ziel, b); gl.bufferData(ziel, data, gl.STATIC_DRAW); return b; };
  const lege = (i, b, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); };
  const vaoN = gl.createVertexArray(); gl.bindVertexArray(vaoN);
  lege(0, puffer(haut.pos), 3); lege(1, puffer(HG.nrm), 3); lege(2, puffer(HG.kr), 1); if (COV) lege(3, puffer(COV), 1); puffer(haut.idx, gl.ELEMENT_ARRAY_BUFFER);
  let vaoH = null;
  if (huelle) { vaoH = gl.createVertexArray(); gl.bindVertexArray(vaoH); lege(0, puffer(huelle.pos), 3); lege(1, puffer(HUG.nrm), 3); lege(2, puffer(HUG.kr), 1); puffer(huelle.idx, gl.ELEMENT_ARRAY_BUFFER); }
  gl.bindVertexArray(null);
  const nI = haut.idx.length, nH = huelle ? huelle.idx.length : 0;
  gl.useProgram(G.p); gl.uniform1f(G.U.uPS, 1); poseSetzen(gl, G.U, null); gl.uniform4f(G.U.uOrt, 0, 0, 0, 0); gl.uniform4f(G.U.uHandG, 0, 1, 0, 1);
  gl.uniform1f(G.U.uKappe, 1); gl.uniform1f(G.U.uStilT, 0); gl.uniform1f(G.U.uTilt, 0); gl.uniform1f(G.U.uLichtG, 1); gl.uniform1f(G.U.uMusk, vaoH ? 1 : 0);
  // erst die Muskel-Hülle, dann die Haut darüber (wie koerper() im Startbild)
  const beide = () => { if (vaoH) { gl.uniform1f(G.U.uWer, 2); gl.bindVertexArray(vaoH); gl.drawElements(gl.TRIANGLES, nH, gl.UNSIGNED_INT, 0); } gl.uniform1f(G.U.uWer, 1); gl.bindVertexArray(vaoN); gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_INT, 0); };
  return {
    // u: W, H (Maße der Bühne) · ax, ay (Anker) · fx, fy (Blickpunkt im gedrehten Blick) · s (Maßstab) · sway (Drehung) · tilt (Blick von oben,
    // entlang der Tiefe des gedrehten Blicks) · k (Deckkraft) · ort [|x|, y, z, Halbmesser], ortS [x, y, z], ortK (0 … 1) · rahmen [x, y, halbe Breite, halbe Höhe], rahmenK
    draw(u) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(G.p); gl.uniform2f(G.U.uRes, u.W, u.H); gl.uniform2f(G.U.uAnchor, u.ax, u.ay); gl.uniform4f(G.U.uView, u.fx, u.fy, u.s, u.sway);
      gl.uniform1f(G.U.uTiltD, u.tilt || 0); gl.uniform1f(G.U.uNeig, u.tilt || 0); gl.uniform1f(G.U.uK, u.k === undefined ? 1 : u.k);
      gl.uniform4fv(G.U.uOrtW, u.ort || [0, 0, 0, 1]); gl.uniform3fv(G.U.uOrtS, u.ortS || [1, 1, 1]); gl.uniform1f(G.U.uOrtK, u.ortK || 0);
      gl.uniform4fv(G.U.uRahmen, u.rahmen || [0, 0, 1, 1]); gl.uniform1f(G.U.uRahmenK, u.rahmenK || 0);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
      gl.colorMask(false, false, false, false); gl.disable(gl.BLEND); gl.uniform1f(G.U.uTiefe, 1); beide();
      gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(G.U.uTiefe, 0); beide();
      gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    },
  };
}
