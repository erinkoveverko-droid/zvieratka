/// <reference types="node" />
// Fáza 9: widget ukazuje pravdu (rovnaké čísla ako appka) a nežerie batériu.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { PRAZDNE, type DataV2 } from '../src/model';
import { pridajUlohu, tik, zacni, zacniPauzu } from '../src/logic/ulohy';
import { DEN, HOD, stupne, teplotaAt } from '../src/logic/teplota';
import { OBNOVA_MS, riadkovPreVysku, stavWidgetu, teplomerSvg } from '../src/logic/widget';
import { formatDue } from '../src/theme';

const T0 = new Date(2026, 11, 7, 10, 0, 0).getTime(); // pondelok 10:00
let s = 500;
const seed = () => ++s;

function terarium(): DataV2 {
  let d = PRAZDNE;
  d = pridajUlohu(d, { typ: 'jednorazova', nazov: 'Bakalárka', termin: T0 + 2 * DEN }, T0, seed());
  d = pridajUlohu(d, { typ: 'jednorazova', nazov: 'Upratať', termin: T0 + 6 * HOD }, T0, seed());
  d = pridajUlohu(d, { typ: 'oblast', nazov: 'Gitara', podulohy: [{ co: 'stupnice', termin: T0 + 3 * DEN }] }, T0, seed());
  d = pridajUlohu(d, { typ: 'jednorazova', nazov: 'Daňové priznanie' }, T0, seed()); // ostane vajíčko
  d = zacni(d, d.ulohy[0].id, undefined, T0);
  d = zacni(d, d.ulohy[1].id, undefined, T0 + HOD);
  d = zacni(d, d.ulohy[2].id, undefined, T0 + 2 * HOD);
  return d;
}

test('prázdne terárium: hláška, žiadne riadky, žiadna úloha', () => {
  const w = stavWidgetu(PRAZDNE, T0);
  assert.equal(w.prazdne, true);
  assert.equal(w.riadky.length, 0);
  assert.equal(w.najblizsia, undefined);
  assert.ok(w.hlaska.length > 10);
  assert.equal(w.cas, '10:00');
});

test('teploty na widgete = teploty v appke, poradie od najstudenejšej, vajíčka na konci', () => {
  const d = terarium();
  for (const h of [3, 30, 70]) {
    const t = T0 + h * HOD;
    const w = stavWidgetu(tik(d, t), t, 6);
    const zive = w.riadky.filter((r) => r.stav === 'zije');
    assert.equal(zive.length, 3);
    for (const r of zive) {
      const u = d.ulohy.find((x) => x.id === r.id)!;
      assert.equal(r.stupne, stupne(teplotaAt(u, d.pauzy, t)), `${r.meno} o ${h} h`);
      assert.equal(r.meno, u.jasterica.meno);
      assert.match(r.farba, /^#[0-9a-f]{6}$/i);
    }
    for (let i = 1; i < zive.length; i++) assert.ok(zive[i - 1].teplota <= zive[i].teplota);
    assert.equal(w.riadky[w.riadky.length - 1].stav, 'vajicko');
  }
});

test('zomrela → na widgete navrchu s krížikom, kým ju nepochováš', () => {
  const d = terarium();
  const t = T0 + 9 * DEN;
  const w = stavWidgetu(tik(d, t), t, 6);
  assert.equal(w.riadky[0].stav, 'mrtva');
  assert.match(w.hlaska, /chrbte|vzdala/);
  assert.match(teplomerSvg(w.riadky[0], 120), /<path/);
});

test('najbližšia úloha: najskorší termín, zmeškaný sa ukáže ako meškanie', () => {
  const d = terarium();
  const w1 = stavWidgetu(d, T0 + 2 * HOD);
  assert.equal(w1.najblizsia?.nazov, 'Upratať');
  assert.equal(w1.najblizsia?.kedy, formatDue(T0 + 6 * HOD, T0 + 2 * HOD));
  assert.equal(w1.najblizsia?.meskas, false);
  const w2 = stavWidgetu(d, T0 + 9 * HOD);
  assert.equal(w2.najblizsia?.nazov, 'Upratať');
  assert.equal(w2.najblizsia?.meskas, true);
  assert.match(w2.najblizsia!.kedy, /meškáš/);
});

test('bez termínov: úloha najstudenejšej, len vajíčka: čaká na ▶', () => {
  let d = pridajUlohu(PRAZDNE, { typ: 'jednorazova', nazov: 'Čítať' }, T0, seed());
  assert.equal(stavWidgetu(d, T0).najblizsia?.kedy, 'čaká na ▶');
  d = zacni(d, d.ulohy[0].id, undefined, T0);
  assert.deepEqual(stavWidgetu(d, T0 + HOD).najblizsia, { nazov: 'Čítať', kedy: 'bez termínu', meskas: false });
});

test('veľa jašteríc: zmestí sa podľa výšky, zvyšok ako „+ N“', () => {
  const d = terarium();
  const w = stavWidgetu(d, T0 + 3 * HOD, 2);
  assert.equal(w.riadky.length, 2);
  assert.equal(w.navyse, 2);
  assert.equal(riadkovPreVysku(110), 1);
  assert.ok(riadkovPreVysku(170) >= 2);
  assert.ok(riadkovPreVysku(1000) <= 6);
  for (let h = 100; h < 400; h += 10) assert.ok(riadkovPreVysku(h + 10) >= riadkovPreVysku(h));
});

test('dovolenka: nikto nechladne a widget to povie', () => {
  const d = zacniPauzu(terarium(), 'dovolenka', T0 + 3 * HOD);
  const w = stavWidgetu(d, T0 + 13 * HOD); // pondelok 23:00 by bola noc, pauza má prednosť
  assert.match(w.hlaska, /Dovolenka/);
});

test('teplomer: plné sklíčka podľa teploty, bez NaN, vajíčko prázdne', () => {
  const pocetPlnych = (svg: string) => (svg.match(/fill-opacity="0.28"/g) ?? []).length;
  const zima = teplomerSvg({ stav: 'zije', teplota: 0.1, farba: '#336699' }, 140);
  const teplo = teplomerSvg({ stav: 'zije', teplota: 0.95, farba: '#336699' }, 140);
  const vajce = teplomerSvg({ stav: 'vajicko', teplota: 0.85, farba: '#336699' }, 140);
  assert.ok(pocetPlnych(teplo) > pocetPlnych(zima));
  assert.ok(pocetPlnych(zima) >= 1);
  assert.equal(pocetPlnych(vajce), 0);
  for (const svg of [zima, teplo, vajce, teplomerSvg({ stav: 'zije', teplota: 0.5, farba: '#336699' }, 10)]) {
    assert.ok(!svg.includes('NaN'));
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
  }
});

test('batéria: obnova raz za hodinu (nie častejšie ako dovolí Android), žiadne časovače', () => {
  const app = JSON.parse(readFileSync('app.json', 'utf8'));
  const plugin = app.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'react-native-android-widget');
  assert.ok(plugin, 'plugin widgetu v app.json');
  const w = plugin[1].widgets[0];
  assert.equal(w.name, 'Terarium');
  assert.equal(w.updatePeriodMillis, OBNOVA_MS);
  assert.ok(OBNOVA_MS >= 30 * 60 * 1000);
  const obnova = readFileSync('src/widget/obnova.tsx', 'utf8');
  assert.ok(!/setInterval/.test(obnova));
  assert.match(readFileSync('src/widget/TerariumWidget.tsx', 'utf8'), /MENO_WIDGETU = 'Terarium'/);
  assert.match(readFileSync('src/widget/TerariumWidget.tsx', 'utf8'), /clickAction="OPEN_APP"/);
});
