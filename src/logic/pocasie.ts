// Fáza 7: počasie z Open-Meteo (bez kľúča) → nálada svetla v teráriu. Čisté funkcie; sieť je v `src/pocasie.ts`.
// Dokumentácia: https://open-meteo.com/en/docs (current=…, WMO weather_code).

export type TypPocasia = 'jasno' | 'polojasno' | 'zamracene' | 'hmla' | 'dazd' | 'sneh' | 'burka';
export type Pocasie = { typ: TypPocasia; kod: number; teplota: number; oblacnost: number; zrazky: number; den: boolean; cas: number };
export type Miesto = { nazov: string; lat: number; lon: number };
export type NastaveniePocasia = { zapnute: boolean; miesto: Miesto; posledne: Pocasie | null };

/** Predvolene Bratislava (appka beží v Europe/Bratislava); dá sa zmeniť v Nastaveniach. */
export const BRATISLAVA: Miesto = { nazov: 'Bratislava', lat: 48.1486, lon: 17.1077 };
export const PREDVOLENE_POCASIE: NastaveniePocasia = { zapnute: true, miesto: BRATISLAVA, posledne: null };
/** Obnovuje sa najviac raz za 30 min, a len keď je appka otvorená. */
export const OBNOVA_MS = 30 * 60_000;
/** Staršie ako 6 h sa už neukazuje (radšej nič než klamať). */
export const PLATNOST_MS = 6 * 3_600_000;

export function urlPocasia(m: Miesto): string {
  return `https://api.open-meteo.com/v1/forecast?latitude=${m.lat.toFixed(3)}&longitude=${m.lon.toFixed(3)}`
    + '&current=temperature_2m,weather_code,cloud_cover,precipitation,is_day&timezone=auto';
}
export function urlHladania(nazov: string): string {
  return `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nazov.trim())}&count=1&language=sk&format=json`;
}

/** WMO kód → typ. */
export function typZKodu(kod: number): TypPocasia {
  if (kod === 0) return 'jasno';
  if (kod <= 2) return 'polojasno';
  if (kod === 3) return 'zamracene';
  if (kod === 45 || kod === 48) return 'hmla';
  if ((kod >= 71 && kod <= 77) || kod === 85 || kod === 86) return 'sneh';
  if (kod >= 95) return 'burka';
  if (kod >= 51 && kod <= 82) return 'dazd';
  return 'polojasno';
}

/** Odpoveď Open-Meteo → Pocasie (alebo null, keď je divná). */
export function parsujPocasie(json: unknown, cas: number): Pocasie | null {
  const c = (json as { current?: Record<string, unknown> } | null)?.current;
  if (!c || typeof c.weather_code !== 'number' || typeof c.temperature_2m !== 'number') return null;
  const kod = c.weather_code;
  return {
    typ: typZKodu(kod), kod,
    teplota: c.temperature_2m,
    oblacnost: typeof c.cloud_cover === 'number' ? c.cloud_cover : 0,
    zrazky: typeof c.precipitation === 'number' ? c.precipitation : 0,
    den: c.is_day !== 0,
    cas,
  };
}

/** Odpoveď geokódovania → Miesto. */
export function parsujMiesto(json: unknown): Miesto | null {
  const r = (json as { results?: { name?: unknown; latitude?: unknown; longitude?: unknown }[] } | null)?.results?.[0];
  if (!r || typeof r.latitude !== 'number' || typeof r.longitude !== 'number') return null;
  return { nazov: String(r.name ?? ''), lat: r.latitude, lon: r.longitude };
}

export const trebaObnovit = (p: Pocasie | null, now: number) => !p || now - p.cas >= OBNOVA_MS;
export const platne = (p: Pocasie | null, now: number): Pocasie | null => (p && now - p.cas < PLATNOST_MS ? p : null);

/** Ako počasie zafarbí terárium. Všetko jemné: závoj max ~0,2, slnko len ako teplá škvrna zo „okna“ vľavo hore. */
export type Nalada = {
  /** rgb závoja cez celé terárium + jeho sila 0–1 */
  zavoj: [number, number, number]; zavojSila: number;
  /** teplé slnko z okna 0–1 */
  slnko: number;
  /** kvapky na skle 0–1, námraza v rohoch 0–1 */
  kvapky: number; namraza: number;
  /** tlmenie denného svetla (násobí svetlo lampy/dňa), 0,8–1 */
  svetlo: number;
};
export const BEZ_NALADY: Nalada = { zavoj: [0, 0, 0], zavojSila: 0, slnko: 0, kvapky: 0, namraza: 0, svetlo: 1 };

export function naladaPocasia(p: Pocasie | null): Nalada {
  if (!p) return BEZ_NALADY;
  const mraky = Math.min(1, Math.max(0, p.oblacnost / 100));
  const zima = p.teplota <= 0 ? 1 : p.teplota < 5 ? (5 - p.teplota) / 5 : 0;
  const n: Nalada = { ...BEZ_NALADY, namraza: 0.6 * zima };
  switch (p.typ) {
    case 'jasno': n.slnko = p.den ? 1 : 0; break;
    case 'polojasno': n.slnko = p.den ? 0.6 * (1 - mraky) + 0.2 : 0; n.zavoj = [150, 160, 180]; n.zavojSila = 0.04; break;
    case 'zamracene': n.zavoj = [120, 130, 150]; n.zavojSila = 0.12; n.svetlo = 0.9; break;
    case 'hmla': n.zavoj = [205, 210, 215]; n.zavojSila = 0.16; n.svetlo = 0.9; break;
    case 'dazd': n.zavoj = [70, 95, 130]; n.zavojSila = 0.14; n.kvapky = Math.min(1, 0.45 + p.zrazky / 4); n.svetlo = 0.85; break;
    case 'sneh': n.zavoj = [190, 215, 255]; n.zavojSila = 0.12; n.namraza = Math.max(0.7, n.namraza); n.svetlo = 0.92; break;
    case 'burka': n.zavoj = [40, 45, 80]; n.zavojSila = 0.2; n.kvapky = 1; n.svetlo = 0.8; break;
  }
  return n;
}

const POPIS: Record<TypPocasia, string> = {
  jasno: 'jasno', polojasno: 'polojasno', zamracene: 'zamračené', hmla: 'hmla', dazd: 'prší', sneh: 'sneží', burka: 'búrka',
};
const KOMENTAR: Record<TypPocasia, string> = {
  jasno: 'Jašterice tvrdia, že to slnko je ich zásluha.',
  polojasno: 'Nič, čo by stálo za vyliezanie spod lampy.',
  zamracene: 'Šedo. Lampa dnes robí nadčasy.',
  hmla: 'Vonku hmla. Dnu len tvoje nedokončené úlohy.',
  dazd: 'Prší. Na sklo, nie na ne, a dávajú to najavo.',
  sneh: 'Sneží. Studenokrvní k oknu nechodia.',
  burka: 'Búrka. Pod kôrou je zrazu plno.',
};
export function popisPocasia(p: Pocasie): string {
  return `${POPIS[p.typ]}, ${Math.round(p.teplota)} °C. ${KOMENTAR[p.typ]}`;
}
