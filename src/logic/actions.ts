import type { AppData, Category, Pet, Task } from '../types';
import {
  DONE_BONUS,
  DONE_LATE_BONUS,
  START_BONUS,
  causeOfDeath,
  materialize,
} from './health';
import { newId, newSeed } from './random';

const EMPTY_TRAITS: Record<Category, number> = { skola: 0, hudba: 0, sport: 0, praca: 0, domacnost: 0 };

/** Dopočíta zdravie k `now` a zaznamená smrť, ak nastala. Volá sa pri každom otvorení a zmene. */
export function tick(data: AppData, now: number): AppData {
  if (!data.pet || data.pet.diedAt !== undefined) return data;
  const pet = materialize(data.pet, data.tasks, now);
  if (pet.diedAt !== undefined) {
    return { ...data, pet, log: [...data.log, { type: 'died', at: pet.diedAt }] };
  }
  return { ...data, pet };
}

export function hatch(data: AppData, name: string, now: number): AppData {
  const graveyard = [...data.graveyard];
  if (data.pet?.diedAt !== undefined) {
    graveyard.push({
      name: data.pet.name,
      seed: data.pet.seed,
      bornAt: data.pet.bornAt,
      diedAt: data.pet.diedAt,
      cause: causeOfDeath(data.tasks, data.pet.diedAt),
    });
  }
  const pet: Pet = {
    id: newId(),
    name: name.trim() || 'Bezmenné',
    seed: newSeed(),
    bornAt: now,
    health: 100,
    healthAt: now,
    traits: { ...EMPTY_TRAITS },
  };
  // Nové zviera začína s čistým štítom: staré zmeškané úlohy sa posunú na zajtra rovnaký čas.
  const tasks = data.tasks.map((t) =>
    t.doneAt === undefined && t.due < now ? { ...t, due: now + 24 * 3_600_000 } : t,
  );
  return { ...data, pet, tasks, graveyard, log: [...data.log, { type: 'hatched', at: now }] };
}

export function addTask(
  data: AppData,
  input: { when: string; what: string; category: Category; due: number },
  now: number,
): AppData {
  const d = tick(data, now);
  const task: Task = { id: newId(), ...input, when: input.when.trim(), what: input.what.trim(), createdAt: now };
  return {
    ...d,
    tasks: [...d.tasks, task],
    log: [...d.log, { type: 'created', at: now, taskId: task.id, category: task.category }],
  };
}

export function startTask(data: AppData, taskId: string, now: number): AppData {
  const d = tick(data, now);
  const task = d.tasks.find((t) => t.id === taskId);
  if (!task || task.startedAt !== undefined || task.doneAt !== undefined) return d;
  let pet = d.pet;
  if (pet && pet.diedAt === undefined) pet = { ...pet, health: Math.min(100, pet.health + START_BONUS) };
  return {
    ...d,
    pet,
    tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, startedAt: now } : t)),
    log: [...d.log, { type: 'started', at: now, taskId, category: task.category }],
  };
}

export function completeTask(data: AppData, taskId: string, now: number): AppData {
  const d = tick(data, now);
  const task = d.tasks.find((t) => t.id === taskId);
  if (!task || task.doneAt !== undefined) return d;
  const onTime = now <= task.due;
  let pet = d.pet;
  if (pet && pet.diedAt === undefined) {
    pet = {
      ...pet,
      health: Math.min(100, pet.health + (onTime ? DONE_BONUS : DONE_LATE_BONUS)),
      traits: { ...pet.traits, [task.category]: pet.traits[task.category] + 1 },
    };
  }
  return {
    ...d,
    pet,
    tasks: d.tasks.map((t) =>
      t.id === taskId ? { ...t, doneAt: now, startedAt: t.startedAt ?? now } : t,
    ),
    log: [...d.log, { type: 'done', at: now, taskId, onTime, category: task.category }],
  };
}

export function deleteTask(data: AppData, taskId: string, now: number): AppData {
  // tick() najprv „zamkne“ už nazbierané penále, takže zmazanie zmeškanej úlohy ho nevráti.
  const d = tick(data, now);
  return {
    ...d,
    tasks: d.tasks.filter((t) => t.id !== taskId),
    log: [...d.log, { type: 'deleted', at: now, taskId }],
  };
}

/** Hotové úlohy staršie ako 14 dní sa z appky upracú (v logu ostanú). */
export function cleanup(data: AppData, now: number): AppData {
  const cutoff = now - 14 * 24 * 3_600_000;
  return { ...data, tasks: data.tasks.filter((t) => t.doneAt === undefined || t.doneAt > cutoff) };
}
