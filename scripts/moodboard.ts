// Vygeneruje docs/faza1/moodboard.html z src/art (palety + smer UI).
// Spusti: npx tsx scripts/moodboard.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { PALETY } from '../src/art/palettes';
import { SMERY, ZVOLENY_SMER, PISMO, TVAR } from '../src/art/ui';

const data = JSON.stringify({ palety: PALETY, smery: SMERY, zvoleny: ZVOLENY_SMER }).replace(/</g, '\\u003c');
const noc = SMERY.find((s) => s.id === ZVOLENY_SMER)!;

const html = `<!DOCTYPE html>
<html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Terárium v skle</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,650&family=Atkinson+Hyperlegible:wght@400;700&display=swap" rel="stylesheet">
<style>
/* VOICE: suchý, presný, trochu hravý — vzorkovník sklárskej dielne.
   IDEA: kostolné okno v noci; každá paleta je jedna vitrážová jašterica na tmavom podklade.
   PICTURE: veľká sklenená jašterica s posuvníkmi teploty a veku, pod ňou vzorkovník 21 paliet.
   COLOUR and TYPE: ${noc.pozadie} olovená noc, sklo nesie farbu, jantár ${noc.akcent} ako akcent; ${PISMO.nadpis} + ${PISMO.text}.
   LAYOUT: hero s jaštericou cez celú šírku, potom mriežka kariet, smer appky, pravidlá skla, písmo, podklad, zdroje. */
:root{color-scheme:dark;--bg:${noc.pozadie};--card:${noc.karta};--lead:${noc.olovo};--ink:${noc.text};--mute:${noc.textTichy};--acc:${noc.akcent}}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 '${PISMO.text}',system-ui,sans-serif;overflow-x:clip}
h1,h2,h3{font-family:'${PISMO.nadpis}',Georgia,serif;font-weight:650;line-height:1.08;margin:0 0 .4em;text-wrap:balance}
h1{font-size:clamp(34px,5vw,52px)}h2{font-size:clamp(26px,3.2vw,34px)}h3{font-size:20px}
p{max-width:68ch;margin:.3em 0 .8em}.mute{color:var(--mute)}
.band{padding:clamp(28px,4vw,56px) max(5vw,16px);max-width:1240px;margin:0 auto}
.scroll{display:flex;gap:18px;overflow-x:auto;padding:12px max(5vw,16px);border-bottom:2px solid var(--lead);background:#0e0e13;position:sticky;top:0;z-index:2}
.scroll a{flex:none;color:var(--mute);text-decoration:none;font-size:14px;padding:8px 0}.scroll a:hover{color:var(--ink)}
html{scroll-padding-top:56px}
.hero{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
.fig{position:relative;aspect-ratio:2/1;border:${TVAR.olovo + 1}px solid var(--lead);border-radius:${TVAR.polomer + 4}px;overflow:hidden;background:#000}
.fig canvas{position:absolute;inset:0;width:100%;height:100%}
.ctl{display:flex;flex-wrap:wrap;gap:14px 26px;align-items:center}
.ctl label{display:flex;gap:10px;align-items:center;font-size:15px}
input[type=range]{width:min(220px,60vw);accent-color:var(--acc);height:44px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
button{font:inherit;color:var(--ink);background:var(--card);border:${TVAR.olovo}px solid #2c2c36;border-radius:${TVAR.polomer}px;min-height:44px;padding:0 16px;cursor:pointer}
button[aria-pressed=true]{border-color:var(--acc);color:var(--acc)}
button:focus-visible,.pal:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;margin-top:14px}
.pal{background:var(--card);border:${TVAR.olovo}px solid #2a2a33;border-radius:${TVAR.polomer}px;overflow:hidden;cursor:pointer;text-align:left;padding:0;display:block;width:100%}
.pal[aria-current=true]{border-color:var(--acc)}
.pal canvas{display:block;width:100%;aspect-ratio:2/1}
.pal .t{padding:10px 12px 12px}.pal .t b{font-family:'${PISMO.nadpis}',serif;font-size:18px;font-weight:650}
.tag{font-size:13px;color:var(--mute);margin-left:6px}
.sw{display:flex;gap:4px;margin-top:8px}.sw i{flex:1;height:14px;border-radius:3px;border:1px solid #0006}
.src{font-size:13px;color:var(--mute);margin-top:4px}
.phones{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:20px;margin-top:14px}
.ph{border-radius:26px;border:3px solid #000;padding:16px 14px 18px;min-height:420px;display:flex;flex-direction:column;gap:10px;position:relative}
.ph .badge{position:absolute;top:-12px;right:14px;background:var(--acc);color:#1a1206;font-weight:700;font-size:13px;padding:3px 10px;border-radius:999px}
.ph h3{font-size:22px;margin:0}.ph .terr{border-radius:${TVAR.polomer}px;overflow:hidden;aspect-ratio:2/1.15;border:2px solid}
.ph .terr canvas{width:100%;height:100%;display:block}
.ph .task{border-radius:${TVAR.polomer}px;padding:10px 12px;border:${TVAR.olovo}px solid;font-size:15px}
.ph .go{border-radius:${TVAR.polomer}px;padding:12px;text-align:center;font-weight:700;border:${TVAR.olovo}px solid}
.bar{height:8px;border-radius:4px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%}
.rules{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px 28px}
.rules div{border-top:2px solid #2a2a33;padding-top:10px}
.spec{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px}
@media(max-width:700px){.spec{grid-template-columns:minmax(0,1fr)}}
.big{font-family:'${PISMO.nadpis}',serif;font-size:44px;line-height:1.05;font-weight:650}
.icons{display:flex;flex-wrap:wrap;gap:18px;margin-top:10px}.icons figure{margin:0;text-align:center;font-size:13px;color:var(--mute)}
.grounds{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.grounds canvas{width:100%;aspect-ratio:3/2;display:block;border-radius:${TVAR.polomer}px;border:2px solid var(--lead)}
.ok{color:var(--acc);font-weight:700}
a{color:var(--acc)}
@media(prefers-reduced-motion:no-preference){.pal{transition:border-color .2s}}
</style></head><body>
<nav class="scroll"><a href="#jasterica">Jašterica</a><a href="#palety">Palety</a><a href="#smer">Smer appky</a><a href="#sklo">Pravidlá skla</a><a href="#pismo">Písmo a tvary</a><a href="#podklad">Podklad terária</a><a href="#zdroje">Research</a></nav>
<section class="band hero" id="jasterica">
  <div><h1>Terárium v skle</h1>
  <p class="mute">Moodboard a štýlový sprievodca, Fáza 1. Vybral Claude, Erik môže hocičo zmeniť (možnosti sú v <code>docs/OTAZKY.md</code>). Jašterica je zatiaľ len maketa tvaru, skutočný generátor príde vo Fáze 2.</p></div>
  <div class="fig"><canvas id="hero"></canvas></div>
  <div class="ctl">
    <label>Teplota <input type="range" id="t" min="0" max="100" value="60"></label>
    <label>Vek <input type="range" id="v" min="0" max="100" value="0"></label>
    <div class="chips" id="vz"></div>
  </div>
  <p id="info" class="mute"></p>
</section>
<section class="band" id="palety">
  <h2>21 paliet: 12 podľa skutočných jašteríc, 9 vymyslených</h2>
  <p>Ťukni na paletu a ukáže sa hore vo veľkom. Každá má sklo (základ, dva vzory, svetlé sklíčko), brucho, akcent, olovo a podklad.</p>
  <div class="chips" id="flt"><button data-f="all" aria-pressed="true">Všetky</button><button data-f="realna" aria-pressed="false">Reálne</button><button data-f="vymyslena" aria-pressed="false">Vymyslené</button></div>
  <div class="grid" id="grid"></div>
</section>
<section class="band" id="smer">
  <h2>Smer appky: Kostolná noc</h2>
  <p>Tri smery, zvolený je prvý. Sklo svieti len na tmavom, a tmavé pixely na OLED displeji šetria batériu.</p>
  <div class="phones" id="phones"></div>
</section>
<section class="band" id="sklo">
  <h2>Pravidlá skla</h2>
  <div class="rules">
    <div><h3>Olovo</h3><p>Linka medzi sklíčkami ${TVAR.olovoSklo} dp, obrys tela dvojnásobný. Na olove tenký svetlý odlesk vľavo hore, ako skutočný oblúkový profil.</p></div>
    <div><h3>Sklíčka</h3><p>Voronoi bunky, 18–26 dp. Stred sklíčka svetlejší, pri olove tmavšie: tak vyzerá svetlo, ktoré prechádza sklom.</p></div>
    <div><h3>Textúra</h3><p>Jemný šum ±3 % a v každom štvrtom sklíčku bublinka. Katedrálne sklo na chrbte, opálové (mliečne) na bruchu.</p></div>
    <div><h3>Teplota</h3><p>Zdravá jašterica má farby palety. Vyhriata žiari teplým svetlom lampy. Studená bledne do sivomodrej a sklo zmatnie.</p></div>
    <div><h3>Vek</h3><p>Zanedbávaná šedne a sklo praská. Praskliny sú tenké olovené čiary cez sklíčka.</p></div>
    <div><h3>Vzory</h3><p>Pásy, škvrny, oká, labyrint, mramor. Tu sú len napodobnené, vo Fáze 2 ich vypočíta reaction-diffusion raz pri narodení.</p></div>
  </div>
</section>
<section class="band" id="pismo">
  <h2>Písmo, tvary, ikony</h2>
  <div class="spec">
    <div><div class="big">Bakalárka mi dnes nechutí.</div><p class="mute">${PISMO.nadpis} 650: mená jašteríc, nadpisy, trofeje.</p>
      <p style="font-size:17px">Tebe tiež nie, vidím. Teplota 31,4 °C, vek 6 dní.</p><p class="mute">${PISMO.text}: texty, tlačidlá, čísla. Navrhnuté pre čitateľnosť, číslice sa nepletú.</p></div>
    <div><p>Tlačidlá a karty sú sklíčka: polomer ${TVAR.polomer} dp, olovený rám ${TVAR.olovo} dp, dotyk aspoň ${TVAR.dotyk} dp. Žiadne emoji, ikony sú olovené obrysy so sklenenou výplňou.</p>
      <div class="icons" id="icons"></div></div>
  </div>
</section>
<section class="band" id="podklad">
  <h2>Podklad terária</h2>
  <p>Pohľad zhora. Zvolená je tmavá hrabanka: sklo na nej svieti a vie neskôr zarásť machom alebo zošednúť.</p>
  <div class="grounds" id="grounds"></div>
</section>
<section class="band" id="zdroje">
  <h2>Research</h2>
  <p>Farby jašteríc skladajú tri vrstvy buniek: žlté a červené pigmenty (xantofóry), štruktúrna modrá z kryštálikov (iridofóry) a čierny melanín. Zelená je modrá cez žltý filter, preto zelené palety majú modrý akcent a pri chlade blednú do modrošeda. Vitráž: olovené profily, katedrálne, bublinkové a opálové sklo, medená fólia pri Tiffanyho technike (tenšia, teplejšia linka).</p>
  <p class="mute" style="font-size:14px">Zdroje: <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5423961/">chromatofóry v koži gekóna</a>, <a href="https://pubmed.ncbi.nlm.nih.gov/37104475/">zmena farby chvosta scinkov</a>, <a href="https://en.wikipedia.org/wiki/Stained_glass">Stained glass</a>, <a href="https://www.britannica.com/art/stained-glass/Traditional-techniques">Britannica: tradičné techniky</a>, <a href="https://archstglassinc.com/resources/glass-types/">typy skla</a>. Celé poznámky: <code>docs/faza1/RESEARCH.md</code>.</p>
</section>
<script>
{
const D = ${data};
// —— farby (rovnaké pravidlá ako src/art/color.ts a skloPri v palettes.ts) ——
const h2r = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const r2h = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = h2r(a), y = h2r(b); return r2h(x.map((v, i) => v + (y[i] - v) * t)); };
const grey = h => { const [r, g, b] = h2r(h); const y = .299 * r + .587 * g + .114 * b; return r2h([y, y, y]); };
const skloPri = (h, t, v) => { let c = h; c = t < .6 ? mix(c, '#6c7a89', (.6 - t) / .6 * .6) : mix(c, '#fff1cf', (t - .6) / .4 * .18); if (v > 0) c = mix(c, mix(grey(c), '#3a3a3a', .15), v * .7); return c; };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hs = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const hash2 = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + s; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const vnoise = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; const u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
const fbm = (x, y, s) => vnoise(x, y, s) * .6 + vnoise(x * 2.1, y * 2.1, s + 7) * .3 + vnoise(x * 4.3, y * 4.3, s + 13) * .1;

// —— tvar: chrbtica zľava (chvost) doprava (hlava) ——
function body(W, H) {
  const pts = [], N = 60, k = W / 900;
  const prof = s => s < .45 ? .006 + Math.pow(s / .45, 1.4) * .07 : s < .74 ? .076 + Math.sin((s - .45) / .29 * Math.PI) * .012 : s < .8 ? .064 : s < .93 ? .064 + Math.sin((s - .8) / .13 * Math.PI) * .012 : .066 * Math.cos((s - .93) / .07 * Math.PI / 2) + .004;
  for (let i = 0; i <= N; i++) { const s = i / N; pts.push({ s, x: W * (.06 + s * .86), y: H * (.5 + Math.sin(s * 5.2 + .6) * .09 * (1 - s * .7)), r: prof(s) * W }); }
  for (let i = 0; i <= N; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)]; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); pts[i].nx = -dy / l; pts[i].ny = dx / l; }
  const legs = [];
  for (const [s, dir] of [[.5, -1], [.5, 1], [.76, -1], [.76, 1]]) {
    const p = pts[Math.round(s * N)], front = s > .6 ? 1 : -1;
    const hip = [p.x + p.nx * p.r * .7 * dir, p.y + p.ny * p.r * .7 * dir];
    const knee = [hip[0] + p.nx * dir * W * .06 + front * W * .025, hip[1] + p.ny * dir * W * .06];
    const foot = [knee[0] + front * W * .05, knee[1] + p.ny * dir * W * .01 + dir * W * .012];
    legs.push({ hip, knee, foot, w: W * .022, front, dir });
  }
  return { pts, legs, k };
}
function silhouette(ctx, b, grow) {
  const { pts, legs } = b;
  ctx.beginPath();
  pts.forEach((p, i) => { const x = p.x + p.nx * (p.r + grow), y = p.y + p.ny * (p.r + grow); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; ctx.lineTo(p.x - p.nx * (p.r + grow), p.y - p.ny * (p.r + grow)); }
  ctx.closePath(); ctx.fill();
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const l of legs) {
    ctx.lineWidth = l.w + grow * 2; ctx.beginPath(); ctx.moveTo(...l.hip); ctx.lineTo(...l.knee); ctx.lineTo(...l.foot); ctx.stroke();
    ctx.lineWidth = l.w * .38 + grow * 2;
    for (let t = -2; t <= 2; t++) { const a = Math.atan2(l.foot[1] - l.knee[1], l.foot[0] - l.knee[0]) + t * .45; ctx.beginPath(); ctx.moveTo(...l.foot); ctx.lineTo(l.foot[0] + Math.cos(a) * l.w * 1.3, l.foot[1] + Math.sin(a) * l.w * 1.3); ctx.stroke(); }
  }
}
// vzor v súradniciach tela: u pozdĺž, v naprieč (-1..1)
function patternAt(vz, u, v, x, y, s, pal, r) {
  const [g0, g1, g2, g3] = pal.sklo;
  if (Math.abs(v) > .78) return pal.brucho;
  if (r() < .06) return g3;
  const n = fbm(x, y, s);
  switch (vz) {
    case 'pasy': { const b = Math.sin(u * 46 + n * 2.5); if (pal.id === 'scink-modrochvosty') { if (u < .4) return g2; return Math.abs(v) < .14 || Math.abs(Math.abs(v) - .5) < .1 ? g1 : g0; } return b > .45 ? g1 : b < -.85 ? g2 : g0; }
    case 'skvrny': { const m = fbm(x * 1.8, y * 1.8, s + 3); return m > .62 ? g1 : m < .3 ? g2 : g0; }
    case 'oka': { const cx = Math.round(u * 14) / 14, cy = Math.round(v * 2) / 2; const d = Math.hypot((u - cx) * 14, (v - cy) * 2.2); return d < .22 ? g2 : d < .42 ? g1 : g0; }
    case 'labyrint': { const m = fbm(x * 2.2, y * 2.2, s + 5); return Math.abs(m - .5) < .07 ? g1 : m > .7 ? g2 : g0; }
    default: { const m = Math.sin(u * 22 + n * 9 + v * 2); return m > .55 ? g2 : m < -.6 ? g1 : g0; }
  }
}
function drawLizard(cv, pal, o) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(200, Math.round(cv.clientWidth * dpr)), H = Math.round(W / 2);
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), b = body(W, H), k = W / 900, lw = Math.max(1.6, 2.6 * k * 1.4);
  const seed = hs(pal.id + (o.seed || ''));
  ctx.fillStyle = o.ground || pal.podklad; ctx.fillRect(0, 0, W, H);
  // tieň (pohľad zhora)
  ctx.save(); ctx.translate(W * .012, H * .03); ctx.globalAlpha = .45; ctx.fillStyle = ctx.strokeStyle = '#000'; ctx.filter = 'blur(' + Math.round(6 * k * 2) + 'px)'; silhouette(ctx, b, 0); ctx.restore();
  // masky
  const mk = g => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; silhouette(x, b, g); return x.getImageData(0, 0, W, H).data; };
  const inner = mk(0), outer = mk(lw * 1.3);
  // semienka skla: mriežka s posunom
  const cs = Math.max(9, 22 * k * 1.5), gw = Math.ceil(W / cs) + 1, gh = Math.ceil(H / cs) + 1, r = rng(seed);
  const sx = new Float32Array(gw * gh), sy = new Float32Array(gw * gh), col = [], bub = [];
  const near = (x, y) => { let best = 1e9, bi = 0; for (let i = 0; i < b.pts.length; i += 2) { const p = b.pts[i], d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < best) { best = d; bi = i; } } return b.pts[bi]; };
  const t = o.teplota, v = o.vek;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const id = j * gw + i, x = (i + .15 + r() * .7) * cs, y = (j + .15 + r() * .7) * cs; sx[id] = x; sy[id] = y;
    const p = near(x, y), vv = ((x - p.x) * p.nx + (y - p.y) * p.ny) / Math.max(1, p.r);
    let c = patternAt(o.vzor, p.s, vv, x / W * 9, y / W * 9, seed, pal, r);
    if (p.s > .955 && Math.abs(vv) < .5) c = mix(c, '#000000', .25);
    col.push(h2r(skloPri(c, t, v))); bub.push(r() < .25 ? [x + (r() - .5) * cs * .5, y + (r() - .5) * cs * .5, cs * (.06 + r() * .06)] : null);
  }
  const lead = h2r(pal.olovo), img = ctx.getImageData(0, 0, W, H), d = img.data, cracks = v > .45;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = (y * W + x) * 4; if (!outer[q + 3]) continue;
    if (!inner[q + 3]) { d[q] = lead[0]; d[q + 1] = lead[1]; d[q + 2] = lead[2]; d[q + 3] = 255; continue; }
    const gi = Math.floor(x / cs), gj = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, i1 = 0, i2 = 0;
    for (let jj = gj - 1; jj <= gj + 1; jj++) for (let ii = gi - 1; ii <= gi + 1; ii++) { if (ii < 0 || jj < 0 || ii >= gw || jj >= gh) continue; const id = jj * gw + ii, dd = (sx[id] - x) ** 2 + (sy[id] - y) ** 2; if (dd < d1) { d2 = d1; i2 = i1; d1 = dd; i1 = id; } else if (dd < d2) { d2 = dd; i2 = id; } }
    const sep = Math.hypot(sx[i2] - sx[i1], sy[i2] - sy[i1]) || 1, edge = (d2 - d1) / (2 * sep);
    let c;
    if (edge < lw / 2) { const hl = (sx[i2] - sx[i1]) + (sy[i2] - sy[i1]) < 0 && edge > lw * .2 ? 26 : 0; c = [lead[0] + hl, lead[1] + hl, lead[2] + hl]; }
    else {
      const base = col[i1], f = .74 + .3 * Math.min(1, (edge - lw / 2) / (cs * .45)) + (vnoise(x * .35, y * .35, seed) - .5) * .06 + (t > .6 ? (t - .6) * .25 : 0);
      c = base.map(ch => ch * f);
      const bb = bub[i1]; if (bb) { const dr = Math.hypot(x - bb[0], y - bb[1]); if (dr < bb[2]) c = c.map(ch => ch + 60 * (1 - dr / bb[2])); }
      if (cracks && Math.abs(Math.sin((x * .7 + y * .4) / cs * 3 + i1) * cs) < lw * .25 && hash2(i1, 3, seed) < (v - .45) * 1.6) c = lead;
    }
    d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // oči
  const hp = b.pts[Math.round(b.pts.length * .955)];
  for (const sgn of [-1, 1]) { const ex = hp.x + hp.nx * hp.r * .62 * sgn, ey = hp.y + hp.ny * hp.r * .62 * sgn, er = W * .0085;
    ctx.fillStyle = pal.olovo; ctx.beginPath(); ctx.arc(ex, ey, er + lw, 0, 7); ctx.fill();
    ctx.fillStyle = skloPri(pal.akcent, t, v); ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.fillRect(ex - er * .18, ey - er * .8, er * .36, er * 1.6); }
  // teplo lampy zhora
  if (t > .65) { const g = ctx.createRadialGradient(W * .6, H * .4, 0, W * .6, H * .4, W * .5); g.addColorStop(0, 'rgba(255,200,120,' + ((t - .65) * .45) + ')'); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
}

// —— stav a UI ——
const st = { pal: D.palety.find(p => p.id === 'katedrala'), vzor: null, f: 'all' };
const $ = s => document.querySelector(s);
const VZ = { pasy: 'Pásy', skvrny: 'Škvrny', oka: 'Oká', labyrint: 'Labyrint', mramor: 'Mramor' };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function hero() {
  const vz = st.vzor || st.pal.vzory[0];
  $('#vz').innerHTML = Object.entries(VZ).map(([k, n]) => '<button data-v="' + k + '" aria-pressed="' + (k === vz) + '">' + n + '</button>').join('');
  drawLizard($('#hero'), st.pal, { vzor: vz, teplota: $('#t').value / 100, vek: $('#v').value / 100 });
  $('#info').textContent = st.pal.nazov + ' · ' + (st.pal.druh === 'realna' ? 'reálna: ' : 'vymyslená: ') + st.pal.zdroj + ' · vzor ' + VZ[vz].toLowerCase() + ' · teplota ' + $('#t').value + ' %, vek ' + $('#v').value + ' %';
}
function grid() {
  const list = D.palety.filter(p => st.f === 'all' || p.druh === st.f);
  $('#grid').innerHTML = list.map(p => '<button class="pal" data-id="' + esc(p.id) + '" aria-current="' + (p === st.pal) + '"><canvas></canvas><div class="t"><b>' + esc(p.nazov) + '</b><span class="tag">' + (p.druh === 'realna' ? 'reálna' : 'vymyslená') + ' · ' + p.vzory.map(v => VZ[v].toLowerCase()).join(', ') + '</span><div class="src">' + esc(p.zdroj) + '</div><div class="sw">' + [...p.sklo, p.brucho, p.akcent, p.olovo].map(c => '<i style="background:' + c + '" title="' + c + '"></i>').join('') + '</div></div></button>').join('');
  [...document.querySelectorAll('.pal')].forEach((el, i) => drawLizard(el.querySelector('canvas'), list[i], { vzor: list[i].vzory[0], teplota: .6, vek: 0 }));
}
function phones() {
  const P = { noc: 'katedrala', herbar: 'murova', dzungla: 'anolis' };
  $('#phones').innerHTML = D.smery.map(s => '<div class="ph" style="background:' + s.pozadie + ';color:' + s.text + '">' + (s.id === D.zvoleny ? '<span class="badge">Zvolené</span>' : '') +
    '<h3 style="color:' + s.text + '">' + esc(s.nazov) + '</h3><div style="font-size:13px;color:' + s.textTichy + '">' + esc(s.popis) + '</div>' +
    '<div class="terr" style="border-color:' + s.olovo + '"><canvas data-p="' + P[s.id] + '" data-g="' + s.terarium + '"></canvas></div>' +
    '<div class="task" style="background:' + s.karta + ';border-color:' + s.olovo + '"><b>Bakalárka</b><div style="font-size:13px;color:' + s.textTichy + '">keď dopijem kávu → napíšem 1 odsek</div><div class="bar" style="background:' + s.olovo + '"><i style="width:68%;background:' + s.teplo + '"></i></div></div>' +
    '<div class="task" style="background:' + s.karta + ';border-color:' + s.olovo + '"><b>Gitara</b><div class="bar" style="background:' + s.olovo + '"><i style="width:22%;background:' + s.chlad + '"></i></div></div>' +
    '<div class="go" style="background:' + s.akcent + ';border-color:' + s.olovo + ';color:' + s.pozadie + '">▶ Začínam</div></div>').join('');
  document.querySelectorAll('.ph canvas').forEach(c => { const p = D.palety.find(x => x.id === c.dataset.p); drawLizard(c, p, { vzor: p.vzory[0], teplota: .65, vek: 0, ground: c.dataset.g }); });
}
function icons() {
  const L = '#0a0a0d', I = (n, svg) => '<figure><svg width="56" height="56" viewBox="0 0 56 56" fill="none" stroke="' + L + '" stroke-width="2.6" stroke-linejoin="round">' + svg + '</svg><figcaption>' + n + '</figcaption></figure>';
  $('#icons').innerHTML = [
    I('vajíčko', '<path d="M28 6c10 0 17 14 17 26a17 17 0 0 1-34 0C11 20 18 6 28 6z" fill="#e8d9b0"/><path d="M12 30l8-5 7 6 8-7 9 5" /><path d="M20 25l3-9M35 24l-2-10"/>'),
    I('teplota', '<path d="M23 8a5 5 0 0 1 10 0v26a10 10 0 1 1-10 0z" fill="#3a3a44"/><path d="M28 18v22" stroke="#f07a3a" stroke-width="5"/><circle cx="28" cy="42" r="6" fill="#f07a3a"/>'),
    I('trofej', '<circle cx="28" cy="26" r="17" fill="#1f3fa8"/><path d="M28 9v34M11 26h34M16 14l24 24M40 14L16 38"/><circle cx="28" cy="26" r="7" fill="#e8a317"/><path d="M20 42l-4 10 12-5 12 5-4-10" fill="#b3122e"/>'),
    I('list', '<path d="M10 10h28l8 8v30H10z" fill="#efe8dc"/><path d="M38 10v8h8M16 26h24M16 33h24M16 40h14"/>'),
    I('cvrček', '<ellipse cx="28" cy="30" rx="9" ry="15" fill="#6e5a45"/><path d="M28 18v26"/><circle cx="28" cy="13" r="5" fill="#3b2f20"/><path d="M24 10L14 2M32 10l10-8M19 30l-9-6M37 30l9-6M20 40l-8 10M36 40l8 10"/>')].join('');
}
function grounds() {
  const G = [['Tmavá hrabanka (zvolené)', '#1b1814', ['#2a2219', '#3a2a18', '#151210'], .6], ['Piesok', '#cdb68a', ['#bfa576', '#ddc89e', '#a98f62'], .5], ['Mach a kôra', '#1d2a1a', ['#2e4424', '#3d5a2c', '#14200f'], .7]];
  $('#grounds').innerHTML = G.map(g => '<figure style="margin:0"><canvas></canvas><figcaption class="mute" style="margin-top:6px">' + g[0] + '</figcaption></figure>').join('');
  document.querySelectorAll('#grounds canvas').forEach((c, i) => { const g = G[i], W = c.width = 480, H = c.height = 320, x = c.getContext('2d'), r = rng(i + 9); x.fillStyle = g[1]; x.fillRect(0, 0, W, H);
    for (let n = 0; n < 900; n++) { x.fillStyle = g[2][n % 3]; x.globalAlpha = g[3] * r(); x.beginPath(); x.ellipse(r() * W, r() * H, 2 + r() * 10, 1 + r() * 4, r() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; });
}
$('#t').addEventListener('input', hero); $('#v').addEventListener('input', hero);
$('#vz').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.vzor = b.dataset.v; hero(); } });
$('#grid').addEventListener('click', e => { const b = e.target.closest('.pal'); if (!b) return; st.pal = D.palety.find(p => p.id === b.dataset.id); st.vzor = null; document.querySelectorAll('.pal').forEach(x => x.setAttribute('aria-current', x === b)); hero(); $('#jasterica').scrollIntoView({ behavior: 'smooth' }); });
$('#flt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.f = b.dataset.f; document.querySelectorAll('#flt button').forEach(x => x.setAttribute('aria-pressed', x === b)); grid(); });
let rt; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(hero, 120); }); ro.observe($('#hero'));
hero(); grid(); phones(); icons(); grounds();
window.__hotovo = true;
}
</script></body></html>
`;

mkdirSync('docs/faza1', { recursive: true });
writeFileSync('docs/faza1/moodboard.html', html);
console.log('docs/faza1/moodboard.html', (html.length / 1024).toFixed(1), 'KB');
