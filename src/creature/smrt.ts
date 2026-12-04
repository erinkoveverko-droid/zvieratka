// Fáza 6: smrť bez morbídnosti. Stará jašterica sa zapotáca, prevráti na chrbát (bruško hore,
// nožičky skrčené, krížiky namiesto očí) a leží, kým ju Erik prstom neprenesie do hrobu.
// Všetko čisté funkcie: kreslenie si z nich berie len čísla a kostru.
import type { Kostra, Noha, Prst } from './skeleton';
import type { Svet } from './behavior';
import type { Telo } from './motion';

/** Trvanie celej smrti (s): potácanie → prevrátenie s poskokom → dopruženie. */
export const SMRT_S = 2.4;
const POTACANIE = 0.7;
const PREVRAT = 0.9;
/** Pochovanie: telo sa za ~0,9 s scvrkne do jamy. */
export const POCHOVANIE_S = 0.9;

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const hladko = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

export type Prevrat = {
  /** Mierka naprieč telom: 1 = chrbtom hore, -1 = bruchom hore (zrkadlo cez os tela). */
  f: number;
  /** Poskok pri prevrátení 0–1 (zväčšenie a odsadenie tieňa). */
  zdvih: number;
  /** Potácanie: malé natočenie okolo stredu (rad). */
  kyv: number;
  /** Oči: 1 otvorené, 0 zavreté; po prevrátení krížiky. */
  oci: number;
  krizik: boolean;
};

/** Stav prevrátenia v čase t (s) od smrti. t ≥ SMRT_S = leží na chrbte. */
export function prevrat(t: number): Prevrat {
  if (t >= SMRT_S) return { f: -1, zdvih: 0, kyv: 0, oci: 0, krizik: true };
  if (t < POTACANIE) {
    const u = t / POTACANIE;
    return { f: 1, zdvih: 0, kyv: Math.sin(u * Math.PI * 3) * 0.09 * (1 - u * 0.5), oci: 1 - u * 0.7, krizik: false };
  }
  const u = (t - POTACANIE) / PREVRAT;
  if (u < 1) {
    const e = hladko(u);
    return { f: Math.cos(e * Math.PI), zdvih: Math.sin(u * Math.PI), kyv: 0, oci: 0.3 * (1 - u), krizik: u > 0.5 };
  }
  // dopruženie: bruško sa ešte raz-dva zhupne
  const w = (t - POTACANIE - PREVRAT) / (SMRT_S - POTACANIE - PREVRAT);
  return { f: -1 + Math.sin(w * Math.PI * 2) * 0.12 * (1 - w), zdvih: 0, kyv: 0, oci: 0, krizik: true };
}

/** Os tela (hlava → bedrá): stred a uhol, okolo ktorých sa jašterica prevracia. */
export function osTela(k: Kostra): { x: number; y: number; a: number } {
  const n = k.stavce.length;
  const iP = Math.min(n - 1, Math.max(1, Math.round(k.panva / k.ds)));
  const h = k.stavce[0], p = k.stavce[iP];
  const s = k.stavce[Math.round(iP * 0.55)];
  return { x: s.x, y: s.y, a: Math.atan2(p.y - h.y, p.x - h.x) };
}

/**
 * Póza na chrbte: nožičky skrčené k telu a mierne trčia hore-von (pohľad zhora = kratšie),
 * prsty zahnuté. Chrbtica ostáva, ako padla.
 */
export function pozaMrtvej(k: Kostra): Kostra {
  const nohy: Noha[] = k.nohy.map((n) => {
    const ax = n.koleno.x - n.rameno.x, ay = n.koleno.y - n.rameno.y;
    const koleno = { x: n.rameno.x + ax * 0.75, y: n.rameno.y + ay * 0.75 };
    const bx = n.chodidlo.x - n.koleno.x, by = n.chodidlo.y - n.koleno.y;
    const chodidlo = { x: koleno.x + bx * 0.45 + ax * 0.15, y: koleno.y + by * 0.45 + ay * 0.15 };
    const kusy = n.kusy.map((q, i) => {
      const [z, d] = i === 0 ? [n.rameno, n.koleno] : [n.koleno, n.chodidlo];
      const [z2, d2] = i === 0 ? [n.rameno, koleno] : [koleno, chodidlo];
      return { ...q, pts: q.pts.map((p) => mapujUsek(p, z, d, z2, d2)) };
    });
    const prsty: Prst[] = n.prsty.map((pr, i) => {
      const dx = pr.b.x - pr.a.x, dy = pr.b.y - pr.a.y;
      const uhol = (i - (n.prsty.length - 1) / 2) * 0.35 + 0.5; // zahnuté, roztiahnuté
      const c = Math.cos(uhol), s = Math.sin(uhol);
      return { a: chodidlo, b: { x: chodidlo.x + (dx * c - dy * s) * 0.55, y: chodidlo.y + (dx * s + dy * c) * 0.55 }, w: pr.w };
    });
    return { ...n, koleno, chodidlo, kusy, prsty };
  });
  return { ...k, nohy };
}

/** Bod p z úseku z→d prenesie do úseku z2→d2 (posun + otočenie + mierka pozdĺž). */
function mapujUsek(p: { x: number; y: number }, z: { x: number; y: number }, d: { x: number; y: number }, z2: { x: number; y: number }, d2: { x: number; y: number }) {
  const ux = d.x - z.x, uy = d.y - z.y;
  const L = Math.hypot(ux, uy) || 1;
  const tx = ux / L, ty = uy / L;
  const lx = (p.x - z.x) * tx + (p.y - z.y) * ty; // pozdĺž
  const ly = -(p.x - z.x) * ty + (p.y - z.y) * tx; // naprieč
  const vx = d2.x - z2.x, vy = d2.y - z2.y;
  const L2 = Math.hypot(vx, vy) || 1;
  const sx = vx / L2, sy = vy / L2;
  const m = L2 / L;
  return { x: z2.x + sx * lx * m - sy * ly, y: z2.y + sy * lx * m + sx * ly };
}

// ——— hrob v teráriu ———

export type Jama = { x: number; y: number; r: number };

/** Jama na pochovanie: pravý dolný roh terária (lampa je hore vpravo, kôra dole vľavo). */
export function miestoHrobu(svet: Pick<Svet, 'w' | 'h'>): Jama {
  const r = Math.max(38, Math.min(svet.w, svet.h) * 0.11);
  return { x: svet.w - r * 1.55, y: svet.h - r * 1.45, r };
}

/** Telo je „nad jamou“, keď je jej stred (os tela) dosť blízko. Prst nemusí byť presný. */
export function nadJamou(x: number, y: number, j: Jama): boolean {
  return Math.hypot(x - j.x, y - j.y) < j.r * 1.5;
}

/** Posunie celé telo (chrbticu aj chodidlá) o dx, dy — ťahanie prstom. */
export function posunTelo(t: Telo, dx: number, dy: number) {
  for (let i = 0; i < t.px.length; i++) { t.px[i] += dx; t.py[i] += dy; }
  for (const n of t.nohy) { n.x += dx; n.y += dy; n.zx += dx; n.zy += dy; n.cx += dx; n.cy += dy; }
}

/** Ťahané telo nesmie odísť z terária (os tela ostane vo vnútri). */
export function drzVnutri(x: number, y: number, svet: Pick<Svet, 'w' | 'h'>, okraj = 20) {
  return { x: clamp(x, okraj, svet.w - okraj), y: clamp(y, okraj, svet.h - okraj) };
}

/** Pochovanie: mierka tela a vťahovanie do stredu jamy v čase t (s). */
export function pochovanie(t: number): { mierka: number; vtah: number; hotovo: boolean } {
  const u = clamp(t / POCHOVANIE_S);
  return { mierka: 1 - 0.85 * hladko(u), vtah: hladko(u * 1.4), hotovo: u >= 1 };
}
