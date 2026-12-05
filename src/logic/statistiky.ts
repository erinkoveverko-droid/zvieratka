// Fáza 10: štatistiky na 2-týždňový test v praxi — začaté / hotové / načas, v2 (terárium) oproti v1.
// Čistá funkcia nad `data.log` (v1 udalosti sa pri migrácii preniesli do logu, hranica = udalosť „migracia“).
import type { DataV2, UdalostV2 } from '../model';

const DEN = 86_400_000;
export const DLZKA_TESTU_DNI = 14;

export type Obdobie = {
  nazov: string;
  od: number;
  do: number;
  dni: number;
  vytvorene: number;
  zacate: number;
  /** Hotové jednorazové úlohy + hotové podúlohy oblastí. */
  hotove: number;
  nacas: number;
  zrusene: number;
  mrtve: number;
  listy: number;
};

export type Porovnanie = { obdobia: Obdobie[]; text: string };

function obdobie(nazov: string, log: UdalostV2[], od: number, doT: number): Obdobie {
  const v = log.filter((e) => e.at >= od && e.at < doT);
  const n = (typ: UdalostV2['typ']) => v.filter((e) => e.typ === typ).length;
  const hot = v.filter((e) => e.typ === 'hotovo' || e.typ === 'poduloha');
  return {
    nazov, od, do: doT, dni: Math.max(1, Math.round((doT - od) / DEN)),
    vytvorene: n('vytvorena'),
    zacate: n('zacata'),
    hotove: hot.length,
    nacas: hot.filter((e) => e.nacas !== false).length,
    zrusene: n('zrusena'),
    mrtve: n('zomrela'),
    listy: n('list'),
  };
}

/** Kedy sa začalo terárium (migrácia z v1, inak prvá udalosť). */
export function zaciatokV2(d: DataV2): number | null {
  const m = d.log.find((e) => e.typ === 'migracia');
  if (m) return m.at;
  return d.log.length ? Math.min(...d.log.map((e) => e.at)) : null;
}

export const naTyzden = (pocet: number, o: Obdobie) => (pocet * 7) / o.dni;
export const percento = (a: number, b: number) => (b > 0 ? Math.round((100 * a) / b) : null);

export function statistiky(d: DataV2, now: number): Porovnanie {
  const obdobia: Obdobie[] = [];
  const start = zaciatokV2(d);
  if (start !== null) {
    const od14 = Math.max(start, now - DLZKA_TESTU_DNI * DEN);
    obdobia.push(obdobie(posledne(Math.round((now - od14) / DEN) || 1), d.log, od14, now + 1));
    if (od14 > start) obdobia.push(obdobie('Terárium celé', d.log, start, now + 1));
    const v1 = d.log.filter((e) => e.at < start && e.typ !== 'migracia');
    if (v1.length) obdobia.push(obdobie('Staré zvieratko (v1)', v1, Math.min(...v1.map((e) => e.at)), start));
  }
  return { obdobia, text: textovo(obdobia, start, now) };
}

export const posledne = (n: number) => (n === 1 ? 'Posledný deň' : n <= 4 ? `Posledné ${n} dni` : `Posledných ${n} dní`);

const f1 = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', ',');

export function riadok(o: Obdobie) {
  const pZac = percento(o.zacate, o.vytvorene);
  const pNacas = percento(o.nacas, o.hotove);
  return [
    `${o.nazov} (${o.dni} d):`,
    `vytvorené ${o.vytvorene}, začaté ${o.zacate}${pZac !== null ? ` (${pZac} %)` : ''}, hotové ${o.hotove}, načas ${o.nacas}${pNacas !== null ? ` (${pNacas} %)` : ''}`,
    `za týždeň: začaté ${f1(naTyzden(o.zacate, o))}, hotové ${f1(naTyzden(o.hotove, o))}; zrušené ${o.zrusene}, mŕtve ${o.mrtve}, listy ${o.listy}`,
  ].join('\n');
}

/** Text na poslanie Claudovi na vyhodnotenie (Fáza 10, bod 3). */
function textovo(obdobia: Obdobie[], start: number | null, now: number) {
  const dni = start === null ? 0 : Math.floor((now - start) / DEN);
  const hlava = start === null
    ? 'Terárium: zatiaľ žiadne údaje.'
    : `Terárium: ${dni} ${dni === 1 ? 'deň' : dni >= 2 && dni <= 4 ? 'dni' : 'dní'} používania (test: ${DLZKA_TESTU_DNI} dní${dni >= DLZKA_TESTU_DNI ? ', hotovo' : ''}).`;
  return [hlava, ...obdobia.map(riadok)].join('\n\n');
}
