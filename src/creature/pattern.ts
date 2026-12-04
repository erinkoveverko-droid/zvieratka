// Vzor kože simuláciou reaction-diffusion (Gray-Scott), počíta sa raz pri narodení.
// Mriežka je „valec“ okolo tela: u = pozdĺž chrbtice (0 hlava … 1 koniec chvosta),
// v = obvod tela (0.5 = chrbát). Obe osi sa ovíjajú, aby vzor nemal švy.

import type { Vzor } from '../art/palettes';
import { rng } from '../logic/random';

export type VzorKoze = {
  typ: Vzor;
  gw: number;
  gh: number;
  /** Koncentrácia B, 0–1 (po normalizácii). */
  b: Float32Array;
  /** Prahy: hodnota ≥ prah[0] = vzor, ≥ prah[1] = druhý vzor (stred oka, žila mramoru). */
  prah: [number, number];
};

// Difúzia zmenšená, aby útvary mali ~4–6 buniek (malá mriežka = rýchle na mobile).
const D_MIERKA = 0.3;

type Param = { f: number; k: number; da: number; db: number; anizo: number; kroky: number };

// Klasické parametre (Pearson / Sims), da/db zmenšené → menšie škvrny na malej mriežke.
const PARAM: Record<Vzor, Param> = {
  skvrny: { f: 0.035, k: 0.065, da: 0.2, db: 0.1, anizo: 1, kroky: 2000 },
  oka: { f: 0.03, k: 0.062, da: 0.2, db: 0.1, anizo: 1, kroky: 2000 },
  labyrint: { f: 0.029, k: 0.057, da: 0.2, db: 0.1, anizo: 1, kroky: 2000 },
  pasy: { f: 0.04, k: 0.06, da: 0.2, db: 0.1, anizo: 0.45, kroky: 2000 },
  mramor: { f: 0.03, k: 0.055, da: 0.2, db: 0.1, anizo: 0.7, kroky: 2000 },
};

const PRAHY: Record<Vzor, [number, number]> = {
  skvrny: [0.45, 2],
  oka: [0.3, 0.7],
  labyrint: [0.45, 2],
  pasy: [0.45, 2],
  mramor: [0.35, 0.7],
};

/**
 * gw × gh mriežka, mierka 0.7–1.3 (väčšia = väčšie fľaky).
 * anizo < 1 = pomalšia difúzia pozdĺž tela → priečne pásy.
 */
export function makeVzor(typ: Vzor, seed: number, gw = 56, gh = 20, mierka = 1): VzorKoze {
  const p = PARAM[typ];
  const r = rng(seed ^ 0x5eed);
  const n = gw * gh;
  let A = new Float32Array(n).fill(1);
  let B = new Float32Array(n);
  let A2 = new Float32Array(n);
  let B2 = new Float32Array(n);
  // Zárodky: riedky náhodný šum B všade → vzor vznikne naraz po celom tele.
  const blokov = Math.round(n / 30);
  for (let z = 0; z < blokov; z++) {
    const cx = Math.floor(r() * gw);
    const cy = Math.floor(r() * gh);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const i = ((cy + dy + gh) % gh) * gw + ((cx + dx + gw) % gw);
        A[i] = 0.5;
        B[i] = 0.25 + r() * 0.05;
      }
  }

  const s = D_MIERKA * mierka; // väčšia difúzia = väčšie útvary
  const dax = p.da * s * p.anizo;
  const dbx = p.db * s * p.anizo;
  const day = p.da * s;
  const dby = p.db * s;
  const { f, k } = p;
  for (let it = 0; it < p.kroky; it++) {
    for (let y = 0; y < gh; y++) {
      const ym = ((y - 1 + gh) % gh) * gw;
      const yp = ((y + 1) % gh) * gw;
      const y0 = y * gw;
      for (let x = 0; x < gw; x++) {
        const xm = x === 0 ? gw - 1 : x - 1;
        const xp = x === gw - 1 ? 0 : x + 1;
        const i = y0 + x;
        const a = A[i];
        const b = B[i];
        // 5-bodový laplace s anizotropiou (x = pozdĺž tela)
        const la = dax * (A[y0 + xm] + A[y0 + xp] - 2 * a) + day * (A[ym + x] + A[yp + x] - 2 * a);
        const lb = dbx * (B[y0 + xm] + B[y0 + xp] - 2 * b) + dby * (B[ym + x] + B[yp + x] - 2 * b);
        const abb = a * b * b;
        A2[i] = a + la - abb + f * (1 - a);
        B2[i] = b + lb + abb - (k + f) * b;
      }
    }
    let t = A; A = A2; A2 = t;
    t = B; B = B2; B2 = t;
  }
  // normalizácia na 0–1
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < n; i++) {
    if (B[i] < lo) lo = B[i];
    if (B[i] > hi) hi = B[i];
  }
  const span = hi - lo || 1;
  for (let i = 0; i < n; i++) B[i] = (B[i] - lo) / span;
  return { typ, gw, gh, b: B, prah: PRAHY[typ] };
}

/** Bilineárne vzorkovanie (u, v v 0–1, ovíjané). */
export function vzorAt(vz: VzorKoze, u: number, v: number): number {
  const x = (((u * vz.gw) % vz.gw) + vz.gw) % vz.gw;
  const y = (((v * vz.gh) % vz.gh) + vz.gh) % vz.gh;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = (x0 + 1) % vz.gw;
  const y1 = (y0 + 1) % vz.gh;
  const fx = x - x0;
  const fy = y - y0;
  const b = vz.b;
  const top = b[y0 * vz.gw + x0] * (1 - fx) + b[y0 * vz.gw + x1] * fx;
  const bot = b[y1 * vz.gw + x0] * (1 - fx) + b[y1 * vz.gw + x1] * fx;
  return top * (1 - fy) + bot * fy;
}

/** Trieda sklíčka: 0 základ, 1 vzor, 2 druhý vzor. */
export function triedaVzoru(vz: VzorKoze, hodnota: number): 0 | 1 | 2 {
  if (hodnota >= vz.prah[1]) return 2;
  if (hodnota >= vz.prah[0]) return 1;
  return 0;
}
