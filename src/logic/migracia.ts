// Fáza 4: migrácia dát v1 → v2. Nič sa nestratí:
// - surový v1 JSON ostáva v pôvodnom kľúči a kópia ide do archívu (`v1.zaloha`);
// - nesplnené úlohy → jednorazové úlohy; začaté dostanú vyliahnutú jaštericu s teplotou z v1 zdravia,
//   nezačaté vajíčko;
// - hotové úlohy, log a cintorín v1 → archív + hroby (štatistiky ostanú);
// - v1 zviera: mŕtve → hrob, živé → archív („odišlo do dôchodku“, nie na cintorín).
import type { AppData, Task } from '../types';
import type { DataV2, Hrob, Uloha, UdalostV2 } from '../model';
import { PRAZDNE } from '../model';
import { causeOfDeath, healthAt } from './health';
import { noveVajicko } from './ulohy';
import { newSeed } from './random';

const MIN_TEPLOTA = 0.3; // aby začatá jašterica po migrácii hneď neumrela

function jeV1(x: unknown): x is AppData {
  const o = x as AppData;
  return !!o && typeof o === 'object' && o.version === 1 && Array.isArray(o.tasks);
}

const LOG_V1: Record<string, UdalostV2['typ']> = {
  created: 'vytvorena', started: 'zacata', done: 'hotovo', deleted: 'zrusena', hatched: 'vyliahnuta', died: 'zomrela',
};

export function migrujV1(raw: string, now: number, seed: () => number = newSeed): DataV2 {
  const v1 = JSON.parse(raw) as unknown;
  if (!jeV1(v1)) throw new Error('nie je v1');
  const tasks: Task[] = v1.tasks.filter((t) => t && typeof t.what === 'string');
  const pet = v1.pet ?? null;
  const zdravie = pet && pet.diedAt === undefined ? healthAt(pet, tasks, now) / 100 : 0;

  const ulohy: Uloha[] = tasks
    .filter((t) => t.doneAt === undefined)
    .map((t) => {
      const j = noveVajicko(seed(), now);
      const zacata = t.startedAt !== undefined;
      return {
        id: t.id,
        typ: 'jednorazova',
        nazov: t.what,
        ked: t.when ?? '',
        kategoria: t.category,
        termin: typeof t.due === 'number' ? t.due : undefined,
        vytvorena: t.createdAt ?? now,
        zacata: t.startedAt,
        podulohy: [],
        jasterica: zacata
          ? { ...j, vylahnuta: now, teplota: Math.max(MIN_TEPLOTA, Math.min(1, zdravie)), teplotaAt: now }
          : j,
      } satisfies Uloha;
    });

  const hroby: Hrob[] = (v1.graveyard ?? []).map((g, i) => ({
    id: `v1-${i}`, meno: g.name, seed: g.seed, narodena: g.bornAt, zomrela: g.diedAt, pricina: g.cause,
    pochovana: g.diedAt, zV1: true,
  }));
  if (pet && pet.diedAt !== undefined) {
    hroby.push({
      id: 'v1-posledne', meno: pet.name, seed: pet.seed, narodena: pet.bornAt, zomrela: pet.diedAt,
      pricina: causeOfDeath(tasks, pet.diedAt), pochovana: pet.diedAt, zV1: true,
    });
  }

  const log: UdalostV2[] = (v1.log ?? []).map((e) => ({
    typ: LOG_V1[e.type] ?? 'migracia', at: e.at, ulohaId: e.taskId, nacas: e.onTime, kategoria: e.category,
  }));
  log.push({ typ: 'migracia', at: now, text: `v1: ${ulohy.length} úloh, ${hroby.length} hrobov` });

  return {
    ...PRAZDNE,
    ulohy,
    hroby,
    log,
    v1: {
      zaloha: raw,
      pet,
      hotoveUlohy: tasks.filter((t) => t.doneAt !== undefined),
      log: v1.log ?? [],
      graveyard: v1.graveyard ?? [],
      migrovane: now,
    },
  };
}

/** Základná kontrola tvaru v2 (pri načítaní). */
export function jeV2(x: unknown): x is DataV2 {
  const o = x as DataV2;
  return !!o && typeof o === 'object' && o.version === 2 && Array.isArray(o.ulohy) && Array.isArray(o.hroby);
}

/** Doplní chýbajúce polia (keď v budúcnosti pribudnú), nič neprepisuje. */
export function doplnV2(d: DataV2): DataV2 {
  return { ...PRAZDNE, ...d, rozvrh: d.rozvrh?.length === 7 ? d.rozvrh : PRAZDNE.rozvrh };
}
