// Fáza 7: počasie zo siete (Open-Meteo, bez kľúča). Uloží sa zvlášť od dát úloh; chyba siete = ticho, terárium bez nálady.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PREDVOLENE_POCASIE, parsujMiesto, parsujPocasie, trebaObnovit, urlHladania, urlPocasia, type Miesto, type NastaveniePocasia } from './logic/pocasie';

export const KLUC_POCASIE = 'zvieratka:pocasie';

export async function nacitajPocasie(): Promise<NastaveniePocasia> {
  try {
    const t = await AsyncStorage.getItem(KLUC_POCASIE);
    return t ? { ...PREDVOLENE_POCASIE, ...JSON.parse(t) } : PREDVOLENE_POCASIE;
  } catch { return PREDVOLENE_POCASIE; }
}
export async function ulozPocasie(n: NastaveniePocasia) {
  try { await AsyncStorage.setItem(KLUC_POCASIE, JSON.stringify(n)); } catch { /* nevadí */ }
}

async function json(url: string): Promise<unknown> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(url, { signal: ac.signal });
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { clearTimeout(t); }
}

/** Obnoví, ak je posledné staršie ako 30 min. Vráti nové nastavenie (alebo to isté). */
export async function obnovPocasie(n: NastaveniePocasia, now = Date.now(), vynut = false): Promise<NastaveniePocasia> {
  if (!n.zapnute || (!vynut && !trebaObnovit(n.posledne, now))) return n;
  const p = parsujPocasie(await json(urlPocasia(n.miesto)), now);
  if (!p) return n;
  const nove = { ...n, posledne: p };
  await ulozPocasie(nove);
  return nove;
}

export async function najdiMiesto(nazov: string): Promise<Miesto | null> {
  if (nazov.trim().length < 2) return null;
  return parsujMiesto(await json(urlHladania(nazov)));
}
