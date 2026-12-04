// Fáza 6: pamäť terária — epitafy na náhrobkoch a „najväčší úspech“ na trofeji. Čisté funkcie.
import type { Hrob, Trofej, Uloha, UdalostV2 } from '../model';
import { dominantne, makeGenom, type Crta } from '../creature/genome';
import { rng } from './random';
import { stupne } from './teplota';

const DEN = 86_400_000;
const HOD = 3_600_000;

const EPITAFY: Record<Crta, string[]> = {
  lenivost: ['Odpočíva. Konečne bez výčitiek.', 'Celý život trénovala na toto ležanie.'],
  zvedavost: ['Vždy chcela vedieť, čo je ďalej. Teraz vie.', 'Okukovala všetko. Okrem kalendára.'],
  odvaha: ['Nebála sa ničoho. Ani tvojho termínu.', 'Statočne čakala. Dlho.'],
  spolocenskost: ['Mala rada spoločnosť. Hlavne tvoju pri práci.', 'Pozdravuje ostatných. Teda, pozdravovala.'],
  zravost: ['Cvrčky si pamätá. Tie, čo nedostala.', 'Hladná po úspechu. Aj po cvrčkoch.'],
  nervozita: ['Konečne pokojná.', 'Celý život sa bála, že to nestihneš. Mala pravdu.'],
  marnivost: ['Bola krásna. Sklo ostalo, teplo nie.', 'Vraj jej to v sivej pristane. Nepristane.'],
  tvrdohlavost: ['Čakala do poslednej chvíle. Ty nie.', 'Nevzdala sa. Úloha jej to neoplatila.'],
};

/** Krátky epitaf podľa povahy jašterice (vždy rovnaký pre ten istý hrob). */
export function epitaf(h: Pick<Hrob, 'seed' | 'id'>): string {
  const g = makeGenom(h.seed);
  const crta = dominantne(g.osobnost, 1)[0] ?? 'lenivost';
  const moznosti = EPITAFY[crta];
  let hash = 0;
  for (const ch of h.id) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return moznosti[Math.floor(rng(hash ^ h.seed)() * moznosti.length)];
}

/** Ako dlho žila (od vyliahnutia po smrť / odchod) slovami. */
export function dlzkaZivota(od: number, kym: number): string {
  const d = Math.floor((kym - od) / DEN);
  if (d >= 1) return `${d} ${d === 1 ? 'deň' : d < 5 ? 'dni' : 'dní'}`;
  const h = Math.max(1, Math.round((kym - od) / HOD));
  return `${h} h`;
}

/**
 * Najväčší úspech pre trofej (jedna veta). Poradie: náskok pred termínom, rýchlosť,
 * najviac podúloh za deň, počet podúloh, teplota pri odchode.
 */
export function najvacsiUspech(u: Uloha, log: UdalostV2[], now: number): string {
  const j = u.jasterica;
  const narodena = j.vylahnuta ?? now;
  if (u.typ === 'jednorazova') {
    if (u.termin !== undefined) {
      const nask = u.termin - now;
      if (nask >= DEN) {
        const d = Math.floor(nask / DEN);
        return `Hotovo ${d} ${d === 1 ? 'deň' : d < 5 ? 'dni' : 'dní'} pred termínom`;
      }
      if (nask >= HOD) return `Hotovo ${Math.floor(nask / HOD)} h pred termínom`;
      if (nask >= 0) return 'Hotovo tesne pred termínom. Adrenalín sa počíta.';
      return 'Hotovo po termíne. Ale hotovo.';
    }
    if (now - u.vytvorena < DEN) return 'Od vajíčka po slobodu za jeden deň';
    return `Odišla pri ${stupne(j.teplota)} °C`;
  }
  // oblasť
  const pod = log.filter((e) => e.typ === 'poduloha' && e.ulohaId === u.id);
  const poDnoch = new Map<string, number>();
  for (const e of pod) {
    const d = new Date(e.at);
    const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    poDnoch.set(k, (poDnoch.get(k) ?? 0) + 1);
  }
  const najviac = Math.max(0, ...poDnoch.values());
  if (najviac >= 3) return `${najviac} podúlohy za jeden deň`;
  const hotovych = u.podulohy.filter((p) => p.hotovo !== undefined).length;
  const nacas = pod.filter((e) => e.nacas).length;
  if (hotovych >= 2 && nacas === pod.length && pod.length > 0) return `${hotovych} podúloh, všetky načas`;
  if (hotovych > 0) return `${hotovych} ${hotovych === 1 ? 'podúloha' : hotovych < 5 ? 'podúlohy' : 'podúloh'} za ${dlzkaZivota(narodena, now)}`;
  const sedeni = log.filter((e) => e.typ === 'hotovo' && e.ulohaId === u.id).length;
  if (sedeni > 0) return `${sedeni} ${sedeni === 1 ? 'sedenie' : sedeni < 5 ? 'sedenia' : 'sedení'}`;
  return 'Vydržala. To je tiež výkon.';
}

/** Úspech staršej trofeje (bez uloženého textu). */
export function uspechTrofeje(t: Trofej): string {
  if (t.uspech) return t.uspech;
  if (t.hotovychPoduloh > 0) return `${t.hotovychPoduloh} ${t.hotovychPoduloh === 1 ? 'podúloha' : t.hotovychPoduloh < 5 ? 'podúlohy' : 'podúloh'}`;
  return 'Úloha splnená';
}

const fmt = (t: number) => new Date(t).toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric' });
/** „4. 12. 2026 – 9. 12. 2026“ (rovnaký deň = jeden dátum) */
export function obdobie(od: number, kym: number): string {
  const a = fmt(od), b = fmt(kym);
  return a === b ? a : `${a} – ${b}`;
}
