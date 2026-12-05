// Fáza 5: lov v prehliadači — výrezy fáz lovu (zbadanie, plíženie, výpad/jazyk, prehltnutie, vyhrievanie) + trvania lovov + FPS.
// Použitie: node scripts/lov-snimky.cjs [výstup.jpg]  (najprv npm run web:export)
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join } = require('node:path');

(async () => {
  const out = process.argv[2] ?? 'docs/faza5/lov.jpg';
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.ttf': 'font/ttf' };
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (path === '/') path = '/index.html';
    try { res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(await readFile(join('dist', path))); }
    catch { res.writeHead(200, { 'content-type': 'text/html' }).end(await readFile('dist/index.html')); }
  }).listen(0);
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: Number(process.env.DSF ?? 2) });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // Fáza 7: počasie (Open-Meteo) je z cloudu blokované → prázdna odpoveď, nech v konzole nie je sieťová chyba
  await page.route(/open-meteo\.com/, (r) => r.fulfill({ contentType: 'application/json', body: '{}' }));
  const t = Date.now();
  const v1 = { version: 1, pet: null, log: [], graveyard: [], tasks: ['A', 'B', 'C'].map((x) => ({ id: x, when: '', what: x, category: 'skola', due: t + 86400000, createdAt: t, startedAt: t })) };
  await page.addInitScript((raw) => { if (!localStorage.getItem('zvieratka:v1')) localStorage.setItem('zvieratka:v1', raw); }, JSON.stringify(v1));
  await page.goto(`http://localhost:${port}/`);
  await page.getByRole('tab', { name: 'Terárium' }).first().click({ timeout: 20000 });
  await page.getByText('ťukni a zmizne').first().click({ timeout: 20000 });
  await page.getByText('🧪').first().click({ timeout: 20000 });
  await page.getByText('Deň', { exact: true }).click();
  await page.waitForTimeout(1500);
  for (let k = 0; k < 6; k++) await page.getByText('+ Cvrček').click();

  // stav lovu: fáza, pozícia hlavy a cvrčka v px
  const stav = () => page.evaluate(() => {
    const L = globalThis.__terarium;
    if (!L || !L.zive) return null;
    const z = L.zive.find((q) => q.lov);
    const m = L.mierka;
    return {
      lovy: L.lovy.slice(),
      cvrckov: L.cv.length,
      lov: z ? { faza: z.lov.faza, x: z.telo.px[0] * m, y: z.telo.py[0] * m, cx: z.lov.c.x * m, cy: z.lov.c.y * m, jazyk: z.jazyk, kto: z.j.genom.meno, celk: z.lov.celk } : null,
    };
  });
  const shots = [];
  const vyrez = async (popis, s) => {
    const cx = (s.lov.x + s.lov.cx) / 2, cy = (s.lov.y + s.lov.cy) / 2;
    const w = 170;
    const clip = { x: Math.max(0, Math.min(390 - w, cx - w / 2)), y: Math.max(0, Math.min(600 - w, cy - w / 2)), width: w, height: w };
    shots.push({ popis, b64: (await page.screenshot({ type: 'jpeg', quality: 80, clip })).toString('base64') });
  };
  const chcem = ['zbadanie', 'plizenie', 'vypad', 'jazyk', 'prehltnutie'];
  const mam = new Set();
  const start = Date.now();
  while (mam.size < chcem.length && Date.now() - start < 150000) {
    const s = await stav();
    // výpad + jazyk trvajú zlomok sekundy → na chvíľu spomaliť čas (len 🧪)
    if (s?.lov?.faza === 'vypad' && !mam.has('jazyk')) await page.evaluate(() => { globalThis.__terarium.spomal = 0.06; });
    if (s?.lov && s.lov.faza !== 'vypad' && s.lov.faza !== 'jazyk') await page.evaluate(() => { globalThis.__terarium.spomal = 1; });
    if (s?.lov && !mam.has(s.lov.faza) && (s.lov.faza !== 'jazyk' || s.lov.jazyk > 0.6)) {
      mam.add(s.lov.faza);
      await vyrez(`${s.lov.faza} (${s.lov.kto}, ${s.lov.celk.toFixed(1)} s)`, s);
      if (s.lov.faza === 'jazyk') await page.evaluate(() => { globalThis.__terarium.spomal = 1; });
    }
    await page.waitForTimeout(s?.lov?.faza === 'vypad' ? 5 : 30);
  }
  // počkaj, kým nezjedia všetko
  await page.waitForFunction(() => globalThis.__terarium.lovy.length >= 5, null, { timeout: 200000, polling: 500 }).catch(() => {});
  await page.waitForTimeout(1500);
  const fpsLov = await page.getByTestId('fps').textContent(); // FPS počas posledného lovu (bez snímania)
  await page.waitForFunction(() => globalThis.__terarium.lovy.length >= 6, null, { timeout: 200000, polling: 500 }).catch(() => {});
  const s = await stav();
  const fps = await page.getByTestId('fps').textContent();
  shots.push({ popis: 'po hostine', b64: (await page.screenshot({ type: 'jpeg', quality: 70, clip: { x: 0, y: 0, width: 390, height: 600 } })).toString('base64'), velky: true });
  const html = `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;gap:6px;font:13px sans-serif;color:#eee;width:${3 * 246 + 12}px">${shots
    .map((x) => `<div><img src="data:image/jpeg;base64,${x.b64}" width="${x.velky ? 246 : 240}"><div style="padding:2px 4px">${x.popis}</div></div>`)
    .join('')}</body>`;
  const p2 = await browser.newPage({ viewport: { width: 3 * 246 + 12, height: 400 }, deviceScaleFactor: 1 });
  await p2.setContent(html);
  await p2.screenshot({ path: out, type: 'jpeg', quality: 75, fullPage: true });
  const vysledok = { fazy: [...mam], fpsLov, lovy: s?.lovy ?? [], zostava: s?.cvrckov, fps, errors };
  console.log(JSON.stringify(vysledok));
  await browser.close();
  server.close();
  const zle = errors.length || mam.size < chcem.length || (s?.lovy.length ?? 0) < 6 || s.lovy.some((x) => x < 5 || x > 30);
  if (zle) process.exit(1);
})();
