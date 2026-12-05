// Fáza 4: appka v2 — terárium (hlavná), úlohy, nastavenia. Dáta v2 (`src/model.ts`), migrácia z v1 pri prvom štarte.
import { F } from './src/art/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SvgXml } from 'react-native-svg';
import { ikonaTabu, type IkonaTabu } from './src/art/ikony';
import * as Haptics from 'expo-haptics';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { PRAZDNE, jeAktivna, naRozlucke, type DataV2, type Hrob, type Uloha } from './src/model';
import { nacitaj, uloz } from './src/storage';
import { rescheduleNotifications, setupNotifications } from './src/notifications';
import {
  hotovo, napisList, nastavRozvrh, pochovaj, pridajPodulohu, pridajUlohu, tik, ukonciPauzu, uprac, vstalSom, zacni, zacniPauzu,
  zmazPodulohu, zrus,
  zjedla, odisla,
} from './src/logic/ulohy';
import { teplotaAt, vekAt } from './src/logic/teplota';
import { dnesneVstavanie } from './src/logic/dennoc';
import TerariumHost from './src/terarium/TerariumHost';
import { obnovWidget } from './src/widget/obnova';
import { nacitajZvuky, ulozZvuky, zahraj } from './src/zvuk/prehravac';
import { PREDVOLENE_ZVUKY, type NastavenieZvukov } from './src/logic/zvuky';
import { nacitajPocasie, obnovPocasie, ulozPocasie } from './src/pocasie';
import { PREDVOLENE_POCASIE, platne, type NastaveniePocasia } from './src/logic/pocasie';
import type { Obyvatel } from './src/terarium/TerariumScreen';
import GaleriaHost from './src/galeria/GaleriaHost';
import VitrinaHost from './src/vitrina/VitrinaHost';
import { UlohyScreen } from './src/ulohy/UlohyScreen';
import { UlohaForm } from './src/ulohy/UlohaForm';
import { KartaJasterice, type AkcieKarty } from './src/ulohy/KartaJasterice';
import { Zacinam, type CoBezi } from './src/ulohy/Zacinam';
import { NastaveniaScreen } from './src/nastavenia/NastaveniaScreen';
import { Tlacidlo, UI, st } from './src/ulohy/spolocne';

type Tab = 'terarium' | 'ulohy' | 'vitrina' | 'nastavenia' | 'galeria';
const HOD = 3_600_000;

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

const haptika = (typ: 'ok' | 'tuk') => {
  try {
    if (typ === 'ok') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch { /* web */ }
};

/** Ráno: ukáž „Vstal som“ od 3 h pred do 5 h po plánovanom vstávaní, kým ho dnes neťukneš. */
function ukazVstal(d: DataV2, now: number) {
  const plan = dnesneVstavanie(now, d.rozvrh);
  const polnoc = new Date(now); polnoc.setHours(0, 0, 0, 0);
  const dnes = d.vstal.some((t) => t >= polnoc.getTime());
  return !dnes && now >= plan - 3 * HOD && now <= plan + 5 * HOD;
}

function Main() {
  const [data, setData] = useState<DataV2 | null>(null);
  const [now, setNow] = useState(Date.now());
  // Fáza 7: počasie (Open-Meteo), obnova max raz za 30 min, len pri otvorenej appke
  const [pocasieN, setPocasieN] = useState<NastaveniePocasia>(PREDVOLENE_POCASIE);
  const pocasieRef = useRef(pocasieN);
  pocasieRef.current = pocasieN;
  useEffect(() => {
    let zive = true;
    const obnov = async (n?: NastaveniePocasia) => {
      const nove = await obnovPocasie(n ?? pocasieRef.current);
      if (zive && nove !== pocasieRef.current) setPocasieN(nove);
    };
    nacitajPocasie().then((n) => { if (zive) { setPocasieN(n); obnov(n); } });
    const id = setInterval(() => AppState.currentState === 'active' && obnov(), 5 * 60_000);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && obnov());
    return () => { zive = false; clearInterval(id); sub.remove(); };
  }, []);
  const [zvukyN, setZvukyN] = useState<NastavenieZvukov>(PREDVOLENE_ZVUKY);
  useEffect(() => { nacitajZvuky().then(setZvukyN); }, []);
  const zmenZvuky = useCallback((n: NastavenieZvukov) => { setZvukyN(n); ulozZvuky(n); }, []);
  const zmenPocasie = useCallback(async (n: NastaveniePocasia) => {
    setPocasieN(n);
    await ulozPocasie(n);
    const nove = await obnovPocasie(n, Date.now(), true);
    if (nove !== n) setPocasieN(nove);
  }, []);
  const [tab, setTab] = useState<Tab>('terarium');
  // Fáza 10: písma celej appky (Fraunces na nadpisy a mená, Atkinson Hyperlegible na text). Chyba načítania → systémové písmo.
  const [pismaOk, pismaChyba] = useFonts({
    [F.nadpis]: require('./assets/fonts/Fraunces_600SemiBold.ttf'),
    [F.kurziva]: require('./assets/fonts/Fraunces_400Regular_Italic.ttf'),
    [F.text]: require('./assets/fonts/AtkinsonHyperlegible_400Regular.ttf'),
    [F.tucne]: require('./assets/fonts/AtkinsonHyperlegible_700Bold.ttf'),
  });
  const [form, setForm] = useState(false);
  const [karta, setKarta] = useState<{ ulohaId?: string; hrobId?: string } | null>(null);
  const [beh, setBeh] = useState<CoBezi | null>(null);
  const [sprava, setSprava] = useState<string | null>(null);
  const dataRef = useRef<DataV2 | null>(null);

  /** Jediné miesto, kde sa mení stav: uloží a preplánuje notifikácie. */
  const commit = useCallback((next: DataV2) => {
    dataRef.current = next;
    setData(next);
    uloz(next);
    rescheduleNotifications(next, Date.now());
    obnovWidget(next);
  }, []);

  const refresh = useCallback(() => {
    const t = Date.now();
    setNow(t);
    if (dataRef.current) {
      const next = tik(dataRef.current, t);
      if (next !== dataRef.current) commit(next);
    }
  }, [commit]);

  useEffect(() => {
    (async () => {
      const t = Date.now();
      const { data: d, migrovane } = await nacitaj(t);
      commit(uprac(tik(d, t), t));
      if (migrovane) setSprava('Dáta z v1 som preniesol. Nezačaté úlohy sú vajíčka, začaté už majú jaštericu. Záloha v1 ostala.');
      setupNotifications();
    })();
    const id = setInterval(refresh, 30_000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
      else if (s === 'background' && dataRef.current) obnovWidget(dataRef.current, true);
    });
    return () => { clearInterval(id); sub.remove(); };
  }, [commit, refresh]);

  const act = useCallback((fn: (d: DataV2, t: number) => DataV2) => {
    const t = Date.now();
    setNow(t);
    commit(fn(dataRef.current ?? PRAZDNE, t));
  }, [commit]);

  // Obyvatelia terária: mení sa len pri zmene stavu alebo teploty o krok 0,05 (inak sa terárium neprekresľuje).
  const kluc = data
    ? [
        ...data.ulohy.filter((u) => jeAktivna(u) || naRozlucke(u, now)).map((u) =>
          `${u.id}:${u.jasterica.seed}:${u.jasterica.vylahnuta ? 'z' : 'v'}:${u.jasterica.cvrcky ?? 0}:${u.hotovo ? 'h' : ''}:${Math.round(teplotaAt(u, data.pauzy, now) * 20)}:${Math.round(vekAt(u, data.pauzy, now) * 20)}`),
        ...data.hroby.filter((h) => h.pochovana === undefined).map((h) => `h${h.id}`),
      ].join('|')
    : '';
  const obyvatelia = useMemo<Obyvatel[]>(() => {
    if (!data) return [];
    const o: Obyvatel[] = data.ulohy.filter((u) => jeAktivna(u) || naRozlucke(u, now)).map((u) => ({
      kluc: u.id, seed: u.jasterica.seed, stav: u.jasterica.vylahnuta === undefined ? 'vajicko' : 'zive',
      teplota: jeAktivna(u) ? teplotaAt(u, data.pauzy, now) : u.jasterica.teplota,
      vek: jeAktivna(u) ? vekAt(u, data.pauzy, now) : u.jasterica.vek,
      cvrcky: u.jasterica.cvrcky ?? 0,
      odchadza: !jeAktivna(u) && !u.jasterica.cvrcky,
    }));
    for (const h of data.hroby) if (h.pochovana === undefined) o.push({ kluc: `hrob:${h.id}`, seed: h.seed, stav: 'mrtve', teplota: 0, vek: 1, cvrcky: 0 });
    return o;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kluc]);

  if (!data || (!pismaOk && !pismaChyba)) {
    return (
      <View style={[s.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={UI.akcent} />
      </View>
    );
  }

  const zacniBeh = (u: Uloha, podId?: string) => {
    haptika('tuk');
    const liahnutie = u.jasterica.vylahnuta === undefined;
    act((d, t) => zacni(d, u.id, podId, t));
    if (liahnutie) zahraj('liahnutie');
    const co = podId ? u.podulohy.find((p) => p.id === podId)?.co ?? u.nazov : u.nazov;
    setBeh({ ulohaId: u.id, podId, co, meno: u.jasterica.meno, liahnutie });
  };
  const akcie: AkcieKarty = {
    onZacni: zacniBeh,
    onHotovo: (u, podId) => {
      haptika('ok');
      act((d, t) => hotovo(d, u.id, podId, t));
      if (u.typ === 'jednorazova' && !podId) zahraj('trofej');
      if (u.typ === 'jednorazova' && !podId) setSprava(`${u.jasterica.meno} si dá rozlúčkové cvrčky a odíde na slobodu. Jej trofej už visí vo Vitríne.`);
      else setSprava(podId ? 'Do terária pribudli cvrčky. Niekto ich zje. Dúfajme, že ten správny.' : 'Cvrček za snahu je v teráriu.');
    },
    onZrus: (u) => act((d, t) => zrus(d, u.id, t)),
    onPridajPod: (u, co, termin) => act((d, t) => pridajPodulohu(d, u.id, co, termin, t)),
    onZmazPod: (u, podId) => act((d, t) => zmazPodulohu(d, u.id, podId, t)),
    onPochovaj: (h: Hrob) => act((d, t) => pochovaj(d, h.id, t)),
  };
  const uloha = karta?.ulohaId ? data.ulohy.find((u) => u.id === karta.ulohaId && jeAktivna(u)) ?? null : null;
  const hrob = karta?.hrobId ? data.hroby.find((h) => h.id === karta.hrobId) ?? null : null;
  const aktivnych = data.ulohy.filter(jeAktivna).length;
  const posledneVstal = data.vstal.length ? data.vstal[data.vstal.length - 1] : null;

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <View style={{ flex: 1 }}>
        {tab === 'terarium' ? (
          <View style={{ flex: 1 }}>
            <TerariumHost
              obyvatelia={obyvatelia}
              rozvrh={data.rozvrh}
              vstalO={posledneVstal}
              pocasie={pocasieN.zapnute ? platne(pocasieN.posledne, now) : null}
              onZjedla={(k) => act((d) => zjedla(d, k))}
              onOdisla={(k) => act((d, t) => odisla(d, k, t))}
              onTuk={(k) => setKarta(k.startsWith('hrob:') ? { hrobId: k.slice(5) } : { ulohaId: k })}
              onPochovaj={(k) => {
                if (!k.startsWith('hrob:')) return;
                haptika('ok');
                const h = dataRef.current?.hroby.find((x) => x.id === k.slice(5));
                act((d, t) => pochovaj(d, k.slice(5), t));
                setSprava(`${h?.meno ?? 'Jašterica'} je pochovaná. Náhrobok je vo Vitríne, v Cintoríne.`);
              }}
            />
            <View style={s.prekryv} pointerEvents="box-none">
              {ukazVstal(data, now) && (
                <Tlacidlo text="☀ Vstal som" onPress={() => { act((d, t) => vstalSom(d, t)); setSprava('Zaznamenané. Jašterice sa tvária, že boli hore dávno.'); }} style={{ alignSelf: 'center' }} />
              )}
              {aktivnych === 0 && (
                <View style={[s.prazdne]}>
                  <Text style={[st.text, { textAlign: 'center' }]}>Prázdne terárium. Jašterice sa rodia z úloh.</Text>
                  <Tlacidlo text="+ Nová úloha (vajíčko)" onPress={() => setForm(true)} style={{ marginTop: 10 }} />
                </View>
              )}
            </View>
          </View>
        ) : tab === 'ulohy' ? (
          <UlohyScreen data={data} now={now} onNova={() => setForm(true)} onOtvor={(u) => setKarta({ ulohaId: u.id })} onZacni={(u) => zacniBeh(u)} />
        ) : tab === 'vitrina' ? (
          <VitrinaHost data={data} now={now} />
        ) : tab === 'nastavenia' ? (
          <NastaveniaScreen
            data={data}
            now={now}
            onRozvrh={(r) => act((d) => nastavRozvrh(d, r))}
            onPauza={(typ) => act((d, t) => zacniPauzu(d, typ, t))}
            onKoniecPauzy={() => act((d, t) => ukonciPauzu(d, t))}
            onList={(text) => {
              const r = napisList(dataRef.current ?? PRAZDNE, text, Date.now());
              if (!r.ok) return { ok: false, sprava: r.dovod };
              commit(r.data);
              haptika('ok');
              return { ok: true, sprava: r.reakcia };
            }}
            onGaleria={() => setTab('galeria')}
            pocasie={pocasieN}
            onPocasie={zmenPocasie}
            zvuky={zvukyN}
            onZvuky={zmenZvuky}
          />
        ) : (
          <GaleriaHost />
        )}
        {sprava && (
          <Pressable style={s.toast} onPress={() => setSprava(null)} accessibilityRole="alert">
            <Text style={st.text}>{sprava}</Text>
            <Text style={[st.tichy, { marginTop: 4 }]}>ťukni a zmizne</Text>
          </Pressable>
        )}
      </View>

      <SafeAreaView edges={['bottom']} style={s.tabs}>
        <TabButton ikona="terarium" label="Terárium" active={tab === 'terarium'} onPress={() => setTab('terarium')} />
        <TabButton ikona="ulohy" label={`Úlohy${aktivnych ? ` (${aktivnych})` : ''}`} active={tab === 'ulohy'} onPress={() => setTab('ulohy')} />
        <TabButton ikona="vitrina" label="Vitrína" active={tab === 'vitrina'} onPress={() => setTab('vitrina')} />
        <TabButton ikona="nastavenia" label="Nastavenia" active={tab === 'nastavenia' || tab === 'galeria'} onPress={() => setTab('nastavenia')} />
      </SafeAreaView>

      <UlohaForm
        visible={form}
        onZavri={() => setForm(false)}
        onUloz={(n) => {
          haptika('ok');
          act((d, t) => pridajUlohu(d, n, t));
          setForm(false);
          setSprava('V teráriu pribudlo vajíčko. Vyliahne sa pri prvom ▶ Začínam.');
        }}
      />
      <KartaJasterice uloha={uloha} hrob={hrob} data={data} now={now} onZavri={() => setKarta(null)} akcie={akcie} />
      <Zacinam
        beh={beh}
        onZavri={() => setBeh(null)}
        onHotovo={(b) => {
          const u = dataRef.current?.ulohy.find((x) => x.id === b.ulohaId);
          if (u) akcie.onHotovo(u, b.podId);
          setBeh(null);
        }}
      />
    </SafeAreaView>
  );
}

function TabButton({ ikona, label, active, onPress }: { ikona: IkonaTabu; label: string; active: boolean; onPress: () => void }) {
  const xml = useMemo(() => ikonaTabu(ikona, active), [ikona, active]);
  return (
    <Pressable onPress={onPress} style={s.tab} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: active }}>
      <SvgXml xml={xml} width={24} height={24} />
      <Text style={[s.tabText, active && { color: UI.akcent, fontFamily: F.tucne }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: UI.pozadie },
  tabs: { flexDirection: 'row', backgroundColor: UI.karta, borderTopWidth: 2, borderTopColor: UI.olovo },
  tab: { flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 6, paddingHorizontal: 2, minHeight: 56, gap: 3 },
  tabText: { color: UI.textTichy, fontSize: 13, fontFamily: F.text },
  prekryv: { position: 'absolute', left: 0, right: 0, bottom: 16, alignItems: 'center', paddingHorizontal: 16 },
  prazdne: { backgroundColor: 'rgba(18,18,24,0.88)', borderRadius: 16, borderWidth: 2, borderColor: UI.olovo, padding: 16, alignSelf: 'stretch', marginTop: 10 },
  toast: { position: 'absolute', left: 12, right: 12, top: 12, backgroundColor: UI.karta, borderRadius: 14, borderWidth: 2, borderColor: UI.akcent, padding: 12 },
});
