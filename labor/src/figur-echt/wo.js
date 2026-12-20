// Entwurf „Das Haus ordnet, der Körper führt“, Etappe 4 „Wo zwickt es?“ (?haus=1, 20.12.2026).
// Kai 20.12., 3:08 („Wie würdest du 1 und 3 fusionieren“), 8:35 („Der Leitfaden als Körper gefällt mir aber auch sehr gut“), Go 9:13.
// Die Figur steht in Kapitel 03 als Tafel: stehend, glatt und farbig wie im Startbild, sechs beschriftete Stellen. Wählt man eine, dreht
// sie sich dorthin, der Blick fährt nah heran und die Stelle leuchtet in Bernstein. Daneben stehen die Therapien, die dort häufig in Frage
// kommen (Aufbau der Seite: test-4/main.js, Block „Wo zwickt es?“).
// Gezeichnet wird auf dem Grafikchip, aber nur, solange man die Figur bedient – im ruhenden Zustand steht ein gewöhnliches Bild und der
// Grafikchip ist abgegeben (siehe initWo).
// Maße in Grundriss-Einheiten der Figur (408 hoch, Körpermitte bei 0; x seitlich, y nach oben, z nach vorn).
import { glContextTiefe } from './gl.js';
import { figurStage } from './therapeut.js';

const TILT = 0.1; // Blick leicht von oben
// Tafel: Drehung der ganzen Figur, Höhe des Ausschnitts
export const WO_TAFEL = { sway: -0.3, c: [0, 0, 0], h: 432 };
// name: Schild · titel: Überschrift der Karte · seite: Spalte des Schilds (−1 links, 1 rechts) · tafel: Ort des Punkts auf der Tafel
// ort, r, st: Mitte der Stelle (|x|, y, z), Halbmesser und Stauchung je Achse für das Leuchten · blick: Drehung, Mitte und Höhe des Ausschnitts
export const WO_ORTE = [
  { id: 'kiefer', name: 'Kiefer', titel: 'Kiefer', seite: -1, tafel: [-14.5, 165, 9], ort: [14.5, 167, 5], r: 12, st: [1, 1, 0.8], blick: { sway: 0.62, c: [-6, 172, 8], h: 82 } },
  { id: 'nacken', name: 'Nacken', titel: 'Nacken und Kopf', seite: 1, tafel: [11, 154, -12], ort: [0, 156, -15], r: 17, st: [0.8, 1, 1], blick: { sway: 2.7, c: [0, 160, -10], h: 104 } },
  { id: 'schulter', name: 'Schulter', titel: 'Schulter', seite: -1, tafel: [-46, 133, 0], ort: [45, 127, -3], r: 19, st: [1, 1, 1], blick: { sway: 0.42, c: [0, 130, 0], h: 118 } },
  { id: 'ruecken', name: 'Rücken', titel: 'Rücken', seite: 1, tafel: [25, 50, -14], ort: [0, 66, -22], r: 34, st: [0.74, 0.62, 1], blick: { sway: 3.0, c: [0, 62, -20], h: 196 } },
  { id: 'knie', name: 'Knie', titel: 'Knie', seite: -1, tafel: [-18, -92, 14], ort: [17.5, -94, 4], r: 17, st: [1, 1, 1], blick: { sway: -0.38, c: [0, -96, 5], h: 124 } },
  { id: 'fuss', name: 'Fuß', titel: 'Fuß und Ferse', seite: 1, tafel: [24, -190, 14], ort: [17, -191, -2], r: 24, st: [1, 1.15, 0.7], blick: { sway: 0.95, c: [0, -176, 4], h: 100 } },
];
const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// kürzester Weg zwischen zwei Drehungen
const dreh = (a, b, t) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };

// Blick eines Zustands in Maßen der Bühne M = { W, H, oben, unten }: Anker, Maßstab, Rahmen (Mitte und halbe Maße der freien Fläche)
const NAH_MAX = 3.6; // der nahe Blick ist höchstens so viel größer als die Tafel (am PC würde ein Kopf sonst die ganze Bühne füllen)
const blickVon = (k, M) => {
  const sT = Math.min((M.H - 22) / WO_TAFEL.h, (M.W * 0.5) / 170);
  if (k < 0) return { sway: WO_TAFEL.sway, c: WO_TAFEL.c, s: sT, ax: M.W / 2, ay: M.H / 2 - 2, rk: 0, rx: M.W / 2, ry: M.H / 2, rw: M.W / 2, rh: M.H / 2 };
  const o = WO_ORTE[k], fh = Math.max(120, M.H - M.oben - M.unten), s = Math.min(fh / o.blick.h, (M.W * 1.5) / o.blick.h, sT * NAH_MAX);
  // Rahmen: die Figur läuft bis zur Unterkante der Reiter und bis zur Karte weich aus – unter der Schrift der Reiter steht nichts
  return { sway: o.blick.sway, c: o.blick.c, s, ax: M.W / 2, ay: M.oben + fh / 2, rk: 1, rx: M.W / 2, ry: M.oben + fh / 2 + 3, rw: M.W / 2, rh: fh / 2 + 3 };
};
// Bildpunkt eines Körper-Orts in einem Blick (dieselbe Rechnung wie im Programm: blick() und bild() in therapeut.js)
const bild = (P, V) => { const cw = Math.cos(V.sway), sw = Math.sin(V.sway), q = (p) => [cw * p[0] + sw * p[2], p[1] - (-sw * p[0] + cw * p[2]) * TILT], a = q(P), f = q(V.c); return [V.ax + (a[0] - f[0]) * V.s, V.ay - (a[1] - f[1]) * V.s]; };
// Orte der sechs Punkte auf der Tafel und Maßstab (Bildpunkte der Bühne) – für Schilder und Linien, ohne Grafikchip rechenbar
export const woTafel = (M) => { const V = blickVon(-1, M); return { s: V.s, mitte: V.ax, orte: WO_ORTE.map((o) => bild(o.tafel, V)) }; };

// Der Grafikchip gehört der Figur nur, solange man sie bedient. Im ruhenden Zustand steht ihr Bild auf einer gewöhnlichen Zeichenfläche
// (bild, 2D). Darüber liegt eine zweite Fläche mit Grafikchip – eine einzige fürs ganze Leben der Seite: schlaf() schreibt das letzte Bild
// zurück und gibt den Chip ab (WEBGL_lose_context.loseContext), der nächste Griff holt ihn an derselben Fläche wieder (restoreContext) und
// baut Programm und Netze neu; das dauert einen Augenblick, so lange steht das Bild.
// Grund: Browser erlauben nur eine begrenzte Zahl solcher Flächen je Seite (Chromium am PC 16 – gemessen; am Android-Handy laut Quelltext
// acht). Wird es eine zu viel, verliert eine andere ihr Bild und bekommt es auf dieser Seite nicht wieder. Die Seite belegt ohne diesen
// Baustein schon sieben, mit dem Film acht. Gemessen in Chromium (20.12.2026, Einzelheiten in TECHNIK.md): eine abgegebene Fläche zählt nicht
// mehr mit; eine nur aus dem Dokument gelöste zählt weiter, bis der Speicher aufgeräumt wird – darum gibt es nie je Griff eine neue Fläche.
// Kommt der Chip nach dem Wecken nicht zurück (geduld), gibt es genau einmal eine neue Fläche, die dann belegt bleibt; scheitert auch das,
// meldet onBild({ tot: true }) und die Seite zeigt die Schilder als Zeile.
// sparsam: false schaltet das Abgeben aus – die Fläche bleibt dann belegt wie jede andere Bühne der Seite. Die Seite wählt das für alle
// Browser, die nicht auf Chromium beruhen (dort ist das Abgeben nicht gemessen; es würde nur Wartezeit beim Wecken kosten).
// bild: stehende Zeichenfläche (2D) · haut, huelle: Teile aus figur-echt.bin · masse(): { W, H, oben, unten } – Maße der Bühne in CSS-Punkten;
// oben/unten: so viel ist bei gewählter Stelle belegt (Reiter oben, Karte unten) · still(): Bewegung aus → Wechsel ohne Fahrt ·
// onBild(zustand): nach jedem Bild ({ i, t, ruht }), { tot: true } = kein Grafikchip mehr zu bekommen · ruhe: so lange nach dem letzten Griff
// bleibt der Chip belegt (ms) · geduld: so lange darf das Wecken dauern (ms) · sparsam: Chip nur während der Bedienung belegen
export function initWo({ bild, haut, huelle, masse, still = () => false, onBild = () => {}, ruhe = 6000, geduld = 1500, sparsam = true }) {
  const c2 = bild.getContext('2d');
  if (!c2) return null;
  // Lage der Fläche mit Grafikchip: WACH · GEHT (abgegeben, der Browser meldet es gleich) · RUHT (abgegeben, darf geweckt werden) · KOMMT (geweckt,
  // noch nicht da) · TOT (nicht mehr zu bekommen)
  const TOT = 0, WACH = 1, GEHT = 2, RUHT = 3, KOMMT = 4;
  // will: jemand wartet auf den Chip · nurBild: beim Ankommen nur das Bild erneuern und gleich wieder abgeben · dauernd: die Fläche bleibt belegt
  // (kein Rückweg) · aktuell: das stehende Bild zeigt den heutigen Zustand
  let cv = null, gl = null, ext = null, st = null, lage = TOT, will = false, nurBild = false, dauernd = false, ersetzt = false, frisch = false, aktuell = false, idle = 0, uhr = 0, gen = 0;
  const warter = [];
  const mix = (a, b, t) => a + (b - a) * t;
  const zw = (A, B, t) => ({ sway: dreh(A.sway, B.sway, t), c: [mix(A.c[0], B.c[0], t), mix(A.c[1], B.c[1], t), mix(A.c[2], B.c[2], t)], s: Math.exp(mix(Math.log(A.s), Math.log(B.s), t)),
    ax: mix(A.ax, B.ax, t), ay: mix(A.ay, B.ay, t), rk: mix(A.rk, B.rk, t), rx: mix(A.rx, B.rx, t), ry: mix(A.ry, B.ry, t), rw: mix(A.rw, B.rw, t), rh: mix(A.rh, B.rh, t) });
  let M = masse(), i = -1, von = blickVon(-1, M), nach = von, t = 1, dauer = 0.95, t0 = 0, raf = 0, ortAlt = -1, ortNeu = -1, jetzt = von, ortK = 0, ortI = -1;
  const groesse = () => { M = masse(); const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(2, Math.round(M.W * dpr)), h = Math.max(2, Math.round(M.H * dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return dpr; };
  const beruehrt = () => { clearTimeout(idle); idle = dauernd ? 0 : setTimeout(() => { idle = 0; if (t >= 1) schlaf(); }, ruhe); };
  // eine Fahrt ohne weiteres Bild beenden: der Zustand steht am Ziel
  const ende = () => { t = 1; if (raf) { cancelAnimationFrame(raf); raf = 0; } jetzt = nach; ortAlt = ortNeu; ortI = ortNeu; ortK = ortNeu >= 0 ? 1 : 0; };
  const zeigBild = () => { if (cv) cv.style.visibility = 'hidden'; bild.style.visibility = ''; };
  const melde = (da) => warter.splice(0).forEach((r) => r(da));
  // Programm und Netze anlegen – nach jedem Wecken neu, mit dem Grafikchip gehen sie verloren
  function baue() {
    try { st = figurStage(gl, haut, huelle); } catch (e) { console.error(e); st = null; return false; }
    lage = WACH; frisch = true;
    return true;
  }
  // die Fläche mit Grafikchip anlegen: einmal beim Start, ein zweites Mal nur als Ersatz (siehe ersatz)
  function flaeche() {
    const c = document.createElement('canvas'); c.className = 'wo-gl'; c.setAttribute('aria-hidden', 'true'); c.style.visibility = 'hidden';
    const g = glContextTiefe(c, true, true);
    if (!g) return false;
    const x = g.getExtension('WEBGL_lose_context');
    // preventDefault erlaubt das spätere Wecken; eine abgelöste alte Fläche bleibt verloren
    c.addEventListener('webglcontextlost', (e) => { if (c !== cv) return; e.preventDefault(); verlust(); });
    c.addEventListener('webglcontextrestored', () => { if (c === cv) zurueck(); else if (x) x.loseContext(); });
    if (cv) cv.remove();
    cv = c; gl = g; ext = x; if (!x || !sparsam) dauernd = true;
    bild.after(c);
    return baue();
  }
  // die Fläche hat den Grafikchip verloren: selbst abgegeben (schlaf) oder vom Browser genommen (zu viele Flächen, Speicher)
  function verlust() {
    if (lage === WACH) {
      // vom Browser genommen: das stehende Bild kommt zurück; ist es veraltet, holt ein kurzes Wecken das heutige nach
      st = null; clearTimeout(idle); idle = 0; if (t < 1) ende(); zeigBild();
      if (!ext) { sterbe(); return; }
      lage = GEHT; if (!aktuell) { will = true; nurBild = true; }
    }
    if (lage !== GEHT) return;
    // wecken erlaubt der Browser erst, wenn dieses Ereignis ganz durch ist – darum eine Aufgabe später
    const g0 = ++gen;
    setTimeout(() => { if (lage !== GEHT || g0 !== gen) return; lage = RUHT; if (will) hole(); }, 0);
  }
  // der Grafikchip ist wieder da: nach hole() – oder von selbst, wenn der Browser ihn genommen hatte
  function zurueck() {
    clearTimeout(uhr); uhr = 0;
    if (lage === WACH || lage === TOT) return;
    if (!will) { lage = GEHT; gen++; ext.loseContext(); return; } // niemand wartet: gleich wieder abgeben
    if (!baue()) { sterbe(); return; }
    angekommen();
  }
  // Grafikchip holen. true: ist da · false: kommt gleich (dann geht es in angekommen() weiter) oder ist nicht mehr zu bekommen (Lage TOT)
  function hole() {
    if (lage === WACH) return true;
    if (lage === TOT) return false;
    will = true;
    if (lage === RUHT) { lage = KOMMT; try { ext.restoreContext(); } catch (e) { /* dann greift der Ersatz nach Ablauf der Geduld */ } }
    if (!uhr) uhr = setTimeout(ersatz, geduld);
    return false;
  }
  // der Grafikchip kommt nicht zurück: genau einmal eine neue Fläche, die dann belegt bleibt
  function ersatz() {
    uhr = 0; if (lage !== KOMMT && lage !== GEHT) return;
    if (!ersetzt) { ersetzt = true; dauernd = true; if (flaeche()) { angekommen(); return; } }
    sterbe();
  }
  function sterbe() { lage = TOT; st = null; will = false; nurBild = false; clearTimeout(idle); idle = 0; clearTimeout(uhr); uhr = 0; if (t < 1) ende(); zeigBild(); melde(false); onBild({ tot: true }); }
  // der Grafikchip ist da: weiter, wo es wartete
  function angekommen() {
    will = false; melde(true);
    if (nurBild) { nurBild = false; if (t < 1) ende(); zeichne(); schlaf(); return; }
    if (t < 1) { t0 = performance.now(); zeichne(); if (!raf) raf = requestAnimationFrame(lauf); } else { zeichne(); ortAlt = ortNeu; beruehrt(); }
  }
  // ohneOrt (nur Prüfhilfe): dasselbe Bild ohne das Leuchten der Stelle
  function zeichne(ohneOrt = false) {
    if (lage !== WACH) return;
    const dpr = groesse(), V = t >= 1 ? nach : zw(von, nach, easeIO(clamp(t))); jetzt = V; // am Ziel genau der Zielblick: das ruhende Bild hängt nicht vom Weg dorthin ab
    // Leuchten: beim Wechsel der Stelle blendet die alte aus, dann die neue ein; zur Tafel zurück blendet sie zügig aus
    if (ortAlt >= 0 && ortNeu >= 0 && ortAlt !== ortNeu) { ortI = t < 0.45 ? ortAlt : ortNeu; ortK = t < 0.45 ? 1 - smooth(0, 0.4, t) : smooth(0.5, 1, t); }
    else if (ortNeu >= 0) { ortI = ortNeu; ortK = ortAlt === ortNeu ? 1 : smooth(0.35, 1, t); }
    else { ortI = ortAlt; ortK = ortAlt >= 0 ? 1 - smooth(0, 0.5, t) : 0; }
    const cw = Math.cos(V.sway), sw = Math.sin(V.sway), o = ortI >= 0 ? WO_ORTE[ortI] : null;
    gl.viewport(0, 0, cv.width, cv.height);
    st.draw({ W: M.W, H: M.H, ax: V.ax, ay: V.ay, fx: cw * V.c[0] + sw * V.c[2], fy: V.c[1] - (-sw * V.c[0] + cw * V.c[2]) * TILT, s: V.s, sway: V.sway, tilt: TILT, k: 1,
      ort: o ? [o.ort[0], o.ort[1], o.ort[2], o.r] : null, ortS: o ? o.st : null, ortK: o && !ohneOrt ? ortK : 0,
      rahmen: [V.rx * dpr, (M.H - V.ry) * dpr, V.rw * dpr, V.rh * dpr], rahmenK: V.rk });
    if (ohneOrt) return;
    if (frisch) { frisch = false; cv.style.visibility = ''; bild.style.visibility = 'hidden'; } // ab jetzt zeigt die Fläche mit Grafikchip das Bild
    aktuell = false;
    onBild({ i, t: clamp(t), ruht: t >= 1 });
  }
  // Grafikchip abgeben: eine laufende Fahrt endet sofort, das letzte Bild wandert auf die stehende Zeichenfläche
  function schlaf() {
    clearTimeout(idle); idle = 0;
    if (lage !== WACH) { if (will) { nurBild = true; if (t < 1) ende(); } return; } // der Chip kommt gerade erst: dann nur noch das Bild holen
    if (t < 1) ende();
    zeichne(); ortAlt = ortNeu;
    if (dauernd) return;
    if (bild.width !== cv.width || bild.height !== cv.height) { bild.width = cv.width; bild.height = cv.height; } else c2.clearRect(0, 0, bild.width, bild.height);
    c2.drawImage(cv, 0, 0); aktuell = true; zeigBild();
    st = null; lage = GEHT; ext.loseContext();
  }
  function lauf(now) {
    raf = 0; if (lage !== WACH) return;
    t = still() ? 1 : clamp((now - t0) / (dauer * 1000));
    zeichne();
    if (t < 1) raf = requestAnimationFrame(lauf); else { ortAlt = ortNeu; beruehrt(); }
  }
  // k: −1 Tafel · 0 … 5 Stelle; Rückgabe false = kein Grafikchip mehr (der Zustand ist trotzdem gemerkt)
  function zeig(k, sofort = false) {
    k = k >= 0 && k < WO_ORTE.length ? k : -1;
    if (k === i && t >= 1) return true;
    M = masse(); von = jetzt; nach = blickVon(k, M); ortAlt = ortK > 0.02 ? ortI : -1; ortNeu = k; i = k; nurBild = false;
    if (lage === TOT) { ende(); return false; }
    const weg = Math.abs(dreh(von.sway, nach.sway, 1) - von.sway); dauer = 0.85 + 0.25 * Math.min(1, weg / 2.2);
    clearTimeout(idle); idle = 0;
    if (sofort || still()) { t = 1; if (raf) { cancelAnimationFrame(raf); raf = 0; } if (hole()) { zeichne(); ortAlt = ortNeu; beruehrt(); } return true; }
    t = 0; if (hole()) { t0 = performance.now(); if (!raf) raf = requestAnimationFrame(lauf); }
    return true;
  }
  // Maße der Bühne haben sich geändert: Ziel neu rechnen, ein Bild zeichnen
  function neu() { M = masse(); nach = blickVon(i, M); if (t >= 1) { von = nach; if (hole()) { zeichne(); beruehrt(); } } }
  if (!flaeche()) return null;
  zeichne(); schlaf();
  return {
    zeig, neu, schlaf,
    get i() { return i; },
    ruht: () => t >= 1,
    wach: () => lage === WACH,
    // Prüfhilfe: Lage der Fläche mit Grafikchip in Worten
    lage: () => ['tot', 'wach', 'geht', 'ruht', 'kommt'][lage] + (dauernd ? ' dauernd' : ''),
    // Prüfhilfe: Anteil gefüllter Bildpunkte (voll) und davon der Anteil, den das Leuchten der Stelle heller macht (leuchtet) – dazu
    // weckt sie die Fläche, zeichnet das Bild einmal ohne und einmal mit Leuchten und liest beide im selben Zug
    pixel: () => new Promise((r) => { if (hole()) r(true); else if (lage === TOT) r(false); else warter.push(r); }).then((da) => {
      if (!da || lage !== WACH) return null;
      groesse(); const w = cv.width, h = cv.height, lies = () => { const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
      zeichne(true); const b = lies(); zeichne(); const a = lies(); if (t >= 1) beruehrt();
      let voll = 0, hell = 0; for (let j = 0; j < a.length; j += 4) { if (a[j + 3] > 40) { voll++; if (a[j] > b[j] + 12 && a[j + 1] > b[j + 1] + 4) hell++; } }
      return { voll: +(voll / (w * h)).toFixed(4), leuchtet: +(hell / Math.max(1, voll)).toFixed(4), w, h }; }),
    // Prüfhilfe: Anteil gefüllter Bildpunkte im stehenden Bild
    stehend: () => { const w = bild.width, h = bild.height; if (!w || !h) return 0; const px = c2.getImageData(0, 0, w, h).data; let voll = 0; for (let j = 3; j < px.length; j += 4) if (px[j] > 40) voll++; return +(voll / (w * h)).toFixed(4); },
  };
}
