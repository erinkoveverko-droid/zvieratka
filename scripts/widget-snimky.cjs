// Fáza 9: náhľad widgetu (Nastavenia → Widget na ploche) v troch stavoch: bežný deň, zle (mŕtva + meškanie), prázdne.
// Výstup: docs/faza9/widget.jpg + assets/widget-nahlad.png (obrázok vo výbere widgetov). Zlyhá pri chybe.
// Použitie: node scripts/widget-snimky.cjs  (najprv npm run web:export)
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { execSync } = require('node:child_process');
const { extname, join } = require('node:path');

(async () => {
  const { now, scenare } = JSON.parse(execSync('npx tsx scripts/widget-data.ts', { env: { ...process.env, TZ: 'Europe/Bratislava' } }).toString());
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.ttf': 'font/ttf', '.wav': 'audio/wav' };
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (path === '/') path = '/index.html';
    try { res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(await readFile(join('dist', path))); }
    catch { res.writeHead(200, { 'content-type': 'text/html' }).end(await readFile('dist/index.html')); }
  }).listen(0);
  const port = server.address().port;
  const browser = await chromium.launch();
  const errors = [];
  const snimky = [];
  for (const [meno, data] of Object.entries(scenare)) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, timezoneId: 'Europe/Bratislava' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${meno}: ${e}`));
    await page.clock.setSystemTime(now);
    await page.addInitScript((raw) => localStorage.setItem('zvieratka:v2', raw), JSON.stringify(data));
    await page.goto(`http://localhost:${port}/`);
    await page.getByRole('tab', { name: 'Nastavenia' }).first().click({ timeout: 20000 });
    const w = page.getByTestId('nahlad-widgetu');
    await w.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const text = await w.innerText();
    snimky.push({ meno, text, png: await w.screenshot() });
    if (meno === 'den') {
      await require('node:fs/promises').writeFile('assets/widget-nahlad.png', snimky[snimky.length - 1].png);
      if (!/°C/.test(text) || !/▶/.test(text)) errors.push('den: chýbajú teploty alebo úloha');
    }
    if (meno === 'zle' && !/✝/.test(text)) errors.push('zle: chýba mŕtva');
    if (meno === 'prazdne' && !/terárium|Nikto/i.test(text)) errors.push('prazdne: chýba hláška');
    await ctx.close();
  }
  // mriežka
  const page = await browser.newPage({ viewport: { width: 1040, height: 260 }, deviceScaleFactor: 1 });
  const popis = { den: 'Bežný deň (utorok 14:00)', zle: 'Zle: mŕtva + meškanie', prazdne: 'Prázdne terárium' };
  await page.setContent(`<body style="margin:0;background:#2b2b33;font:13px sans-serif;color:#ddd;display:flex;gap:16px;padding:16px">${snimky.map((s) =>
    `<div><div style="margin-bottom:6px">${popis[s.meno]}</div><img style="width:320px" src="data:image/png;base64,${s.png.toString('base64')}"></div>`).join('')}</body>`);
  await require('node:fs/promises').mkdir('docs/faza9', { recursive: true });
  await page.screenshot({ path: 'docs/faza9/widget.jpg', type: 'jpeg', quality: 80, fullPage: true });
  await browser.close();
  server.close();
  for (const s of snimky) console.log(`${s.meno}: ${s.text.replace(/\n+/g, ' | ')}`);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
})();
