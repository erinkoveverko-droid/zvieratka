// Fáza 8: kedy a ako hlasno zahrať zvuk (čisté funkcie). Prehrávanie je v `src/zvuk/prehravac.ts`.
export type Zvuk = 'cvrlik' | 'suchot' | 'jazyk' | 'lampa' | 'sklo' | 'liahnutie' | 'trofej';

export type NastavenieZvukov = {
  /** hlavný vypínač */
  zapnute: boolean;
  /** okolie = cvrčky, šuchot, lampa (bez neho len udalosti: sklo, jazyk, liahnutie, trofej) */
  okolie: boolean;
};

/** Voľba v docs/OTAZKY.md (Fáza 8): predvolene zapnuté, aj okolie. */
export const PREDVOLENE_ZVUKY: NastavenieZvukov = { zapnute: true, okolie: true };

export const OKOLIE: readonly Zvuk[] = ['cvrlik', 'suchot', 'lampa'];

/** Hlasitosť prehrávania (súbory majú všetky špičku 0,9). Okolie je tiché, aby neotravovalo. */
export const HLASITOST: Record<Zvuk, number> = {
  cvrlik: 0.22, suchot: 0.3, lampa: 0.18, jazyk: 0.45, sklo: 0.55, liahnutie: 0.7, trofej: 0.6,
};

/** Najkratší odstup (s) medzi dvoma rovnakými zvukmi. */
export const ODSTUP: Record<Zvuk, number> = {
  cvrlik: 4, suchot: 1.5, lampa: 25, jazyk: 0.4, sklo: 0.12, liahnutie: 1, trofej: 1.5,
};

/** Najviac zvukov za sekundu spolu (udalosti od používateľa sa nepočítajú do limitu). */
export const MAX_ZA_SEKUNDU = 3;
const OD_POUZIVATELA: readonly Zvuk[] = ['sklo', 'liahnutie', 'trofej'];

export function smieZnie(n: NastavenieZvukov, z: Zvuk) {
  return n.zapnute && (n.okolie || !OKOLIE.includes(z));
}

/** Strážca: povolí zvuk, len ak to nastavenie dovolí a nehrá sa priveľa naraz. */
export function makeStrazca() {
  const posledne = new Map<Zvuk, number>();
  let okno: number[] = [];
  return (n: NastavenieZvukov, z: Zvuk, nowMs: number) => {
    if (!smieZnie(n, z)) return false;
    const p = posledne.get(z);
    if (p !== undefined && nowMs - p < ODSTUP[z] * 1000) return false;
    const pouzivatel = OD_POUZIVATELA.includes(z);
    okno = okno.filter((t) => nowMs - t < 1000);
    if (!pouzivatel && okno.length >= MAX_ZA_SEKUNDU) return false;
    posledne.set(z, nowMs);
    if (!pouzivatel) okno.push(nowMs);
    return true;
  };
}

/**
 * Za koľko sekúnd sa ozve ďalší cvrček. Sedí ich `pocet`; v noci cvrlikajú častejšie.
 * Žiadny cvrček → Infinity. Riedke naschvál: 8–30 s cez deň, 5–18 s v noci, viac cvrčkov = trochu častejšie.
 */
export function dalsieCvrliknutie(pocet: number, noc: boolean, r: () => number) {
  if (pocet <= 0) return Infinity;
  const [od, do_] = noc ? [5, 18] : [8, 30];
  const zhust = 1 / Math.min(2, Math.sqrt(pocet));
  return (od + (do_ - od) * r()) * zhust;
}
