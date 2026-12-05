// Vizuálny test: statický server nad dist/, otvorí appku, prepne na tab, urobí screenshot.
// Použitie: node scripts/web-screenshot.cjs [klik>klik>…] [výstup.png] [testID] (VYSKA=px pre vysoký screenshot)
const TAB = { '🦎 Terárium': 'Terárium', '📜 Úlohy': 'Úlohy', '🏅 Vitrína': 'Vitrína', '⚙ Nastavenia': 'Nastavenia' }; // Fáza 10: taby majú ikony, nie emoji
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join } = require('node:path');

(async () => {
const kliky = (process.argv[2] ?? '🦎 Terárium>🧪').split('>');
const out = process.argv[3] ?? 'screenshot.png';
const testId = process.argv[4] ?? 'fps';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (path === '/') path = '/index.html';
  try {
    const body = await readFile(join('dist', path));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(200, { 'content-type': 'text/html' }).end(await readFile('dist/index.html'));
  }
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: Number(process.env.VYSKA ?? 780) }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
  // Fáza 7: počasie (Open-Meteo) je z cloudu blokované → prázdna odpoveď, nech v konzole nie je sieťová chyba
  await page.route(/open-meteo\.com/, (r) => r.fulfill({ contentType: 'application/json', body: '{}' }));
await page.goto(`http://localhost:${port}/`);
for (const k of kliky) { await (TAB[k] ? page.getByRole('tab', { name: TAB[k] }) : page.getByText(k)).first().click({ timeout: 20000 }); await page.waitForTimeout(300); }
await page.waitForTimeout(4000);
if (process.env.CAKAJ) await page.getByText(process.env.CAKAJ).first().waitFor({ timeout: 60000 }).catch(() => {});
const fps = await page.getByTestId(testId).textContent().catch(() => null);
await page.screenshot({ path: out });
console.log(JSON.stringify({ fps, errors }));
await browser.close();
server.close();
if (errors.length || !fps) process.exit(1);
})();
