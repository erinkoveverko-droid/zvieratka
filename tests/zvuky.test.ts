import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SR, ZVUKY, syntetizuj, wav, type NazovZvuku } from '../src/zvuk/synteza';
import { HLASITOST, MAX_ZA_SEKUNDU, ODSTUP, PREDVOLENE_ZVUKY, dalsieCvrliknutie, makeStrazca, smieZnie, type Zvuk } from '../src/logic/zvuky';
import { rng } from '../src/logic/random';

const nazvy = Object.keys(ZVUKY) as NazovZvuku[];

/** Ťažisko spektra (Hz) cez priamu DFT na riedkej mriežke frekvencií. */
function taziskoSpektra(x: Float32Array) {
  let s = 0, w = 0;
  const N = Math.min(x.length, 4096);
  for (let f = 100; f < SR / 2; f += 100) {
    let re = 0, im = 0;
    for (let i = 0; i < N; i++) { const a = (2 * Math.PI * f * i) / SR; re += x[i] * Math.cos(a); im -= x[i] * Math.sin(a); }
    const m = Math.hypot(re, im);
    s += m * f; w += m;
  }
  return s / w;
}

test('zvuky: syntéza je deterministická, krátka, bez prebudenia a cvaknutí', () => {
  for (const k of nazvy) {
    const a = syntetizuj(k), b = syntetizuj(k);
    assert.deepEqual(a, b, k);
    const dlzka = a.length / SR;
    assert.ok(dlzka > 0.1 && dlzka <= 2.5, `${k}: ${dlzka} s`);
    let mx = 0;
    for (const v of a) { assert.ok(Number.isFinite(v), k); mx = Math.max(mx, Math.abs(v)); }
    assert.ok(Math.abs(mx - 0.9) < 1e-6, `${k}: špička ${mx}`);
    assert.ok(Math.abs(a[0]) < 1e-9, `${k}: začína od nuly`);
    assert.ok(Math.abs(a[a.length - 1]) < 0.01, `${k}: končí potichu`);
  }
});

test('zvuky: cvrček je vysoko, lampa nízko, sklo v strede', () => {
  const c = taziskoSpektra(syntetizuj('cvrlik1'));
  const l = taziskoSpektra(syntetizuj('lampa'));
  const s = taziskoSpektra(syntetizuj('sklo'));
  assert.ok(c > 3500, `cvrček ${c}`);
  assert.ok(l < 2000, `lampa ${l}`);
  assert.ok(s > l && s < c, `sklo ${s}`);
});

test('zvuky: WAV hlavička a súbory v assets sedia so syntézou', () => {
  const x = syntetizuj('sklo');
  const b = wav(x);
  const v = new DataView(b.buffer);
  assert.equal(String.fromCharCode(...b.slice(0, 4)), 'RIFF');
  assert.equal(v.getUint32(24, true), SR);
  assert.equal(v.getUint32(40, true), x.length * 2);
  for (const k of nazvy) {
    const f = readFileSync(`assets/sounds/${k}.wav`);
    assert.deepEqual(new Uint8Array(f), wav(syntetizuj(k)), `${k}.wav je starý → npm run zvuky`);
    assert.ok(f.length < 120 * 1024, `${k}: ${f.length} B`);
  }
});

test('zvuky: vypínač, okolie a predvolené nastavenie', () => {
  assert.deepEqual(PREDVOLENE_ZVUKY, { zapnute: true, okolie: true });
  assert.equal(smieZnie({ zapnute: false, okolie: true }, 'sklo'), false);
  assert.equal(smieZnie({ zapnute: true, okolie: false }, 'cvrlik'), false);
  assert.equal(smieZnie({ zapnute: true, okolie: false }, 'lampa'), false);
  assert.equal(smieZnie({ zapnute: true, okolie: false }, 'trofej'), true);
  for (const z of Object.keys(HLASITOST) as Zvuk[]) assert.ok(HLASITOST[z] > 0 && HLASITOST[z] <= 1);
  // okolie je tichšie než udalosti
  assert.ok(Math.max(HLASITOST.cvrlik, HLASITOST.lampa, HLASITOST.suchot) < Math.min(HLASITOST.sklo, HLASITOST.trofej, HLASITOST.liahnutie));
});

test('zvuky: strážca drží odstupy a max zvukov za sekundu', () => {
  const s = makeStrazca();
  const n = PREDVOLENE_ZVUKY;
  assert.equal(s(n, 'lampa', 0), true);
  assert.equal(s(n, 'lampa', ODSTUP.lampa * 1000 - 1), false);
  assert.equal(s(n, 'lampa', ODSTUP.lampa * 1000), true);
  // ťuky na sklo rýchlo za sebou: prejde každý po odstupe, limit za sekundu ich neobmedzí
  const t = makeStrazca();
  let sklo = 0;
  for (let ms = 0; ms < 1000; ms += 50) if (t(n, 'sklo', ms)) sklo++;
  assert.ok(sklo >= 6 && sklo <= 9, `sklo ${sklo}`);
  // okolie + jazyk naraz: najviac MAX_ZA_SEKUNDU
  const u = makeStrazca();
  const zvuky: Zvuk[] = ['cvrlik', 'suchot', 'jazyk', 'lampa'];
  const ok = zvuky.filter((z) => u(n, z, 10)).length;
  assert.equal(ok, MAX_ZA_SEKUNDU);
  // vypnuté: nič
  const v = makeStrazca();
  assert.equal(v({ zapnute: false, okolie: true }, 'trofej', 0), false);
});

test('zvuky: cvrčky cvrlikajú riedko, v noci častejšie, bez cvrčkov ticho', () => {
  assert.equal(dalsieCvrliknutie(0, false, Math.random), Infinity);
  const r = rng(5);
  const priemer = (pocet: number, noc: boolean) => { let s = 0; for (let i = 0; i < 400; i++) s += dalsieCvrliknutie(pocet, noc, r); return s / 400; };
  const den1 = priemer(1, false), noc1 = priemer(1, true), den6 = priemer(6, false);
  assert.ok(den1 > 15 && den1 < 23, `deň ${den1}`);
  assert.ok(noc1 < den1, `noc ${noc1}`);
  assert.ok(den6 < den1 && den6 >= den1 / 2.1, `6 cvrčkov ${den6}`);
  // za hodinu pri jednom cvrčkovi cez deň najviac ~ 450 cvrliknutí (min 8 s)
  for (let i = 0; i < 1000; i++) assert.ok(dalsieCvrliknutie(1, false, r) >= 8);
});
