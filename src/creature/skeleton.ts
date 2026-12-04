// Kostra jašterice (Fáza 2): chrbtica ako reťaz bodov, polomery po dĺžke → obrys,
// nohy (2 kosti), prsty, hrebeň, ostne, golier, rohy, oči. Jednotky = dp pri mierke 1.
// Hlava je na s = 0, chvost na s = L. Telo sa kreslí ako textúra v „narovnanom“ priestore
// (s pozdĺž chrbtice, y naprieč), takže vo Fáze 3 sa môže ohýbať bez prepočtu skla.

import type { Genom } from './genome';
import { rng } from '../logic/random';

export type Bod = { x: number; y: number };
export type Stavec = Bod & { s: number; a: number }; // a = smer dotyčnice (rad)

/** Kus skla mimo tela (noha, golier, roh…). */
export type Kus = { pts: Bod[]; rola: Rola; olovo: number };
export type Rola = 'noha' | 'akcent' | 'vzor' | 'svetle' | 'roh' | 'brucho';
export type Prst = { a: Bod; b: Bod; w: number };

export type Noha = {
  rameno: Bod; koleno: Bod; chodidlo: Bod; kusy: Kus[]; prsty: Prst[];
  /** Fáza 3: hrúbka, index stavca ramena, strana (-1/1), predná?, dĺžky kostí */
  w: number; si: number; strana: number; predna: boolean; horna: number; dolna: number;
};

export type Kostra = {
  L: number;
  H: number; // dĺžka hlavy
  krk: number; // s, kde začína trup
  panva: number; // s, kde začína chvost
  rMax: number;
  ds: number;
  /** Polomer tela v bode s (vzorkované po ds). */
  r: Float32Array;
  stavce: Stavec[];
  nohy: Noha[];
  pod: Kus[]; // kreslí sa pod telom (golier)
  nad: Kus[]; // nad telom (hrebeň, rohy)
  oci: (Bod & { r: number })[];
};

const DS = 1.5;

/** Hladká interpolácia kontrolných bodov (s, r). */
function profil(body: [number, number][], s: number): number {
  if (s <= body[0][0]) return body[0][1];
  for (let i = 1; i < body.length; i++) {
    const [s1, r1] = body[i];
    const [s0, r0] = body[i - 1];
    if (s <= s1) {
      const t = (s - s0) / (s1 - s0 || 1);
      const h = t * t * (3 - 2 * t);
      return r0 + (r1 - r0) * h;
    }
  }
  return body[body.length - 1][1];
}

export function polomerTela(g: Genom['telo']) {
  const rB = 10.5 * g.sirkaTela;
  const H = 19 * g.dlzkaHlavy;
  const krk = H + 5;
  const T = 54 * g.dlzkaTela;
  const panva = krk + T;
  const L = panva + T * g.pomerChvosta;
  const rh = rB * 0.82 * g.sirkaHlavy;
  const hlava: [number, number][] = {
    spicata: [[0, rh * 0.2], [H * 0.3, rh * 0.62], [H * 0.68, rh], [H, rh * 0.8]],
    okruhla: [[0, rh * 0.45], [H * 0.25, rh * 0.85], [H * 0.6, rh], [H, rh * 0.78]],
    trojuholnik: [[0, rh * 0.22], [H * 0.45, rh * 0.7], [H * 0.82, rh * 1.08], [H, rh * 0.7]],
    lopata: [[0, rh * 0.6], [H * 0.2, rh * 0.82], [H * 0.55, rh * 0.92], [H, rh * 0.8]],
  }[g.tvarHlavy] as [number, number][];
  const rT0 = rB * 0.62 * g.hrubkaChvosta;
  const kontrola: [number, number][] = [
    ...hlava,
    [krk, rB * 0.66],
    [krk + T * 0.18, rB * 0.95],
    [krk + T * 0.5, rB],
    [krk + T * 0.85, rB * 0.86],
    [panva, rT0 * 1.05],
  ];
  const tail = L - panva;
  const r = (s: number) => {
    if (s <= panva) {
      // zaoblená špička čumáka
      const cap = Math.sqrt(Math.max(0, 2 * 3.2 * s - s * s));
      return Math.min(profil(kontrola, s), s < 3.2 ? cap : Infinity);
    }
    const u = (s - panva) / tail;
    return Math.max(0.35, rT0 * Math.pow(1 - u, 0.95) * (1 - 0.1 * u)) * (u > 0.985 ? (1 - u) / 0.015 : 1);
  };
  return { r, L, H, krk, panva, T, rB, rh };
}

const otoc = (a: number, d: number, uhol: number): Bod => ({ x: Math.cos(uhol) * d, y: Math.sin(uhol) * d });
const plus = (p: Bod, q: Bod): Bod => ({ x: p.x + q.x, y: p.y + q.y });

/** Obdĺžnik so zaoblenými koncami medzi a, b (kosť nohy). */
export function kost(a: Bod, b: Bod, w1: number, w2: number): Bod[] {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const pts: Bod[] = [];
  const kroky = 5;
  for (let i = 0; i <= kroky; i++) {
    const t = Math.PI / 2 + (Math.PI * i) / kroky;
    pts.push({ x: a.x + Math.cos(ang + t) * w1, y: a.y + Math.sin(ang + t) * w1 });
  }
  for (let i = 0; i <= kroky; i++) {
    const t = -Math.PI / 2 + (Math.PI * i) / kroky;
    pts.push({ x: b.x + Math.cos(ang + t) * w2, y: b.y + Math.sin(ang + t) * w2 });
  }
  return pts;
}

export function makeKostra(gen: Genom): Kostra {
  const g = gen.telo;
  const rnd = rng(gen.seed ^ 0x5ce1);
  const { r: rFn, L, H, krk, panva, T, rB, rh } = polomerTela(g);
  const n = Math.ceil(L / DS) + 1;
  const r = new Float32Array(n);
  let rMax = 0;
  for (let i = 0; i < n; i++) {
    r[i] = rFn(Math.min(L, i * DS));
    rMax = Math.max(rMax, r[i]);
  }
  // Póza: jemné esíčko, chvost sa stáča viac.
  const stavce: Stavec[] = [];
  let x = 0;
  let y = 0;
  const faza = rnd() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const s = i * DS;
    const u = s / L;
    const a = g.ohyb * (0.22 * Math.sin(Math.PI * 2 * u * 1.1 + faza) + 0.9 * Math.pow(Math.max(0, u - 0.4) / 0.6, 2));
    stavce.push({ x, y, s, a });
    x += Math.cos(a) * DS;
    y += Math.sin(a) * DS;
  }
  const pri = (s: number) => stavce[Math.max(0, Math.min(n - 1, Math.round(s / DS)))];
  const rAt = (s: number) => r[Math.max(0, Math.min(n - 1, Math.round(s / DS)))];

  // ——— nohy ———
  const nohy: Noha[] = [];
  const horna = 11 * g.dlzkaNoh;
  const dolna = 10 * g.dlzkaNoh;
  const w = 4.3 * g.hrubkaNoh * Math.sqrt(rB / 10.5);
  for (const predna of [true, false]) {
    const s = predna ? krk + T * 0.14 : krk + T * 0.88;
    const st = pri(s);
    for (const strana of [-1, 1]) {
      const krok = (rnd() - 0.5) * 0.5 + (predna ? 1 : -1) * strana * 0.25 * g.ohyb;
      const normal = st.a + (strana * Math.PI) / 2;
      // otočenie od kolmice: kladné = k hlave, záporné = k chvostu
      const kHlave = (uhol: number) => normal + strana * uhol;
      const rameno = plus(st, otoc(0, rAt(s) * 0.6, normal));
      const u1 = kHlave((predna ? -0.35 : 0.3) + krok);
      const koleno = plus(rameno, otoc(0, horna, u1));
      const u2 = kHlave((predna ? 0.9 : -1.2) + krok * 0.5);
      const chodidlo = plus(koleno, otoc(0, dolna, u2));
      const kusy: Kus[] = [
        { pts: kost(rameno, koleno, w, w * 0.8), rola: 'noha', olovo: 1 },
        { pts: kost(koleno, chodidlo, w * 0.8, w * 0.6), rola: 'noha', olovo: 1 },
      ];
      const prsty: Prst[] = [];
      const pocet = g.pocetPrstov;
      const vejar = 1.7;
      const dlz = [0.65, 0.85, 1, 1.15, 0.8];
      for (let k = 0; k < pocet; k++) {
        const t = k / (pocet - 1) - 0.5;
        const smer = u2 + t * vejar;
        const d = 6.5 * g.dlzkaNoh * dlz[Math.round((k / Math.max(1, pocet - 1)) * 4)];
        prsty.push({ a: chodidlo, b: plus(chodidlo, otoc(0, d, smer)), w: 1.25 * g.hrubkaNoh });
      }
      nohy.push({ rameno, koleno, chodidlo, kusy, prsty, w, si: Math.max(0, Math.min(n - 1, Math.round(s / DS))), strana, predna, horna, dolna });
    }
  }

  const pod: Kus[] = [];
  const nad: Kus[] = [];

  // ——— golier: vejár za hlavou ———
  if (g.golier > 0) {
    const st = pri(H * 0.95);
    const R = rh * (1.3 + 1.1 * g.golier);
    const rebier = 7;
    for (let k = 0; k < rebier; k++) {
      const a0 = st.a + Math.PI / 2 + (Math.PI * k) / rebier;
      const a1 = st.a + Math.PI / 2 + (Math.PI * (k + 1)) / rebier;
      const pts: Bod[] = [{ x: st.x, y: st.y }];
      for (let j = 0; j <= 4; j++) {
        const aa = a0 + ((a1 - a0) * j) / 4;
        const RR = R * (0.92 + 0.08 * Math.sin((j / 4) * Math.PI));
        pts.push(plus(st, otoc(0, RR, aa + Math.PI)));
      }
      pod.push({ pts, rola: k % 2 ? 'akcent' : 'vzor', olovo: 1 });
    }
  }

  // ——— hrebeň: kosoštvorce pozdĺž chrbta ———
  if (g.hreben > 0) {
    const koniec = panva + (L - panva) * 0.45;
    const krokS = 5.5;
    for (let s = krk - 2; s < koniec; s += krokS) {
      const st = pri(s);
      const v = (1.4 + 2.6 * g.hreben) * Math.min(1, rAt(s) / (rB * 0.7));
      const d = krokS * 0.48;
      const tx = Math.cos(st.a);
      const ty = Math.sin(st.a);
      nad.push({
        pts: [
          { x: st.x - tx * d, y: st.y - ty * d },
          { x: st.x - ty * v * 0.5, y: st.y + tx * v * 0.5 },
          { x: st.x + tx * d, y: st.y + ty * d },
          { x: st.x + ty * v * 0.5, y: st.y - tx * v * 0.5 },
        ],
        rola: 'akcent',
        olovo: 0.8,
      });
    }
  }

  // ——— bočné ostne ———
  if (g.ostne > 0) {
    for (let k = 0; k < g.ostne; k++) {
      const s = krk + T * (0.25 + (0.55 * k) / Math.max(1, g.ostne - 1));
      const st = pri(s);
      for (const strana of [-1, 1]) {
        const nA = st.a + (strana * Math.PI) / 2;
        const zak = plus(st, otoc(0, rAt(s) - 0.6, nA));
        const spic = plus(zak, otoc(0, 3.2, nA + strana * 0.5));
        const tx = Math.cos(st.a) * 1.8;
        const ty = Math.sin(st.a) * 1.8;
        nad.push({ pts: [{ x: zak.x - tx, y: zak.y - ty }, spic, { x: zak.x + tx, y: zak.y + ty }], rola: 'svetle', olovo: 0.7 });
      }
    }
  }

  // ——— rohy ———
  if (g.rohy > 0) {
    const st = pri(H * 0.88);
    const parove = g.rohy >= 2;
    if (parove) {
      for (const strana of [-1, 1]) {
        const nA = st.a + (strana * Math.PI) / 2;
        const zak = plus(st, otoc(0, rAt(H * 0.88) * 0.55, nA));
        const smer = st.a + strana * 0.55;
        const spic = plus(zak, otoc(0, 7 * g.sirkaHlavy, smer));
        const kolm = smer + Math.PI / 2;
        nad.push({ pts: [plus(zak, otoc(0, 1.7, kolm)), spic, plus(zak, otoc(0, -1.7, kolm))], rola: 'roh', olovo: 0.8 });
      }
    }
    if (g.rohy !== 2) {
      const sn = pri(H * 0.22);
      const zak = { x: sn.x, y: sn.y };
      const spic = plus(zak, otoc(0, -4.5, sn.a));
      const kolm = sn.a + Math.PI / 2;
      nad.push({ pts: [plus(zak, otoc(0, 1.5, kolm)), spic, plus(zak, otoc(0, -1.5, kolm))], rola: 'roh', olovo: 0.8 });
    }
  }

  // ——— oči (vypuklé, pohľad zhora) ———
  const so = H * 0.5;
  const sto = pri(so);
  const oci = [-1, 1].map((strana) => {
    const p = plus(sto, otoc(0, rAt(so) * 0.72, sto.a + (strana * Math.PI) / 2));
    return { x: p.x, y: p.y, r: 2.3 * g.velkostOci };
  });

  return { L, H, krk, panva, rMax, ds: DS, r, stavce, nohy, pod, nad, oci };
}

/** Obal všetkých bodov (na umiestnenie v karte). */
export function obal(k: Kostra) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (p: Bod, m = 0) => {
    x0 = Math.min(x0, p.x - m); y0 = Math.min(y0, p.y - m);
    x1 = Math.max(x1, p.x + m); y1 = Math.max(y1, p.y + m);
  };
  k.stavce.forEach((st, i) => add(st, k.r[i] + 2));
  k.nohy.forEach((n) => { n.kusy.forEach((q) => q.pts.forEach((p) => add(p, 1))); n.prsty.forEach((p) => add(p.b, 1.5)); });
  [...k.pod, ...k.nad].forEach((q) => q.pts.forEach((p) => add(p, 1)));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
