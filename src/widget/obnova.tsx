// Fáza 9: kedy sa widget prekreslí.
// 1) appka po každej zmene dát (commit) a pri odchode do pozadia, 2) Android sám raz za hodinu (updatePeriodMillis).
// Na pozadí sa nič nespúšťa okrem tejto krátkej úlohy; žiadne časovače, žiadna služba.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestWidgetUpdate, requestPinWidget, type WidgetTaskHandlerProps } from 'react-native-android-widget';
import type { DataV2 } from '../model';
import { KLUC_V2 } from '../storage';
import { doplnV2, jeV2 } from '../logic/migracia';
import { tik } from '../logic/ulohy';
import { riadkovPreVysku, stavWidgetu } from '../logic/widget';
import { MENO_WIDGETU, TerariumWidget } from './TerariumWidget';

const jeAndroid = Platform.OS === 'android';

function nakresli(d: DataV2 | null, now: number, sirka: number, vyska: number) {
  const data = d ? tik(d, now, () => 0) : null;
  const stav = data
    ? stavWidgetu(data, now, riadkovPreVysku(vyska))
    : { riadky: [], navyse: 0, hlaska: 'Otvor appku, nech sa terárium prebudí.', cas: '', prazdne: true };
  return <TerariumWidget stav={stav} sirka={sirka} />;
}

/** Widget si dáta len číta (nikdy nezapisuje, nemigruje) — zapisuje iba appka. */
async function nacitajPreWidget(): Promise<DataV2 | null> {
  try {
    const raw = await AsyncStorage.getItem(KLUC_V2);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return jeV2(d) ? doplnV2(d) : null;
  } catch {
    return null;
  }
}

/** Android volá pri pridaní, zmene veľkosti, periodickej obnove a ťuknutí. */
export async function widgetTaskHandler(p: WidgetTaskHandlerProps) {
  if (p.widgetAction === 'WIDGET_DELETED') return;
  const d = await nacitajPreWidget();
  p.renderWidget(nakresli(d, Date.now(), p.widgetInfo.width, p.widgetInfo.height));
}

let caka: ReturnType<typeof setTimeout> | null = null;
let posledne: DataV2 | null = null;

/** Po zmene dát v appke. Viac zmien za sebou = jedno prekreslenie (o 1,5 s). */
export function obnovWidget(d: DataV2, hned = false) {
  if (!jeAndroid) return;
  posledne = d;
  if (caka) clearTimeout(caka);
  const run = () => {
    caka = null;
    const data = posledne;
    requestWidgetUpdate({
      widgetName: MENO_WIDGETU,
      renderWidget: (info) => nakresli(data, Date.now(), info.width, info.height),
    }).catch(() => {});
  };
  if (hned) run();
  else caka = setTimeout(run, 1500);
}

/** Nastavenia → „Pridať na plochu“. false = launcher pripínanie nevie (treba podržať plochu → Widgety). */
export async function pridajNaPlochu(): Promise<boolean> {
  if (!jeAndroid) return false;
  try {
    return await requestPinWidget({ widgetName: MENO_WIDGETU });
  } catch {
    return false;
  }
}
