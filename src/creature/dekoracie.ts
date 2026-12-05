// Fáza 7: dekorácie terária (rastliny pri stenách, miska s vodou, mach). Rozmiestnenie zo semienka, raz pre svet.
import { rng } from '../logic/random';
import type { Svet } from './behavior';
import { miestoHrobu } from './smrt';

export type List = { a: number; d: number; s: number };
export type Rastlina = { x: number; y: number; r: number; listy: List[]; kvety: { a: number; d: number; farba: number }[] };
export type Dekoracie = { rastliny: Rastlina[]; mach: { x: number; y: number; r: number; prah: number }[] };

export function makeDekoracie(svet: Svet, seed = 11): Dekoracie {
  const r = rng(seed);
  const { w, h } = svet;
  const jama = miestoHrobu(svet);
  // rastliny v rohoch a pri stenách, mimo lampy, úkrytu a jamy
  const kandidati = [
    { x: 0.04, y: 0.04 }, { x: 0.96, y: 0.55 }, { x: 0.03, y: 0.5 }, { x: 0.45, y: 0.02 }, { x: 0.6, y: 0.98 },
  ].map((p) => ({ x: p.x * w, y: p.y * h }));
  const prekazky = [svet.lampa, svet.ukryt, jama, ...svet.kamene];
  const rastliny: Rastlina[] = [];
  for (const p of kandidati) {
    const rr = 62 + 26 * r();
    if (prekazky.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < o.r + rr * 0.6)) continue;
    const n = 6 + Math.floor(r() * 4);
    // listy smerujú dnu do terária (od steny)
    const dnu = Math.atan2(h / 2 - p.y, w / 2 - p.x);
    const listy: List[] = [];
    for (let i = 0; i < n; i++) listy.push({ a: dnu + (i / (n - 1) - 0.5) * 2.6 + (r() - 0.5) * 0.3, d: rr * (0.65 + 0.35 * r()), s: 0.22 + 0.1 * r() });
    const kvety = [0, 1, 2].map(() => ({ a: dnu + (r() - 0.5) * 2, d: rr * (0.35 + 0.4 * r()), farba: Math.floor(r() * 3) }));
    rastliny.push({ x: p.x, y: p.y, r: rr, listy, kvety });
  }
  // mach: fľaky pri kameňoch a v kútoch; `prah` = od akej sily machu sa ukáže (rastie postupne)
  const mach: Dekoracie['mach'] = [];
  for (let i = 0; i < 26; i++) {
    const k = svet.kamene[i % svet.kamene.length];
    const a = r() * Math.PI * 2;
    const okolo = i % 2 === 0 && k;
    const x = okolo ? k.x + Math.cos(a) * k.r * (0.6 + 0.6 * r()) : w * r();
    const y = okolo ? k.y + Math.sin(a) * k.r * (0.6 + 0.6 * r()) : h * r();
    mach.push({ x, y, r: 6 + 14 * r(), prah: r() });
  }
  return { rastliny, mach };
}
