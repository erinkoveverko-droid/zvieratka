// Fáza 6: smrť (prevrátenie, póza na chrbte), jama a prenesenie, pochovanie, cintorín, trofej.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRAZDNE, type DataV2 } from '../src/model';
import { hotovo, pochovaj, pridajPodulohu, pridajUlohu, tik, zacni, zrus } from '../src/logic/ulohy';
import { DEN, HOD } from '../src/logic/teplota';
import { SMRT_S, drzVnutri, miestoHrobu, nadJamou, osTela, pochovanie, posunTelo, pozaMrtvej, prevrat } from '../src/creature/smrt';
import { makeJasterica } from '../src/creature/lizard';
import { makeSvet, makeZviera } from '../src/creature/behavior';
import { napozuj } from '../src/creature/motion';
import { kruh, plocha, voronoi } from '../src/art/voronoi';
import { rng } from '../src/logic/random';
import { dlzkaZivota, epitaf, najvacsiUspech, obdobie, uspechTrofeje } from '../src/logic/pamat';

const T0 = new Date(2026, 11, 7, 10, 0, 0).getTime();
const posledna = (d: DataV2) => d.ulohy[d.ulohy.length - 1];

test('prevrátenie: potácanie → na chrbát (f = -1) → krížiky, plynulo, bez skokov', () => {
  assert.equal(prevrat(0).f, 1);
  assert.equal(prevrat(0).krizik, false);
  const koniec = prevrat(SMRT_S + 5);
  assert.deepEqual([koniec.f, koniec.krizik, koniec.oci], [-1, true, 0]);
  let pred = prevrat(0);
  for (let t = 0.01; t <= SMRT_S + 0.2; t += 0.01) {
    const p = prevrat(t);
    assert.ok(Math.abs(p.f - pred.f) < 0.12, `skok f pri ${t.toFixed(2)} s`);
    assert.ok(p.f >= -1.2 && p.f <= 1);
    pred = p;
  }
  // v polovici prevrátenia je bokom a vo vzduchu
  const stred = prevrat(0.7 + 0.45);
  assert.ok(Math.abs(stred.f) < 0.2 && stred.zdvih > 0.9);
});

test('póza na chrbte: chrbtica ostáva, nožičky skrčené (kratšie), prsty pri chodidle', () => {
  for (const seed of [3, 17, 4242, 9001]) {
    const j = makeJasterica(seed);
    const svet = makeSvet(540, 900);
    const z = makeZviera(0, j, svet, seed);
    const k = napozuj(j.kostra, z.telo);
    const m = pozaMrtvej(k);
    assert.deepEqual(m.stavce, k.stavce);
    m.nohy.forEach((n, i) => {
      const pred = Math.hypot(k.nohy[i].chodidlo.x - k.nohy[i].rameno.x, k.nohy[i].chodidlo.y - k.nohy[i].rameno.y);
      const po = Math.hypot(n.chodidlo.x - n.rameno.x, n.chodidlo.y - n.rameno.y);
      assert.ok(po < pred, `noha ${i} nie je skrčená`);
      for (const pr of n.prsty) assert.ok(Math.hypot(pr.b.x - n.chodidlo.x, pr.b.y - n.chodidlo.y) < 12);
      for (const q of n.kusy) for (const p of q.pts) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
    });
    const os = osTela(k);
    assert.ok(Number.isFinite(os.a) && Math.hypot(os.x - k.stavce[0].x, os.y - k.stavce[0].y) < k.L);
  }
});

test('jama: vpravo dole, vnútri terária, mimo lampy aj kôry; telo sa dá preniesť a pustiť nad ňou', () => {
  for (const [w, h] of [[540, 900], [540, 1100], [540, 700]]) {
    const svet = makeSvet(w, h);
    const j = miestoHrobu(svet);
    assert.ok(j.x - j.r * 1.25 > 0 && j.x + j.r * 1.25 < w && j.y + j.r < h && j.y - j.r * 1.6 > 0);
    assert.ok(Math.hypot(j.x - svet.lampa.x, j.y - svet.lampa.y) > j.r + svet.lampa.r * 0.8);
    assert.ok(Math.hypot(j.x - svet.ukryt.x, j.y - svet.ukryt.y) > j.r + svet.ukryt.r);
    const z = makeZviera(0, makeJasterica(77), svet, 77, 0, 1, { x: 120, y: 200 });
    const os0 = osTela(napozuj(z.j.kostra, z.telo));
    assert.equal(nadJamou(os0.x, os0.y, j), false);
    posunTelo(z.telo, j.x - os0.x + 10, j.y - os0.y - 8);
    const os1 = osTela(napozuj(z.j.kostra, z.telo));
    assert.ok(nadJamou(os1.x, os1.y, j));
    const p = drzVnutri(-50, h + 80, svet);
    assert.ok(p.x > 0 && p.y < h);
  }
});

test('pochovanie: scvrkne sa a vtiahne do jamy, potom hotovo', () => {
  let pred = pochovanie(0);
  assert.equal(pred.mierka, 1);
  for (let t = 0.05; t < 1.2; t += 0.05) {
    const b = pochovanie(t);
    assert.ok(b.mierka <= pred.mierka + 1e-9 && b.vtah >= pred.vtah - 1e-9);
    pred = b;
  }
  assert.ok(pochovanie(2).hotovo && pochovanie(2).mierka < 0.2);
});

test('mŕtva leží v teráriu, kým ju nepochováš; potom je v cintoríne s epitafom', () => {
  let d = pridajUlohu(PRAZDNE, { typ: 'jednorazova', nazov: 'Daňové priznanie', ked: '', termin: T0 + DEN }, T0, 1234);
  const id = posledna(d).id;
  d = zacni(d, id, undefined, T0 + HOD);
  d = tik(d, T0 + 40 * DEN);
  assert.equal(d.hroby.length, 1);
  const h = d.hroby[0];
  assert.equal(h.pochovana, undefined);
  assert.match(h.pricina, /Daňové priznanie/);
  d = pochovaj(d, h.id, T0 + 40 * DEN + 1000);
  assert.equal(d.hroby[0].pochovana, T0 + 40 * DEN + 1000);
  assert.equal(d.log[d.log.length - 1].typ, 'pochovana');
  // druhé pochovanie nič nezmení
  const d2 = pochovaj(d, h.id, T0 + 41 * DEN);
  assert.equal(d2.hroby[0].pochovana, T0 + 40 * DEN + 1000);
  // epitaf: neprázdny, stále rovnaký
  assert.ok(epitaf(h).length > 5);
  assert.equal(epitaf(h), epitaf({ ...h }));
});

test('trofej: najväčší úspech podľa toho, ako to dopadlo', () => {
  const jedna = (termin: number | undefined, kedy: number) => {
    let d = pridajUlohu(PRAZDNE, { typ: 'jednorazova', nazov: 'Esej', ked: '', termin }, T0, 55);
    const id = posledna(d).id;
    d = zacni(d, id, undefined, T0 + HOD);
    d = hotovo(d, id, undefined, kedy);
    return d.trofeje[0];
  };
  assert.match(jedna(T0 + 5 * DEN, T0 + 2 * HOD).uspech!, /4 dni pred termínom/);
  assert.match(jedna(T0 + 6 * HOD, T0 + 2 * HOD).uspech!, /4 h pred termínom/);
  assert.match(jedna(T0 + HOD, T0 + 3 * HOD).uspech!, /po termíne/);
  assert.match(jedna(undefined, T0 + 3 * HOD).uspech!, /za jeden deň/);
  const t = jedna(undefined, T0 + 3 * HOD);
  assert.ok(t.teplota !== undefined && t.teplota > 0);

  // oblasť: 3 podúlohy za deň, potom uzavretie → trofej
  let d = pridajUlohu(PRAZDNE, { typ: 'oblast', nazov: 'Gitara', ked: '' }, T0, 66);
  const id = posledna(d).id;
  d = zacni(d, id, undefined, T0 + HOD);
  for (let k = 0; k < 3; k++) {
    d = pridajPodulohu(d, id, `Akord ${k}`, undefined, T0 + HOD);
    const p = posledna(d).podulohy[k];
    d = hotovo(d, id, p.id, T0 + (2 + k) * HOD);
  }
  d = zrus(d, id, T0 + 3 * DEN);
  assert.equal(d.trofeje[0].uspech, '3 podúlohy za jeden deň');
  assert.equal(najvacsiUspech({ ...posledna(d), podulohy: [] }, [], T0), 'Vydržala. To je tiež výkon.');
  // stará trofej bez textu
  assert.equal(uspechTrofeje({ ...d.trofeje[0], uspech: undefined, hotovychPoduloh: 2 }), '2 podúlohy');
});

test('dátumy a dĺžka života na náhrobku a trofeji', () => {
  assert.equal(dlzkaZivota(T0, T0 + 3 * HOD), '3 h');
  assert.equal(dlzkaZivota(T0, T0 + DEN + HOD), '1 deň');
  assert.equal(dlzkaZivota(T0, T0 + 12 * DEN), '12 dní');
  assert.equal(obdobie(T0, T0 + HOD), '7. 12. 2026');
  assert.equal(obdobie(T0, T0 + 3 * DEN), '7. 12. 2026 – 10. 12. 2026');
});

test('Voronoi pozadie medailónu: bunky pokryjú celý kruh bez dier a prekryvov', () => {
  const r = rng(9);
  const body = Array.from({ length: 46 }, () => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 300;
    return { x: 500 + Math.cos(a) * d, y: 480 + Math.sin(a) * d };
  });
  const hranica = kruh(500, 480, 320, 96);
  const bunky = voronoi(body, hranica);
  assert.equal(bunky.length, 46);
  const spolu = bunky.reduce((s, b) => s + plocha(b.bunka), 0);
  assert.ok(Math.abs(spolu - plocha(hranica)) / plocha(hranica) < 1e-6);
});
