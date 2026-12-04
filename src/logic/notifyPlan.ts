import type { Pet, Task } from '../types';
import { DAY, HOUR, THRESHOLDS, healthAt, timeWhenHealthDrops } from './health';
import { pick, rng } from './random';

export type PlannedNotification = { at: number; title: string; body: string };

/** Nočný kľud: notifikácie medzi 23:00 a 8:00 sa presunú na 8:00. */
export const QUIET_START = 23;
export const QUIET_END = 8;
export const PLAN_HORIZON = 7 * DAY;
export const MAX_NOTIFICATIONS = 40;

export function shiftOutOfQuietHours(t: number): number {
  const d = new Date(t);
  const h = d.getHours();
  if (h >= QUIET_START) {
    d.setDate(d.getDate() + 1);
    d.setHours(QUIET_END, 0, 0, 0);
    return d.getTime();
  }
  if (h < QUIET_END) {
    d.setHours(QUIET_END, 0, 0, 0);
    return d.getTime();
  }
  return t;
}

const SAD = [
  '{n} je smutné. Pozerá na tvoj zoznam úloh a vzdychá.',
  '{n} sa ťa pýta, či na neho nezabúdaš.',
  '{n} je hladné. Živí sa splnenými úlohami, vieš?',
];
const SICK = [
  '{n} ochorelo. Jedna splnená úloha by mu pomohla.',
  '{n} leží a ťažko dýcha. Stačí začať aspoň na 2 minúty.',
  '{n} je bledé ako stena. Prosím, sprav niečo.',
];
const CRITICAL = [
  '{n} to už takmer vzdáva. Toto je posledná šanca.',
  '{n} šepká tvoje meno. Zostáva mu veľmi málo.',
];
const DEAD = ['{n} práve zomrelo. 🕯️ Otvor appku a pozri sa, čo sa stalo.'];

const BEFORE = [
  '{n}: o hodinu ťa čaká „{w}“. Už sa teším!',
  '{n} pripomína: o hodinu „{w}“.',
];
const AT_DUE = [
  '{n}: Je čas! {k}„{w}“. Stačí začať na 2 minúty.',
  '{n} poskakuje: teraz „{w}“! {k}',
];
const LATE_3H = [
  '{n} je hladné… „{w}“ by mu chutilo.',
  '{n} stále čaká na „{w}“. Meškáš 3 hodiny.',
];
const LATE_1D = [
  '{n} chradne. „{w}“ meškáš už deň.',
  '{n} sa trápi kvôli „{w}“. Je to už deň.',
];

function fill(tpl: string, pet: Pet, task?: Task) {
  return tpl
    .replace('{n}', pet.name)
    .replace('{w}', task?.what ?? '')
    .replace('{k}', task?.when ? `Keď ${task.when} → ` : '');
}

/**
 * Celý plán notifikácií na najbližších 7 dní, vypočítaný z aktuálneho stavu.
 * Pri každej zmene sa všetko zruší a naplánuje odznova.
 */
export function planNotifications(pet: Pet | null, tasks: Task[], now: number): PlannedNotification[] {
  if (!pet || pet.diedAt !== undefined) return [];
  const r = rng(pet.seed ^ Math.floor(now / HOUR));
  const horizon = now + PLAN_HORIZON;
  const out: PlannedNotification[] = [];
  const current = healthAt(pet, tasks, now);

  const stages: [number, string[], string][] = [
    [THRESHOLDS.smutne, SAD, '😢'],
    [THRESHOLDS.chore, SICK, '🤒'],
    [THRESHOLDS.kriticke, CRITICAL, '⚠️'],
    [0, DEAD, '👻'],
  ];
  for (const [level, msgs, icon] of stages) {
    if (current <= level) continue;
    const t = timeWhenHealthDrops(pet, tasks, level, now, horizon);
    if (t === undefined) continue;
    // V noci (23–8) sa aj tieto správy presunú na ráno.
    out.push({ at: shiftOutOfQuietHours(t), title: `${icon} ${pet.name}`, body: fill(pick(r, msgs), pet) });
  }

  for (const task of tasks) {
    if (task.doneAt !== undefined) continue;
    const items: [number, string[]][] = [
      [task.due - HOUR, BEFORE],
      [task.due, AT_DUE],
      [task.due + 3 * HOUR, LATE_3H],
      [task.due + DAY, LATE_1D],
    ];
    for (const [at, msgs] of items) {
      if (at <= now || at > horizon) continue;
      out.push({ at: shiftOutOfQuietHours(at), title: pet.name, body: fill(pick(r, msgs), pet, task) });
    }
  }

  return out.sort((a, b) => a.at - b.at).slice(0, MAX_NOTIFICATIONS);
}
