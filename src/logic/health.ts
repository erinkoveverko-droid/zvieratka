import type { Pet, Task } from '../types';

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** Za koľko hodín zviera zomrie, keď nerobíš vôbec nič (5 dní). */
export const LIFESPAN_H = 120;
/** Základný úbytok zdravia za hodinu. */
export const BASE_RATE = 100 / LIFESPAN_H;
/** Každá zmeškaná nesplnená úloha pridá ďalší úbytok (polovica základného). */
export const OVERDUE_RATE = BASE_RATE * 0.5;

export const START_BONUS = 15;
export const DONE_BONUS = 35;
export const DONE_LATE_BONUS = 20;

export type Mood = 'stastne' | 'smutne' | 'chore' | 'duch';

export const THRESHOLDS = { smutne: 60, chore: 30, kriticke: 10 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Zdravie zvieraťa v čase t. Deterministické — len z uloženého stavu a času,
 * takže netreba nič počítať na pozadí a notifikácie sa dajú naplánovať dopredu.
 */
export function healthAt(pet: Pet, tasks: Task[], t: number): number {
  if (pet.diedAt !== undefined) return 0;
  const from = pet.healthAt;
  if (t <= from) return pet.health;
  let decay = ((t - from) / HOUR) * BASE_RATE;
  for (const task of tasks) {
    if (task.doneAt !== undefined) continue;
    const start = Math.max(from, task.due);
    if (t > start) decay += ((t - start) / HOUR) * OVERDUE_RATE;
  }
  return clamp(pet.health - decay, 0, 100);
}

/** Prvý okamih >= from, kedy zdravie klesne na `level` alebo nižšie. undefined ak nie do `horizon`. */
export function timeWhenHealthDrops(
  pet: Pet,
  tasks: Task[],
  level: number,
  from: number,
  horizon: number,
): number | undefined {
  if (healthAt(pet, tasks, from) <= level) return from;
  if (healthAt(pet, tasks, horizon) > level) return undefined;
  let lo = from;
  let hi = horizon;
  while (hi - lo > 30_000) {
    const mid = (lo + hi) / 2;
    if (healthAt(pet, tasks, mid) <= level) hi = mid;
    else lo = mid;
  }
  return Math.round(hi);
}

export function moodFor(health: number): Mood {
  if (health <= 0) return 'duch';
  if (health < THRESHOLDS.chore) return 'chore';
  if (health < THRESHOLDS.smutne) return 'smutne';
  return 'stastne';
}

export function isSleepingHour(t: number): boolean {
  const h = new Date(t).getHours();
  return h >= 23 || h < 7;
}

/**
 * Zapíše aktuálne zdravie do stavu (health/healthAt = now). Volá sa pred každou zmenou,
 * aby sa už nazbierané penále nedalo zmazať (napr. vymazaním zmeškanej úlohy).
 * Ak medzitým zdravie kleslo na 0, nastaví diedAt na presný čas smrti.
 */
export function materialize(pet: Pet, tasks: Task[], now: number): Pet {
  if (pet.diedAt !== undefined) return pet;
  const h = healthAt(pet, tasks, now);
  if (h <= 0) {
    const diedAt = timeWhenHealthDrops(pet, tasks, 0, pet.healthAt, now) ?? now;
    return { ...pet, health: 0, healthAt: diedAt, diedAt };
  }
  return { ...pet, health: h, healthAt: now };
}

export function isOverdue(task: Task, now: number) {
  return task.doneAt === undefined && now > task.due;
}

/** Príčina smrti na náhrobok: najdlhšie zmeškaná úloha, inak nuda. */
export function causeOfDeath(tasks: Task[], diedAt: number): string {
  const overdue = tasks
    .filter((t) => t.due < diedAt && (t.doneAt === undefined || t.doneAt > diedAt))
    .sort((a, b) => a.due - b.due);
  if (overdue.length === 0) return 'nuda (nič si nerobil)';
  const t = overdue[0];
  const days = Math.max(1, Math.round((diedAt - t.due) / DAY));
  return `${t.what} (${days} ${days === 1 ? 'deň' : days < 5 ? 'dni' : 'dní'} meškania)`;
}
