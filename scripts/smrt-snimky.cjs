// Fáza 6: smrť, jama, prenesenie prstom, vitrína (trofeje + detail + uloženie PNG) a cintorín v prehliadači.
// Použitie: node scripts/smrt-snimky.cjs [výstup.jpg]  (najprv npm run web:export)
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join } = require('node:path');

const H = 3600000, D = 24 * H;
function data(t) {
  const jas = (seed, meno, od, teplota = 0.7) => ({ seed, meno, vylahnuta: od, teplota, teplotaAt: t, vek: 0.1 });
  const uloha = (id, nazov, seed, meno, extra = {}) => ({
    id, typ: 'jednorazova', nazov, ked: '', vytvorena: t - 3 * D, zacata: t - 2 * D, podulohy: [], jasterica: jas(seed, meno, t - 2 * D), termin: t + 2 * D, ...extra,
  });
  return {
    version: 2,
    ulohy: [uloha('u1', 'Bakalárka – kapitola 2', 101, 'Pišera'), uloha('u2', 'Zavolať zubárovi', 202, 'Ňupela'), uloha('u3', 'Gitara', 303, 'Boica', { typ: 'oblast', termin: undefined })],
    hroby: [
      { id: 'h1', meno: 'Šmaruľa', seed: 4242, narodena: t - 9 * D, zomrela: t - 2 * H, pricina: '„Daňové priznanie“, 3 dni meškania', uloha: 'Daňové priznanie' },
      { id: 'h2', meno: 'Kvapka', seed: 515, narodena: t - 30 * D, zomrela: t - 20 * D, pricina: 'zima (na „Upratať pivnicu“ si nesiahol)', pochovana: t - 19 * D },
      { id: 'h3', meno: 'Tulipa Druhá', seed: 77, narodena: t - 15 * D, zomrela: t - 6 * D, pricina: '„Esej z filozofie“, 1 deň meškania', pochovana: t - 5 * D },
    ],
    trofeje: [
      { id: 't1', meno: 'Žabuľa', seed: 9001, uloha: 'Odovzdať prihlášku na Erasmus', typ: 'jednorazova', narodena: t - 6 * D, odisla: t - 4 * D, hotovychPoduloh: 0, uspech: 'Hotovo 2 dni pred termínom', teplota: 0.86 },
      { id: 't2', meno: 'Ťapka', seed: 31337, uloha: 'Gitara – akordy', typ: 'oblast', narodena: t - 40 * D, odisla: t - 3 * D, hotovychPoduloh: 12, uspech: '3 podúlohy za jeden deň', teplota: 0.74 },
      { id: 't3', meno: 'Lúčka', seed: 2024, uloha: 'Vrátiť knihy do knižnice', typ: 'jednorazova', narodena: t - 2 * D, odisla: t - D, hotovychPoduloh: 0, uspech: 'Od vajíčka po slobodu za jeden deň', teplota: 0.93 },
    ],
    pauzy: [], vstal: [t - 2 * H],
    rozvrh: Array.from({ length: 7 }, () => ({ vstavanie: 300, spanok: 1430 })),
    log: [],
  };
}

(async () => {
  const out = process.argv[2] ?? 'docs/faza6/smrt.jpg';
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.ttf': 'font/ttf' };
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (path === '/') path = '/index.html';
    try { res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(await readFile(join('dist', path))); }
    catch { res.writeHead(200, { 'content-type': 'text/html' }).end(await readFile('dist/index.html')); }
  }).listen(0);
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: Number(process.env.DSF ?? 1.5) });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // Fáza 7: počasie (Open-Meteo) je z cloudu blokované → prázdna odpoveď, nech v konzole nie je sieťová chyba
  await page.route(/open-meteo\.com/, (r) => r.fulfill({ contentType: 'application/json', body: '{}' }));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = Date.now();
  await page.addInitScript((raw) => { if (!localStorage.getItem('zvieratka:v2')) localStorage.setItem('zvieratka:v2', raw); }, JSON.stringify(data(t)));
  await page.goto(`http://localhost:${port}/`);
  await page.getByText('Prenes ho prstom do jamy').waitFor({ timeout: 30000 });
  const shots = [];
  const snimka = async (popis, clip) => shots.push({ popis, b64: (await page.screenshot({ type: 'jpeg', quality: 78, ...(clip ? { clip } : {}) })).toString('base64') });

  await page.getByText('🧪').first().click();
  await page.getByText('Deň', { exact: true }).click();
  await page.waitForTimeout(1800);
  await snimka('mŕtva na chrbte + jama');

  // testovacia smrť: prevrátenie na chrbát (spomalené)
  await page.evaluate(() => { globalThis.__terarium.spomal = 1; });
  const predSmrtou = await page.evaluate(() => globalThis.__terarium.mrtve.length);
  await page.getByText('Smrť', { exact: true }).click();
  const kde = async () => page.evaluate(() => {
    const L = globalThis.__terarium; const z = L.mrtve[L.mrtve.length - 1]; const m = L.mierka;
    const i = Math.floor(z.telo.px.length * 0.3);
    return { x: z.telo.px[i] * m, y: z.telo.py[i] * m, n: L.mrtve.length, jx: L.jama.x * m, jy: L.jama.y * m };
  });
  await page.waitForFunction((n) => globalThis.__terarium.mrtve.length > n, predSmrtou, { timeout: 5000 });
  for (const ms of [250, 650, 600, 1400]) {
    await page.waitForTimeout(ms);
    const k = await kde();
    await snimka(`prevrátenie +${ms} ms`, { x: Math.max(0, Math.min(390 - 180, k.x - 90)), y: Math.max(0, Math.min(560 - 180, k.y - 90)), width: 180, height: 180 });
  }

  // prenesenie prstom: skutočnú mŕtvu (z dát) do jamy
  const k0 = await page.evaluate(() => {
    const L = globalThis.__terarium; const z = L.mrtve[0]; const m = L.mierka; const i = Math.floor(z.telo.px.length * 0.3);
    return { x: z.telo.px[i] * m, y: z.telo.py[i] * m, jx: L.jama.x * m, jy: L.jama.y * m };
  });
  const box = await page.locator('[aria-label="Plocha terária"]').first().boundingBox();
  await page.mouse.move(box.x + k0.x, box.y + k0.y);
  await page.mouse.down();
  for (let s = 1; s <= 20; s++) {
    await page.mouse.move(box.x + k0.x + ((k0.jx - k0.x) * s) / 20, box.y + k0.y + ((k0.jy - k0.y) * s) / 20);
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(400);
  await snimka('ťahanie nad jamu (jama svieti)');
  await page.mouse.up();
  await page.waitForTimeout(450);
  await snimka('pochovávanie', { x: Math.max(0, k0.jx - 90), y: Math.max(0, k0.jy - 110), width: 180, height: 180 });
  await page.waitForTimeout(1500);
  const pochovana = await page.evaluate(() => JSON.parse(localStorage.getItem('zvieratka:v2')).hroby.find((h) => h.id === 'h1').pochovana);

  // vitrína (najprv zavrieť správu o pochovaní)
  await page.getByText('ťukni a zmizne').first().click({ timeout: 3000 }).catch(() => {});
  await page.getByRole('tab', { name: 'Vitrína' }).click();
  await page.waitForTimeout(2500);
  await snimka('vitrína: trofeje');
  await page.locator('[aria-label^="Trofej Žabuľa"]').first().click();
  await page.waitForTimeout(800);
  await snimka('detail trofeje (svetelný pás)');
  await page.getByText('Uložiť obrázok').click();
  await page.waitForTimeout(1500);
  const png = await page.evaluate(() => globalThis.__trofejPng ?? 0);
  await page.getByText('Zavrieť').click();
  await page.getByText(/Cintorín \(/).click();
  await page.waitForTimeout(600);
  await snimka('cintorín');

  const W = 300;
  const html = `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px;font:13px sans-serif;color:#eee;width:${4 * (W + 6)}px">${shots
    .map((x) => `<div><img src="data:image/jpeg;base64,${x.b64}" width="${W}"><div style="padding:2px 4px">${x.popis}</div></div>`)
    .join('')}</body>`;
  const p2 = await browser.newPage({ viewport: { width: 4 * (W + 6), height: 400 }, deviceScaleFactor: 1 });
  await p2.setContent(html);
  await p2.screenshot({ path: out, type: 'jpeg', quality: 72, fullPage: true });
  const vysledok = { pochovana: !!pochovana, png, errors };
  console.log(JSON.stringify(vysledok));
  await browser.close();
  server.close();
  if (errors.length || !pochovana || png < 10000) process.exit(1);
})();
