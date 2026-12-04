/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeJasterica } from '../src/creature/lizard';
import { ik, krokTela, makeRig, makeTelo, napozuj } from '../src/creature/motion';
import { cielFps, krokTerarium, makeSvet, makeZviera, tempo, type Zviera } from '../src/creature/behavior';
import { denNoc, TESTOVACI_ROZVRH } from '../src/logic/dennoc';

const j = makeJasterica(4101);

test('IK: kosti majú svoju dĺžku a chodidlo dosiahne cieľ', () => {
  const r = { x: 0, y: 0 };
  const { koleno, chodidlo } = ik(r, { x: 15, y: 5 }, 11, 10, 1);
  assert.ok(Math.abs(Math.hypot(koleno.x, koleno.y) - 11) < 1e-6);
  assert.ok(Math.abs(Math.hypot(chodidlo.x - koleno.x, chodidlo.y - koleno.y) - 10) < 1e-6);
  assert.ok(Math.hypot(chodidlo.x - 15, chodidlo.y - 5) < 1e-6);
  // ďaleko → natiahnutá noha, nie roztrhnutá
  const d = ik(r, { x: 100, y: 0 }, 11, 10, 1);
  assert.ok(Math.hypot(d.chodidlo.x, d.chodidlo.y) <= 21 + 1e-6);
});

test('chrbtica drží dĺžku segmentov a ohyb pri chôdzi v kruhu', () => {
  const rig = makeRig(j.kostra);
  const t = makeTelo(j.kostra, rig, 300, 300, 0);
  for (let f = 0; f < 600; f++) krokTela(t, { dt: 1 / 30, smer: t.smer + 0.3, v: 40, pohlad: 0 });
  for (let i = 1; i < rig.n; i++) {
    const d = Math.hypot(t.px[i] - t.px[i - 1], t.py[i] - t.py[i - 1]);
    assert.ok(Math.abs(d - rig.ds) < 1e-3, `segment ${i}: ${d}`);
  }
  for (let i = rig.krk + 2; i < rig.n; i++) {
    const a1 = Math.atan2(t.py[i] - t.py[i - 1], t.px[i] - t.px[i - 1]);
    const a0 = Math.atan2(t.py[i - 1] - t.py[i - 2], t.px[i - 1] - t.px[i - 2]);
    const d = Math.abs(Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)));
    assert.ok(d <= rig.ohybMax[i] + 1e-4);
  }
});

test('nohy kráčajú v diagonálnych pároch a nezostávajú pozadu', () => {
  const rig = makeRig(j.kostra);
  const t = makeTelo(j.kostra, rig, 100, 300, 0);
  let kroky = 0;
  let maxNaraz = 0;
  for (let f = 0; f < 300; f++) {
    const pred = t.nohy.map((n) => n.krok >= 0);
    krokTela(t, { dt: 1 / 30, smer: 0, v: 35, pohlad: 0 });
    const teraz = t.nohy.map((n) => n.krok >= 0);
    teraz.forEach((k, i) => { if (k && !pred[i]) kroky++; });
    maxNaraz = Math.max(maxNaraz, teraz.filter(Boolean).length);
    // ľavá predná + pravá predná nikdy naraz
    const n = rig.nohy.map((r) => r.noha);
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
      const diag = n[a].predna !== n[b].predna && n[a].strana !== n[b].strana;
      if (!diag && teraz[a] && teraz[b]) {
        // výnimka: natiahnutá noha smie ísť hocikedy — nemá sa stať pri rovnej chôdzi
        assert.fail(`nohy ${a} a ${b} kročili naraz`);
      }
    }
  }
  assert.ok(kroky > 12, `málo krokov: ${kroky}`);
  assert.ok(maxNaraz <= 2);
  // po zastavení sa nohy usadia blízko pokojových miest
  for (let f = 0; f < 90; f++) krokTela(t, { dt: 1 / 30, smer: 0, v: 0, pohlad: 0 });
  const k = napozuj(j.kostra, t);
  k.nohy.forEach((nh, i) => {
    const d = Math.hypot(nh.chodidlo.x - t.nohy[i].x, nh.chodidlo.y - t.nohy[i].y);
    assert.ok(d < 0.5, 'chodidlo je tam, kde stojí noha');
  });
});

test('napozovaná kostra má rovnaký tvar dát ako pôvodná', () => {
  const rig = makeRig(j.kostra);
  const t = makeTelo(j.kostra, rig, 200, 200, 1);
  const k = napozuj(j.kostra, t);
  assert.equal(k.stavce.length, j.kostra.stavce.length);
  assert.equal(k.nad.length, j.kostra.nad.length);
  assert.equal(k.oci.length, 2);
  // v pokoji (bez vlnenia) sú oči rovnako ďaleko od seba ako v kostre
  const d0 = Math.hypot(j.kostra.oci[0].x - j.kostra.oci[1].x, j.kostra.oci[0].y - j.kostra.oci[1].y);
  const d1 = Math.hypot(k.oci[0].x - k.oci[1].x, k.oci[0].y - k.oci[1].y);
  assert.ok(Math.abs(d0 - d1) < 1);
});

function simuluj(sekund: number, ok = { noc: false, svetlo: 1, ospalost: 0 }, teplota = 0.6, vek = 0) {
  const svet = makeSvet(620, 1000);
  const zv: Zviera[] = [4101, 7723, 9182, 1337, 5550].map((s, i) => makeZviera(i, makeJasterica(s), svet, s, teplota, vek));
  const dt = 1 / 30;
  let hybe = 0;
  const draha = zv.map(() => 0);
  const cinnosti = new Map<string, number>();
  let mimo = 0;
  let vKameni = 0;
  for (let f = 0; f < sekund * 30; f++) {
    if (krokTerarium(zv, svet, ok, dt)) hybe++;
    zv.forEach((z, i) => {
      draha[i] += z.telo.v * dt;
      cinnosti.set(z.cinnost, (cinnosti.get(z.cinnost) ?? 0) + 1);
      const h = { x: z.telo.px[z.telo.rig.krk], y: z.telo.py[z.telo.rig.krk] };
      if (h.x < 0 || h.y < 0 || h.x > svet.w || h.y > svet.h) mimo++;
      if (svet.kamene.some((k) => Math.hypot(k.x - h.x, k.y - h.y) < k.r * 0.6)) vKameni++;
    });
  }
  return { zv, svet, hybe: hybe / (sekund * 30), draha, cinnosti, mimo, vKameni };
}

test('10 minút v teráriu: živé, v skle, mimo kameňov, rôzne činnosti', () => {
  const r = simuluj(600);
  assert.equal(r.mimo, 0);
  assert.ok(r.vKameni < 30, `hlava v kameni ${r.vKameni}×`);
  assert.ok(r.draha.every((d) => d > 300), `niekto stojí celý čas: ${r.draha.map(Math.round)}`);
  assert.ok(r.cinnosti.size >= 5, `činnosti: ${[...r.cinnosti.keys()]}`);
  // nie stále 30 FPS: časť času je pokoj
  assert.ok(r.hybe < 0.995 && r.hybe > 0.3, `podiel pohybu ${r.hybe}`);
});

test('studená a stará jašterica je pomalšia', () => {
  const o = j.genom.osobnost;
  assert.ok(tempo({ teplota: 0.1, vek: 0 }, o, 0) < tempo({ teplota: 0.6, vek: 0 }, o, 0) * 0.6);
  assert.ok(tempo({ teplota: 0.6, vek: 0.9 }, o, 0) < tempo({ teplota: 0.6, vek: 0 }, o, 0) * 0.65);
  assert.ok(tempo({ teplota: 0.6, vek: 0 }, o, 1) < tempo({ teplota: 0.6, vek: 0 }, o, 0));
  const tepla = simuluj(120);
  const studena = simuluj(120, undefined, 0.1);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  assert.ok(sum(studena.draha) < sum(tepla.draha) * 0.7, `${sum(studena.draha)} vs ${sum(tepla.draha)}`);
});

test('v noci všetky idú do úkrytu a spia; pokoj = 10 FPS', () => {
  const r = simuluj(150, { noc: true, svetlo: 0, ospalost: 1 });
  const spia = r.zv.filter((z) => z.cinnost === 'spanok').length;
  assert.ok(spia >= 4, `spí ${spia}/5`);
  r.zv.filter((z) => z.cinnost === 'spanok').forEach((z) => {
    const h = { x: z.telo.px[z.telo.rig.krk], y: z.telo.py[z.telo.rig.krk] };
    assert.ok(Math.hypot(h.x - r.svet.ukryt.x, h.y - r.svet.ukryt.y) < r.svet.ukryt.r * 1.4);
    assert.ok(z.oci < 0.2, 'oči zavreté');
  });
  assert.equal(cielFps(false), 10);
  assert.equal(cielFps(true), 30);
});

test('deň/noc podľa rozvrhu spánku a ospalosť z krátkeho spánku', () => {
  // štvrtok 3. 12. 2026
  const d = (h: number, m = 0) => new Date(2026, 11, 3, h, m);
  assert.equal(denNoc(d(12)).noc, false);
  assert.equal(denNoc(d(12)).svetlo, 1);
  assert.equal(denNoc(d(3)).noc, true);
  assert.equal(denNoc(d(23, 45)).noc, true);
  assert.ok(denNoc(d(23, 10)).svetlo < 1, 'súmrak pred spaním');
  assert.ok(denNoc(d(7, 40)).svetlo < 1 && !denNoc(d(7, 40)).noc, 'svitanie');
  // piatok → sobota: spánok 0:30, vstávanie 9:30
  assert.equal(denNoc(new Date(2026, 11, 5, 0, 10)).noc, false);
  assert.equal(denNoc(new Date(2026, 11, 5, 9, 0)).noc, true);
  // štvrtok ráno: noc st 23:30 → št 7:30 = 8 h
  assert.ok(Math.abs(denNoc(d(12)).spankuHodin - 8) < 0.01);
  assert.ok(denNoc(d(12)).ospalost < 0.1);
  assert.ok(denNoc(d(12), TESTOVACI_ROZVRH, null, 5).ospalost > 0.5);
  // „vstal som“ o 5:00 → spal 5,5 h, ospalejší
  assert.ok(denNoc(d(12), TESTOVACI_ROZVRH, d(5)).spankuHodin < 6);
  assert.ok(denNoc(d(12), TESTOVACI_ROZVRH, d(5)).ospalost > 0.3);
});
