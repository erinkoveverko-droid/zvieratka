// Fáza 4: akcie nad dátami v2. Všetko čisté funkcie (data, …, now) → nové data.
// Pred každou zmenou `tik` zapíše teplotu všetkých jašteríc k `now` (a pochová mŕtve do hrobov).
import type { DataV2, Hrob, Kategoria, Pauza, TypPauzy, TypUlohy, Uloha, UdalostV2 } from '../model';
import { jeAktivna } from '../model';
import { menoZo } from '../creature/genome';
import { newId, newSeed, pick, rng } from './random';
import {
  BONUS_HOTOVO, BONUS_NESKORO, BONUS_SEDENIE, BONUS_START, DEN, SEDENIE_PAUZA, TEPLOTA_LIAHNUTIA,
  pricinaSmrti, zapis, zohrej,
} from './teplota';
import type { Rozvrh } from './dennoc';
import { najvacsiUspech } from './pamat';

/** Fáza 5: koľko cvrčkov dostane jašterica za prácu (najviac MAX_CVRCKOV čaká naraz). */
export const CVRCKY = { podulohaNacas: 2, podulohaNeskoro: 1, sedenie: 1, rozlucka: 2 } as const;
export const MAX_CVRCKOV = 5;
const sCvrckami = <T extends { cvrcky?: number }>(j: T, n: number): T => ({ ...j, cvrcky: Math.min(MAX_CVRCKOV, (j.cvrcky ?? 0) + n) });

const loguj = (d: DataV2, e: UdalostV2): DataV2 => ({ ...d, log: [...d.log, e] });

export function noveVajicko(seed: number, now: number) {
  return { seed, meno: menoZo(seed), teplota: TEPLOTA_LIAHNUTIA, teplotaAt: now, vek: 0 };
}

/** Dopočíta teploty k `now`. Mŕtve jašterice idú do hrobov (ležia, kým ich nepochováš), úloha dostane nové vajíčko. */
export function tik(d: DataV2, now: number, seedNovych: () => number = newSeed): DataV2 {
  let zmena = false;
  const hroby: Hrob[] = [];
  const log: UdalostV2[] = [];
  const ulohy = d.ulohy.map((u) => {
    if (!jeAktivna(u) || u.jasterica.vylahnuta === undefined) return u;
    const z = zapis(u, d.pauzy, now);
    if (z.jasterica === u.jasterica) return u;
    zmena = true;
    if (z.zomrela === undefined) return { ...u, jasterica: z.jasterica };
    hroby.push({
      id: newId(), meno: u.jasterica.meno, seed: u.jasterica.seed, narodena: u.jasterica.vylahnuta,
      zomrela: z.zomrela, pricina: pricinaSmrti(u, z.zomrela), uloha: u.nazov,
    });
    log.push({ typ: 'zomrela', at: z.zomrela, ulohaId: u.id });
    // Úloha ostáva; jej ďalšia jašterica čaká vo vajíčku na ďalšie ▶ Začínam.
    return { ...u, jasterica: noveVajicko(seedNovych(), now), sedenie: undefined };
  });
  if (!zmena) return d;
  return { ...d, ulohy, hroby: [...d.hroby, ...hroby], log: [...d.log, ...log] };
}

export type NovaUloha = {
  typ: TypUlohy;
  nazov: string;
  ked?: string;
  kategoria?: Kategoria;
  termin?: number;
  podulohy?: { co: string; termin?: number }[];
};

export function pridajUlohu(d: DataV2, n: NovaUloha, now: number, seed = newSeed()): DataV2 {
  const x = tik(d, now);
  const u: Uloha = {
    id: newId(),
    typ: n.typ,
    nazov: n.nazov.trim(),
    ked: (n.ked ?? '').trim(),
    kategoria: n.kategoria,
    termin: n.typ === 'jednorazova' ? n.termin : undefined,
    vytvorena: now,
    podulohy: n.typ === 'oblast'
      ? (n.podulohy ?? []).filter((p) => p.co.trim()).map((p) => ({ id: newId(), co: p.co.trim(), termin: p.termin, vytvorena: now }))
      : [],
    jasterica: noveVajicko(seed, now),
  };
  return loguj({ ...x, ulohy: [...x.ulohy, u] }, { typ: 'vytvorena', at: now, ulohaId: u.id, kategoria: u.kategoria });
}

const uprav = (d: DataV2, id: string, f: (u: Uloha) => Uloha): DataV2 => ({
  ...d, ulohy: d.ulohy.map((u) => (u.id === id ? f(u) : u)),
});

function vyliahni(u: Uloha, now: number): Uloha {
  if (u.jasterica.vylahnuta !== undefined) return u;
  return { ...u, jasterica: { ...u.jasterica, vylahnuta: now, teplota: TEPLOTA_LIAHNUTIA, teplotaAt: now, vek: 0 } };
}

export function pridajPodulohu(d: DataV2, ulohaId: string, co: string, termin: number | undefined, now: number): DataV2 {
  if (!co.trim()) return d;
  const x = tik(d, now);
  return uprav(x, ulohaId, (u) => ({ ...u, podulohy: [...u.podulohy, { id: newId(), co: co.trim(), termin, vytvorena: now }] }));
}

/** Zmazanie podúlohy: už nazbierané chladnutie ostáva (tik pred zmenou). */
export function zmazPodulohu(d: DataV2, ulohaId: string, podId: string, now: number): DataV2 {
  const x = tik(d, now);
  return uprav(x, ulohaId, (u) => ({ ...u, podulohy: u.podulohy.filter((p) => p.id !== podId) }));
}

/**
 * ▶ Začínam. Vajíčko sa vyliahne. Inak teplo za začiatok:
 * jednorazová / podúloha raz, celá oblasť najviac raz za 2 h (sedenie).
 */
export function zacni(d: DataV2, ulohaId: string, podId: string | undefined, now: number): DataV2 {
  const x = tik(d, now);
  const u = x.ulohy.find((v) => v.id === ulohaId);
  if (!u || !jeAktivna(u)) return x;
  const vajicko = u.jasterica.vylahnuta === undefined;
  let n = vyliahni(u, now);
  if (podId) {
    const p = n.podulohy.find((q) => q.id === podId);
    if (!p || p.hotovo !== undefined) return x;
    if (p.zacata === undefined && !vajicko) n = { ...n, jasterica: zohrej(n.jasterica, BONUS_START, now) };
    n = { ...n, podulohy: n.podulohy.map((q) => (q.id === podId ? { ...q, zacata: q.zacata ?? now } : q)) };
  } else if (u.typ === 'jednorazova') {
    if (u.zacata === undefined && !vajicko) n = { ...n, jasterica: zohrej(n.jasterica, BONUS_START, now) };
  } else {
    const smie = !u.sedenie || now - u.sedenie.od >= SEDENIE_PAUZA;
    if (smie && !vajicko) n = { ...n, jasterica: zohrej(n.jasterica, BONUS_START, now) };
    if (smie || !u.sedenie) n = { ...n, sedenie: { od: now } };
  }
  n = { ...n, zacata: n.zacata ?? now };
  let y = uprav(x, ulohaId, () => n);
  if (vajicko) y = loguj(y, { typ: 'vyliahnuta', at: now, ulohaId });
  return loguj(y, { typ: 'zacata', at: now, ulohaId, kategoria: u.kategoria });
}

/**
 * Hotovo.
 * - jednorazová: jašterica odíde na slobodu, ostane trofej;
 * - podúloha: teplo (načas viac);
 * - celá oblasť bez podúlohy: koniec sedenia, teplo raz za sedenie.
 */
export function hotovo(d: DataV2, ulohaId: string, podId: string | undefined, now: number): DataV2 {
  const x = tik(d, now);
  const u = x.ulohy.find((v) => v.id === ulohaId);
  if (!u || !jeAktivna(u)) return x;
  if (u.typ === 'jednorazova') {
    const n = vyliahni(u, now);
    const nacas = u.termin === undefined || now <= u.termin;
    const y = {
      ...uprav(x, ulohaId, () => ({ ...n, zacata: n.zacata ?? now, hotovo: now, jasterica: sCvrckami(n.jasterica, CVRCKY.rozlucka) })),
      trofeje: [...x.trofeje, {
        id: newId(), meno: n.jasterica.meno, seed: n.jasterica.seed, uloha: n.nazov, typ: n.typ,
        narodena: n.jasterica.vylahnuta ?? now, odisla: now, hotovychPoduloh: 0,
        uspech: najvacsiUspech(n, x.log, now), teplota: n.jasterica.teplota,
      }],
    };
    return loguj(loguj(y, { typ: 'hotovo', at: now, ulohaId, nacas, kategoria: u.kategoria }), { typ: 'odisla', at: now, ulohaId });
  }
  let n = vyliahni(u, now);
  if (podId) {
    const p = n.podulohy.find((q) => q.id === podId);
    if (!p || p.hotovo !== undefined) return x;
    const nacas = p.termin === undefined || now <= p.termin;
    n = {
      ...n,
      jasterica: sCvrckami(zohrej(n.jasterica, nacas ? BONUS_HOTOVO : BONUS_NESKORO, now), nacas ? CVRCKY.podulohaNacas : CVRCKY.podulohaNeskoro),
      podulohy: n.podulohy.map((q) => (q.id === podId ? { ...q, zacata: q.zacata ?? now, hotovo: now } : q)),
    };
    return loguj(uprav(x, ulohaId, () => n), { typ: 'poduloha', at: now, ulohaId, nacas, kategoria: u.kategoria, text: p.co });
  }
  if (!n.sedenie || n.sedenie.hotovo !== undefined) {
    // hotovo bez začatia: počíta sa ako sedenie, ale bez extra tepla za začiatok
    n = { ...n, sedenie: { od: now, hotovo: now }, jasterica: sCvrckami(zohrej(n.jasterica, BONUS_SEDENIE, now), CVRCKY.sedenie) };
  } else {
    n = { ...n, sedenie: { ...n.sedenie, hotovo: now }, jasterica: sCvrckami(zohrej(n.jasterica, BONUS_SEDENIE, now), CVRCKY.sedenie) };
  }
  return loguj(uprav(x, ulohaId, () => ({ ...n, zacata: n.zacata ?? now })), { typ: 'hotovo', at: now, ulohaId, nacas: true, kategoria: u.kategoria });
}

/** Fáza 5: jašterica zjedla cvrčka (svojho alebo ukradnutého — majiteľovi ubudne). */
export function zjedla(d: DataV2, ulohaId: string): DataV2 {
  const u = d.ulohy.find((v) => v.id === ulohaId);
  if (!u || !u.jasterica.cvrcky) return d;
  return uprav(d, ulohaId, (v) => ({ ...v, jasterica: { ...v.jasterica, cvrcky: Math.max(0, (v.jasterica.cvrcky ?? 0) - 1) } }));
}

/** Fáza 5: hotová jednorazová po rozlúčkovej hostine odišla z terária. */
export function odisla(d: DataV2, ulohaId: string, now: number): DataV2 {
  const u = d.ulohy.find((v) => v.id === ulohaId);
  if (!u || u.jasterica.odisla !== undefined || u.hotovo === undefined) return d;
  return uprav(d, ulohaId, (v) => ({ ...v, jasterica: { ...v.jasterica, cvrcky: 0, odisla: now } }));
}

/**
 * Zrušenie úlohy. Vajíčko zmizne. Vyliahnutá jašterica odíde:
 * pri oblasti s trofejou (oblasť sa „uzavrie“), pri jednorazovej bez trofeje.
 */
export function zrus(d: DataV2, ulohaId: string, now: number): DataV2 {
  const x = tik(d, now);
  const u = x.ulohy.find((v) => v.id === ulohaId);
  if (!u || !jeAktivna(u)) return x;
  let y = uprav(x, ulohaId, (v) => ({ ...v, zrusena: now }));
  const j = u.jasterica;
  if (j.vylahnuta !== undefined && u.typ === 'oblast') {
    y = {
      ...y,
      trofeje: [...y.trofeje, {
        id: newId(), meno: j.meno, seed: j.seed, uloha: u.nazov, typ: u.typ, narodena: j.vylahnuta, odisla: now,
        hotovychPoduloh: u.podulohy.filter((p) => p.hotovo !== undefined).length,
        uspech: najvacsiUspech(u, x.log, now), teplota: j.teplota,
      }],
    };
  }
  y = loguj(y, { typ: 'zrusena', at: now, ulohaId });
  return j.vylahnuta !== undefined ? loguj(y, { typ: 'odisla', at: now, ulohaId }) : y;
}

export function pochovaj(d: DataV2, hrobId: string, now: number): DataV2 {
  return loguj(
    { ...d, hroby: d.hroby.map((h) => (h.id === hrobId && h.pochovana === undefined ? { ...h, pochovana: now } : h)) },
    { typ: 'pochovana', at: now, text: hrobId },
  );
}

// ——— Odpustenie ———

export const MIN_LIST = 80;
export const MIN_SLOV = 12;

export type VysledokListu = { ok: true; data: DataV2; reakcia: string } | { ok: false; dovod: string };

const REAKCIE = [
  'Prečítali. Jedna si ho vzala pod kôru. Vraj na neskôr.',
  'Jašterice uznali, že život sa deje. Zajtra sa ale deje aj úloha.',
  'Prijaté. Najstaršia prikývla. Alebo zaspala, ťažko povedať.',
  'List leží pod lampou. Hrejú sa na ňom. Asi to znamená áno.',
  'Odpustené. Nikto z nich to nebude spomínať. Okrem tej márnivej.',
];

/** List odpustenia: aspoň 80 znakov a 12 slov. Na 24 h od odoslania nikto nechladne. Bez limitu. */
export function napisList(d: DataV2, text: string, now: number): VysledokListu {
  const t = text.trim();
  const slov = t.split(/\s+/).filter((w) => w.length > 1).length;
  if (t.length < MIN_LIST || slov < MIN_SLOV) {
    return { ok: false, dovod: `Krátke. Jašterice chcú vety, nie výhovorku. (${t.length}/${MIN_LIST} znakov, ${slov}/${MIN_SLOV} slov)` };
  }
  const x = tik(d, now);
  const pauza: Pauza = { id: newId(), typ: 'list', od: now, do: now + DEN, text: t };
  const r = rng(now ^ t.length);
  let reakcia = pick(r, REAKCIE);
  if (/prep[aá]č|ospravedl/i.test(t)) reakcia += ' Slovo „prepáč“ si všimli.';
  return { ok: true, data: loguj({ ...x, pauzy: [...x.pauzy, pauza] }, { typ: 'list', at: now, text: t }), reakcia };
}

/** Dovolenka / choroba: kým beží, nikto nechladne. */
export function zacniPauzu(d: DataV2, typ: Exclude<TypPauzy, 'list'>, now: number): DataV2 {
  if (aktivnaPauza(d, now)?.typ === typ) return d;
  const x = tik(ukonciPauzu(d, now), now);
  return loguj({ ...x, pauzy: [...x.pauzy, { id: newId(), typ, od: now }] }, { typ: 'pauza', at: now, text: typ });
}

export function ukonciPauzu(d: DataV2, now: number): DataV2 {
  if (!d.pauzy.some((p) => p.typ !== 'list' && p.do === undefined)) return d;
  return loguj(
    { ...d, pauzy: d.pauzy.map((p) => (p.typ !== 'list' && p.do === undefined ? { ...p, do: now } : p)) },
    { typ: 'pauza', at: now, text: 'koniec' },
  );
}

export function aktivnaPauza(d: DataV2, now: number): Pauza | undefined {
  return d.pauzy.find((p) => now >= p.od && (p.do === undefined || now < p.do));
}

// ——— Spánok ———

export function vstalSom(d: DataV2, now: number): DataV2 {
  return loguj({ ...d, vstal: [...d.vstal, now].slice(-14) }, { typ: 'vstal', at: now });
}

export function nastavRozvrh(d: DataV2, rozvrh: Rozvrh): DataV2 {
  return { ...d, rozvrh };
}

/** Upratanie: hotové/zrušené úlohy staršie ako 30 dní preč (trofeje a log ostávajú), pauzy staršie ako 60 dní preč. */
export function uprac(d: DataV2, now: number): DataV2 {
  const hranica = now - 30 * DEN;
  const ulohy = d.ulohy.filter((u) => jeAktivna(u) || (u.hotovo ?? u.zrusena ?? now) > hranica);
  const pauzy = d.pauzy.filter((p) => p.do === undefined || p.do > now - 60 * DEN);
  if (ulohy.length === d.ulohy.length && pauzy.length === d.pauzy.length) return d;
  return { ...d, ulohy, pauzy };
}
