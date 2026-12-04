// Celá jašterica zo semienka: genóm → kostra → vzor kože → sklo. Počíta sa raz a kešuje.
import { makeGenom, type Genom } from './genome';
import { makeKostra, type Kostra } from './skeleton';
import { makeVzor, type VzorKoze } from './pattern';
import { makeSklo, type Sklo } from './glass';

export type Jasterica = { genom: Genom; kostra: Kostra; vzor: VzorKoze; sklo: Sklo; ms: number };

const teraz = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function makeJasterica(seed: number, ppu = 3): Jasterica {
  const t0 = teraz();
  const genom = makeGenom(seed);
  const kostra = makeKostra(genom);
  const vzor = makeVzor(genom.vzor, seed, 56, 20, genom.vzorMierka);
  const sklo = makeSklo(genom, kostra, vzor, ppu);
  return { genom, kostra, vzor, sklo, ms: teraz() - t0 };
}
