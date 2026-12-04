// Vitrážové sklo tela (Fáza 2). Počíta sa raz pri narodení do textúry v „narovnanom“
// priestore tela: x = s (pozdĺž chrbtice), y = naprieč. Sklíčka = Voronoi bunky, ktoré
// ešte rozreže obrys vzoru kože; medzi nimi olovo. Teplota a vek menia len farby
// (vyfarbi), geometria ostáva — to je lacné, dá sa volať pri zmene posuvníka.

import { mix, hexToRgb } from '../art/color';
import { paleta as najdiPaletu, skloPri, PALETY, type Paleta } from '../art/palettes';
import { rng } from '../logic/random';
import type { Genom } from './genome';
import type { Kostra, Rola } from './skeleton';
import { triedaVzoru, vzorAt, type VzorKoze } from './pattern';

export type Sklo = {
  w: number;
  h: number;
  /** pixelov na jednotku (dp) */
  ppu: number;
  /** y = 0 je v pixeli h/2 */
  region: Int32Array; // -1 = mimo tela
  svetlo: Float32Array; // jas vnútri sklíčka (~0.75–1.35)
  olovo: Float32Array; // pokrytie olovom 0–1
  alfa: Float32Array; // 0–1
  farbyRegionov: string[];
  pocetBuniek: number;
  paleta: Paleta;
};

export const OLOVO_W = 0.85; // dp, medzi sklíčkami
export const OBRYS_W = 1.7; // dp, obrys tela (2×)
const VZOR_W = 0.65;
/** Veľkosť sklíčok (voľba v OTAZKY.md): 0.6 drobné · 1 stredné · 2.6 ako sprievodca (18–26 dp). */
export const MIERKA_SKLICOK = 1;

const hladko = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (i: number, j: number) => {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

export function paletaGenomu(g: Genom): Paleta {
  return najdiPaletu(g.paletaId) ?? PALETY[0];
}

export function makeSklo(gen: Genom, k: Kostra, vz: VzorKoze, ppu = 3): Sklo {
  const pal = paletaGenomu(gen);
  const r = rng(gen.seed ^ 0x6a55);
  const { L, ds } = k;
  const n = k.r.length;
  const rAt = (s: number) => {
    const f = Math.max(0, Math.min(n - 1.001, s / ds));
    const i = Math.floor(f);
    return k.r[i] + (k.r[i + 1] - k.r[i]) * (f - i);
  };

  // ——— semienka buniek (riadky naprieč telom, veľkosť podľa hrúbky) ———
  const sx: number[] = [];
  const sy: number[] = [];
  let s = 0.5;
  while (s < L) {
    const rr = rAt(s);
    const c = Math.min(7.5 * MIERKA_SKLICOK, Math.max(3 * MIERKA_SKLICOK, rr * 0.75 * MIERKA_SKLICOK));
    const m = Math.max(1, Math.round((2 * rr) / c));
    for (let j = 0; j < m; j++) {
      const yy = -rr + ((j + 0.5) * 2 * rr) / m + (r() - 0.5) * (2 * rr / m) * 0.55;
      sx.push(s + (r() - 0.5) * c * 0.5);
      sy.push(yy);
    }
    s += c * (0.8 + r() * 0.35);
  }
  const N = sx.length;
  // mriežka vedier na hľadanie najbližších
  const B = Math.max(8, 8 * MIERKA_SKLICOK);
  const rT = k.rMax + 2;
  const bw = Math.ceil(L / B) + 2;
  const bh = Math.ceil((2 * rT) / B) + 2;
  const vedra: number[][] = Array.from({ length: bw * bh }, () => []);
  const vedro = (x: number, y: number) => Math.min(bh - 1, Math.max(0, Math.floor((y + rT) / B))) * bw + Math.min(bw - 1, Math.max(0, Math.floor(x / B)));
  for (let i = 0; i < N; i++) vedra[vedro(sx[i], sy[i])].push(i);

  // ——— farby regiónov: bunka × trieda vzoru ———
  const farbyRegionov: string[] = new Array(N * 3);
  for (let i = 0; i < N; i++) {
    const rr = rAt(sx[i]) || 1;
    const bok = Math.abs(sy[i]) / rr;
    for (let t = 0; t < 3; t++) {
      let c = pal.sklo[t];
      if (t === 0 && bok < 0.3 && hash(i, 7) < 0.22) c = mix(c, pal.sklo[3], 0.4); // svetlé sklíčka na chrbte
      if (bok > 0.72) c = mix(c, pal.brucho, 0.35); // okraj = brucho
      const sum = (hash(i, t) - 0.5) * 0.06; // ±3 %
      c = sum > 0 ? mix(c, '#ffffff', sum) : mix(c, '#000000', -sum);
      farbyRegionov[i * 3 + t] = c;
    }
  }

  const w = Math.ceil(L * ppu) + 4;
  const h = Math.ceil(2 * rT * ppu);
  const region = new Int32Array(w * h).fill(-1);
  const svetlo = new Float32Array(w * h);
  const olovo = new Float32Array(w * h);
  const alfa = new Float32Array(w * h);

  const H = k.H;
  const vzorF = (ss: number, yy: number) => {
    const rr = rAt(ss) || 0.01;
    const v = 0.5 + Math.asin(Math.max(-1, Math.min(1, yy / rr))) / (2 * Math.PI);
    return vzorAt(vz, ss / L, v) * hladko(H * 0.75, H * 1.2, ss);
  };
  const d = 0.5;

  for (let py = 0; py < h; py++) {
    const y = (py + 0.5) / ppu - rT;
    for (let px = 0; px < w; px++) {
      const x = (px + 0.5) / ppu;
      if (x > L + 1) continue;
      const rr = rAt(x);
      const sklon = (rAt(x + 0.5) - rAt(x - 0.5)) / 1;
      const dEdge = (rr - Math.abs(y)) / Math.sqrt(1 + sklon * sklon);
      const a = Math.min(1, Math.max(0, (dEdge + 0.45) * ppu + 0.5));
      if (a <= 0) continue;
      const idx = py * w + px;
      alfa[idx] = a;

      // dve najbližšie semienka
      const bx = Math.floor(x / B);
      const by = Math.floor((y + rT) / B);
      let i1 = -1, i2 = -1, d1 = Infinity, d2 = Infinity;
      for (let yy = by - 1; yy <= by + 1; yy++) {
        if (yy < 0 || yy >= bh) continue;
        for (let xx = bx - 1; xx <= bx + 1; xx++) {
          if (xx < 0 || xx >= bw) continue;
          for (const i of vedra[yy * bw + xx]) {
            const dd = (sx[i] - x) ** 2 + (sy[i] - y) ** 2;
            if (dd < d1) { d2 = d1; i2 = i1; d1 = dd; i1 = i; }
            else if (dd < d2) { d2 = dd; i2 = i; }
          }
        }
      }
      let dVor = Infinity;
      if (i2 >= 0) {
        const vx = sx[i2] - sx[i1];
        const vy = sy[i2] - sy[i1];
        dVor = (d2 - d1) / (2 * Math.sqrt(vx * vx + vy * vy));
      }

      // vzor a vzdialenosť k jeho obrysu
      const f = vzorF(x, y);
      const fx = (vzorF(x + d, y) - f) / d;
      const fy = (vzorF(x, y + d) - f) / d;
      const gr = Math.sqrt(fx * fx + fy * fy) + 1e-4;
      const trieda = triedaVzoru(vz, f);
      let dVz = Infinity;
      for (const prah of vz.prah) if (prah <= 1) dVz = Math.min(dVz, Math.abs(f - prah) / gr);

      region[idx] = Math.max(0, i1) * 3 + trieda;

      // na tenkom chvoste tenšie olovo, inak by bol celý čierny
      const tenke = Math.min(1, Math.max(0.35, rr / 6));
      const olW = OLOVO_W * tenke;
      const vzW = VZOR_W * tenke;
      const obW = OBRYS_W * tenke;
      const covVor = Math.min(1, Math.max(0, (olW / 2 - dVor) * ppu + 0.5));
      const covVz = Math.min(1, Math.max(0, (vzW / 2 - dVz) * ppu + 0.5));
      const covOb = Math.min(1, Math.max(0, (obW - dEdge) * ppu + 0.5));
      olovo[idx] = Math.max(covVor, covVz, covOb);

      // jas: tmavšie pri olove, svetlo zhora zľava, bublinky
      const dOl = Math.min(dVor - olW / 2, dVz - vzW / 2, dEdge - obW);
      let jas = 0.8 + 0.22 * hladko(0, 2.4 * tenke, dOl) - 0.07 * (y / (rr || 1));
      if (i1 >= 0 && hash(i1, 99) < 0.25) {
        const bxs = sx[i1] + (hash(i1, 5) - 0.5) * 1.5;
        const bys = sy[i1] + (hash(i1, 6) - 0.5) * 1.5;
        const br = 0.45 + hash(i1, 8) * 0.45;
        const db = Math.sqrt((x - bxs) ** 2 + (y - bys) ** 2);
        jas += 0.32 * Math.min(1, Math.max(0, (br - db) * ppu + 0.5));
      }
      svetlo[idx] = jas;
    }
  }
  return { w, h, ppu, region, svetlo, olovo, alfa, farbyRegionov, pocetBuniek: N, paleta: pal };
}

/** RGBA (nepremultiplikované) pre danú teplotu a vek. */
export function vyfarbi(sk: Sklo, teplota: number, vek: number, out?: Uint8Array): Uint8Array {
  const px = sk.w * sk.h;
  const o = out ?? new Uint8Array(px * 4);
  const R = new Float32Array(sk.farbyRegionov.length);
  const G = new Float32Array(sk.farbyRegionov.length);
  const Bl = new Float32Array(sk.farbyRegionov.length);
  sk.farbyRegionov.forEach((hex, i) => {
    const c = hexToRgb(skloPri(hex, teplota, vek));
    R[i] = c.r; G[i] = c.g; Bl[i] = c.b;
  });
  const ol = hexToRgb(sk.paleta.olovo);
  // studené sklo je matné (menší kontrast jasu), vyhriate žiari
  const kontrast = 0.45 + 0.75 * Math.min(1, Math.max(0, teplota));
  const ziara = Math.max(0, teplota - 0.75) * 0.35;
  for (let i = 0; i < px; i++) {
    const a = sk.alfa[i];
    const j = i * 4;
    if (a <= 0) { o[j] = o[j + 1] = o[j + 2] = o[j + 3] = 0; continue; }
    const reg = sk.region[i];
    const jas = 1 + (sk.svetlo[i] - 1) * kontrast + ziara;
    const l = sk.olovo[i];
    const k = 1 - l;
    o[j] = Math.min(255, R[reg] * jas * k + ol.r * l);
    o[j + 1] = Math.min(255, G[reg] * jas * k + ol.g * l);
    o[j + 2] = Math.min(255, Bl[reg] * jas * k + ol.b * l);
    o[j + 3] = a * 255;
  }
  return o;
}

/** Farba kusa skla mimo tela (nohy, golier, rohy…). */
export function farbaRole(p: Paleta, rola: Rola, teplota: number, vek: number): string {
  const zaklad: Record<Rola, string> = {
    noha: mix(p.sklo[0], p.brucho, 0.25),
    akcent: p.akcent,
    vzor: p.sklo[1],
    svetle: p.sklo[3],
    roh: mix(p.sklo[3], '#e8dcc0', 0.5),
    brucho: p.brucho,
  };
  return skloPri(zaklad[rola], teplota, vek);
}
