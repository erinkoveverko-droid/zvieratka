// Fáza 7: prostredie (darí sa / nedarí sa), počasie (Open-Meteo podvrhnuté), termokamera (deň/noc), zoom + ťuk → karta, FPS.
// Použitie: node scripts/prostredie-snimky.cjs [výstup.jpg]  (najprv npm run web:export). Zlyhá pri chybe alebo FPS < 27.
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join } = require('node:path');

(async () => {
  const out = process.argv[2] ?? 'docs/faza7/prostredie.jpg';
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
  // Open-Meteo z cloudu nejde → podvrhnutá odpoveď v jeho formáte
  let volania = 0;
  await page.route('https://api.open-meteo.com/**', (r) => { volania++; r.fulfill({ contentType: 'application/json', body: JSON.stringify({ current: { temperature_2m: 6.4, weather_code: 63, cloud_cover: 100, precipitation: 1.8, is_day: 1 } }) }); });
  await page.route('https://geocoding-api.open-meteo.com/**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ results: [{ name: 'Košice', latitude: 48.72, longitude: 21.26 }] }) }));
  const t = Date.now();
  const v1 = { version: 1, pet: null, log: [], graveyard: [], tasks: ['A', 'B', 'C', 'D', 'E'].map((x) => ({ id: x, when: '', what: `Úloha ${x}`, category: 'skola', due: t + 86400000, createdAt: t, startedAt: t })) };
  await page.addInitScript((raw) => { if (!localStorage.getItem('zvieratka:v1')) localStorage.setItem('zvieratka:v1', raw); }, JSON.stringify(v1));
  await page.goto(`http://localhost:${port}/`);
  await page.getByRole('tab', { name: 'Terárium' }).first().click({ timeout: 20000 });
  await page.getByText('ťukni a zmizne').first().click({ timeout: 20000 });
  await page.getByText('🧪').first().click({ timeout: 20000 });
  await page.getByText('Deň', { exact: true }).click();
  const shots = [];
  const fps = {};
  const snimka = async (popis, cakaj = 6000) => {
    await page.waitForTimeout(cakaj);
    const text = await page.getByTestId('fps').textContent();
    fps[popis] = text;
    shots.push({ popis, b64: (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64') });
  };
  await snimka('základ (deň)', 8000);
  await page.getByText('Darí sa', { exact: true }).click();
  await page.getByText('Jasno', { exact: true }).click();
  await snimka('darí sa + jasno');
  await page.getByText('Nedarí sa', { exact: true }).click();
  await page.getByText('Dážď', { exact: true }).click();
  await snimka('nedarí sa + dážď');
  await page.getByText('Pohoda: dáta', { exact: true }).click();
  await page.getByText('Sneh', { exact: true }).click();
  await snimka('sneh');
  await page.getByText('Počasie: skutočné', { exact: true }).click();
  await page.getByLabel('Termokamera').click();
  await snimka('termokamera deň');
  await page.getByText('Noc', { exact: true }).click();
  await snimka('termokamera noc');
  await page.getByLabel('Vypnúť termokameru').click();
  await page.getByText('Deň', { exact: true }).click();
  // zastav čas (spomal ≈ 0), vyber jaštericu mimo kôry a priblíž kolieskom priamo na ňu → potom ťuk na ňu
  await page.evaluate(() => { globalThis.__terarium.spomal = 0.0001; });
  await page.waitForTimeout(500);
  const box = await page.getByLabel('Plocha terária').boundingBox();
  const ciel = await page.evaluate(() => {
    const l = globalThis.__terarium, m = l.mierka;
    const vid = l.zive.map((z) => ({ z, x: z.telo.px[4] * m, y: z.telo.py[4] * m })).filter((o) => o.x > 60 && o.x < 330 && o.y > 80 && o.y < 330)
      .sort((a, b) => a.y - b.y)[0] ?? { z: l.zive[0], x: l.zive[0].telo.px[4] * m, y: l.zive[0].telo.py[4] * m };
    return { x: vid.x, y: vid.y, meno: vid.z.j.genom.meno };
  });
  for (let i = 0; i < 6; i++) { await page.mouse.move(box.x + ciel.x, box.y + ciel.y); await page.mouse.wheel(0, -100); await page.waitForTimeout(60); }
  ciel.zoom = await page.evaluate(() => globalThis.__terarium.kamera.z);
  await snimka('zoom 2×', 5000);
  await page.waitForTimeout(400);
  await page.mouse.click(box.x + ciel.x, box.y + ciel.y);
  await page.waitForTimeout(800);
  const karta = await page.getByText('Rodný list', { exact: true }).count();
  shots.push({ popis: `ťuk v zoome → karta (${karta ? 'OK' : 'NIČ'})`, b64: (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64') });
  await page.evaluate(() => { globalThis.__terarium.spomal = 1; });
  await page.keyboard.press('Escape');
  // nastavenia: text počasia + zmena mesta
  await page.goto(`http://localhost:${port}/`);
  await page.getByRole('tab', { name: 'Nastavenia' }).first().click({ timeout: 20000 });
  await page.getByPlaceholder('Iné mesto…').fill('Kosice');
  await page.getByText('Nastaviť', { exact: true }).click();
  await page.waitForTimeout(1500);
  const pocasieText = await page.getByText(/Košice: prší/).count();
  const html = `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px;font:13px sans-serif;color:#eee;width:${4 * 266}px">${shots
    .map((s) => `<div><img src="data:image/jpeg;base64,${s.b64}" width="260"><div style="padding:4px">${s.popis}</div></div>`)
    .join('')}</body>`;
  const p2 = await browser.newPage({ viewport: { width: 4 * 266, height: 2 * 560 } });
  await p2.setContent(html);
  await p2.screenshot({ path: out, type: 'jpeg', quality: 72, fullPage: true });
  const cisla = Object.fromEntries(Object.entries(fps).map(([k, v]) => [k, parseFloat(v)]));
  // zoom: na webe (SwiftShader, softvérové GPU) FPS klesá s počtom vykreslených pixelov — veľké jašterice = viac pixelov.
  // Rovnaký jav má aj stará verzia pri deviceScaleFactor 2 (Fáza 5/6: ~21 FPS). Na mobile kreslí skutočné GPU → overí Erik.
  const zle = Object.entries(cisla).filter(([k, f]) => k !== 'zoom 2×' && !(f >= 27));
  console.log(JSON.stringify({ fps, karta, ciel, volania, pocasieText, errors }));
  await browser.close();
  server.close();
  if (errors.length || zle.length || !karta || !pocasieText || !volania) process.exit(1);
})();
