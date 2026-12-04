// Fáza 4: dátový model v2. Jedna úloha = jedna jašterica (alebo vajíčko).
// v1 typy ostávajú v `types.ts` len kvôli migrácii.
import type { Category, Grave, LogEvent, Pet, Task } from './types';
import { TESTOVACI_ROZVRH, type Rozvrh } from './logic/dennoc';

export type Kategoria = Category;
export type TypUlohy = 'jednorazova' | 'oblast';

export type Poduloha = {
  id: string;
  co: string;
  termin?: number;
  vytvorena: number;
  zacata?: number;
  hotovo?: number;
};

export type Jasterica = {
  seed: number;
  meno: string;
  /** Kým nie je vyliahnutá, je to vajíčko (nechladne). */
  vylahnuta?: number;
  /** Teplota 0–1 platná k času teplotaAt; medzi udalosťami sa dopočítava z času. */
  teplota: number;
  teplotaAt: number;
  /** Vek 0–1 k teplotaAt; starnutie je nevratné (vek = max zo všetkého, čo bolo). */
  vek: number;
  /** Fáza 5: cvrčky, ktoré na ňu čakajú (dostane ich za splnenú prácu). */
  cvrcky?: number;
  /** Jednorazová hotová: kedy po rozlúčkovej hostine naozaj odišla z terária. */
  odisla?: number;
};

export type Uloha = {
  id: string;
  typ: TypUlohy;
  /** „Čo spravím“ */
  nazov: string;
  /** „Keď ___“ (spúšťač), môže byť prázdny */
  ked: string;
  kategoria?: Kategoria;
  /** Termín jednorazovej úlohy (oblasť ho nemá, majú ho podúlohy). */
  termin?: number;
  vytvorena: number;
  zacata?: number;
  hotovo?: number;
  zrusena?: number;
  podulohy: Poduloha[];
  /** Oblasť: posledné sedenie (▶ Začínam na celej oblasti). */
  sedenie?: { od: number; hotovo?: number };
  jasterica: Jasterica;
};

export type Hrob = {
  id: string;
  meno: string;
  seed: number;
  narodena: number;
  zomrela: number;
  pricina: string;
  uloha?: string;
  /** Kým nie je pochovaná, leží v teráriu (Fáza 6: prenesenie prstom). */
  pochovana?: number;
  zV1?: boolean;
};

export type Trofej = {
  id: string;
  meno: string;
  seed: number;
  uloha: string;
  typ: TypUlohy;
  narodena: number;
  odisla: number;
  hotovychPoduloh: number;
  /** Fáza 6: „najväčší úspech“ (veta na trofeji). Staršie trofeje ho nemajú. */
  uspech?: string;
  /** Teplota pri odchode 0–1 (staršie nemajú). */
  teplota?: number;
};

export type TypPauzy = 'list' | 'dovolenka' | 'choroba';
/** Čas, keď jašterice nechladnú. `do` chýba = beží, kým ju neukončíš. */
export type Pauza = { id: string; typ: TypPauzy; od: number; do?: number; text?: string };

export type UdalostV2 = {
  typ:
    | 'vytvorena' | 'zacata' | 'hotovo' | 'poduloha' | 'zrusena' | 'vyliahnuta'
    | 'zomrela' | 'odisla' | 'list' | 'pauza' | 'vstal' | 'migracia' | 'pochovana';
  at: number;
  ulohaId?: string;
  nacas?: boolean;
  kategoria?: Kategoria;
  text?: string;
};

export type ArchivV1 = {
  zaloha: string;
  pet: Pet | null;
  hotoveUlohy: Task[];
  log: LogEvent[];
  graveyard: Grave[];
  migrovane: number;
};

export type DataV2 = {
  version: 2;
  ulohy: Uloha[];
  hroby: Hrob[];
  trofeje: Trofej[];
  pauzy: Pauza[];
  rozvrh: Rozvrh;
  /** Ranné „vstal som“ (posledných 14). */
  vstal: number[];
  log: UdalostV2[];
  v1?: ArchivV1;
};

export const PRAZDNE: DataV2 = {
  version: 2,
  ulohy: [],
  hroby: [],
  trofeje: [],
  pauzy: [],
  rozvrh: TESTOVACI_ROZVRH,
  vstal: [],
  log: [],
};

export const jeAktivna = (u: Uloha) => u.hotovo === undefined && u.zrusena === undefined;
/** Hotová jednorazová, ktorá ešte je v teráriu (dojedá rozlúčkové cvrčky, potom odíde). Najviac 2 h. */
export const ROZLUCKA_MAX = 2 * 60 * 60 * 1000;
export const naRozlucke = (u: Uloha, now: number) =>
  u.typ === 'jednorazova' && u.hotovo !== undefined && u.jasterica.vylahnuta !== undefined &&
  u.jasterica.odisla === undefined && now - u.hotovo < ROZLUCKA_MAX;
export const jeVajicko = (u: Uloha) => u.jasterica.vylahnuta === undefined;
