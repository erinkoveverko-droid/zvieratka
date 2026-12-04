// Fáza 4: úložisko v2. v1 kľúč sa NIKDY nemaže ani neprepisuje (je to záloha).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PRAZDNE, type DataV2 } from './model';
import { doplnV2, jeV2, migrujV1 } from './logic/migracia';

export const KLUC_V1 = 'zvieratka:v1';
export const KLUC_V2 = 'zvieratka:v2';
export const KLUC_ZALOHA_V1 = 'zvieratka:v1:zaloha';

type Ulozisko = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

/**
 * Načíta v2. Ak v2 nie je, zmigruje v1 (a uloží zálohu v1 do samostatného kľúča).
 * Pokazený v2 sa neprepíše naslepo: odloží sa pod `zvieratka:v2:pokazene:<čas>`.
 */
export async function nacitaj(now = Date.now(), ul: Ulozisko = AsyncStorage): Promise<{ data: DataV2; migrovane: boolean }> {
  const raw2 = await ul.getItem(KLUC_V2).catch(() => null);
  if (raw2) {
    try {
      const d = JSON.parse(raw2);
      if (jeV2(d)) return { data: doplnV2(d), migrovane: false };
    } catch { /* nižšie */ }
    await ul.setItem(`${KLUC_V2}:pokazene:${now}`, raw2).catch(() => {});
  }
  const raw1 = await ul.getItem(KLUC_V1).catch(() => null);
  if (raw1) {
    try {
      const data = migrujV1(raw1, now);
      await ul.setItem(KLUC_ZALOHA_V1, raw1);
      await ul.setItem(KLUC_V2, JSON.stringify(data));
      return { data, migrovane: true };
    } catch { /* v1 nečitateľné: ostáva v kľúči, začne sa načisto */ }
  }
  return { data: PRAZDNE, migrovane: false };
}

export async function uloz(data: DataV2, ul: Ulozisko = AsyncStorage) {
  try {
    await ul.setItem(KLUC_V2, JSON.stringify(data));
  } catch {
    // Uloženie zlyhalo — appka beží ďalej, skúsi to pri ďalšej zmene.
  }
}
