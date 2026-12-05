// Fáza 10: všetky obrazovky na jednom obrázku (kritika dizajnu, písma, štatistiky) → docs/faza10/obrazovky.jpg
// Použitie: node scripts/obrazovky.cjs [výstup.jpg]  (najprv npm run web:export)
const TAB = { '🦎 Terárium': 'Terárium', '📜 Úlohy': 'Úlohy', '🏅 Vitrína': 'Vitrína', '⚙ Nastavenia': 'Nastavenia' }; // Fáza 10: taby majú ikony, nie emoji
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join } = require('node:path');

const H = 3600000, D = 24 * H;
function data(t) {
  const jas = (seed, meno, od, teplota = 0.7) => ({ seed, meno, vylahnuta: od, teplota, teplotaAt: t, vek: 0.1 });
  const uloha = (id, nazov, seed, meno, extra = {}) => ({
    id, typ: 'jednorazova', nazov, ked: 'po raňajkách', vytvorena: t - 3 * D, zacata: t - 2 * D, podulohy: [], jasterica: jas(seed, meno, t - 2 * D), termin: t + 2 * D, ...extra,
  });
  const ev = (typ, dni, nacas) => ({ typ, at: t - dni * D, nacas });
  return {
    version: 2,
    ulohy: [
      uloha('u1', 'Bakalárka – kapitola 2', 101, 'Pišera', { termin: t - 5 * H, jasterica: jas(101, 'Pišera', t - 2 * D, 0.35) }),
      uloha('u2', 'Zavolať zubárovi', 202, 'Ňupela'),
      uloha('u3', 'Gitara', 303, 'Boica', { typ: 'oblast', termin: undefined, podulohy: [{ id: 'p1', co: 'Stupnica G dur', termin: t + D }, { id: 'p2', co: 'Akordy C–G–Am–F', termin: t + 3 * D }] }),
      uloha('u4', 'Vybaviť štipendium', 404, 'Kľučka', { zacata: undefined, jasterica: { seed: 404, meno: 'Kľučka', teplota: 0.6, teplotaAt: t, vek: 0 } }),
    ],
    hroby: [
      { id: 'h2', meno: 'Kvapka', seed: 515, narodena: t - 30 * D, zomrela: t - 20 * D, pricina: 'zima (na „Upratať pivnicu“ si nesiahol)', pochovana: t - 19 * D },
    ],
    trofeje: [
      { id: 't1', meno: 'Žabuľa', seed: 9001, uloha: 'Odovzdať prihlášku na Erasmus', typ: 'jednorazova', narodena: t - 6 * D, odisla: t - 4 * D, hotovychPoduloh: 0, uspech: 'Hotovo 2 dni pred termínom', teplota: 0.86 },
      { id: 't3', meno: 'Lúčka', seed: 2024, uloha: 'Vrátiť knihy do knižnice', typ: 'jednorazova', narodena: t - 2 * D, odisla: t - D, hotovychPoduloh: 0, uspech: 'Od vajíčka po slobodu za jeden deň', teplota: 0.93 },
    ],
    pauzy: [], vstal: [t - 2 * H],
    rozvrh: Array.from({ length: 7 }, () => ({ vstavanie: 300, spanok: 1430 })),
    log: [
      ev('vytvorena', 40), ev('vytvorena', 35), ev('vytvorena', 30), ev('zacata', 34), ev('hotovo', 33, false), ev('zomrela', 25),
      ev('migracia', 20),
      ev('vytvorena', 10), ev('vytvorena', 8), ev('vytvorena', 6), ev('vytvorena', 3), ev('zacata', 9), ev('zacata', 5), ev('zacata', 2),
      ev('hotovo', 4, true), ev('hotovo', 1, true), ev('poduloha', 2, false), ev('list', 3),
    ],
  };
}

(async () => {
  const out = process.argv[2] ?? 'docs/faza10/obrazovky.jpg';
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.ttf': 'font/ttf' };
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (path === '/') path = '/index.html';
    try { res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(await readFile(join('dist', path))); }
    catch { res.writeHead(200, { 'content-type': 'text/html' }).end(await readFile('dist/index.html')); }
  }).listen(0);
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route(/open-meteo\.com/, (r) => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const t = Date.now();
  await page.addInitScript((raw) => { if (!localStorage.getItem('zvieratka:v2')) localStorage.setItem('zvieratka:v2', raw); }, JSON.stringify(data(t)));
  const shots = [];
  const snimka = async (popis) => shots.push({ popis, b64: (await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64') });
  const domov = async () => { await page.goto(`http://localhost:${port}/`); await page.getByRole('tab', { name: 'Terárium' }).first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1500); };
  const klik = async (txt, cakaj = 700) => { await (TAB[txt] ? page.getByRole('tab', { name: TAB[txt] }) : page.getByText(txt)).first().click({ timeout: 15000 }); await page.waitForTimeout(cakaj); };

  await domov(); await page.waitForTimeout(1500); await snimka('Terárium');
  await klik('📜 Úlohy'); await snimka('Úlohy');
  await klik('Boica'); await snimka('Karta jašterice (oblasť)');
  await domov(); await klik('📜 Úlohy'); await klik('+ Nová úloha (vajíčko)'); await snimka('Nová úloha');
  await domov(); await klik('📜 Úlohy'); await klik('▶ Začínam', 1500); await snimka('▶ Začínam');
  await domov(); await klik('🏅 Vitrína', 2500); await snimka('Vitrína');
  await klik(/Cintorín \(/); await snimka('Cintorín');
  await domov(); await klik('⚙ Nastavenia'); await snimka('Nastavenia');
  await page.getByText(/Štatistiky \(test/).scrollIntoViewIfNeeded(); await page.mouse.wheel(0, 200); await page.waitForTimeout(500); await snimka('Nastavenia: štatistiky');
  await klik('🎨 Galéria jašteríc', 1500); await page.getByText('24/24').first().waitFor({ timeout: 60000 }).catch(() => {}); await snimka('Galéria');

  // písma naozaj načítané (nie systémové)
  const pisma = await page.evaluate(async () => { await document.fonts.ready; return ['Fraunces-SemiBold', 'Fraunces-Italic', 'Atkinson', 'Atkinson-Bold'].filter((f) => document.fonts.check(`16px "${f}"`)); });
  const W = 300;
  const html = `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px;font:13px sans-serif;color:#eee;width:${5 * (W + 6)}px">${shots
    .map((x) => `<div><img src="data:image/jpeg;base64,${x.b64}" width="${W}"><div style="padding:2px 4px">${x.popis}</div></div>`)
    .join('')}</body>`;
  const p2 = await browser.newPage({ viewport: { width: 5 * (W + 6), height: 400 }, deviceScaleFactor: 1 });
  await p2.setContent(html);
  await p2.screenshot({ path: out, type: 'jpeg', quality: 72, fullPage: true });
  console.log(JSON.stringify({ obrazoviek: shots.length, pisma: [...new Set(pisma)], errors }));
  await browser.close();
  server.close();
  const chyba = ['Fraunces-SemiBold', 'Atkinson', 'Atkinson-Bold'].filter((f) => !pisma.includes(f));
  if (errors.length || shots.length < 10 || chyba.length) { console.log('CHÝBA:', chyba); process.exit(1); }
})();
