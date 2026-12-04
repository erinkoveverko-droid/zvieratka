// Fáza 5: cvrčky v dátach — kto koľko dostane, zjedenie, rozlúčková hostina a odchod.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRAZDNE, jeAktivna, naRozlucke, ROZLUCKA_MAX, type DataV2 } from '../src/model';
import { CVRCKY, MAX_CVRCKOV, hotovo, odisla, pridajPodulohu, pridajUlohu, zacni, zjedla } from '../src/logic/ulohy';
import { DEN, HOD } from '../src/logic/teplota';

const T0 = new Date(2026, 11, 7, 10, 0, 0).getTime();
const posledna = (d: DataV2) => d.ulohy[d.ulohy.length - 1];

test('podúloha načas = 2 cvrčky, neskoro 1, sedenie oblasti 1, najviac 5', () => {
  let d = pridajUlohu(PRAZDNE, { typ: 'oblast', nazov: 'Gitara', ked: '', kategoria: 'hudba' }, T0, 501);
  const id = posledna(d).id;
  d = zacni(d, id, undefined, T0 + HOD);
  d = pridajPodulohu(d, id, 'Stupnice', T0 + DEN, T0 + HOD);
  d = pridajPodulohu(d, id, 'Akordy', T0 + 2 * HOD, T0 + HOD);
  const [p1, p2] = posledna(d).podulohy;
  d = hotovo(d, id, p1.id, T0 + 2 * HOD);
  assert.equal(posledna(d).jasterica.cvrcky, CVRCKY.podulohaNacas);
  d = hotovo(d, id, p2.id, T0 + 5 * HOD); // po termíne
  assert.equal(posledna(d).jasterica.cvrcky, CVRCKY.podulohaNacas + CVRCKY.podulohaNeskoro);
  d = hotovo(d, id, undefined, T0 + 6 * HOD);
  assert.equal(posledna(d).jasterica.cvrcky, 4);
  for (let k = 0; k < 4; k++) {
    d = pridajPodulohu(d, id, `x${k}`, undefined, T0 + 7 * HOD);
    d = hotovo(d, id, posledna(d).podulohy[posledna(d).podulohy.length - 1].id, T0 + 7 * HOD);
  }
  assert.equal(posledna(d).jasterica.cvrcky, MAX_CVRCKOV);
  d = zjedla(d, id);
  assert.equal(posledna(d).jasterica.cvrcky, MAX_CVRCKOV - 1);
});

test('jednorazová hotovo → rozlúčkové cvrčky, potom odíde (najviac 2 h)', () => {
  let d = pridajUlohu(PRAZDNE, { typ: 'jednorazova', nazov: 'Bakalárka', ked: '', kategoria: 'skola', termin: T0 + DEN }, T0, 502);
  const id = posledna(d).id;
  d = zacni(d, id, undefined, T0 + HOD);
  d = hotovo(d, id, undefined, T0 + 2 * HOD);
  const u = posledna(d);
  assert.ok(!jeAktivna(u));
  assert.equal(u.jasterica.cvrcky, CVRCKY.rozlucka);
  assert.equal(d.trofeje.length, 1);
  assert.ok(naRozlucke(u, T0 + 2 * HOD + 1000));
  assert.ok(!naRozlucke(u, T0 + 2 * HOD + ROZLUCKA_MAX));
  d = zjedla(zjedla(zjedla(d, id), id), id);
  assert.equal(posledna(d).jasterica.cvrcky, 0);
  d = odisla(d, id, T0 + 3 * HOD);
  assert.equal(posledna(d).jasterica.odisla, T0 + 3 * HOD);
  assert.ok(!naRozlucke(posledna(d), T0 + 3 * HOD));
});

test('vajíčko a zrušená úloha cvrčky nedostanú', () => {
  let d = pridajUlohu(PRAZDNE, { typ: 'jednorazova', nazov: 'Upratať', ked: '', kategoria: 'domacnost' }, T0, 503);
  assert.equal(posledna(d).jasterica.cvrcky, undefined);
  d = zjedla(d, posledna(d).id);
  assert.equal(posledna(d).jasterica.cvrcky, undefined);
  assert.ok(!naRozlucke(posledna(d), T0));
});
