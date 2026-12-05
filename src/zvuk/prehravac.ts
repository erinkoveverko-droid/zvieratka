// Fáza 8: prehrávanie predpripravených zvukov (expo-audio). Jedno miesto pre celú appku: `zahraj('sklo')`.
// Prehráva sa len pri otvorenej appke (zvuky spúšťa slučka terária / ťuknutia), bez služby na pozadí.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { HLASITOST, PREDVOLENE_ZVUKY, makeStrazca, type NastavenieZvukov, type Zvuk } from '../logic/zvuky';

export const KLUC_ZVUKY = 'zvieratka:zvuky';

const ZDROJE = {
  cvrlik1: require('../../assets/sounds/cvrlik1.wav'),
  cvrlik2: require('../../assets/sounds/cvrlik2.wav'),
  suchot: require('../../assets/sounds/suchot.wav'),
  jazyk: require('../../assets/sounds/jazyk.wav'),
  lampa: require('../../assets/sounds/lampa.wav'),
  sklo: require('../../assets/sounds/sklo.wav'),
  liahnutie: require('../../assets/sounds/liahnutie.wav'),
  trofej: require('../../assets/sounds/trofej.wav'),
} as const;
type Subor = keyof typeof ZDROJE;

let nastavenie: NastavenieZvukov = PREDVOLENE_ZVUKY;
const strazca = makeStrazca();
const hraci = new Map<Subor, AudioPlayer>();
let rezim = false;
let striedaj = 0;

/** 🧪 záznam prehratých zvukov pre Playwright (scripts/zvuky-snimky.cjs). */
const log: string[] = ((globalThis as { __zvuky?: string[] }).__zvuky ??= []);

function hrac(s: Subor) {
  let p = hraci.get(s);
  if (!p) {
    if (!rezim) {
      rezim = true;
      // mixuj s hudbou z iných appiek, nič nezastavuj; tichý režim telefónu rešpektuj
      setAudioModeAsync({ interruptionMode: 'mixWithOthers', playsInSilentMode: false, shouldPlayInBackground: false }).catch(() => {});
    }
    p = createAudioPlayer(ZDROJE[s]);
    hraci.set(s, p);
  }
  return p;
}

export function zahraj(z: Zvuk, sila = 1) {
  if (!strazca(nastavenie, z, Date.now())) return;
  const s: Subor = z === 'cvrlik' ? ((striedaj++ % 2) ? 'cvrlik2' : 'cvrlik1') : z;
  log.push(z);
  if (log.length > 200) log.splice(0, 100);
  try {
    const p = hrac(s);
    p.volume = Math.max(0, Math.min(1, HLASITOST[z] * sila));
    p.seekTo(0).catch(() => {});
    p.play();
  } catch { /* zvuk nie je dôležitejší než appka */ }
}

/** Vypnutie uvoľní prehrávače (žiadna pamäť ani audio relácia, keď je ticho). */
export function nastavZvuky(n: NastavenieZvukov) {
  nastavenie = n;
  if (!n.zapnute) {
    for (const p of hraci.values()) { try { p.remove(); } catch { /* nič */ } }
    hraci.clear();
  }
}

export async function nacitajZvuky(): Promise<NastavenieZvukov> {
  try {
    const t = await AsyncStorage.getItem(KLUC_ZVUKY);
    const n = t ? { ...PREDVOLENE_ZVUKY, ...JSON.parse(t) } : PREDVOLENE_ZVUKY;
    nastavZvuky(n);
    return n;
  } catch { return nastavenie; }
}

export async function ulozZvuky(n: NastavenieZvukov) {
  nastavZvuky(n);
  try { await AsyncStorage.setItem(KLUC_ZVUKY, JSON.stringify(n)); } catch { /* nevadí */ }
}
