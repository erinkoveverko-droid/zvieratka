// Fáza 4: nová úloha (= nové vajíčko). Jednorazová s termínom, alebo oblasť s podúlohami.
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { CATEGORIES } from '../types';
import type { Kategoria, TypUlohy } from '../model';
import type { NovaUloha } from '../logic/ulohy';
import { Cip, Tlacidlo, UI, st } from './spolocne';

const DNI = [
  { label: 'Dnes', add: 0 }, { label: 'Zajtra', add: 1 }, { label: 'Pozajtra', add: 2 }, { label: 'O týždeň', add: 7 },
];
const HODINY = [8, 10, 12, 14, 16, 18, 20, 22];

export function terminZ(dni: number | null, hodina: number, now = Date.now()): number | undefined {
  if (dni === null) return undefined;
  const d = new Date(now);
  d.setDate(d.getDate() + dni);
  d.setHours(hodina, 0, 0, 0);
  return d.getTime();
}

/** Výber termínu: deň + hodina, voliteľne „bez termínu“. */
export function VyberTerminu({ dni, hodina, setDni, setHodina, bezTerminu }: {
  dni: number | null; hodina: number; setDni: (d: number | null) => void; setHodina: (h: number) => void; bezTerminu?: boolean;
}) {
  return (
    <>
      <View style={st.riadok}>
        {bezTerminu && <Cip text="Bez termínu" on={dni === null} onPress={() => setDni(null)} />}
        {DNI.map((d) => <Cip key={d.label} text={d.label} on={dni === d.add} onPress={() => setDni(d.add)} />)}
      </View>
      {dni !== null && (
        <View style={[st.riadok, { marginTop: 8 }]}>
          {HODINY.map((h) => <Cip key={h} text={`${h}:00`} on={hodina === h} onPress={() => setHodina(h)} />)}
        </View>
      )}
    </>
  );
}

export function UlohaForm({ visible, onZavri, onUloz }: { visible: boolean; onZavri: () => void; onUloz: (n: NovaUloha) => void }) {
  const [typ, setTyp] = useState<TypUlohy>('jednorazova');
  const [nazov, setNazov] = useState('');
  const [ked, setKed] = useState('');
  const [kat, setKat] = useState<Kategoria | undefined>(undefined);
  const [dni, setDni] = useState<number | null>(0);
  const [hodina, setHodina] = useState(() => HODINY.find((h) => h > new Date().getHours()) ?? 22);
  const [pod, setPod] = useState('');

  const termin = useMemo(() => terminZ(dni, hodina), [dni, hodina]);
  const vMinulosti = typ === 'jednorazova' && termin !== undefined && termin <= Date.now();
  const mozno = nazov.trim().length > 0 && !vMinulosti;

  const reset = () => { setNazov(''); setKed(''); setPod(''); setDni(0); setTyp('jednorazova'); setKat(undefined); };
  const uloz = () => {
    if (!mozno) return;
    onUloz({
      typ, nazov, ked, kategoria: kat,
      termin: typ === 'jednorazova' ? termin : undefined,
      podulohy: typ === 'oblast' ? pod.split('\n').map((co) => ({ co })) : undefined,
    });
    reset();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onZavri}>
      <KeyboardAvoidingView style={st.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={st.sheet}>
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
            <Text style={st.nadpis}>Nová úloha</Text>
            <Text style={[st.tichy, { marginTop: 4 }]}>Dostaneš vajíčko. Vyliahne sa, keď prvýkrát ťukneš ▶ Začínam.</Text>

            <Text style={st.sekcia}>Druh</Text>
            <View style={st.riadok}>
              <Cip text="Jednorazová" on={typ === 'jednorazova'} onPress={() => setTyp('jednorazova')} />
              <Cip text="Oblasť (viac podúloh)" on={typ === 'oblast'} onPress={() => setTyp('oblast')} />
            </View>
            <Text style={[st.tichy, { marginTop: 6 }]}>
              {typ === 'jednorazova'
                ? 'Spravíš ju a jašterica odíde na slobodu. Ostane po nej trofej.'
                : 'Napr. gitara: stupnice, akordy, pesnička. Jašterica žije, kým oblasť nezrušíš.'}
            </Text>

            <Text style={st.sekcia}>{typ === 'oblast' ? 'Oblasť' : 'Čo spravím'}</Text>
            <TextInput
              style={st.input} value={nazov} onChangeText={setNazov} placeholderTextColor={UI.textTichy}
              placeholder={typ === 'oblast' ? 'gitara' : 'napíšem 1 odsek bakalárky'} testID="nazov"
            />
            <Text style={st.sekcia}>Keď… (nepovinné)</Text>
            <TextInput style={st.input} value={ked} onChangeText={setKed} placeholder="dopijem kávu" placeholderTextColor={UI.textTichy} />

            {typ === 'oblast' && (
              <>
                <Text style={st.sekcia}>Podúlohy (každá na nový riadok)</Text>
                <TextInput
                  style={[st.input, { minHeight: 90, textAlignVertical: 'top' }]} multiline value={pod} onChangeText={setPod}
                  placeholder={'stupnice\nakordy\npesnička'} placeholderTextColor={UI.textTichy}
                />
                <Text style={[st.tichy, { marginTop: 6 }]}>Termíny podúloh pridáš na karte jašterice.</Text>
              </>
            )}

            <Text style={st.sekcia}>Kategória</Text>
            <View style={st.riadok}>
              {CATEGORIES.map((c) => (
                <Cip key={c.id} text={`${c.emoji} ${c.label}`} on={kat === c.id} onPress={() => setKat(kat === c.id ? undefined : c.id)} />
              ))}
            </View>

            {typ === 'jednorazova' && (
              <>
                <Text style={st.sekcia}>Termín</Text>
                <VyberTerminu dni={dni} hodina={hodina} setDni={setDni} setHodina={setHodina} bezTerminu />
                {vMinulosti && <Text style={[st.tichy, { color: UI.teplo, marginTop: 6 }]}>Tento čas už bol. Jašterice cestovať v čase nevedia.</Text>}
              </>
            )}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 22 }}>
              <Tlacidlo druh="tiche" text="Zrušiť" onPress={() => { reset(); onZavri(); }} style={{ flex: 1 }} />
              <Tlacidlo text="🥚 Položiť vajíčko" onPress={uloz} disabled={!mozno} style={{ flex: 2 }} />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
