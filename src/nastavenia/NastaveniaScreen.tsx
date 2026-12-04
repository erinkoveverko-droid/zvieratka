// Fáza 4: nastavenia — spánok po dňoch, dovolenka/choroba, list odpustenia, cintorín, štatistiky.
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import type { DataV2 } from '../model';
import type { Rozvrh } from '../logic/dennoc';
import { MIN_LIST, aktivnaPauza } from '../logic/ulohy';
import { Cip, Karta, Tlacidlo, UI, st } from '../ulohy/spolocne';

const DNI = ['Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota', 'Nedeľa'];
const hhmm = (m: number) => `${Math.floor((m % 1440) / 60)}:${String(m % 60).padStart(2, '0')}`;

export function NastaveniaScreen({ data, now, onRozvrh, onPauza, onKoniecPauzy, onList, onGaleria }: {
  data: DataV2;
  now: number;
  onRozvrh: (r: Rozvrh) => void;
  onPauza: (typ: 'dovolenka' | 'choroba') => void;
  onKoniecPauzy: () => void;
  onList: (text: string) => { ok: boolean; sprava: string };
  onGaleria: () => void;
}) {
  const [list, setList] = useState('');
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
  const pocet = (typ: string) => data.log.filter((e) => e.typ === typ).length;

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

      <Text style={st.sekcia}>Cintorín</Text>
      {data.hroby.length === 0 && <Text style={st.tichy}>Prázdny. Nech to tak ostane.</Text>}
      {[...data.hroby].reverse().map((h) => (
        <Text key={h.id} style={[st.tichy, { marginBottom: 4 }]}>
          ✝ {h.meno}{h.zV1 ? ' (v1)' : ''} — {h.pricina}{h.pochovana === undefined ? ' · leží v teráriu' : ''}
        </Text>
      ))}
      {data.v1?.pet && data.v1.pet.diedAt === undefined && (
        <Text style={[st.tichy, { marginTop: 4 }]}>🏡 {data.v1.pet.name} (v1) odišlo do dôchodku. Posiela pozdrav a nechce nič robiť.</Text>
      )}

      <Text style={st.sekcia}>Štatistiky</Text>
      <Text style={st.tichy}>
        Hotové úlohy: {pocet('hotovo')} · podúlohy: {pocet('poduloha')} · začaté: {pocet('zacata')} · trofeje: {data.trofeje.length} · listy: {pocet('list')}
      </Text>
      {data.v1 && (
        <Text style={[st.tichy, { marginTop: 4 }]}>
          Z v1 prenesené {new Date(data.v1.migrovane).toLocaleDateString('sk-SK')}: {data.v1.hotoveUlohy.length} hotových úloh v archíve, záloha v1 uložená.
        </Text>
      )}

      <Text style={st.sekcia}>Vývoj</Text>
      <Tlacidlo druh="tiche" text="🎨 Galéria jašteríc" onPress={onGaleria} />
    </ScrollView>
  );
}
