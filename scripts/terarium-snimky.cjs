// Fáza 3: zložený screenshot terária (deň, chôdza, studené+staré, noc) + FPS po ustálení.
// Použitie: node scripts/terarium-snimky.cjs [výstup.jpg]  (najprv npm run web:export)
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join } = require('node:path');

(async () => {
  const out = process.argv[2] ?? 'docs/faza3/terarium.jpg';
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
  // Fáza 7: počasie (Open-Meteo) je z cloudu blokované → prázdna odpoveď, nech v konzole nie je sieťová chyba
  await page.route(/open-meteo\.com/, (r) => r.fulfill({ contentType: 'application/json', body: '{}' }));
  // 5 začatých úloh z v1 → po migrácii 5 vyliahnutých jašteríc
  const t = Date.now();
  const v1 = { version: 1, pet: null, log: [], graveyard: [], tasks: ['A', 'B', 'C', 'D', 'E'].map((x) => ({ id: x, when: '', what: x, category: 'skola', due: t + 86400000, createdAt: t, startedAt: t })) };
  await page.addInitScript((raw) => { if (!localStorage.getItem('zvieratka:v1')) localStorage.setItem('zvieratka:v1', raw); }, JSON.stringify(v1));
  await page.goto(`http://localhost:${port}/`);
  await page.getByRole('tab', { name: 'Terárium' }).first().click({ timeout: 20000 });
  await page.getByText('ťukni a zmizne').first().click({ timeout: 20000 });
  await page.getByText('🧪').first().click({ timeout: 20000 });
  const shots = [];
  const fps = [];
  const snimka = async (popis) => {
    shots.push({ popis, b64: (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64') });
    fps.push(`${popis}: ${await page.getByTestId('fps').textContent()}`);
  };
  await page.getByText('Deň', { exact: true }).click();
  await page.waitForTimeout(15000);
  await snimka('deň, 15 s');
  await page.waitForTimeout(1500);
  await snimka('deň, 16,5 s');
  await page.getByText('Studené').click();
  await page.getByText('Staré').click();
  await page.waitForTimeout(8000);
  await snimka('studené + staré');
  await page.getByText('Zdravé').click();
  await page.getByText('Mladé').click();
  await page.getByText('Noc', { exact: true }).click();
  await page.waitForTimeout(45000);
  await snimka('noc, 45 s');
  const html = `<body style="margin:0;background:#111;display:flex;gap:6px;font:13px sans-serif;color:#eee">${shots
    .map((s) => `<div><img src="data:image/jpeg;base64,${s.b64}" width="300"><div style="padding:4px">${s.popis}</div></div>`)
    .join('')}</body>`;
  const p2 = await browser.newPage({ viewport: { width: shots.length * 306, height: 630 } });
  await p2.setContent(html);
  await p2.screenshot({ path: out, type: 'jpeg', quality: 72 });
  console.log(JSON.stringify({ fps, errors }));
  await browser.close();
  server.close();
  if (errors.length) process.exit(1);
})();
