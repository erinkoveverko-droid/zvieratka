/// <reference types="node" />
// Fáza 10: štatistiky na 2-týždňový test (začaté / hotové / načas, v2 oproti v1).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRAZDNE, type DataV2, type UdalostV2 } from '../src/model';
import { naTyzden, statistiky, zaciatokV2 } from '../src/logic/statistiky';

const D = 86_400_000;
const T = Date.UTC(2026, 11, 20, 10);
const e = (typ: UdalostV2['typ'], dniDozadu: number, nacas?: boolean): UdalostV2 => ({ typ, at: T - dniDozadu * D, nacas });

test('prázdne dáta: žiadne obdobia, zrozumiteľný text', () => {
  const s = statistiky(PRAZDNE, T);
  assert.equal(s.obdobia.length, 0);
  assert.match(s.text, /žiadne údaje/);
});

test('v1 oproti teráriu: hranica je migrácia, počty a načas', () => {
  const log: UdalostV2[] = [
    // v1: 28 dní, 4 vytvorené, 2 začaté, 2 hotové (1 načas)
    e('vytvorena', 50), e('vytvorena', 45), e('vytvorena', 40), e('vytvorena', 30),
    e('zacata', 44), e('zacata', 35), e('hotovo', 44, true), e('hotovo', 34, false), e('zomrela', 23),
    e('migracia', 22),
    // terárium: staré udalosti (mimo 14 dní) + posledných 14 dní
    e('vytvorena', 20), e('zacata', 19), e('hotovo', 18, true),
    e('vytvorena', 10), e('vytvorena', 5), e('zacata', 9), e('zacata', 4), e('poduloha', 4, true), e('hotovo', 3, false), e('list', 2),
  ];
  const d: DataV2 = { ...PRAZDNE, log };
  assert.equal(zaciatokV2(d), T - 22 * D);
  const [posl, cele, v1] = statistiky(d, T).obdobia;
  assert.equal(posl.dni, 14);
  assert.deepEqual([posl.vytvorene, posl.zacate, posl.hotove, posl.nacas, posl.listy], [2, 2, 2, 1, 1]);
  assert.deepEqual([cele.vytvorene, cele.zacate, cele.hotove, cele.nacas], [3, 3, 3, 2]);
  assert.equal(v1.nazov, 'Staré zvieratko (v1)');
  assert.deepEqual([v1.vytvorene, v1.zacate, v1.hotove, v1.nacas, v1.mrtve], [4, 2, 2, 1, 1]);
  assert.equal(naTyzden(posl.hotove, posl), 1);
  const t = statistiky(d, T).text;
  assert.match(t, /22 dní používania/);
  assert.match(t, /načas 1 \(50 %\)/);
});

test('bez v1 a kratšie ako 14 dní: jedno obdobie', () => {
  const d: DataV2 = { ...PRAZDNE, log: [e('vytvorena', 3), e('zacata', 2)] };
  const s = statistiky(d, T);
  assert.equal(s.obdobia.length, 1);
  assert.equal(s.obdobia[0].nazov, 'Posledné 3 dni');
  assert.match(s.text, /3 dni používania/);
});
