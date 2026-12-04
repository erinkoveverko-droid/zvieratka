/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CRTY, makeGenom, menoZo } from '../src/creature/genome';
import { makeKostra, polomerTela } from '../src/creature/skeleton';
import { makeVzor, triedaVzoru } from '../src/creature/pattern';
import { vyfarbi } from '../src/creature/glass';
import { makeJasterica } from '../src/creature/lizard';
import { paleta } from '../src/art/palettes';
import { saturation, rgbToHex } from '../src/art/color';

const SEMIENKA = Array.from({ length: 24 }, (_, i) => 20261204 + i * 7919);

test('genóm je deterministický a každá časť má vlastnú náhodu', () => {
  for (const s of SEMIENKA.slice(0, 5)) {
    assert.deepEqual(makeGenom(s), makeGenom(s));
    assert.equal(makeGenom(s).meno, menoZo(s));
  }
});

test('gény a osobnosť v hraniciach', () => {
  for (let s = 1; s < 400; s++) {
    const g = makeGenom(s * 104729);
    const t = g.telo;
    assert.ok(t.dlzkaTela >= 0.8 && t.dlzkaTela <= 1.25);
    assert.ok(t.pomerChvosta >= 1.1 && t.pomerChvosta <= 2.1);
    assert.ok(t.sirkaTela >= 0.8 && t.sirkaTela <= 1.3);
    assert.ok([3, 4, 5].includes(t.pocetPrstov));
    assert.ok(t.hreben === 0 || (t.hreben >= 0.3 && t.hreben <= 1));
    assert.ok(t.ostne === 0 || (t.ostne >= 3 && t.ostne <= 7));
    assert.ok(t.ohyb >= -1 && t.ohyb <= 1);
    for (const c of CRTY) assert.ok(g.osobnost[c] >= 0 && g.osobnost[c] <= 1);
    const p = paleta(g.paletaId);
    assert.ok(p && p.aktivna && p.vzory.includes(g.vzor));
    assert.ok(g.meno.length >= 3 && g.rodnyList.hmotnost > 0);
    assert.ok(g.rodnyList.priNarodeni && g.rodnyList.poznamka);
  }
});

test('24 jašteríc je rôznych', () => {
  const gs = SEMIENKA.map(makeGenom);
  assert.ok(new Set(gs.map((g) => g.meno)).size >= 20, 'mená sa opakujú');
  assert.ok(new Set(gs.map((g) => g.paletaId)).size >= 10, 'málo paliet');
  assert.ok(new Set(gs.map((g) => g.vzor)).size >= 4, 'málo vzorov');
  assert.ok(new Set(gs.map((g) => g.telo.tvarHlavy)).size >= 3, 'málo tvarov hlavy');
  const dlzky = gs.map((g) => polomerTela(g.telo).L);
  assert.ok(Math.max(...dlzky) / Math.min(...dlzky) > 1.3, 'všetky rovnako dlhé');
});

test('kostra je vždy jašterica: hlava, trup, 4 nohy s prstami, dlhý chvost', () => {
  for (const s of SEMIENKA) {
    const g = makeGenom(s);
    const k = makeKostra(g);
    const { T } = polomerTela(g.telo);
    assert.equal(k.nohy.length, 4);
    for (const n of k.nohy) assert.equal(n.prsty.length, g.telo.pocetPrstov);
    assert.equal(k.oci.length, 2);
    assert.ok(k.L - k.panva > T, 'chvost dlhší ako trup');
    // hlava užšia ako trup v najširšom mieste, ale nie tenká
    const rHlava = Math.max(...Array.from(k.r.slice(0, Math.round(k.H / k.ds))));
    const rTrup = Math.max(...Array.from(k.r.slice(Math.round(k.krk / k.ds), Math.round(k.panva / k.ds))));
    assert.ok(rHlava < rTrup * 1.3 && rHlava > rTrup * 0.55, `hlava ${rHlava} trup ${rTrup}`);
    // chvost sa zužuje
    const n = k.r.length;
    assert.ok(k.r[n - 3] < k.r[Math.round(k.panva / k.ds)] * 0.3);
    for (const st of k.stavce) assert.ok(Number.isFinite(st.x) && Number.isFinite(st.y));
    // nohy po stranách: ľavá a pravá na opačných stranách chrbtice
    const [pl, pp] = k.nohy;
    assert.ok(Math.hypot(pl.chodidlo.x - pp.chodidlo.x, pl.chodidlo.y - pp.chodidlo.y) > 15);
  }
});

test('vzor kože: každý typ má zmes základu a vzoru', () => {
  for (const typ of ['skvrny', 'oka', 'labyrint', 'pasy', 'mramor'] as const) {
    for (const s of [1, 2, 3]) {
      const v = makeVzor(typ, s * 31337);
      let vzor = 0;
      for (const b of v.b) if (triedaVzoru(v, b) > 0) vzor++;
      const podiel = vzor / v.b.length;
      assert.ok(podiel > 0.04 && podiel < 0.96, `${typ}/${s}: podiel vzoru ${podiel.toFixed(2)}`);
    }
  }
});

test('sklo: hranice, determinizmus, teplota a vek menia farby', () => {
  const a = makeJasterica(SEMIENKA[3]);
  const b = makeJasterica(SEMIENKA[3]);
  assert.deepEqual(Array.from(a.sklo.region), Array.from(b.sklo.region));
  const sk = a.sklo;
  let vnutri = 0;
  for (let i = 0; i < sk.region.length; i++) {
    assert.ok(sk.alfa[i] >= 0 && sk.alfa[i] <= 1 && sk.olovo[i] >= 0 && sk.olovo[i] <= 1);
    if (sk.alfa[i] > 0) {
      vnutri++;
      assert.ok(sk.region[i] >= 0 && sk.region[i] < sk.farbyRegionov.length);
    }
  }
  assert.ok(vnutri > sk.region.length * 0.25);
  assert.ok(sk.pocetBuniek > 30, 'málo sklíčok');
  // priemerná sýtosť skla mimo olova
  const sytost = (t: number, v: number) => {
    const px = vyfarbi(sk, t, v);
    let sum = 0, n = 0;
    for (let i = 0; i < sk.region.length; i += 7) {
      if (sk.alfa[i] < 1 || sk.olovo[i] > 0.1) continue;
      sum += saturation(rgbToHex({ r: px[i * 4], g: px[i * 4 + 1], b: px[i * 4 + 2] }));
      n++;
    }
    return sum / n;
  };
  assert.ok(sytost(0.6, 0) > sytost(0.1, 0) + 0.05, 'studená má byť sivšia');
  assert.ok(sytost(0.6, 0) > sytost(0.6, 1) + 0.05, 'stará má byť sivšia');
});

test('generovanie je rýchle (desktop < 100 ms ≈ mobil < 300 ms)', () => {
  makeJasterica(1); // zahriatie
  const casy = SEMIENKA.map((s) => makeJasterica(s).ms);
  const priemer = casy.reduce((x, y) => x + y, 0) / casy.length;
  assert.ok(priemer < 100, `priemer ${priemer.toFixed(1)} ms`);
});
