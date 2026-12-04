// Fáza 3: deň a noc podľa Erikovho spánku (rozvrh na každý deň v týždni) + ospalosť.
// Čistá funkcia času. Rozvrh je zatiaľ testovací, nastavenie príde vo Fáze 4/7.

/** Minúty od polnoci. spanok môže byť > 1440 (po polnoci ďalšieho dňa). */
export type DenSpanku = { vstavanie: number; spanok: number };
/** Index 0 = pondelok … 6 = nedeľa. */
export type Rozvrh = DenSpanku[];

const h = (hod: number, min = 0) => hod * 60 + min;
export const TESTOVACI_ROZVRH: Rozvrh = [
  ...Array.from({ length: 4 }, () => ({ vstavanie: h(7, 30), spanok: h(23, 30) })), // po–št
  { vstavanie: h(7, 30), spanok: h(24, 30) }, // pi
  { vstavanie: h(9, 30), spanok: h(24, 30) }, // so
  { vstavanie: h(9, 30), spanok: h(23, 30) }, // ne
];

export type DenNoc = {
  noc: boolean;
  /** 0 = tma, 1 = plný deň (súmrak/svitanie plynule) */
  svetlo: number;
  /** 0–1: zo spánkového deficitu + posledná hodina pred spaním */
  ospalost: number;
  /** hodiny spánku poslednej noci */
  spankuHodin: number;
};

const DEN_MS = 86400000;
const polnoc = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const denTyzdna = (ms: number) => (new Date(ms).getDay() + 6) % 7;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/**
 * @param vstalO skutočný čas „vstal som“ (ťuk ráno), ak je z dnešného rána
 * @param spankuHodin ak je známe (napr. test), prebije výpočet z rozvrhu
 */
export function denNoc(now: Date, rozvrh: Rozvrh = TESTOVACI_ROZVRH, vstalO?: Date | null, spankuHodin?: number): DenNoc {
  const t = now.getTime();
  // Noci okolo „teraz“: noc začína v deň D o spanok(D) a končí v deň D+1 o vstavanie(D+1).
  let noc = false;
  let svetlo = 1;
  let poslednaNoc = { od: 0, do: 0 };
  for (let k = -2; k <= 0; k++) {
    const d0 = polnoc(new Date(t + k * DEN_MS));
    const d1 = polnoc(new Date(d0 + DEN_MS * 1.5));
    const od = d0 + rozvrh[denTyzdna(d0)].spanok * 60000;
    let doM = d1 + rozvrh[denTyzdna(d1)].vstavanie * 60000;
    if (vstalO && vstalO.getTime() > od && vstalO.getTime() < doM + 6 * 3600000 && vstalO.getTime() <= t) doM = vstalO.getTime();
    if (od <= t) poslednaNoc = { od, do: doM };
    if (t >= od && t < doM) noc = true;
    // súmrak 45 min pred spaním, svitanie 30 min po vstávaní
    const sumrak = (od - t) / (45 * 60000);
    const svit = (t - doM) / (30 * 60000);
    if (sumrak >= 0 && sumrak < 1) svetlo = Math.min(svetlo, 0.25 + 0.75 * sumrak);
    if (svit >= 0 && svit < 1) svetlo = Math.min(svetlo, 0.35 + 0.65 * svit);
  }
  if (noc) svetlo = 0;
  const hodin = spankuHodin ?? Math.max(0, (Math.min(poslednaNoc.do, t) - poslednaNoc.od) / 3600000);
  const deficit = clamp01((7.5 - hodin) / 3.5);
  // večer pred spaním ospalosť stúpa
  const dalsiaNoc = (() => {
    const d0 = polnoc(now);
    return d0 + rozvrh[denTyzdna(d0)].spanok * 60000;
  })();
  const vecer = clamp01(1 - (dalsiaNoc - t) / (60 * 60000));
  const ospalost = noc ? 1 : clamp01(Math.max(deficit * 0.9, vecer * 0.7));
  return { noc, svetlo, ospalost, spankuHodin: hodin };
}

/** Ak je čas t v noci podľa rozvrhu, vráti čas vstávania (koniec tej noci), inak null. Pre nočný kľud notifikácií. */
export function koniecNoci(t: number, rozvrh: Rozvrh): number | null {
  for (let k = -2; k <= 0; k++) {
    const d0 = polnoc(new Date(t + k * DEN_MS));
    const d1 = polnoc(new Date(d0 + DEN_MS * 1.5));
    const od = d0 + rozvrh[denTyzdna(d0)].spanok * 60000;
    const doM = d1 + rozvrh[denTyzdna(d1)].vstavanie * 60000;
    if (t >= od && t < doM) return doM;
  }
  return null;
}

/** Dnešný plánovaný čas vstávania (ms). */
export function dnesneVstavanie(now: number, rozvrh: Rozvrh): number {
  const d0 = polnoc(new Date(now));
  return d0 + rozvrh[denTyzdna(d0)].vstavanie * 60000;
}
