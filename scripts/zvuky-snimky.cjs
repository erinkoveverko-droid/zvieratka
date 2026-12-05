// Fáza 8: zvuky na webe — ťuk na sklo, cvrčky a lov (cvrlik/šuchot/jazyk), vypínač v Nastaveniach, WAV súbory sa načítajú.
// Výstup: docs/faza8/zvuky.jpg (priebehy všetkých zvukov + Nastavenia + terárium so záznamom). Zlyhá pri chybe.
// Použitie: node scripts/zvuky-snimky.cjs [výstup.jpg]  (najprv npm run web:export)
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile, readdir } = require('node:fs/promises');
const { extname, join } = require('node:path');

(async () => {
  const out = process.argv[2] ?? 'docs/faza8/zvuky.jpg';
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.ttf': 'font/ttf', '.wav': 'audio/wav' };
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent((req.url ?? '/').split('?')[0]);
    if (path === '/') path = '/index.html';
    try { res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(await readFile(join('dist', path))); }
    catch { res.writeHead(200, { 'content-type': 'text/html' }).end(await readFile('dist/index.html')); }
  }).listen(0);
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const wavy = new Set();
  page.on('response', (r) => { if (/\.wav/.test(r.url()) && r.ok()) wavy.add(r.url().split('/').pop().split('.')[0]); });
  const t = Date.now();
  const v1 = { version: 1, pet: null, log: [], graveyard: [], tasks: ['A', 'B', 'C'].map((x) => ({ id: x, when: '', what: `Úloha ${x}`, category: 'skola', due: t + 86400000, createdAt: t, startedAt: t })) };
  await page.addInitScript((raw) => { if (!localStorage.getItem('zvieratka:v1')) localStorage.setItem('zvieratka:v1', raw); }, JSON.stringify(v1));
  await page.goto(`http://localhost:${port}/`);
  const log = () => page.evaluate(() => [...(globalThis.__zvuky ?? [])]);
  const vymaz = () => page.evaluate(() => { globalThis.__zvuky.length = 0; });
  await page.getByRole('tab', { name: 'Terárium' }).first().click({ timeout: 20000 });
  await page.getByText('ťukni a zmizne').first().click({ timeout: 20000 });
  await page.getByText('🧪').first().click({ timeout: 20000 });
  await page.getByText('Deň', { exact: true }).click();
  await page.waitForTimeout(3000);
  const box = await page.getByLabel('Plocha terária').boundingBox();
  // ťuk na prázdne sklo (roh pri dolnej stene)
  await page.mouse.click(box.x + 12, box.y + box.height - 12);
  await page.waitForTimeout(400);
  const poTuku = await log();
  for (let k = 0; k < 6; k++) await page.getByText('+ Cvrček').click();
  // lov trvá 5–30 s, cvrček sa ozve do 30 s
  let zaznam = [];
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(1000);
    zaznam = await log();
    if (['cvrlik', 'suchot', 'jazyk'].every((z) => zaznam.includes(z))) break;
  }
  const terarium = (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64');
  // Nastavenia: vypnúť → ťuk nič; zapnúť → ukážkový ťuk
  await page.getByRole('tab', { name: 'Nastavenia' }).first().click();
  await page.getByText('Zvuky', { exact: true }).scrollIntoViewIfNeeded();
  await page.getByText('Zvuky', { exact: true }).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.waitForTimeout(300);
  const nastavenia = (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64');
  await page.getByText('Vypnuté').first().click();
  await vymaz();
  await page.getByRole('tab', { name: 'Terárium' }).first().click();
  await page.waitForTimeout(800);
  await page.mouse.click(box.x + 12, box.y + box.height - 12);
  await page.waitForTimeout(6000);
  const vypnute = await log();
  await page.reload();
  await page.getByRole('tab', { name: 'Nastavenia' }).first().click({ timeout: 20000 });
  const ulozene = await page.evaluate(() => localStorage.getItem('zvieratka:zvuky'));
  await page.getByText('Zapnuté').first().click();
  await page.waitForTimeout(400);
  const zapnute = await log();

  // priebehy (obálky) všetkých WAV
  const subory = (await readdir('assets/sounds')).filter((f) => f.endsWith('.wav')).sort();
  const priebehy = [];
  for (const f of subory) {
    const b = await readFile(join('assets/sounds', f));
    const n = (b.length - 44) / 2, W = 250, sty = [];
    for (let x = 0; x < W; x++) {
      let mx = 0;
      for (let i = Math.floor((x * n) / W); i < Math.floor(((x + 1) * n) / W); i++) mx = Math.max(mx, Math.abs(b.readInt16LE(44 + i * 2)) / 32767);
      sty.push(mx);
    }
    priebehy.push({ f, s: (n / 22050).toFixed(2), sty });
  }
  const svg = (p) => `<svg width="250" height="50"><path d="${p.sty.map((v, x) => `M${x} ${25 - v * 23}V${25 + v * 23}`).join('')}" stroke="#e8b84a" stroke-width="1"/></svg>`;
  const html = `<body style="margin:0;background:#111;display:flex;gap:8px;font:13px sans-serif;color:#eee;padding:6px">
    <div><img src="data:image/jpeg;base64,${terarium}" width="300"><div>terárium: ${[...new Set(zaznam)].join(', ')}</div></div>
    <div><img src="data:image/jpeg;base64,${nastavenia}" width="300"><div>Nastavenia → Zvuky</div></div>
    <div>${priebehy.map((p) => `<div>${p.f} · ${p.s} s</div>${svg(p)}`).join('')}</div></body>`;
  const p2 = await browser.newPage({ viewport: { width: 880, height: 640 } });
  await p2.setContent(html);
  await p2.screenshot({ path: out, type: 'jpeg', quality: 75, fullPage: true });
  const vysledok = { poTuku, zaznam, vypnute, zapnute, ulozene, wavy: [...wavy], errors };
  console.log(JSON.stringify(vysledok));
  await browser.close();
  server.close();
  const chyby = [];
  if (!poTuku.includes('sklo')) chyby.push('ťuk bez zvuku');
  for (const z of ['cvrlik', 'suchot', 'jazyk']) if (!zaznam.includes(z)) chyby.push(`chýba ${z}`);
  if (vypnute.length) chyby.push('vypnuté, a predsa hrá');
  if (!zapnute.includes('sklo')) chyby.push('zapnutie bez ukážky');
  if (!ulozene || JSON.parse(ulozene).zapnute !== false) chyby.push('vypnutie sa neuložilo');
  if (!wavy.has('sklo')) chyby.push('sklo.wav sa nenačítal');
  if (errors.length) chyby.push(...errors);
  if (chyby.length) { console.error(chyby.join('\n')); process.exit(1); }
})();
