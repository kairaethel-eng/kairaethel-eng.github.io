// Entwurf „Echte Figur“ (23.11.2026, Go Kai „Empfehlung“ zum Vorschlag „anatomischer + Kino“): Kopie von ../feinschliff/kapitel.js
// (Stand 22.11., = Kapitel 01 in Puls). Ablauf, Texte, Stationen, Lösen und Weiter-Hinweis unverändert. Neu:
//   • Figur aus echten Daten (figur.js + gl.js dieser Seite, assets/figur-echt.bin): Haut, Skelett, Gehirn mit Windungen, Muskeln
//     der Stationen, Nervenbahnen an echten Landmarken – der Leuchtpunkt folgt Rückenmark und Ischiasnerv (LINES aus den Daten)
//   • Umschalter in drei Stufen: „heute“ (Figur von Puls, ../feinschliff, zweite Zeichenfläche, erst beim ersten Umschalten gebaut),
//     „1“ = anatomisch echt (uKino 0), „1+2“ = mit Scan-Linie, Filmlicht und Röntgen-Lupe (uKino 1, weich überblendet)
// Adresse: ?stil=heute|echt|kino (Start, Standard kino) · ?abstand=1.6 · ?neigung=0 · ?text=bisher
// Ab hier der Kopf von „Feinschliff“:
// Ablauf, Texte, Lösen, Weiter-Hinweis unverändert. Neu:
//   • zwei Bühnen übereinander: „neu“ (figur.js + gl.js dieser Studie: geordnete Punkte, Kantenlicht, scharfe Punkte) und
//     „bisher“ (Figur plus unverändert aus ../figur-plus, wird erst beim ersten Umschalten gebaut); setStyle() blendet über
//   • Zeiger (PT): Maus oder Finger → Punkte in der Nähe werden größer und heller (uPtr im Shader)
//   • Klasse kf-fein an der Bühne = ruhigere Schrift und gestaffeltes Einblenden (fein.css); aus mit ?text=bisher
// Adresse: ?stil=bisher (Start mit der alten Figur) · ?abstand=1.6 (Punktabstand in Einheiten) · ?neigung=0 (Zeilen ohne Bogen)
//   · ?zeichen=ring (große Punkte als Ringe) · ?text=bisher
// Ab hier der Kopf von „Figur plus“:
// Entwurf „Figur plus“ (16.11.2026, Auftrag Kai): Kopie von ../kopf-fuss/kapitel.js (Stand 16.11.) mit neuer Figur –
// deutliche Körperkonturen, Gehirn an Station 01, Nervensystem statt der einen Lichtlinie; alles Partikel (figur.js, gl.js).
// Unterschiede zum Baustein: keine SVG-Lichtlinie (die Nerven sind Punkte und leuchten mit der Lichtspitze auf, uTip),
// SVG-Linien nur noch ohne WebGL (Gehirn + Nerven gepunktet), am Schluss zieht sich nichts zurück (keine Übergabe an Puls).
// Bei einer Übernahme in Puls: diese Dateien ersetzen den Baustein, und Form 0 in test-4/shapes.js braucht denselben Umriss.
// Ab hier der Kopf des Bausteins:
// Baustein „Von Kopf bis Fuß“ (Auftrag K, Go Kai 16.11.2026; seit 16.11. auch Kapitel 01 in Puls): die Fahrt von Kopf bis Fuß
// verschmilzt mit „Spannung lösen“. Genutzt von der Entwurfsseite (src/kopf-fuss/main.js) und von Puls (src/test-4/main.js).
// Alles ist Funktion des Scroll-Fortschritts u (Bildschirmhöhen seit Beginn der Bühne), weich nachgeführt (us):
//   KEYS → Blick (Blickpunkt, Maßstab, Anker) + Spitze der Lichtlinie; an jeder Station hält die Fahrt ~0,75 Höhen.
// Weiter-Hinweis (Go Kai 16.11. „A + B“): im Halt füllt sich der Ring wie ein Fortschrittsbalken, die Linie kriecht weiter,
// der Strich rechts füllt sich mit (A); wer ~3 s still steht, sieht die Pille „Weiter scrollen“, die zur nächsten Station gleitet (B).
// Partikel: gl.js (Körper-Shader aus Puls, eigene Bühne). Darüber gestochen scharf als SVG: Lichtlinie, Leuchtpunkt, Ringe,
// Verbindungslinie (PC). Lösen: Finger-/Maus-Pinsel wie Puls (Zeichenfläche, Rest ≤ 8 = gelöst) oder Tippen (Welle ab Tippstelle);
// wer weiterscrollt, löst die Stelle mit der Lichtlinie.
// Übergabe an Puls (Go Kai „nahtlos“): fitE() = Lage der Figur im Schlussbild, handK() 0→1 am Ende (eigene Bühne blendet aus,
// Puls zeigt dieselbe Figur und löst sie in die Bewegungslinien auf), sway()/breath()/calm() für gleichen Atem und gleiches Wiegen.
import { STATIONS, LINES as LINES_H, lineTo, BODY_SVG, CROWN, SOLE, SPLIT as SPLIT_H, BODY_W, BODY_H, nerveSvg, brainSvg } from '../figur-plus/figur.js';
import { finePoints } from '../feinschliff/figur.js';
import { glContext, createStage as fineStage } from '../feinschliff/gl.js';
import { echtPoints } from './figur.js';
import { createStage, glContextTiefe } from './gl.js';
import { startWahl } from './daten.js';
import { hausStage, HAUS_MASS, HAUS_LAMPE } from './haus.js';
import { handPosen, schlussPosen, lagePosen, LAGE, therapeutStage, TH_MASS, SITZ, SITZ_MASS, posen, rueckenZ } from './therapeut.js';
import { GEL, stellePunkt } from './pose.js';
import { hirnGlattStage } from './hirnglatt.js';
import { glashausStage, GH_MASS, GH_ORTE, ghBild } from './glashaus.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => t * t * (3 - 2 * t);
const fmt = (n) => n.toFixed(2);
// Kreisbogen um 0|0 mit Radius r, ab 12 Uhr im Uhrzeigersinn, Anteil k (0…1); voll = zwei Halbbögen
function arcD(r, k) {
  if (k <= 0.001) return '';
  if (k >= 0.999) return `M0 ${fmt(-r)}A${fmt(r)} ${fmt(r)} 0 1 1 0 ${fmt(r)}A${fmt(r)} ${fmt(r)} 0 1 1 0 ${fmt(-r)}`;
  const a = k * Math.PI * 2;
  return `M0 ${fmt(-r)}A${fmt(r)} ${fmt(r)} 0 ${k > 0.5 ? 1 : 0} 1 ${fmt(Math.sin(a) * r)} ${fmt(-Math.cos(a) * r)}`;
}

// ---------- Fahrplan: [u, Spitze der Lichtlinie (y), Blick] – Blick 'A' = ganze Figur (Start), 'E' = ganze Figur (Schluss), 0…3 = Station ----------
// Im Halt kriecht die Linie um CREEP weiter (gleichmäßig, damit jeder kleine Wischer sichtbar etwas bewegt)
const CREEP = [8, 8, 6, 4];
// Seit 18.11.2026 (Kai: „weniger scrollen oder wischen“) rund ein Drittel kürzer: Halt je Station 0,42 statt 0,75 Bildschirmhöhen,
// Fahrt dazwischen 0,5–0,58 statt 0,75–0,95, Schluss 0,74 statt 0,85 (vorher: U_LEN 8,2, --len 9,2).
export let KEYS = [
  [0.05, CROWN, 'A'],
  [0.55, STATIONS[0].tip, 0], [0.97, STATIONS[0].tip + CREEP[0], 0],
  [1.49, STATIONS[1].tip, 1], [1.91, STATIONS[1].tip + CREEP[1], 1],
  [2.49, STATIONS[2].tip, 2], [2.91, STATIONS[2].tip + CREEP[2], 2],
  [3.49, STATIONS[3].tip, 3], [3.91, STATIONS[3].tip + CREEP[3], 3],
  [4.41, SOLE, 'E'],
];
export let U_LEN = 5.15; // Ende der Bühne (Länge der Strecke = U_LEN + 1 Bildschirmhöhe, CSS .kf --len 6.15 in fein.css)
let ARR = STATIONS.map((_, i) => KEYS[1 + 2 * i][0]), LEAVE = STATIONS.map((_, i) => KEYS[2 + 2 * i][0]);
// Fahrplan „ins Gehirn“ (Fassungen K und M, 25.11.2026 abends – Kai: „viele Scrolls mit wenig sichtbarem Effekt“): rund ein Viertel kürzer,
// und kein Halt steht mehr still – im Halt (Blick i → 'h' + i) dreht sich das Gehirn schon ein Stück zum nächsten Areal und kommt etwas
// näher, jeder Wischer bewegt also sichtbar etwas. Die Lichtspitze bleibt unter dem Hirnstamm stehen und läuft erst am Schluss,
// wenn der Blick zurückfährt, durch den ganzen Körper: das Nervensystem wächst vom Gehirn bis in die Füße (Schlussbild).
const TIP_H = 52;
const KEYS_HIRN = [
  [0.04, CROWN, 'A'],
  [0.46, TIP_H, 0], [0.80, TIP_H, 'h0'],
  [1.16, TIP_H, 1], [1.50, TIP_H, 'h1'],
  [1.86, TIP_H, 2], [2.20, TIP_H, 'h2'],
  [2.56, TIP_H, 3], [2.90, TIP_H, 'h3'],
  // Fahrt am Rückenmark (25.11.2026 nachts, Kai: „von der Gehirn-Ansicht das Nervensystem/Rückenmark runter scrollen“, „die Figur seitlich“):
  // der Blick schwenkt ins Profil und gleitet am Rückenmark hinunter (R1 Hals und Brust, R2 Lende); die Nerven wachsen mit der Lichtspitze
  // aus dem Rückenmark. Dann die ganze Figur von der Seite ('E') – dort entsteht über die Zeit der Leitsatz (S.txt, siehe update).
  [3.34, 176, 'R1'], [3.76, 276, 'R2'],
  [4.18, SOLE, 'E'], [4.5, SOLE, 'E'],
];
// Fassung „Segmente“ (?seg=1, 27.11.2026 – Kai: „das Kapitel ‚Jedes Segment erzählt etwas anderes‘ mit in die Startfigur integriert“):
// die Fahrt am Rückenmark hält an den sechs Abschnitten von Kapitel 03. Blick 'G' + i = Ankunft, 'g' + i = Ende des Halts (ein Stück
// weitergedreht und näher – kein Halt steht still). Die Lichtspitze steht je Halt auf der Höhe des Abschnitts (Grundriss).
const SEG_BY = [55, 70, 94, 128, 176, 194], SEG_U0 = 3.3, SEG_DU = 0.56, SEG_HALT = 0.3;
const KEYS_SEG = [...KEYS_HIRN.slice(0, 9), ...SEG_BY.flatMap((by, i) => [[SEG_U0 + i * SEG_DU, by, 'G' + i], [SEG_U0 + i * SEG_DU + SEG_HALT, by + 4, 'g' + i]]), [6.82, SOLE, 'E'], [7.14, SOLE, 'E']];
const U_LEN_SEG = 7.59;
// Texte: Abschnitt, Name, Überschrift (das Versorgungsgebiet aus Kapitel 03), „Typisch“ wörtlich aus Kapitel 03
const SEG_TXT = [
  ['C1–C2', 'Atlas und Axis', 'Hinterkopf und Nacken.', 'Vom Nacken aufsteigender Spannungskopfschmerz, Schwindelgefühl, eingeschränktes Kopfdrehen.'],
  ['C5–C6', 'Halswirbelsäule', 'Armaußenseite bis in den Daumen.', 'Ausstrahlung über die Armaußenseite bis in den Daumen, Kribbeln, Schwächegefühl beim Beugen.'],
  ['Th1–Th6', 'Brustwirbelsäule', 'Brustkorb und Zwischenrippen.', 'Blockaden mit atemabhängigem Stechen, Schmerz zwischen den Schulterblättern, „Rippenklemme“.'],
  ['Th7–Th12', 'Untere Brustwirbelsäule', 'Rippenbogen und Bauchwand.', 'Gürtelförmig ausstrahlender Schmerz am Rippenbogen, Steifigkeit am Übergang zur Lendenwirbelsäule (Th12/L1).'],
  ['L4–L5', 'Lendenwirbelsäule', 'Schienbein bis zur Großzehe.', 'Bandscheiben-Region: Ausstrahlung ins Bein, Kribbeln am Schienbein, Fußheber-Schwäche.'],
  ['S1 · ISG', 'Kreuzbein &amp; Becken', 'Wade, Ferse, Fußaußenrand.', 'Ausstrahlung über die Beinrückseite bis zur Ferse, tiefsitzender einseitiger Kreuzschmerz.']];
// Bildausschnitt je Abschnitt (von der Wurzel bis ins Versorgungsgebiet): Mitte (Grundriss-Höhe), Spanne, Drehung, Versatz zur Brust, Breite
const SEG_RAHMEN = [[58, 56, 1.5, 4, 44], [150, 190, 1.3, 10, 74], [100, 80, 1.44, 12, 66], [126, 80, 1.28, 12, 66], [296, 268, 1.34, 6, 74], [296, 268, 1.74, 0, 74]];
// Fassung „Tafel“ (?seg=2, Konzept 2 „Wo tut es weh?“, Go Kai 27.11.2026, 20:34: „dann go 2“): nach dem Gehirn steht die Figur im Profil
// als Tafel da – Wirbelsäule sichtbar, alle Bahnen als feine Linien. Sechs Stellen am Körper sind antippbar; die Farbe läuft von dort
// den Nerv hinauf bis zu ihrem Abschnitt der Wirbelsäule, der Blick fährt heran, die Erklärung öffnet sich. Ein Halt ('T' → 't').
const TF_U0 = 3.4, TF_U1 = 4.05;
const KEYS_TAFEL = [...KEYS_HIRN.slice(0, 9), [TF_U0, SOLE, 'T'], [TF_U1, SOLE, 't'], [4.5, SOLE, 'E'], [4.82, SOLE, 'E']];
const U_LEN_TAFEL = 5.27;
// Stelle am Körper, Abschnitt, Name, Nerven, Typisch, Leistungen – Texte wörtlich aus Kapitel 03
const TF_TXT = [
  ['Hinterkopf', 'C1–C2', 'Atlas und Axis', 'Nn. suboccipitales und N. occipitalis major versorgen Hinterkopf und tiefe Nackenmuskulatur.', 'Vom Nacken aufsteigender Spannungskopfschmerz, Schwindelgefühl, eingeschränktes Kopfdrehen.', ['Atlas-Axis-Therapie', 'Manuelle Therapie', 'Fango']],
  ['Daumen', 'C5–C6', 'Halswirbelsäule', 'Wurzeln u. a. für Bizeps und Schulterheber, Gefühl außen am Arm bis zum Daumen.', 'Ausstrahlung über die Armaußenseite bis in den Daumen, Kribbeln, Schwächegefühl beim Beugen.', ['Manuelle Therapie', 'Schlingentisch', 'Krankengymnastik']],
  ['Brustkorb', 'Th1–Th6', 'Brustwirbelsäule', 'Interkostalnerven der oberen Rippen versorgen Brustkorbwand und Zwischenrippenmuskeln.', 'Blockaden mit atemabhängigem Stechen, Schmerz zwischen den Schulterblättern, „Rippenklemme“.', ['Manuelle Therapie', 'Lojer Manuthera', 'Fango']],
  ['Rippenbogen', 'Th7–Th12', 'Untere Brustwirbelsäule', 'Untere Zwischenrippennerven und Nerven der Bauchwand. Th10 versorgt die Haut etwa auf Nabelhöhe.', 'Gürtelförmig ausstrahlender Schmerz am Rippenbogen, Steifigkeit am Übergang zur Lendenwirbelsäule (Th12/L1).', ['Manuelle Therapie', 'Krankengymnastik', 'Fango']],
  ['Schienbein', 'L4–L5', 'Lendenwirbelsäule', 'Wurzeln Richtung N. ischiadicus. L5 hebt den Fuß, Gefühl am Schienbein bis zur Großzehe.', 'Bandscheiben-Region: Ausstrahlung ins Bein, Kribbeln am Schienbein, Fußheber-Schwäche.', ['Schlingentisch', 'Schmerztherapie', 'Krankengymnastik']],
  ['Ferse', 'S1 · ISG', 'Kreuzbein &amp; Becken', 'S1-Wurzel für Wade, Fußaußenrand und Achillessehnenreflex. Das Iliosakralgelenk verbindet Becken und Wirbelsäule.', 'Ausstrahlung über die Beinrückseite bis zur Ferse, tiefsitzender einseitiger Kreuzschmerz.', ['Manuelle Therapie / ISG', 'Sport-Physiotherapie', 'Stoßwelle']]];
// Ort der Stelle im Körper (x seitlich, y hoch, z nach vorn; die dem Betrachter zugewandte Seite) · Wirbel des Abschnitts (Grundriss-Höhe von … bis)
const TF_ORT = [[0, 180, -17], [-76, -14, 19], [-11, 117, 17], [-23, 76, 12], [-24, -146, 7], [-15, -199, -9]];
// Nahblick je Abschnitt (Kamerafahrt, 27.11. nachts): Mitte (Grundriss-Höhe), Spanne im Bild, Drehung, Versatz zur Brust – die Kamera fährt mit der
// Farbe den Nerv hinauf und landet hier, die Wirbel des Abschnitts stehen groß im Bild
const NAH = [[55, 42, 1.1, 4], [68, 42, 1.1, 4], [93, 64, 1.12, 5], [131, 64, 1.12, 5], [177, 60, 1.1, 6], [187, 56, 1.1, 6]];
// Auftritt der Wirbelsäule (Kai 27.11.: „die toll gebaute Wirbelsäule … mehr in den Vordergrund“): bevor die Stellen erscheinen, baut sie sich groß von
// oben nach unten auf und dreht ins Profil, dann leuchten die vier Abschnitte nacheinander (Name, Zusatz, Grundriss-Höhe von/bis). Zeiten in Sekunden.
const AUF_ABS = [['Halswirbelsäule', '7 Wirbel', 45, 74], ['Brustwirbelsäule', '12 Wirbel', 74, 151], ['Lendenwirbelsäule', '5 Wirbel', 151, 186], ['Kreuzbein', '', 186, 204]];
const AUF_BAU0 = 0.5, AUF_BAU1 = 3.1, AUF_ABS0 = 3.2, AUF_ABSD = 0.5, AUF_HALT = 5.5, AUF_ENDE = 6.5;
const WIRBEL_BY = [[49, 57], [65, 73], [74, 112], [112, 151], [170, 186], [186, 195]];
const U_LEN_HIRN = 4.95; // CSS --len setzt initKopfFuss selbst (U_LEN + 1)
const SATZ_SEK = 3.9, SATZ_FLUG = 0.82, SATZ_AB = 0.26; // Leitsatz: Dauer des Ablaufs · Anteil, in dem die Punkte fliegen und schreiben (danach blendet die echte Schrift ein) · Beginn so viele Bildschirmhöhen vor der Ankunft im Schlussbild
let ON_VOR = 0.3; // so früh vor der Ankunft gilt die Station als aktiv (ins Gehirn: 0,22 – die Fahrten sind kürzer)
const stOn = (i, u) => u > ARR[i] - ON_VOR && u < LEAVE[i] + 0.12;
// Text der Station (18.11., Go Kai „3“): erst, wenn die Fahrt fast angekommen ist – vorher stand er über der Figur, während sie noch fuhr
const txtOn = (i, u) => u > ARR[i] - 0.06 && u < LEAVE[i] + 0.12;
let U_END = KEYS[KEYS.length - 1][0];

// old = { points, stage } (nur die Studienseite: Figur plus für den Umschalter „bisher“; Puls gibt nichts mit → kein Umschalter),
// handover = true (Puls): am Schluss ziehen sich Gehirn und Nerven zurück, die Figur steht wieder als ruhiges Raster da und
// wird an Form 0 der Hauptbühne übergeben (cloud() liefert dafür dieselben Punkte).
export function initKopfFuss({ root, isPaused = () => false, reduced = false, data = null, stufe = null, handover = false, start = '', fus = null, scrollTo = (y, smoothly) => window.scrollTo({ top: y, behavior: smoothly ? 'smooth' : 'auto' }) }) {
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const finePointer = matchMedia('(pointer: fine)').matches;
  const still = () => reduced || isPaused(); // keine Fahrt (Figur bleibt ganz), Texte ohne Blenden
  let dirty = true, lastStill = null;

  // ---------- Elemente ----------
  const stage = $('.kf-sticky'), canvas = $('.kf-gl'), canvasOld = $('.kf-gl-alt'), svg = $('.kf-svg');
  const Q = new URLSearchParams(location.search);
  const TILT = Q.has('neigung') ? clamp(+Q.get('neigung') || 0, 0, 0.4) : 0.16; // Zeilen leicht von oben gesehen (Bögen)
  const RING = Q.get('zeichen') === 'ring' ? 1 : 0;
  const TEXT_FEIN = Q.get('text') !== 'bisher';
  // Vergleich Startfigur (25.11.2026, Kai: „irgendwas passt noch nicht“; Seite figur-wahl.html): ?start=b aufgeräumt (Muskel-Schimmer nur
  // an der aktiven Stelle, Tiefe im Rumpf, kleiner Startpunkt) · c dazu Boden und leicht gedreht · d dazu Auftritt mit Scan-Linie
  // 25.11. morgens (Kai: „C wegen Drehung gut … innere Strukturen zu wenig sichtbar, am Handy liegt der Finger auf der Lupe“):
  // e Glaskörper (Innenleben dauerhaft) · f halb Haut, halb Innenleben · g Haut und Innenleben im ruhigen Wechsel – alle auf Basis von C,
  // Lupe auch hier, am Handy steht sie über dem Finger
  const START = startWahl(start); // Hauptseite seit 26.11.2026: M ohne Schalter (Kai), ?start=a zeigt die Figur bis dahin
  const INNEN = 'efgijklm'.includes(START) && START !== '';
  // k (Kai 25.11. 11:21, mit Film eines Punkte-Gehirns): Start wie J; beim ersten Scrollen fährt der Blick ins Gehirn, die vier Texte
  // gehören dort zu vier Arealen (das Gehirn dreht sich von einem zum nächsten) – keine Fahrt den Körper hinunter
  // m (Kai 25.11. abends: „die Hauptfigur darf gerne L sein … danach sollte es in das nun gebaute Gehirn K übergehen“): Muskelfigur außen,
  // Fahrt ins Gehirn wie K; am Schluss fährt der Blick zurück und zeigt das ganze Nervensystem (Übergang zu Kapitel 02)
  const HIRN = START === 'k' || START === 'm';
  const YAW_E = 0.9; // Schlussbild von K, M: die ganze Figur von der Seite (halbes Profil)
  const SEGM = HIRN && Q.get('seg') === '1'; // Entwurf: Kapitel 03 in der Startfigur (sechs Halte auf der Fahrt am Rückenmark)
  const TAFEL = HIRN && Q.get('seg') === '2'; // Entwurf Konzept 2: Tafel „Wo tut es weh?“
  // Entwurf „Fusion“ (?seg=3, Kai 28.11.2026: „03 zieht hinter das Gehirn“): der Gastgeber hängt Kapitel 03 (fus.mitte) zwischen zwei Strecken
  // in dieses Kapitel. Fahrplan und Länge bleiben die von Weg M; die Fahrt hält am Blick 'R1' (Profil am Rückenmark), solange Kapitel 03
  // darüber läuft, und geht danach weiter (Lende → ganze Figur → Leitsatz). Die Bühne blendet aus, solange Kapitel 03 sie verdeckt (hkF).
  const FUS = HIRN && (/^[34]$/.test(Q.get('seg') || '') || Q.get('tipp') === '1' || /^[12345]$/.test(Q.get('heim') || '')) && !!(fus && fus.mitte), FUS_UA = KEYS_HIRN[9][0], FUS_REST = 0.6; // FUS_REST: Kapitel 03 steht noch so hoch im Bild (Anteil), wenn die Fahrt weitergeht
  // Entwurf „in der Figur“ (?seg=4): die Bühne blendet nicht aus, sondern bleibt als Hülle um die Wirbelsäule von Kapitel 03 stehen. fus.lage()
  // liefert deren Lage im Fenster (Drehachse x/y in px, Pixel je Einheit, Drehung, Abschnitt). FUS_K = Einheiten der Figur je Einheit der
  // Wirbelsäule, FUS_BY/FUS_Z/FUS_X = Ort ihrer Mitte in der Figur (Grundriss-Höhe, Tiefe, Seite) – mit ?fk= ?fy= ?fz= ?fx= zum Nachmessen.
  const FUS4 = FUS && typeof fus.lage === 'function', FUS_K = +Q.get('fk') || 19.4, FUS_BY = +Q.get('fy') || 124.5, FUS_Z = Q.has('fz') ? +Q.get('fz') : -8, FUS_X = +Q.get('fx') || 0;
  const FSG = { seen: [], hz: 0, hh: 0, L: null };
  // Probe „Tippen statt Wischen“ (?tipp=1, Kai 29.11.2026: „das ganze Gewische … alles baut sich nur dadurch auf“, Go „Empfehlung“ = Weg 1):
  // das Kapitel ist einen Bildschirm hoch, die Fahrt hängt nicht mehr am Scrollweg. Eine Leiste führt durch die Stationen (TP_ST);
  // „Weiter“ fährt über die Zeit zur nächsten (TP: Fahrt u0 → u1, Kapitel 03 gleitet als a 1 → 0 → −1 von unten herein und nach oben hinaus –
  // dieselben Übergänge wie beim Scrollen, nur von der Uhr getrieben). Baut auf ?seg=4 auf.
  // Probe Startbild „Ein Zuhause für Ihren Körper“ (?heim=1, Kai 11.12.2026: ihm fehlen am Start „Physiotherapie“ und das „Zuhause“; Karte 13.12.:
  // Weg 1): um die Figur steht das Linienhaus von Kapitel 04 mit Licht, die große Zeile nennt die Physiotherapie, drei Knöpfe führen weiter.
  // Setzt auf der Probe „Tippen“ auf: am Start ist die Leiste aus, die Fahrt durch den Körper beginnt über einen eigenen Knopf.
  // Probe Startbild 2 „Licht an“ (?heim=2, Kai 14.12.2026: „Idee Haus mit Figur gut, Umsetzung noch nicht schön … haue mich vom Hocker“): dasselbe Startbild,
  // aber das Haus ist ein Raum aus Punkten und Licht in der Projektion der Figur (haus.js) – es baut sich auf, dann geht die Lampe an. Texte, Knöpfe, Einstieg wie ?heim=1.
  const HEIM = FUS4 && /^[12345]$/.test(Q.get('heim') || ''), HEIM2 = HEIM && Q.get('heim') === '2', HEIM5 = HEIM && Q.get('heim') === '5', HEIM4 = HEIM && (Q.get('heim') === '4' || HEIM5), HEIM3 = HEIM && (Q.get('heim') === '3' || HEIM4); // HEIM3 = Szene mit Therapeut (Startbild 3 und 4), HEIM4 = die Figur sitzt auf der Liege
  // Probe Startbild 3 „Die Behandlung“ (?heim=3): t = Zeit des Ablaufs, k = Arm (0 unten … 1 oben), auf = Arm gehoben, bau = Auftritt des Therapeuten
  const TS = { st: null, haut: null, t: -1, fix: false, k: 0, auf: 0, bau: 0, sitz: 0, steh: 0, intro: 1, heim: 1, liege: 1, licht: 1, raum: 1, vor: false, hell: true, kurz: false, kp: 0, kz: 0, kfix: -1, hy: null, hSeg: 2, sk: 0, st2: 0, vl: 0, vlT: 0, frei: false }; // kp/kz: Hände am Kopf (Etappe 3; Stand und Ziel) · vl: Vorlauf vor der Fahrt ins Gehirn (Station + 1), vlT: sein Ende
  // Runde 2 (?heim=5, Kai 18.12.2026, Go per Karte 19.12.: „Alles wie empfohlen“): die Behandlung läuft in Takten (BT). Ein Takt ist ein Bild der Szene
  // (m: 0 Startbild im Sitzen · 1 Rückenlage, Griff am Hinterkopf · 2 Bauchlage, Hände auf der Wirbelsäule · 3 Schlussbild: er lässt los, tritt zurück und
  // löst sich auf – seine Punkte schreiben das „nicht ich.“ des Leitsatzes, sie steht allein auf; s = Zeit im Bild) oder eine Station der Fahrt (st = Index in TP_ST). Zwischen zwei Bildern der Szene
  // löst sich alles in feinen Staub und sammelt sich neu (w: 0 … 1, Wechsel bei W_UM); zwischen Szene und Station blendet die Zeichenfläche (bl, op).
  // d = so lange steht ein Takt, bevor es von selbst weitergeht (Sekunden) · g = Hände unter dem Kopf (0 … 1) · hero = Starttext (1 … 0)
  const KGLATT = Q.get('glatt') === '1' && /^5$/.test(Q.get('heim') || '');
  // Bedienung „Sie führen die Hand“ (Kais Wahl per Karte, 19.12.2026): Leuchtpunkte am Körper statt Pfeilen und Automatik – in der glatten Probe,
  // ?hand=0 = Story wie in Runde 2. HDG: Geste am Startbild (art, Zeit t, Hände am Kopf / am Rücken), besuchte Themen, Knöpfe der Punkte
  const HAND = KGLATT && Q.get('hand') !== '0';
  const HDG = { art: '', ziel: 0, t: 0, kopf: 0, rueck: 0, fest: false, war: new Set(), el: [], vor: 0, ak: '', anker: [0, 0] };
  const SZ = { m: 0, zm: 0, w: 1, g: 0, bl: null, op: 1, zk: 0, hero: 1, i: 0, tt: 0, s: 0, rueck: false, opS: '', emO: '', endAn: false, auto: true, halt: false, fS: '', tipp: false }, W_UM = 0.42, W_DAUER = KGLATT ? 1.05 : 1.3; // Probe „glatt“: der Wechsel über Staub ist kürzer (Kai 19.12.: zu viele Partikel)
  let BT = [];
  const HS = { st: null, t: -1, an: 0, ziel: 1, par: 0, lx: -1, ly: -1, knopf: null, vor: false, hell: null, raum: 1, fig: 1 };
  const TIPP = FUS4 && (Q.get('tipp') === '1' || HEIM);
  // Vorschau „Neue Reihenfolge“ (?folge=1; Kai 19.12.2026, 18:35: „So bauen“): das Kapitel steht oben als ruhiges Startbild (FG.ort 0: keine
  // Leuchtpunkte, Knopf „Einmal durch den Körper“) und zieht ans Seitenende in den Platz #koerper um (FG.ort 1: die Reise mit „Sie führen
  // die Hand“), sobald der näher kommt – immer nur, solange es nicht im Bild ist, oder hinter einer kurzen Blende (fgGeh). Die Plätze legt
  // der Gastgeber an (main.js: FOLGE); es bleibt bei EINER Bühne und einem Grafik-Kontext.
  const FG = { ort: 0, oben: root.parentNode, unten: document.getElementById('koerper'), bl: null, blT: 0, el: null, tx: null };
  const FOLGE = HAND && TIPP && Q.get('folge') === '1' && !!FG.unten && !!FG.oben && FG.oben.id === 'fgOben';
  // Entwurf „Das Haus ordnet, der Körper führt“ (?haus=1; Kai 20.12.2026, 9:13: „go für deine letzte Idee … als eigenen Entwurf“): im Startbild
  // der Vorschau steht um die Behandlung ein Haus aus Glas und Licht (glashaus.js). Seine Teile führen zu den vier Themen: Fenster → 02
  // Zuhause, Dach → 03 Therapien, Tür → 04 Kontakt, Figur → 05 Körper. Nur am oberen Platz (FG.ort 0); die Reise am Seitenende bleibt, wie sie ist.
  const HAUS = FOLGE && Q.get('haus') === '1';
  const GHS = { st: null, aus: false, teil: 0, zeig: 0, k: 0, el: [], auto: HAUS ? 1 : 0, tm: 0 };
  const GH_ZIEL = ['#dach', '#bewegung', '#tuer', '#koerper']; // je Teil (1 Dach · 2 Fenster · 3 Tür · 4 Figur) das Ziel: Therapien, Zuhause, Kontakt, Körper
  const GH_FARBE = [null, [0.435, 0.659, 0.753], [0.553, 0.749, 0.333], [0.878, 0.604, 0.208], [0.353, 0.635, 0.839]]; // Farben der Themen (fein.css: --cc der Felder)
  const ghZeig = (n, auto) => { // ein Teil des Hauses leuchtet, sein Themen-Feld mit ihm (0 = keines)
    if (!HAUS) return; if (!auto) GHS.auto = 0; if (GHS.teil === n) return; GHS.teil = n; dirty = true;
    GHS.el.forEach((a) => a.classList.toggle('an', +a.dataset.teil === n));
    root.querySelectorAll('.fg-th a').forEach((a) => a.classList.toggle('an', !!n && a.getAttribute('href') === GH_ZIEL[n - 1]));
  };
  const HM = { svg: null, los: null, k: -1, an: false, g: null }, HM_DACH = 0.2; // HM_DACH: Firsthöhe je Hausbreite
  const TP = { st: 0, u0: 0, u1: 0, ut: 0, ud: 0, a: 1, a0: 1, a1: 1, at: 0, ad: 0, t: 0, out: 0, mk: 0, zone: false, top: null, los: 0 };
  let TP_ST = [], TP_SP = -1;
  if (HIRN) { KEYS = KEYS_HIRN; U_LEN = U_LEN_HIRN; ARR = STATIONS.map((_, i) => KEYS[1 + 2 * i][0]); LEAVE = STATIONS.map((_, i) => KEYS[2 + 2 * i][0]); U_END = KEYS[KEYS.length - 1][0]; ON_VOR = 0.22; if (SEGM) { KEYS = KEYS_SEG; U_LEN = U_LEN_SEG; U_END = KEYS[KEYS.length - 1][0]; } if (TAFEL) { KEYS = KEYS_TAFEL; U_LEN = U_LEN_TAFEL; U_END = KEYS[KEYS.length - 1][0]; } root.style.setProperty('--len', (U_LEN + 1).toFixed(2)); if (FUS) { root.style.setProperty('--bahn-a', FUS_UA.toFixed(2)); root.style.setProperty('--bahn-b', (U_LEN - FUS_UA + 1 - FUS_REST).toFixed(2)); } }
  if (TIPP) { // Stationen: g = Gruppe in der Leiste, u = Ort auf der Strecke von Weg M
    TP_ST = [{ g: 0, u: 0 }, ...STATIONS.map((_, i) => ({ g: 1, k: i, u: (ARR[i] + LEAVE[i]) / 2 })), { g: 2, u: FUS_UA }, { g: 3, u: (KEYS[9][0] + KEYS[10][0]) / 2 + 0.05 }, { g: 4, u: U_END }]; // Nerven: zwischen den Blicken R1 und R2 – das Mark groß im Profil, die Bahnen wachsen heraus
    TP_SP = TP_ST.findIndex((z) => z.g === 2); root.classList.add('kf-tipp'); root.style.setProperty('--len', '1');
    if (HEIM5) { BT = [{ m: 0 }, { m: 1, g: 1, d: 2.3 }, ...TP_ST.slice(1).map((z, i) => ({ st: i + 1, d: z.g === 1 ? 7 : z.g === 3 ? 6 : 0 }))]; BT.splice(BT.findIndex((b) => b.st === TP_SP), 0, { m: 2, g: 2, d: 0.9 }); BT[BT.length - 1] = { m: 3, g: 4 }; }
  }
  const AREALE = [ // Name, Blickrichtung (Drehung um die Hochachse), Mitte im Gehirn (−1…1: rechts, oben, vorn), Radius (Anteil der Breite)
    ['Hören · Schläfenlappen', -1.15, [0.8, -0.32, 0.22], 0.34, 2, 1], ['Denken · Stirnlappen', -0.3, [0.3, 0.3, 0.8], 0.38, 0, 1], // dazu: Hirnlappen (Kennung in figur.js) und Seite
    ['Bewegung · Zentralregion', 0.75, [-0.4, 0.6, -0.05], 0.36, 1, 0], ['Gleichgewicht · Kleinhirn', 2.6, [-0.15, -0.72, -0.7], 0.34, 5, 0]];
  let HB = null; // Maße des Gehirns (nach dem Laden): Mitte, halbe Ausdehnung, Areale in Körpermaßen // j (Kai 25.11. 11:17): Übersicht nur feines Relief, Röntgenblick mit Innenleben erst beim Heranzoomen an die Station // i (Kai 25.11.: „H und E kombinieren“): feines Relief als halb durchsichtige Hülle über dem Innenleben
  // h (Kai: „auch das Äußere dürfte anatomischer sein“): feines Raster schon in der Übersicht + kräftiges Licht von vorn links (Relief)
  const VAR = { quiet: START ? 1 : 0, light: 'hijklm'.includes(START) && START ? 0.9 : START ? 0.5 : 0, dense: 'hijklm'.includes(START) && START ? 1 : 0, glass: START === 'i' ? 0.62 : START === 'j' ? 0.82 : START === 'l' || START === 'm' ? 0.7 : 0.9, zoomIn: 'jklm'.includes(START) && START !== '', shell: START === 'l' || START === 'm' ? 1 : 0, ground: START && START !== 'b' ? 1 : 0, turn: START && START !== 'b' ? 0.3 : 0, scanIn: START === 'd' ? 1 : 0,
    inner: START === 'e' || START === 'f' || START === 'i' ? 1 : 0, half: START === 'f' ? 1 : 0, cycle: START === 'g', lens: INNEN ? 1 : 0, lift: INNEN ? 78 : 0 };
  const SCHARF = Q.get('scharf') === '0' ? 0 : 1; // Probe: Gehirn nach dem Rezept des Rückenmarks (reine Farbe, keine weißen Lichter)
  const BUNT = Q.get('bunt') === '1' ? 1 : 0; // ?bunt=1 (Kai 27.11.2026): die Aquarell-Farben auf der ganzen Seite – hier: Muskelfigur in Pigmenten, Gehirn „Bedeutung“
  // ?glatt=1 (Probe, Kai 19.12.2026: „zu viele Partikel … Figuren, Therapeut, Wirbelsäule im Stil wie das Gehirn, Übergänge mit Partikeln“):
  // in den Bildern der Behandlung (heim=5) stehen Figur und Therapeut als glatte Flächen (therapeut.js); Punkte bleiben für alles, was sich wandelt
  // Stil des Gehirns (Kai 26.11.2026: „kräftiger, klarer, auffallender“): A hell auf dunkel ist Standard; ?hirn=alt|b|c zum Vergleich
  const HSTIL = HIRN ? ({ alt: 0, a: 1, b: 2, c: 3, 1: 4, 2: 5, 3: 6, 4: 7, 5: 8, 6: 9, 7: 10, 8: 11, 9: 12, 10: 13, 11: 14 }[Q.get('hirn')] ?? (BUNT ? 13 : 1)) : 0, RAUM_H = [1, 0.38, 0.5, 0.38, 0.2, 0.08, 0.85, 0.5, 0.1, 0.06, 0.05, 0.12, 0.12, 0.12, 0.12][HSTIL];
  // Glattes Gehirn (Etappe 3 von „Die Behandlung“, Kais Vorbild vom 13.12.): Fläche statt Punkte – in ?heim=4 Standard, sonst mit ?hirn=12; ?hirn=… schaltet in heim=4 zurück auf die Punkt-Stile
  const GLATT = HIRN && (Q.get('hirn') === '12' || (HEIM4 && !Q.has('hirn'))); let HG = null;
  // Stil 10 „Laterne“ (?hirn=7, Kai 27.11.2026): EIN Licht im Körper. LAMPE = sein Ort (folgt dem Ziel über die Zeit, rund 1,2 s), s = sein Weg am Rückenmark
  const TF = { sel: -1, auto: false, k: 0, seen: [], t: 0, demo: false, in: false, at: 0, aufOk: false, ak: 0, lauf: false, auf: [999, 0, 0, 0], von: null, aus: null, letzt: null, nah: null, cam: null }; const SEG = { r: [0, 0, 0, 0, 0, 0], a: [0, 0, 0, 0, 0, 0], f: new Float32Array(24), k: [0, 0, -1, 0], y: [0, 0], cur: -1, band: 0 }; const LAMPE = { p: null, s: -99, cum: null }; const MAL = { r: [0, 0, 0, 0], hi: -1, von: -1, nach: -1, lr: 0, lp: null, f: new Float32Array(16) }; // Aquarell 13, 14: wie weit die Farbe je Halt gelaufen ist
  let welT0 = -99, welCur = -1; const KERN = +Q.get('kern') || 1; // Lichtwelle (Stil 8, 9): läuft einmal, wenn ein Areal aktiv wird // RAUM_H: so viel Raumlicht bleibt im Gehirn-Blick
  let raumWar = 1;
  const raum = (k) => { k = Math.round(k * 50) / 50; if (k === raumWar) return; raumWar = k; if (k >= 1) document.documentElement.style.removeProperty('--fx-hirn'); else document.documentElement.style.setProperty('--fx-hirn', String(k)); };
  // C: weicher Lichtschein um das Gehirn – ein Ring in Gehirngröße über der Zeichenfläche (hellt nur auf), nur im Gehirn-Blick eingeschaltet
  const SCHEIN = { 3: '120,180,240', 4: '60,200,255', 5: '150,110,255', 8: '40,150,230' }[HSTIL], schein = SCHEIN ? document.createElement('div') : null; let scheinAn = false;
  if (schein) { schein.setAttribute('aria-hidden', 'true'); schein.style.cssText = 'position:absolute;left:0;top:0;z-index:0;display:none;pointer-events:none;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(closest-side,rgba(120,180,240,0) 40%,rgba(120,180,240,.1) 55%,rgba(120,180,240,.17) 66%,rgba(120,180,240,.1) 78%,rgba(120,180,240,.03) 90%,rgba(120,180,240,0))'.replace(/120,180,240/g, SCHEIN); canvas.after(schein); }
  if ((Q.has('hirn') || BUNT) && HIRN && !SEGM && !TAFEL && !TIPP) { // Umschalter Gehirn-Stil: nur solange ?hirn= oder ?bunt=1 in der Adresse steht
    const nav = document.createElement('nav'); nav.setAttribute('aria-label', 'Gehirn vergleichen');
    nav.style.cssText = 'position:fixed;z-index:60;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + .75rem);transform:translateX(-50%);display:flex;gap:.25rem;padding:.25rem;border-radius:2rem;background:rgba(10,22,27,.92);border:1px solid rgba(255,255,255,.18);font:600 .8125rem/1 system-ui,sans-serif;max-width:calc(100vw - 1rem);overflow-x:auto;scrollbar-width:none';
    [['alt', 'Bisher', 0], ['a', 'A hell', 1], ['10', '10 Bedeutung', 13], ['11', '11 Farbe läuft', 14], ['9', '9 Pigment fein', 12], ['8', '8 Aquarell', 11], ['7', '7 Laterne', 10], ['1', '1 Neon', 4], ['5', '5 Tiefsee', 8], ['6', '6 Kintsugi', 9], ['2', '2 Gold + Violett', 5], ['3', '3 Warm', 6], ['4', '4 Echt', 7]].forEach(([k, t, i]) => { const l = document.createElement('a'); const q = new URLSearchParams(location.search); q.set('hirn', k); l.href = '?' + q.toString(); const on = HSTIL === i; l.textContent = t; l.style.cssText = `padding:.625rem .7rem;border-radius:2rem;text-decoration:none;white-space:nowrap;color:${on ? '#1B1206' : '#E4E3D8'};background:${on ? '#E8A33D' : 'transparent'}`; if (on) l.setAttribute('aria-current', 'true'); nav.appendChild(l); });
    { const l = document.createElement('a'), q = new URLSearchParams(location.search); if (BUNT) q.delete('bunt'); else q.set('bunt', '1'); if (!q.has('hirn')) q.set('hirn', '10'); l.href = '?' + q.toString(); l.textContent = BUNT ? 'Ganze Seite bunt: an' : 'Ganze Seite bunt: aus'; // ?bunt=1 dazuschalten (Figur, Kapitel 02, Wirbelsäule, Übergänge)
      l.style.cssText = `padding:.625rem .7rem;border-radius:2rem;text-decoration:none;white-space:nowrap;color:${BUNT ? '#1B1206' : '#E4E3D8'};background:${BUNT ? '#8BC34A' : 'transparent'};box-shadow:inset 0 0 0 1px rgba(228,227,216,.35)`; nav.insertBefore(l, nav.firstChild); }
    document.body.appendChild(nav);
  }
  if (START) document.documentElement.dataset.start = START;
  if (Q.has('start')) { // Umschalter für den Vergleich: bleibt unten im Bild, solange man mit ?start= auf der Seite ist
    const nav = document.createElement('nav'); nav.setAttribute('aria-label', 'Startfigur vergleichen');
    nav.style.cssText = 'position:fixed;z-index:60;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + .75rem);transform:translateX(-50%);display:flex;gap:.25rem;padding:.25rem;border-radius:2rem;background:rgba(10,22,27,.92);border:1px solid rgba(255,255,255,.18);font:600 .8125rem/1 system-ui,sans-serif;max-width:calc(100vw - 1rem);overflow-x:auto;scrollbar-width:none';
    const NAMEN = { a: 'bis 26.11.', b: 'ruhig', c: 'Boden, gedreht', d: 'Auftritt', e: 'Glaskörper', f: 'halb und halb', g: 'im Wechsel', h: 'feines Relief', i: 'Relief + innen', j: 'Relief, Röntgen nah', k: 'ins Gehirn', l: 'Muskelfigur', m: 'Muskeln + Gehirn' };
    [['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D'], ['e', 'E'], ['f', 'F'], ['g', 'G'], ['h', 'H'], ['i', 'I'], ['j', 'J'], ['k', 'K'], ['l', 'L'], ['m', 'M']].forEach(([k, t]) => { const l = document.createElement('a'); l.href = `?start=${k}`; const on = (START || 'a') === k; l.textContent = on ? `${t} ${NAMEN[k]}` : t; l.style.cssText = `padding:.625rem .44rem;border-radius:2rem;text-decoration:none;white-space:nowrap;color:${on ? '#1B1206' : '#E4E3D8'};background:${on ? '#E8A33D' : 'transparent'}`; if (on) l.setAttribute('aria-current', 'true'); nav.appendChild(l); });
    document.body.appendChild(nav);
    nav.scrollLeft = nav.scrollWidth; // die neuesten Fassungen stehen rechts
  }
  const shade = $('.kf-shade'), bodyG = $('.kf-bodyg'), heroEl = $('.kf-hero'), endEl = $('.kf-end'), wire = $('.kf-wire'), hand = $('.kf-hand');
  const lineEls = [0, 1, 2].map((i) => [$(`.kf-l${i}`), $(`.kf-l${i}g`)]);
  const lineG = $('.kf-lines');
  const arts = $$('.kf-st'), dos = arts.map((a) => $('.kf-do', a)), spots = $$('.kf-spot'), progBtns = $$('.kf-prog button');
  const nextBtn = $('.kf-next'), progEl = $('.kf-prog');
  // Fassung „Segmente“: sechs Textblöcke wie die vier der Areale (gleiche Klassen, gleiche Blenden), hinter dem vierten eingefügt
  const sArts = SEGM ? SEG_TXT.map((T, i) => { const a = document.createElement('article'); a.className = 'kf-st kf-sg'; a.setAttribute('aria-labelledby', 'kf-g' + i);
    a.innerHTML = `<p class="kicker"><i>${T[0]}</i> ${T[1]}</p><h2 id="kf-g${i}">${T[2]}</h2><p class="kf-txt">Typisch: ${T[3]}</p><p class="kf-sg-note">Vereinfachte Orientierung, ersetzt keine ärztliche Diagnose.</p>`; return a; }) : [];
  if (sArts.length) arts[arts.length - 1].after(...sArts);
  // Fassung „Tafel“: ein Textblock (Überschrift, Hinweis, sechs Knöpfe), sechs Leuchtpunkte an der Figur, eine Karte für die Erklärung
  let tArt = null, tKarte = null, tSpots = [], tAbs = [];
  const tfZu = () => { if (TF.sel >= 0 && !TF.auto && TF.letzt && TF.k > 0.001) { TF.aus = TF.letzt; TF.k = 1; } TF.sel = -1; TF.auto = false; if (tKarte) tKarte.classList.remove('on'); tSpots.forEach((b) => b.setAttribute('aria-pressed', 'false')); dirty = true; };
  const tfWahl = (i, auto = false) => {
    if (!auto && TF.sel === i && !TF.auto) { tfZu(); return; }
    TF.sel = i; TF.auto = auto; TF.demo = true; dirty = true;
    tSpots.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i && !auto)));
    if (auto) return;
    TF.seen[i] = true;
    const T = TF_TXT[i];
    tKarte.innerHTML = `<button type="button" class="kf-tk-x" aria-label="Erklärung schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><p class="kf-tk-no"><i>${T[1]}</i> ${T[2]}</p><dl><dt>Typisch</dt><dd>${T[4]}</dd><dt>Nerven</dt><dd>${T[3]}</dd></dl><ul class="chips">${T[5].map((c) => `<li>${c}</li>`).join('')}</ul><p class="kf-sg-note">Vereinfachte Orientierung, ersetzt keine ärztliche Diagnose. Bitte lassen Sie Beschwerden immer zuerst ärztlich abklären – bei Taubheit oder Lähmungszeichen umgehend.</p>`;
    $('.kf-tk-x', tKarte).addEventListener('click', () => { const b = tSpots[i]; tfZu(); if (b) b.focus({ preventScroll: true }); });
    // Kamerafahrt: von dort, wo der Blick gerade steht, mit der Farbe den Nerv hinauf; Ziel ist der Nahblick auf die Wirbel des Abschnitts
    // (am Handy zwischen Kopfleiste und Karte, am PC wie die übrigen Halte). Die Karte kommt, wenn die Kamera landet.
    TF.von = TF.k > 0.01 && TF.letzt ? { ...TF.letzt } : null; TF.k = 0; TF.cam = null; TF.p = 0; SEG.r[i] = 0; // die Farbe startet neu am Ort (auch wenn das Beispiel diesen Abschnitt schon gefärbt hat)
    { const top = desk ? 0 : 92, bot = desk ? H : tKarte.offsetTop || H * 0.55; TF.nah = V.nahBlick ? V.nahBlick(i, desk ? H * 0.78 : (bot - top) * 0.9, desk ? H * 0.52 : (top + bot) / 2) : null; }
    tKarte.classList.toggle('on', !TF.nah);
  };
  if (TAFEL) {
    tArt = document.createElement('article'); tArt.className = 'kf-st kf-tf'; tArt.setAttribute('aria-labelledby', 'kf-tf-h');
    tArt.innerHTML = `<p class="kicker"><i>05</i> Ursache · Wirbelsäule</p><h2 id="kf-tf-h">Jedes Segment erzählt etwas.</h2><p class="kf-txt">Tippen Sie auf eine Stelle, die Sie kennen. Die Farbe folgt dem Nerv bis zu seinem Ursprung an der Wirbelsäule.</p><div class="kf-tf-wahl" role="group" aria-label="Stelle wählen">${TF_TXT.map((T, i) => `<button type="button" data-tf="${i}">${T[0]}</button>`).join('')}</div>`;
    arts[arts.length - 1].after(tArt);
    $$('[data-tf]', tArt).forEach((b) => b.addEventListener('click', () => tfWahl(+b.dataset.tf)));
    tKarte = document.createElement('aside'); tKarte.className = 'kf-tk'; tKarte.setAttribute('aria-live', 'polite'); tKarte.setAttribute('aria-label', 'Erklärung zum Abschnitt'); stage.append(tKarte);
    tSpots = TF_TXT.map((T, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'kf-tp' + (i === 0 || i === 5 ? ' li' : ''); b.setAttribute('aria-label', `${T[0]}: Weg des Nervs zeigen`); b.setAttribute('aria-pressed', 'false'); b.tabIndex = -1;
      b.innerHTML = `<i></i><span>${T[0]}</span>`; b.addEventListener('click', () => tfWahl(i)); stage.append(b); return b; });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && TF.sel >= 0 && !TF.auto) tfZu(); });
    tAbs = AUF_ABS.map((A) => { const e = document.createElement('span'); e.className = 'kf-ta'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<b>${A[0]}</b>${A[1] ? `<em>${A[1]}</em>` : ''}`; stage.append(e); return e; });
  }
  let topMode = false; const TXT = { head: 0, txt: 0 }; // Handy im Stil „neu“: Unterkante der Überschriften / Oberkante der Texte
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, cls, parent) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); parent.appendChild(e); return e; };
  $('.kf-shape').innerHTML = BODY_SVG;
  const dotPat = $('.kf-dots'), dotC = $('circle', dotPat); let dotK = 0;
  const rings = STATIONS.map(() => {
    // je Station eine Gruppe, die verschoben wird (Kreise bleiben bei 0|0): Chrome berechnet das Neuzeichnen verschobener
    // Strich-Kreise sonst zu klein, und beim Zoomen bleiben alte Bögen stehen
    const g = mk('g', '', $('.kf-rings'));
    const halo = mk('circle', 'kf-ring-halo', g), ring = mk('path', 'kf-ring', g), prog = mk('path', 'kf-ring-prog', g);
    return { g, ring, halo, prog };
  });
  const tips = [0, 1].map(() => { const g = mk('g', '', $('.kf-tips')); const glow = mk('circle', 'kf-tip-glow', g), halo = mk('circle', 'kf-tip-halo', g), dot = mk('circle', 'kf-tip', g); glow.setAttribute('r', START ? 0 : 9); halo.setAttribute('r', START ? 4.5 : 6); dot.setAttribute('r', 3.25); return g; });
  // ohne WebGL: Spannung als Leuchten (Bernstein) bzw. gelöst (Grün) über dem Punkt-Umriss
  const glows = STATIONS.map((St) => St.spots.map((sp) => {
    const g = $('.kf-glow');
    const hot = mk('ellipse', '', g), cool = mk('ellipse', '', g);
    [hot, cool].forEach((e) => { e.setAttribute('cx', sp[0]); e.setAttribute('cy', sp[1]); e.setAttribute('rx', sp[2] * 1.45); e.setAttribute('ry', sp[3] * 1.45); });
    hot.setAttribute('fill', 'url(#kfHot)'); cool.setAttribute('fill', 'url(#kfCool)');
    return { hot, cool };
  }));
  const HINT = finePointer ? 'Fahren Sie mit der Maus über die Stelle – oder scrollen Sie einfach weiter.' : 'Tippen oder streichen Sie über die Stelle – oder scrollen Sie einfach weiter.';
  dos.forEach((d) => { d.textContent = HIRN ? '' : HINT; }); // ins Gehirn: keine Spannungs-Stellen, also auch kein Hinweis zum Lösen

  // ---------- Maße und Blicke ----------
  let W = 0, H = 0, desk = true, dpr = 1;
  const V = {};
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; desk = W > 920;
    if (!W || !H) return;
    const topH = desk ? 84 : 70, figH = SOLE - CROWN;
    // k < 1: Figur kleiner, lo > .5: sie rückt im freien Raum nach unten (21.11.2026, Go Kai 1c: Schlussbild am Handy – Kopf frei unter der Überschrift)
    const full = (bottom, top = topH, k = 1, lo = 0.5) => {
      const s = Math.min((bottom - top) / figH, (desk ? W * 0.34 : W * 0.86) / BODY_W) * k;
      const ax = desk ? W * 0.23 : W / 2;
      const ay = top + ((bottom - top) - figH * s) * lo + (BODY_H / 2 - CROWN) * s;
      return { fx: 0, fy: 0, s, ax, ay };
    };
    // Handy: die Figur endet über dem jeweiligen Textblock (Start bzw. Schluss); ohne Fahrt über dem höchsten Stationstext
    const artTop = arts.reduce((m, a) => Math.min(m, a.offsetTop), H);
    const heroTop = heroEl.offsetTop, endTop = endEl.offsetTop;
    // Handy/Tablet im Stil „neu“ (18.11., Kai: „Überschriften nach oben, Animationen sowie Texte erst darunter“): jeder Textblock
    // füllt die Bühne – Überschrift oben, Text unten (fein.css) –, die Figur steht dazwischen. Gemessen wird deshalb zwischen
    // der Unterkante der Überschrift und der Oberkante des Textes.
    topMode = !desk && root.classList.contains('kf-fein');
    let stAy = H * 0.34;
    if (topMode) {
      const bot = (blk, sel) => { const e = $(sel, blk); return blk.offsetTop + e.offsetTop + e.offsetHeight; }, top = (blk, sel) => { const e = $(sel, blk); return blk.offsetTop + e.offsetTop; };
      const hBot = Math.max(...arts.map((a) => bot(a, 'h2'))), tTop = Math.min(...arts.map((a) => top(a, '.kf-txt')));
      TXT.head = hBot; TXT.txt = tTop;
      V.A = full(top(heroEl, '.kf-sub') - 16, bot(heroEl, 'h1') + 12);
      V.E = full(top(endEl, '.kf-txt') - 16, bot(endEl, 'h2') + 28, 0.88, 0.72);
      V.S = full(Math.min(tTop, top(heroEl, '.kf-sub'), top(endEl, '.kf-txt')) - 18, Math.max(hBot, bot(heroEl, 'h1'), bot(endEl, 'h2')) + 12);
      stAy = (hBot + tTop) / 2;
      if (progEl) progEl.style.top = `${Math.round(stAy)}px`;
    } else {
      if (progEl) progEl.style.top = '';
      V.A = desk ? full(H * 0.93) : full(heroTop - 18);
      V.E = desk ? V.A : full(endTop - 18);
      V.S = desk ? V.A : full(Math.min(heroTop, endTop, artTop) - 22);
    }
    const sRef = desk ? V.A.s : (H * 0.5) / figH; // Handy: Zoom unabhängig von der Texthöhe
    STATIONS.forEach((St, i) => {
      V[i] = { fx: St.c[0] - BODY_W / 2, fy: BODY_H / 2 - St.c[1], s: sRef * St.zoom[desk ? 1 : 0], ax: desk ? W * 0.23 : W / 2, ay: desk ? H * 0.5 : stAy };
    });
    V.ref = V.A.s; // Maß der ganzen Figur ohne Haus: daran hängen Nähe-Schwellen der Fahrt (Gehirn, Raum) – das Startbild mit Haus darf sie nicht verschieben
    if (HEIM2) { // Startbild 2: das Haus aus Punkten gibt die Maße vor (HAUS_MASS, Körper-Einheiten) – es füllt den freien Raum, die Figur steht darin
      const knopf = desk ? 60 : 48, h1 = $('h1', heroEl), sub = $('.kf-sub', heroEl);
      const hT = topMode ? heroEl.offsetTop + h1.offsetTop + h1.offsetHeight + 8 : topH + 30, hB = topMode ? heroEl.offsetTop + sub.offsetTop - 8 : H * 0.972;
      const cx = desk ? W * 0.228 : W / 2, maxW = desk ? Math.min(2 * (cx - 18), W * 0.41) : W - 12;
      const frei = Math.max(170, hB - hT - knopf), hoch = HAUS_MASS.oben + HAUS_MASS.unten;
      const sH = Math.min(maxW / (2 * HAUS_MASS.halb), frei / hoch), top = hT + (frei - hoch * sH) / 2;
      V.A = { fx: 0, fy: 0, s: sH, ax: cx, ay: top + HAUS_MASS.oben * sH };
      HM.g = { cx, floor: top + hoch * sH };
      if (HM.los) { HM.los.style.left = `${fmt(cx)}px`; HM.los.style.top = `${fmt(HM.g.floor + (desk ? 6 : 2))}px`; }
    } else if (HEIM3) { // Startbild 3: Figur und Therapeut als Paar – die Szene (TH_MASS, Körper-Einheiten um die Körpermitte der Figur) füllt den freien Raum
      const knopf = FOLGE && !FG.ort ? 10 : desk ? 60 : 46, h1 = $('h1', heroEl), sub = $('.kf-sub', heroEl); // Vorschau „Neue Reihenfolge“, Startbild: kein Link unter der Szene – sie steht mittig im freien Raum
      const hT = topMode ? heroEl.offsetTop + h1.offsetTop + h1.offsetHeight + 6 : topH + 26, hB = topMode ? heroEl.offsetTop + sub.offsetTop - 6 : H * 0.972;
      const ghDa = HAUS && !GHS.aus && !FG.ort; // Entwurf „Haus“: am oberen Platz gibt das Haus die Maße vor
      const cx = desk ? W * (ghDa ? 0.262 : 0.235) : W / 2, maxW = desk ? Math.min(2 * (cx - 14), W * (ghDa ? 0.455 : 0.43)) : W - 10; // Entwurf „Haus“ am PC: das Haus bekommt knapp die halbe Breite, der Text rückt nach rechts (fein.css: .gh-an … .kf-hero)
      const MS = ghDa ? GH_MASS : HEIM4 ? SITZ_MASS : TH_MASS, frei = Math.max(170, hB - hT - knopf), breit = MS.links + MS.rechts, hoch = MS.oben + MS.unten;
      const sH = Math.min(maxW / breit, frei / hoch), top = hT + (frei - hoch * sH) / 2;
      V.A = { fx: (MS.rechts - MS.links) / 2, fy: 0, s: sH, ax: cx, ay: top + MS.oben * sH };
      if (HAUS) { // antippbare Teile des Hauses: Flächen über Dach, Fenster, Tür und Figur (Blick des Sitzbilds)
        const q = { ax: V.A.ax, ay: V.A.ay, fx: V.A.fx, fy: V.A.fy, s: sH, sway: SITZ.dreh, tilt: TILT };
        GHS.el.forEach((a, i) => { a.hidden = !ghDa; if (!ghDa) return; const A = ghBild(q, GH_ORTE[i].a), B = ghBild(q, GH_ORTE[i].b), x0 = Math.min(A[0], B[0]), y0 = Math.min(A[1], B[1]);
          a.style.left = `${fmt(x0)}px`; a.style.top = `${fmt(y0)}px`; a.style.width = `${fmt(Math.abs(B[0] - A[0]))}px`; a.style.height = `${fmt(Math.abs(B[1] - A[1]))}px`; });
      }
      HM.g = { cx, floor: top + hoch * sH };
      if (HM.los) { HM.los.style.left = `${fmt(cx)}px`; HM.los.style.top = `${fmt(HM.g.floor + (desk ? 4 : 0))}px`; }
      if (HEIM5) { // Runde 2: Blick von der Seite auf die Liege – ohne Starttext gehört der Szene die ganze Bühne (LR: Rückenlage, LRn: nah am Kopf)
        const oben = topH + 16, unten = H - (desk ? 104 : 84), bw = desk ? Math.min(W * 0.84, 1500) : W - 6, cw = Math.cos(LAGE.dreh), sw = Math.sin(LAGE.dreh);
        const blickL = (zm, ym, breit, hoch) => ({ fx: sw * zm, fy: ym - cw * zm * LAGE.td, s: Math.min(bw / breit, (unten - oben) / hoch), ax: W / 2, ay: (oben + unten) / 2, yaw: LAGE.dreh });
        V.LR = desk ? blickL(-268, -40, 690, 360) : blickL(-386, -40, 410, 360);
        V.LRn = blickL(-410, 4, 170, 150);
        { // Schlussbild: dieselbe Szene wie am Start; am Handy steht sie zwischen Leitsatz und Unterzeile des Schlusstexts (der Block ist höher als der Starttext)
          const tx = $('.kf-txt', endEl), eh = $('h2', endEl), hT2 = topMode && eh ? endEl.offsetTop + eh.offsetTop + eh.offsetHeight + 8 : hT, hB2 = topMode && tx ? endEl.offsetTop + tx.offsetTop - 12 : hB - knopf;
          const frei2 = Math.max(150, hB2 - hT2), sE = Math.min(maxW / breit, frei2 / hoch), top2 = hT2 + (frei2 - hoch * sE) / 2;
          V.AE = { fx: (MS.rechts - MS.links) / 2, fy: 0, s: sE, ax: cx, ay: top2 + MS.oben * sE, yaw: SITZ.dreh }; }
        V.LB = desk ? blickL(-232, -6, 700, 440) : blickL(-316, -6, 430, 440); V.LBn = blickL(-322, 44, 200, 180); // Bauchlage: er steht – das Bild ist höher
      }
    } else if (HEIM) { // Startbild: die Figur steht im Haus – Dach und Knopf brauchen Platz, das Haus legt sich um die Figur (nur der Blick A; Schlussbild und Fahrt bleiben)
      const knopf = desk ? 66 : 54, h1 = $('h1', heroEl), sub = $('.kf-sub', heroEl);
      const hT = topMode ? heroEl.offsetTop + h1.offsetTop + h1.offsetHeight + 14 : topH + 24, hB = topMode ? heroEl.offsetTop + sub.offsetTop - 10 : H * 0.965;
      const cx = desk ? W * 0.23 : W / 2, maxW = desk ? Math.min(2 * (cx - 56), W * 0.35) : W - 2 * Math.max(24, W * 0.065);
      const frei = Math.max(170, hB - hT - knopf), Wd = Math.min(maxW, (frei / 1.37) * 1.3);
      const sH = Math.min((frei - HM_DACH * Wd) / 1.11 / figH, (Wd * 0.5) / BODY_W), F = figH * sH;
      const floor = hB - knopf, crown = floor - 0.02 * F - F, eave = crown - 0.09 * F;
      V.A = { fx: 0, fy: 0, s: sH, ax: cx, ay: crown + (BODY_H / 2 - CROWN) * sH };
      HM.g = { cx, xL: cx - Wd / 2, xR: cx + Wd / 2, eave, ridge: eave - HM_DACH * Wd, floor, Wd, F };
      heimBau();
    }
    if (HIRN && HB) { // Blick je Areal: Gehirn füllt die Bühne, das Areal steht in der Bildmitte
      const sB = Math.min((desk ? W * 0.41 : W * 0.86) / (2 * Math.max(HB.h[0], HB.h[2])), (desk ? H * 0.74 : (TXT.txt - TXT.head || H * 0.5) * 0.8) / (2 * HB.h[1])); // 25.11. mittags (Kai: „noch viel Platz“): größer
      const blick = (A, yaw, s, o) => { const cw = Math.cos(yaw), sw = Math.sin(yaw), k = 0.12; // Areal nur ein Stück zur Mitte gerückt: das ganze Gehirn bleibt im Bild
        return { fx: cw * (HB.c[0] + (A.p[0] - HB.c[0]) * k) + sw * (HB.c[2] + (A.p[2] - HB.c[2]) * k), fy: HB.c[1] + (A.p[1] - HB.c[1]) * k - HB.c[2] * TILT, s, ax: o.ax, ay: o.ay, yaw }; };
      HB.ar.forEach((A, i) => { const o = V[i], nx = HB.ar[i + 1] ? HB.ar[i + 1].yaw : A.yaw + 1.4;
        V[i] = blick(A, A.yaw, sB, o);
        V['h' + i] = blick(A, A.yaw + (nx - A.yaw) * 0.22, sB * 1.05, o); }); // Ende des Halts: schon ein Stück weitergedreht, etwas näher
      // Am PC sind V.A, V.S und V.E dasselbe Objekt – eigene Kopien, sonst überschreibt die letzte Drehung die erste (so stand die Figur
      // von M am PC beim Start von vorn statt leicht gedreht wie in L; Kai 25.11. nachts: „die Figur hätte ich gerne seitlich wieder gesehen“)
      V.A = { ...V.A, yaw: HEIM4 ? SITZ.dreh : VAR.turn }; V.S = { ...V.S, yaw: 0 }; V.E = { ...V.E, yaw: YAW_E };
      // Fahrt am Rückenmark: Blick von der Seite (yaw), Mitte auf dem Rückenmark in der Grundriss-Höhe by, um vor Einheiten zur Brust hin
      const mk = pts.mark || [];
      if (mk.length > 1) {
        const markAt = (y) => { let k = 1; while (k < mk.length - 1 && mk[k][1] > y) k++; const A = mk[k - 1], B = mk[k], f = clamp((A[1] - y) / Math.max(1e-9, A[1] - B[1])); return [A[0] + (B[0] - A[0]) * f, A[2] + (B[2] - A[2]) * f]; };
        const seite = (by, yaw, s, vor) => { const y = BODY_H / 2 - by, q = markAt(y); return { fx: Math.cos(yaw) * q[0] + Math.sin(yaw) * (q[1] + vor), fy: y - q[1] * TILT, s, ax: V[3].ax, ay: desk ? H * 0.52 : H * 0.5, yaw }; };
        const sR = desk ? Math.min(H * 0.84 / 132, W * 0.38 / 64) : Math.min(H * 0.76 / 132, W * 0.94 / 66);
        V.R1 = seite(114, FUS4 ? -1.5 : 1.5, sR, 9); V.R2 = seite(212, FUS4 ? -1.36 : 1.36, sR * 0.6, 6); // „in der Figur“: Blick von der anderen Seite – so steht die Figur schon wie die Wirbelsäule von Kapitel 03 (Brust nach links)
        if (SEGM) { // je Abschnitt ein Bildausschnitt von der Wurzel bis ins Versorgungsgebiet: Mitte (Grundriss-Höhe), Spanne, Drehung, Versatz zur Brust
          const hA = desk ? H * 0.8 : (TXT.txt - TXT.head || H * 0.5) * 0.94, wA = desk ? W * 0.4 : W * 0.94, ay = desk ? H * 0.52 : stAy;
          SEG_RAHMEN.forEach(([mid, span, yw, vor, breit], i) => {
            const s = Math.min(hA / span, wA / breit);
            V['G' + i] = { ...seite(mid, yw, s, vor), ay }; V['g' + i] = { ...seite(mid + span * 0.025, yw + 0.08, s * 1.05, vor), ay }; });
        }
        if (TAFEL && tArt) { // ganze Figur im Profil zwischen Überschrift und Text des Tafel-Blocks; Nahblick je Abschnitt (nahBlick) und Auftritt (aufBlick)
          const h2 = $('h2', tArt), tx = $('.kf-txt', tArt), top = desk ? 0 : tArt.offsetTop + h2.offsetTop + h2.offsetHeight + 8, bot = desk ? H : tArt.offsetTop + tx.offsetTop - 10;
          const sT = Math.min((desk ? H * 0.86 : Math.max(120, bot - top)) / 414, (desk ? W * 0.4 : W * 0.9) / 112), ay = desk ? H * 0.52 : (top + bot) / 2, wA = desk ? W * 0.4 : W * 0.94;
          V.T = { fx: Math.sin(1.32) * 2, fy: -1, s: sT, ax: V[3].ax, ay, yaw: 1.32 }; V.t = { ...V.T, fx: Math.sin(1.42) * 2, s: sT * 1.03, yaw: 1.42 };
          V.mark = markAt;
          V.nahBlick = (i, hA, ay2) => { const [mid, span, yw, vor] = NAH[i], y = BODY_H / 2 - mid, q = markAt(y); return { ...seite(mid, yw, Math.min(hA / span, wA / (span * 0.86), 2.3 / ((pts.hirn && pts.hirn.wSp) || 0.4)), vor), ay: ay2, P: [q[0], y, q[1] + vor] }; }; // nie näher, als das Raster trägt (Punkt höchstens rund 3,4 Bildpunkte: sonst zeigt der Rand Stufen)
          // Auftritt: die ganze Wirbelsäule groß (am Handy von der Überschrift bis zum unteren Rand – der Hinweistext kommt erst danach)
          const aTop = desk ? H * 0.07 : top, aBot = desk ? H * 0.93 : H - 30, sA = Math.min((aBot - aTop) / 172, wA / 64);
          V.aufBlick = (yaw) => ({ ...seite(124, yaw, sA, 8), ay: (aTop + aBot) / 2 });
        }
      } else { V.R1 = V.E; V.R2 = V.E; }
      if (TAFEL && !V.T) { V.T = V.E; V.t = V.E; }
      if (SEGM && !V.G0) for (let i = 0; i < 6; i++) { V['G' + i] = V.E; V['g' + i] = V.E; }
    } else if (HIRN) { // ohne feine Daten (kein Grafikchip, Laden misslungen): die Halte der Strecke brauchen trotzdem einen Blick – sonst bricht die Fahrt ab
      STATIONS.forEach((_, i) => { V['h' + i] = V[i]; }); V.R1 = V.E; V.R2 = V.E; if (SEGM) for (let i = 0; i < 6; i++) { V['G' + i] = V.E; V['g' + i] = V.E; } if (TAFEL) { V.T = V.E; V.t = V.E; }
    }
    dpr = Math.min(devicePixelRatio || 1, 2);
    if (gl) {
      const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw; canvas.height = ch;
        // 25.11.2026 (Kai: „beim ersten Aufrufen kurz der alte dunkle Hintergrund“): eine neu bemessene Zeichenfläche ist schwarz, bis
        // etwas gezeichnet wird – solange die Figur noch lädt, sofort im Seitengrund füllen (sonst steht dort ein dunkleres Feld)
        if (!st) { gl.viewport(0, 0, cw, ch); gl.clearColor(10 / 255, 22 / 255, 27 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
      }
      if (stOld && (canvasOld.width !== cw || canvasOld.height !== ch)) { canvasOld.width = cw; canvasOld.height = ch; }
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    dirty = true; lastTipKey = ''; lastOn = '';
    satzMessen(); if (HEIM5 && SZ.m === 3) emMessen();
  }
  // ---------- Leitsatz aus Punkten (K, M – 25.11.2026 nachts, Kai: „dann mit einer tollen Animation den Leitspruch bildet“) ----------
  // Die Nerven-Perlen schreiben die Überschrift des Schlussbilds. Gemessen wird die echte Schrift: jedes Zeichen steht dort, wo der Browser
  // es setzt (Range), und wird in derselben Schrift auf eine Zeichenfläche gemalt; ein geordnetes Raster (gleicher Abstand, jede zweite
  // Zeile versetzt) liest daraus die Punkte. Am Ende legt sich die echte Überschrift (HTML) deckungsgleich darüber – gelesen wird Schrift,
  // keine Punkte. Die Hauptbühne nimmt dieselben Punkte als Form 0 (satz()) und löst sie in die Linien von Kapitel 02.
  const SATZ = { n: 0, pts: null, dot: 2, E: null, key: '' }, satzFns = [], endH2 = $('h2', endEl);
  if (HIRN && endH2) { endH2.style.transition = 'none'; endH2.style.transform = 'none'; } // die Überschrift blendet hier über den Ablauf ein (update), ohne Versatz
  // Runde 2, Schlussbild: Orte der Schrift „nicht ich.“ (Hervorhebung des Leitsatzes) als Raster von Zielen für die Punkte des Therapeuten
  const endEm = endH2 ? endH2.querySelector('em') : null, EMZ = { key: '', gr: 2 };
  function emMessen() {
    if (!HEIM5 || !TS.st || !endEm) return;
    const sr = stage.getBoundingClientRect(), hr = endEm.getBoundingClientRect(); if (!hr.width || !hr.height) return;
    const key = [W, H, hr.left - sr.left, hr.top - sr.top, hr.width, hr.height, document.fonts ? document.fonts.status : ''].map((x) => (typeof x === 'number' ? x.toFixed(1) : x)).join('|');
    if (key === EMZ.key) return; EMZ.key = key;
    const K = 2, pad = 4, cv = document.createElement('canvas'); cv.width = Math.ceil((hr.width + pad * 2) * K); cv.height = Math.ceil((hr.height + pad * 2) * K);
    const cx = cv.getContext('2d', { willReadFrequently: true }); if (!cx) return;
    cx.scale(K, K); cx.textBaseline = 'alphabetic';
    const cs = getComputedStyle(endEm), fs = parseFloat(cs.fontSize) || 32, tw = document.createTreeWalker(endEm, NodeFilter.SHOW_TEXT), rg = document.createRange();
    cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; cx.fillStyle = '#fff';
    const m = cx.measureText('Hg'), asc = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent;
    for (let nd = tw.nextNode(); nd; nd = tw.nextNode()) for (let i = 0; i < nd.data.length; i++) { if (/\s/.test(nd.data[i])) continue; rg.setStart(nd, i); rg.setEnd(nd, i + 1); const q = rg.getClientRects()[0]; if (!q || !q.width) continue; cx.fillText(nd.data[i], q.left - hr.left + pad, q.top - hr.top + pad + asc); }
    const img = cx.getImageData(0, 0, cv.width, cv.height).data, g = clamp(fs / 22, 1.7, 2.5), T = [];
    for (let j = 0, y = pad + g / 2; y < hr.height + pad; j++, y += g * 0.866) for (let x = pad + (j & 1 ? g / 2 : 0); x < hr.width + pad; x += g) {
      const o = (Math.round(y * K) * cv.width + Math.round(x * K)) * 4; if (img[o + 3] < 128) continue;
      T.push([hr.left - sr.left + x - pad, hr.top - sr.top + y - pad]);
    }
    T.sort((a, b) => a[0] - b[0] || a[1] - b[1]); EMZ.gr = g; TS.st.ziele(T);
  }
  function satzMessen() {
    if (!HIRN || !HB || !st || !st.nerven || !endH2 || !pts.nerv || !V.E) return;
    const sr = stage.getBoundingClientRect(), hr = endH2.getBoundingClientRect();
    if (!hr.width || !hr.height) return;
    const key = [W, H, hr.left - sr.left, hr.top - sr.top, hr.width, hr.height, V.E.s, V.E.ax, V.E.ay, document.fonts ? document.fonts.status : ''].map((x) => (typeof x === 'number' ? x.toFixed(2) : x)).join('|');
    if (key === SATZ.key) return;
    const K = 2, pad = 4, cv = document.createElement('canvas'); cv.width = Math.ceil((hr.width + pad * 2) * K); cv.height = Math.ceil((hr.height + pad * 2) * K);
    const cx = cv.getContext('2d', { willReadFrequently: true }); if (!cx) return;
    cx.scale(K, K); cx.textBaseline = 'alphabetic';
    const tw = document.createTreeWalker(endH2, NodeFilter.SHOW_TEXT), rg = document.createRange(), rgb = (c) => (c.match(/[\d.]+/g) || [228, 227, 216]).slice(0, 3).map((x) => +x / 255);
    let fs = 0, c0 = null, c1 = null;
    for (let nd = tw.nextNode(); nd; nd = tw.nextNode()) {
      const el = nd.parentElement, cs = getComputedStyle(el), em = !!el.closest('em');
      cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = cx.measureText('Hg'), asc = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent;
      fs = Math.max(fs, parseFloat(cs.fontSize)); if (em) c1 = c1 || rgb(cs.color); else c0 = c0 || rgb(cs.color);
      cx.fillStyle = em ? '#f00' : '#0f0'; // Kennfarbe: Rot = Hervorhebung (Bernstein), Grün = Schrift
      for (let i = 0; i < nd.data.length; i++) { if (/\s/.test(nd.data[i])) continue; rg.setStart(nd, i); rg.setEnd(nd, i + 1); const q = rg.getClientRects()[0]; if (!q || !q.width) continue; cx.fillText(nd.data[i], q.left - hr.left + pad, q.top - hr.top + pad + asc); }
    }
    const img = cx.getImageData(0, 0, cv.width, cv.height).data, lh = parseFloat(getComputedStyle(endH2).lineHeight) || fs, Nb = pts.nerv[1] - pts.nerv[0];
    let g = clamp(fs / 24, 1.9, 2.6), T = [];
    for (let vers = 0; vers < 4; vers++) { // Raster: Punktabstand g, Zeilen im Abstand g·0,866, jede zweite versetzt; nie mehr Ziele als Perlen
      T = [];
      for (let j = 0, y = pad + g / 2; y < hr.height + pad; j++, y += g * 0.866) for (let x = pad + (j & 1 ? g / 2 : 0); x < hr.width + pad; x += g) {
        const o = (Math.round(y * K) * cv.width + Math.round(x * K)) * 4; if (img[o + 3] < 128) continue;
        T.push([hr.left - sr.left + x - pad, hr.top - sr.top + y - pad, img[o] > img[o + 1] ? 2 : 1, Math.floor((y - pad) / lh)]);
      }
      if (T.length <= Nb) break; g *= Math.sqrt(T.length / Nb) * 1.02;
    }
    const Nt = T.length; if (!Nt || Nt > Nb) return;
    T.sort((a, b) => a[3] - b[3] || a[0] - b[0] || a[1] - b[1]); // Lesereihenfolge: Zeile, dann von links nach rechts
    // Perlen von oben nach unten (Kopf zuerst) auf die Ziele in Lesereihenfolge: die Bahnen des Halses schreiben den Anfang, die der Beine
    // das Ende. Mehrere Perlen teilen sich ein Ziel – die erste bleibt als Punkt der Schrift, die anderen vergehen beim Ankommen.
    const n0 = pts.nerv[0], ord = Array.from({ length: Nb }, (_, i) => i).sort((a, b) => pts.pos[(n0 + b) * 3 + 1] - pts.pos[(n0 + a) * 3 + 1]), to = new Float32Array(Nb * 4);
    ord.forEach((bi, r) => { const t = Math.min(Nt - 1, Math.floor(r * Nt / Nb)), q = T[t];
      to[bi * 4] = q[0]; to[bi * 4 + 1] = q[1]; to[bi * 4 + 2] = (t / Nt) * 0.86 + pts.rnd[(n0 + bi) * 4 + 2] * 0.14; to[bi * 4 + 3] = r === Math.ceil(t * Nb / Nt) ? q[2] : 0; });
    st.setTargets(to, g * 0.78, c0, c1);
    const P = new Float32Array(Nt * 3); T.forEach((q, i) => { P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2]; });
    SATZ.n = Nt; SATZ.pts = P; SATZ.dot = g * 0.78; SATZ.E = { ...V.E }; SATZ.key = key;
    satzFns.forEach((f) => f());
  }
  // Texthöhen ändern sich nach dem ersten Layout noch (Schrift fertig geladen, Umschalter bisher/neu) → neu messen,
  // sonst steht die Figur am Handy in der Überschrift
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { H = 0; }); [heroEl, endEl, ...arts, ...$$('h1,h2,.kf-txt,.kf-sub', root)].forEach((e) => ro.observe(e)); }
  document.fonts?.ready.then(() => { H = 0; });
  const mixView = (a, b, t, dip = 0) => {
    const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)) * (1 - dip * Math.sin(Math.PI * t));
    // Fahrt mit starkem Zoom (Fassungen j, k, l – Kai 25.11.: „am PC abgeschnitten“): das Ziel bleibt während der ganzen Fahrt im Bild –
    // sein Ort am Bildschirm wandert gerade von dort, wo es im weiten Blick liegt, zum Anker des nahen Blicks
    if (VAR.zoomIn && Math.abs(Math.log(b.s / a.s)) > 0.5) {
      const near = b.s > a.s ? b : a, far = b.s > a.s ? a : b, k = b.s > a.s ? t : 1 - t;
      const x0 = far.ax + (near.fx - far.fx) * far.s, y0 = far.ay - (near.fy - far.fy) * far.s;
      const ax = lerp(a.ax, b.ax, t), ay = lerp(a.ay, b.ay, t), px = lerp(x0, near.ax, k), py = lerp(y0, near.ay, k);
      return { fx: near.fx - (px - ax) / s, fy: near.fy + (py - ay) / s, s, ax, ay, yaw: lerp(a.yaw || 0, b.yaw || 0, t) };
    }
    return { fx: lerp(a.fx, b.fx, t), fy: lerp(a.fy, b.fy, t), s, ax: lerp(a.ax, b.ax, t), ay: lerp(a.ay, b.ay, t), yaw: lerp(a.yaw || 0, b.yaw || 0, t) };
  };
  function plan(u) {
    if (still()) { // keine Fahrt: Figur bleibt ganz, nur die Linie wächst mit dem Scrollen
      const k = KEYS.findIndex((x) => x[0] > u);
      let tip = SOLE;
      if (k === 0) tip = CROWN; else if (k > 0) { const a = KEYS[k - 1], b = KEYS[k]; tip = lerp(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]))); }
      return { tip, view: u < 0.5 ? V.A : u > U_END - 0.2 ? V.E : V.S };
    }
    if (u <= KEYS[0][0]) return { tip: KEYS[0][1], view: V[KEYS[0][2]] };
    for (let k = 0; k < KEYS.length - 1; k++) {
      const a = KEYS[k], b = KEYS[k + 1];
      if (u > b[0]) continue;
      const t = (u - a[0]) / (b[0] - a[0]), e = easeIO(t);
      const hold = a[2] === b[2], travel = typeof a[2] === 'number' && typeof b[2] === 'number' && !hold;
      if (HIRN && V['h0']) { const drift = b[2] === 'h' + a[2] || String(b[2])[0] === 'g' || b[2] === 't', dreh = typeof b[2] === 'number' && String(a[2])[0] === 'h'; // Halt mit Bewegung · Drehung zum nächsten Areal
        // Fahrt am Rückenmark: ohne Halt durch R1 und R2 (anfahren nach dem Kleinhirn, gleiten, ausrollen im Schlussbild)
        const r = b[2] === 'R1' ? t * t * (2 - t) : b[2] === 'R2' ? t : a[2] === 'R2' ? 1 - (1 - t) * (1 - t) * (1 + t) : -1;
        if (r >= 0) return { tip: lerp(a[1], b[1], r), view: mixView(V[a[2]], V[b[2]], r) };
        return { tip: lerp(a[1], b[1], e), view: drift ? mixView(V[a[2]], V[b[2]], t) : mixView(V[a[2]], V[b[2]], e, dreh ? 0.05 : 0) }; }
      return { tip: lerp(a[1], b[1], hold ? t : e), view: hold ? V[a[2]] : mixView(V[a[2]], V[b[2]], e, travel ? 0.14 : 0) };
    }
    const L = KEYS[KEYS.length - 1];
    return { tip: L[1], view: V[L[2]] };
  }

  // ---------- Partikel ----------
  // Zeichenfläche „Entspannung“ (wie Puls: 100 × 215 für den Grundriss 200 × 430, weiß = gelöst)
  const RW = 100, RH = 215;
  const relaxCv = document.createElement('canvas'); relaxCv.width = RW; relaxCv.height = RH;
  const rctx = relaxCv.getContext('2d', { willReadFrequently: true });
  rctx.fillStyle = '#000'; rctx.fillRect(0, 0, RW, RH);
  let relaxDirty = true, measureDirty = false;
  let gl = HIRN ? glContextTiefe(canvas, FUS4, KGLATT) : glContext(canvas), st = null, pts = null;
  // Punktabstand: in der Übersicht liegen die Haut-Punkte rund 2,8 (Handy 2,5) Bildpunkte auseinander (wie heute)
  const big = innerWidth > 920, figH0 = SOLE - CROWN;
  const sA0 = big ? Math.min((innerHeight * 0.93 - 84) / figH0, innerWidth * 0.34 / BODY_W) : Math.min((innerHeight * 0.6 - 88) / figH0, innerWidth * 0.86 / BODY_W);
  const SP = Q.has('abstand') ? clamp(+Q.get('abstand') || 1.6, 0.9, 4) : clamp((big ? 2.7 : 2.4) / Math.max(0.5, sA0), 1.15, 2.6);
  // Aufbau der Bühne erst, wenn die Daten da sind (Puls lädt sie nach dem Start – bis dahin bleibt die Zeichenfläche leer im Seitengrund)
  let echt = false, buildMs = 0;
  if (gl) { gl.clearColor(10 / 255, 22 / 255, 27 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  pts = finePoints({ sp: 3, dust: 0 }); // bis dahin (und ohne WebGL) nur zum Messen
  function build(d) {
    const t0 = performance.now();
    if (gl) try {
      if (d) { // echte Figur
        pts = echtPoints({ sp: SP, dust: big ? 26 : 14, data: d, detail: !!VAR.dense, hirn: HIRN, shell: !!VAR.shell, wirbel: TAFEL, wirbelSp: innerWidth >= 600 ? 0.34 : 0.4, hirnSp: HSTIL === 10 ? (+Q.get('korn') || (big ? 0.52 : 0.7)) : HSTIL >= 12 && (+Q.get('korn') || !big) ? (+Q.get('korn') || Math.min(0.29, Math.max(0.2, 132 / innerWidth))) : big ? (innerWidth >= 1700 ? 0.22 : 0.25) : 0.33, areale: AREALE.map((a) => [a[4], a[5]]), ruhig: HIRN });
        if (HIRN && d.parts.some((q) => q.kind === 'brain2')) document.querySelectorAll('[data-quelle-hirn]').forEach((e) => { e.hidden = false; }); // Namensnennung der Gehirn-Quelle (CC BY-SA 3.0) – nur, wenn sie gezeigt wird
        if (HIRN && pts.brain && pts.brain[0][0] < 1e8) {
          const B = pts.brain, c = B.map((r) => (r[0] + r[1]) / 2), h = B.map((r) => (r[1] - r[0]) / 2);
          HB = { c, h, ar: AREALE.map(([name, yaw, q, r, lobe, side]) => { const L = pts.lobes && pts.lobes[lobe] && pts.lobes[lobe][side]; return { name, yaw, lobe: L ? lobe : -1, p: L && (L[0] || L[1] || L[2]) ? L.slice() : q.map((v, k) => c[k] + v * h[k]), r: r * 2 * h[0] * (L ? 0.5 : 1) }; }) };
          arts.forEach((a, i) => { const k = $('.kicker', a); if (k && HB.ar[i]) k.innerHTML = `<i>0${i + 1}</i> ${HB.ar[i].name}`; if (progBtns[i] && HB.ar[i]) progBtns[i].setAttribute('aria-label', `0${i + 1} ${HB.ar[i].name.replace(' · ', ', ')}`); });
          if (progEl) progEl.setAttribute('aria-label', 'Vier Areale im Gehirn');
          H = 0; // Blicke neu rechnen
        }
        st = createStage(gl, pts, relaxCv, document.documentElement.dataset.deep || '#3F86B5');
        if (HEIM2) try { HS.st = hausStage(gl); } catch (e) { console.error(e); HS.st = null; }
        if (HAUS) try { GHS.st = glashausStage(gl); } catch (e) { console.error(e); GHS.st = null; GHS.aus = true; root.classList.remove('gh-an'); H = 0; }
        if (GLATT) try { HG = hirnGlattStage(gl, d.parts.filter((q) => q.kind === 'brain2')); } catch (e) { console.error(e); HG = null; }
        if (HEIM3) try { const haut = d.parts.find((q) => q.id === 'haut/koerper'); TS.st = haut ? therapeutStage(gl, haut, { sitz: HEIM4, lage: HEIM5, glatt: KGLATT ? (Q.get('th') === '2' ? 2 : 1) : 0, huelle: KGLATT && Q.get('muskel') !== '0' ? d.parts.find((q) => q.kind === 'shell') : null }) : null; TS.haut = haut; } catch (e) { console.error(e); TS.st = null; }
        echt = true; GEO.echt = { LINES: pts.lines, SPLIT: pts.split };
      } else { // Daten fehlen (oder ?figur=heute in Puls): die Figur von heute
        pts = finePoints({ sp: SP, dust: big ? 26 : 14 });
        st = fineStage(gl, pts, relaxCv, document.documentElement.dataset.deep);
      }
    } catch (e) { console.error(e); st = null; echt = false; if (d) return build(null); }
    buildMs = Math.round(performance.now() - t0);
    if (!st) pts = finePoints({ sp: 3, dust: 0 });
  }
  // Farbstufe (Puls, 22.11.2026): Körperfarbe aus html[data-deep], Wechsel auf der Vergleichsseite per Ereignis „hop-farbe“
  document.addEventListener('hop-farbe', () => { if (st) st.setDeep(document.documentElement.dataset.deep); });
  if (!gl) root.classList.add('kf-nogl');
  // Leuchtpunkt: echte Figur folgt Rückenmark → Ischias (aus den Daten), „heute“ wie gehabt
  const GEO = { heute: { LINES: LINES_H, SPLIT: SPLIT_H }, echt: { LINES: LINES_H, SPLIT: SPLIT_H } };
  // Stationen für den Shader (Mitte in Körper-Koordinaten, Radius)
  const STC = new Float32Array(STATIONS.flatMap((St) => [St.c[0] - BODY_W / 2, BODY_H / 2 - St.c[1], St.r]));
  // „heute“: Figur von Puls (../feinschliff), eigene Zeichenfläche darunter; erst beim ersten Umschalten gebaut (Startzeit, Speicher)
  let stOld = null, oldTried = false, ptsOld = null;
  function ensureOld() {
    if (stOld || oldTried || !gl || !canvasOld) return !!stOld;
    oldTried = true;
    try {
      const g = glContext(canvasOld);
      if (g) { ptsOld = finePoints({ sp: SP, dust: big ? 26 : 14 }); stOld = fineStage(g, ptsOld, relaxCv, document.documentElement.dataset.deep); H = 0; }
    } catch (e) { console.error(e); stOld = null; }
    return !!stOld;
  }
  // Stufe: heute | echt (1) | kino (1+2); mixK 1 = echte Figur sichtbar, 0 = heute; kinoK 0…1 weich
  const want0 = stufe || Q.get('stil');
  let mode = want0 === 'heute' || want0 === 'echt' ? want0 : 'kino', mixK = 1, kinoK = mode === 'kino' ? 1 : 0;
  function setStyle(v) {
    if (!gl || !echt) return false;
    if (v === 'heute' && !ensureOld()) return false;
    if (v !== 'heute' && mode === 'heute' && !still()) introTo(0.34, 1500); // die echte Figur sammelt sich beim Umschalten noch einmal
    mode = v; dirty = true; relaxDirty = true;
    root.classList.toggle('kf-fein', TEXT_FEIN);
    return true;
  }
  // Zeiger (Maus/Finger): Lage in Bildpunkten der Bühne, weich nachgeführt; k = Stärke 0…1
  const PT = { x: 0, y: 0, tx: 0, ty: 0, k: 0, want: 0, has: false }, PTR = new Float32Array([0, 0, 12, 0]);
  const point = (x, y) => { PT.tx = x; PT.ty = y; PT.want = 1; if (!PT.has || PT.k < 0.02) { PT.x = x; PT.y = y; PT.has = true; } dirty = true; };
  // Ohne WebGL: Gehirn und Nerven als gepunktete Linien (erscheinen mit der Lichtspitze), Hauptbahn wächst wie bisher
  let nerveEls = null, brainG = null;
  if (!gl) {
    const ng = $('.kf-nerves');
    nerveEls = nerveSvg().filter((n) => !n.main).map((n) => { const e = mk('path', 'kf-nerve', ng); e.setAttribute('d', n.d); e.setAttribute('opacity', 0); return { e, ry0: n.ry0, ry1: Math.min(n.ry1, n.ry0 + 16), o: '' }; });
    brainG = $('.kf-brain');
    brainSvg().forEach((d) => mk('path', '', brainG).setAttribute('d', d));
  }
  const CORD0 = [[100, 38], [100, SPLIT_H]]; // Hauptbahn ab dem Hirnstamm (ohne WebGL als Linie)

  // Messpunkte je Station: die Partikel selbst (nur was im Körper liegt zählt), Gewicht = ihre Spannung; je Texel zusammengefasst
  let SAMPLES = [];
  const buildSamples = () => { SAMPLES = STATIONS.map((_, si) => {
    const m = new Map();
    for (let i = 0; i < pts.st.length; i++) {
      if (pts.st[i] !== si || pts.heat[i] < 0.08) continue;
      const x = clamp(Math.floor((pts.pos[i * 3] + BODY_W / 2) / 2), 0, RW - 1), y = clamp(Math.floor((BODY_H / 2 - pts.pos[i * 3 + 1]) / 2), 0, RH - 1);
      const o = (y * RW + x) * 4; m.set(o, (m.get(o) || 0) + pts.heat[i]);
    }
    return [...m];
  }); };
  buildSamples();

  // ---------- Zustand ----------
  const S = {
    u: 0, us: 0, tip: CROWN, view: null, time: 0, breath: 0, calm: 0, intro: still() ? 1 : 0, sway: 0, cur: -1, hold: 0, idle: 0, lastU: -1,
    txt: 0, txtWant: -1, weg: 0, // K, M: der Leitsatz entsteht (0…1 über die Zeit) · er löst sich in die Linien von Kapitel 02
    act: [0, 0, 0, 0], draw: [0, 0, 0, 0], auto: [0, 0, 0, 0], sol: [0, 0, 0, 0], done: [false, false, false, false], rest: [1, 1, 1, 1], ok: [false, false, false, false],
  };
  const relV = new Float32Array(4), actV = new Float32Array(4);

  // Spannung je Station messen (Rest 0…1); ≤ 0,08 = gelöst (Puls 16.11.: „Rest ≤ 8“). Weiß ab ~215 von 255 gilt als gelöst:
  // die 8-Bit-Fläche nähert sich 255 nur langsam, und im Shader ist die Stelle dort schon sichtbar ruhig.
  function measure() {
    const d = rctx.getImageData(0, 0, RW, RH).data;
    SAMPLES.forEach((list, i) => {
      let s = 0, w = 0;
      list.forEach(([o, k]) => { s += k * Math.max(0, 1 - d[o] / 215); w += k; });
      S.rest[i] = w ? s / w : 0;
      if (S.rest[i] <= 0.08) solve(i);
    });
  }
  function solve(i) {
    if (S.done[i]) return;
    S.done[i] = true; S.idle = Math.max(S.idle, 1.8); // gelöst: der Hinweis „Weiter“ kommt gleich danach
    const t0 = performance.now(), dur = still() ? 0 : 1100;
    const step = () => { S.sol[i] = dur ? easeIO(clamp((performance.now() - t0) / dur)) : 1; dirty = true; if (S.sol[i] < 1) requestAnimationFrame(step); };
    step();
    dos[i].textContent = 'Gelöst.'; dos[i].classList.add('ok');
  }

  // Pinsel: Bildschirm → Grundriss → Zeichenfläche (Radius in Bildpunkten, damit es sich bei jedem Zoom gleich anfühlt)
  let lastPaint = null;
  const toBody = (x, y, v) => [BODY_W / 2 + ((x - v.ax) / v.s + v.fx), BODY_H / 2 - ((v.ay - y) / v.s + v.fy)];
  function paint(x, y, rPx, alpha) {
    const v = S.view; if (!v) return;
    const [bx, by] = toBody(x, y, v);
    const px = bx / 2, py = by / 2, r = Math.max(2.5, rPx / v.s / 2);
    const steps = lastPaint ? Math.ceil(Math.hypot(px - lastPaint[0], py - lastPaint[1]) / Math.max(1, r * 0.35)) : 1;
    for (let s = 1; s <= Math.min(steps, 60); s++) {
      const cx = lastPaint ? lerp(lastPaint[0], px, s / steps) : px, cy = lastPaint ? lerp(lastPaint[1], py, s / steps) : py;
      const g = rctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      rctx.fillStyle = g; rctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    lastPaint = [px, py];
    relaxDirty = true; measureDirty = true; dirty = true; S.idle = 0;
  }
  const ringPx = STATIONS.map(() => [0, 0, 0]);
  // Ring unter dem Zeiger (nur aktive, noch nicht gelöste Station)
  const ringAt = (x, y) => STATIONS.findIndex((St, i) => stOn(i, S.us) && !S.ok[i] && Math.hypot(x - ringPx[i][0], y - ringPx[i][1]) < ringPx[i][2] * 1.1);
  const local = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // Maus: Überfahren löst (wie Puls), Hand-Kreis „lösen“ nur über der Stelle
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const [x, y] = local(e), i = HIRN ? -1 : ringAt(x, y);
    point(x, y);
    hand.classList.toggle('on', i >= 0 && finePointer);
    if (i < 0) { lastPaint = null; return; }
    hand.style.transform = `translate(${x}px,${y}px)`;
    paint(x, y, 42, 0.3);
  });
  stage.addEventListener('pointerleave', () => { hand.classList.remove('on'); lastPaint = null; PT.want = 0; });
  // Finger: die Punkte unter dem Finger antworten – auch beim Scrollen (nur zuhören, nichts aufhalten)
  const fingerAt = (e) => { if (e.touches.length) { const [x, y] = local(e.touches[0]); point(x, y - VAR.lift); } }; // e–g: Lupe steht über dem Finger
  stage.addEventListener('touchstart', fingerAt, { passive: true });
  stage.addEventListener('touchmove', fingerAt, { passive: true });
  const fingerOff = () => { PT.want = 0; };
  addEventListener('touchend', fingerOff, { passive: true }); addEventListener('touchcancel', fingerOff, { passive: true });
  // Finger: nur, wenn der Strich auf der markierten Stelle beginnt – senkrechtes Wischen scrollt trotzdem weiter
  let fingerOn = -1;
  spots.forEach((b, i) => b.addEventListener('touchstart', () => { fingerOn = i; lastPaint = null; }, { passive: true }));
  addEventListener('touchmove', (e) => { if (fingerOn < 0 || !e.touches.length) return; const [x, y] = local(e.touches[0]); paint(x, y, 54, 0.42); }, { passive: true });
  addEventListener('touchend', () => { fingerOn = -1; lastPaint = null; }, { passive: true });
  addEventListener('touchcancel', () => { fingerOn = -1; lastPaint = null; }, { passive: true });
  // Tippen / Klicken / Taste: eine Welle der Entspannung breitet sich ab der Tippstelle aus und löst die Stelle
  const ripples = [];
  spots.forEach((b, i) => b.addEventListener('click', (e) => {
    if (S.done[i]) return;
    const [x, y] = e.detail && (e.clientX || e.clientY) ? local(e) : [ringPx[i][0], ringPx[i][1]];
    const [bx, by] = toBody(x, y, S.view);
    ripples.push({ i, x: bx / 2, y: by / 2, t0: performance.now() });
  }));
  function rippleTick(now) {
    for (let k = ripples.length - 1; k >= 0; k--) {
      const r = ripples[k], St = STATIONS[r.i], t = clamp((now - r.t0) / (still() ? 1 : 850));
      const R = (St.r * 1.15 / 2) * (1 - (1 - t) * (1 - t));
      const g = rctx.createRadialGradient(r.x, r.y, R * 0.55, r.x, r.y, Math.max(1, R));
      g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      rctx.fillStyle = g; rctx.beginPath(); rctx.arc(r.x, r.y, Math.max(1, R), 0, Math.PI * 2); rctx.fill();
      rctx.fillStyle = 'rgba(255,255,255,.5)'; rctx.beginPath(); rctx.arc(r.x, r.y, R * 0.55, 0, Math.PI * 2); rctx.fill();
      relaxDirty = true; measureDirty = true; dirty = true;
      if (t >= 1) { ripples.splice(k, 1); solve(r.i); }
    }
  }
  setInterval(() => { if (measureDirty) { measureDirty = false; measure(); } }, 250);

  // Fortschritt: Strich anklicken → zur Station; Pille „Weiter“ → zur nächsten Station bzw. zum Schluss
  const trackTop = () => root.getBoundingClientRect().top + scrollY;
  const yVonU = (u) => (!FUS || u <= FUS_UA ? u * H : (u + 1 - FUS_REST) * H + fus.mitte.offsetHeight); // Fusion: hinter Kapitel 03 liegt die Strecke um dessen Höhe tiefer
  const goU = (u) => (FUS && u > FUS_UA && S.u <= FUS_UA ? scrollTo(fus.mitte.getBoundingClientRect().top + scrollY, !still()) : scrollTo(trackTop() + yVonU(u), !still())); // Fusion: „Weiter“ nach dem Gehirn führt zu Kapitel 03, nicht darüber hinweg
  progBtns.forEach((b, i) => b.addEventListener('click', () => goU((ARR[i] + LEAVE[i]) / 2)));
  nextBtn?.addEventListener('click', () => {
    const i = STATIONS.findIndex((_, k) => S.us < LEAVE[k] - 0.02);
    goU(i < 0 || S.us > ARR[3] ? U_END + 0.1 : S.us < ARR[i] - 0.3 ? (ARR[i] + LEAVE[i]) / 2 : i < 3 ? (ARR[i + 1] + LEAVE[i + 1]) / 2 : U_END + 0.1);
    S.idle = -4; // nach dem Klick nicht gleich wieder zeigen
  });
  // Probe ?tipp=1: Leiste mit „Zurück“, fünf Abschnitten und „Weiter“ – die einzige Steuerung der Fahrt
  const TP_NAMEN = ['Figur', 'Gehirn', 'Wirbelsäule', 'Nerven', 'Leitsatz'];
  const btName = (i) => { const b = BT[i], z = b.st !== undefined ? TP_ST[b.st] : null; return i === 0 ? 'Startbild' : b.m === 1 ? 'Rückenlage' : b.m === 2 ? 'Bauchlage' : b.m === 3 ? 'Leitsatz' : z.g === 1 ? `Gehirn · ${z.k + 1} von ${STATIONS.length}` : TP_NAMEN[z.g]; };
  let tpJetzt = null, tpSeg = [], tpZur = null, tpWei = null;
  function tpMark() {
    if (!tpJetzt) return; const Z = TP_ST[TP.st], letzt = TP.st === TP_ST.length - 1;
    if (HEIM) root.classList.toggle('kf-heim0', TP.st === 0 && (!HEIM5 || SZ.i === 0)); // Startbild: die Leiste erscheint erst mit der Fahrt
    if (HEIM5) { // Story: ein Strich je Takt (der laufende füllt sich über die Zeit, update), Name des Takts, Tippflächen
      const b = BT[SZ.i], letzt = SZ.i === BT.length - 1;
      tpJetzt.textContent = SZ.i === 0 ? '' : btName(SZ.i);
      tpSeg.forEach((e, k) => { if (k !== SZ.i - 1) e.style.setProperty('--f', !HAND && k < SZ.i - 1 ? '1' : '0'); e.classList.toggle('on', k === SZ.i - 1); }); SZ.fS = '';
      if (HAND) { // freie Reihenfolge: nur der Strich des laufenden Bilds ist hell, besuchte Bilder sind einen Hauch heller als die übrigen
        tpSeg.forEach((e, k) => { e.classList.toggle('war', HDG.war.has(k + 1)); if (k === SZ.i - 1) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); });
        root.classList.toggle('sy-hin-an', b.st !== undefined && b.st !== TP_SP && !SZ.tipp); return;
      }
      tpZur.disabled = SZ.i === 0; tpWei.classList.remove('is-start'); tpWei.classList.toggle('is-ende', letzt); tpWei.classList.toggle('is-halt', !b.d && SZ.i > 0); tpWei.setAttribute('aria-label', letzt ? 'Weiter zum nächsten Kapitel' : 'Weiter');
      root.classList.toggle('sy-frei', SZ.i > 0 && b.st !== TP_SP); root.classList.toggle('sy-hin-an', SZ.i === 1 && !SZ.tipp); // Tippflächen: nicht am Startbild (dort stehen Knöpfe) und nicht über der Wirbelsäule zum Antippen
      return;
    }
    tpJetzt.textContent = `${Z.g + 1} / ${TP_NAMEN.length} · ${TP_NAMEN[Z.g]}${Z.g === 1 ? ` · ${Z.k + 1} von ${STATIONS.length}` : ''}`;
    tpSeg.forEach((b, g) => { const f = g < Z.g ? 1 : g > Z.g ? 0 : g === 1 ? (Z.k + 1) / STATIONS.length : 1; b.style.setProperty('--f', String(f)); b.classList.toggle('on', g === Z.g); if (g === Z.g) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    tpZur.disabled = TP.st === 0; tpWei.classList.toggle('is-ende', letzt); tpWei.classList.toggle('is-start', TP.st === 0);
    tpWei.setAttribute('aria-label', letzt ? 'Weiter zum nächsten Kapitel' : `Weiter: ${TP_NAMEN[TP_ST[TP.st + 1].g]}`);
  }
  // Reihenfolge wie beim Scrollen: zur Wirbelsäule hin erst der Blick ins Profil, dann kommt Kapitel 03; von ihr weg erst Kapitel 03, dann der Blick
  function tpGo(i, sofort = false) {
    // Etappe 3 („Die Behandlung“): vor der Fahrt ins Gehirn lässt der Therapeut ihren Arm sinken und legt die Hände an ihren Kopf – erst
    // dann fährt der Blick hinein. Zurück am Startbild löst er die Hände wieder und nimmt ihren Arm.
    if (HEIM4 && !HEIM5 && TS.st) {
      if (i > 0 && !sofort && !still() && !TS.frei && TP.st === 0 && S.us < 0.02 && TS.t > 2.6 && TS.kfix < 0) {
        if (!TS.vl) { TS.vl = i + 1; TS.vlT = performance.now() / 1000 + 1.3; TS.kz = 1; dirty = true; }
        return;
      }
      TS.kz = i > 0 ? 1 : 0; if (sofort || still()) TS.kp = TS.kz;
    }
    i = clamp(i, 0, TP_ST.length - 1); const Z = TP_ST[i], a1 = i < TP_SP ? 1 : i === TP_SP ? 0 : -1, jetzt = performance.now() / 1000, st = sofort || still();
    const du = Math.abs(Z.u - S.us), ud = st ? 0 : clamp(0.7 + 1.2 * du, 0.9, 2.6); let uWart = 0, aWart = 0;
    if (TP.a !== a1) {
      if (a1 === 0) { if (Math.abs(TP.a) > 0.9995) TP.a = S.us <= FUS_UA + 0.01 ? 1 : -1; aWart = st ? 0 : Math.max(0, ud - 0.45); } // kommt von der Seite, auf der man gerade ist
      else if (Math.abs(TP.a) < 0.9995) uWart = st ? 0 : 0.4; // geht hinaus (nach unten zurück zum Gehirn, nach oben weiter zu den Nerven)
      else TP.a = a1; // geparkt: ohne Weg auf die andere Seite
    }
    TP.st = i; TP.u0 = S.us; TP.u1 = Z.u; TP.ut = jetzt + uWart; TP.ud = ud; TP.a0 = TP.a; TP.a1 = a1; TP.at = jetzt + aWart; TP.ad = st ? 0 : 0.95; tpMark(); dirty = true;
  }
  // Runde 2: zum Takt i. Szene → Szene: Staub · Szene → Station: Blick fährt nah heran, Blende · Station → Szene: Blende · sonst die Fahrt wie bisher
  const SY_LP = [];
  let handGeh = () => {};
  function szBlende(fn, st, zoom) { if (st) { fn(); SZ.op = 1; return; } SZ.bl = { t: 0, fn, zoom: !!zoom, um: false }; }
  function btGo(i, sofort = false) {
    i = clamp(i, 0, BT.length - 1); if (SZ.bl || (i === SZ.i && !sofort)) return;
    const a = BT[SZ.i], b = BT[i], st = sofort || still(), aSz = a.m !== undefined, bSz = b.m !== undefined;
    // Story: auch rückwärts erreicht läuft ein Takt wieder von selbst weiter (SZ.rueck hält nur für Prüfungen an).
    // „Sie führen die Hand“: rückwärts erreicht wartet ein Bild auf den Besucher; Sprünge über mehrere Bilder gehen über eine Blende statt über die Fahrt
    const rueck0 = i < SZ.i, weit = HAND && (Math.abs(i - SZ.i) > 1 || (aSz && SZ.m === 0 && SZ.i === 0));
    SZ.rueck = HAND && rueck0; SZ.i = i; SZ.tt = 0; dirty = true;
    if (HAND) { HDG.war.add(i); HDG.art = ''; }
    if (bSz && aSz) { SZ.zm = b.m; if (st) { SZ.m = b.m; SZ.w = 1; SZ.g = 1; } else if (SZ.w >= 1) SZ.w = 0; }
    else if (bSz && b.m === 0) { if (weit) szBlende(() => { tpGo(0, true); SZ.m = SZ.zm = 0; SZ.w = 1; }, st); else { SZ.m = SZ.zm = 0; SZ.w = 1; tpGo(0, sofort); } }
    else if (bSz) { const rueck = rueck0; szBlende(() => { tpGo(0, true); SZ.m = SZ.zm = b.m; SZ.w = 1; SZ.g = rueck || st ? 1 : 0; SZ.s = st ? 99 : 0; if (b.m === 3) emMessen(); }, st); }
    else if (aSz && SZ.m > 0) szBlende(() => tpGo(b.st, true), st, !weit);
    else if (weit) szBlende(() => tpGo(b.st, true), st);
    else tpGo(b.st, sofort);
    tpMark();
  }
  if (TIPP) {
    const bar = document.createElement('nav'); bar.className = 'kf-tb'; bar.setAttribute('aria-label', 'Stationen der Figur');
    const pfeil = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    if (HEIM5) { // Story (Kai 18.12.: „modernste Ideen, wie man sich besser durch die Animationen klicken kann“; Go 19.12.): läuft von selbst, rechts tippen = weiter,
      // links = zurück, gedrückt halten = Pause; Striche füllen sich je Takt. Die Knöpfe der Leiste bleiben als sichtbarer, bedienbarer Weg (auch für Tastatur).
      root.classList.add('kf-story'); bar.setAttribute('aria-label', 'Die Behandlung, Schritt für Schritt');
      const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
      // „Sie führen die Hand“: die Leiste zeigt nur, wo man ist – ein Punkt für das Startbild, ein Strich je Bild, alle antippbar; keine Pfeile, kein Ablauf-Schalter
      if (HAND) { root.classList.add('kf-fuehr'); bar.innerHTML = `<div class="tb-mitte"><p class="tb-jetzt" aria-live="polite"></p><div class="tb-st" role="group" aria-label="Bild wählen"><button type="button" class="tb-heim" aria-label="Zurück zum Startbild" title="Startbild"><b></b></button>${BT.slice(1).map((_, k) => `<button type="button" class="tb-b" aria-label="${btName(k + 1)}" title="${btName(k + 1)}"><i></i></button>`).join('')}</div></div><button type="button" class="tb-zur" hidden></button><button type="button" class="tb-wei" hidden></button>`; }
      else bar.innerHTML = `<button type="button" class="tb-zur" aria-label="Zurück">${pfeil('M14.5 6l-6 6 6 6')}</button><div class="tb-mitte"><p class="tb-jetzt" aria-live="polite"></p><div class="tb-st" aria-hidden="true">${BT.slice(1).map(() => '<span><i></i></span>').join('')}</div></div><button type="button" class="tb-auto" aria-pressed="false" aria-label="Ablauf anhalten" title="Ablauf anhalten">${ic('M9 6v12M15 6v12')}${ic('M9 6l9 6-9 6z')}</button><button type="button" class="tb-wei"><span>Weiter</span>${pfeil('M9.5 6l6 6-6 6')}</button>`;
      root.appendChild(bar);
      tpJetzt = bar.querySelector('.tb-jetzt'); tpSeg = [...bar.querySelectorAll(HAND ? '.tb-st .tb-b' : '.tb-st span')]; tpZur = bar.querySelector('.tb-zur'); tpWei = bar.querySelector('.tb-wei');
      const kennt = () => { if (SZ.tipp || (HAND && SZ.i < 2)) return; SZ.tipp = true; root.classList.add('sy-kennt'); root.classList.remove('sy-hin-an'); try { sessionStorage.setItem(HAND ? 'hop-hand' : 'hop-story', '1'); } catch (e) { /* ohne Speicher erscheint der Hinweis wieder */ } };
      // Geste am Startbild: die Hand des Therapeuten geht an die getippte Stelle (Kopf, Rücken), dann wechselt das Bild. Arm und Herz: er hält den Arm schon bzw. lässt los (Schlussbild)
      handGeh = (ziel, art) => { if (FOLGE && !FG.ort) return; PT.want = 0; kennt(); if (SZ.bl || HDG.art) return;
        if (SZ.i === 0 && SZ.m === 0 && SZ.w >= 1 && !still() && TS.st && (art === 'kopf' || art === 'rueck')) { HDG.art = art; HDG.ziel = ziel; HDG.t = 0; HDG.fest = false; dirty = true; return; }
        btGo(ziel); };
      const weiter = () => (FOLGE && !FG.ort ? null : SZ.i === BT.length - 1 ? (HAND ? null : scrollTo(trackTop() + root.offsetHeight, !still())) : HAND && SZ.i === 0 ? handGeh(1, 'kopf') : btGo(SZ.i + 1)), zurueck = () => (FOLGE && !FG.ort ? null : btGo(SZ.i - 1));
      if (HAND) {
        bar.querySelector('.tb-heim').addEventListener('click', () => { PT.want = 0; btGo(0); });
        tpSeg.forEach((e, k) => e.addEventListener('click', () => { PT.want = 0; kennt(); if (SZ.i === 0 && k === 0) handGeh(1, 'kopf'); else btGo(k + 1); }));
        // Wischen zur Seite blättert der Reihe nach (nach links = weiter). Senkrecht scrollt die Seite wie immer; am Regler der Wirbelsäule und in der Leiste gilt es nicht
        let w0 = null;
        root.addEventListener('touchstart', (e) => { const t = e.touches; w0 = t.length === 1 && TP.out < 0.4 && !e.target.closest('#scanRail,.kf-tb,input,textarea,select') ? { x: t[0].clientX, y: t[0].clientY, t: performance.now() } : null; }, { passive: true });
        root.addEventListener('touchend', (e) => { if (!w0) return; const c = e.changedTouches[0], dx = c.clientX - w0.x, dy = c.clientY - w0.y, ok = performance.now() - w0.t < 700 && Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(dy); w0 = null; if (!ok) return; kennt(); if (dx < 0) weiter(); else zurueck(); }, { passive: true });
        root.addEventListener('touchcancel', () => { w0 = null; }, { passive: true });
        // Leuchtpunkte: vier Knöpfe, die je Bild an ihre Stelle am Körper wandern (update); höchstens einer pulsiert als Vorschlag.
        // Sie liegen im Kapitel selbst (nicht in der Bühne), damit sie auch über der Wirbelsäule zum Antippen (#achse) bedienbar sind
        for (let k = 0; k < 4; k++) { const e = document.createElement('button'); e.type = 'button'; e.className = 'sy-lp'; e.innerHTML = '<i></i><span></span>';
          const L = { k: e, sp: e.lastChild, s: '', n: '', ziel: 0, art: '', puls: false, zeig: false, li: false, un: false, ub: false, b: 0 }; e.addEventListener('click', () => handGeh(L.ziel, L.art)); root.appendChild(e); HDG.el.push(L); }
      } else {
      tpZur.addEventListener('click', zurueck); tpWei.addEventListener('click', weiter);
      const au = bar.querySelector('.tb-auto');
      au.addEventListener('click', () => { SZ.auto = !SZ.auto; au.setAttribute('aria-pressed', String(!SZ.auto)); const l = SZ.auto ? 'Ablauf anhalten' : 'Ablauf fortsetzen'; au.setAttribute('aria-label', l); au.title = l; });
      // Tippflächen über der Bühne (unter Texten und Knöpfen): links zurück, rechts weiter; gedrückt halten pausiert, Loslassen läuft weiter
      let hT = 0, gehalten = false;
      const los = () => { clearTimeout(hT); if (SZ.halt) { SZ.halt = false; root.classList.remove('sy-halt'); } };
      [['sy-l', zurueck], ['sy-r', weiter]].forEach(([c, fn]) => {
        const z = document.createElement('button'); z.type = 'button'; z.className = 'sy-zone ' + c; z.tabIndex = -1; z.setAttribute('aria-hidden', 'true');
        z.addEventListener('pointerdown', () => { gehalten = false; clearTimeout(hT); hT = setTimeout(() => { gehalten = true; SZ.halt = true; root.classList.add('sy-halt'); }, 280); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => z.addEventListener(t, los));
        z.addEventListener('click', () => { PT.want = 0; if (gehalten) { gehalten = false; return; } kennt(); fn(); });
        z.addEventListener('contextmenu', (e) => e.preventDefault());
        stage.appendChild(z);
      });
      }
      try { if (sessionStorage.getItem(HAND ? 'hop-hand' : 'hop-story') === '1') { SZ.tipp = true; root.classList.add('sy-kennt'); } } catch (e) { /* ohne Speicher */ }
      const hin = document.createElement('p'); hin.className = 'sy-hin'; hin.setAttribute('aria-hidden', 'true');
      hin.textContent = HAND ? (finePointer ? 'Klicken Sie den Leuchtpunkt an oder nutzen Sie die Pfeiltasten.' : 'Tippen Sie den Leuchtpunkt an oder wischen Sie zur Seite.') : finePointer ? 'Klicken Sie rechts für weiter, links für zurück. Gedrückt halten pausiert.' : 'Tippen Sie rechts für weiter, links für zurück. Halten pausiert.';
      stage.appendChild(hin);
      addEventListener('keydown', (e) => { // Pfeiltasten, solange die Bühne im Bild ist und nichts anderes die Tasten braucht
        if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.ctrlKey || e.metaKey || (SZ.i === 0 && !(HAND && e.key === 'ArrowRight')) || TP.out > 0.4 || (FOLGE && !FG.ort)) return;
        const a = document.activeElement; if (a && a !== document.body && !bar.contains(a) && !a.classList.contains('sy-zone') && !a.classList.contains('sy-lp')) return;
        e.preventDefault(); kennt(); if (e.key === 'ArrowRight') weiter(); else zurueck();
      });
      // „Der Körper ist das Menü“ (zweite Idee, als Einstieg am PC): drei ruhige Leuchtpunkte an der sitzenden Figur führen direkt zu Gehirn, Wirbelsäule, Leitsatz
      if (!HAND) [['Gehirn', 1, [2, 187, 14]], ['Wirbelsäule', BT.findIndex((q) => q.m === 2), [0, 58, 27]], ['Leitsatz', BT.length - 1, [-11, 126, 24]]].forEach(([n, ziel, p]) => {
        const k = document.createElement('button'); k.type = 'button'; k.className = 'sy-lp'; k.setAttribute('aria-label', `Direkt zu: ${n}`); k.innerHTML = `<i></i><span>${n}</span>`;
        k.addEventListener('click', () => { PT.want = 0; btGo(ziel); }); stage.appendChild(k); SY_LP.push({ k, p, s: '' });
      });
      tpMark();
    } else {
    bar.innerHTML = `<button type="button" class="tb-zur" aria-label="Zurück">${pfeil('M14.5 6l-6 6 6 6')}</button><div class="tb-mitte"><p class="tb-jetzt" aria-live="polite"></p><div class="tb-st" role="group" aria-label="Station wählen">${TP_NAMEN.map((n) => `<button type="button" aria-label="${n}" title="${n}"><i></i></button>`).join('')}</div></div><button type="button" class="tb-wei"><span>Weiter</span>${pfeil('M9.5 6l6 6-6 6')}</button>`;
    root.appendChild(bar);
    tpJetzt = bar.querySelector('.tb-jetzt'); tpSeg = [...bar.querySelectorAll('.tb-st button')]; tpZur = bar.querySelector('.tb-zur'); tpWei = bar.querySelector('.tb-wei');
    tpZur.addEventListener('click', () => (HEIM5 ? btGo(SZ.i - 1) : tpGo(TP.st - 1)));
    tpWei.addEventListener('click', () => ((HEIM5 ? SZ.i === BT.length - 1 : TP.st === TP_ST.length - 1) ? scrollTo(trackTop() + root.offsetHeight, !still()) : HEIM5 ? btGo(SZ.i + 1) : tpGo(TP.st + 1)));
    tpSeg.forEach((b, g) => b.addEventListener('click', () => { if (HEIM5) btGo(BT.findIndex((z) => (z.m !== undefined ? (z.g || 0) : TP_ST[z.st].g) === g)); else if (TP_ST[TP.st].g !== g) tpGo(TP_ST.findIndex((z) => z.g === g)); }));
    const sub = root.querySelector('.kf-sub'); if (sub && sub.firstChild && sub.firstChild.nodeType === 3) sub.firstChild.nodeValue = 'Mit „Weiter“ gehen Sie einmal an sich selbst entlang.';
    tpMark();
    }
  }
  // ---------- Probe Startbild „Ein Zuhause für Ihren Körper“ (?heim=1) ----------
  // Das Haus ist eine eigene kleine SVG-Fläche in der Größe des Hauses (Linien wie in Kapitel 04: Dach in Bernstein, Wände als Haarlinien,
  // Fenster, Lampe, Pflanze). layout() legt fest, wo die Figur steht, heimBau() zeichnet das Haus darum. Ablauf über die Zeit (CSS, Klasse
  // is-on): Boden → Wände → Decke → Dach → Einrichtung → Licht. Mit der Fahrt (heroA) blendet es aus.
  function heimBau() {
    const g = HM.g, e = HM.svg; if (!g || !e) return;
    const dx = g.Wd * 0.07, m = (g.eave - g.ridge) / (g.Wd / 2), pad = 26, ox = g.xL - dx - pad, oy = g.ridge - pad, w = g.Wd + 2 * (dx + pad), h = g.floor - g.ridge + 2 * pad;
    const X = (x) => fmt(x - ox), Y = (y) => fmt(y - oy), yDach = (x) => g.ridge + m * Math.abs(x - g.cx), q = (c) => e.querySelector(c), d = (c, v) => q(c).setAttribute('d', v);
    e.style.left = `${fmt(ox)}px`; e.style.top = `${fmt(oy)}px`; e.style.width = `${fmt(w)}px`; e.style.height = `${fmt(h)}px`; e.setAttribute('viewBox', `0 0 ${fmt(w)} ${fmt(h)}`);
    const raum = `M${X(g.xL)} ${Y(g.eave)}L${X(g.cx)} ${Y(g.ridge)}L${X(g.xR)} ${Y(g.eave)}V${Y(g.floor)}H${X(g.xL)}Z`;
    d('.hm-raum', raum); d('.hm-raum2', raum);
    d('.hm-boden', `M${X(g.xL - g.Wd * 0.05)} ${Y(g.floor)}H${X(g.xR + g.Wd * 0.05)}`);
    d('.hm-wl', `M${X(g.xL)} ${Y(g.floor)}V${Y(g.eave)}`); d('.hm-wr', `M${X(g.xR)} ${Y(g.floor)}V${Y(g.eave)}`);
    d('.hm-decke', `M${X(g.xL)} ${Y(g.eave)}H${X(g.xR)}`);
    d('.hm-dach', `M${X(g.xL - dx)} ${Y(g.eave + m * dx)}L${X(g.cx)} ${Y(g.ridge)}L${X(g.xR + dx)} ${Y(g.eave + m * dx)}`);
    const k1 = g.cx + g.Wd * 0.25, k2 = k1 + Math.max(8, g.Wd * 0.034), kT = yDach(k1) - (g.eave - g.ridge) * 0.3;
    d('.hm-kamin', `M${X(k1)} ${Y(yDach(k1))}V${Y(kT)}H${X(k2)}V${Y(yDach(k2))}`);
    const r = clamp(g.Wd * 0.02, 4.5, 9), hy = g.ridge + (g.eave - g.ridge) * 0.64;
    [...e.querySelectorAll('.hm-hop circle')].forEach((c, i) => { c.setAttribute('cx', X(g.cx + (i - 1) * r * 2.55)); c.setAttribute('cy', Y(hy)); c.setAttribute('r', fmt(r)); });
    const raumH = g.floor - g.eave;
    const ding = (c, k, x, y) => { const el = q(c); el.setAttribute('transform', `translate(${X(x)} ${Y(y)}) scale(${k.toFixed(3)})`); el.style.strokeWidth = fmt(1.5 / k); };
    const fw = clamp(g.Wd * 0.125, 30, 58), fk = fw / 40, fx = g.xL + g.Wd * 0.17 - fw / 2, fy = g.eave + raumH * 0.2; // Fenster links in Brusthöhe
    ding('.hm-fenster', fk, fx, fy);
    const lw = clamp(g.Wd * 0.105, 26, 48), lk = lw / 40, lx = g.xR - g.Wd * 0.2; // Lampe hängt rechts von der Decke
    ding('.hm-lampe', lk, lx - lw / 2, g.eave);
    const pk = (g.F * 0.17) / 62, px = g.xR - g.Wd * 0.15; // Pflanze rechts am Boden (Zeichnung 161…194 × 57…119)
    ding('.hm-pflanze', pk, px - 178 * pk, g.floor - 119 * pk);
    const G1 = q('#hmG1'), G2 = q('#hmG2'), set = (G, x, y, rr) => { G.setAttribute('cx', X(x)); G.setAttribute('cy', Y(y)); G.setAttribute('r', fmt(rr)); };
    set(G1, lx, g.eave + 44 * lk, g.Wd * 0.95); set(G2, fx + fw / 2, fy + 22 * fk, g.Wd * 0.34);
    const halo = q('.hm-halo'); halo.setAttribute('cx', X(lx)); halo.setAttribute('cy', Y(g.eave + 45 * lk)); halo.setAttribute('r', fmt(lw * 1.9));
    if (HM.los) { HM.los.style.left = `${fmt(g.cx)}px`; HM.los.style.top = `${fmt(g.floor + (desk ? 14 : 9))}px`; }
  }
  if (HEIM) {
    root.classList.add('kf-heim');
    const kick = heroEl.querySelector('.kicker span'), h1 = heroEl.querySelector('h1'), sub = heroEl.querySelector('.kf-sub');
    if (kick) kick.textContent = 'HOP – Home of Physiotherapy';
    if (h1) h1.innerHTML = 'Physiotherapie <span class="hm-nb">in Schorndorf.</span> <em>Ein Zuhause für Ihren Körper.</em>';
    if (sub && sub.firstChild && sub.firstChild.nodeType === 3) { const t = document.createElement('span'); t.innerHTML = '<span class="hm-lang">Manuelle Therapie, Krankengymnastik, CMD und mehr. </span>Für Kassen, privat und Selbstzahler.'; sub.replaceChild(t, sub.firstChild); }
    if (HEIM2) { // die kursive Zeile wartet von Anfang an auf das Licht (nicht erst ab dem ersten Bild – sonst blitzt sie kurz auf); kommt die Bühne nicht, erscheint sie nach 10 s trotzdem
      root.classList.add('kf-heim2', 'hm-vor'); HS.vor = true; setTimeout(() => { if (HS.t < 0) { HS.vor = false; root.classList.remove('hm-vor'); } }, 10000);
    }
    else if (HEIM3) {
      root.classList.add('kf-heim3');
      if (HEIM4) { // Etappe 2: die kursive Zeile kommt mit dem Licht (wie Startbild 2); kommt die Bühne nicht, erscheint sie nach 10 s trotzdem
        try { TS.kurz = sessionStorage.getItem('hop-behandlung') === '1'; } catch (e) { TS.kurz = false; }
        if (!still() && !TS.kurz) { root.classList.add('kf-heim2', 'hm-vor'); TS.vor = true; TS.hell = false; setTimeout(() => { if (TS.t < 0) { TS.vor = false; root.classList.remove('hm-vor'); root.classList.add('hm-hell'); } }, 10000); }
      }
    }
    else {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', 'kf-hm'); e.setAttribute('aria-hidden', 'true'); e.setAttribute('focusable', 'false');
    e.innerHTML = `<defs><radialGradient id="hmG1" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F6C46E" stop-opacity=".4"/><stop offset=".4" stop-color="#E9A84A" stop-opacity=".16"/><stop offset="1" stop-color="#E09A35" stop-opacity=".045"/></radialGradient><radialGradient id="hmG3"><stop offset="0" stop-color="#FBD68E" stop-opacity=".75"/><stop offset=".35" stop-color="#F0B660" stop-opacity=".22"/><stop offset="1" stop-color="#E09A35" stop-opacity="0"/></radialGradient><radialGradient id="hmG2" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F0B660" stop-opacity=".3"/><stop offset="1" stop-color="#E09A35" stop-opacity="0"/></radialGradient></defs>`
      + '<g class="hm-licht"><path class="hm-raum" fill="url(#hmG1)"/><path class="hm-raum2" fill="url(#hmG2)"/><circle class="hm-halo" fill="url(#hmG3)"/></g>'
      + '<path class="hm-z hm-boden" pathLength="1"/><path class="hm-z hm-wand hm-wl" pathLength="1"/><path class="hm-z hm-wand hm-wr" pathLength="1"/><path class="hm-z hm-decke" pathLength="1"/>'
      + '<path class="hm-z hm-dach" pathLength="1"/><path class="hm-z hm-kamin" pathLength="1"/><g class="hm-hop"><circle/><circle/><circle/></g>'
      + '<g class="hm-ding hm-fenster"><path class="hm-scheibe" d="M4 4h32v36H4z"/><path d="M20 4v36M4 22h32"/><path d="M1 44h38"/></g>'
      + '<g class="hm-ding hm-lampe"><path d="M20 0v30"/><path d="M8 42c0-7 5-12 12-12s12 5 12 12z"/><path class="hm-birne" d="M17 44a3 3 0 0 0 6 0"/></g>'
      + '<g class="hm-ding hm-pflanze"><path d="M170 119l-3-20h22l-3 20z"/><path class="hm-blatt" d="M178 99c-8-10-12-26-6-40M178 99c2-14 8-24 16-28M178 99c-2-16 1-30 8-42M178 99c-10-6-16-14-17-24"/></g>';
    stage.insertBefore(e, shade); HM.svg = e;
    }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hm-los';
    b.innerHTML = '<span>Einmal durch den Körper</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';
    if (FOLGE) { // zwei Fassungen des Starttexts: oben das Startbild der Seite, unten der Einstieg in die Reise
      const t = sub && sub.firstElementChild && sub.firstElementChild.tagName === 'SPAN' ? sub.firstElementChild : null;
      FG.el = { kick, h1, sub: t, los: b };
      FG.tx = [{ kick: kick ? kick.textContent : '', h1: h1 ? h1.innerHTML : '', sub: t ? t.innerHTML : '', los: b.innerHTML },
        { kick: 'Von Kopf bis Fuß', h1: 'Einmal durch <em>den Körper.</em>', sub: 'Gehirn, Wirbelsäule, Nerven. <span class="hm-lang">Und zum Schluss mein Leitsatz.</span>', los: `<span>${finePointer ? 'Klicken' : 'Tippen'} Sie an, was Sie interessiert</span>` }];
      if (HAUS && t) { // Entwurf „Haus“: der Name steht im ersten Bildschirm – wer auf Empfehlung kommt, sucht ihn (Text von Claude, nicht abgenommen); am Handy die kurze Fassung
        FG.tx[0].sub = '<span class="hm-lang">Manuelle Therapie, Krankengymnastik, CMD und mehr. Bei </span>Kai Raethel<span class="hm-lang">, für Kassen, privat und Selbstzahler.</span><span class="hm-kurz">. Kassen, privat, Selbstzahler.</span>'; t.innerHTML = FG.tx[0].sub; }
      root.classList.add('fg-an');
    } else
    if (HAND) { b.innerHTML = `<span>${finePointer ? 'Klicken' : 'Tippen'} Sie an, was Sie interessiert</span>`; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); } // nur Hinweis: die Leuchtpunkte selbst sind die Knöpfe
    // Die Maus ruht nach dem Klick über der Figur: die Lupe blendet aus, bis sich die Maus wieder bewegt (sonst steht sie am Gehirn als heller Fleck)
    b.addEventListener('click', () => { PT.want = 0; if (FOLGE && !FG.ort) { fgGeh(1); return; } if (HAND) handGeh(1, 'kopf'); else if (HEIM5) btGo(1); else tpGo(1); }); stage.appendChild(b); HM.los = b;
    if (HAUS) { // Entwurf „Haus“: die Teile des Hauses sind antippbar – unsichtbare Flächen mit der Ziffer des Themas. Dieselben Ziele wie die
      // Themen-Felder darunter; der Weg für Tastatur und Vorleseprogramme liegt dort (hier: aria-hidden, nicht im Tab-Lauf).
      GH_ORTE.forEach((O, i) => { const a = document.createElement('a'); a.className = `gh-t gh-t${O.teil}`; a.href = GH_ZIEL[i]; a.dataset.teil = O.teil; a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); stage.appendChild(a); GHS.el.push(a); });
      root.classList.add('gh-an');
    }
    if (HM.svg) setTimeout(() => { HM.svg.classList.add('is-on'); HM.an = true; }, still() ? 0 : 700);
    if (HEIM2) { // die Lampe lässt sich antippen: Licht aus (Mondlicht) und wieder an – der Knopf liegt unsichtbar über der Lampe und wandert mit ihr
      const k = document.createElement('button'); k.type = 'button'; k.className = 'hm-lampe-k'; k.setAttribute('aria-label', 'Licht im Haus aus- und einschalten'); k.setAttribute('aria-pressed', 'true');
      k.addEventListener('click', () => { HS.ziel = HS.ziel ? 0 : 1; k.setAttribute('aria-pressed', HS.ziel ? 'true' : 'false'); PT.want = 0; dirty = true; });
      stage.appendChild(k); HS.knopf = k;
    }
  }

  // ---------- Einflug ----------
  // „neu“: die Figur sammelt sich von Kopf bis Fuß (uIntro im Shader), ruhig in gut 3 s; „bisher“: Einflug aus der Tiefe wie gehabt
  let introRun = 0;
  function introTo(from, ms) {
    const id = ++introRun, t0 = performance.now(); S.intro = from;
    const f = () => { if (id !== introRun) return; const t = clamp((performance.now() - t0) / ms); S.intro = from + (1 - from) * (1 - Math.pow(1 - t, 2.4)); dirty = true; if (t < 1) requestAnimationFrame(f); else S.intro = 1; };
    requestAnimationFrame(f);
  }
  root.classList.toggle('kf-fein', TEXT_FEIN);
  let ready = false; const readyFns = [];
  const finish = (d) => {
    build(d); buildSamples();
    if (!echt) mode = 'heute';
    kinoK = mode === 'kino' ? 1 : 0;
    if (mode === 'heute' && echt) { if (ensureOld()) mixK = 0; else { mode = 'kino'; kinoK = 1; } }
    if (st && !still()) introTo(0, VAR.scanIn ? 4600 : 3200); else S.intro = 1;
    dirty = true; relaxDirty = true; H = 0; ready = true;
    readyFns.splice(0).forEach((f) => f());
  };
  // data: Objekt (schon geladen), Promise, oder Funktion, die erst mit WebGL lädt (Puls); null = Figur von heute
  { const d = typeof data === 'function' ? (gl ? data() : null) : data;
    if (d && typeof d.then === 'function') d.then(finish, (e) => { console.error(e); finish(null); }); else finish(d); }

  // ---------- Bild für Bild (vom Gastgeber aufgerufen) ----------
  // ---- Vorschau „Neue Reihenfolge“: Umzug des Kapitels zwischen den beiden Plätzen ----
  function fgText() { // Starttext und Knopf unter der Szene je Platz
    if (!FG.el) return; const T = FG.tx[FG.ort], E = FG.el;
    if (E.kick) E.kick.textContent = T.kick; if (E.h1) { E.h1.innerHTML = T.h1; if (FG.ort) { E.h1.setAttribute('role', 'heading'); E.h1.setAttribute('aria-level', '2'); } else { E.h1.removeAttribute('role'); E.h1.removeAttribute('aria-level'); } }
    if (E.sub) E.sub.innerHTML = T.sub;
    E.los.innerHTML = T.los; if (FG.ort) { E.los.tabIndex = -1; E.los.setAttribute('aria-hidden', 'true'); } else { E.los.removeAttribute('tabindex'); E.los.removeAttribute('aria-hidden'); }
  }
  function fgSetz(ort) {
    if (!FOLGE || FG.ort === ort) return; FG.ort = ort;
    (ort ? FG.unten : FG.oben).appendChild(root); root.classList.toggle('fg-reise', !!ort);
    if (SZ.i !== 0 || SZ.m !== 0 || SZ.bl) { SZ.bl = null; SZ.op = 1; SZ.zk = 0; btGo(0, true); } // an beiden Plätzen beginnt das Kapitel mit dem Startbild
    HDG.art = ''; HDG.kopf = HDG.rueck = 0; HDG.fest = false; PT.want = 0;
    fgText(); TP.mk = 1; H = 0; dirty = true;
  }
  function fgNah() { // der Platz, der näher kommt, holt das Kapitel – nur wenn der andere weit weg ist (das Kapitel ist dann sicher nicht im Bild)
    if (FG.blT) return; const vh = innerHeight, o = FG.oben.getBoundingClientRect(), u = FG.unten.getBoundingClientRect();
    if (FG.ort === 0 && u.top < vh * 2.2 && o.bottom < -vh * 0.6) fgSetz(1);
    else if (FG.ort === 1 && o.bottom > -vh * 1.4 && u.top > vh * 1.6) fgSetz(0);
  }
  function fgGeh(ort, fn, sofort) { // Sprung an einen Platz (Knopf am Startbild, Kopfleiste, geteilter Link): kurze Blende statt einer Fahrt über die ganze Seite
    if (!FOLGE) return;
    const r = root.getBoundingClientRect(), tun = () => { fgSetz(ort); scrollTo((ort ? FG.unten : FG.oben).getBoundingClientRect().top + scrollY, false); if (fn) fn(); };
    if (FG.ort === ort && r.top < innerHeight * 0.9 && r.bottom > innerHeight * 0.1) { scrollTo(r.top + scrollY, !still()); if (fn) fn(); return; } // schon dort: nur ausrichten
    if (sofort || still() || !FG.bl) { tun(); return; }
    if (FG.blT) return;
    FG.bl.classList.add('an'); FG.blT = setTimeout(() => { tun(); FG.blT = setTimeout(() => { FG.bl.classList.remove('an'); FG.blT = 0; }, 160); }, 300);
  }
  if (FOLGE) { FG.bl = document.createElement('div'); FG.bl.className = 'fg-blende'; FG.bl.setAttribute('aria-hidden', 'true'); document.body.appendChild(FG.bl); fgText(); }
  let lastT = performance.now(), lastTipKey = '', lastOn = '', hk = 0, stageTop = 0, lastLineO = '', hkF = 0, fusTeil = 0, fusNah = false, fusAus = false, fusMaske = '';
  function update(now) {
    const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000)); lastT = now;
    if (FOLGE) fgNah();
    const r = root.getBoundingClientRect();
    stageTop = r.top > 0 ? r.top : Math.min(0, r.bottom - (H || innerHeight)); // Lage der klebenden Bühne (für die Übergabe an Puls)
    if (r.bottom < -50 || r.top > innerHeight + 50) { // Bühne nicht im Bild: ruht
      hand.classList.remove('on'); raum(1); if (scheinAn) { schein.style.display = 'none'; scheinAn = false; }
      // liegt die Bühne über dem Fenster, ist sie fertig übergeben (18.11.: seit dem Kapitel-Auftakt grenzt Kapitel 02 nicht mehr
      // direkt an – nach einem Sprung blieb hk sonst bei 0 stehen und die Punktwolke der Seite unsichtbar)
      if (r.bottom < -50 || (FOLGE && FG.ort)) { hk = 1; if (TIPP) TP.mk = 1; else { S.u = S.us = U_LEN; S.txt = S.txtWant = 1; S.weg = 1; } } // Probe „Tippen“: die Station bleibt, wie sie ist
      if (FUS) { hkF = 0; fusNah = false; fusTeil = r.bottom < -50 ? 2 : 0; }
      return;
    }
    if (!H || stage.clientHeight !== H || stage.clientWidth !== W) layout();
    if (!H) return;
    const sl = still(), paused = isPaused();
    if (sl !== lastStill) { lastStill = sl; root.classList.toggle('kf-still', sl); dirty = true; lastOn = ''; }
    if (HEIM5) { // Runde 2: Uhr der Szenen – Blende, Staub-Wechsel, Hände, von selbst weiter
      if (SZ.bl) { const B = SZ.bl; B.t += dt; if (!B.um && B.t >= 0.44) { B.um = true; B.fn(); }
        SZ.op = B.um ? smooth(0.44, 1, B.t) : 1 - smooth(0, 0.42, B.t); SZ.zk = B.zoom && !B.um ? clamp(B.t / 0.44) : 0; if (B.t >= 1) { SZ.bl = null; SZ.op = 1; SZ.zk = 0; } dirty = true; }
      if (SZ.w < 1) { const w0 = SZ.w; SZ.w = sl ? 1 : Math.min(1, SZ.w + dt / W_DAUER); if (w0 < W_UM && SZ.w >= W_UM) { SZ.m = SZ.zm; SZ.g = 0; SZ.s = 0; } if (SZ.w >= 1) SZ.m = SZ.zm; dirty = true; }
      else if (SZ.m !== SZ.zm) { if (sl) SZ.m = SZ.zm; else SZ.w = 0; }
      if (SZ.m > 0) { const z = sl ? 1 : SZ.w > 0.8 && SZ.op > 0.6 ? 1 : 0; if (SZ.g !== z) { SZ.g = sl ? z : clamp(SZ.g + Math.sign(z - SZ.g) * dt / (SZ.m === 2 ? 2.6 : 1.0)); dirty = true; } }
      if (SZ.m === 3) { if (sl || SZ.s < 1.2) emMessen(); if (sl) SZ.s = 99; else if (!paused && SZ.w >= 1 && SZ.op > 0.6) SZ.s += dt; dirty = true; } // die Ziele der Schrift stehen, bevor der Flug beginnt
      const b = BT[SZ.i], szT = b.m !== undefined, bereit = szT ? !SZ.bl && SZ.w >= 1 && SZ.m === b.m && SZ.g >= 1 : !SZ.bl;
      // „Sie führen die Hand“: von selbst laufen nur die Übergangsbilder weiter (Rückenlage → Gehirn, Bauchlage → Wirbelsäule) – sie sind die Folge eines Tipps
      if (b.d && (HAND ? szT : SZ.auto) && !SZ.halt && !SZ.rueck && !sl && !paused && bereit) { SZ.tt += dt; if (SZ.tt >= b.d) btGo(SZ.i + 1); }
      HDG.vor = HAND && szT && b.d && bereit && (SZ.rueck || sl || paused) ? 1 : 0;
      if (HAND) { // Geste: die Hand geht in rund einer Sekunde an die getippte Stelle, dann wechselt das Bild; im neuen Bild steht sie wieder am Platz
        if (HDG.art) { HDG.t += dt; HDG[HDG.art] = clamp(HDG.t / 0.9); dirty = true; if (HDG.t >= 1.05) { const z = HDG.ziel; HDG.art = ''; HDG.fest = true; btGo(z); if (SZ.i !== z) HDG.fest = false; } }
        else if (HDG.fest) { if (SZ.m !== 0) { HDG.kopf = HDG.rueck = 0; HDG.fest = false; } else if (SZ.i === 0) HDG.fest = false; }
        else if (HDG.kopf > 0 || HDG.rueck > 0) { HDG.kopf = Math.max(0, HDG.kopf - dt / 0.6); HDG.rueck = Math.max(0, HDG.rueck - dt / 0.6); dirty = true; }
      }
      if (SZ.i > 0 && tpSeg.length) { // Strich des laufenden Takts: Szenen zählen Wechsel und Hände mit
        const gd = b.m === 2 ? 2.6 : 1, f = !b.d || (HAND && (!szT || HDG.vor)) ? 1 : szT ? clamp((SZ.w * W_DAUER + SZ.g * gd + SZ.tt) / (W_DAUER + gd + b.d)) : clamp(SZ.tt / b.d), fs = f.toFixed(3);
        if (fs !== SZ.fS) { SZ.fS = fs; tpSeg[SZ.i - 1].style.setProperty('--f', fs); } }
      SZ.hero = sl ? (SZ.i === 0 ? 1 : 0) : clamp(SZ.hero + (SZ.i === 0 && SZ.m === 0 ? dt / 0.5 : -dt / 0.3));
      const o = SZ.op > 0.995 ? '' : fmt(SZ.op); if (o !== SZ.opS) { SZ.opS = o; canvas.style.opacity = o; }
    }
    S.u = clamp(-r.top / H, 0, U_LEN);
    if (FUS) { // zwei Strecken: bis Kapitel 03 hereinkommt · Halt, solange es darüber läuft · weiter, sobald sein Ende die Bildmitte verlässt
      const b0 = H * FUS_REST; let aT, aB; // Ober- und Unterkante von Kapitel 03 in der Bühne
      if (TIPP) { // die Uhr treibt: Fahrt und Lage von Kapitel 03
        TP.t = now / 1000; TP.out = clamp((FOLGE && FG.ort ? Math.abs(r.top) : -r.top) / H); // Vorschau „Neue Reihenfolge“: am Seitenende kommt das Kapitel von unten herein – „hinaus“ zählt dort in beide Richtungen
        TP.a = lerp(TP.a0, TP.a1, sl || TP.ad <= 0 ? 1 : easeIO(clamp((TP.t - TP.at) / TP.ad))); S.u = TP.u1;
        aT = Math.abs(TP.a) > 0.9995 ? Math.sign(TP.a) * 3 * H : TP.a * H; aB = aT + H; // geparkt: weit außerhalb (das Kapitel schneidet ab)
        const tp = aT.toFixed(1); if (tp !== TP.top) { TP.top = tp; fus.mitte.style.top = tp + 'px'; }
      } else { const rM = fus.mitte.getBoundingClientRect(); aT = rM.top; aB = rM.bottom;
        S.u = aT >= H ? clamp(-r.top / H, 0, FUS_UA) : aB > b0 ? FUS_UA : clamp(FUS_UA + (b0 - aB) / H, FUS_UA, U_LEN); }
      hkF = smooth(H * 0.96, H * 0.45, aT) * (1 - smooth(H * 0.95, H * 0.6, aB));
      // weiche Kante an Kapitel 03: die Bühne ist nur über seiner Oberkante bzw. unter seiner Unterkante sichtbar – sein Text steht nie auf der Figur
      { const w = H * 0.12, kIn = smooth(H * 0.96, H * 0.45, aT), kOut = smooth(H * 0.95, H * 0.6, aB); // „in der Figur“: dort bleibt die Figur stehen – solange sie noch nicht (oder nicht mehr) Hülle ist, steht sie unter Kapitel 03 nur zu 35 %
        const tr = (k) => (FUS4 ? `rgba(0,0,0,${fmt(lerp(0.35, 1, k))})` : 'transparent');
        const mk = aT > 0 && aT < H ? (FUS4 && kIn > 0.995 ? '' : `linear-gradient(to bottom,#000 ${Math.round(Math.max(0, aT - w))}px,${tr(kIn)} ${Math.round(aT)}px)`) : aB > -w * 2.5 && aB < H ? (FUS4 && kOut < 0.005 ? '' : `linear-gradient(to bottom,${tr(1 - kOut)} ${Math.round(aB - w)}px,#000 ${Math.round(aB + w * 1.5)}px)`) : '';
        if (mk !== fusMaske) { fusMaske = mk; stage.style.webkitMaskImage = mk; stage.style.maskImage = mk; } }
      fusTeil = aB < b0 ? 2 : aT < H ? 1 : 0; fusNah = aT < H * 1.5;
      const aus = !FUS4 && hkF > 0.985;
      if (aus !== fusAus) { fusAus = aus; stage.style.visibility = aus ? 'hidden' : ''; dirty = true; }
      if (!FUS4) stage.style.opacity = hkF > 0 ? fmt(1 - hkF) : '';
      else { const h = hkF > 0.5; if (h !== FSG.kl) { FSG.kl = h; root.classList.toggle('kf-huelle', h); } }
      if (aus) { S.us = S.u; hand.classList.remove('on'); raum(1); if (scheinAn) { schein.style.display = 'none'; scheinAn = false; } return; } // ganz verdeckt: die Bühne ruht
    }
    const prevUs = S.us;
    S.us = TIPP ? lerp(TP.u0, TP.u1, sl || TP.ud <= 0 ? 1 : easeIO(clamp((TP.t - TP.ut) / TP.ud))) : sl ? S.u : S.us + (S.u - S.us) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(S.us - S.u) < 1e-4) S.us = S.u;
    const u = S.us;
    if (!paused) { S.time += dt * (reduced ? 0.45 : 1); S.breath += dt * (reduced ? 0.45 : 1) * (1.15 - S.calm * 0.45); }
    S.calm += (smooth(U_END - 0.6, U_END, u) - S.calm) * Math.min(1, dt * 0.8);
    // still stehen (für die Pille „Weiter“): Zeit seit der letzten Scroll-Bewegung
    if (Math.abs(S.u - S.lastU) > 0.002) { S.idle = Math.min(S.idle, 0); S.lastU = S.u; }
    S.idle += dt;
    rippleTick(now);
    const P = plan(u); S.tip = P.tip; S.view = P.view;
    let v = P.view;
    // Runde 2: im Liegen schaut der Blick von der Seite und leicht von oben (tiltD entlang der Tiefe des gedrehten Blicks, statt TILT)
    const lgM = HEIM5 && TS.st && V.LR && u < 0.3 ? (SZ.w < W_UM ? SZ.m : SZ.zm) : 0, liegt = lgM === 1 || lgM === 2, szEnd = lgM === 3;
    if (liegt) { const VL = lgM === 2 ? V.LB : V.LR; v = SZ.zk > 0 ? mixView(VL, lgM === 2 ? V.LBn : V.LRn, 0.6 * SZ.zk * SZ.zk) : VL; S.view = v; }
    if (szEnd && V.AE) { v = V.AE; S.view = v; }
    const tiltJ = liegt ? 0 : TILT, tiltD = liegt ? LAGE.td : 0;
    let tfDrin = false, tfLauf = false;
    if (TAFEL) {
      const sg = pts && pts.seg, kann = !!(HB && gl && V.aufBlick) && !sl && !paused;
      tfDrin = u > TF_U0 - 0.12 && u < TF_U1 + 0.14;
      // Auftritt: läuft über die Zeit, sobald man von oben ankommt (einmal je Ankunft; von unten kommend und ohne Bewegung steht gleich die Tafel)
      if (u < TF_U0 - 0.45) { TF.aufOk = false; TF.at = 0; } else if (u > TF_U1 || (tfDrin && !kann)) TF.aufOk = true;
      tfLauf = kann && !TF.aufOk;
      if (tfLauf && tfDrin) { TF.at += dt; if (TF.at >= AUF_ENDE) { TF.aufOk = true; tfLauf = false; } } else if (!tfDrin) TF.at = 0;
      TF.ak = tfLauf && tfDrin ? smooth(0, 0.9, TF.at) * (1 - smooth(AUF_HALT, AUF_ENDE, TF.at)) : Math.max(0, TF.ak - dt / 0.5);
      if (TF.ak > 0.001 && V.aufBlick) v = mixView(v, V.aufBlick(lerp(0.42, 1.32, easeIO(clamp((TF.at - 0.3) / 3)))), TF.ak);
      TF.lauf = tfLauf; TF.auf[0] = tfLauf ? lerp(36, 212, clamp((TF.at - AUF_BAU0) / (AUF_BAU1 - AUF_BAU0))) : 999; TF.auf[1] = tfLauf ? 1 : 0; TF.auf[2] = TF.ak;
      // Kamerafahrt: nach dem Antippen fährt der Blick mit der Farbfront den Nerv hinauf (Ort der Front aus pts.segWeg, weich nachgeführt), wird
      // dabei näher und landet im Nahblick an den Wirbeln; beim Schließen gleitet er von dort zurück zur Tafel
      if (TF.sel >= 0 && !TF.auto && TF.nah) {
        const i = TF.sel, L = sg ? sg[i][1] + 8 : 1, p = sg ? clamp(SEG.r[i] / L) : 1, N = TF.nah, Wg = pts && pts.segWeg ? pts.segWeg[i] : null;
        let C = N.P;
        if (Wg && Wg.length > 1 && sg) { const dF = sg[i][0] + sg[i][1] + 4 - SEG.r[i];
          let k = 1; while (k < Wg.length - 1 && Wg[k][0] < dF) k++;
          const A = Wg[k - 1], B = Wg[k], f = clamp((dF - A[0]) / Math.max(1e-6, B[0] - A[0])), Z = [1, 2, 3].map((j) => A[j] + (B[j] - A[j]) * f);
          TF.cam = TF.cam && !sl && !paused ? TF.cam.map((c, j) => c + (Z[j] - c) * (1 - Math.exp(-dt * 5))) : Z;
          const e2 = smooth(0.62, 1, p); C = TF.cam.map((c, j) => lerp(c, N.P[j], e2)); }
        const yw = lerp(1.32, N.yaw, smooth(0.4, 1, p)), ya = yw + (S.rock || 0), sP = Math.exp(lerp(Math.log(V.T.s * 2.6), Math.log(N.s), easeIO(p)));
        const ziel = { fx: Math.cos(ya) * C[0] + Math.sin(ya) * C[2], fy: C[1] - C[2] * TILT, s: sP, ax: N.ax, ay: lerp(desk ? N.ay : H * 0.5, N.ay, smooth(0.5, 1, p)), yaw: yw };
        TF.k = sl || paused ? 1 : Math.min(1, TF.k + dt / 0.9);
        v = mixView(TF.von || v, ziel, easeIO(TF.k)); TF.letzt = v; TF.p = p;
        if (p > 0.6 && !tKarte.classList.contains('on')) tKarte.classList.add('on');
      } else if (TF.k > 0.001 && TF.aus) { TF.k = sl || paused ? 0 : Math.max(0, TF.k - dt); v = mixView(v, TF.aus, easeIO(TF.k)); TF.letzt = v; } else TF.k = 0;
      TF.auf[3] = V.T ? 1 : 0; // auf der Tafel steht die Wirbelsäule immer deckend und plastisch da (leuchtend war sie in der Übersicht nur ein weißer Schatten) // deckend: im Auftritt immer, sonst sobald der Blick deutlich näher ist als die Tafel
      S.view = v;
    }
    // Stationen: aktiv, von der Linie gelöst, Zustand
    let cur = -1;
    STATIONS.forEach((St, i) => {
      const on = stOn(i, u);
      if (on) cur = i;
      S.act[i] += ((on ? 1 : 0) - S.act[i]) * (sl ? 1 : Math.min(1, dt * 3));
      S.draw[i] = on ? (sl ? 1 : Math.min(1, S.draw[i] + dt / 1.2)) : 0; // Ring legt sich in 1,2 s um die Stelle
      const t0 = St.tip + CREEP[i] + 2; // erst nach dem Kriechen im Halt
      S.auto[i] = smooth(t0, Math.max(t0 + 6, St.tip + Math.min(St.r * 0.9, SOLE - St.tip - 1)), S.tip);
      relV[i] = Math.max(S.auto[i], S.sol[i]); actV[i] = S.act[i];
      S.ok[i] = S.done[i] || S.auto[i] > 0.5;
    });
    S.cur = cur;
    // Fassung „Segmente“: aktiver Abschnitt, Farbfront je Abschnitt (läuft über die Zeit von der Wurzel in das Versorgungsgebiet, in rund
    // 2,4 s; beim Zurückscrollen zieht sie sich schnell zurück), die übrigen Bahnen treten im Halt zurück
    let sgCur = -1;
    if (SEGM) {
      let hi = -1; for (let i = 0; i < 6; i++) { const a0 = SEG_U0 + i * SEG_DU; if (u > a0 - 0.06) hi = i; if (u > a0 - 0.16 && u < a0 + SEG_HALT + 0.1) sgCur = i; }
      const zone = smooth(SEG_U0 - 0.3, SEG_U0 - 0.06, u) * (1 - smooth(SEG_U0 + 5 * SEG_DU + SEG_HALT + 0.05, SEG_U0 + 5 * SEG_DU + SEG_HALT + 0.36, u)), sg = pts && pts.seg;
      for (let i = 0; i < 6 && sg; i++) { const L = sg[i][1] + 8, an = i <= hi;
        SEG.r[i] = sl || paused ? (an ? L : 0) : clamp(SEG.r[i] + dt * (an ? Math.max(46, L / 2.4) : -L / 0.5), 0, L);
        SEG.a[i] = sl || paused ? (i === sgCur ? 1 : 0) : SEG.a[i] + ((i === sgCur ? 1 : 0) - SEG.a[i]) * Math.min(1, dt * 4);
        SEG.f[i * 4] = sg[i][0]; SEG.f[i * 4 + 1] = SEG.r[i]; SEG.f[i * 4 + 2] = SEG.a[i]; SEG.f[i * 4 + 3] = sg[i][1]; }
      if (sgCur >= 0) SEG.cur = sgCur;
      SEG.band = sl || paused ? (sgCur >= 0 ? 1 : 0) : SEG.band + ((sgCur >= 0 ? 1 : 0) - SEG.band) * Math.min(1, dt * 4);
      SEG.k = [1, zone, Math.max(0, SEG.cur), SEG.band]; SEG.y = [[47, 60], [65, 75], [76, 108], [108, 143], [0, 0], [0, 0]][Math.max(0, SEG.cur)];
      sArts.forEach((a, i) => a.classList.toggle('on', i === sgCur && (sl || u > SEG_U0 + i * SEG_DU - 0.08)));
    }
    if (TAFEL) {
      const drin = tfDrin, sg = pts && pts.seg;
      if (!drin) { if (TF.sel >= 0) tfZu(); TF.t = 0; TF.demo = false; }
      else if (!TF.demo && TF.sel < 0 && TF.aufOk && u > TF_U0 - 0.03 && sg && !sl) { TF.t += dt; if (TF.t > 1.5) tfWahl(1, true); } // niemand tippt: ein Beispiel läuft von selbst (Daumen → C5–C6)
      TF.in = drin;
      const zone = Math.max(TF.ak, smooth(TF_U0 - 0.32, TF_U0 - 0.04, u) * (1 - smooth(TF_U1 + 0.04, TF_U1 + 0.3, u)));
      let band = 0;
      for (let i = 0; i < 6 && sg; i++) { const L = sg[i][1] + 8, an = i === TF.sel;
        SEG.r[i] = sl || paused ? (an ? L : 0) : clamp(SEG.r[i] + dt * (an ? (TF.auto ? Math.max(60, L / 2.2) : L / clamp(L / 60, 1.8, 3.2)) : -L / 0.35), 0, L); // angetippt: Fahrt von 1,8 bis 3,2 s je nach Länge der Bahn
        SEG.a[i] = sl || paused ? (an ? 1 : 0) : SEG.a[i] + ((an ? 1 : 0) - SEG.a[i]) * Math.min(1, dt * 4);
        if (an) band = smooth(0.78, 1, SEG.r[i] / L);
        SEG.f[i * 4] = sg[i][0]; SEG.f[i * 4 + 1] = SEG.r[i]; SEG.f[i * 4 + 2] = SEG.a[i]; SEG.f[i * 4 + 3] = sg[i][1]; }
      if (TF.sel >= 0) SEG.cur = TF.sel;
      SEG.band = TF.sel >= 0 ? band : Math.max(0, SEG.band - dt * 3);
      SEG.k = [2, zone, Math.max(0, SEG.cur), SEG.band]; SEG.y = WIRBEL_BY[Math.max(0, SEG.cur)];
      if (tfLauf && TF.sel < 0) { // Auftritt: die vier Abschnitte leuchten nacheinander einmal auf (warmes Weiß, uSegK.z = -1)
        const f = (TF.at - AUF_ABS0) / AUF_ABSD, j = Math.floor(f), q = f - j;
        SEG.band = j >= 0 && j < 4 ? smooth(0, 0.25, q) * (1 - smooth(0.7, 1, q)) : 0; if (j >= 0 && j < 4) SEG.y = AUF_ABS[j].slice(2);
        SEG.k = [2, zone, -1, SEG.band]; }
      tArt.classList.toggle('kf-tf-auf', tfLauf);
      tArt.classList.toggle('on', drin && (sl || u > TF_U0 - 0.08) && !(TF.sel >= 0 && !TF.auto));
      { const ohne = !(HB && gl); if (tArt.classList.contains('kf-tf-ohne') !== ohne) { tArt.classList.toggle('kf-tf-ohne', ohne); H = 0; } } root.classList.toggle('kf-tf-offen', TF.sel >= 0 && !TF.auto); // ohne Grafikchip gibt es keine Leuchtpunkte: dann wählen die Knöpfe im Textblock
      sgCur = drin && !tfLauf ? 9 : -1; // Verlauf hinter dem Text auch hier (nicht im Auftritt: der Hinweistext kommt erst danach)
    }
    // „in der Figur“ (?seg=4): solange Kapitel 03 im Bild ist, folgt der Blick der Wirbelsäule von Kapitel 03 – die Figur liegt als Hülle deckungsgleich
    // darum (Maßstab, Ort und Drehung aus fus.lage()); der gewählte Abschnitt färbt seine Bahn (wie ?seg=1: von der Wurzel ins Versorgungsgebiet)
    if (FUS4) {
      const L = hkF > 0 ? fus.lage() : null, ok = !!(L && L.s > 0);
      FSG.hz = sl ? (ok ? hkF : 0) : FSG.hz + ((ok ? hkF : 0) - FSG.hz) * Math.min(1, dt * 6);
      FSG.hh = sl ? hkF : FSG.hh + (hkF - FSG.hh) * Math.min(1, dt * 6); // Ruhe unter dem Text von Kapitel 03 – auch solange seine Wirbelsäule noch gerechnet wird
      if (ok) { FSG.L = { x: L.x, y: L.y, s: L.s, rot: L.rot }; FSG.hun = [clamp(L.zk), Math.pow(clamp((L.s0 || L.s) / L.s, 0.05, 1), 0.82)]; }
      if (FSG.hz > 0.001 && FSG.L) { const Z = FSG.L, yw = Z.rot + Math.PI * 2 * Math.round(((v.yaw || 0) - Z.rot) / (Math.PI * 2)), cs = Math.cos(yw), sn = Math.sin(yw), ay0 = BODY_H / 2 - FUS_BY;
        const w = { fx: cs * FUS_X + sn * FUS_Z, fy: ay0 - FUS_Z * TILT, s: Z.s / FUS_K, ax: Z.x, ay: Z.y - (TIPP ? r.top : 0), yaw: yw }, t = easeIO(FSG.hz);
        v = { fx: lerp(v.fx, w.fx, t), fy: lerp(v.fy, w.fy, t), s: Math.exp(lerp(Math.log(v.s), Math.log(w.s), t)), ax: lerp(v.ax, w.ax, t), ay: lerp(v.ay, w.ay, t), yaw: lerp(v.yaw || 0, w.yaw, t) }; S.view = v; }
      const sg = pts && pts.seg, cur = ok && fusTeil === 1 && L.seg >= 0 ? L.seg : -1;
      if (fusTeil === 0 && hkF <= 0) FSG.seen.length = 0; // wieder über Kapitel 03: die Farben ziehen sich zurück
      if (cur >= 0) { FSG.seen[cur] = true; SEG.cur = cur; } FSG.cur = cur;
      for (let i = 0; i < 6 && sg; i++) { const Lg = sg[i][1] + 8, an = !!FSG.seen[i];
        SEG.r[i] = sl || paused ? (an ? Lg : 0) : clamp(SEG.r[i] + dt * (an ? Math.max(46, Lg / 2.4) : -Lg / 0.5), 0, Lg);
        SEG.a[i] = sl || paused ? (i === cur ? 1 : 0) : SEG.a[i] + ((i === cur ? 1 : 0) - SEG.a[i]) * Math.min(1, dt * 4);
        SEG.f[i * 4] = sg[i][0]; SEG.f[i * 4 + 1] = SEG.r[i]; SEG.f[i * 4 + 2] = SEG.a[i]; SEG.f[i * 4 + 3] = sg[i][1]; }
      SEG.k = [1, FSG.hh, Math.max(0, SEG.cur), 0]; SEG.y = [0, 0];
    }
    // Am Ende der Strecke blendet die eigene Bühne aus (handK); das Nervensystem bleibt bis dahin stehen
    // (im Baustein zieht sich die Lichtlinie vorher zurück – für die Übergabe an Puls; hier gibt es keine Übergabe)
    hk = smooth(U_LEN - 0.35, U_LEN - 0.05, u);
    if (TIPP) { // Übergabe an die Seite: nicht mehr am Ende der Strecke, sondern wenn das Kapitel hinausscrollt (out 0 → 1). Am Leitsatz wie bisher
      // (Satz → Linien von Kapitel 02, am Scrollweg); an jeder anderen Station scrollt die Bühne einfach hinaus, die Linien blenden danach ein.
      const o = TP.out, amSatz = !(FOLGE && FG.ort) && TP.st === TP_ST.length - 1 && S.txt > 0.98, zone = hkF > 0.5 && o <= 0.93; // am Seitenende gibt es keine Übergabe des Satzes an Kapitel 02
      hk = amSatz ? smooth(0.04, 0.3, o) : 0;
      if (zone !== TP.zone) { TP.zone = zone; if (!zone) TP.mk = 0; }
      const ziel = zone ? 1 : amSatz ? hk : o > 0.85 ? 1 : 0;
      TP.mk = zone || amSatz || sl ? ziel : TP.mk + clamp(ziel - TP.mk, -dt / 0.5, dt / 0.6);
      TP.los = amSatz ? smooth(0.2, 0.5, o) : smooth(0.3, 0.5, o);
    }
    const lineK = handover && !(HIRN && HB) ? 1 - smooth(U_LEN - 0.55, U_LEN - 0.22, u) : 1; // ins Gehirn: das Nervensystem bleibt stehen und wird übergeben
    // Fahrt am Rückenmark (K, M): Haut und Muskeln stehen als Glas im Profil, kein Röntgenblick – die Nerven wachsen mit der Lichtspitze
    const fahrt = HIRN && HB ? smooth(LEAVE[3] + 0.04, LEAVE[3] + 0.3, u) : 0;
    // Leitsatz (K, M): Auslöser kurz vor der Ankunft im Schlussbild, der Ablauf läuft über die Zeit; zurück, wenn man wieder hinauf scrollt.
    // Weiter unten (weg) löst sich der Satz in die Linien von Kapitel 02 (Hauptbühne) – die echte Schrift weicht dann den Punkten.
    if (HIRN && HB && SATZ.n) {
      const ab = TIPP ? U_END - 0.1 : KEYS[KEYS.length - 2][0] - SATZ_AB, was = S.txt, los = TIPP ? TP.los : smooth(U_LEN - 0.16, U_LEN - 0.04, u);
      if (S.txtWant < 0) { S.txtWant = u > ab ? 1 : 0; S.txt = S.txtWant; } else if (u > ab) S.txtWant = 1; else if (u < ab - 0.1) S.txtWant = 0;
      S.txt = sl ? S.txtWant : S.txtWant > S.txt ? Math.min(1, S.txt + dt / SATZ_SEK) : S.txtWant < S.txt ? Math.max(0, S.txt - dt / (SATZ_SEK * 0.55)) : S.txt;
      if (los > 0.3) S.weg = 1; else if (los < 0.12) S.weg = 0;
      if (was !== S.txt) dirty = true;
    }
    const nsK = HIRN && HB ? smooth(LEAVE[3] + 0.02, LEAVE[3] + 0.2, u) : 0; // Schlussbild „Nervensystem“
    // Gehirn-Blick (A–C): das Raumlicht tritt zurück, damit das Gehirn hell auf dunklem Grund steht; auf der Fahrt hinunter kommt es wieder
    if (HSTIL || HEIM2 || HEIM4) raum((HSTIL && HB && gl ? 1 - (1 - RAUM_H) * smooth(1.6, 3, v.s / V.ref) * (1 - fahrt) * (1 - hk) : 1) * (HEIM2 ? HS.raum : HEIM4 ? TS.raum : 1)); // Startbild 2: es ist Nacht – das Raumlicht der Seite tritt zurück, solange das Haus zu sehen ist
    // Wiegen + Atem (wie Puls), gleiche Werte für Partikel und SVG
    const rock = sl ? 0 : Math.sin(S.time * 0.25) * (HIRN ? 0.07 + 0.11 * smooth(1.6, 3, v.s / V.ref) : 0.12) * (1 - FSG.hz) * (HAUS && !GHS.aus && !FG.ort ? 0.3 : 1); S.rock = rock; // Entwurf „Haus“: die Wand hat einen langen Hebel – das Wiegen ist dort kleiner (GH_MASS rechnet damit) // Hülle: die Wirbelsäule von Kapitel 03 wiegt selbst, die Figur folgt ihr
    const sway = rock + (HIRN && HB ? (v.yaw || 0) : VAR.turn * (1 - smooth(0.02, 0.5, u))) + (HEIM2 ? HS.par : 0); S.sway = sway; // ?start=c|d: am Start leicht gedreht, dreht sich mit dem ersten Scrollen nach vorn
    const br = Math.sin(S.breath) * (1 + S.calm * 1.3), kx = 1 + br * 0.007, ky = 1 + br * 0.004, cx = kx * Math.cos(sway);
    const M = [v.s * cx, v.s * ky, v.ax - (BODY_W / 2 * cx + v.fx) * v.s, v.ay - (BODY_H / 2 * ky - v.fy) * v.s]; // Grundriss → Bildschirm
    if (TAFEL && tSpots.length) { // Leuchtpunkte: Ort im Körper → Bildschirm (wie die Zeichenfläche: Drehung um die Hochachse, leichte Aufsicht)
      const zeig = TF.in && TF.aufOk && !!(HB && gl) && u > TF_U0 - 0.06, nahAn = TF.sel >= 0 && !TF.auto && TF.k > 0.15, cs = Math.cos(sway), sn = Math.sin(sway), kTop = tKarte.classList.contains('on') && !desk ? tKarte.offsetTop : 1e9;
      let puls = TF.sel >= 0 && !TF.auto ? -1 : TF_TXT.findIndex((_, i) => !TF.seen[i] && !(TF.auto && i === TF.sel));
      tSpots.forEach((b, i) => { const O = TF_ORT[i], x = v.ax + (cs * O[0] + sn * O[2] - v.fx) * v.s, y = v.ay - (O[1] - O[2] * TILT - v.fy) * v.s;
        const an = zeig && !(nahAn && (i !== TF.sel || TF.p > 0.55)) && x > 16 && x < W - 16 && y > 70 && y < Math.min(H - 16, kTop - 18);
        if (an) b.style.transform = `translate(${fmt(x)}px,${fmt(y)}px)`;
        b.classList.toggle('on', an); b.classList.toggle('is-pulse', an && i === puls); b.classList.toggle('is-on', an && i === TF.sel); b.tabIndex = an ? 0 : -1; });
      // Auftritt: Name des Abschnitts rechts neben den Wirbelkörpern, bleibt stehen, bis die Figur dazukommt
      tAbs.forEach((e, j) => { const an = TF.lauf && tfDrin && TF.at > AUF_ABS0 + j * AUF_ABSD + 0.1 && TF.at < AUF_HALT && !!V.mark;
        if (an) { const A = AUF_ABS[j], Y = BODY_H / 2 - (A[2] + A[3]) / 2, q = V.mark(Y), Z = q[1] + 16; e.style.transform = `translate(${fmt(Math.min(W - 14 - e.offsetWidth, v.ax + (cs * q[0] + sn * Z - v.fx) * v.s + 14))}px,${fmt(v.ay - (Y - Z * TILT - v.fy) * v.s)}px)`; }
        e.classList.toggle('on', an); });
    }
    if (schein) { // Lage wie die Ringe der Areale: Mitte des Gehirns, Größe aus seiner Ausdehnung
      const k = HB && gl ? smooth(2.2, 3, v.s / V.ref) * (1 - fahrt) : 0;
      if (k > 0.01) { const cw = Math.cos(sway), sw = Math.sin(sway), c = HB.c, h = HB.h, x = v.ax + (cw * c[0] + sw * c[2] - v.fx) * v.s, y = v.ay - (c[1] - c[2] * TILT - v.fy) * v.s, rx = Math.max(h[0], h[2]) * v.s * 2, ry = h[1] * v.s * 2.2;
        const s = schein.style; s.width = `${fmt(rx * 2)}px`; s.height = `${fmt(ry * 2)}px`; s.transform = `translate(${fmt(x - rx)}px,${fmt(y - ry)}px)`; s.opacity = fmt(k); if (!scheinAn) { s.display = 'block'; scheinAn = true; }
      } else if (scheinAn) { schein.style.display = 'none'; scheinAn = false; }
    }
    const toS = (bx, by) => [M[0] * bx + M[2], M[1] * by + M[3]];
    // Partikel
    // Umschalter: die echte Figur liegt oben und blendet über „heute“ (beide deckend → echtes Überblenden); Stufe 1 ↔ 1+2 im Shader
    const mixWas = mixK, kinoWas = kinoK, mixTo = mode === 'heute' && echt ? 0 : 1, kinoTo = mode === 'kino' ? 1 : 0;
    if (mixK !== mixTo) { mixK = sl ? mixTo : mixTo > mixK ? Math.min(1, mixK + dt / 1.1) : Math.max(0, mixK - dt / 1.1); dirty = true; }
    if (kinoK !== kinoTo) { kinoK = sl ? kinoTo : kinoTo > kinoK ? Math.min(1, kinoK + dt / 1.4) : Math.max(0, kinoK - dt / 1.4); dirty = true; }
    const mixE = easeIO(mixK);
    canvas.style.opacity = hk > 0 || mixE < 1 ? fmt((1 - hk) * mixE) : '';
    if (stOld) { canvasOld.style.opacity = hk > 0 ? fmt(1 - hk) : ''; canvasOld.style.visibility = mixK < 1 ? 'visible' : 'hidden'; }
    // Zeiger weich nachführen (auch bei „angehalten“: direkte Antwort auf die Hand, keine eigene Bewegung)
    if (PT.has && (PT.k > 0.002 || PT.want)) {
      const f = 1 - Math.exp(-dt * 16);
      PT.x += (PT.tx - PT.x) * f; PT.y += (PT.ty - PT.y) * f;
      PT.k += (PT.want - PT.k) * (1 - Math.exp(-dt * (PT.want > PT.k ? 7 : 2.4)));
      if (!PT.want && PT.k < 0.002) PT.k = 0;
      dirty = true;
    }
    // Lupe (Stufe 1+2) etwas größer als die Antwort der Punkte heute
    { const [bx, by] = toBody(PT.x, PT.y, v); PTR[0] = bx - BODY_W / 2; PTR[1] = BODY_H / 2 - by; PTR[2] = Math.max(1, (desk ? 58 : 50) * (1 + 0.3 * kinoK) / v.s); PTR[3] = PT.k; }
    // Startbild 2: Ablauf über die Zeit – erst baut sich das Haus auf (bau), dann geht die Lampe an (an, mit einem kurzen Flackern); „Animation aus“ zeigt das fertige Bild
    let hausVor = null;
    if (HEIM2 && HS.st) {
      const hf = 1 - smooth(0.03, 0.3, u);
      if (HS.t < 0) HS.t = 0; else if (!paused && hf > 0.004 && !HS.fix) HS.t += dt;
      const T = paused ? 99 : HS.t, bau = clamp((T - 0.2) / 2.7), da = T > 3.05 ? 1 : 0, ziel = da * HS.ziel;
      HS.an = paused ? ziel : HS.fix ? clamp((T - 3.05) / 1.5) * HS.ziel : HS.an + clamp(ziel - HS.an, -dt / 0.45, dt / 1.5);
      const a = HS.an, licht = HS.ziel ? clamp(a < 0.16 ? a * 4.2 : a < 0.26 ? 0.672 - (a - 0.16) * 2.2 : 0.452 + (a - 0.26) * 0.7405) : a; // einmal kurz aufflackern wie eine Glühbirne, dann ruhig hell
      HS.par += ((PT.has ? clamp((PT.x - v.ax) / Math.max(320, W), -0.5, 0.5) * 0.26 * PT.k : 0) * hf - HS.par) * (paused ? 1 : 1 - Math.exp(-dt * 5));
      HS.raum = 1 - (1 - (0.34 + 0.2 * licht)) * hf; HS.fig = 1 - (1 - (0.5 + 0.5 * licht)) * hf; // Nacht: Raumlicht zurück, die Figur steht im Mondlicht leiser – mit der Lampe wird sie hell
      const vor = !paused && T < 3.05, hell = licht > 0.3;
      if (vor !== HS.vor) { HS.vor = vor; root.classList.toggle('hm-vor', vor); }
      if (hell !== HS.hell) { HS.hell = hell; root.classList.toggle('hm-hell', hell); }
      if (HS.knopf) { // Knopf über der Lampe mitführen
        const cg = Math.cos(sway), sg = Math.sin(sway), [X, Y, Z] = HAUS_LAMPE;
        const lx = Math.round(v.ax + (cg * X + sg * Z - v.fx) * v.s), ly = Math.round(v.ay - (Y - (-sg * X + cg * Z) * TILT - v.fy) * v.s);
        if (lx !== HS.lx || ly !== HS.ly) { HS.lx = lx; HS.ly = ly; HS.knopf.style.translate = `${lx}px ${ly}px`; }
      }
      if (hf > 0.004) hausVor = () => HS.st.draw({ W, H, ax: v.ax, ay: v.ay, fx: v.fx, fy: v.fy, s: v.s, sway, tilt: TILT, dpr, px: V.A.s, bau, licht, time: S.time, fade: hf });
    }
    // Startbild 3: Ablauf über die Zeit – der Therapeut tritt auf (bau), der Arm der Figur hebt sich in seine Hände (auf), dann führt er ihn
    // langsam auf und ab (k). Mit der Fahrt (hf) sinkt der Arm und der Therapeut tritt zurück. „Animation aus“ zeigt das fertige Bild.
    let thNach = null, thPose = null, szStaub = 0, glF = 0;
    if (HEIM3 && TS.st) {
      const hf = 1 - smooth(0.03, 0.3, u);
      if (TS.t < 0) TS.t = HEIM4 && TS.kurz ? 2.5 : 0; else if (!paused && hf > 0.004 && !TS.fix) TS.t += dt;
      const T = paused ? 99 : TS.t;
      if (HEIM4) {
        // Etappe 2 „Ankommen“: Nacht – Fenster und Liege zeichnen sich, die Lampe geht an, die Figur sammelt sich vor der Liege und setzt
        // sich, der Therapeut tritt dazu und nimmt ihren Arm. Rund vier Sekunden; beim nächsten Aufruf in derselben Sitzung sitzt sie schon.
        TS.heim = clamp(T / 0.5); TS.liege = clamp((T - 0.1) / 0.8);
        const a = clamp((T - 0.55) / 0.9); TS.licht = a < 0.16 ? a * 4.2 : a < 0.26 ? 0.672 - (a - 0.16) * 2.2 : 0.452 + (a - 0.26) * 0.7405; // einmal kurz aufflackern, dann ruhig hell
        TS.intro = 1 - Math.pow(1 - clamp((T - 0.45) / 1.5), 2.4);
        const si = easeIO(clamp((T - 1.55) / 1.0)); TS.steh = 1 - si; TS.sitz = si * hf; // mit der Fahrt steht sie auf (Rumpf und Kopf bleiben an ihrem Ort)
        TS.bau = clamp((T - 2.2) / 1.7); TS.auf = easeIO(clamp((T - 2.7) / 1.4)) * hf;
        TS.k = paused ? 0.62 : T > 4.3 ? 0.5 - 0.5 * Math.cos(((T - 4.3) * 2 * Math.PI) / 8) : 0;
        TS.raum = 1 - (1 - (0.5 + 0.5 * TS.licht)) * hf;
        const vor = !paused && T < 0.6, hell = paused || TS.licht > 0.5;
        if (vor !== TS.vor) { TS.vor = vor; root.classList.toggle('hm-vor', vor); }
        if (hell !== TS.hell) { TS.hell = hell; root.classList.toggle('hm-hell', hell); }
        if (!TS.kurz && T > 3 && !TS.fix) { TS.kurz = true; try { sessionStorage.setItem('hop-behandlung', '1'); } catch (e) { /* ohne Speicher läuft der Auftritt jedes Mal ganz */ } }
      } else {
        TS.bau = clamp((T - 0.7) / 2.1); TS.auf = easeIO(clamp((T - 0.9) / 1.8)) * hf;
        TS.k = paused ? 0.62 : T > 3.4 ? 0.5 - 0.5 * Math.cos(((T - 3.4) * 2 * Math.PI) / 8) : 0;
      }
      if (HEIM4) { // Hände am Kopf: über die Zeit (rund eine Sekunde), danach startet die Fahrt
        if (!paused) TS.kp += clamp(TS.kz - TS.kp, -dt / 1.05, dt / 1.05); else TS.kp = 0;
        if (TS.vl && performance.now() / 1000 >= TS.vlT) { const z = TS.vl - 1; TS.vl = 0; TS.frei = true; tpGo(z); TS.frei = false; }
      }
      const kopf = HEIM4 && !HEIM5 ? (TS.kfix >= 0 ? TS.kfix : easeIO(clamp(TS.kp))) : 0;
      // Runde 2: Wechsel zwischen zwei Bildern der Szene – beide Gestalten lösen sich in Staub, die Szene blendet kurz ab, dann sammelt sich das neue Bild
      const staub = HEIM5 && SZ.w < 1 ? (SZ.w < W_UM ? smooth(0, W_UM, SZ.w) : 1 - smooth(W_UM, 1, SZ.w)) : 0; szStaub = staub;
      // Schlussbild: Ablauf über die Zeit SZ.s – loslassen und zurücktreten, auflösen und in die Schrift fliegen, aufstehen
      let flug = null, Z;
      if (szEnd) { const e = SZ.s, auf2 = easeIO(clamp((e - 1.7) / 1.3));
        Z = posen(TS.haut, { k: 0, auf: 0, sitz: (1 - auf2) * hf, steh: auf2, los: easeIO(clamp((e - 0.4) / 1.0)) });
        flug = [clamp((e - 1.2) / 2.3), smooth(3.4, 4.2, e), clamp((EMZ.gr || 2) * 0.86, 1.5, 2.6)]; }
      else Z = liegt ? lagePosen(TS.haut, lgM, { g: easeIO(SZ.g) }) : posen(TS.haut, { k: TS.k, auf: TS.auf, sitz: TS.sitz, steh: HEIM4 ? TS.steh : 0, kopf: HAND ? easeIO(HDG.kopf) : kopf, rueck: HAND ? easeIO(HDG.rueck) : 0 });
      thPose = Z.fig;
      // Probe „glatt“: die Flächen stehen, sobald sich die Punkte gesammelt haben (Ankommen), und treten zurück, sobald sich etwas wandelt
      // (Staub zwischen zwei Bildern, Auflösen im Schlussbild) – dann übernehmen die Punkte
      const gS = KGLATT ? 1 - smooth(0, 0.4, staub) : 0, gT = gS * smooth(0.8, 1, TS.bau) * (flug ? 1 - smooth(0, 0.1, flug[0]) : 1), gF = gS * smooth(0.84, 1, still() ? 1 : TS.intro);
      glF = gF * hf * hf;
      if (HAUS && GHS.st && !FG.ort && !liegt && !szEnd && hf > 0.004) { // Entwurf „Haus“: die Linien zeichnen sich mit dem Ankommen, die Lampe der Szene beleuchtet die Wand
        if (GHS.auto && !paused && T > 4.7) { const i = Math.floor((T - 4.7) / 0.95); if (i < 4) ghZeig([2, 1, 3, 4][i], true); else { ghZeig(0, true); GHS.auto = 0; } } // einmal nach dem Ankommen: Teil und Feld leuchten der Reihe nach (02 → 05)
        if (GHS.zeig !== GHS.teil) { GHS.k = paused ? 0 : GHS.k - dt / 0.16; if (GHS.k <= 0) { GHS.k = 0; GHS.zeig = GHS.teil; } }
        if (GHS.zeig === GHS.teil && GHS.zeig) GHS.k = paused ? 1 : Math.min(1, GHS.k + dt / 0.26);
        const fadeH = hf * hf * (1 - smooth(0.5, 1, staub)), bauH = clamp((T - 0.1) / 1.5), teil = GHS.zeig, teilK = easeIO(GHS.k);
        hausVor = () => GHS.st.draw({ W, H, ax: v.ax, ay: v.ay, fx: v.fx, fy: v.fy, s: v.s, sway, tilt: tiltJ, dpr, bau: bauH, licht: TS.licht, fade: fadeH, teil, teilK, farbe: GH_FARBE[teil] });
      }
      if (hf > 0.004) { const fade = hf * hf * (1 - smooth(0.5, 1, staub)); thNach = () => TS.st.draw({ gT, gF, W, H, ax: v.ax, ay: v.ay, fx: v.fx, fy: v.fy, s: v.s, sway, tilt: tiltJ, tiltD, dpr, px: V.A.s, posen: Z, flug, bau: TS.bau * (1 - staub), fade, liege: HEIM4 ? TS.liege : 0, heim: HEIM4 && !liegt ? TS.heim : 0, licht: liegt ? 1 : TS.licht }); }
    }
    // Etappe 4 („Die Behandlung“): über der Wirbelsäule von Kapitel 03 liegt die Hand des Therapeuten am Rücken der Hülle – ohne Wahl ruhig
    // zwischen den Schulterblättern, mit jedem gewählten Abschnitt gleitet sie auf dessen Höhe. In der Nahansicht tritt sie zurück
    // (sie läge dort am Bildrand unter dem Schieber).
    if (HEIM4 && TS.st && FUS4 && FSG.hh > 0.02) {
      if (FSG.cur >= 0) TS.hSeg = FSG.cur; // zurück in der Übersicht bleibt die Hand am zuletzt gewählten Abschnitt liegen
      const ziel = BODY_H / 2 - SEG_BY[TS.hSeg];
      TS.hy = TS.hy == null || sl || paused ? ziel : TS.hy + (ziel - TS.hy) * Math.min(1, dt * 3);
      const ZH = handPosen(TS.haut, TS.hy), fade = FSG.hh * (1 - 0.72 * ((FSG.hun && FSG.hun[0]) || 0));
      thNach = () => TS.st.draw({ W, H, ax: v.ax, ay: v.ay, fx: v.fx, fy: v.fy, s: v.s, sway, tilt: TILT, dpr, px: V.A.s, posen: ZH, nurHand: 1, glatt: KGLATT, fade });
    }
    // Etappe 5 („Die Behandlung“): steht der Leitsatz, kommt das Schlussbild – der Therapeut ist einen Schritt zurückgetreten, die Hände
    // hängen; die Figur steht allein und hebt ihren Arm selbst. Über die Zeit (rund anderthalb Sekunden), nach dem Flug der Schrift.
    if (HEIM4 && TS.st && HIRN && HB && SATZ.n) {
      const amEnde = u > U_END - 0.12 && S.txt > 0.96; // S.txt: Anteil des Ablaufs (0 … 1) – die echte Schrift steht dann schon
      TS.sk = sl || paused ? (amEnde ? 1 : 0) : clamp(TS.sk + (amEnde ? dt / 1.6 : -dt / 0.45));
      if (TS.sk > 0.004) {
        if (!paused) TS.st2 += dt;
        const ZS = schlussPosen(sl || paused ? 0.62 : 0.5 - 0.5 * Math.cos((TS.st2 * 2 * Math.PI) / 8)), fade = easeIO(TS.sk);
        thNach = () => TS.st.draw({ W, H, ax: v.ax, ay: v.ay, fx: v.fx, fy: v.fy, s: v.s, sway, tilt: TILT, dpr, px: V.A.s, posen: ZS, schluss: 1, fade });
      } else TS.st2 = 0;
    }
    if (st && hk < 1 && (dirty || !paused || Math.abs(S.us - prevUs) > 1e-5 || mixWas !== mixK || kinoWas !== kinoK)) {
      if (relaxDirty) { st.upload(); if (stOld) stOld.upload(); }
      const common = { klar: FUS4 ? easeIO(FSG.hz) : null, huelle: FUS4 ? FSG.hh : 0, markAus: KGLATT ? 1 : 0, hun: FUS4 ? FSG.hun : null, seg: SEGM || TAFEL || FUS4 ? SEG.f : null, segK: SEGM || TAFEL || FUS4 ? SEG.k : null, segY: SEGM || TAFEL || FUS4 ? SEG.y : null, auf: TAFEL ? TF.auf : null, bunt: BUNT, scharf: SCHARF, lasur: +Q.get('lasur') || 1, W, H, ax: v.ax, ay: v.ay, fx: v.fx, fy: v.fy, s: v.s, sway, time: S.time, breath: S.breath, calm: S.calm, alpha: (HEIM2 && HS.st ? HS.fig : 1) * (1 - glF), dpr, sp: SP, zoom: v.s / V.ref, rel: relV, act: actV, tip: S.tip, pulse: sl ? 0 : 1, nerve: lineK, tilt: tiltJ, tiltD, scroll: S.us, ring: 0, ptr: PTR, pose: thPose, nach: thNach };
      if (cur !== welCur) { welCur = cur; if (cur >= 0) welT0 = S.time + 0.35; }
      let lampe = null;
      if (HSTIL === 10 && HB) {
        // Ziel: im Gehirn-Blick ein Stück unter der Rinde des Areals (zuletzt aktives bleibt, bis das nächste dran ist); auf der Fahrt
        // die Stelle des Rückenmarks in Bildmitte. Das Licht folgt dem Ziel über die Zeit – der Weg führt quer durch das Innere.
        const mk = pts.mark || [];
        if (!LAMPE.cum && mk.length > 1) { LAMPE.cum = [0]; for (let k = 1; k < mk.length; k++) LAMPE.cum.push(LAMPE.cum[k - 1] + Math.hypot(mk[k][0] - mk[k - 1][0], mk[k][1] - mk[k - 1][1], mk[k][2] - mk[k - 1][2])); }
        if (cur >= 0) LAMPE.ar = cur;
        const A = HB.ar[LAMPE.ar === undefined ? 0 : LAMPE.ar];
        let T = [0, 1, 2].map((k) => A.p[k] + (HB.c[k] - A.p[k]) * 0.3), sT = -99;
        if (fahrt > 0.02 && LAMPE.cum) { const y = Math.min(mk[0][1], v.fy + mk[0][2] * TILT); let k = 1; while (k < mk.length - 1 && mk[k][1] > y) k++;
          const P = mk[k - 1], B = mk[k], f = clamp((P[1] - y) / Math.max(1e-9, P[1] - B[1])); T = [0, 1, 2].map((c) => P[c] + (B[c] - P[c]) * f); sT = LAMPE.cum[k - 1] + (LAMPE.cum[k] - LAMPE.cum[k - 1]) * f; }
        if (!LAMPE.p || sl || paused) { LAMPE.p = T.slice(); LAMPE.s = sT; }
        else { const k = 1 - Math.exp(-dt * (fahrt > 0.02 ? 7 : 3.2)); for (let c = 0; c < 3; c++) LAMPE.p[c] += (T[c] - LAMPE.p[c]) * k; LAMPE.s = sT < -50 ? -99 : LAMPE.s < -50 ? Math.min(sT, 0) : LAMPE.s + (sT - LAMPE.s) * k; }
        lampe = [...LAMPE.p, 1];
      }
      let mal = null, lauf = null;
      if (HSTIL >= 13 && HB && pts.hirn) {
        // Die Farbe läuft über die Zeit: je Halt wächst der Radius der Front von der Mitte seines Areals (0,7 Gehirnradien je Sekunde),
        // beim Zurückscrollen zieht sie sich schneller zurück. Was gemalt ist, bleibt – nach vier Halten ist das Gehirn bunt.
        const R = pts.hirn.r, zoomK = v.s / V.ref;
        if (cur >= 0) MAL.hi = cur; else if (fahrt > 0.5) MAL.hi = 3; else if (zoomK < 1.3 && nsK < 0.01) { MAL.hi = -1; MAL.von = MAL.nach = -1; MAL.lr = 0; }
        for (let i = 0; i < 4; i++) { const an = i <= MAL.hi; MAL.r[i] = sl || paused ? (an ? 3 * R : 0) : clamp(MAL.r[i] + (an ? 0.7 : -2.2) * dt * R, 0, 3 * R);
          const P = HB.ar[i].p; MAL.f[i * 4] = P[0]; MAL.f[i * 4 + 1] = P[1]; MAL.f[i * 4 + 2] = P[2]; MAL.f[i * 4 + 3] = MAL.r[i]; }
        if (cur >= 0 && cur !== MAL.nach) { MAL.von = MAL.nach; MAL.nach = cur; MAL.lr = 0; MAL.lp = HB.ar[cur].p; }
        else if (MAL.nach < 0 && MAL.hi === 3) { MAL.nach = 3; MAL.lp = HB.ar[3].p; }
        MAL.lr = sl || paused ? 3 * R : Math.min(3 * R, MAL.lr + 0.7 * dt * R);
        mal = MAL.f; lauf = [MAL.von, MAL.nach, MAL.nach < 0 ? 0 : MAL.lr];
      }
      let glatt = null;
      if (HG && HIRN && HB) { const hk2 = Math.max(smooth(1.6, 3, v.s / V.ref) * (1 - fahrt), nsK) * (1 - (FUS4 ? FSG.hh * (0.45 + 0.55 * ((FSG.hun && FSG.hun[0]) || 0)) : 0)) * (1 - smooth(0, 0.45, SATZ.n ? Math.min(1, S.txt / SATZ_FLUG) : 0)); // löst sich wie die Punkte auf, wenn der Leitsatz entsteht
        if (hk2 > 0.004) glatt = () => HG.draw({ W, H, ax: v.ax, ay: v.ay, fx: v.fx, fy: v.fy, s: v.s, sway, tilt: TILT, k: hk2, area: cur >= 0 ? [...HB.ar[cur].p, HB.ar[cur].r * 0.62] : null, areaK: cur >= 0 ? S.act[cur] * smooth(1.6, 2.4, v.s / V.ref) : 0 }); }
      if (mixK > 0) st.draw({ ...common, glatt, vor: hausVor, lampe, lampeS: LAMPE.s, mal, lauf, laufP: MAL.lp, welle: sl || paused ? 99 : S.time - welT0, intro: HEIM4 && TS.st && !still() ? TS.intro * (1 - szStaub) : S.intro, spB: pts.spB || SP, kino: easeIO(kinoK), end: S.calm, stc: STC, quiet: VAR.quiet, light: VAR.light, ground: liegt ? 0 : VAR.ground, scanIn: VAR.scanIn, half: VAR.half, lens: VAR.lens, dense: VAR.dense, glass: VAR.glass, shell: VAR.shell,
        inner: VAR.cycle ? (sl ? 0.6 : (() => { const ph = (S.time % 11) / 11; return smooth(0.18, 0.4, ph) - smooth(0.68, 0.9, ph); })()) : VAR.zoomIn ? smooth(1.12, 1.6, v.s / V.ref) * (1 - fahrt) : VAR.inner,
        ...(HIRN && HB && cur >= 0 ? { solid: 1, hstil: HSTIL, kern: KERN, ns: nsK, areaI: cur, lobe: HB.ar[cur].lobe, area: [...HB.ar[cur].p, HB.ar[cur].r * 0.62], areaK: S.act[cur] * smooth(1.6, 2.4, v.s / V.ref), hirn: smooth(1.6, 3, v.s / V.ref) * (1 - fahrt), txt: SATZ.n ? Math.min(1, S.txt / SATZ_FLUG) : 0 } : HIRN && HB ? { solid: 1, hstil: HSTIL, kern: KERN, ns: nsK, area: [0, 0, 0, 1], areaK: 0, hirn: smooth(1.6, 3, v.s / V.ref) * (1 - fahrt), txt: SATZ.n ? Math.min(1, S.txt / SATZ_FLUG) : 0 } : {}) });
      if (stOld && mixK < 1) stOld.draw({ ...common, intro: 1 });
      relaxDirty = false;
    }
    dirty = false;
    // SVG: Körpergruppe (Umriss ohne WebGL + Lichtlinie) mit derselben Abbildung
    bodyG.setAttribute('transform', `matrix(${M[0]} 0 0 ${M[1]} ${M[2]} ${M[3]})`);
    { const o = lineK > 0.999 ? '' : fmt(lineK); if (o !== lastLineO) { lastLineO = o; if (o) lineG.setAttribute('opacity', o); else lineG.removeAttribute('opacity'); } }
    if (!gl) { // Punktraster ohne WebGL: gleicher Abstand auf dem Bildschirm bei jedem Zoom (sonst wachsen die Punkte mit)
      const k = Math.round(V.ref / v.s * 100) / 100;
      if (k !== dotK) { dotK = k; const w = 2.6 * k; dotPat.setAttribute('width', w); dotPat.setAttribute('height', w); dotC.setAttribute('cx', w / 2); dotC.setAttribute('cy', w / 2); dotC.setAttribute('r', 0.55 * k); }
      root.querySelector('.kf-body').setAttribute('opacity', fmt(1 - hk));
    }
    const tipKey = S.tip.toFixed(2);
    if (tipKey !== lastTipKey) {
      lastTipKey = tipKey;
      if (!gl) { // mit WebGL sind Gehirn und Nerven Partikel (gl.js, uTip)
        const a = lineTo(CORD0, Math.min(S.tip, SPLIT_H));
        lineEls[0].forEach((e) => e.setAttribute('d', a ? a.d : ''));
        [1, 2].forEach((k) => { const l = S.tip > SPLIT_H ? lineTo(LINES_H[k], S.tip) : null; lineEls[k].forEach((e) => e.setAttribute('d', l ? l.d : '')); });
        nerveEls.forEach((n) => { const o = fmt(smooth(n.ry0, n.ry1, S.tip)); if (o !== n.o) { n.o = o; n.e.setAttribute('opacity', o); } });
        brainG.setAttribute('opacity', fmt(smooth(12, 30, S.tip)));
      }
    }
    const tipPts = [], G = mixK > 0.5 ? GEO.echt : GEO.heute;
    if (S.tip > G.SPLIT) [1, 2].forEach((k) => { const l = lineTo(G.LINES[k], S.tip); if (l) tipPts.push(l.tip); });
    else { const l = lineTo(G.LINES[0], S.tip); tipPts.push(l ? l.tip : G.LINES[0][0]); }
    const full = S.tip >= SOLE - 0.3;
    tips.forEach((g, k) => {
      const p = tipPts[k];
      if (!p || full || (HIRN && u > 0.25) || (HEIM4 && TS.st && !paused && TS.t < 2.7) || liegt || szEnd || (HEIM5 && SZ.w < 1) || (HAUS && !GHS.aus && !FG.ort)) { g.setAttribute('visibility', 'hidden'); return; } // Etappe 2: der Punkt am Scheitel wartet, bis sie sitzt · Entwurf „Haus“: im Startbild pulsiert nichts am Scheitel (dort führt er nirgends hin; an der Reise am Seitenende bleibt er)
      const [x, y] = toS(p[0], p[1]);
      g.setAttribute('visibility', 'visible'); g.setAttribute('transform', `translate(${fmt(x)} ${fmt(y)})`);
    });
    // Ringe (mit Fortschritt im Halt), Stellen, Striche rechts
    const onKey = [];
    STATIONS.forEach((St, i) => {
      let [x, y] = toS(St.c[0], St.c[1]), rr = St.r * v.s;
      if (HIRN && HB) { const A = HB.ar[i], cw = Math.cos(sway), sw = Math.sin(sway); x = v.ax + (cw * A.p[0] + sw * A.p[2] - v.fx) * v.s; y = v.ay - (A.p[1] - A.p[2] * TILT - v.fy) * v.s; rr = A.r * v.s; }
      ringPx[i][0] = x; ringPx[i][1] = y; ringPx[i][2] = rr;
      const on = stOn(i, u);
      const { g, ring, halo, prog } = rings[i];
      g.setAttribute('transform', `translate(${fmt(x)} ${fmt(y)})`);
      halo.setAttribute('r', fmt(rr));
      // A: Fortschritt im Halt – der äußere Bogen füllt sich mit jedem Wischer, voll = es geht weiter
      const hp = clamp((u - ARR[i]) / (LEAVE[i] - ARR[i]));
      // Ring (legt sich in 1,2 s um die Stelle) und Fortschritt als Bogen-Pfad ab 12 Uhr im Uhrzeigersinn – keine Strichmuster:
      // bewegte Kreise mit wechselnder Strichlänge ließen in Chrome alte Bögen stehen (Neuzeichnen zu klein berechnet)
      ring.setAttribute('d', arcD(rr, easeIO(S.draw[i])));
      prog.setAttribute('d', arcD(rr, hp));
      progBtns[i].style.setProperty('--p', fmt(clamp((u - (ARR[i] - 0.5)) / (LEAVE[i] - ARR[i] + 0.5))));
      onKey.push(`${on ? 1 : 0}${S.ok[i] ? 1 : 0}${txtOn(i, u) ? 1 : 0}`);
      const b = spots[i], d = Math.max(44, rr * 2);
      b.style.transform = `translate(${fmt(x - d / 2)}px,${fmt(y - d / 2)}px)`; b.style.width = b.style.height = `${fmt(d)}px`;
      if (!gl) glows[i].forEach((g) => { const rel = Math.max(relV[i], 1 - S.rest[i]); g.hot.setAttribute('opacity', fmt((1 - rel) * (0.45 + 0.55 * S.act[i]))); g.cool.setAttribute('opacity', fmt(rel * 0.9)); });
    });
    const key = onKey.join('') + cur;
    if (key !== lastOn) {
      lastOn = key;
      STATIONS.forEach((St, i) => {
        const on = stOn(i, u);
        [rings[i].ring, rings[i].halo, rings[i].prog].forEach((e) => { e.classList.toggle('on', on); e.classList.toggle('ok', S.ok[i]); });
        arts[i].classList.toggle('on', on && (sl || txtOn(i, u)));
        spots[i].classList.toggle('on', on && !S.done[i] && !HIRN); spots[i].tabIndex = on && !S.done[i] && !HIRN ? 0 : -1;
        progBtns[i].classList.toggle('on', i === cur); progBtns[i].classList.toggle('ok', S.ok[i]);
        if (on) progBtns[i].setAttribute('aria-current', 'step'); else progBtns[i].removeAttribute('aria-current');
      });
      wire.classList.toggle('ok', cur >= 0 && S.ok[cur]);
    }
    // B: Pille „Weiter“ – nach ~3 s Stillstand in einer Station (nach dem Lösen schon nach ~1,2 s)
    if (nextBtn) {
      const show = cur >= 0 && u > ARR[cur] - 0.05 && S.idle > 3;
      nextBtn.classList.toggle('on', show);
      // Handy: unter dem Ring, höchstens bis kurz über den Text; ohne Fahrt (ganze Figur) direkt über dem Text
      if (!desk && cur >= 0) { const tTop = (topMode ? TXT.txt : arts[cur].offsetTop || H) - 58, top = sl || HIRN ? tTop : Math.min(ringPx[cur][1] + ringPx[cur][2] + 14, tTop); nextBtn.style.top = `${fmt(Math.max(80, top))}px`; } else nextBtn.style.top = '';
    }
    // Verbindungslinie (PC): vom Ring zur Eck-Klammer des Textes
    if (desk && cur >= 0) {
      const k = $('.kicker', arts[cur]).getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const tx = k.left - sr.left - 30, ty = k.top - sr.top + k.height / 2;
      const [x, y, rr] = ringPx[cur], dx = tx - x, dy = ty - y, dl = Math.hypot(dx, dy) || 1;
      const sx = x + dx / dl * (rr + 10), sy = y + dy / dl * (rr + 10);
      const vis = dl > rr + 40 ? smooth(ARR[cur] - 0.15, ARR[cur] + 0.05, u) * (1 - smooth(LEAVE[cur] - 0.05, LEAVE[cur] + 0.1, u)) : 0;
      wire.setAttribute('x1', fmt(sx)); wire.setAttribute('y1', fmt(sy)); wire.setAttribute('x2', fmt(tx)); wire.setAttribute('y2', fmt(ty));
      wire.setAttribute('opacity', fmt(sl ? (vis > 0.5 ? 1 : 0) : vis));
    } else wire.setAttribute('opacity', '0');
    // Verlauf hinter dem Text (Handy): nur während der Stationen – Start und Schluss zeigen die ganze Figur über dem Text
    shade.classList.toggle('on', !sl && ((u > ARR[0] - ON_VOR && u < LEAVE[3] + 0.3) || sgCur >= 0));
    // Start- und Schlusstext
    const heroA = (sl ? (u < 0.15 ? 1 : 0) : 1 - smooth(0.03, 0.22, u)) * (HEIM5 ? SZ.hero : 1); // fertig ausgeblendet, bevor der Text der ersten Station kommt (ab ARR − 0,3)
    heroEl.style.opacity = fmt(heroA); heroEl.style.visibility = heroA < 0.01 ? 'hidden' : '';
    if (HEIM5 && SY_LP.length) { // Leuchtpunkte an der sitzenden Figur: nur am Startbild, sobald der Therapeut ihren Arm führt (am PC, CSS)
      const zeig = SZ.i === 0 && SZ.m === 0 && SZ.w >= 1 && heroA > 0.98 && (paused || TS.t > 4.4), cw = Math.cos(sway), sw = Math.sin(sway);
      SY_LP.forEach((L) => { const t = zeig ? `${(v.ax + (cw * L.p[0] + sw * L.p[2] - v.fx) * v.s).toFixed(1)}px ${(v.ay - (L.p[1] - L.p[2] * TILT - v.fy) * v.s).toFixed(1)}px` : '';
        if (t !== L.s) { L.s = t; L.k.style.translate = t; L.k.classList.toggle('on', !!t); } });
    }
    if (HAND && HDG.el.length) { // „Sie führen die Hand“: je Bild die Stellen am Körper, die weiterführen – Ort aus der Projektion der Bühne (wie im Shader)
      const cw = Math.cos(sway), sw = Math.sin(sway), b = BT[SZ.i], z = b.st !== undefined ? TP_ST[b.st] : null, P = [], jetzt = performance.now() / 1000;
      const xy = (p) => { const t = -sw * p[0] + cw * p[2]; return [v.ax + (cw * p[0] + sw * p[2] - v.fx) * v.s, v.ay - (p[1] - p[2] * tiltJ - t * tiltD - v.fy) * v.s]; };
      const steht = !SZ.bl && SZ.op > 0.98 && SZ.w >= 1 && TP.out < 0.4 && jetzt > TP.ut + TP.ud + 0.2 && jetzt > TP.at + TP.ad;
      if (!steht || !TS.st) { /* unterwegs: keine Punkte */ }
      else if (SZ.i === 0) { // Startbild: vier Stellen; es pulsiert das erste Thema, das noch nicht besucht wurde
        if (!(FOLGE && !FG.ort) && SZ.m === 0 && heroA > 0.98 && !HDG.art && !HDG.fest && HDG.kopf + HDG.rueck < 0.01 && (paused || sl || TS.t > 4.4) && thPose) {
          const iB = BT.findIndex((q) => q.m === 2), iN = BT.findIndex((q) => q.st !== undefined && TP_ST[q.st].g === 3), iL = BT.length - 1, war = (a, b) => { for (let q = a; q <= b; q++) if (HDG.war.has(q)) return true; return false; }, puls = [[1, iB - 1], [iB, iB + 1], [iN, iN], [iL, iL]].find((q) => !war(q[0], q[1]));
          P.push({ n: 'Gehirn', ziel: 1, art: 'kopf', p: [2, 187, 14], un: !desk, li: desk }, { n: 'Rücken', ziel: iB, art: 'rueck', p: [0, 62, 27] },
            { n: 'Nerven', ziel: iN, art: 'arm', p: stellePunkt([-(GEL.E[0] - 3), GEL.E[1] + 24, GEL.E[2] + 12], thPose), li: true }, { n: 'Leitsatz', ziel: iL, art: 'herz', p: [-11, 126, 24] });
          P.forEach((q) => { q.puls = !!puls && q.ziel === puls[0]; });
        }
      } else if (b.m === 1 || b.m === 2) { // Rückenlage, Bauchlage: nur wenn das Bild wartet (rückwärts erreicht, Animation aus) – sonst geht es von selbst weiter
        if (HDG.vor && SZ.m === b.m && thPose) P.push(b.m === 1 ? { n: 'Gehirn', ziel: SZ.i + 1, p: stellePunkt([0, 184, 16], thPose), puls: true } : { n: 'Wirbelsäule', ziel: SZ.i + 1, p: stellePunkt([0, 44, rueckenZ(TS.haut, 44)], thPose), puls: true, un: true });
      } else if (z && z.g === 1 && HB) { // Gehirn: das nächste Areal; nach dem letzten der Weg hinunter zum Rücken (am Hirnstamm)
        const A = HB.ar[z.k + 1];
        P.push(A ? { n: A.name.split(' ')[0], ziel: SZ.i + 1, p: A.p, puls: true, aus: true } : { n: 'Rücken', ziel: SZ.i + 1, p: [HB.c[0], HB.c[1] - HB.h[1] * 1.28, HB.c[2] - HB.h[2] * 0.25], puls: true });
      } else if (z && z.g === 2) { // Wirbelsäule zum Antippen: ein ruhiger Punkt an den Nerven des Arms – hier pulsiert schon der Regler.
        // In der Nahansicht (und bei „Animation aus“) gehört das Bild den Wirbeln: der Punkt steht dann rechts in der Zeile der Leiste
        const nah = FSG.hun ? FSG.hun[0] : 0;
        if (FSG.hz > 0.98 && nah < 0.05) P.push({ n: 'Nerven', ziel: SZ.i + 1, p: [-(GEL.E[0] + 2), GEL.E[1] + 6, GEL.E[2]], zeig: true, li: true });
        else if (FSG.hz > 0.98 && nah > 0.95 && tpJetzt) {
          if (HDG.ak !== `${W}|${H}`) { HDG.ak = `${W}|${H}`; const a = tpJetzt.getBoundingClientRect(), r = root.getBoundingClientRect(); HDG.anker = [a.right - r.left - 6, a.top + a.height / 2 - r.top]; }
          P.push({ n: 'Nerven', ziel: SZ.i + 1, px: HDG.anker, zeig: true, li: true }); }
      } else if (z && z.g === 3) P.push({ n: 'Leitsatz', ziel: SZ.i + 1, p: [-11, 126, 24], puls: true });
      HDG.el.forEach((L, k) => { const q = P[k]; let t = '';
        if (q) { const c = q.px || xy(q.p); t = `${c[0].toFixed(1)}px ${c[1].toFixed(1)}px`;
          if (q.n !== L.n) { L.n = q.n; L.sp.textContent = q.n; L.k.setAttribute('aria-label', q.n === 'Leitsatz' ? 'Weiter zum Leitsatz' : `Weiter: ${q.n}`); L.b = 0; }
          if (!L.b) { if (!L.s) { L.k.style.translate = t; L.k.classList.add('on'); } L.b = L.sp.offsetWidth; }
          L.ziel = q.ziel; L.art = q.art || '';
          if (!!q.puls !== L.puls) { L.puls = !!q.puls; L.k.classList.toggle('is-puls', L.puls); }
          const zeig = !!(q.puls || q.zeig); if (zeig !== L.zeig) { L.zeig = zeig; L.k.classList.toggle('is-zeig', zeig); }
          // Schild rechts vom Punkt; links, wenn es rechts nicht passt, so verlangt ist oder (Gehirn) der Punkt links der Bildmitte sitzt und links Platz ist
          const passtR = c[0] + 26 + L.b <= W - 8, passtL = c[0] - 26 - L.b >= 8, li = q.li ? passtL || !passtR : q.aus && c[0] < v.ax ? passtL : !passtR;
          if (li !== L.li) { L.li = li; L.k.classList.toggle('li', li); }
          if (!!q.un !== L.un) { L.un = !!q.un; L.k.classList.toggle('un', L.un); }
          const ub = !!q.aus && !passtL && c[0] < v.ax; if (ub !== L.ub) { L.ub = ub; L.k.classList.toggle('ub', ub); } }
        if (t !== L.s) { L.s = t; if (t) L.k.style.translate = t; L.k.classList.toggle('on', !!t); } });
    }
    if (HEIM && HM.los && heroA !== HM.k) { HM.k = heroA; const v = heroA < 0.01 ? 'hidden' : ''; if (HM.svg) { HM.svg.style.opacity = fmt(heroA); HM.svg.style.visibility = v; } HM.los.style.opacity = fmt(heroA); HM.los.style.visibility = v; if (HS.knopf) HS.knopf.style.visibility = v; }
    if (HEIM5) { // Schlussbild: der Leitsatz steht im Platz des Starttexts; „nicht ich.“ kommt erst, wenn die Punkte des Therapeuten es geschrieben haben
      const an = szEnd && SZ.op > 0.5 && SZ.s > 0.15, o = an ? fmt(smooth(3.3, 4.1, SZ.s)) : '';
      if (an !== SZ.endAn) { SZ.endAn = an; endEl.classList.toggle('on', an); if (!an && endH2) endH2.style.opacity = ''; }
      if (an && endH2) endH2.style.opacity = fmt(smooth(0.15, 1.1, SZ.s));
      if (endEm && o !== SZ.emO) { SZ.emO = o; endEm.style.opacity = o; }
    }
    if (HEIM5 && szEnd) { /* oben gesetzt */ }
    else if (HIRN && HB && SATZ.n) { // erst schreiben die Punkte den Satz, dann legt sich die echte Schrift darüber; Unterzeile und Knöpfe folgen
      endH2.style.opacity = fmt(smooth(SATZ_FLUG + 0.02, 1, S.txt));
      endEl.classList.toggle('on', S.txt > SATZ_FLUG + 0.02 && !S.weg);
    } else { if (HIRN && endH2 && endH2.style.opacity) endH2.style.opacity = ''; endEl.classList.toggle('on', u > (HIRN ? KEYS[KEYS.length - 2][0] - 0.14 : U_END - 0.3)); }
  }
  addEventListener('resize', () => { H = 0; });

  return {
    update,
    setStyle, style: () => mode, echt: () => echt,
    onReady: (f) => (ready ? f() : readyFns.push(f)), // Bühne steht (Daten geladen oder Rückfall) – Puls füllt dann Form 0
    cloud: () => (st ? { pts, sp: SP, tilt: TILT } : null), // für Form 0 der Hauptbühne (Puls): dieselben Punkte, derselbe Abstand
    pointer: () => PT, // Zeiger (Bildpunkte der Bühne, Stärke k) – Puls führt damit seine eigenen Bühnen
    thKopf: (k) => { TS.kfix = k; dirty = true; }, // nur zum Prüfen: Hände am Kopf festhalten (0 … 1; < 0 = läuft wieder)
    takt: (i, sofort, halt) => { if (HEIM5) { btGo(i, sofort); if (halt) SZ.rueck = true; } }, szene: () => (HEIM5 ? { i: SZ.i, m: SZ.m, zm: SZ.zm, w: +SZ.w.toFixed(2), g: +SZ.g.toFixed(2), op: +SZ.op.toFixed(2), n: BT.length } : null), // Runde 2: Takt anfahren (halt: bleibt stehen) · Zustand der Szenen
    hand: () => (HAND ? { art: HDG.art, kopf: +HDG.kopf.toFixed(2), rueck: +HDG.rueck.toFixed(2), vor: HDG.vor, hz: +FSG.hz.toFixed(2), nah: FSG.hun ? +FSG.hun[0].toFixed(2) : null, war: [...HDG.war], p: HDG.el.filter((L) => L.s).map((L) => [L.n, L.ziel, L.puls, L.s]) } : null), handGeh: (z, a) => handGeh(z, a), // nur zum Prüfen: Zustand der Bedienung „Sie führen die Hand“
    thZeit: (t) => { TS.t = Math.max(0, t); TS.fix = t >= 0; dirty = true; }, // nur zum Prüfen: Zeit des Startbilds 3 festhalten (t < 0 = läuft weiter)
    hausZeit: (t) => { HS.t = Math.max(0, t); HS.fix = t >= 0; dirty = true; }, // nur zum Prüfen: Zeit des Startbilds 2 festhalten (t < 0 = läuft weiter)
    state: () => ({ th: HEIM3 ? { t: +TS.t.toFixed(2), k: +TS.k.toFixed(2), auf: +TS.auf.toFixed(2), bau: +TS.bau.toFixed(2), n: TS.st ? TS.st.count : 0, hy: TS.hy == null ? null : +TS.hy.toFixed(1), hh: +FSG.hh.toFixed(2), sk: +TS.sk.toFixed(2) } : null, haus: HEIM2 ? { t: +HS.t.toFixed(2), an: +HS.an.toFixed(2), ziel: HS.ziel, n: HS.st ? HS.st.count : 0 } : null, stil: mode, mix: +mixK.toFixed(2), kino: +kinoK.toFixed(2), echt, buildMs, sp: +SP.toFixed(2), ptr: +PT.k.toFixed(2), u: +S.u.toFixed(3), us: +S.us.toFixed(3), tip: +S.tip.toFixed(1), cur: S.cur, idle: +S.idle.toFixed(1), act: S.act.map((x) => +x.toFixed(2)), auto: S.auto.map((x) => +x.toFixed(2)), sol: S.sol.map((x) => +x.toFixed(2)), rest: S.rest.map((x) => +x.toFixed(2)), done: S.done.slice(), gl: !!st, n: pts.count, still: still(), handK: +hk.toFixed(2), txt: +S.txt.toFixed(2), satz: SATZ.n, view: S.view && { s: +S.view.s.toFixed(2), ax: Math.round(S.view.ax), ay: Math.round(S.view.ay) } }),
    go: (u) => (TIPP ? tpGo(TP_ST.reduce((b, z, i) => (Math.abs(z.u - u) < Math.abs(TP_ST[b].u - u) ? i : b), 0), true) : scrollTo(trackTop() + yVonU(u), false)),
    hausTeil: (n) => ghZeig(n | 0), haus: () => (HAUS ? { da: !!GHS.st && !GHS.aus, teil: GHS.teil, zeig: GHS.zeig, k: GHS.k, auto: GHS.auto, t: TS.t } : null), // Entwurf „Haus“: ein Teil leuchtet (1 Dach · 2 Fenster · 3 Tür · 4 Figur, 0 = keiner) · Stand
    folge: () => (FOLGE ? { ort: FG.ort, blende: !!FG.blT } : null), folgeGeh: (ort, fn, sofort) => fgGeh(ort, fn, sofort), // Vorschau „Neue Reihenfolge“: Platz des Kapitels (0 oben, 1 am Seitenende) · Sprung dorthin
    station: (i, sofort) => { if (HEIM5 && BT.length) { const k = BT.findIndex((q) => q.st === (i < 0 ? TP_SP : i)); if (k >= 0) { if (k !== SZ.i) btGo(k, sofort); return; } } if (TIPP) tpGo(i < 0 ? TP_SP : i, sofort); }, tipp: () => (TIPP ? { st: TP.st, a: +TP.a.toFixed(3), out: +TP.out.toFixed(2), mk: +TP.mk.toFixed(2), n: TP_ST.length } : null), // Probe „Tippen“: Station anfahren (−1 = Wirbelsäule) · Zustand
    tafel: () => TF, // Prüfhilfe: Zustand der Tafel (Auftritt, Kamerafahrt)
    ring: (i) => ringPx[i].map((x) => Math.round(x)),
    plan: () => ({ hirn: HIRN, arr: ARR.slice(), leave: LEAVE.slice(), end: U_END }), // für den Prüfstand: Halte je Fassung
    relax: () => relaxCv.toDataURL(), // Zeichenfläche „Entspannung“ als Bild (Prüfen)
    // Übergabe an Puls
    fitE: () => (V.E ? { ...V.E, ay: V.E.ay + stageTop, W, H } : null), // Schlussbild; wandert mit, wenn die Bühne am Ende wegscrollt
    handK: () => (TIPP ? TP.mk : Math.max(hk, hkF)), fus: () => (!FUS ? null : TIPP && TP.out > 0.93 ? { teil: 2, zu: 0, nah: false } : { teil: fusTeil, zu: hkF, nah: fusNah }), // Fusion: teil 0 vor, 1 in, 2 nach Kapitel 03 · zu = so weit ist die Bühne ausgeblendet · nah = Kapitel 03 kommt gleich
    // K, M: Form 0 der Hauptbühne ist der Leitsatz – er steht still (kein Wiegen, kein Atem), sonst läge er nicht auf der echten Schrift
    sway: () => (SATZ.n ? 0 : S.sway), breath: () => (SATZ.n ? 0 : S.breath), calm: () => S.calm,
    satz: () => (SATZ.n ? SATZ : null), onSatz: (f) => { satzFns.push(f); if (SATZ.n) f(); }, // Punkte des Leitsatzes (Bildpunkte der Bühne, Art) + Blick E, neu nach jedem Vermessen
    los: () => (HIRN && HB && SATZ.n ? (TIPP ? TP.los : smooth(U_LEN - 0.16, U_LEN - 0.04, S.us)) : -1), // Auslöser für den Formwechsel Satz → Linien (statt der Lage von Kapitel 02)
    gl: () => !!st,
  };
}
