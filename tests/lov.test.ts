// Fáza 5: lov cvrčkov. „Hotovo, keď: lov trvá 5–30 s, nikdy sa nezasekne.“
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeJasterica } from '../src/creature/lizard';
import { krokTerarium, makeSvet, makeZviera, LOV_MIN, type UdalostTerarium, type Zviera, type FazaLovu } from '../src/creature/behavior';
import { makeCvrcek, krokCvrcka, type Cvrcek } from '../src/creature/cvrcky';

const DEN = { noc: false, svetlo: 1, ospalost: 0 };
const SEEDY = [4101, 7723, 9182, 1337, 5550, 2024, 31337, 8080];

function scena(seedy: number[], cvrckovNa: number, teplota = 0.6, vek = 0, sim = 1) {
  const svet = makeSvet(540, 900, sim);
  const zv: Zviera[] = seedy.map((s, i) => {
    const z = makeZviera(i, makeJasterica(s), svet, s * 7 + sim, teplota, vek);
    z.kluc = `u${i}`;
    return z;
  });
  const cv: Cvrcek[] = [];
  let id = 0;
  zv.forEach((z) => { for (let k = 0; k < cvrckovNa; k++) cv.push(makeCvrcek(id++, z.kluc, svet, sim * 1000 + id)); });
  return { svet, zv, cv };
}

function simuluj(zv: Zviera[], svet: ReturnType<typeof makeSvet>, cv: Cvrcek[], sekundy: number) {
  const ud: UdalostTerarium[] = [];
  const fazy = new Set<FazaLovu>();
  let najdlhsiBezPohybu = 0;
  for (let k = 0; k < sekundy * 30; k++) {
    krokTerarium(zv, svet, DEN, 1 / 30, cv, ud);
    zv.forEach((z) => z.lov && fazy.add(z.lov.faza));
    for (const z of zv) if (z.lov) najdlhsiBezPohybu = Math.max(najdlhsiBezPohybu, z.lov.t);
  }
  return { ud, fazy, najdlhsiBezPohybu };
}

test('lov: všetky cvrčky zjedené, každý lov 5–30 s, všetky fázy', () => {
  const trvania: number[] = [];
  for (let sim = 1; sim <= 6; sim++) {
    const { svet, zv, cv } = scena(SEEDY.slice(0, 3), 2, 0.6, 0, sim);
    const { ud, fazy } = simuluj(zv, svet, cv, 300);
    const zjedla = ud.filter((u) => u.typ === 'zjedla');
    assert.equal(zjedla.length, cv.length, `sim ${sim}: zjedených ${zjedla.length}/${cv.length}`);
    for (const u of zjedla) if (u.typ === 'zjedla') trvania.push(u.trvanie);
    for (const f of ['zbadanie', 'plizenie', 'vypad', 'jazyk', 'prehltnutie'] as FazaLovu[]) assert.ok(fazy.has(f), `chýba fáza ${f}`);
    assert.ok(cv.every((c) => c.stav === 'zjedeny'));
    assert.ok(zv.every((z) => !z.lov && z.jazyk === 0));
  }
  const min = Math.min(...trvania), max = Math.max(...trvania);
  const avg = trvania.reduce((a, b) => a + b, 0) / trvania.length;
  console.log(`  lovov ${trvania.length}: min ${min.toFixed(1)} s, Ø ${avg.toFixed(1)} s, max ${max.toFixed(1)} s`);
  assert.ok(min >= 5, `najkratší lov ${min}`);
  assert.ok(max <= 30, `najdlhší lov ${max}`);
  assert.ok(LOV_MIN < 5);
});

test('lov: studená a stará jašterica tiež dolovi (pomalšie), do 30 s', () => {
  for (const [tep, vek] of [[0.25, 0], [0.6, 0.9], [0.3, 0.8]]) {
    const { svet, zv, cv } = scena([SEEDY[3]], 2, tep, vek, 3);
    const { ud } = simuluj(zv, svet, cv, 400);
    const zj = ud.filter((u) => u.typ === 'zjedla');
    assert.equal(zj.length, 2, `teplota ${tep} vek ${vek}`);
    for (const u of zj) if (u.typ === 'zjedla') assert.ok(u.trvanie >= 5 && u.trvanie <= 30, `trvanie ${u.trvanie}`);
  }
});

test('lov: veľmi studená neloví (najprv sa musí zohriať)', () => {
  const { svet, zv, cv } = scena([SEEDY[0]], 1, 0.1, 0, 2);
  const { ud } = simuluj(zv, svet, cv, 60);
  assert.equal(ud.length, 0);
});

test('lov: cudzie cvrčky kradnú len žravé a odvážne', () => {
  const { svet, zv, cv } = scena(SEEDY.slice(0, 6), 0, 0.6, 0, 4);
  // cvrčky len pre prvú; ostatné ich môžu ukradnúť
  for (let k = 0; k < 6; k++) cv.push(makeCvrcek(k, 'u0', svet, 50 + k));
  const { ud } = simuluj(zv, svet, cv, 400);
  const zj = ud.filter((u) => u.typ === 'zjedla');
  assert.equal(zj.length, 6);
  for (const u of zj) {
    if (u.typ !== 'zjedla' || u.vlastny) continue;
    const o = u.z.j.genom.osobnost;
    assert.ok(o.zravost > 0.45, `kradla nežravá ${u.z.j.genom.meno}`);
  }
  const kradnute = zj.filter((u) => u.typ === 'zjedla' && !u.vlastny).length;
  console.log(`  ukradnutých ${kradnute}/6`);
});

test('lov: po jedle sa vyhrieva pod lampou', () => {
  const { svet, zv, cv } = scena([SEEDY[1]], 1, 0.6, 0, 5);
  const ud: UdalostTerarium[] = [];
  for (let k = 0; k < 30 * 120 && !ud.length; k++) krokTerarium(zv, svet, DEN, 1 / 30, cv, ud);
  assert.equal(ud.length, 1);
  assert.equal(zv[0].cinnost, 'vyhrievanie');
  assert.ok(zv[0].najedena > 20);
});

test('cvrček: pád, útek pred rýchlou jaštericou, schovávanie, v skle', () => {
  const svet = makeSvet(540, 900, 1);
  const c = makeCvrcek(0, 'x', svet, 9);
  assert.equal(c.stav, 'pada');
  const stavy = new Set<string>();
  let utekol = false;
  for (let k = 0; k < 30 * 120; k++) {
    // jašterica beží rovno na neho každých 10 s
    const hrozba = k % 300 < 60 ? [{ x: c.x + 30, y: c.y, v: 40, lovi: false }] : [];
    const pred: string = c.stav;
    krokCvrcka(c, hrozba, svet, false, 1 / 30);
    if (pred !== 'skok' && (c.stav as string) === 'skok') utekol = true;
    stavy.add(c.stav);
    assert.ok(c.x >= 40 && c.x <= svet.w - 40 && c.y >= 40 && c.y <= svet.h - 40, 'cvrček mimo terária');
    for (const km of svet.kamene) if ((c.stav as string) !== 'skok') assert.ok(Math.hypot(c.x - km.x, c.y - km.y) >= km.r + 8, 'cvrček v kameni');
  }
  assert.ok(utekol, 'neutiekol');
  for (const s of ['sedi', 'chodi', 'skok', 'skryty']) assert.ok(stavy.has(s), `chýba stav ${s}`);
});

test('odchod na slobodu: po zjedení odíde z terária', () => {
  const { svet, zv } = scena([SEEDY[2]], 0, 0.6, 0, 6);
  zv[0].odchod = true;
  const ud: UdalostTerarium[] = [];
  for (let k = 0; k < 30 * 60 && !ud.length; k++) krokTerarium(zv, svet, DEN, 1 / 30, [], ud);
  assert.equal(ud[0]?.typ, 'odisla');
});

test('lov: nikdy sa nezasekne (8 terárií, 5 jašteríc, rôzna teplota a vek, striedanie dňa a noci)', () => {
  let lovov = 0, max = 0, min = Infinity;
  for (let sim = 11; sim <= 18; sim++) {
    const svet = makeSvet(540, 900, sim);
    const zv: Zviera[] = SEEDY.slice(0, 5).map((s, i) => {
      const z = makeZviera(i, makeJasterica(s), svet, s + sim * 31, 0.25 + ((sim * 7 + i * 3) % 10) / 13, ((sim + i) % 5) / 5.5);
      z.kluc = `u${i}`;
      return z;
    });
    const cv: Cvrcek[] = [];
    zv.forEach((z, i) => { for (let k = 0; k < 3; k++) cv.push(makeCvrcek(i * 3 + k, z.kluc, svet, sim * 100 + i * 3 + k)); });
    const ud: UdalostTerarium[] = [];
    for (let k = 0; k < 30 * 900 && ud.length < cv.length; k++) {
      const noc = Math.floor(k / (30 * 120)) % 3 === 2; // 4 min deň, 2 min noc
      krokTerarium(zv, svet, noc ? { noc: true, svetlo: 0, ospalost: 1 } : DEN, 1 / 30, cv, ud);
    }
    const zj = ud.filter((u) => u.typ === 'zjedla');
    assert.equal(zj.length, cv.length, `sim ${sim}: ${zj.length}/${cv.length}`);
    for (const u of zj) if (u.typ === 'zjedla') { lovov++; max = Math.max(max, u.trvanie); min = Math.min(min, u.trvanie); }
  }
  console.log(`  ${lovov} lovov: ${min.toFixed(1)}–${max.toFixed(1)} s`);
  assert.ok(min >= 5 && max <= 30);
});
