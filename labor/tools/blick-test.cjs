// node blick-test.cjs <labor> – Entwurf ?haus=1, Etappe 2: Felder und Blätter in Kapitel 03 (Handy mit Berührung, PC mit Maus/Tastatur)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2]; const port = 8900 + Math.floor(Math.random() * 90);
const srv = http.createServer((rq, r) => { let f = path.join(root, decodeURIComponent(rq.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' }); r.end(d); } }); }).listen(port);
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FEHLT') + ' ' + t + (x !== undefined ? ' → ' + JSON.stringify(x) : '')); };
const Z = () => ({ th: document.querySelector('#blTher').open, manu: document.querySelector('#blManu').open, sw: document.querySelector('#blSw').open, termin: document.querySelector('#terminSheet').open,
  name: document.querySelector('.bl-name').textContent, pos: document.querySelector('.bl-pos').textContent, sperre: document.documentElement.classList.contains('sheet-open'),
  textIm: (document.querySelector('.bl-text .ix-body') || {}).textContent ? document.querySelector('.bl-text .ix-body').textContent.slice(0, 24) : '', inListe: document.querySelectorAll('#index li .ix-body').length,
  fokus: document.activeElement ? (document.activeElement.className || document.activeElement.tagName).toString().slice(0, 40) : '', i: window.__blick.i });
const wisch = ([sel, dx, dy]) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.55;
  const T = (cx, cy) => new Touch({ identifier: 1, target: e, clientX: cx, clientY: cy }); const a = T(x, y), b = T(x + dx, y + dy);
  e.dispatchEvent(new TouchEvent('touchstart', { touches: [a], targetTouches: [a], changedTouches: [a], bubbles: true })); e.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [b], bubbles: true })); return 1; };
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const dv of ['handy', 'pc']) { console.log('=== ' + dv);
    const mob = dv === 'handy'; const p = await b.newPage({ viewport: mob ? { width: 390, height: 692 } : { width: 1440, height: 900 }, isMobile: mob, hasTouch: mob });
    let err = 0; p.on('pageerror', (e) => { err++; console.log('FEHLER', e.message.slice(0, 300)); }); p.on('console', (m) => { if (m.type() === 'error') { err++; console.log('KONSOLE', m.text().slice(0, 200)); } });
    await p.goto(`http://localhost:${port}/live/index.html?haus=1&gl=1`); await p.waitForTimeout(7000);
    const tip = async (sel) => { const h = await p.$(sel); await h.scrollIntoViewIfNeeded(); await p.waitForTimeout(250); if (mob) await h.tap(); else await h.click(); await p.waitForTimeout(700); };
    await p.evaluate(() => { const e = document.querySelector('.auftakt-blk[data-for="dach"]'); window.scrollTo(0, e.getBoundingClientRect().top + scrollY); }); await p.waitForTimeout(2500);
    const bau = await p.evaluate(() => ({ felder: document.querySelectorAll('.bk-f').length, liste: getComputedStyle(document.querySelector('.roof-list')).display, blick: document.documentElement.classList.contains('blick'),
      manuIn: !!document.querySelector('#blManu #manuthera'), swIn: !!document.querySelector('#blSw #stosswelle'), buehne: !!document.querySelector('#blTher .serv-stage #glServ'), haus: !!document.querySelector('#lhRoot #house') }));
    ok(bau.felder === 12 && bau.liste === 'none' && bau.blick && bau.manuIn && bau.swIn && bau.buehne && bau.haus, 'Aufbau', bau);
    await tip('.bk-f[data-i="2"]'); let z = await p.evaluate(Z); ok(z.th && z.name === 'Sport-Physiotherapie' && z.pos === '3 / 12' && z.sperre && /^Vom ersten/.test(z.textIm) && z.inListe === 11, 'Feld 3 öffnet das Blatt', z);
    await tip('.bl-next'); z = await p.evaluate(Z); ok(z.name === 'Schmerztherapie' && z.pos === '4 / 12' && z.inListe === 11 && /^Schmerz hat/.test(z.textIm), 'Pfeil weiter', z);
    if (mob) { await p.evaluate(wisch, ['#blTher', -120, 6]); await p.waitForTimeout(500); z = await p.evaluate(Z); ok(z.name === 'CMD-Therapie', 'nach links wischen = weiter', z.name);
      await p.evaluate(wisch, ['#blTher', 120, -4]); await p.waitForTimeout(500); z = await p.evaluate(Z); ok(z.name === 'Schmerztherapie', 'nach rechts wischen = zurück', z.name);
      await p.evaluate(wisch, ['#blTher', 8, 60]); await p.waitForTimeout(300); z = await p.evaluate(Z); ok(z.th && z.name === 'Schmerztherapie', 'kurzes Wischen nach unten tut nichts', z.th); }
    else { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400); z = await p.evaluate(Z); ok(z.name === 'CMD-Therapie', 'Pfeiltaste rechts = weiter', z.name); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(400); }
    await tip('.bl-prev'); await tip('.bl-prev'); await tip('.bl-prev'); await tip('.bl-prev'); z = await p.evaluate(Z); ok(z.name === 'Lojer Manuthera' && z.pos === '12 / 12', 'zurück über den Anfang hinaus = letzte', z);
    await tip('#blTher .bl-x'); z = await p.evaluate(Z); ok(!z.th && !z.sperre && /bk-f/.test(z.fokus), 'Schließen-Knopf: zu, Seite frei, Fokus am Feld', z);
    const ring = await p.evaluate(() => [...document.querySelectorAll('.bk-f.bk-war')].map((e) => +e.dataset.i)); ok(ring.length >= 3 && ring.includes(2), 'besuchte Felder tragen den Ring', ring);
    // großes Blatt Stoßwelle aus dem Feld, zu mit Escape
    await tip('.bk-f[data-g="sw"]'); z = await p.evaluate(Z); ok(z.sw && !z.th && z.sperre, 'Feld Stoßwelle öffnet das große Blatt', z);
    await p.keyboard.press('Escape'); await p.waitForTimeout(500); z = await p.evaluate(Z); ok(!z.sw && !z.sperre, 'Escape schließt', z);
    // Verweis im Therapie-Text → großes Blatt
    await p.evaluate(() => { window.__blick.zeig(6); window.__blick.auf(window.__blick.bt, window.__blick.feld(6)); }); await p.waitForTimeout(700);
    await tip('#blTher a.ix-link'); z = await p.evaluate(Z); ok(z.sw && !z.th && z.sperre, 'Verweis „Stoßwelle ansehen“ öffnet das große Blatt', z);
    // Termin aus dem großen Blatt: liegt darüber; danach bleibt das Blatt offen und die Seite steht
    await p.evaluate(() => document.querySelector('#blSw [data-termin]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
    await tip('#blSw [data-termin]'); z = await p.evaluate(Z); ok(z.termin && z.sw, 'Termin aus dem großen Blatt liegt darüber', z);
    await p.evaluate(() => document.querySelector('#tsClose').click()); await p.waitForTimeout(500); z = await p.evaluate(Z); ok(!z.termin && z.sw && z.sperre, 'Termin-Blatt zu: großes Blatt bleibt, Seite steht', z);
    if (mob) { await p.evaluate(() => { document.querySelector('#blSw .sheet-in').scrollTop = 0; }); await p.evaluate(wisch, ['#blSw .sw-text', 4, 160]); await p.waitForTimeout(500); z = await p.evaluate(Z); ok(!z.sw && !z.sperre, 'vom Blattanfang nach unten wischen schließt', z); }
    else { await p.mouse.click(8, 450); await p.waitForTimeout(500); z = await p.evaluate(Z); ok(!z.sw && !z.sperre, 'Klick auf den Rand schließt', z); }
    // Termin aus dem Therapie-Blatt: Blatt zu, Termin-Blatt auf
    await tip('.bk-f[data-i="0"]'); await tip('.bl-termin'); z = await p.evaluate(Z); ok(z.termin && !z.th && z.sperre, 'Termin aus dem Therapie-Blatt', z);
    await p.evaluate(() => document.querySelector('#tsClose').click()); await p.waitForTimeout(500); z = await p.evaluate(Z); ok(!z.termin && !z.sperre, 'danach ist die Seite frei', z);
    // Film aus „Traktion im Schlingentisch“
    await p.evaluate(() => { window.__blick.zeig(7); window.__blick.auf(window.__blick.bt, window.__blick.feld(7)); }); await p.waitForTimeout(700);
    await tip('#blTher button.ix-link'); await p.waitForTimeout(2500); const film = await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id || d.className)); ok(film.length === 2, 'Film öffnet über dem Blatt', film);
    await p.evaluate(() => { if (window.__vf && window.__vf.close) window.__vf.close(); }); await p.waitForTimeout(2500); z = await p.evaluate(Z); const offen = await p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map((d) => d.id || d.className));
    ok(z.th && z.sperre && offen.length === 1, 'Film zu: Blatt bleibt, Seite steht', { offen, sperre: z.sperre });
    await p.keyboard.press('Escape'); await p.waitForTimeout(500);
    // Karte „Behandlungsraum 2“ im Rundgang → Manuthera
    const karte = await p.evaluate(() => { const a = document.querySelector('#cards a[href="#manuthera"]'); if (!a) return 'kein Verweis'; a.click(); return 'klick'; }); await p.waitForTimeout(800); z = await p.evaluate(Z);
    ok(z.manu && z.sperre, 'Verweis der Raum-Karte öffnet die Manuthera', { karte, manu: z.manu }); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    z = await p.evaluate(Z); ok(!z.manu && !z.th && !z.sw && !z.sperre && z.inListe >= 11, 'am Ende alles zu', z);
    console.log(dv, 'fehler:', err); bad += err; await p.close(); }
  console.log('gesamt offen:', bad); await b.close(); srv.close(); })();
