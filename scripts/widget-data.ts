// Fáza 9: testovacie dáta pre snímky widgetu (scripts/widget-snimky.cjs). Vypíše JSON { now, scenare }.
import { PRAZDNE, type DataV2 } from '../src/model';
import { pridajUlohu, tik, zacni } from '../src/logic/ulohy';
import { HOD } from '../src/logic/teplota';

const NOW = new Date(2026, 11, 8, 14, 0).getTime(); // utorok 14:00 (TZ=Europe/Bratislava)
let s = 4200;
const seed = () => ++s;
const uloha = (d: DataV2, nazov: string, pred: number | null, termin?: number, typ: 'jednorazova' | 'oblast' = 'jednorazova') => {
  const t0 = NOW - (pred ?? 1) * HOD;
  let x = pridajUlohu(d, { typ, nazov, termin, podulohy: typ === 'oblast' ? [{ co: 'stupnice', termin }] : [] }, t0, seed());
  if (pred !== null) x = zacni(x, x.ulohy[x.ulohy.length - 1].id, undefined, t0);
  return x;
};

let den = PRAZDNE;
den = uloha(den, 'Bakalárka – kapitola 3', 70, NOW + 28 * HOD);
den = uloha(den, 'Gitara', 20, NOW + 4 * HOD, 'oblast');
den = uloha(den, 'Upratať izbu', 3);
den = uloha(den, 'Daňové priznanie', null, NOW + 5 * 24 * HOD);

let zle = PRAZDNE;
zle = uloha(zle, 'Posilňovňa', 130);
zle = uloha(zle, 'Bakalárka – kapitola 3', 100, NOW - 26 * HOD);
zle = uloha(zle, 'Angličtina', 90);
zle = tik(zle, NOW);

console.log(JSON.stringify({ now: NOW, scenare: { den, zle, prazdne: PRAZDNE } }));
