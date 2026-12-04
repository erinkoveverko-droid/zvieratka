// Fáza 4: plán notifikácií per jašterica na 7 dní dopredu. Nočný kľud podľa Erikovho rozvrhu spánku.
// Texty: suchý, pasívne vtipný tón („unavený kamarát“), každá jašterica hovorí za seba.
import type { DataV2, Uloha } from '../model';
import { jeAktivna } from '../model';
import { DEN, HOD, PRAHY, kedyKlesne, teplotaAt, vPauze } from './teplota';
import { koniecNoci } from './dennoc';
import { pick, rng } from './random';

export type Notifikacia = { at: number; title: string; body: string; ulohaId?: string };

export const HORIZONT = 7 * DEN;
export const MAX_NOTIFIKACII = 40;

/** Notifikácia v noci sa presunie na čas vstávania (+10 min, nech sa stihneš zobudiť). */
export function mimoNoci(t: number, d: DataV2): number {
  const koniec = koniecNoci(t, d.rozvrh);
  return koniec === null ? t : koniec + 10 * 60000;
}

const T = {
  chladna: [
    '{n} chladne. Nič dramatické, len si všimla, že „{u}“ stojí.',
    '{n} si obliekla svetrík. Teda, keby mala ruky. „{u}“ by pomohlo viac.',
    '{n}: „Je tu trochu zima. Hovorím len tak.“',
  ],
  studena: [
    '{n} je studená a sivne. „{u}“ by ju zohrialo. Ty vieš.',
    '{n} sa hýbe ako v pondelok ráno. Pomohli by 2 minúty na „{u}“.',
    '{n} ti posiela pozdrav. Pomaly. Veľmi pomaly.',
  ],
  kriticka: [
    '{n} je takmer studená ako kameň. Toto je tá chvíľa, keď začneš „{u}“.',
    '{n} už nežmurká. Šetrí energiu. Na teba.',
  ],
  smrt: ['{n} vychladla. Leží v teráriu a čaká, kým ju pochováš.'],
  predTerminom: [
    '{n}: o hodinu „{u}“. Len aby si vedel, že viem.',
    '{n} pozerá na hodiny. O hodinu „{u}“.',
  ],
  termin: [
    '{n}: {k}„{u}“. Stačia 2 minúty, potom môžeš prestať.',
    '{n} sa postavila na zadné. {k}„{u}“ je teraz.',
  ],
  po3h: [
    '{n} stále čaká na „{u}“. Tri hodiny. Nie že by počítala.',
    '{n}: „{u}“? Haló?',
  ],
  poDni: [
    '{n} chladne kvôli „{u}“. Je to už deň.',
    '{n} si zapísala do denníka: „{u}“, deň meškania. Denník nemá, ale aj tak.',
  ],
  vajicko: [
    'Vajíčko „{u}“ leží. Vyliahne sa pri prvom ▶ Začínam. {k}',
    'Vo vajíčku „{u}“ niečo klope. Asi chce von. Termín je teraz.',
  ],
};

function vypln(tpl: string, meno: string, u: Uloha, co = u.nazov) {
  return tpl.replace('{n}', meno).replace('{u}', co).replace('{k}', u.ked ? `Keď ${u.ked} → ` : '').trim();
}

/** Celý plán z aktuálneho stavu. Pri každej zmene sa všetko zruší a naplánuje znova. */
export function planNotifikacii(d: DataV2, now: number): Notifikacia[] {
  const horizont = now + HORIZONT;
  const out: Notifikacia[] = [];
  for (const u of d.ulohy) {
    if (!jeAktivna(u)) continue;
    const j = u.jasterica;
    const r = rng(j.seed ^ Math.floor(now / HOD));
    const meno = j.meno;
    const vajicko = j.vylahnuta === undefined;

    if (!vajicko) {
      const teraz = teplotaAt(u, d.pauzy, now);
      const stupne: [number, string[]][] = [
        [PRAHY.chladna, T.chladna], [PRAHY.studena, T.studena], [PRAHY.kriticka, T.kriticka], [0, T.smrt],
      ];
      for (const [uroven, texty] of stupne) {
        if (teraz <= uroven) continue;
        const kedy = kedyKlesne(u, d.pauzy, uroven, now, horizont);
        if (kedy === undefined) continue;
        out.push({ at: mimoNoci(kedy, d), title: meno, body: vypln(pick(r, texty), meno, u), ulohaId: u.id });
      }
    }

    const terminy: { t: number; co: string }[] = [];
    if (u.typ === 'jednorazova' && u.termin !== undefined) terminy.push({ t: u.termin, co: u.nazov });
    for (const p of u.podulohy) if (p.termin !== undefined && p.hotovo === undefined) terminy.push({ t: p.termin, co: p.co });
    for (const { t, co } of terminy) {
      const body: [number, string[]][] = vajicko
        ? [[t, T.vajicko], [t + DEN, T.vajicko]]
        : [[t - HOD, T.predTerminom], [t, T.termin], [t + 3 * HOD, T.po3h], [t + DEN, T.poDni]];
      for (const [at, texty] of body) {
        if (at <= now || at > horizont || vPauze(d.pauzy, at)) continue;
        out.push({ at: mimoNoci(at, d), title: vajicko ? '🥚 Vajíčko' : meno, body: vypln(pick(r, texty), meno, u, co), ulohaId: u.id });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at).slice(0, MAX_NOTIFIKACII);
}
