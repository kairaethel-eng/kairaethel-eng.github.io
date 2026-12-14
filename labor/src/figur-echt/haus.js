// Probe Startbild 2 „Licht an“ (?heim=2, 14.12.2026, Kai: „Idee Haus mit Figur gut, Umsetzung noch nicht schön“):
// das Haus ist kein Strichbild mehr, sondern ein Raum aus geordneten Punkten und Licht – in derselben Projektion wie die Figur
// (Bildschirm = Anker + (Punkt − Blickpunkt) · Maßstab, Drehung um die Hochachse, leicht von oben), es wiegt also mit ihr.
// Gezeichnet wird auf der Zeichenfläche der Figur, vor ihr (draw: u.vor), leuchtend wie sie (Farben addieren sich).
// Alles Licht ist vorab gerechnet: jeder Punkt hat eine Farbe ohne Lampe (c0, Mondlicht) und eine mit Lampe (c1).
// Körper-Einheiten wie die Figur: Mitte x = 0, y nach oben (Sohle −204, Scheitel +204), z zum Betrachter.

const Y0 = -206, XW = 215, ZB = -104, ZF = 92, HW = 432, RISE = 122, OV = 26; // Boden, halbe Breite, Rückwand, offene Front, Wandhöhe, Dachhöhe, Dachüberstand
const EAVE = Y0 + HW, RIDGE = EAVE + RISE, SLOPE = RISE / XW, ZR0 = ZB - 10, ZR1 = ZF + 14; // Dach reicht vorn und hinten etwas über
const LAMP = [120, Y0 + 322, 10]; // Hängelampe: Lichtquelle
export const HAUS_LAMPE = LAMP;
const WIN = { x0: -180, x1: -100, y0: Y0 + 204, y1: Y0 + 346 }; // Fenster in der Rückwand
// Maße der Projektion für das Layout: größte halbe Breite (bei der stärksten Drehung), Oberkante und Unterkante über/unter der Körpermitte
export const HAUS_MASS = { halb: 264, oben: RIDGE + 24, unten: -(Y0 - (ZF + 96) * 0.16) + 4 };

const BONE = [0.894, 0.89, 0.847], AMBER = [0.91, 0.61, 0.19], KEY = [1, 0.85, 0.63], GLUT = [0.86, 0.47, 0.14], RIM = [0.5, 0.71, 0.88], DEEP = [0.27, 0.47, 0.56];
const NACHT = [0.3, 0.46, 0.78], GRUEN = [0.5, 0.69, 0.27], PETROL = [0.24, 0.6, 0.75], BLAU = [0.25, 0.53, 0.71];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Licht der Lampe an einem Punkt (n = Flächennormale oder null): fällt mit dem Abstand, Flächen zur Lampe hin sind heller
function lampe(p, n) {
  const dx = LAMP[0] - p[0], dy = LAMP[1] - p[1], dz = LAMP[2] - p[2], r = Math.hypot(dx, dy, dz) || 1;
  const lam = n ? clamp((n[0] * dx + n[1] * dy + n[2] * dz) / r, 0.22, 1) : 1;
  return lam / (1 + (r / 190) * (r / 190));
}
// Mondlicht durchs Fenster: ein schräges Feld auf dem Boden (nur ohne Lampe gut zu sehen)
function mond(p) {
  const t = (p[2] - ZB) / 150; if (t < 0 || t > 1) return 0;
  const cx = (WIN.x0 + WIN.x1) / 2 + t * 46, hw = (WIN.x1 - WIN.x0) / 2 * (1 + t * 0.25);
  return (1 - sstep(hw - 8, hw + 6, Math.abs(p[0] - cx))) * sstep(0.08, 0.3, t) * (1 - sstep(0.75, 1, t));
}

// Schatten auf dem Boden: liegt zwischen Bodenpunkt und Lampe die Figur (Säule um die Körperachse, oben schmaler) oder der Ball? 0 = frei … 1 = im Schatten
const BALL = { c: [-146, Y0 + 59, 26], R: 58 };
function schatten(p) {
  const dx = LAMP[0] - p[0], dy = LAMP[1] - p[1], dz = LAMP[2] - p[2];
  const l2 = dx * dx + dz * dz, t = clamp(((0 - p[0]) * dx + (2 - p[2]) * dz) / l2), h = dy * t, r = h < 190 ? 40 : h < 340 ? 58 : 26; // Beine · Rumpf mit Armen · Kopf
  const ab = Math.hypot(p[0] + dx * t, p[2] + dz * t - 2), fig = h > 396 ? 0 : 1 - sstep(r * 0.55, r * 1.2, ab);
  const bx = BALL.c[0] - p[0], by = BALL.c[1] - p[1], bz = BALL.c[2] - p[2], ll = dx * dx + dy * dy + dz * dz, tb = clamp((bx * dx + by * dy + bz * dz) / ll);
  const ball = 1 - sstep(BALL.R * 0.7, BALL.R * 1.15, Math.hypot(bx - dx * tb, by - dy * tb, bz - dz * tb));
  return Math.max(fig, ball);
}

// Punkte des Hauses. px = Bildpunkte je Körper-Einheit (CSS) – die Abstände sind am Bildschirm überall gleich (Linien 3,1 px, Flächen 6,2 px).
export function hausPunkte(px) {
  const P = [], A = [], C0 = [], C1 = [];
  const put = (p, kind, ord, par, c0, c1, mask = 0) => { P.push(p[0], p[1], p[2]); A.push(kind, ord, par, mask); C0.push(c0[0], c0[1], c0[2]); C1.push(c1[0], c1[1], c1[2]); };
  const dL = 3.1 / px, dF = 6.2 / px;
  // Linie aus gleich weit entfernten Punkten; o0…o1 = wann sie beim Aufbau entsteht; col(p, t) → [c0, c1]
  const linie = (a, b, o0, o1, size, col, d = dL, mask = 0) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(len / d));
    for (let i = 0; i <= n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; const [c0, c1] = col(p, t); put(p, 0, o0 + (o1 - o0) * t, size, c0, c1, mask); }
  };
  // Kante: ohne Lampe kühl und leise, mit Lampe in ihrer Farbe – heller, je näher an der Lampe (fest = Anteil, der nicht vom Abstand abhängt)
  const kante = (farbe, k0, k1, fest = 0.42, n = null) => (p) => { const I = lampe(p, n); return [mul(RIM, k0 * 1.3), mul(mix(farbe, KEY, I * 0.45), k1 * (fest + (1.32 - fest) * I))]; };
  const warm = (I, k) => mul(mix(GLUT, KEY, clamp(I * 1.15)), k);
  const roofY = (x) => RIDGE - Math.abs(x) * SLOPE, XE = XW + OV, YE = roofY(XE);

  // 1 · Schnittkante vorn: Boden, Pfosten, Giebel – die Silhouette, die man sofort als Haus liest
  linie([-XW, Y0, ZF], [XW, Y0, ZF], 0, 0.1, 2.3, kante(BONE, 0.55, 0.9, 0.6));
  linie([-XW, Y0, ZF], [-XW, EAVE, ZF], 0.1, 0.19, 2.1, kante(BONE, 0.45, 0.8, 0.6));
  linie([XW, Y0, ZF], [XW, EAVE, ZF], 0.1, 0.19, 2.1, kante(BONE, 0.45, 0.8, 0.6));
  for (const off of [0, 5.4 / px]) { // Dachkante doppelt = kräftiger Strich in Bernstein
    linie([-XE, YE - off, ZR1], [0, RIDGE - off, ZR1], 0.19, 0.31, 2.5, kante(AMBER, 0.55, 1.25, 0.85));
    linie([XE, YE - off, ZR1], [0, RIDGE - off, ZR1], 0.19, 0.31, 2.5, kante(AMBER, 0.55, 1.25, 0.85));
  }
  // Erdboden: die Bodenlinie läuft links und rechts vor dem Haus leise aus
  for (const sg of [-1, 1]) linie([sg * XW, Y0, ZF], [sg * (XW + 70), Y0, ZF], 0.08, 0.14, 1.6, (p, t) => [mul(RIM, 0.4 * (1 - t)), mul(BONE, 0.42 * (1 - t))]);
  // 2 · Kanten in die Tiefe und Rückseite
  linie([-XW, Y0, ZF], [-XW, Y0, ZB], 0.26, 0.38, 1.8, kante(BONE, 0.3, 0.55));
  linie([XW, Y0, ZF], [XW, Y0, ZB], 0.26, 0.38, 1.8, kante(BONE, 0.3, 0.7));
  linie([-XE, YE, ZR1], [-XE, YE, ZR0], 0.3, 0.42, 1.9, kante(AMBER, 0.34, 0.85, 0.7));
  linie([XE, YE, ZR1], [XE, YE, ZR0], 0.3, 0.42, 1.9, kante(AMBER, 0.34, 0.85, 0.7));
  linie([0, RIDGE, ZR1], [0, RIDGE, ZR0], 0.3, 0.42, 2.2, kante(AMBER, 0.42, 1.1, 0.8));
  linie([-XW, Y0, ZB], [XW, Y0, ZB], 0.36, 0.46, 1.7, kante(BONE, 0.26, 0.6), dL, 1);
  linie([-XW, Y0, ZB], [-XW, EAVE, ZB], 0.4, 0.48, 1.7, kante(BONE, 0.24, 0.5));
  linie([XW, Y0, ZB], [XW, EAVE, ZB], 0.4, 0.48, 1.7, kante(BONE, 0.24, 0.6));
  linie([-XE, YE, ZR0], [0, RIDGE, ZR0], 0.44, 0.52, 1.7, kante(AMBER, 0.24, 0.6, 0.6), dL, 1);
  linie([XE, YE, ZR0], [0, RIDGE, ZR0], 0.44, 0.52, 1.7, kante(AMBER, 0.24, 0.6, 0.6), dL, 1);
  linie([-XW, EAVE, ZF], [-XW, EAVE, ZB], 0.34, 0.44, 1.6, kante(BONE, 0.22, 0.45));
  linie([XW, EAVE, ZF], [XW, EAVE, ZB], 0.34, 0.44, 1.6, kante(BONE, 0.22, 0.6));
  // 3 · Dachstuhl: Sparren von der Traufe zum First, von vorn nach hinten – von unten warm angeleuchtet
  { const nSp = 8; for (let i = 1; i < nSp; i++) { const z = ZR1 + (ZR0 - ZR1) * (i / nSp), o = 0.42 + 0.2 * (i / nSp);
    for (const sg of [-1, 1]) linie([sg * XE, YE, z], [0, RIDGE, z], o, o + 0.07, 1.6, (p) => { const I = lampe(p, [-sg * 0.5, -0.86, 0]); return [mul(RIM, 0.16), warm(I, 0.3 + 2.3 * I)]; }, dL * 1.2, z < -20 ? 1 : 0); } }
  // 4 · Flächen als feines Raster: Boden (Dielen laufen in die Tiefe), Rückwand, rechte Wand von innen, linke Wand nur als Hauch
  const flaeche = (o, u, v, nu, nv, n, o0, col, mask = 0) => { for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const p = [o[0] + u[0] * i / nu + v[0] * j / nv, o[1] + u[1] * i / nu + v[1] * j / nv, o[2] + u[2] * i / nu + v[2] * j / nv];
    const r = Math.hypot(p[0], (p[1] - Y0) * 0.55, p[2]) / 470; const c = col(p, lampe(p, n)); if (c) put(p, 0, o0 + 0.3 * clamp(r), c[2] || 1.45, c[0], c[1], mask); } };
  { // Boden: Reihen im Abstand einer Diele, in der Reihe dicht – das Licht der Lampe liegt als Kreis darauf, unter der Figur ein weicher Schatten
    const nu = Math.round(2 * XW / (dF * 1.5)), nv = Math.round((ZF - ZB) / (dF * 0.62));
    flaeche([-XW, Y0, ZB], [2 * XW, 0, 0], [0, 0, ZF - ZB], nu, nv, [0, 1, 0], 0.5, (p, I) => {
      const sch = (1 - 0.85 * (1 - sstep(0.3, 1, Math.hypot(p[0] / 66, (p[2] - 2) / 36)))) * (1 - 0.72 * schatten(p)), M = mond(p);
      return [add(mul(DEEP, 0.24), mul(RIM, 0.75 * M)), warm(I, (0.16 + 2.6 * I) * sch), 1.5]; });
    // Licht fällt vor das Haus: der Boden läuft vor der offenen Front aus
    const nw = Math.round(96 / (dF * 0.62));
    flaeche([-XW - 30, Y0, ZF + dF * 0.62], [2 * XW + 60, 0, 0], [0, 0, 96], nu, nw, [0, 1, 0], 0.62, (p, I) => {
      const t = (p[2] - ZF) / 96, e = 1 - sstep(XW * 0.5, XW + 30, Math.abs(p[0] - 20 * t)), k = (0.14 + 2.2 * I) * e * Math.pow(1 - t, 1.4);
      return k < 0.02 ? null : [[0, 0, 0], warm(I * 0.7, k), 1.4]; });
  }
  { // Rückwand: warm um die Lampe, zum Rand hin dunkel; das Fenster bleibt frei
    const nu = Math.round(2 * XW / dF), nv = Math.round(HW / dF);
    flaeche([-XW, Y0, ZB], [2 * XW, 0, 0], [0, HW, 0], nu, nv, [0, 0, 1], 0.52, (p, I) => {
      if (p[0] > WIN.x0 - 3 && p[0] < WIN.x1 + 3 && p[1] > WIN.y0 - 3 && p[1] < WIN.y1 + 3) return null;
      return [mul(DEEP, 0.15), warm(I, 0.1 + 2.3 * I), 1.45]; }, 1);
    // Giebelfeld hinten: läuft nach oben aus
    for (let j = 1; j * dF < RISE - 4; j++) { const y = EAVE + j * dF, hw = (RIDGE - y) / SLOPE - 3, n = Math.floor(hw / dF);
      for (let i = -n; i <= n; i++) { const p = [i * dF, y, ZB], I = lampe(p, [0, 0, 1]); put(p, 0, 0.6 + 0.2 * (j * dF / RISE), 1.4, mul(DEEP, 0.12), warm(I, 0.08 + 2 * I), 1); } }
  }
  { const nu = Math.round((ZF - ZB) / dF), nv = Math.round(HW / dF); // rechte Wand (Innenseite sichtbar) und linke Wand (von außen, nur ein Hauch)
    flaeche([XW, Y0, ZB], [0, 0, ZF - ZB], [0, HW, 0], nu, nv, [-1, 0, 0], 0.54, (p, I) => [mul(DEEP, 0.14), warm(I, 0.1 + 2.2 * I), 1.45]);
    flaeche([-XW, Y0, ZB], [0, 0, ZF - ZB], [0, HW, 0], Math.round(nu / 1.5), Math.round(nv / 1.5), [1, 0, 0], 0.56, (p, I) => [mul(DEEP, 0.08), warm(I, 0.05 + 0.9 * I), 1.3]); }
  // 5 · Fenster: Rahmen und Kreuz, in den Scheiben die Nacht (kühl), ein paar Sterne; Fensterbank
  { const { x0, x1, y0, y1 } = WIN, z = ZB + 1, f = kante(KEY, 0.7, 1.05, 0.7), xm = (x0 + x1) / 2, ym = y0 + (y1 - y0) * 0.56;
    linie([x0, y0, z], [x1, y0, z], 0.62, 0.66, 2, f, dL, 1); linie([x0, y1, z], [x1, y1, z], 0.66, 0.7, 2, f, dL, 1);
    linie([x0, y0, z], [x0, y1, z], 0.62, 0.7, 2, f, dL, 1); linie([x1, y0, z], [x1, y1, z], 0.62, 0.7, 2, f, dL, 1);
    linie([xm, y0, z], [xm, y1, z], 0.68, 0.72, 1.6, f, dL, 1); linie([x0, ym, z], [x1, ym, z], 0.68, 0.72, 1.6, f, dL, 1);
    linie([x0 - 10, y0 - 6, z + 8], [x1 + 10, y0 - 6, z + 8], 0.7, 0.74, 2, kante(BONE, 0.55, 0.9, 0.6), dL, 1);
    const n = Math.round((x1 - x0) / (dF * 0.7)), m = Math.round((y1 - y0) / (dF * 0.7));
    for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) { const p = [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / m, ZB - 2], h = (p[1] - y0) / (y1 - y0);
      put(p, 0, 0.7 + 0.06 * h, 1.45, mul(mix(NACHT, RIM, h * 0.5), 0.62 + 0.36 * h), mul(mix(NACHT, RIM, h * 0.4), 0.55 + 0.3 * h), 1); }
    [[0.22, 0.8, 2.7], [0.7, 0.9, 2.2], [0.82, 0.62, 1.9], [0.33, 0.55, 1.8], [0.6, 0.72, 1.7]].forEach(([u, v, s]) => put([x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, ZB - 3], 0, 0.78, s, mul(BONE, 1), mul(BONE, 0.9), 1));
  }
  // Mondlicht als Strahl vom Fenster zum Feld am Boden (nur ohne Lampe zu sehen)
  { const a = [(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, ZB], b = [(WIN.x0 + WIN.x1) / 2 + 26, Y0 + 6, ZB + 86];
    for (let i = 0; i <= 7; i++) { const t = i / 7; put([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], 1, 0, 96 + 30 * t, mul(NACHT, 0.05 * (1 - 0.4 * t)), [0, 0, 0]); } }
  // 6 · Hängelampe: Kabel vom Dach, Schirm als Kuppel aus Ringen, Birne
  { const [lx, ly, lz] = LAMP;
    linie([lx, roofY(lx) - 2, lz], [lx, ly + 32, lz], 0.7, 0.76, 1.4, () => [mul(RIM, 0.3), mul(BONE, 0.55)]);
    { const hh = 31, dh = dL * 1.35, nr = Math.max(3, Math.round(hh / dh)); // Schirm: Kuppel, Ringe im gleichen Abstand wie die Punkte
      for (let k = 0; k <= nr; k++) { const h = 3 + (hh - 3) * k / nr, r = 28 * Math.sqrt(Math.max(0.004, 1 - Math.pow((h - 3) / (hh - 2.5), 2))), n = Math.max(5, Math.round(2 * Math.PI * r / (dL * 0.9)));
        for (let i = 0; i < n; i++) { const a = (i + (k & 1 ? 0.5 : 0)) / n * Math.PI * 2; put([lx + Math.cos(a) * r, ly + h, lz + Math.sin(a) * r], 0, 0.76 + 0.03 * k / nr, 1.9, mul(RIM, 0.5), mul(mix(AMBER, KEY, 0.2 + 0.25 * k / nr), 1.2)); } } }
    put([lx, ly, lz], 2, 0.8, 11, [0, 0, 0], mul(KEY, 1.3));           // Birne
    put([lx, ly - 2, lz], 1, 0, 62, [0, 0, 0], mul(KEY, 0.55));           // ihr Schein (Kegel und Raumlicht rechnet die Lichtfläche, siehe LICHT_FRAG)
    // Staub im Licht: wenige feine Punkte, die langsam treiben
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 46; i++) { const t = 0.12 + 0.8 * rnd(), a = rnd() * Math.PI * 2, r = (20 + 84 * t) * Math.sqrt(rnd());
      put([lx - 14 * t + Math.cos(a) * r, ly - (ly - Y0) * t, lz + Math.sin(a) * r * 0.7], 3, rnd(), 1.4 + rnd() * 1.2, [0, 0, 0], mul(KEY, 0.62 * (1 - t * 0.5))); }
    // Sterne über dem Dach: wenige, klein, neben den Dachflächen (nicht über der Überschrift)
    for (let i = 0; i < 40; i++) { const x = (rnd() * 2 - 1) * (XE + 40), y = EAVE - 20 + rnd() * (RISE + 26), sz = 1.2 + rnd() * 1.3, b = 0.3 + rnd() * 0.45;
      if (y < roofY(x) + 16 || Math.abs(x) < 40) continue; put([x, y, ZB - 40], 0, 0.86 + 0.1 * rnd(), sz, mul(BONE, b), mul(BONE, b * 0.7)); }
  }
  // 7 · Teppich: Ringe unter der Figur – sie steht auf etwas, nicht im Leeren
  for (let k = 0; k < 6; k++) { const r = 34 + k * 14, n = Math.round(2 * Math.PI * r / (dL * 1.1));
    for (let i = 0; i < n; i++) { const a = (i + (k & 1 ? 0.5 : 0)) / n * Math.PI * 2, p = [Math.cos(a) * r * 1.3, Y0 + 0.6, 2 + Math.sin(a) * r * 0.72], I = lampe(p, [0, 1, 0]);
      put(p, 0, 0.6 + 0.02 * k, 1.7, mul(RIM, 0.2), mul(mix(AMBER, KEY, I * 0.6), (0.4 + 1.9 * I) * (k === 5 ? 1.1 : 0.7) * (1 - 0.6 * schatten(p)))); } }
  // 8 · Pflanze vorn rechts: Topf und fünf volle Blätter (Grün aus dem Logo)
  { const bx = 172, bz = 54, topf = kante(BONE, 0.42, 0.95, 0.6);
    { const nr = Math.max(2, Math.round(27 / (dL * 1.3))); for (let k = 0; k <= nr; k++) { const h = 27 * k / nr, r = 12 + 4.5 * k / nr, n = Math.round(2 * Math.PI * r / dL);
      for (let i = 0; i < n; i++) { const a = (i + (k & 1 ? 0.5 : 0)) / n * Math.PI * 2, p = [bx + Math.cos(a) * r, Y0 + h, bz + Math.sin(a) * r * 0.8]; const [c0, c1] = topf(p); put(p, 0, 0.74 + h * 0.001, 1.6, c0, c1); } } }
    [[-0.34, 104, 8.5, -6], [-0.1, 150, 9.5, 5], [0.12, 128, 9, -4], [0.36, 92, 8, 7]].forEach(([ang, len, wd, dz]) => { // aufrechte Schwertblätter: Winkel zur Senkrechten, Länge, halbe Breite, Tiefe
      const dx = Math.sin(ang), dy = Math.cos(ang), zz = bz + dz, n = Math.round(len / (dL * 0.95)), x0 = bx + ang * 16;
      const blatt = (x, y, t, rip) => { const q = [x, y, zz], I = lampe(q, null); put(q, 0, 0.77 + 0.08 * t, rip ? 1.3 : 1.6, mul(RIM, rip ? 0.14 : 0.26), mul(mix(GRUEN, KEY, I * 0.3), (0.5 + 1.1 * I) * (rip ? 0.55 : 1.15))); };
      for (let i = 0; i <= n; i++) { const t = i / n, bog = ang * 14 * t * t, mx = x0 + dx * len * t + bog, my = Y0 + 27 + dy * len * t, w = wd * Math.pow(Math.sin(Math.PI * (0.2 + 0.8 * t)), 0.6) * Math.min(1, 0.45 + t * 2.2);
        if (i % 2 === 0 && t > 0.06 && t < 0.9) blatt(mx, my, t, true);
        blatt(mx - dy * w, my + dx * w, t, false); blatt(mx + dy * w, my - dx * w, t, false); } });
  }
  // Gymnastikball links: eine Kugel aus Breitenkreisen – rechts warm von der Lampe, links kühl vom Fenster (das sagt: Bewegung, Praxis)
  { const { R, c } = BALL, nr = Math.max(6, Math.round(Math.PI * R / (dL * 1.25)));
    for (let k = 1; k < nr; k++) { const th = Math.PI * k / nr, rr = Math.sin(th) * R, y = Math.cos(th) * R, n = Math.max(6, Math.round(2 * Math.PI * rr / (dL * 1.25)));
      for (let i = 0; i < n; i++) { const a = (i + (k & 1 ? 0.5 : 0)) / n * Math.PI * 2, nx = Math.sin(th) * Math.cos(a), nz = Math.sin(th) * Math.sin(a), ny = Math.cos(th);
        if (nz < -0.28) continue; // Rückseite entfällt
        const p = [c[0] + nx * R, c[1] + y, c[2] + nz * R], dx = LAMP[0] - p[0], dy = LAMP[1] - p[1], dz = LAMP[2] - p[2], dl = Math.hypot(dx, dy, dz);
        const key = clamp((nx * dx + ny * dy + nz * dz) / dl, 0, 1), rim = clamp(-nx * 0.85 + ny * 0.3 - nz * 0.2, 0, 1), vorn = sstep(-0.28, 0.2, nz);
        put(p, 0, 0.72 + 0.08 * (1 - k / nr), 1.55, mul(mix(BLAU, RIM, 0.5), (0.2 + 0.5 * rim) * vorn), add(mul(mix(PETROL, KEY, key * 0.75), (0.2 + 1.35 * key) * vorn), mul(RIM, 0.5 * rim * rim * vorn))); } }
    // sein Schatten auf dem Boden: ein leiser Ring, der Ball liegt auf
    { const n = Math.round(2 * Math.PI * 40 / dL); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; put([c[0] - 6 + Math.cos(a) * 44, Y0 + 0.5, c[2] + Math.sin(a) * 24], 0, 0.74, 1.4, mul(RIM, 0.12), mul(AMBER, 0.28)); } }
  }
  // 9 · Kamin auf der linken Dachfläche, daraus steigt langsam Rauch (jemand ist zu Hause)
  { const cx = -122, cz = -40, w = 14, top = RIDGE + 10, k = kante(BONE, 0.36, 0.7, 0.8);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) linie([cx + sx * w, roofY(cx + sx * w), cz + sz * w], [cx + sx * w, top, cz + sz * w], 0.6, 0.66, 1.6, k);
    [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([a, b, c, d]) => linie([cx + a * w, top, cz + b * w], [cx + c * w, top, cz + d * w], 0.66, 0.68, 1.6, k));
    for (let i = 0; i < 22; i++) put([cx, top + 2, cz], 4, i / 22, 0, [0, 0, 0], mul(BONE, 0.085));
  }
  // 10 · HOP im Giebel: die drei Kreise des Logos
  [[-30, GRUEN], [0, PETROL], [30, BLAU]].forEach(([x, c], k) => put([x, EAVE + 44, ZR1], 2, 0.84 + 0.02 * k, 23, mul(c, 0.36), mul(c, 1)));
  return { pos: new Float32Array(P), inf: new Float32Array(A), c0: new Float32Array(C0), c1: new Float32Array(C1), count: A.length / 4 };
}

const VERT = `#version 300 es
in vec3 aPos; in vec4 aInf; in vec3 aC0; in vec3 aC1;
uniform vec2 uRes, uAnchor; uniform vec4 uView;
uniform float uTilt, uDpr, uPx, uBau, uLicht, uTime, uFade, uMax; uniform vec3 uLampe;
out vec3 vCol; out float vSoft; out float vSize;
void main(){
  float kind = aInf.x, ord = aInf.y, par = aInf.z; vec3 P = aPos; float size = 1., a = 1., soft = 0.;
  if (kind > 3.5) { // Rauch: steigt, wird breiter und vergeht
    float f = fract(uTime * .028 + ord);
    P += vec3(sin(f * 5. + ord * 40.) * (3. + f * 9.) + f * 30., f * 42., cos(f * 4. + ord * 23.) * 6.);
    size = (14. + f * 34.) * uPx * uDpr; soft = 1.; a = pow(sin(3.14159 * f), 1.3) * uLicht;
  } else if (kind > 2.5) { // Staub im Licht
    P += vec3(sin(uTime * .11 + ord * 31.) * 7., sin(uTime * .07 + ord * 17.) * 9., cos(uTime * .09 + ord * 11.) * 6.);
    size = par * uDpr; a = uLicht * (.55 + .45 * sin(uTime * .3 + ord * 50.));
  } else if (kind > 1.5) { // Scheibe (Birne, Logo-Kreise): Durchmesser in Einheiten
    size = max(2. * uDpr, par * uPx * uDpr); a = smoothstep(ord - .03, ord + .03, uBau);
  } else if (kind > .5) { // weiches Licht: Durchmesser in Einheiten, nur mit Lampe
    size = par * uPx * uDpr; soft = 1.; a = 1.;
  } else { // geordneter Punkt: Größe in Bildpunkten
    size = par * uDpr; a = smoothstep(ord - .035, ord + .035, uBau);
  }
  float cg = cos(uView.w), sg = sin(uView.w);
  vec3 q = vec3(cg*P.x + sg*P.z, P.y - (-sg*P.x + cg*P.z) * uTilt, -sg*P.x + cg*P.z);
  vec2 s = uAnchor + vec2(q.x - uView.x, -(q.y - uView.y)) * uView.z;
  // hinter der Figur treten die Punkte zurück (alles leuchtet, nichts verdeckt – sonst schiene die Wand durch den Körper)
  float by = aPos.y + 204., hw = by > 352. ? 30. : by > 250. ? mix(74., 60., (by - 250.) / 102.) : mix(46., 74., clamp(by / 250., 0., 1.));
  float fx = abs(q.x) / hw, fig = exp(-fx * fx * 1.4) * smoothstep(-20., 20., by) * (1. - smoothstep(390., 430., by));
  a *= 1. - .8 * fig * aInf.w;
  if (size > uMax) { a *= 1.; size = uMax; }
  // das Licht breitet sich von der Lampe aus: nahe Punkte werden zuerst warm
  float L = kind > .5 && kind < 1.5 ? uLicht : smoothstep(0., 1., uLicht * 1.7 - length(aPos - uLampe) / 760.);
  vCol = mix(aC0 * 1.25, aC1, L) * a * uFade; vSoft = soft; vSize = size;
  gl_Position = dot(vCol, vec3(1.)) < .004 ? vec4(2., 2., 2., 1.) : vec4(s.x / uRes.x * 2. - 1., 1. - s.y / uRes.y * 2., 0., 1.);
  gl_PointSize = size;
}`;
const FRAG = `#version 300 es
precision mediump float;
in vec3 vCol; in float vSoft; in float vSize; out vec4 o;
void main(){
  float d = length(gl_PointCoord - .5), aa = min(.25, 1.3 / vSize);
  float k = mix(1. - smoothstep(.5 - aa, .5, d), pow(smoothstep(.5, 0., d), 1.6), vSoft);
  if (k < .003) discard;
  o = vec4(vCol * k, 0.);
}`;

// Lichtfläche: ein Rechteck über dem Haus, das Licht wird je Bildpunkt gerechnet (kein Punkt wäre groß genug, und es bleibt weich):
// der Raum leuchtet in der Form des Hauses (vordere und hintere Schnittfläche), am hellsten um die Lampe; darunter der Lichtkegel;
// nach außen ein Hof in die Nacht. Hinter der Figur tritt das Licht zurück – sie steht als Gestalt vor der hellen Wand.
const LICHT_VERT = `#version 300 es
in vec2 aQ; void main(){ gl_Position = vec4(aQ, 0., 1.); }`;
const LICHT_FRAG = `#version 300 es
precision highp float;
uniform vec3 uH[10];   // Haus: fünf Kanten vorn, fünf hinten – je Kante Normale nach außen (x, y) und Abstand; Bildpunkte, y nach unten
uniform vec3 uW[4];    // Fenster in der Rückwand: vier Kanten
uniform vec4 uL;       // Lampe x, y · Maßstab (Bildpunkte je Einheit) · Höhe der Lampe über dem Boden (Einheiten)
uniform vec4 uF;       // Figur: Achse x, Scheitel y, Sohle y (Bildpunkte) · Pixeldichte
uniform float uLicht, uFade, uHoch, uMond;
out vec4 o;
float haus(vec2 p, int k){ float d = -1e5; for (int i = 0; i < 5; i++) d = max(d, dot(p, uH[k + i].xy) + uH[k + i].z); return d; }
float fenster(vec2 p){ float d = -1e5; for (int i = 0; i < 4; i++) d = max(d, dot(p, uW[i].xy) + uW[i].z); return d; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uHoch - gl_FragCoord.y) / uF.w; float s = uL.z;
  float dv = haus(p, 0) / s, dh = haus(p, 5) / s, d = min(dv, dh);          // Abstand zur Hausform in Einheiten (innen negativ)
  float innen = 1. - smoothstep(-18., 6., d), beide = 1. - smoothstep(-16., 5., max(dv, dh));
  vec2 q = (p - uL.xy) / s; float r = length(q), dy = q.y;
  float nah = 1. / (1. + (r / 17.) * (r / 17.)), weit = 1. / (1. + (r / 160.) * (r / 160.));
  float unten = smoothstep(-70., 26., dy);                                  // der Schirm ist nach oben zu: über der Lampe bleibt es dämmrig
  float w = 30. + .4 * dy, dx = abs(q.x + .05 * dy);                         // Lichtkegel: wird nach unten breiter, weiche Ränder
  float kegel = (1. - smoothstep(.45 * w, w, dx)) * smoothstep(2., 46., dy) * (1. - smoothstep(.95 * uL.w, uL.w + 8., dy)) * (1. - .45 * dy / uL.w);
  // Figur als weiche Gestalt vor der hellen Wand
  float by = (uF.z - p.y) / s, hw = by > 352. ? 34. : by > 250. ? mix(80., 66., (by - 250.) / 102.) : mix(46., 80., clamp(by / 250., 0., 1.));
  float ax = abs(p.x - uF.x) / s / hw, fig = exp(-ax * ax * 1.5) * smoothstep(-30., 30., by) * (1. - smoothstep(380., 440., by));
  float fen = 1. - smoothstep(-3., 2., fenster(p) / s);
  float licht = (.014 + .034 * beide + (.3 + .56 * beide) * weit * (.22 + .78 * unten) + .17 * kegel) * innen * (1. - .68 * fig) * (1. - .88 * fen);
  float hof = (1. - innen) * exp(-max(d, 0.) / 60.) * .1 * (.35 + weit) * (.4 + .6 * unten);
  float I = licht + hof + .4 * nah;
  vec3 warm = mix(vec3(.9, .4, .13), vec3(1., .83, .55), clamp(.3 + weit * .7 * unten + kegel * .3 + nah, 0., 1.));
  vec3 nacht = vec3(.16, .3, .62);
  vec3 c = warm * I * uLicht + nacht * innen * ((.03 + .035 * beide) * uMond * (1. - uLicht) + fen * .1 * (uMond + uLicht));
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  o = vec4(max(c * uFade + n / 220., 0.), 0.);
}`;

// Bühne des Hauses auf der Zeichenfläche der Figur (eigenes Programm, eigene Puffer). draw() verändert nur Programm und Attribut-Satz.
export function hausStage(gl) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const U = {}; for (const n of ['uRes', 'uAnchor', 'uView', 'uTilt', 'uDpr', 'uPx', 'uBau', 'uLicht', 'uTime', 'uFade', 'uMax', 'uLampe']) U[n] = gl.getUniformLocation(prog, n);
  const vao = gl.createVertexArray(), bufs = {}; let count = 0, pxWar = 0;
  const progL = gl.createProgram(); gl.attachShader(progL, sh(gl.VERTEX_SHADER, LICHT_VERT)); gl.attachShader(progL, sh(gl.FRAGMENT_SHADER, LICHT_FRAG)); gl.bindAttribLocation(progL, 0, 'aQ'); gl.linkProgram(progL);
  if (!gl.getProgramParameter(progL, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(progL));
  const UL = {}; for (const n of ['uH', 'uW', 'uL', 'uF', 'uLicht', 'uFade', 'uHoch', 'uMond']) UL[n] = gl.getUniformLocation(progL, n);
  const vaoL = gl.createVertexArray(), bufL = gl.createBuffer(), quad = new Float32Array(8), ecken = new Float32Array(30), fen = new Float32Array(12);
  gl.bindVertexArray(vaoL); gl.bindBuffer(gl.ARRAY_BUFFER, bufL); gl.bufferData(gl.ARRAY_BUFFER, quad, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ECK = [[-XW, Y0], [-XW, EAVE], [0, RIDGE], [XW, EAVE], [XW, Y0]]; // Schnittfläche des Hauses, am Bildschirm im Uhrzeigersinn
  const maxPt = Math.min(512, (gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) || [1, 256])[1]);
  const fill = (px) => { // Punkte neu setzen, wenn sich der Maßstab merklich geändert hat (Abstände bleiben am Bildschirm gleich)
    if (pxWar && Math.abs(px / pxWar - 1) < 0.06) return; pxWar = px;
    const d = hausPunkte(px); count = d.count; gl.bindVertexArray(vao);
    for (const [name, data, size] of [['aPos', d.pos, 3], ['aInf', d.inf, 4], ['aC0', d.c0, 3], ['aC1', d.c1, 3]]) {
      const loc = gl.getAttribLocation(prog, name); if (loc < 0) continue;
      if (!bufs[name]) bufs[name] = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs[name]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
  };
  return {
    get count() { return count; },
    // u: W, H, ax, ay, fx, fy, s, sway, tilt, dpr, px (Maßstab des Startbilds), bau, licht, time, fade
    draw(u) {
      fill(u.px);
      // Lichtfläche zuerst (unter den Punkten)
      const cg = Math.cos(u.sway), sg = Math.sin(u.sway);
      const pr = (x, y, z) => [u.ax + (cg * x + sg * z - u.fx) * u.s, u.ay - (y - (-sg * x + cg * z) * u.tilt - u.fy) * u.s];
      if (u.licht > 0.002 || u.bau > 0.6) {
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        // Vieleck (am Bildschirm im Uhrzeigersinn) → je Kante Normale nach außen und Abstand
        const kanten = (pts, out, off) => pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l; out[off + i * 3] = nx; out[off + i * 3 + 1] = ny; out[off + i * 3 + 2] = -(a[0] * nx + a[1] * ny); });
        [ZF, ZB].forEach((z, k) => { const pts = ECK.map(([x, y]) => pr(x, y, z)); kanten(pts, ecken, k * 15); for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } });
        const m = 190 * u.s; x0 -= m; x1 += m; y0 -= m; y1 += m * 0.5;
        const cx = (x) => x / u.W * 2 - 1, cy = (y) => 1 - y / u.H * 2;
        quad.set([cx(x0), cy(y0), cx(x1), cy(y0), cx(x0), cy(y1), cx(x1), cy(y1)]);
        const L = pr(LAMP[0], LAMP[1], LAMP[2]), F = pr(0, 0, 0);
        gl.useProgram(progL); gl.bindVertexArray(vaoL); gl.bindBuffer(gl.ARRAY_BUFFER, bufL); gl.bufferSubData(gl.ARRAY_BUFFER, 0, quad);
        kanten([[WIN.x0, WIN.y0], [WIN.x0, WIN.y1], [WIN.x1, WIN.y1], [WIN.x1, WIN.y0]].map(([x, y]) => pr(x, y, ZB)), fen, 0);
        gl.uniform3fv(UL.uH, ecken); gl.uniform3fv(UL.uW, fen); gl.uniform4f(UL.uL, L[0], L[1], u.s, LAMP[1] - Y0); gl.uniform4f(UL.uF, F[0], F[1] - 204 * u.s, F[1] + 204 * u.s, u.dpr);
        gl.uniform1f(UL.uLicht, u.licht); gl.uniform1f(UL.uFade, u.fade); gl.uniform1f(UL.uHoch, gl.drawingBufferHeight); gl.uniform1f(UL.uMond, Math.min(1, Math.max(0, (u.bau - 0.6) / 0.4)));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.useProgram(prog); gl.bindVertexArray(vao);
      gl.uniform2f(U.uRes, u.W, u.H); gl.uniform2f(U.uAnchor, u.ax, u.ay); gl.uniform4f(U.uView, u.fx, u.fy, u.s, u.sway);
      gl.uniform1f(U.uTilt, u.tilt); gl.uniform1f(U.uDpr, u.dpr); gl.uniform1f(U.uPx, u.s); gl.uniform1f(U.uBau, u.bau); gl.uniform1f(U.uLicht, u.licht);
      gl.uniform1f(U.uTime, u.time); gl.uniform1f(U.uFade, u.fade); gl.uniform1f(U.uMax, maxPt); gl.uniform3f(U.uLampe, LAMP[0], LAMP[1], LAMP[2]);
      gl.drawArrays(gl.POINTS, 0, count);
    },
  };
}
