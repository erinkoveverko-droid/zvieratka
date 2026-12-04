import type { Pet, Task } from '../types';
import type { Mood } from './health';
import { pick, rng } from './random';

/** Čo zviera práve hovorí v bubline. */
export function speech(pet: Pet, tasks: Task[], mood: Mood, sleeping: boolean, now: number): string {
  const r = rng(pet.seed ^ Math.floor(now / 600_000)); // mení sa každých 10 min
  const open = tasks.filter((t) => t.doneAt === undefined).sort((a, b) => a.due - b.due);
  const overdue = open.filter((t) => t.due < now);
  const next = open[0];

  if (mood === 'duch') return '…';
  if (sleeping) return pick(r, ['Zzz…', 'Spím. Ty by si mal tiež.', 'Zzz… snívam o splnených úlohách…']);
  if (open.length === 0) {
    return pick(r, [
      'Nemáš žiadne úlohy. Čo zajtra spravíme?',
      'Prázdny zoznam = hladné bruško. Pridaj niečo!',
      'Nudím sa… daj mi nejakú úlohu.',
    ]);
  }
  if (overdue.length > 0) {
    const t = overdue[0];
    if (mood === 'chore') return pick(r, [`Je mi zle… „${t.what}“, prosím…`, `Stačí 2 minúty na „${t.what}“ a bude mi lepšie.`]);
    return pick(r, [`Hej… „${t.what}“ už meškáš.`, `Nezabudol si na „${t.what}“?`, `Klikni Začínam pri „${t.what}“. Len 2 minúty!`]);
  }
  if (mood === 'chore') return 'Necítim sa dobre… sprav niečo z môjho zoznamu.';
  if (mood === 'smutne') return pick(r, ['Trochu mi chýbaš.', `Čo keby sme začali „${next.what}“?`]);
  return pick(r, [
    `Ďalšie na rade: „${next.what}“. Zvládneme to!`,
    'Som spokojné! Len tak ďalej.',
    `Teším sa na „${next.what}“!`,
    'Si najlepší parťák.',
  ]);
}
