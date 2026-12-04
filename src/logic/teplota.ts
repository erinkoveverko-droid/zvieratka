// Fáza 4: teplota = zdravie jašterice. Čistá funkcia času, per jašterica (ako v1 healthAt).
// Chladne stále (5 dní z plnej teploty na smrť), každý zmeškaný termín jej úlohy pridá polovicu.
// Pauzy (list odpustenia, dovolenka, choroba) nechladia vôbec.
import type { Jasterica, Pauza, Uloha } from '../model';

export const HOD = 3_600_000;
export const DEN = 24 * HOD;

/** Za koľko hodín vychladne z 1 na 0, keď sa nič nedeje. */
export const ZIVOT_H = 120;
export const CHLAD = 1 / ZIVOT_H; // za hodinu
export const CHLAD_MESKANIE = CHLAD * 0.5; // za každý zmeškaný termín
export const BONUS_START = 0.15;
export const BONUS_HOTOVO = 0.35;
export const BONUS_NESKORO = 0.2;
export const BONUS_SEDENIE = 0.25;
export const TEPLOTA_LIAHNUTIA = 0.85;
/** Pod touto teplotou jašterica starne. Pri 0 je vek 1 (stará) a zomrie. */
export const PRAH_STARNUTIA = 0.4;
/** Medzi dvoma ▶ Začínam na oblasti, aby sa nedalo „ťukať teplo“. */
export const SEDENIE_PAUZA = 2 * HOD;

export const PRAHY = { chladna: 0.45, studena: 0.25, kriticka: 0.1 } as const;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Teplota v °C na zobrazenie: 0 → 12 °C (smrť), 1 → 38 °C. */
export const stupne = (t: number) => Math.round(12 + 26 * clamp01(t));

export const vekZTeploty = (t: number) => clamp01((PRAH_STARNUTIA - t) / PRAH_STARNUTIA);

export function vPauze(pauzy: Pauza[], t: number): Pauza | undefined {
  return pauzy.find((p) => t >= p.od && (p.do === undefined || t < p.do));
}

/** Koľko termínov jej úlohy je v čase t zmeškaných (a nesplnených). */
export function zmeskane(u: Uloha, t: number): number {
  if (u.typ === 'jednorazova') {
    return u.termin !== undefined && u.termin < t && (u.hotovo === undefined || u.hotovo > t) ? 1 : 0;
  }
  let n = 0;
  for (const p of u.podulohy) if (p.termin !== undefined && p.termin < t && (p.hotovo === undefined || p.hotovo > t)) n++;
  return n;
}

/** O koľko vychladne medzi `od` a `kym` (integrál rýchlosti po úsekoch). */
export function chladnutie(u: Uloha, pauzy: Pauza[], od: number, kym: number): number {
  if (kym <= od) return 0;
  const body = new Set<number>([od, kym]);
  const pridaj = (x: number | undefined) => { if (x !== undefined && x > od && x < kym) body.add(x); };
  pridaj(u.termin);
  for (const p of u.podulohy) { pridaj(p.termin); pridaj(p.hotovo); }
  for (const p of pauzy) { pridaj(p.od); pridaj(p.do); }
  const b = [...body].sort((x, y) => x - y);
  let spolu = 0;
  for (let i = 0; i + 1 < b.length; i++) {
    const m = (b[i] + b[i + 1]) / 2;
    if (vPauze(pauzy, m)) continue;
    spolu += ((b[i + 1] - b[i]) / HOD) * (CHLAD + CHLAD_MESKANIE * zmeskane(u, m));
  }
  return spolu;
}

export function teplotaAt(u: Uloha, pauzy: Pauza[], t: number): number {
  const j = u.jasterica;
  if (j.vylahnuta === undefined) return j.teplota; // vajíčko
  if (t <= j.teplotaAt) return j.teplota;
  return clamp01(j.teplota - chladnutie(u, pauzy, j.teplotaAt, t));
}

export function vekAt(u: Uloha, pauzy: Pauza[], t: number): number {
  return Math.max(u.jasterica.vek, vekZTeploty(teplotaAt(u, pauzy, t)));
}

/** Prvý okamih >= od, keď teplota klesne na `uroven` alebo nižšie; undefined, ak nie do `horizont`. */
export function kedyKlesne(u: Uloha, pauzy: Pauza[], uroven: number, od: number, horizont: number): number | undefined {
  if (u.jasterica.vylahnuta === undefined) return undefined;
  if (teplotaAt(u, pauzy, od) <= uroven) return od;
  if (teplotaAt(u, pauzy, horizont) > uroven) return undefined;
  let lo = od, hi = horizont;
  while (hi - lo > 30_000) {
    const mid = (lo + hi) / 2;
    if (teplotaAt(u, pauzy, mid) <= uroven) hi = mid;
    else lo = mid;
  }
  return Math.round(hi);
}

/**
 * Zapíše aktuálnu teplotu a vek do stavu (pred každou zmenou), aby sa nazbierané
 * chladnutie nedalo zmazať. Vráti aj čas smrti, ak medzitým vychladla na 0.
 */
export function zapis(u: Uloha, pauzy: Pauza[], now: number): { jasterica: Jasterica; zomrela?: number } {
  const j = u.jasterica;
  if (j.vylahnuta === undefined || now <= j.teplotaAt) return { jasterica: j };
  const t = teplotaAt(u, pauzy, now);
  if (t <= 0) {
    const kedy = kedyKlesne(u, pauzy, 0, j.teplotaAt, now) ?? now;
    return { jasterica: { ...j, teplota: 0, teplotaAt: kedy, vek: 1 }, zomrela: kedy };
  }
  return { jasterica: { ...j, teplota: t, teplotaAt: now, vek: Math.max(j.vek, vekZTeploty(t)) } };
}

/** Pripočíta teplo (po zápise k `now`). */
export function zohrej(j: Jasterica, o: number, now: number): Jasterica {
  return { ...j, teplota: clamp01(j.teplota + o), teplotaAt: now };
}

/** Príčina smrti na náhrobok: najdlhšie zmeškaný termín, inak nuda. */
export function pricinaSmrti(u: Uloha, kedy: number): string {
  const terminy: { co: string; t: number }[] = [];
  if (u.typ === 'jednorazova' && u.termin !== undefined && u.termin < kedy) terminy.push({ co: u.nazov, t: u.termin });
  for (const p of u.podulohy) {
    if (p.termin !== undefined && p.termin < kedy && (p.hotovo === undefined || p.hotovo > kedy)) terminy.push({ co: p.co, t: p.termin });
  }
  terminy.sort((a, b) => a.t - b.t);
  if (terminy.length === 0) return `zima (na „${u.nazov}“ si nesiahol)`;
  const d = Math.max(1, Math.round((kedy - terminy[0].t) / DEN));
  return `„${terminy[0].co}“, ${d} ${d === 1 ? 'deň' : d < 5 ? 'dni' : 'dní'} meškania`;
}
