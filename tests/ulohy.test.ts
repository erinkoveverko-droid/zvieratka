/// <reference types="node" />
// Fáza 4: logika úloh ↔ jašteríc, teplota, odpustenie, migrácia v1 → v2, notifikácie.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PRAZDNE, jeAktivna, type DataV2 } from '../src/model';
import type { AppData } from '../src/types';
import {
  hotovo, napisList, pochovaj, pridajPodulohu, pridajUlohu, tik, ukonciPauzu, vstalSom, zacni, zacniPauzu, zrus, zmazPodulohu,
} from '../src/logic/ulohy';
import { BONUS_START, DEN, HOD, TEPLOTA_LIAHNUTIA, stupne, teplotaAt, vekAt } from '../src/logic/teplota';
import { migrujV1 } from '../src/logic/migracia';
import { mimoNoci, planNotifikacii } from '../src/logic/notifikacie';
import { koniecNoci } from '../src/logic/dennoc';
import { nacitaj, uloz, KLUC_V1, KLUC_V2, KLUC_ZALOHA_V1 } from '../src/storage';

const T0 = new Date(2026, 11, 7, 10, 0, 0).getTime(); // pondelok 10:00
let s = 100;
const seed = () => ++s;

const jedna = (d: DataV2, nazov = 'Bakalárka', termin = T0 + DEN) =>
  pridajUlohu(d, { typ: 'jednorazova', nazov, ked: 'po raňajkách', kategoria: 'skola', termin }, T0, seed());
const posledna = (d: DataV2) => d.ulohy[d.ulohy.length - 1];

test('nová úloha = vajíčko, ktoré nechladne', () => {
  const d = jedna(PRAZDNE);
  const u = posledna(d);
  assert.equal(u.jasterica.vylahnuta, undefined);
  assert.ok(u.jasterica.meno.length > 1);
  assert.equal(teplotaAt(u, [], T0 + 10 * DEN), TEPLOTA_LIAHNUTIA);
  const t = tik(d, T0 + 10 * DEN);
  assert.equal(t.hroby.length, 0);
});

test('▶ Začínam vyliahne vajíčko, teplo za začiatok len raz', () => {
  let d = jedna(PRAZDNE);
  const id = posledna(d).id;
  d = zacni(d, id, undefined, T0 + HOD);
  const u = posledna(d);
  assert.equal(u.jasterica.vylahnuta, T0 + HOD);
  assert.equal(u.jasterica.teplota, TEPLOTA_LIAHNUTIA);
  assert.ok(d.log.some((e) => e.typ === 'vyliahnuta'));
  const d2 = zacni(d, id, undefined, T0 + 2 * HOD);
  assert.ok(teplotaAt(posledna(d2), [], T0 + 2 * HOD) < TEPLOTA_LIAHNUTIA, 'druhý začiatok nezohreje');
});

test('chladnutie: 5 dní bez ničoho = smrť, hrob, úloha dostane nové vajíčko', () => {
  let d = pridajUlohu(PRAZDNE, { typ: 'jednorazova', nazov: 'Bez termínu' }, T0, seed());
  d = zacni(d, posledna(d).id, undefined, T0);
  const u = posledna(d);
  assert.ok(Math.abs(teplotaAt(u, [], T0 + 24 * HOD) - (TEPLOTA_LIAHNUTIA - 0.2)) < 1e-9);
  const mrtva = tik(d, T0 + 6 * DEN, () => 777);
  assert.equal(mrtva.hroby.length, 1);
  const h = mrtva.hroby[0];
  assert.ok(Math.abs(h.zomrela - (T0 + TEPLOTA_LIAHNUTIA * 120 * HOD)) < 60_000);
  assert.equal(h.pochovana, undefined, 'leží v teráriu, kým ju nepochováš');
  assert.match(h.pricina, /zima/);
  const nova = posledna(mrtva);
  assert.ok(jeAktivna(nova));
  assert.equal(nova.jasterica.seed, 777);
  assert.equal(nova.jasterica.vylahnuta, undefined);
  const poch = pochovaj(mrtva, h.id, T0 + 7 * DEN);
  assert.equal(poch.hroby[0].pochovana, T0 + 7 * DEN);
});

test('zmeškaný termín chladí rýchlejšie, starnutie je nevratné', () => {
  let d = jedna(PRAZDNE, 'Esej', T0 + 2 * HOD);
  const id = posledna(d).id;
  d = zacni(d, id, undefined, T0);
  const u = posledna(d);
  const pokles = TEPLOTA_LIAHNUTIA - teplotaAt(u, [], T0 + 26 * HOD);
  assert.ok(Math.abs(pokles - (26 / 120 + 24 / 240)) < 1e-9);
  // vychladni nízko, potom zohrej: vek ostane
  const neskoro = T0 + 50 * HOD;
  assert.ok(vekAt(u, [], neskoro) > 0.3);
  const vekPred = vekAt(u, [], neskoro);
  d = pridajPodulohu(d, id, 'x', undefined, neskoro); // len tik
  assert.ok(posledna(d).jasterica.vek >= vekPred - 1e-9);
  assert.equal(stupne(1), 38);
  assert.equal(stupne(0), 12);
});

test('jednorazová hotovo → jašterica odíde na slobodu, trofej', () => {
  let d = jedna(PRAZDNE);
  const id = posledna(d).id;
  d = zacni(d, id, undefined, T0 + HOD);
  d = hotovo(d, id, undefined, T0 + 3 * HOD);
  assert.equal(posledna(d).hotovo, T0 + 3 * HOD);
  assert.equal(d.trofeje.length, 1);
  assert.equal(d.trofeje[0].uloha, 'Bakalárka');
  assert.ok(d.log.some((e) => e.typ === 'hotovo' && e.nacas === true));
  assert.equal(tik(d, T0 + 30 * DEN).hroby.length, 0, 'odídená nechladne');
});

test('oblasť: podúlohy, sedenia max raz za 2 h, zrušenie = trofej', () => {
  let d = pridajUlohu(PRAZDNE, { typ: 'oblast', nazov: 'Gitara', podulohy: [{ co: 'stupnice' }, { co: 'akordy', termin: T0 + DEN }] }, T0, seed());
  const u0 = posledna(d);
  assert.equal(u0.podulohy.length, 2);
  assert.equal(u0.termin, undefined);
  d = zacni(d, u0.id, u0.podulohy[0].id, T0 + HOD);
  assert.ok(posledna(d).jasterica.vylahnuta);
  const t1 = posledna(d).jasterica.teplota;
  d = hotovo(d, u0.id, u0.podulohy[0].id, T0 + HOD);
  assert.ok(posledna(d).jasterica.teplota > t1);
  // sedenie na celej oblasti
  d = zacni(d, u0.id, undefined, T0 + 2 * HOD);
  const a = teplotaAt(posledna(d), [], T0 + 2 * HOD);
  d = zacni(d, u0.id, undefined, T0 + 2.5 * HOD);
  assert.ok(teplotaAt(posledna(d), [], T0 + 2.5 * HOD) <= a, 'ťukanie Začínam nezohrieva');
  d = zrus(d, u0.id, T0 + 5 * HOD);
  assert.equal(d.trofeje.length, 1);
  assert.equal(d.trofeje[0].hotovychPoduloh, 1);
  d = zmazPodulohu(d, u0.id, u0.podulohy[1].id, T0 + 6 * HOD);
});

test('zrušenie: vajíčko zmizne, jednorazová jašterica odíde bez trofeje', () => {
  let d = jedna(PRAZDNE);
  d = zrus(d, posledna(d).id, T0 + HOD);
  assert.equal(d.trofeje.length, 0);
  assert.ok(!jeAktivna(posledna(d)));
  let e = jedna(PRAZDNE);
  e = zacni(e, posledna(e).id, undefined, T0);
  e = zrus(e, posledna(e).id, T0 + HOD);
  assert.equal(e.trofeje.length, 0);
  assert.ok(e.log.some((x) => x.typ === 'odisla'));
});

test('list odpustenia: krátky neprejde, dlhý = 24 h bez chladnutia, bez limitu', () => {
  let d = jedna(PRAZDNE);
  d = zacni(d, posledna(d).id, undefined, T0);
  const kratky = napisList(d, 'sorry', T0 + HOD);
  assert.equal(kratky.ok, false);
  const text = 'Prepáčte, včera som bol celý deň u babky v nemocnici a na bakalárku som nemal ani hlavu, ani čas. Zajtra začnem ráno.';
  const r = napisList(d, text, T0 + HOD);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.match(r.reakcia, /prepáč/);
  const u = posledna(r.data);
  const t1 = teplotaAt(u, r.data.pauzy, T0 + HOD);
  assert.equal(teplotaAt(u, r.data.pauzy, T0 + 20 * HOD), t1);
  assert.ok(teplotaAt(u, r.data.pauzy, T0 + 30 * HOD) < t1);
  // druhý list hneď znova: povolené
  const r2 = napisList(r.data, text, T0 + 2 * HOD);
  assert.ok(r2.ok);
});

test('dovolenka/choroba: kým beží, nikto nechladne; termíny počas nej neotravujú', () => {
  let d = jedna(PRAZDNE, 'Esej', T0 + 3 * DEN);
  d = zacni(d, posledna(d).id, undefined, T0);
  d = zacniPauzu(d, 'dovolenka', T0 + HOD);
  const t1 = teplotaAt(posledna(d), d.pauzy, T0 + HOD);
  assert.equal(teplotaAt(posledna(d), d.pauzy, T0 + 20 * DEN), t1);
  assert.equal(tik(d, T0 + 20 * DEN).hroby.length, 0);
  assert.ok(!planNotifikacii(d, T0 + 2 * HOD).some((n) => n.body.includes('Esej')));
  d = zacniPauzu(d, 'choroba', T0 + 2 * DEN); // prepne typ
  assert.equal(d.pauzy.filter((p) => p.do === undefined).length, 1);
  d = ukonciPauzu(d, T0 + 4 * DEN);
  assert.ok(teplotaAt(posledna(d), d.pauzy, T0 + 5 * DEN) < t1);
});

test('nočný kľud podľa rozvrhu spánku', () => {
  const d = PRAZDNE; // po–št 7:30–23:30
  const vNoci = new Date(2026, 11, 8, 2, 0).getTime(); // ut 2:00
  const vstane = new Date(2026, 11, 8, 7, 30).getTime();
  assert.equal(koniecNoci(vNoci, d.rozvrh), vstane);
  assert.equal(mimoNoci(vNoci, d), vstane + 10 * 60000);
  const cezDen = new Date(2026, 11, 8, 15, 0).getTime();
  assert.equal(mimoNoci(cezDen, d), cezDen);
  // vlastný rozvrh: v utorok vstáva o 10:00
  const r = d.rozvrh.map((x, i) => (i === 1 ? { ...x, vstavanie: 600 } : x));
  assert.equal(koniecNoci(new Date(2026, 11, 8, 9, 0).getTime(), r), new Date(2026, 11, 8, 10, 0).getTime());
});

test('notifikácie per jašterica: mená, termíny, chladnutie, nič v noci', () => {
  let d = jedna(PRAZDNE, 'Esej', T0 + 5 * HOD);
  d = jedna(d, 'Upratať', T0 + 2 * DEN);
  d = zacni(d, d.ulohy[0].id, undefined, T0);
  const plan = planNotifikacii(d, T0);
  const meno = d.ulohy[0].jasterica.meno;
  assert.ok(plan.some((n) => n.title === meno && n.body.includes('Esej')));
  assert.ok(plan.some((n) => n.title.includes('Vajíčko') && n.body.includes('Upratať')));
  assert.ok(plan.some((n) => /vychladla/.test(n.body)), 'ohlási smrť dopredu');
  for (const n of plan) assert.equal(koniecNoci(n.at, d.rozvrh), null, `v noci: ${new Date(n.at)}`);
  assert.ok(plan.every((n, i) => i === 0 || plan[i - 1].at <= n.at));
});

test('vstal som: ukladá posledných 14', () => {
  let d = PRAZDNE;
  for (let i = 0; i < 20; i++) d = vstalSom(d, T0 + i * DEN);
  assert.equal(d.vstal.length, 14);
  assert.equal(d.vstal[13], T0 + 19 * DEN);
});

// ——— migrácia ———

const V1: AppData = {
  version: 1,
  pet: { id: 'p', name: 'Bubo', seed: 42, bornAt: T0 - 5 * DEN, health: 70, healthAt: T0, traits: { skola: 2, hudba: 0, sport: 1, praca: 0, domacnost: 0 } },
  tasks: [
    { id: 'a', when: 'po obede', what: 'Kapitola 2', category: 'skola', due: T0 + DEN, createdAt: T0 - DEN },
    { id: 'b', when: '', what: 'Beh', category: 'sport', due: T0 - HOD, createdAt: T0 - DEN, startedAt: T0 - 2 * HOD },
    { id: 'c', when: '', what: 'Hotová vec', category: 'praca', due: T0 - DEN, createdAt: T0 - 2 * DEN, startedAt: T0 - DEN, doneAt: T0 - DEN },
  ],
  log: [
    { type: 'created', at: T0 - DEN, taskId: 'a', category: 'skola' },
    { type: 'done', at: T0 - DEN, taskId: 'c', onTime: true, category: 'praca' },
  ],
  graveyard: [{ name: 'Fifo', seed: 7, bornAt: T0 - 30 * DEN, diedAt: T0 - 20 * DEN, cause: 'nuda' }],
};

test('migrácia v1 → v2: nič sa nestratí', () => {
  const raw = JSON.stringify(V1);
  const d = migrujV1(raw, T0, seed);
  assert.equal(d.version, 2);
  assert.equal(d.ulohy.length, 2, 'nesplnené úlohy');
  const a = d.ulohy.find((u) => u.id === 'a')!;
  assert.equal(a.nazov, 'Kapitola 2');
  assert.equal(a.ked, 'po obede');
  assert.equal(a.termin, T0 + DEN);
  assert.equal(a.kategoria, 'skola');
  assert.equal(a.jasterica.vylahnuta, undefined, 'nezačatá = vajíčko');
  const b = d.ulohy.find((u) => u.id === 'b')!;
  assert.equal(b.jasterica.vylahnuta, T0, 'začatá = vyliahnutá');
  assert.ok(b.jasterica.teplota >= 0.3 && b.jasterica.teplota <= 0.71);
  assert.equal(d.hroby.length, 1);
  assert.equal(d.hroby[0].meno, 'Fifo');
  assert.ok(d.hroby[0].pochovana);
  assert.equal(d.v1?.zaloha, raw, 'surová záloha');
  assert.equal(d.v1?.hotoveUlohy.length, 1);
  assert.equal(d.v1?.pet?.name, 'Bubo');
  assert.equal(d.log.filter((e) => e.typ !== 'migracia').length, V1.log.length);
  // migrované dáta sa dajú normálne používať
  const e = hotovo(zacni(d, 'a', undefined, T0 + HOD), 'a', undefined, T0 + 2 * HOD);
  assert.equal(e.trofeje.length, 1);
});

test('migrácia: mŕtve v1 zviera → hrob; zlé dáta → chyba (nie prázdno)', () => {
  const mrtve = { ...V1, pet: { ...V1.pet!, diedAt: T0 - HOD, health: 0 } };
  const d = migrujV1(JSON.stringify(mrtve), T0, seed);
  assert.equal(d.hroby.length, 2);
  assert.throws(() => migrujV1('{"version":3}', T0));
  assert.throws(() => migrujV1('nie json', T0));
});

function falosne(pociatok: Record<string, string>) {
  const m = new Map(Object.entries(pociatok));
  return {
    m,
    getItem: async (k: string) => m.get(k) ?? null,
    setItem: async (k: string, v: string) => { m.set(k, v); },
  };
}

test('úložisko: v1 ostáva nedotknuté, záloha, pokazené v2 sa neprepíše naslepo', async () => {
  const raw = JSON.stringify(V1);
  const ul = falosne({ [KLUC_V1]: raw });
  const r = await nacitaj(T0, ul);
  assert.equal(r.migrovane, true);
  assert.equal(ul.m.get(KLUC_V1), raw);
  assert.equal(ul.m.get(KLUC_ZALOHA_V1), raw);
  assert.ok(ul.m.get(KLUC_V2));
  // druhé spustenie: už žiadna migrácia, rovnaké dáta
  const r2 = await nacitaj(T0 + HOD, ul);
  assert.equal(r2.migrovane, false);
  assert.equal(r2.data.ulohy.length, 2);
  await uloz(jedna(r2.data), ul);
  assert.equal((await nacitaj(T0 + 2 * HOD, ul)).data.ulohy.length, 3);
  // pokazený v2 → odloží sa a zmigruje sa znova z v1
  ul.m.set(KLUC_V2, '{rozbité');
  const r3 = await nacitaj(T0 + 3 * HOD, ul);
  assert.equal(r3.migrovane, true);
  assert.ok([...ul.m.keys()].some((k) => k.startsWith(`${KLUC_V2}:pokazene:`)));
  // úplne prázdne
  assert.equal((await nacitaj(T0, falosne({}))).data.ulohy.length, 0);
});

test('celý cyklus: úloha → vajíčko → liahnutie → hotovo', () => {
  let d = jedna(PRAZDNE, 'Celý cyklus');
  const id = posledna(d).id;
  assert.equal(posledna(d).jasterica.vylahnuta, undefined);
  d = zacni(d, id, undefined, T0 + HOD);
  assert.ok(posledna(d).jasterica.vylahnuta);
  const t = teplotaAt(posledna(d), d.pauzy, T0 + HOD);
  assert.ok(t > TEPLOTA_LIAHNUTIA - BONUS_START);
  d = hotovo(d, id, undefined, T0 + 2 * HOD);
  assert.ok(!jeAktivna(posledna(d)));
  assert.equal(d.trofeje[0].meno, posledna(d).jasterica.meno);
});
