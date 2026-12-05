import { test } from 'node:test';
import assert from 'node:assert/strict';
import { krokPohody, pohoda, prostredie } from '../src/logic/prostredie';
import { naladaPocasia, parsujMiesto, parsujPocasie, platne, popisPocasia, trebaObnovit, typZKodu, urlPocasia, OBNOVA_MS, BRATISLAVA } from '../src/logic/pocasie';
import { KAMERA_0, naSvet, obmedz, pinch, posun, zoomOkolo, ZOOM_MAX } from '../src/logic/kamera';
import { termoRgb, termoJasterica, termoScena, TERMO_MAX, TERMO_MIN } from '../src/art/termo';
import { makeSvet } from '../src/creature/behavior';
import { makeDekoracie } from '../src/creature/dekoracie';
import { miestoHrobu } from '../src/creature/smrt';

test('pohoda: priemer teploty živých, mŕtva ťahá dole, prázdne = 0,5', () => {
  assert.equal(pohoda([]), 0.5);
  assert.equal(pohoda([{ stav: 'zive', teplota: 0.8 }, { stav: 'zive', teplota: 0.6 }]), 0.7);
  assert.ok(pohoda([{ stav: 'zive', teplota: 0.8 }, { stav: 'mrtve', teplota: 0 }]) < 0.8);
  assert.equal(pohoda([{ stav: 'vajicko', teplota: 0.9 }]), 0.5);
  assert.equal(krokPohody(0.73), 0.7);
});

test('prostredie: dobre kvitne, zle šedne a zarastá, nič nie je prehnané', () => {
  const dobre = prostredie(0.95), zle = prostredie(0.05), stred = prostredie(0.5);
  assert.ok(dobre.kvety > 0.9 && dobre.sedost === 0 && dobre.mach === 0 && dobre.kal === 0);
  assert.ok(zle.kvety === 0 && zle.sedost > 0.6 && zle.mach > 0.9 && zle.kal > 0.9);
  assert.ok(stred.kvety === 0 && stred.sedost === 0 && stred.mach === 0 && stred.blikanie === 0);
  for (let p = 0; p <= 1; p += 0.05) { const x = prostredie(p); assert.ok(x.sedost <= 0.7 && x.blikanie <= 1); }
});

test('počasie: WMO kódy, parsovanie Open-Meteo, obnova, platnosť', () => {
  assert.equal(typZKodu(0), 'jasno');
  assert.equal(typZKodu(3), 'zamracene');
  assert.equal(typZKodu(45), 'hmla');
  assert.equal(typZKodu(63), 'dazd');
  assert.equal(typZKodu(81), 'dazd');
  assert.equal(typZKodu(73), 'sneh');
  assert.equal(typZKodu(86), 'sneh');
  assert.equal(typZKodu(95), 'burka');
  const p = parsujPocasie({ current: { temperature_2m: 6.4, weather_code: 63, cloud_cover: 100, precipitation: 1.8, is_day: 1 } }, 1000);
  assert.deepEqual(p, { typ: 'dazd', kod: 63, teplota: 6.4, oblacnost: 100, zrazky: 1.8, den: true, cas: 1000 });
  assert.equal(parsujPocasie({ error: true }, 0), null);
  assert.equal(parsujPocasie(null, 0), null);
  assert.deepEqual(parsujMiesto({ results: [{ name: 'Košice', latitude: 48.72, longitude: 21.26 }] }), { nazov: 'Košice', lat: 48.72, lon: 21.26 });
  assert.equal(parsujMiesto({}), null);
  assert.ok(trebaObnovit(null, 0));
  assert.ok(!trebaObnovit(p, 1000 + OBNOVA_MS - 1));
  assert.ok(trebaObnovit(p, 1000 + OBNOVA_MS));
  assert.equal(platne(p, 1000 + 7 * 3_600_000), null);
  assert.match(urlPocasia(BRATISLAVA), /latitude=48\.149&longitude=17\.108&current=.*weather_code/);
  assert.match(popisPocasia(p!), /^prší, 6 °C\./);
});

test('nálada: dážď kvapky, sneh námraza, jasno slnko, všetko jemné', () => {
  const zaklad = { kod: 0, teplota: 10, oblacnost: 50, zrazky: 0, den: true, cas: 0 };
  assert.equal(naladaPocasia(null).zavojSila, 0);
  assert.ok(naladaPocasia({ ...zaklad, typ: 'dazd', zrazky: 2 }).kvapky > 0.5);
  assert.ok(naladaPocasia({ ...zaklad, typ: 'sneh', teplota: -2 }).namraza >= 0.7);
  assert.equal(naladaPocasia({ ...zaklad, typ: 'jasno' }).slnko, 1);
  assert.equal(naladaPocasia({ ...zaklad, typ: 'jasno', den: false }).slnko, 0);
  for (const typ of ['jasno', 'polojasno', 'zamracene', 'hmla', 'dazd', 'sneh', 'burka'] as const) {
    const n = naladaPocasia({ ...zaklad, typ });
    assert.ok(n.zavojSila <= 0.2 && n.svetlo >= 0.8, typ);
  }
});

test('kamera: zoom okolo prstov, posun, hranice sveta', () => {
  const w = 540, h = 900;
  const k = zoomOkolo(KAMERA_0, 2, 270, 450, w, h);
  assert.equal(k.z, 2);
  // bod pod prstami ostal na mieste
  assert.deepEqual(naSvet(k, 270, 450), { x: 270, y: 450 });
  assert.equal(zoomOkolo(KAMERA_0, 10, 0, 0, w, h).z, ZOOM_MAX);
  assert.deepEqual(zoomOkolo(k, 0.1, 100, 100, w, h), KAMERA_0);
  // posun nevyjde zo sveta
  const p = posun(k, 5000, 5000, w, h);
  assert.deepEqual(p, { z: 2, x: 0, y: 0 });
  const q = posun(k, -5000, -5000, w, h);
  assert.deepEqual(q, { z: 2, x: w / 2, y: h / 2 });
  assert.deepEqual(obmedz({ z: 1, x: 40, y: 40 }, w, h), KAMERA_0);
  // pinch: prsty od seba 2× a bez posunu = zoom 2 okolo stredu
  const pc = pinch(KAMERA_0, 100, 200, { x: 270, y: 450 }, { x: 270, y: 450 }, w, h);
  assert.deepEqual(pc, k);
});

test('termokamera: paleta ide od tmavej k bielej, teplejšia jašterica je jasnejšia', () => {
  const jas = (c: number) => termoRgb(c).reduce((a, b) => a + b, 0);
  let pred = -1;
  for (let c = TERMO_MIN; c <= TERMO_MAX; c += 1) { const j = jas(c); assert.ok(j >= pred - 30, `${c}`); pred = j; }
  assert.ok(jas(TERMO_MIN) < 80 && jas(TERMO_MAX) > 700);
  assert.deepEqual(termoRgb(-20), termoRgb(TERMO_MIN));
  assert.ok(termoJasterica(0.9).jadro > termoJasterica(0.2).jadro);
  assert.ok(termoJasterica(0.6).jadro > termoJasterica(0.6).povrch);
  const den = termoScena(1), noc = termoScena(0);
  assert.ok(den.podLampou > den.zem && den.podLampou > noc.podLampou && den.voda < den.zem);
});

test('dekorácie: rastliny pri stenách mimo lampy/úkrytu/jamy, miska s vodou je prekážka', () => {
  for (const [w, h] of [[540, 900], [540, 1100], [540, 700]]) {
    const svet = makeSvet(w, h);
    assert.ok(svet.voda && svet.kamene.includes(svet.voda));
    assert.equal(svet.kamene.filter((k) => k !== svet.voda).length, 3);
    const d = makeDekoracie(svet);
    assert.ok(d.rastliny.length >= 2, `${w}×${h}: ${d.rastliny.length}`);
    const jama = miestoHrobu(svet);
    for (const r of d.rastliny) for (const o of [svet.lampa, svet.ukryt, jama]) assert.ok(Math.hypot(o.x - r.x, o.y - r.y) > o.r, 'rastlina v ceste');
    assert.ok(d.mach.length > 10);
  }
});
