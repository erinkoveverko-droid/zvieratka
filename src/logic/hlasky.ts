// Fáza 4: čo jašterica hovorí na karte. Suchý humor, mení sa každých 10 min.
import type { Uloha } from '../model';
import { PRAHY, zmeskane } from './teplota';
import { pick, rng } from './random';

export function hlaska(u: Uloha, teplota: number, noc: boolean, pauza: boolean, now: number): string {
  const r = rng(u.jasterica.seed ^ Math.floor(now / 600_000));
  if (u.jasterica.vylahnuta === undefined) {
    return pick(r, [
      'Vajíčko. Vyliahne sa, keď ťukneš ▶ Začínam. Nie skôr, nie neskôr.',
      'Niečo vnútri čaká. Ty tiež. Zaujímavé, kto vydrží dlhšie.',
      'Vajíčka nechladnú. Ale ani sa samé nevyliahnu.',
    ]);
  }
  if (noc) return pick(r, ['Zzz.', 'Spím. Ty by si mal tiež.', 'Zzz… snívam o splnených termínoch. Nočná mora.']);
  if (pauza) return pick(r, ['Voľno. Ležím na kameni a nič. Super.', 'Odpustené. Neprejem si, že by sa to opakovalo. Ale bez limitu.']);
  const mesk = zmeskane(u, now);
  if (teplota < PRAHY.kriticka) return pick(r, ['Už necítim chvost. Asi je tam. Dúfam.', 'Dve minúty. Viac nechcem. Prosím.']);
  if (teplota < PRAHY.studena) return pick(r, [`Je mi zima. „${u.nazov}“ by ma zohrialo.`, 'Sivniem. Vraj mi to pristane. Nepristane.']);
  if (mesk > 0) return pick(r, [`„${u.nazov}“ mešká. Nehovorím nič. Len sa pozerám.`, 'Termín bol. Ja som tu stále. Zatiaľ.']);
  if (teplota < PRAHY.chladna) return pick(r, ['Trochu chladno. Nie je to výčitka. Ešte.', 'Lampa by nebola zlá.']);
  if (teplota > 0.8) return pick(r, ['Teplo. Takto by to mohlo ostať.', 'Žiarim. Vitráž sa nehanbí.', 'Dnes nemám čo vyčítať. Zvláštny pocit.']);
  return pick(r, ['Ležím. Pozorujem. Normálny deň.', `Ďalšie na rade: „${u.nazov}“. Hovorím len tak.`, 'Som v pohode. Zatiaľ.']);
}
