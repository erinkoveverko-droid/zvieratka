// Fáza 3: správanie v teráriu (steering + jednoduchý stavový automat).
// Túlanie, pauzy s obzeraním, vyhrievanie pod lampou, schovávanie v úkryte, spánok,
// záujem o ostatných a útek nervóznych. Povaha, teplota, vek a ospalosť menia tempo a voľby.

import type { Jasterica } from './lizard';
import type { Osobnost } from './genome';
import { cumak, krk, krokTela, makeRig, makeTelo, type Telo } from './motion';
import { rng } from '../logic/random';
import type { Bod } from './skeleton';

export type Kruh = Bod & { r: number };
export type Svet = { w: number; h: number; kamene: Kruh[]; lampa: Kruh; ukryt: Kruh };

export type Cinnost = 'tulanie' | 'pauza' | 'vyhrievanie' | 'ukryt' | 'spanok' | 'skumanie' | 'utek';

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
  let pokusy = 0;
  while (kamene.length < 3 && pokusy++ < 200) {
    const k = { x: w * (0.15 + 0.7 * r()), y: h * (0.15 + 0.7 * r()), r: 28 + 26 * r() };
    const daleko = [lampa, ukryt, ...kamene].every((o) => Math.hypot(o.x - k.x, o.y - k.y) > o.r + k.r + 70);
    if (daleko) kamene.push(k);
  }
  return { w, h, kamene, lampa, ukryt };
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

/** Krok jednej jašterice. */
export function krokZviera(z: Zviera, i: number, vsetky: Zviera[], svet: Svet, ok: Okolie, dt: number) {
  const o = z.j.genom.osobnost;
  const t = z.telo;
  const hl = krk(t);
  z.zostava -= dt;

  // útek: nervózne utečú, keď sa niekto priblíži k hlave
  if (z.cinnost !== 'utek' && z.cinnost !== 'spanok') {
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
  if (ok.noc && z.cinnost !== 'ukryt' && z.cinnost !== 'spanok') z.zostava = Math.min(z.zostava, 0);
  if (z.zostava <= 0) vyber(z, svet, ok, vsetky);

  const tmp = tempo(z, o, ok.ospalost);
  const vMax = 42 * tmp * (z.cinnost === 'utek' ? 1.9 : 1);
  let ciel: Bod | null = z.ciel;
  let stoj = 22;
  if (z.cinnost === 'skumanie' && z.ciza >= 0) {
    const iny = cumak(vsetky[z.ciza].telo);
    ciel = iny;
    stoj = 40 + (1 - o.odvaha) * 30;
  }

  // mikro-zastavenia pri túlaní (jašterice chodia po kúskoch)
  if (z.zastavka > 0) z.zastavka -= dt;
  else if (z.cinnost === 'tulanie' && z.rnd() < dt * (0.12 + o.nervozita * 0.25 + o.lenivost * 0.15)) z.zastavka = 0.4 + z.rnd() * 1.6;

  let vChcem = 0;
  let smer = t.smer;
  if (ciel && z.zastavka <= 0) {
    const dx = ciel.x - hl.x;
    const dy = ciel.y - hl.y;
    const d = Math.hypot(dx, dy);
    if (d > stoj) {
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
    const okraj = 55;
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
    zrychlenie: 140 * tmp,
    otacanie: 2.6 * Math.max(0.4, tmp),
  });

  // hlava nesmie von zo skla
  const k = t.rig.krk;
  t.px[k] = clamp(t.px[k], 20, svet.w - 20);
  t.py[k] = clamp(t.py[k], 20, svet.h - 20);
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
  if (z.zivanie >= 0 || Math.abs(z.oci - ocicel) > 0.01 || Math.abs(t.pohlad - z.pohlad) > 0.01) z.hybe = true;
}

/** Krok celého terária. Vracia, či sa niečo hýbe (pokoj → nižšie FPS). */
export function krokTerarium(zv: Zviera[], svet: Svet, ok: Okolie, dt: number): boolean {
  let hybe = false;
  zv.forEach((z, i) => {
    krokZviera(z, i, zv, svet, ok, dt);
    hybe = hybe || z.hybe;
  });
  return hybe;
}

/** Cieľové FPS: 30 keď sa niečo hýbe, ~10 v pokoji. */
export function cielFps(hybe: boolean): number {
  return hybe ? 30 : 10;
}
