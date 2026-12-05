// Fáza 4: nastavenia — spánok po dňoch, dovolenka/choroba, list odpustenia, štatistiky. (Cintorín je od Fázy 6 vo Vitríne.)
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { platne, popisPocasia, type NastaveniePocasia } from '../logic/pocasie';
import { najdiMiesto } from '../pocasie';
import type { NastavenieZvukov } from '../logic/zvuky';
import { zahraj } from '../zvuk/prehravac';
import type { DataV2 } from '../model';
import type { Rozvrh } from '../logic/dennoc';
import { MIN_LIST, aktivnaPauza } from '../logic/ulohy';
import { Cip, Karta, Tlacidlo, UI, st } from '../ulohy/spolocne';
import { Platform, Share } from 'react-native';
import { naTyzden, percento, statistiky } from '../logic/statistiky';
import { riadkovPreVysku, stavWidgetu } from '../logic/widget';
import { tik } from '../logic/ulohy';
import { NahladWidgetu } from '../widget/NahladWidgetu';
import { pridajNaPlochu } from '../widget/obnova';

const DNI = ['Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota', 'Nedeľa'];
const hhmm = (m: number) => `${Math.floor((m % 1440) / 60)}:${String(m % 60).padStart(2, '0')}`;

export function NastaveniaScreen({ data, now, onRozvrh, onPauza, onKoniecPauzy, onList, onGaleria, pocasie, onPocasie, zvuky, onZvuky }: {
  data: DataV2;
  now: number;
  onRozvrh: (r: Rozvrh) => void;
  onPauza: (typ: 'dovolenka' | 'choroba') => void;
  onKoniecPauzy: () => void;
  onList: (text: string) => { ok: boolean; sprava: string };
  onGaleria: () => void;
  pocasie: NastaveniePocasia;
  onPocasie: (n: NastaveniePocasia) => void;
  zvuky: NastavenieZvukov;
  onZvuky: (n: NastavenieZvukov) => void;
}) {
  const [list, setList] = useState('');
  const [mesto, setMesto] = useState('');
  const [hlada, setHlada] = useState<string | null>(null);
  const hladaj = async () => {
    setHlada('Hľadám…');
    const m = await najdiMiesto(mesto);
    if (!m) { setHlada('Také miesto nepoznám. Alebo nie je internet.'); return; }
    setHlada(null);
    setMesto('');
    onPocasie({ ...pocasie, miesto: m, posledne: null });
  };
  const aktualne = platne(pocasie.posledne, now);
  const [widgetInfo, setWidgetInfo] = useState<string | null>(null);
  const NAHLAD = { w: 320, h: 160 };
  const stavW = stavWidgetu(tik(data, now, () => 0), now, riadkovPreVysku(NAHLAD.h));
  const [odpoved, setOdpoved] = useState<string | null>(null);
  const pauza = aktivnaPauza(data, now);
  const posun = (i: number, kluc: 'vstavanie' | 'spanok', o: number) => {
    const r = data.rozvrh.map((d, j) => (j === i ? { ...d, [kluc]: d[kluc] + o } : d));
    const d = r[i];
    // vstávanie 4:00–13:00, spánok 20:00–3:00 (ďalší deň)
    if (d.vstavanie < 240 || d.vstavanie > 780 || d.spanok < 1200 || d.spanok > 1620) return;
    onRozvrh(r);
  };
  const vsetky = (zdroj: number) => onRozvrh(data.rozvrh.map(() => ({ ...data.rozvrh[zdroj] })));
  const stat = statistiky(data, now);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={st.nadpis}>Nastavenia</Text>

      <Text style={st.sekcia}>Spánok (deň a noc v teráriu)</Text>
      <Text style={[st.tichy, { marginBottom: 8 }]}>Kedy vstávaš a ideš spať. V noci jašterice spia a notifikácie mlčia.</Text>
      {data.rozvrh.map((d, i) => (
        <View key={DNI[i]} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 }}>
          <Text style={[st.text, { width: 74, fontSize: 14 }]}>{DNI[i]}</Text>
          <Cip text="−" on={false} onPress={() => posun(i, 'vstavanie', -30)} />
          <Text style={[st.text, { width: 58, textAlign: 'center', fontSize: 14 }]} numberOfLines={1}>☀{hhmm(d.vstavanie)}</Text>
          <Cip text="+" on={false} onPress={() => posun(i, 'vstavanie', 30)} />
          <Cip text="−" on={false} onPress={() => posun(i, 'spanok', -30)} />
          <Text style={[st.text, { width: 58, textAlign: 'center', fontSize: 14 }]} numberOfLines={1}>☾{hhmm(d.spanok)}</Text>
          <Cip text="+" on={false} onPress={() => posun(i, 'spanok', 30)} />
        </View>
      ))}
      <Cip text="Pondelok pre všetky dni" on={false} onPress={() => vsetky(0)} />

      <Text style={st.sekcia}>Dovolenka / choroba</Text>
      {pauza && pauza.typ !== 'list' ? (
        <Karta>
          <Text style={st.text}>{pauza.typ === 'dovolenka' ? '🏖 Dovolenka' : '🤒 Choroba'} od {new Date(pauza.od).toLocaleDateString('sk-SK')}. Nikto nechladne.</Text>
          <Tlacidlo text="Som späť" onPress={onKoniecPauzy} style={{ marginTop: 10 }} />
        </Karta>
      ) : (
        <>
          <Text style={[st.tichy, { marginBottom: 8 }]}>Kým to beží, jašterice nechladnú a termíny neotravujú.</Text>
          <View style={st.riadok}>
            <Tlacidlo druh="tiche" text="🏖 Dovolenka" onPress={() => onPauza('dovolenka')} style={{ flex: 1 }} />
            <Tlacidlo druh="tiche" text="🤒 Choroba" onPress={() => onPauza('choroba')} style={{ flex: 1 }} />
          </View>
        </>
      )}

      <Text style={st.sekcia}>List odpustenia</Text>
      <Text style={[st.tichy, { marginBottom: 8 }]}>
        Napíš jaštericiam, prečo to nešlo. Skutočný dôvod, aspoň {MIN_LIST} znakov. Odpustí sa 24 hodín. Bez limitu, lebo život sa deje.
      </Text>
      {pauza?.typ === 'list' && <Text style={[st.tichy, { color: UI.akcent, marginBottom: 8 }]}>Odpustené do {new Date(pauza.do ?? now).toLocaleString('sk-SK', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.</Text>}
      <TextInput
        style={[st.input, { minHeight: 110, textAlignVertical: 'top' }]} multiline value={list} onChangeText={setList}
        placeholder="Milé jašterice, …" placeholderTextColor={UI.textTichy}
      />
      <Text style={[st.tichy, { textAlign: 'right', marginTop: 4 }]}>{list.trim().length}/{MIN_LIST}</Text>
      <Tlacidlo text="Odoslať list" onPress={() => { const r = onList(list); setOdpoved(r.sprava); if (r.ok) setList(''); }} style={{ marginTop: 6 }} />
      {odpoved && <Karta style={{ marginTop: 8 }}><Text style={st.text}>{odpoved}</Text></Karta>}


      <Text style={st.sekcia}>Zvuky</Text>
      <Text style={[st.tichy, { marginBottom: 8 }]}>
        Ťuk na sklo, jazyk, liahnutie, trofej. Okolie: cvrčky, šuchot a lampa, potichu a zriedka. Len keď je appka otvorená. Hlasitosť podľa médií v telefóne.
      </Text>
      <View style={st.riadok}>
        <Cip text="Zapnuté" on={zvuky.zapnute} onPress={() => { onZvuky({ ...zvuky, zapnute: true }); setTimeout(() => zahraj('sklo'), 50); }} />
        <Cip text="Vypnuté" on={!zvuky.zapnute} onPress={() => onZvuky({ ...zvuky, zapnute: false })} />
      </View>
      {zvuky.zapnute && (
        <View style={[st.riadok, { marginTop: 8 }]}>
          <Cip text="S okolím" on={zvuky.okolie} onPress={() => onZvuky({ ...zvuky, okolie: true })} />
          <Cip text="Len udalosti" on={!zvuky.okolie} onPress={() => onZvuky({ ...zvuky, okolie: false })} />
        </View>
      )}

      <Text style={st.sekcia}>Počasie v teráriu</Text>
      <Text style={[st.tichy, { marginBottom: 8 }]}>
        Podľa počasia vonku sa mení svetlo v teráriu (dážď na skle, námraza, slnko z okna). Open-Meteo, bez polohy a účtu, raz za pol hodiny.
      </Text>
      <View style={st.riadok}>
        <Cip text="Zapnuté" on={pocasie.zapnute} onPress={() => onPocasie({ ...pocasie, zapnute: true })} />
        <Cip text="Vypnuté" on={!pocasie.zapnute} onPress={() => onPocasie({ ...pocasie, zapnute: false })} />
      </View>
      {pocasie.zapnute && (
        <>
          <Text style={[st.text, { marginTop: 8 }]}>
            {pocasie.miesto.nazov}: {aktualne ? popisPocasia(aktualne) : 'zatiaľ nič. Bez internetu je v teráriu proste počasie „lampa“.'}
          </Text>
          <View style={[st.riadok, { marginTop: 8 }]}>
            <TextInput
              style={[st.input, { flex: 1 }]} value={mesto} onChangeText={setMesto} onSubmitEditing={hladaj}
              placeholder="Iné mesto…" placeholderTextColor={UI.textTichy} returnKeyType="search"
            />
            <Tlacidlo druh="tiche" text="Nastaviť" onPress={hladaj} />
          </View>
          {hlada && <Text style={[st.tichy, { marginTop: 4 }]}>{hlada}</Text>}
        </>
      )}

      <Text style={st.sekcia}>Štatistiky (test 2 týždne)</Text>
      <Text style={[st.tichy, { marginBottom: 8 }]}>{stat.text.split('\n')[0]} Začaté / hotové / načas oproti starému zvieratku.</Text>
      {stat.obdobia.map((o) => {
        const pZ = percento(o.zacate, o.vytvorene);
        const pN = percento(o.nacas, o.hotove);
        return (
          <Karta key={o.nazov} style={{ marginBottom: 8 }}>
            <Text style={st.text}>{o.nazov} <Text style={st.tichy}>· {o.dni} d</Text></Text>
            <View style={[st.riadok, { marginTop: 6, gap: 14 }]}>
              <Cislo popis="začaté" hodnota={`${o.zacate}/${o.vytvorene}`} pod={pZ !== null ? `${pZ} %` : '–'} />
              <Cislo popis="hotové" hodnota={String(o.hotove)} pod={`${f1(naTyzden(o.hotove, o))}/týž.`} />
              <Cislo popis="načas" hodnota={String(o.nacas)} pod={pN !== null ? `${pN} %` : '–'} />
              <Cislo popis="mŕtve" hodnota={String(o.mrtve)} pod={`listy ${o.listy}`} />
            </View>
          </Karta>
        );
      })}
      <Text style={st.tichy}>Trofeje: {data.trofeje.length}</Text>
      <Tlacidlo druh="tiche" text="📤 Poslať štatistiky na vyhodnotenie" style={{ marginTop: 8 }} onPress={() => {
        Share.share({ message: stat.text }).catch(() => {});
      }} />
      {data.v1 && (
        <Text style={[st.tichy, { marginTop: 4 }]}>
          Z v1 prenesené {new Date(data.v1.migrovane).toLocaleDateString('sk-SK')}: {data.v1.hotoveUlohy.length} hotových úloh v archíve, záloha v1 uložená.
        </Text>
      )}

      <Text style={st.sekcia}>Widget na ploche</Text>
      <Text style={[st.tichy, { marginBottom: 8 }]}>
        Teplomer jašteríc a najbližšia úloha. Obnoví sa po každej zmene v appke a sám raz za hodinu. Ťuk otvorí appku.
      </Text>
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <NahladWidgetu stav={stavW} sirka={NAHLAD.w} vyska={NAHLAD.h} />
      </View>
      {Platform.OS === 'android' && (
        <Tlacidlo druh="tiche" text="➕ Pridať na plochu" onPress={async () => {
          const ok = await pridajNaPlochu();
          setWidgetInfo(ok ? 'Potvrď v okne launchera.' : 'Tento launcher pridávanie nevie. Podrž prst na ploche → Widgety → Zvieratko.');
        }} />
      )}
      {widgetInfo && <Text style={[st.tichy, { marginTop: 6 }]}>{widgetInfo}</Text>}

      <Text style={st.sekcia}>Vývoj</Text>
      <Tlacidlo druh="tiche" text="🎨 Galéria jašteríc" onPress={onGaleria} />
    </ScrollView>
  );
}

const f1 = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', ',');

function Cislo({ popis, hodnota, pod }: { popis: string; hodnota: string; pod: string }) {
  return (
    <View style={{ minWidth: 64 }} accessible accessibilityLabel={`${popis} ${hodnota}, ${pod}`}>
      <Text style={[st.tichy, { fontSize: 13 }]}>{popis}</Text>
      <Text style={[st.text, { fontSize: 20, fontVariant: ['tabular-nums'] }]}>{hodnota}</Text>
      <Text style={[st.tichy, { fontSize: 13 }]}>{pod}</Text>
    </View>
  );
}
