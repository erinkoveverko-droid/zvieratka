// Fáza 7: termokamera — teplotná paleta („železo“: čierna → fialová → červená → oranžová → biela) a teplota scény.
import { stupne } from '../logic/teplota';

export const TERMO_MIN = 12;
export const TERMO_MAX = 40;
const ZARAZKY: [number, [number, number, number]][] = [
  [0, [8, 6, 30]], [0.22, [52, 14, 112]], [0.42, [148, 24, 132]], [0.6, [222, 62, 48]], [0.78, [248, 152, 30]], [0.92, [255, 226, 110]], [1, [255, 252, 232]],
];

/** °C → rgb podľa palety (mimo rozsahu sa oreže). */
export function termoRgb(c: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, (c - TERMO_MIN) / (TERMO_MAX - TERMO_MIN)));
  for (let i = 1; i < ZARAZKY.length; i++) {
    const [b, cb] = ZARAZKY[i];
    const [a, ca] = ZARAZKY[i - 1];
    if (t <= b) {
      const f = (t - a) / (b - a);
      return [0, 1, 2].map((k) => Math.round(ca[k] + (cb[k] - ca[k]) * f)) as [number, number, number];
    }
  }
  return ZARAZKY[ZARAZKY.length - 1][1];
}
export const termoFarba = (c: number, alfa = 1) => {
  const [r, g, b] = termoRgb(c);
  return alfa >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alfa})`;
};

/** Teploty scény v °C. `svetlo` 0–1 = lampa (deň), noc = chladnejšie. */
export const termoScena = (svetlo: number) => ({
  zem: 17 + 4 * svetlo,
  podLampou: 21 + 18 * svetlo,
  kamenPriLampe: 19 + 11 * svetlo,
  voda: 14,
  rastlina: 16 + 2 * svetlo,
  kora: 17 + 2 * svetlo,
  cvrcek: 22 + 4 * svetlo,
  vajicko: 26,
});

/** Jašterica: povrch je chladnejší ako jadro; mŕtva má teplotu zeme. */
export const termoJasterica = (teplota: number) => ({ jadro: stupne(teplota), povrch: stupne(teplota) - 2.5 });
