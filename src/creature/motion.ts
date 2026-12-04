// Fáza 3: procedurálny pohyb tela. Krk vedie (hlava je tuhá a otáča sa okolo krku),
// trup a chvost idú za ním ako reťaz s obmedzeným ohybom. Nohy: chodidlo stojí na zemi,
// keď je ďaleko od svojho miesta, prekročí (diagonálne páry), koleno cez 2-kostrovú IK.
// Pri chôdzi sa telo vlní do strán, chvost sa v pokoji ľahko kýve.
// Všetko čisté výpočty nad typovanými poľami; kostra (Fáza 2) sa nemení, len sa „napózuje“.

import { kost, type Bod, type Kostra, type Kus, type Noha, type Prst, type Stavec } from './skeleton';

type Lok = { i: number; u: number; v: number }; // bod v rámci stavca i (u pozdĺž, v naprieč)

export type RigNohy = {
  noha: Noha;
  rameno: Lok;
  chodidlo: Lok; // pokojové miesto chodidla
  ohyb: number; // ±1, na ktorú stranu sa láme koleno
  prsty: { uhol: number; d: number; w: number }[]; // voči smeru chodidla
  uholChodidla: number; // pokojový smer chodidla voči rámcu stavca
  dosah: number;
};

export type Rig = {
  n: number;
  ds: number;
  krk: number; // index stavca, ktorý vedie
  ohybMax: Float32Array; // max. zmena smeru na segment (rad)
  nohy: RigNohy[];
  pod: { kus: Kus; lok: Lok[] }[];
  nad: { kus: Kus; lok: Lok[] }[];
  oci: { lok: Lok; r: number }[];
  vlnaL: number;
};

export type StavNohy = {
  x: number; y: number; a: number; // chodidlo na zemi + smer
  krok: number; // -1 = stojí, inak 0–1 priebeh kroku
  zx: number; zy: number; za: number; // odkiaľ
  cx: number; cy: number; ca: number; // kam
};

export type Telo = {
  rig: Rig;
  px: Float32Array;
  py: Float32Array;
  smer: number; // smer pohybu krku (kam ide hlava)
  pohlad: number; // otočenie hlavy voči smeru (rad)
  v: number; // rýchlosť krku (j/s)
  draha: number; // prejdená dráha → fáza vlnenia
  cas: number;
  nohy: StavNohy[];
  pokojT: number; // ako dlho stojí
};

const uhol = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function lokalne(stavce: Stavec[], p: Bod, i: number): Lok {
  const st = stavce[i];
  const c = Math.cos(st.a);
  const s = Math.sin(st.a);
  const dx = p.x - st.x;
  const dy = p.y - st.y;
  return { i, u: dx * c + dy * s, v: -dx * s + dy * c };
}

function najblizsi(stavce: Stavec[], p: Bod): number {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < stavce.length; i++) {
    const d = (stavce[i].x - p.x) ** 2 + (stavce[i].y - p.y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** Raz na jaštericu: ako sú ozdoby, oči a nohy prilepené k chrbtici. */
export function makeRig(k: Kostra): Rig {
  const { stavce, ds } = k;
  const n = stavce.length;
  const krk = Math.max(1, Math.min(n - 2, Math.round(k.krk / ds)));
  const iH = Math.round((k.H * 0.85) / ds);
  const iP = Math.round(k.panva / ds);
  const ohybMax = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    // hlava tuhá, krk ohybný, trup tuhší, chvost čoraz ohybnejší
    ohybMax[i] = i <= iH ? 0.004 : i <= krk + 2 ? 0.07 : i <= iP ? 0.045 : 0.06 + 0.07 * ((i - iP) / Math.max(1, n - iP));
  }
  const pripni = (kus: Kus, kotva: Bod) => {
    const i = najblizsi(stavce, kotva);
    return { kus, lok: kus.pts.map((p) => lokalne(stavce, p, i)) };
  };
  const tazisko = (pts: Bod[]) => ({
    x: pts.reduce((a, p) => a + p.x, 0) / pts.length,
    y: pts.reduce((a, p) => a + p.y, 0) / pts.length,
  });
  const nohy: RigNohy[] = k.nohy.map((nh) => {
    const ax = nh.chodidlo.x - nh.rameno.x;
    const ay = nh.chodidlo.y - nh.rameno.y;
    const kx = nh.koleno.x - nh.rameno.x;
    const ky = nh.koleno.y - nh.rameno.y;
    const smerDolnej = Math.atan2(nh.chodidlo.y - nh.koleno.y, nh.chodidlo.x - nh.koleno.x);
    return {
      noha: nh,
      rameno: lokalne(stavce, nh.rameno, nh.si),
      chodidlo: lokalne(stavce, nh.chodidlo, nh.si),
      ohyb: Math.sign(ax * ky - ay * kx) || 1,
      prsty: nh.prsty.map((p: Prst) => ({
        uhol: Math.atan2(p.b.y - p.a.y, p.b.x - p.a.x) - smerDolnej,
        d: Math.hypot(p.b.x - p.a.x, p.b.y - p.a.y),
        w: p.w,
      })),
      uholChodidla: smerDolnej - stavce[nh.si].a,
      dosah: nh.horna + nh.dolna,
    };
  });
  return {
    n,
    ds,
    krk,
    ohybMax,
    nohy,
    pod: k.pod.map((q) => pripni(q, q.pts[0])),
    nad: k.nad.map((q) => pripni(q, tazisko(q.pts))),
    oci: k.oci.map((o) => ({ lok: lokalne(stavce, o, najblizsi(stavce, o)), r: o.r })),
    vlnaL: k.L * 0.95,
  };
}

/** Bod v ráme stavca i napózovaného tela (a = smer k chvostu). */
function zLok(px: Float32Array, py: Float32Array, a: Float32Array, l: Lok): Bod {
  const c = Math.cos(a[l.i]);
  const s = Math.sin(a[l.i]);
  return { x: px[l.i] + c * l.u - s * l.v, y: py[l.i] + s * l.u + c * l.v };
}

function smeryChrbtice(px: Float32Array, py: Float32Array, out: Float32Array) {
  const n = px.length;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    out[i] = Math.atan2(py[b] - py[a], px[b] - px[a]);
  }
  return out;
}

/** Nové telo v pokojovej póze kostry: krk v (x, y), hlava hľadí smerom `smer`. */
export function makeTelo(k: Kostra, rig: Rig, x: number, y: number, smer: number): Telo {
  const { stavce } = k;
  const n = rig.n;
  const kr = stavce[rig.krk];
  // pokojový smer hlavy = od krku k čumáku
  const smer0 = Math.atan2(stavce[0].y - kr.y, stavce[0].x - kr.x);
  const rot = smer - smer0;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const px = new Float32Array(n);
  const py = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const dx = stavce[i].x - kr.x;
    const dy = stavce[i].y - kr.y;
    px[i] = x + dx * c - dy * s;
    py[i] = y + dx * s + dy * c;
  }
  const t: Telo = { rig, px, py, smer, pohlad: 0, v: 0, draha: 0, cas: 0, nohy: [], pokojT: 0 };
  const a = smeryChrbtice(px, py, new Float32Array(n));
  t.nohy = rig.nohy.map((rn) => {
    const p = zLok(px, py, a, rn.chodidlo);
    const pa = a[rn.chodidlo.i] + rn.uholChodidla;
    return { x: p.x, y: p.y, a: pa, krok: -1, zx: p.x, zy: p.y, za: pa, cx: p.x, cy: p.y, ca: pa };
  });
  return t;
}

const AMP_VLNY = 3.2;

/** Bočné vlnenie: posun stavca i naprieč (pri chôdzi vlna, v pokoji kývanie chvosta). */
function vlnenie(t: Telo, i: number, chodza: number): number {
  const { rig } = t;
  const u = i / (rig.n - 1);
  const s = i * rig.ds;
  const fazaChodze = (t.draha / rig.vlnaL) * Math.PI * 2;
  const obal = Math.max(0, u - 0.08) ** 1.2 * 1.4;
  const kracanie = chodza * AMP_VLNY * obal * Math.sin(fazaChodze - (s / rig.vlnaL) * Math.PI * 2);
  const chvost = Math.max(0, (u - 0.55) / 0.45);
  const kyv = (1 - chodza) * 2.2 * chvost * chvost * Math.sin(t.cas * 1.3 - u * 4);
  return kracanie + kyv;
}

export type Vstup = {
  dt: number;
  smer: number; // požadovaný smer krku
  v: number; // požadovaná rýchlosť
  pohlad: number; // požadované otočenie hlavy
  zrychlenie?: number; // j/s²
  otacanie?: number; // max rad/s
};

/** Krok simulácie tela (bez kreslenia). Vracia, či sa niečo hýbe (na šetrenie FPS). */
export function krokTela(t: Telo, vs: Vstup): boolean {
  const { rig, px, py } = t;
  const dt = Math.min(0.1, vs.dt);
  t.cas += dt;
  // rýchlosť a otáčanie (pri státí sa otáča pomaly, inak polomer zatáčky)
  const acc = vs.zrychlenie ?? 120;
  const dv = vs.v - t.v;
  t.v += Math.max(-acc * 1.6 * dt, Math.min(acc * dt, dv));
  if (t.v < 0.05) t.v = 0;
  const maxOt = (vs.otacanie ?? 2.2) * (0.35 + Math.min(1, t.v / 25) * 0.65);
  const dS = uhol(vs.smer - t.smer);
  t.smer = uhol(t.smer + Math.max(-maxOt * dt, Math.min(maxOt * dt, dS)));
  const dp = uhol(vs.pohlad - t.pohlad);
  t.pohlad += Math.max(-1.8 * dt, Math.min(1.8 * dt, dp));
  t.draha += t.v * dt;
  t.pokojT = t.v > 0.5 ? 0 : t.pokojT + dt;

  // krk vedie
  const k = rig.krk;
  px[k] += Math.cos(t.smer) * t.v * dt;
  py[k] += Math.sin(t.smer) * t.v * dt;
  // hlava tuhá
  const hs = t.smer + t.pohlad;
  for (let i = k - 1; i >= 0; i--) {
    px[i] = px[i + 1] + Math.cos(hs) * rig.ds;
    py[i] = py[i + 1] + Math.sin(hs) * rig.ds;
  }
  // trup a chvost: nasleduj vodcu, obmedz ohyb
  let pred = t.smer + Math.PI; // smer predchádzajúceho segmentu (k chvostu)
  for (let i = k + 1; i < rig.n; i++) {
    let a = Math.atan2(py[i] - py[i - 1], px[i] - px[i - 1]);
    const d = uhol(a - pred);
    const m = rig.ohybMax[i];
    if (d > m) a = pred + m;
    else if (d < -m) a = pred - m;
    px[i] = px[i - 1] + Math.cos(a) * rig.ds;
    py[i] = py[i - 1] + Math.sin(a) * rig.ds;
    pred = a;
  }

  // nohy: najprv dokonči kroky, potom vyber, kto vykročí (najnaliehavejšia noha má prednosť;
  // naraz smú len diagonálne páry)
  const p = pozaChrbtice(t);
  let hybe = t.v > 0.5;
  const trvanie = Math.max(0.1, Math.min(0.3, 4.8 / Math.max(8, t.v)));
  const konflikt = (a: number, b: number) =>
    a !== b && (rig.nohy[a].noha.predna === rig.nohy[b].noha.predna || rig.nohy[a].noha.strana === rig.nohy[b].noha.strana);
  for (const nh of t.nohy) {
    if (nh.krok < 0) continue;
    nh.krok = Math.min(1, nh.krok + dt / trvanie);
    const e = nh.krok * nh.krok * (3 - 2 * nh.krok);
    nh.x = nh.zx + (nh.cx - nh.zx) * e;
    nh.y = nh.zy + (nh.cy - nh.zy) * e;
    nh.a = nh.za + uhol(nh.ca - nh.za) * e;
    if (nh.krok >= 1) nh.krok = -1;
    hybe = true;
  }
  const kroci = t.nohy.map((nh) => nh.krok >= 0);
  const kandidati: { idx: number; potreba: number; ciel: Bod; ca: number }[] = [];
  rig.nohy.forEach((rn, idx) => {
    const nh = t.nohy[idx];
    if (nh.krok >= 0) return;
    const ciel = zLok(p.x, p.y, p.a, rn.chodidlo);
    // predstih: noha dopadne pred svoje pokojové miesto
    const pred = Math.min(rn.dosah * 0.45, t.v * trvanie * 1.1);
    ciel.x += Math.cos(t.smer) * pred;
    ciel.y += Math.sin(t.smer) * pred;
    const vzd = Math.hypot(ciel.x - nh.x, ciel.y - nh.y);
    const ram = zLok(p.x, p.y, p.a, rn.rameno);
    const natiahnutie = Math.hypot(nh.x - ram.x, nh.y - ram.y) / rn.dosah;
    const prah = t.v > 0.5 ? rn.dosah * 0.36 : t.pokojT > 0.25 ? rn.dosah * 0.12 : Infinity;
    const potreba = Math.max(vzd / prah, natiahnutie > 0.95 ? natiahnutie * 1.5 : 0);
    if (potreba > 0.3) kandidati.push({ idx, potreba, ciel, ca: p.a[rn.chodidlo.i] + rn.uholChodidla });
  });
  kandidati.sort((a, b) => b.potreba - a.potreba);
  const rezervovane: number[] = [];
  for (const k of kandidati) {
    const partnerKroci = t.v > 0.5 && kroci.some((kr, j) => kr && !konflikt(k.idx, j) && j !== k.idx && t.nohy[j].krok < 0.35);
    const ide = k.potreba >= 1 || (partnerKroci && k.potreba >= 0.35);
    if (!ide) continue;
    const volno = !kroci.some((kr, j) => kr && konflikt(k.idx, j)) && !rezervovane.some((j) => konflikt(k.idx, j));
    if (!volno) { if (k.potreba >= 1) rezervovane.push(k.idx); continue; }
    const nh = t.nohy[k.idx];
    nh.krok = 0;
    kroci[k.idx] = true;
    nh.zx = nh.x; nh.zy = nh.y; nh.za = nh.a;
    nh.cx = k.ciel.x; nh.cy = k.ciel.y; nh.ca = k.ca;
    hybe = true;
  }
  return hybe;
}

export type Poza = { x: Float32Array; y: Float32Array; a: Float32Array };

/** Chrbtica s bočným vlnením (na kreslenie aj na kotvy nôh). */
export function pozaChrbtice(t: Telo, out?: Poza): Poza {
  const n = t.rig.n;
  const x = out?.x ?? new Float32Array(n);
  const y = out?.y ?? new Float32Array(n);
  const a = out?.a ?? new Float32Array(n);
  smeryChrbtice(t.px, t.py, a);
  const chodza = Math.min(1, t.v / 30);
  for (let i = 0; i < n; i++) {
    const w = vlnenie(t, i, chodza);
    x[i] = t.px[i] - Math.sin(a[i]) * w;
    y[i] = t.py[i] + Math.cos(a[i]) * w;
  }
  smeryChrbtice(x, y, a);
  return { x, y, a };
}

/** 2-kostrová IK: koleno medzi ramenom a chodidlom. */
export function ik(r: Bod, f: Bod, a: number, b: number, ohyb: number): { koleno: Bod; chodidlo: Bod } {
  let dx = f.x - r.x;
  let dy = f.y - r.y;
  let d = Math.hypot(dx, dy) || 1e-6;
  const dMax = (a + b) * 0.999;
  const dMin = Math.abs(a - b) + 1e-3;
  const chodidlo = { x: f.x, y: f.y };
  if (d > dMax) {
    chodidlo.x = r.x + (dx / d) * dMax;
    chodidlo.y = r.y + (dy / d) * dMax;
    dx = chodidlo.x - r.x; dy = chodidlo.y - r.y; d = dMax;
  } else if (d < dMin) d = dMin;
  const cosA = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)));
  const uz = Math.atan2(dy, dx) + ohyb * Math.acos(cosA);
  return { koleno: { x: r.x + Math.cos(uz) * a, y: r.y + Math.sin(uz) * a }, chodidlo };
}

/**
 * Napózovaná kostra na kreslenie: rovnaké polomery a textúra (s), nové body.
 * kresliJastericu ju vezme ako obyčajnú kostru.
 */
export function napozuj(k: Kostra, t: Telo): Kostra {
  const { rig } = t;
  const p = pozaChrbtice(t);
  const stavce: Stavec[] = k.stavce.map((st, i) => ({ x: p.x[i], y: p.y[i], s: st.s, a: p.a[i] }));
  const nohy: Noha[] = rig.nohy.map((rn, idx) => {
    const nh = t.nohy[idx];
    const z = rn.noha;
    const rameno = zLok(p.x, p.y, p.a, rn.rameno);
    const { koleno, chodidlo } = ik(rameno, nh, z.horna, z.dolna, rn.ohyb);
    // pri kroku sa chodidlo zdvihne → mierne väčšie prsty
    const zdvih = nh.krok >= 0 ? Math.sin(nh.krok * Math.PI) : 0;
    const prsty: Prst[] = rn.prsty.map((pr) => ({
      a: chodidlo,
      b: { x: chodidlo.x + Math.cos(nh.a + pr.uhol) * pr.d * (1 + 0.15 * zdvih), y: chodidlo.y + Math.sin(nh.a + pr.uhol) * pr.d * (1 + 0.15 * zdvih) },
      w: pr.w,
    }));
    const kusy: Kus[] = [
      { pts: kost(rameno, koleno, z.w, z.w * 0.8), rola: 'noha', olovo: 1 },
      { pts: kost(koleno, chodidlo, z.w * 0.8, z.w * 0.6), rola: 'noha', olovo: 1 },
    ];
    return { ...z, rameno, koleno, chodidlo, kusy, prsty };
  });
  const kus = (q: { kus: Kus; lok: Lok[] }): Kus => ({ ...q.kus, pts: q.lok.map((l) => zLok(p.x, p.y, p.a, l)) });
  return {
    ...k,
    stavce,
    nohy,
    pod: rig.pod.map(kus),
    nad: rig.nad.map(kus),
    oci: rig.oci.map((o) => ({ ...zLok(p.x, p.y, p.a, o.lok), r: o.r })),
  };
}

/** Bod krku (na správanie). */
export function krk(t: Telo): Bod {
  return { x: t.px[t.rig.krk], y: t.py[t.rig.krk] };
}
/** Špička čumáka. */
export function cumak(t: Telo): Bod {
  return { x: t.px[0], y: t.py[0] };
}
