import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CATEGORIES, type Category } from '../types';
import { C } from '../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSave: (t: { when: string; what: string; category: Category; due: number }) => void;
};

const DAY_OPTIONS = [
  { label: 'Dnes', add: 0 },
  { label: 'Zajtra', add: 1 },
  { label: 'Pozajtra', add: 2 },
  { label: 'O týždeň', add: 7 },
];
const HOURS = [8, 10, 12, 14, 16, 18, 20, 22];

export function TaskForm({ visible, onClose, onSave }: Props) {
  const [what, setWhat] = useState('');
  const [when, setWhen] = useState('');
  const [category, setCategory] = useState<Category>('skola');
  const [dayAdd, setDayAdd] = useState(0);
  const [hour, setHour] = useState(() => nextHour());

  const due = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayAdd);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  }, [dayAdd, hour]);
  const inPast = due <= Date.now();
  const canSave = what.trim().length > 0 && !inPast;

  const reset = () => {
    setWhat('');
    setWhen('');
    setDayAdd(0);
    setHour(nextHour());
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
            <Text style={s.h1}>Nová úloha</Text>
            <Text style={s.hint}>
              Napíš ju ako konkrétny plán: <Text style={{ fontWeight: '700' }}>keď</Text> sa stane X,{' '}
              <Text style={{ fontWeight: '700' }}>spravím</Text> Y. A Y nech je malý prvý krok — „napíšem 1 odsek“, nie „bakalárka“.
            </Text>

            <Text style={s.label}>Keď…</Text>
            <TextInput
              style={s.input}
              value={when}
              onChangeText={setWhen}
              placeholder="napr. prídem zo školy a najem sa"
              placeholderTextColor={C.soft}
            />

            <Text style={s.label}>…spravím</Text>
            <TextInput
              style={s.input}
              value={what}
              onChangeText={setWhat}
              placeholder="napr. otvorím kapitolu 2 a napíšem 1 odsek"
              placeholderTextColor={C.soft}
            />

            <Text style={s.label}>Kategória</Text>
            <View style={s.row}>
              {CATEGORIES.map((c) => (
                <Chip key={c.id} active={category === c.id} onPress={() => setCategory(c.id)} label={`${c.emoji} ${c.label}`} />
              ))}
            </View>

            <Text style={s.label}>Termín</Text>
            <View style={s.row}>
              {DAY_OPTIONS.map((d) => (
                <Chip key={d.label} active={dayAdd === d.add} onPress={() => setDayAdd(d.add)} label={d.label} />
              ))}
            </View>
            <View style={s.row}>
              {HOURS.map((h) => (
                <Chip key={h} active={hour === h} onPress={() => setHour(h)} label={`${h}:00`} />
              ))}
            </View>
            {inPast && <Text style={[s.hint, { color: C.bad }]}>Tento čas už bol. Vyber neskorší.</Text>}

            <View style={[s.row, { marginTop: 24 }]}>
              <Pressable style={[s.btn, s.btnGhost]} onPress={() => { reset(); onClose(); }}>
                <Text style={[s.btnText, { color: C.ink }]}>Zrušiť</Text>
              </Pressable>
              <Pressable
                style={[s.btn, !canSave && { opacity: 0.4 }]}
                disabled={!canSave}
                onPress={() => {
                  onSave({ when, what, category, due });
                  reset();
                }}
              >
                <Text style={s.btnText}>Uložiť</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function nextHour() {
  const h = new Date().getHours() + 2;
  return HOURS.find((x) => x >= h) ?? 22;
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]}>
      <Text style={[s.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 60 },
  h1: { fontSize: 28, fontWeight: '800', color: C.ink, marginBottom: 8 },
  hint: { fontSize: 14, color: C.soft, lineHeight: 20, marginBottom: 8 },
  label: { fontSize: 15, fontWeight: '700', color: C.ink, marginTop: 18, marginBottom: 8 },
  input: {
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: C.ink,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  chipActive: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { fontSize: 14, color: C.ink, fontWeight: '600' },
  btn: { flex: 1, backgroundColor: C.accent, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  btnGhost: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
