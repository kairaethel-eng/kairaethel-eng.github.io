// node wo-test.cjs <labor> – Entwurf ?haus=1, Etappe 4 „Wo zwickt es?“: Tafel, sechs Stellen, Karte, Blätter (Handy mit Berührung, PC mit Maus/Tastatur).
// Die Zuordnung unten muss zu WO_TH in src/test-4/main.js passen.
// Geprüft wird auch, dass die Figur den Grafikchip nur während der Bedienung belegt und dafür immer dieselbe Zeichenfläche nutzt (wo.js).
// Läufe: handy · pc · ohne (kein Grafikchip für den Baustein: Schilder als Zeile) · ersatz (der Chip kommt nach dem Wecken nicht zurück:
// einmal eine neue Fläche, die belegt bleibt) · fest (kein Chromium-Browser, hier: Kennung von Safari am iPhone – die Fläche bleibt von Anfang
// an belegt) · starr (der Browser kann den Chip nicht abgeben: ebenso)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2]; const port = 8800 + Math.floor(Math.random() * 90);
const srv = http.createServer((rq, r) => { let f = path.join(root, decodeURIComponent(rq.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); r.end(d); } }); }).listen(port);
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FEHLT') + ' ' + t + (x !== undefined ? ' → ' + JSON.stringify(x) : '')); };
const SOLL = [['Kiefer', 'Kiefer', ['CMD-Therapie', 'Atlas-Axis-Therapie']], ['Nacken', 'Nacken und Kopf', ['Atlas-Axis-Therapie', 'Manuelle Therapie']], ['Schulter', 'Schulter', ['Manuelle Therapie', 'Stoßwellen-Therapie', 'Krankengymnastik']],
  ['Rücken', 'Rücken', ['Manuelle Therapie', 'Traktion im Schlingentisch', 'Lojer Manuthera']], ['Knie', 'Knie', ['Krankengymnastik', 'Sport-Physiotherapie', 'Manuelle Therapie']], ['Fuß', 'Fuß und Ferse', ['Stoßwellen-Therapie', 'Sport-Physiotherapie', 'Krankengymnastik']]];
// Zustand des Bausteins, wie ihn ein Besucher sieht
const Z = () => { const w = document.querySelector('#wo'), b = w.querySelector('.wo-buehne'), k = w.querySelector('.wo-karte'), br = b.getBoundingClientRect(), kr = k.getBoundingClientRect();
  const s = [...w.querySelectorAll('.wo-s')].map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), p: e.getAttribute('aria-pressed'), x: Math.round(r.left - br.left), y: Math.round(r.top - br.top), w: Math.round(r.width), h: Math.round(r.height), sichtbar: getComputedStyle(e).visibility !== 'hidden' }; });
  return { nah: window.__wo.nah, cls: w.className.replace('wrap wo', '').trim(), h: w.offsetHeight, bw: Math.round(br.width), bh: Math.round(br.height), s, karte: !k.hidden, titel: k.querySelector('.wo-titel').textContent,
    th: [...k.querySelectorAll('.wo-t')].map((e) => e.textContent.trim()), status: w.querySelector('[role=status]').textContent, kTop: Math.round(kr.top - br.top), kBottom: Math.round(kr.bottom - w.getBoundingClientRect().top),
    nebenan: kr.right <= br.left + 4 || kr.left >= br.right - 4, passt: [...document.querySelectorAll('.bk-f.bk-passt .bk-n')].map((e) => e.textContent.trim()), lead: +getComputedStyle(w.querySelector('.wo-lead')).opacity,
    fokus: document.activeElement ? (document.activeElement.className || document.activeElement.tagName).toString().slice(0, 30) + ':' + (document.activeElement.dataset ? document.activeElement.dataset.k || document.activeElement.dataset.i || '' : '') : '',
    th1: document.querySelector('#blTher').open, manu: document.querySelector('#blManu').open, sw: document.querySelector('#blSw').open, name: document.querySelector('.bl-name').textContent, ruht: window.__wo.stage ? window.__wo.stage.ruht() : null,
    linien: +getComputedStyle(w.querySelector('.wo-linien')).opacity, puls: w.querySelectorAll('.wo-g.is-puls').length }; };
const frei = (s) => { for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { const a = s[i], b = s[j]; if (a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1) return a.t + '/' + b.t; } return ''; };
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const dv of ['handy', 'pc', 'ohne', 'ersatz', 'fest', 'starr']) { console.log('=== ' + dv);
    const mob = dv !== 'pc'; const p = await b.newPage({ viewport: mob ? { width: 390, height: 692 } : { width: 1440, height: 900 }, isMobile: mob, hasTouch: mob,
      ...(dv === 'fest' ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } : {}) });
    let err = 0; p.on('pageerror', (e) => { err++; console.log('FEHLER', e.message.slice(0, 300)); }); p.on('console', (m) => { if (m.type() === 'error') { err++; console.log('KONSOLE', m.text().slice(0, 200)); } });
    // zählt die Zeichenflächen mit Grafikchip, die der Baustein anlegt (neu), und wie oft er den Chip abgibt (frei) und wiederbekommt (wieder).
    // „ohne“: die Fläche des Bausteins bekommt keinen Grafikchip · „ersatz“: das Wecken bleibt ohne Wirkung · „fest“: gibt sich als Safari aus ·
    // „starr“: abgeben geht nicht
    await p.addInitScript((art) => { window.__woGl = { neu: 0, frei: 0, wieder: 0 }; const g = HTMLCanvasElement.prototype.getContext;
      if (art === 'fest') Object.defineProperty(Navigator.prototype, 'userAgentData', { get: () => undefined, configurable: true });
      HTMLCanvasElement.prototype.getContext = function (t, ...a) { const mein = this.classList.contains('wo-gl'); if (mein && art === 'ohne') return null; const c = g.call(this, t, ...a);
        if (c && mein && /webgl/.test(t) && !this.__gez) { this.__gez = 1; window.__woGl.neu++; this.addEventListener('webglcontextlost', () => { window.__woGl.frei++; }); this.addEventListener('webglcontextrestored', () => { window.__woGl.wieder++; });
          if (art === 'ersatz' || art === 'starr') { const ge = c.getExtension.bind(c); c.getExtension = (n) => { if (n !== 'WEBGL_lose_context') return ge(n); if (art === 'starr') return null; const x = ge(n); if (x && !x.__taub) { x.__taub = 1; x.restoreContext = () => {}; } return x; }; } }
        return c; }; }, dv);
    await p.goto(`http://localhost:${port}/live/index.html?haus=1&gl=1`); await p.waitForTimeout(7000);
    const hin = async () => { await p.evaluate(() => { const e = document.querySelector('#wo'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 128); }); await p.waitForTimeout(600); };
    const tip = async (sel) => { const h = await p.$(sel); await hin(); if (mob) await h.tap(); else await h.click(); await p.waitForTimeout(1700); };
    await hin(); await p.waitForFunction(() => window.__wo && (window.__wo.stage || window.__wo.wo.classList.contains('wo-ohne')), null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(2500);
    let z = await p.evaluate(Z); const bau = await p.evaluate(() => ({ vorHaus: document.querySelector('#wo').nextElementSibling === document.querySelector('#lhRoot'), inDach: !!document.querySelector('#dach > #wo'), platzhalter: document.querySelector('#wo').getAttribute('data-platzhalter'), h2: document.querySelector('#woT').textContent }));
    ok(bau.vorHaus && bau.inDach && bau.platzhalter === 'zuordnung' && bau.h2 === 'Wo zwickt es?', 'Aufbau: steht in Kapitel 03 vor dem Haus, als Platzhalter markiert', bau);
    ok(z.s.length === 6 && z.s.every((s, i) => s.t === SOLL[i][0] && s.p === 'false' && s.sichtbar) && !z.karte && z.nah === -1, 'sechs Schilder, keine Karte', z.s.map((s) => s.t));
    if (dv === 'ohne') {
      ok(/wo-ohne/.test(z.cls) && !frei(z.s) && z.s.every((s) => s.x >= 0 && s.x + s.w <= z.bw + 1), 'ohne Zeichenfläche: Schilder als Zeile, nichts überlappt', { cls: z.cls, bh: z.bh });
      await tip('.wo-s[data-k="3"]'); z = await p.evaluate(Z); ok(z.nah === 3 && z.karte && z.titel === 'Rücken' && JSON.stringify(z.th) === JSON.stringify(SOLL[3][2]) && z.lead === 1, 'Schild öffnet die Karte', { titel: z.titel, th: z.th });
      await tip('.wo-t[data-i]'); z = await p.evaluate(Z); ok(z.th1 && z.name === 'Manuelle Therapie', 'Feld der Karte öffnet das Blatt', z.name); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
      await tip('.wo-x'); z = await p.evaluate(Z); ok(z.nah === -1 && !z.karte, 'Kreuz: zurück', z.nah);
      console.log(dv, 'fehler:', err); bad += err; await p.close(); continue; }
    // Zustand der beiden Zeichenflächen: wach/lage (wo.js), stehend = Füllung des stehenden Bilds, bild/glSicht = was sichtbar ist, verloren = der
    // Browser führt die Fläche als abgegeben, summe = Prüfsumme des stehenden Bilds
    const S = () => { const c = document.querySelector('.wo-gl'), g = c ? c.getContext('webgl2') : null, b = document.querySelector('.wo-cv'); let summe = 0;
      if (b.width && b.height) { const d = b.getContext('2d').getImageData(0, 0, b.width, b.height).data; for (let j = 0; j < d.length; j += 97) summe = (summe * 31 + d[j]) >>> 0; }
      return { wach: window.__wo.stage.wach(), lage: window.__wo.stage.lage(), stehend: window.__wo.stage.stehend(), bild: getComputedStyle(b).visibility, glSicht: c ? getComputedStyle(c).visibility : null, verloren: g ? g.isContextLost() : null,
        gl: document.querySelectorAll('.wo-gl').length, summe, z: { ...window.__woGl } }; };
    const ruhig = (q) => !q.wach && q.lage === 'ruht' && q.verloren === true && q.stehend > 0.04 && q.bild === 'visible' && q.glSicht === 'hidden' && q.gl === 1 && q.z.neu === 1;
    const bedient = (q) => q.wach && q.lage === 'wach' && q.verloren === false && q.bild === 'hidden' && q.glSicht === 'visible' && q.gl === 1 && q.z.neu === 1;
    let sz;
    if (dv === 'ersatz') {
      sz = await p.evaluate(S); ok(ruhig(sz), 'Ersatz: in Ruhe wie sonst', sz);
      await tip('.wo-s[data-k="3"]'); await p.waitForTimeout(1600); z = await p.evaluate(Z); sz = await p.evaluate(S); const px = await p.evaluate(() => window.__wo.stage.pixel());
      ok(z.nah === 3 && z.karte && z.ruht && sz.wach && sz.lage === 'wach dauernd' && sz.z.neu === 2 && sz.gl === 1 && sz.verloren === false && sz.glSicht === 'visible' && px && px.leuchtet > 0.02, 'Ersatz: der Chip kommt nicht zurück → eine neue Fläche, die Fahrt läuft', { sz, px });
      await p.waitForTimeout(6800); sz = await p.evaluate(S); ok(sz.wach && sz.z.neu === 2, 'Ersatz: die neue Fläche bleibt belegt (kein Abgeben mehr)', sz);
      await tip('.wo-t[data-i]'); z = await p.evaluate(Z); sz = await p.evaluate(S); ok(z.th1 && sz.wach, 'Ersatz: Blatt öffnet, Fläche bleibt', { blatt: z.th1, lage: sz.lage }); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
      for (const k of [0, 4, 1]) await tip(`.wo-s[data-k="${k}"]`);
      await p.evaluate(() => window.scrollTo(0, scrollY + innerHeight * 2.2)); await p.waitForTimeout(700); await hin(); await tip('.wo-s[data-k="5"]'); z = await p.evaluate(Z); sz = await p.evaluate(S); const px5 = await p.evaluate(() => window.__wo.stage.pixel());
      ok(z.nah === 5 && z.titel === 'Fuß und Ferse' && sz.z.neu === 2 && sz.gl === 1 && px5 && px5.leuchtet > 0.02, 'Ersatz: weitere Stellen, weg und zurück – es bleibt bei zwei Flächen', { neu: sz.z.neu, px5 });
      console.log(dv, 'fehler:', err); bad += err; await p.close(); continue; }
    if (dv === 'fest' || dv === 'starr') {
      if (dv === 'fest') { const ua = await p.evaluate(() => ({ uad: !!navigator.userAgentData, ua: navigator.userAgent.slice(0, 40) })); ok(!ua.uad && /iPhone/.test(ua.ua), 'fest: gibt sich als Safari am iPhone aus', ua); }
      sz = await p.evaluate(S); ok(sz.wach && sz.lage === 'wach dauernd' && sz.verloren === false && sz.glSicht === 'visible' && sz.z.neu === 1 && /is-da/.test(z.cls) && /is-ruh/.test(z.cls), dv + ': die Fläche bleibt von Anfang an belegt und zeigt die Tafel', { sz, cls: z.cls });
      await tip('.wo-s[data-k="0"]'); z = await p.evaluate(Z); const px = await p.evaluate(() => window.__wo.stage.pixel()); ok(z.nah === 0 && z.karte && z.ruht && px && px.leuchtet > 0.02, dv + ': Stelle wählen', px);
      await tip('.wo-t[data-i]'); z = await p.evaluate(Z); ok(z.th1, dv + ': Blatt öffnet', z.name); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
      await p.waitForTimeout(6600); await tip('.wo-x'); z = await p.evaluate(Z); sz = await p.evaluate(S); ok(z.nah === -1 && sz.wach && sz.z.neu === 1 && sz.z.frei === 0, dv + ': nach der Ruhezeit zurück zur Tafel, nie abgegeben', sz);
      console.log(dv, 'fehler:', err); bad += err; await p.close(); continue; }
    sz = await p.evaluate(S); ok(ruhig(sz), 'in Ruhe: stehendes Bild, Grafikchip abgegeben', sz);
    const h0 = z.h, px0 = await p.evaluate(() => window.__wo.stage.pixel());
    ok(/is-da/.test(z.cls) && /is-ruh/.test(z.cls) && z.linien > 0.9 && z.puls === 1 && px0.voll > 0.04 && px0.leuchtet === 0, 'Tafel: Figur gezeichnet, Linien sichtbar, ein Punkt pulsiert', { cls: z.cls, px: px0 });
    const mitte = z.bw / 2; ok(!frei(z.s) && z.s.every((s) => s.x >= -1 && s.x + s.w <= z.bw + 1 && s.y >= -1 && s.y + s.h <= z.bh + 1) && [0, 2, 4].every((i) => z.s[i].x + z.s[i].w < mitte) && [1, 3, 5].every((i) => z.s[i].x > mitte) && z.s.every((s) => s.h >= 44),
      'Tafel: Schilder links und rechts der Figur, in der Bühne, ohne Überlappung, Tippfläche 44', z.s.map((s) => [s.t, s.x, s.y, s.w, s.h]));
    // Schild „Rücken“
    await tip('.wo-s[data-k="3"]'); z = await p.evaluate(Z); const px3 = await p.evaluate(() => window.__wo.stage.pixel());
    ok(z.nah === 3 && /is-nah/.test(z.cls) && z.s.every((s, i) => s.p === String(i === 3)) && z.karte && z.titel === SOLL[3][1] && JSON.stringify(z.th) === JSON.stringify(SOLL[3][2]) && /Rücken\. Häufig in Frage kommen: Manuelle Therapie/.test(z.status), 'Schild „Rücken“: Karte mit den drei Therapien', { titel: z.titel, th: z.th, status: z.status });
    ok(z.ruht && px3.leuchtet > 0.02 && px3.voll > 0.04 && z.linien < 0.05 && z.puls === 0, 'naher Blick steht, die Stelle leuchtet, Linien aus', px3);
    ok(Math.abs(z.h - h0) <= 1, 'Höhe des Bausteins bleibt gleich', [h0, z.h]);
    sz = await p.evaluate(S); ok(bedient(sz), 'während der Bedienung: die Zeichenfläche mit Grafikchip zeigt das Bild', sz);
    ok(!frei(z.s) && z.s.every((s) => s.y === z.s[0].y && s.x >= -1 && s.x + s.w <= z.bw + 1) && z.s.every((s, i) => i === 0 || s.x > z.s[i - 1].x), 'Reiterzeile: eine Zeile, in der Bühne, Reihenfolge wie die Schilder', z.s.map((s) => [s.t, s.x, s.y]));
    ok(JSON.stringify(z.passt.slice().sort()) === JSON.stringify(SOLL[3][2].slice().sort()), 'die drei Felder unter dem Dach sind markiert', z.passt);
    if (mob) ok(!z.nebenan && z.kTop >= 52 + 150 && z.kTop <= z.bh && z.kBottom <= z.h + 1 && z.lead < 0.1, 'Handy: Karte liegt unten über der Bühne, darüber bleiben mindestens 150 Punkte für den Blick', { karteAb: z.kTop, buehne: z.bh, frei: z.kTop - 52, anteil: +((z.bh - z.kTop) / z.bh).toFixed(2) });
    else ok(z.nebenan && z.lead === 1, 'PC: Karte steht neben der Bühne, der Satz bleibt', { nebenan: z.nebenan });
    // Felder der Karte öffnen die Blätter, der Fokus kehrt zurück
    await tip('.wo-t[data-i]'); z = await p.evaluate(Z); ok(z.th1 && z.name === 'Manuelle Therapie' && z.nah === 3, 'Feld „Manuelle Therapie“ öffnet das Blatt', z.name);
    sz = await p.evaluate(S); ok(ruhig(sz), 'Blatt offen: Grafikchip abgegeben, das Bild der Stelle steht', sz);
    await p.keyboard.press('Escape'); await p.waitForTimeout(600); z = await p.evaluate(Z); ok(!z.th1 && /wo-t/.test(z.fokus) && z.nah === 3 && z.karte, 'Escape schließt das Blatt, Fokus am Feld, Stelle bleibt', z.fokus);
    await tip('.wo-th li:nth-child(3) .wo-t'); z = await p.evaluate(Z); ok(z.manu && !z.th1, 'Feld „Lojer Manuthera“ öffnet das große Blatt', { manu: z.manu }); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
    z = await p.evaluate(Z); ok(!z.manu && /wo-t/.test(z.fokus), 'zu, Fokus am Feld', z.fokus);
    // alle sechs Stellen: Titel und Therapien
    let alle = true; const gesehen = [];
    for (let k = 0; k < 6; k++) { await tip(`.wo-s[data-k="${k}"]`); z = await p.evaluate(Z); const px = await p.evaluate(() => window.__wo.stage.pixel());
      const gut = z.nah === k && z.titel === SOLL[k][1] && JSON.stringify(z.th) === JSON.stringify(SOLL[k][2]) && z.s[k].p === 'true' && px.leuchtet > 0.02 && px.voll > 0.04 && Math.abs(z.h - h0) <= 1; if (!gut) alle = false; gesehen.push([SOLL[k][0], z.th.length, px.voll, px.leuchtet, z.h]); }
    ok(alle, 'alle sechs Stellen: Titel, Therapien, Leuchten, Höhe', gesehen);
    // das gewählte Schild noch einmal: zurück zur Tafel
    await tip('.wo-s[data-k="5"]'); z = await p.evaluate(Z); ok(z.nah === -1 && !z.karte && z.s.every((s) => s.p === 'false') && /is-ruh/.test(z.cls) && z.passt.length === 0 && z.puls === 0 && Math.abs(z.h - h0) <= 1, 'gewähltes Schild noch einmal: zurück zur Tafel, kein Puls mehr', { nah: z.nah, cls: z.cls });
    // Punkt am Körper antippen (Knie)
    await hin(); const ort = await p.evaluate(() => { const r = document.querySelector('.wo-buehne').getBoundingClientRect(), o = window.__wo.tafel.orte[4]; return [r.left + o[0], r.top + o[1]]; });
    if (mob) await p.touchscreen.tap(ort[0], ort[1]); else await p.mouse.click(ort[0], ort[1]); await p.waitForTimeout(1700); z = await p.evaluate(Z); ok(z.nah === 4 && z.titel === 'Knie', 'Punkt am Körper (Knie) wählt die Stelle', z.titel);
    await tip('.wo-x'); z = await p.evaluate(Z); ok(z.nah === -1 && !z.karte && /wo-s.*:4$/.test(z.fokus), 'Kreuz: zurück zur Tafel, Fokus am Schild', z.fokus);
    if (!mob) { await p.focus('.wo-s[data-k="5"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(1700); z = await p.evaluate(Z); ok(z.nah === 5 && z.titel === 'Fuß und Ferse', 'Tastatur: Enter auf dem Schild', z.titel);
      await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); z = await p.evaluate(Z); const f1 = z.fokus; await p.keyboard.press('Escape'); await p.waitForTimeout(1700); z = await p.evaluate(Z); ok(z.nah === -1 && /wo-t/.test(f1) && /wo-s.*:5$/.test(z.fokus), 'Tastatur: Tab erreicht die Karte, Escape führt zurück', [f1, z.fokus]); }
    // nach sechs Sekunden ohne Griff und beim Wegscrollen gibt die Figur den Grafikchip frei
    await hin(); await p.evaluate(() => { window.__wo.zustand(2); }); await p.waitForTimeout(1700); sz = await p.evaluate(S); const w1 = sz.wach; await p.waitForTimeout(6600); sz = await p.evaluate(S);
    ok(w1 && ruhig(sz), 'sechs Sekunden ohne Griff: Grafikchip abgegeben, Bild steht', sz); const sumSchulter = sz.summe;
    await p.evaluate(() => { window.__wo.zustand(4); }); await p.waitForTimeout(300); await p.evaluate(() => window.scrollTo(0, scrollY + innerHeight * 2.2)); await p.waitForTimeout(900); sz = await p.evaluate(S);
    ok(ruhig(sz), 'weggescrollt (mitten in der Fahrt): Grafikchip sofort abgegeben', sz); await hin(); z = await p.evaluate(Z); ok(z.nah === 4 && z.karte && z.titel === 'Knie', 'zurück: die Stelle steht noch', z.titel);
    // zwei Griffe im selben Augenblick, während der Chip erst kommt: der letzte gilt
    await p.evaluate(() => { window.__wo.zustand(0); window.__wo.zustand(5); }); await p.waitForTimeout(1900); z = await p.evaluate(Z); sz = await p.evaluate(S); const pxD = await p.evaluate(() => window.__wo.stage.pixel());
    ok(z.nah === 5 && z.ruht && bedient(sz) && pxD.leuchtet > 0.02, 'zwei Griffe auf einmal aus der Ruhe: der letzte gilt, die Fahrt läuft', { nah: z.nah, px: pxD });
    // wählen und im selben Augenblick abgeben (der Chip ist noch unterwegs): das stehende Bild zeigt trotzdem die neue Stelle
    await p.waitForTimeout(6600); sz = await p.evaluate(S); const sumFuss = sz.summe;
    await p.evaluate(() => { window.__wo.zustand(2); window.__wo.stage.schlaf(); }); await p.waitForTimeout(900); z = await p.evaluate(Z); sz = await p.evaluate(S);
    ok(z.nah === 2 && ruhig(sz) && sz.summe !== sumFuss && sz.summe === sumSchulter, 'wählen und sofort abgeben: das stehende Bild zeigt die neue Stelle (gleich dem Bild nach einer ganzen Fahrt)', { summe: sz.summe, schulter: sumSchulter, fuss: sumFuss, lage: sz.lage });
    // der Browser nimmt der wachen Fläche den Grafikchip (hier: von außen abgegeben): Bild bleibt, der nächste Griff geht wieder
    await tip('.wo-s[data-k="3"]'); sz = await p.evaluate(S); const vorher = bedient(sz);
    await p.evaluate(() => { document.querySelector('.wo-gl').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); }); await p.waitForTimeout(900); z = await p.evaluate(Z); sz = await p.evaluate(S);
    ok(vorher && z.nah === 3 && ruhig(sz), 'Grafikchip von außen genommen: stehendes Bild der Stelle, Fläche abgegeben', sz);
    await tip('.wo-s[data-k="1"]'); z = await p.evaluate(Z); sz = await p.evaluate(S); const pxN = await p.evaluate(() => window.__wo.stage.pixel()); ok(z.nah === 1 && z.ruht && bedient(sz) && pxN.leuchtet > 0.02, 'danach: der nächste Griff holt den Chip wieder', { lage: sz.lage, px: pxN });
    await p.evaluate(() => { window.__wo.zustand(-1); }); await p.waitForTimeout(1700);
    // „Animation anhalten“: Wechsel ohne Fahrt
    await p.evaluate(() => document.querySelector('#motionBtn').click()); await p.waitForTimeout(300); const sofort = await p.evaluate(() => { window.__wo.zustand(1); return window.__wo.stage.ruht(); }); await p.waitForTimeout(400);
    z = await p.evaluate(Z); ok(sofort && z.nah === 1 && z.karte, 'angehalten: der Blick wechselt ohne Fahrt', sofort); await p.evaluate(() => { window.__wo.zustand(-1); document.querySelector('#motionBtn').click(); }); await p.waitForTimeout(400);
    sz = await p.evaluate(S); ok(sz.z.neu === 1 && sz.gl === 1 && sz.z.wieder >= 5 && sz.z.frei >= sz.z.wieder, 'über den ganzen Lauf: eine einzige Zeichenfläche mit Grafikchip, viele Male abgegeben und geweckt', sz.z);
    // Druck: der Baustein ist Bedienung und entfällt, die Liste der Therapien trägt den Inhalt
    await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(300);
    const dr = await p.evaluate(() => { const w = document.querySelector('#wo'), l = [...document.querySelectorAll('#dach .cards .card, #dach .card')].filter((c) => c.offsetHeight > 0).length; return { wo: getComputedStyle(w).display, h: w.offsetHeight, karten: l }; });
    ok(dr.wo === 'none' && dr.h === 0, 'Druck: der Baustein entfällt', dr); await p.emulateMedia({ media: 'screen' });
    console.log(dv, 'fehler:', err); bad += err; await p.close(); }
  console.log('gesamt offen:', bad); await b.close(); srv.close(); process.exit(bad ? 1 : 0); })();
