// Fáza 3: správanie v teráriu (steering + jednoduchý stavový automat).
// Túlanie, pauzy s obzeraním, vyhrievanie pod lampou, schovávanie v úkryte, spánok,
// záujem o ostatných a útek nervóznych. Povaha, teplota, vek a ospalosť menia tempo a voľby.

import type { Jasterica } from './lizard';
import type { Osobnost } from './genome';
import { cumak, krk, krokTela, makeRig, makeTelo, type Telo } from './motion';
import { rng } from '../logic/random';
import type { Bod } from './skeleton';
import { krokCvrcka, uniknut, viditelny, type Cvrcek, type Hrozba } from './cvrcky';

export type Kruh = Bod & { r: number };
/** Fáza 7: `voda` (miska) je zároveň v `kamene` — prekážka ako kameň, kreslí sa inak. */
export type Svet = { w: number; h: number; kamene: Kruh[]; lampa: Kruh; ukryt: Kruh; voda?: Kruh };

export type Cinnost = 'tulanie' | 'pauza' | 'vyhrievanie' | 'ukryt' | 'spanok' | 'skumanie' | 'utek' | 'lov' | 'odchod';

/** Fázy lovu (Fáza 5): zbadanie → plíženie → výpad → jazyk → prehltnutie. */
export type FazaLovu = 'zbadanie' | 'plizenie' | 'vypad' | 'jazyk' | 'prehltnutie';
export type Lov = { c: Cvrcek; faza: FazaLovu; t: number; celk: number; vlastny: boolean; chyteny: boolean };
export type UdalostTerarium =
  | { typ: 'zjedla'; z: Zviera; c: Cvrcek; trvanie: number; vlastny: boolean }
  | { typ: 'odisla'; z: Zviera };

export type Zviera = {
  id: number;
  j: Jasterica;
  telo: Telo;
  cinnost: Cinnost;
  zostava: number; // s do ďalšieho rozhodnutia
  ciel: Bod | null;
  ciza: number; // index jašterice, ktorú skúma / pred ktorou uteká
  zastavka: number; // s mikro-zastavenia pri túlaní
  pohlad: number;
  pohladT: number;
  zivanie: number; // 0–1 (otvorené ústa), -1 = nie
  oci: number; // 1 = otvorené, 0 = zavreté
  teplota: number;
  vek: number;
  hybe: boolean;
  rnd: () => number;
  /** Kľúč majiteľa (úloha) — jej cvrčky sú pre ňu. */
  kluc: string;
  lov: Lov | null;
  /** 0–1 vysunutie jazyka (render). */
  jazyk: number;
  /** s sýtosti po jedle (neloví, vyhrieva sa). */
  najedena: number;
  /** Úloha je hotová a cvrčky zjedené → odchádza na slobodu. */
  odchod: boolean;
  odisla: boolean;
};

export type Okolie = { noc: boolean; svetlo: number; ospalost: number };

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const hladko = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Predvolené terárium pre svet w × h (jednotky jašterice). */
export function makeSvet(w: number, h: number, seed = 7): Svet {
  const r = rng(seed);
  const kamene: Kruh[] = [];
  const lampa = { x: w * 0.72, y: h * 0.24, r: Math.min(w, h) * 0.2 };
  const ukryt = { x: w * 0.26, y: h * 0.78, r: Math.min(w, h) * 0.2 };
  const voda = { x: w * 0.2, y: h * 0.32, r: 30 };
  kamene.push(voda);
  let pokusy = 0;
  while (kamene.length < 4 && pokusy++ < 200) {
    const k = { x: w * (0.15 + 0.7 * r()), y: h * (0.15 + 0.7 * r()), r: 28 + 26 * r() };
    const daleko = [lampa, ukryt, ...kamene].every((o) => Math.hypot(o.x - k.x, o.y - k.y) > o.r + k.r + 70);
    if (daleko) kamene.push(k);
  }
  return { w, h, kamene, lampa, ukryt, voda };
}

export function makeZviera(id: number, j: Jasterica, svet: Svet, seed: number, teplota = 0.6, vek = 0, kde?: Bod): Zviera {
  const rnd = rng(seed ^ 0x7e1a);
  const rig = makeRig(j.kostra);
  let x = kde?.x ?? 0, y = kde?.y ?? 0;
  for (let p = 0; p < 50 && !kde; p++) {
    x = svet.w * (0.2 + 0.6 * rnd());
    y = svet.h * (0.2 + 0.6 * rnd());
    if (svet.kamene.every((k) => Math.hypot(k.x - x, k.y - y) > k.r + 40)) break;
  }
  const telo = makeTelo(j.kostra, rig, x, y, rnd() * Math.PI * 2);
  return {
    id, j, telo, cinnost: 'pauza', zostava: 0.5 + rnd() * 2, ciel: null, ciza: -1, zastavka: 0,
    pohlad: 0, pohladT: 1, zivanie: -1, oci: 1, teplota, vek, hybe: false, rnd,
    kluc: String(id), lov: null, jazyk: 0, najedena: 0, odchod: false, odisla: false,
  };
}

/** Miesto pre vajíčko zo semienka: mimo kameňov, lampy a úkrytu (deterministické). */
export function miestoVajicka(seed: number, svet: Svet): Bod {
  const r = rng(seed ^ 0x3a9);
  let b = { x: svet.w / 2, y: svet.h / 2 };
  for (let p = 0; p < 60; p++) {
    b = { x: svet.w * (0.1 + 0.8 * r()), y: svet.h * (0.12 + 0.76 * r()) };
    const volno = [...svet.kamene, svet.lampa, svet.ukryt].every((k) => Math.hypot(k.x - b.x, k.y - b.y) > k.r + 30);
    if (volno) break;
  }
  return b;
}

/** Tempo 0–~1.2 z teploty, veku, ospalosti a lenivosti. */
export function tempo(z: Pick<Zviera, 'teplota' | 'vek'>, o: Osobnost, ospalost: number): number {
  const tepl = 0.22 + 0.78 * hladko(0.05, 0.6, z.teplota) + 0.15 * hladko(0.6, 1, z.teplota);
  return tepl * (1 - 0.55 * z.vek) * (1 - 0.35 * ospalost) * (0.75 + 0.45 * (1 - o.lenivost));
}

function nahodnyBod(z: Zviera, svet: Svet, okraj = 70): Bod {
  for (let p = 0; p < 30; p++) {
    const b = { x: okraj + z.rnd() * (svet.w - 2 * okraj), y: okraj + z.rnd() * (svet.h - 2 * okraj) };
    if (svet.kamene.every((k) => Math.hypot(k.x - b.x, k.y - b.y) > k.r + 30)) return b;
  }
  return { x: svet.w / 2, y: svet.h / 2 };
}
const vKruhu = (z: Zviera, k: Kruh, f = 0.6): Bod => {
  const a = z.rnd() * Math.PI * 2;
  const d = Math.sqrt(z.rnd()) * k.r * f;
  return { x: k.x + Math.cos(a) * d, y: k.y + Math.sin(a) * d };
};

/** Miesto na spanie i-tej jašterice: vejár okolo úkrytu. */
export function miestoNaSpanie(i: number, n: number, svet: Svet): Bod {
  const u = svet.ukryt;
  const a = -Math.PI / 2 + (i / Math.max(1, n)) * Math.PI * 2;
  const d = u.r * (i % 2 ? 1.05 : 0.55);
  return { x: clamp(u.x + Math.cos(a) * d, 50, svet.w - 50), y: clamp(u.y + Math.sin(a) * d, 50, svet.h - 50) };
}

function vyber(z: Zviera, svet: Svet, ok: Okolie, vsetky: Zviera[]) {
  const o = z.j.genom.osobnost;
  const r = z.rnd;
  if (ok.noc) {
    // každá má svoje miesto na spanie pod kôrou a okolo nej (inak by sa navŕšili na kopu)
    const miesto = miestoNaSpanie(z.id, vsetky.length, svet);
    const blizko = Math.hypot(krk(z.telo).x - miesto.x, krk(z.telo).y - miesto.y) < 30;
    if (blizko || z.cinnost === 'spanok') { z.cinnost = 'spanok'; z.ciel = null; z.zostava = 30 + r() * 60; }
    else { z.cinnost = 'ukryt'; z.ciel = miesto; z.zostava = 60; }
    return;
  }
  const v: [Cinnost, number][] = [
    ['tulanie', 1 + o.zvedavost * 1.2 + (1 - o.lenivost) * 0.6],
    ['pauza', 0.6 + o.lenivost * 1.3 + ok.ospalost * 0.8],
    ['vyhrievanie', 0.35 + (1 - z.teplota) * 1.6 + o.marnivost * 0.5],
    ['ukryt', 0.15 + o.nervozita * 0.8 * (1 - o.odvaha * 0.6)],
    ['skumanie', vsetky.length > 1 ? o.spolocenskost * 0.7 + o.zvedavost * 0.3 : 0],
    ['spanok', ok.ospalost * 1.1 + o.lenivost * 0.25],
  ];
  // tvrdohlavé radšej pokračujú v tom, čo robili
  if (z.cinnost !== 'utek') v.forEach((p) => { if (p[0] === z.cinnost) p[1] *= 1 + o.tvrdohlavost * 1.5; });
  let s = v.reduce((a, p) => a + p[1], 0) * r();
  let c: Cinnost = 'tulanie';
  for (const [n, w] of v) { s -= w; if (s <= 0) { c = n; break; } }
  z.cinnost = c;
  z.ciza = -1;
  switch (c) {
    case 'tulanie': z.ciel = nahodnyBod(z, svet); z.zostava = 5 + r() * 9; break;
    case 'pauza': z.ciel = null; z.zostava = (2 + r() * 5) * (1 + o.lenivost); break;
    case 'vyhrievanie': z.ciel = ok.svetlo > 0.3 ? vKruhu(z, svet.lampa, 0.55) : nahodnyBod(z, svet); z.zostava = 18 + r() * 25; break;
    case 'ukryt': z.ciel = vKruhu(z, svet.ukryt); z.zostava = 12 + r() * 20; break;
    case 'spanok': z.ciel = null; z.zostava = 15 + r() * 30; break;
    case 'skumanie': {
      const ine = vsetky.filter((q) => q !== z);
      z.ciza = vsetky.indexOf(ine[Math.floor(r() * ine.length)]);
      z.ciel = null; z.zostava = 6 + r() * 6; break;
    }
  }
}

const SPOMALENIE = 45;
/** Dosah jazyka (jednotky jašterice) a časy lovu. */
export const JAZYK = 26;
const VYSUN = 0.07, ZASUN = 0.17, PREHLTNUTIE = 1.5;
/** Najkratší lov (s): výpad až po tomto čase plíženia. */
export const LOV_MIN = 4.6;
/** Po tomto čase je lovený cvrček vyčerpaný (neskočí, nevydrží v úkryte). */
export const LOV_VYCERPANY = 15;

const uholRozdiel = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Hrot jazyka (pre render a chytenie). */
export function hrotJazyka(z: Zviera): Bod {
  const t = z.telo;
  const c = cumak(t);
  const a = t.smer + t.pohlad;
  return { x: c.x + Math.cos(a) * z.jazyk * JAZYK, y: c.y + Math.sin(a) * z.jazyk * JAZYK };
}

/** Začne loviť? Vlastné cvrčky skoro hneď (podľa žravosti), cudzie len žravé a odvážne (krádež). */
function skusLov(z: Zviera, i: number, cvrcky: Cvrcek[], ok: Okolie, dt: number) {
  if (z.najedena > 0 || z.cinnost === 'utek' || z.teplota < 0.2) return;
  if (ok.noc && z.cinnost === 'spanok') return;
  const o = z.j.genom.osobnost;
  const sn = cumak(z.telo);
  let naj: Cvrcek | null = null;
  let dn = Infinity;
  let vlastny = false;
  for (const c of cvrcky) {
    if (c.lovec >= 0 || !viditelny(c) || c.stav === 'skok') continue;
    const moj = c.pre === z.kluc;
    const d = Math.hypot(c.x - sn.x, c.y - sn.y);
    if (!moj && d > 150) continue;
    // vlastné majú prednosť (ako keby boli o 120 bližšie)
    const dd = d - (moj ? 120 : 0);
    if (dd < dn) { dn = dd; naj = c; vlastny = moj; }
  }
  if (!naj) return;
  const spi = z.cinnost === 'spanok' ? 0.25 : 1;
  const p = vlastny
    ? (0.7 + o.zravost * 1.3) * spi
    : Math.max(0, o.zravost - 0.45) * 1.6 * (0.3 + o.odvaha) * (1 - o.nervozita * 0.5) * spi;
  if (z.rnd() >= dt * p) return;
  naj.lovec = i;
  z.lov = { c: naj, faza: 'zbadanie', t: 0, celk: 0, vlastny, chyteny: false };
  z.cinnost = 'lov';
  z.ciel = null;
  z.ciza = -1;
  z.zastavka = 0;
  z.zostava = 999;
}

type Riadenie = { ciel: Bod | null; v: number; stoj: number; acc: number; pohlad: number | null };

/** Jeden krok lovu: vracia, kam a ako rýchlo ísť. */
function krokLovu(z: Zviera, i: number, svet: Svet, vMax: number, dt: number, udalosti?: UdalostTerarium[]): Riadenie {
  const L = z.lov!;
  const c = L.c;
  const t = z.telo;
  const o = z.j.genom.osobnost;
  L.t += dt;
  L.celk += dt;
  const sn = cumak(t);
  const hl = krk(t);
  const hlava = Math.hypot(sn.x - hl.x, sn.y - hl.y);
  const ds = Math.hypot(c.x - sn.x, c.y - sn.y);
  const naCvrcka = Math.atan2(c.y - hl.y, c.x - hl.x);
  const pohlad = clamp(uholRozdiel(naCvrcka, t.smer), -0.55, 0.55);
  const r: Riadenie = { ciel: null, v: 0, stoj: 0, acc: 140, pohlad };

  // niekto ho zjedol / zmizol → koniec
  if (!L.chyteny && (c.stav === 'zjedeny' || c.stav === 'chyteny' || c.lovec !== i)) {
    z.lov = null; z.cinnost = 'pauza'; z.zostava = 1 + z.rnd() * 2;
    return r;
  }
  if (L.celk > LOV_VYCERPANY && !L.chyteny) {
    c.unava = 1;
    if (c.stav === 'skryty') c.skrytyDo = 0;
  }
  const zmen = (f: FazaLovu) => { L.faza = f; L.t = 0; };

  switch (L.faza) {
    case 'zbadanie':
      // strnutie: hlava sa otočí za korisťou
      if (L.t > 0.5 + (1 - o.zravost) * 0.7) zmen('plizenie');
      break;
    case 'plizenie': {
      r.ciel = { x: c.x, y: c.y };
      r.stoj = hlava + 20;
      const pozor = c.stav === 'skok' || (c.stav === 'sedi' && c.t < 0.5);
      const vycerpany = L.celk > LOV_VYCERPANY;
      if (pozor && !vycerpany) { r.v = 0; break; } // korisť sa pohla → strnúť
      if (vycerpany) r.v = Math.max(28, vMax); // korisť už nevládze, netreba sa plížiť
      else if (ds > 105) r.v = Math.max(30, vMax * 0.95);
      else {
        // plíženie po kúskoch: krátke zastavenia, pomaly, nízko
        const kusok = Math.sin(L.celk * (2.4 + o.nervozita)) > -0.6;
        r.v = kusok ? clamp(vMax * 0.45, 14, 19) : 0;
      }
      const mieri = Math.abs(uholRozdiel(naCvrcka, t.smer + t.pohlad)) < 0.5;
      if (L.celk >= LOV_MIN && ds < 62 && (mieri || L.celk > 22) && (c.stav === 'sedi' || c.stav === 'chodi')) zmen('vypad');
      else if (ds < hlava + 8) r.v = 0;
      break;
    }
    case 'vypad':
      r.ciel = { x: c.x, y: c.y };
      r.v = Math.max(80, vMax * 2.4);
      r.acc = 900;
      if (ds < JAZYK * 0.95) { zmen('jazyk'); r.v = 0; }
      else if (L.t > 0.6 || c.stav === 'skok') { zmen('plizenie'); r.v = 0; }
      break;
    case 'jazyk': {
      const vys = L.t < VYSUN;
      z.jazyk = vys ? L.t / VYSUN : Math.max(0, 1 - (L.t - VYSUN) / ZASUN);
      if (!vys && !L.chyteny && L.t - dt < VYSUN) {
        // moment zásahu
        const h = hrotJazyka({ ...z, jazyk: 1 } as Zviera);
        const zasah = Math.hypot(c.x - h.x, c.y - h.y) < 14 || ds < JAZYK;
        const p = 0.55 + 0.3 * c.unava + 0.15 * o.odvaha + (L.celk > LOV_VYCERPANY ? 1 : 0);
        if (zasah && c.stav !== 'skok' && z.rnd() < p) {
          L.chyteny = true;
          c.stav = 'chyteny';
        } else uniknut(c, sn, svet);
      }
      if (L.t >= VYSUN + ZASUN) {
        z.jazyk = 0;
        if (L.chyteny) { c.stav = 'zjedeny'; zmen('prehltnutie'); }
        else zmen('zbadanie');
      }
      break;
    }
    case 'prehltnutie':
      // hlava trhne pár razy (posúva sústo)
      r.pohlad = Math.sin(L.t * 17) * 0.22 * (1 - L.t / PREHLTNUTIE);
      if (L.t >= PREHLTNUTIE) {
        udalosti?.push({ typ: 'zjedla', z, c, trvanie: L.celk, vlastny: L.vlastny });
        z.lov = null;
        z.najedena = 25 + z.rnd() * 15;
        // po jedle pod lampu (trávenie potrebuje teplo)
        z.cinnost = 'vyhrievanie';
        const a = z.rnd() * Math.PI * 2;
        const d = Math.sqrt(z.rnd()) * svet.lampa.r * 0.55;
        z.ciel = { x: svet.lampa.x + Math.cos(a) * d, y: svet.lampa.y + Math.sin(a) * d };
        z.zostava = 20 + z.rnd() * 15;
      }
      break;
  }
  return r;
}

/** Krok jednej jašterice. */
export function krokZviera(
  z: Zviera, i: number, vsetky: Zviera[], svet: Svet, ok: Okolie, dt: number,
  cvrcky: Cvrcek[] = [], udalosti?: UdalostTerarium[],
) {
  const o = z.j.genom.osobnost;
  const t = z.telo;
  const hl = krk(t);
  z.zostava -= dt;
  z.najedena = Math.max(0, z.najedena - dt);
  const zaneprazdnena = z.cinnost === 'lov' || z.cinnost === 'odchod';

  // útek: nervózne utečú, keď sa niekto priblíži k hlave
  if (z.cinnost !== 'utek' && z.cinnost !== 'spanok' && !zaneprazdnena) {
    for (let q = 0; q < vsetky.length; q++) {
      if (q === i) continue;
      const iny = krk(vsetky[q].telo);
      const d = Math.hypot(iny.x - hl.x, iny.y - hl.y);
      if (d < 38 && vsetky[q].telo.v > 8 && z.rnd() < o.nervozita * (1 - o.odvaha) * dt * 6) {
        z.cinnost = 'utek';
        const a = Math.atan2(hl.y - iny.y, hl.x - iny.x);
        z.ciel = { x: clamp(hl.x + Math.cos(a) * 140, 60, svet.w - 60), y: clamp(hl.y + Math.sin(a) * 140, 60, svet.h - 60) };
        z.zostava = 2.5;
        z.ciza = q;
        break;
      }
    }
  }
  if (ok.noc && z.cinnost !== 'ukryt' && z.cinnost !== 'spanok' && !zaneprazdnena) z.zostava = Math.min(z.zostava, 0);
  if (!z.lov && !z.odchod && cvrcky.length) skusLov(z, i, cvrcky, ok, dt);
  if (z.odchod && !z.lov && z.cinnost !== 'odchod') {
    // na slobodu: k najbližšiemu okraju a von
    z.cinnost = 'odchod';
    const kraje = [
      { d: hl.x, b: { x: -120, y: hl.y } }, { d: svet.w - hl.x, b: { x: svet.w + 120, y: hl.y } },
      { d: hl.y, b: { x: hl.x, y: -120 } }, { d: svet.h - hl.y, b: { x: hl.x, y: svet.h + 120 } },
    ].sort((a, b) => a.d - b.d);
    z.ciel = kraje[0].b;
    z.zostava = 999;
  }
  if (z.zostava <= 0 && z.cinnost !== 'lov' && z.cinnost !== 'odchod') vyber(z, svet, ok, vsetky);

  const tmp = tempo(z, o, ok.ospalost);
  const vMax = 42 * tmp * (z.cinnost === 'utek' ? 1.9 : 1);
  let ciel: Bod | null = z.ciel;
  let stoj = 22;
  if (z.cinnost === 'skumanie' && z.ciza >= 0) {
    const iny = cumak(vsetky[z.ciza].telo);
    ciel = iny;
    stoj = 40 + (1 - o.odvaha) * 30;
  }
  let acc = 140 * tmp;
  let lovR: Riadenie | null = null;
  if (z.lov) {
    lovR = krokLovu(z, i, svet, vMax, dt, udalosti);
    ciel = lovR.ciel;
    stoj = lovR.stoj;
    acc = Math.max(acc, lovR.acc * Math.max(0.5, tmp));
  }
  const odchod = z.cinnost === 'odchod';

  // mikro-zastavenia pri túlaní (jašterice chodia po kúskoch)
  if (z.zastavka > 0) z.zastavka -= dt;
  else if (z.cinnost === 'tulanie' && z.rnd() < dt * (0.12 + o.nervozita * 0.25 + o.lenivost * 0.15)) z.zastavka = 0.4 + z.rnd() * 1.6;

  let vChcem = 0;
  let smer = t.smer;
  if (ciel && z.zastavka <= 0) {
    const dx = ciel.x - hl.x;
    const dy = ciel.y - hl.y;
    const d = Math.hypot(dx, dy);
    if (lovR) {
      smer = Math.atan2(dy, dx); // aj na mieste sa natáča ku koristi
      vChcem = d > stoj ? lovR.v * (lovR.acc > 500 ? 1 : clamp((d - stoj) / 20, 0.4, 1)) : 0;
    } else if (d > stoj) {
      smer = Math.atan2(dy, dx);
      vChcem = vMax * clamp((d - stoj) / SPOMALENIE, 0.25, 1);
    } else if (z.cinnost === 'tulanie' || z.cinnost === 'utek') {
      z.zostava = Math.min(z.zostava, 0.3);
    } else if (z.cinnost === 'ukryt' && ok.noc) {
      z.zostava = 0;
    }
  }

  // vyhýbanie: steny, kamene, ostatní (tykadlo pred hlavou)
  if (vChcem > 0) {
    let fx = Math.cos(smer);
    let fy = Math.sin(smer);
    const dopredu = 35 + t.v * 0.8;
    const px = hl.x + Math.cos(t.smer) * dopredu;
    const py = hl.y + Math.sin(t.smer) * dopredu;
    const okraj = odchod ? -999 : lovR ? 30 : 55;
    if (px < okraj) fx += (okraj - px) / 25;
    if (px > svet.w - okraj) fx -= (px - svet.w + okraj) / 25;
    if (py < okraj) fy += (okraj - py) / 25;
    if (py > svet.h - okraj) fy -= (py - svet.h + okraj) / 25;
    // kamene: lúč pred hlavou; keď mieri do kameňa, zatoč popri ňom (na stranu, kde je bližšie okolo)
    const ux = Math.cos(smer);
    const uy = Math.sin(smer);
    for (const k of svet.kamene) {
      const cx = k.x - hl.x;
      const cy = k.y - hl.y;
      const pozdlz = cx * ux + cy * uy;
      const dCiel = ciel ? Math.hypot(ciel.x - hl.x, ciel.y - hl.y) : Infinity;
      if (pozdlz < -k.r || pozdlz > dopredu + k.r + 40 || pozdlz > dCiel + k.r) continue;
      const bok = cx * -uy + cy * ux; // + = kameň vpravo
      const rez = k.r + 24 - Math.abs(bok);
      if (rez <= 0) continue;
      const sila = (rez / (k.r + 24)) * 2.5 * (1 - Math.max(0, pozdlz) / (dopredu + k.r + 40));
      const st = bok >= 0 ? -1 : 1;
      fx += -uy * st * sila;
      fy += ux * st * sila;
      const d = Math.hypot(cx, cy) || 1;
      if (d < k.r + 14) { fx -= (cx / d) * 2; fy -= (cy / d) * 2; }
    }
    const odstup = 26 * (1 - o.spolocenskost * 0.5);
    for (let q = 0; q < vsetky.length; q++) {
      if (q === i) continue;
      const tt = vsetky[q].telo;
      for (let s = 0; s < tt.rig.n; s += 6) {
        const dx = px - tt.px[s];
        const dy = py - tt.py[s];
        const d = Math.hypot(dx, dy) || 1;
        if (d < odstup) { fx += (dx / d) * ((odstup - d) / odstup) * 1.4; fy += (dy / d) * ((odstup - d) / odstup) * 1.4; }
      }
    }
    smer = Math.atan2(fy, fx);
  }

  // obzeranie: hlava sa občas pootočí (zvedavé častejšie), spiace nie
  z.pohladT -= dt;
  if (z.pohladT <= 0) {
    const pokoj = vChcem === 0;
    z.pohlad = pokoj && z.cinnost !== 'spanok' ? (z.rnd() - 0.5) * (0.5 + o.zvedavost * 0.7) : (z.rnd() - 0.5) * 0.2;
    z.pohladT = (pokoj ? 0.8 : 1.5) + z.rnd() * 3 * (1 - o.zvedavost * 0.5);
  }
  if (lovR && lovR.pohlad !== null) z.pohlad = lovR.pohlad;
  if (z.cinnost === 'skumanie' && z.ciza >= 0 && vChcem === 0) {
    const iny = cumak(vsetky[z.ciza].telo);
    const rel = Math.atan2(iny.y - hl.y, iny.x - hl.x) - t.smer;
    z.pohlad = clamp(Math.atan2(Math.sin(rel), Math.cos(rel)), -0.6, 0.6);
  }

  z.hybe = krokTela(t, {
    dt,
    smer,
    v: vChcem,
    pohlad: z.pohlad,
    zrychlenie: acc,
    otacanie: 2.6 * Math.max(0.4, tmp),
  });

  // chytený cvrček sa vezie na jazyku
  if (z.lov?.chyteny && z.lov.c.stav === 'chyteny') {
    const h = hrotJazyka(z);
    z.lov.c.x = h.x;
    z.lov.c.y = h.y;
  }
  if (odchod) {
    const kk = krk(t);
    if (kk.x < -60 || kk.y < -60 || kk.x > svet.w + 60 || kk.y > svet.h + 60) {
      if (!z.odisla) udalosti?.push({ typ: 'odisla', z });
      z.odisla = true;
    }
  }

  // hlava nesmie von zo skla (okrem odchodu na slobodu)
  const k = t.rig.krk;
  if (!odchod) t.px[k] = clamp(t.px[k], 20, svet.w - 20);
  if (!odchod) t.py[k] = clamp(t.py[k], 20, svet.h - 20);
  for (const km of svet.kamene) {
    const dx = t.px[k] - km.x;
    const dy = t.py[k] - km.y;
    const d = Math.hypot(dx, dy) || 1;
    const min = km.r + 4;
    if (d < min) { t.px[k] = km.x + (dx / d) * min; t.py[k] = km.y + (dy / d) * min; }
  }

  // oči a zívanie
  const spi = z.cinnost === 'spanok';
  const ocicel = spi ? 0 : z.cinnost === 'vyhrievanie' && vChcem === 0 ? 0.45 : 1;
  z.oci += clamp(ocicel - z.oci, -dt * 2, dt * 3);
  if (z.zivanie >= 0) {
    z.zivanie += dt / 1.6;
    if (z.zivanie >= 1) z.zivanie = -1;
  } else if (!spi && vChcem === 0 && z.rnd() < dt * (0.004 + 0.05 * ok.ospalost)) z.zivanie = 0;
  if (z.lov) z.hybe = true;
  if (z.zivanie >= 0 || Math.abs(z.oci - ocicel) > 0.01 || Math.abs(t.pohlad - z.pohlad) > 0.01) z.hybe = true;
}

/** Krok celého terária. Vracia, či sa niečo hýbe (pokoj → nižšie FPS). */
export function krokTerarium(
  zv: Zviera[], svet: Svet, ok: Okolie, dt: number,
  cvrcky: Cvrcek[] = [], udalosti?: UdalostTerarium[],
): boolean {
  let hybe = false;
  zv.forEach((z, i) => {
    krokZviera(z, i, zv, svet, ok, dt, cvrcky, udalosti);
    hybe = hybe || z.hybe;
  });
  if (cvrcky.length) {
    const hrozby: Hrozba[] = zv.filter((z) => !z.odisla).map((z) => ({ ...cumak(z.telo), v: z.telo.v, lovi: !!z.lov }));
    for (const c of cvrcky) {
      // lovca drží index; keď lov skončil inak, cvrček je zase voľný
      if (c.lovec >= 0 && zv[c.lovec]?.lov?.c !== c) c.lovec = -1;
      krokCvrcka(c, hrozby, svet, ok.noc, dt);
      if (c.stav !== 'zjedeny' && (c.stav !== 'sedi' || c.cvrli > 0)) hybe = true;
    }
  }
  return hybe;
}

/** Cieľové FPS: 30 keď sa niečo hýbe, ~10 v pokoji. */
export function cielFps(hybe: boolean): number {
  return hybe ? 30 : 10;
}
