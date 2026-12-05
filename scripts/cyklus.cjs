// Fáza 4: webový test celého cyklu na migrovaných v1 dátach.
// v1 dáta v localStorage → migrácia → nová úloha (vajíčko) → ▶ Začínam (liahnutie) → Hotovo (trofej).
// Overí aj, že v1 kľúč ostal nedotknutý a vznikla záloha. Výstup: zložený screenshot docs/faza4/cyklus.jpg
// Použitie: node scripts/cyklus.cjs [výstup.jpg]  (najprv npm run web:export)
const TAB = { '🦎 Terárium': 'Terárium', '📜 Úlohy': 'Úlohy', '🏅 Vitrína': 'Vitrína', '⚙ Nastavenia': 'Nastavenia' }; // Fáza 10: taby majú ikony, nie emoji
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile, mkdir } = require('node:fs/promises');
const { extname, join, dirname } = require('node:path');

const H = 3600000, D = 24 * H;
const now = Date.now();
const V1 = {
  version: 1,
  pet: { id: 'p', name: 'Bubo', seed: 42, bornAt: now - 5 * D, health: 72, healthAt: now - H, traits: { skola: 2, hudba: 0, sport: 1, praca: 0, domacnost: 0 } },
  tasks: [
    { id: 'a', when: 'po obede', what: 'Kapitola 2 bakalárky', category: 'skola', due: now + D, createdAt: now - D, startedAt: now - 3 * H },
    { id: 'b', when: '', what: 'Beh 3 km', category: 'sport', due: now - 2 * H, createdAt: now - D, startedAt: now - 5 * H },
    { id: 'c', when: 'večer', what: 'Akordy G a C', category: 'hudba', due: now + 2 * D, createdAt: now - D },
    { id: 'd', when: '', what: 'Vysávať', category: 'domacnost', due: now + 3 * H, createdAt: now - D },
    { id: 'e', when: '', what: 'Hotová vec', category: 'praca', due: now - D, createdAt: now - 2 * D, startedAt: now - D, doneAt: now - D },
  ],
  log: [{ type: 'done', at: now - D, taskId: 'e', onTime: true, category: 'praca' }],
  graveyard: [{ name: 'Fifo', seed: 7, bornAt: now - 30 * D, diedAt: now - 20 * D, cause: 'nuda (nič si nerobil)' }],
};
const RAW = JSON.stringify(V1);

(async () => {
  const out = process.argv[2] ?? 'docs/faza4/cyklus.jpg';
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
  const chyby = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // Fáza 7: počasie (Open-Meteo) je z cloudu blokované → prázdna odpoveď, nech v konzole nie je sieťová chyba
  await page.route(/open-meteo\.com/, (r) => r.fulfill({ contentType: 'application/json', body: '{}' }));
  await page.addInitScript((raw) => { if (!localStorage.getItem('zvieratka:v1')) localStorage.setItem('zvieratka:v1', raw); }, RAW);
  await page.goto(`http://localhost:${port}/`);
  const shots = [];
  const snimka = async (popis) => shots.push({ popis, b64: (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64') });
  const over = (ok, co) => { if (!ok) chyby.push(co); };
  const klik = (t, exact = false) => (TAB[t] ? page.getByRole('tab', { name: TAB[t] }) : page.getByText(t, { exact })).first().click({ timeout: 20000 });

  // 1. migrácia
  await page.getByText('Dáta z v1 som preniesol', { exact: false }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(5000);
  await snimka('1. po migrácii z v1');
  const ls = await page.evaluate(() => ({ v1: localStorage.getItem('zvieratka:v1'), z: localStorage.getItem('zvieratka:v1:zaloha'), v2: localStorage.getItem('zvieratka:v2') }));
  over(ls.v1 === RAW, 'v1 kľúč sa zmenil');
  over(ls.z === RAW, 'chýba záloha v1');
  const v2 = JSON.parse(ls.v2 ?? '{}');
  over(v2.version === 2 && v2.ulohy?.length === 4, `v2 má ${v2.ulohy?.length} úloh, čakal som 4`);
  over(v2.ulohy?.filter((u) => u.jasterica.vylahnuta).length === 2, 'začaté úlohy nemajú jaštericu');
  over(v2.hroby?.length === 1 && v2.v1?.hotoveUlohy?.length === 1, 'cintorín/archív v1');
  await klik('ťukni a zmizne');

  // 2. zoznam úloh
  await klik('📜 Úlohy');
  await page.waitForTimeout(500);
  await snimka('2. úlohy (migrované)');

  // 3. nová úloha
  await klik('+ Nová úloha (vajíčko)');
  await page.getByTestId('nazov').fill('Napísať úvod');
  await klik('Zajtra', true);
  await snimka('3. nová úloha');
  await klik('🥚 Položiť vajíčko');
  await page.waitForTimeout(400);
  const poVytvoreni = await page.evaluate(() => JSON.parse(localStorage.getItem('zvieratka:v2')).ulohy.length);
  over(poVytvoreni === 5, 'úloha sa neuložila');
  await klik('ťukni a zmizne');

  // 4. ▶ Začínam → liahnutie
  await klik('Napísať úvod');
  await page.waitForTimeout(400);
  await snimka('4. karta vajíčka');
  await klik('▶ Začínam (vyliahne sa)');
  await page.waitForTimeout(600);
  await snimka('5. ▶ Začínam: liahnutie');
  const vyliahnuta = await page.evaluate(() => JSON.parse(localStorage.getItem('zvieratka:v2')).ulohy.find((u) => u.nazov === 'Napísať úvod').jasterica.vylahnuta);
  over(!!vyliahnuta, 'nevyliahla sa');
  await klik('Zavrieť (začaté sa počíta)');

  // 5. terárium s novou jaštericou
  await klik('🦎 Terárium');
  await page.waitForTimeout(4000);
  await snimka('6. terárium: 3 jašterice, 2 vajíčka');

  // 6. hotovo → sloboda + trofej
  await klik('📜 Úlohy');
  await klik('Napísať úvod');
  await klik('✓ Hotovo');
  await page.waitForTimeout(400);
  const d = await page.evaluate(() => JSON.parse(localStorage.getItem('zvieratka:v2')));
  over(d.trofeje.length === 1 && d.ulohy.find((u) => u.nazov === 'Napísať úvod').hotovo, 'hotovo/trofej');
  over(d.ulohy.find((u) => u.nazov === 'Napísať úvod').jasterica.cvrcky === 2, 'rozlúčkové cvrčky');
  await snimka('7. hotovo: trofej, rozlúčkové cvrčky');
  await klik('ťukni a zmizne');

  // 6b. Fáza 5: v teráriu zje rozlúčkové cvrčky (alebo jej ich ukradnú) a odíde na slobodu
  await klik('🦎 Terárium');
  // v noci (podľa rozvrhu) jašterice spia a cvrčky počkajú do rána → test vynúti deň (🧪 Deň), inak by závisel od hodiny
  await klik('🧪');
  await klik('Deň', true);
  await page.waitForTimeout(2500);
  await snimka('7b. cvrčky v teráriu');
  const odisla = await page.waitForFunction(() => {
    const x = JSON.parse(localStorage.getItem('zvieratka:v2'));
    const u = x.ulohy.find((v) => v.nazov === 'Napísať úvod');
    return u.jasterica.odisla && u.jasterica.cvrcky === 0;
  }, null, { timeout: 180000, polling: 1000 }).then(() => true).catch(() => false);
  over(odisla, 'zjedla cvrčky a odišla na slobodu');
  await snimka('7c. po hostine odišla');

  // 7. nastavenia
  await klik('⚙ Nastavenia');
  await page.waitForTimeout(400);
  await snimka('8. nastavenia');

  const html = `<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(4,300px);gap:6px;font:13px sans-serif;color:#eee">${shots
    .map((s) => `<div><img src="data:image/jpeg;base64,${s.b64}" width="300"><div style="padding:2px 4px">${s.popis}</div></div>`)
    .join('')}</body>`;
  const p2 = await browser.newPage({ viewport: { width: 4 * 306, height: Math.ceil(shots.length / 4) * 626 } });
  await p2.setContent(html);
  await mkdir(dirname(out), { recursive: true });
  await p2.screenshot({ path: out, type: 'jpeg', quality: 70 });
  console.log(JSON.stringify({ chyby, errors }));
  await browser.close();
  server.close();
  if (errors.length || chyby.length) process.exit(1);
})();
