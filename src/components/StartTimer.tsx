import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Task } from '../types';
import { C } from '../theme';
import { PetView } from './PetView';

type Props = {
  task: Task | null;
  seed: number;
  petName: string;
  onClose: () => void;
  onDone: (taskId: string) => void;
};

const SECONDS = 120;

/** „Začínam“: 2 minúty. Po nich môžeš pokojne prestať — začať je to najťažšie. */
export function StartTimer({ task, seed, petName, onClose, onDone }: Props) {
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!task) return;
    setStartedAt(Date.now());
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [task]);

  if (!task) return null;
  const left = Math.max(0, SECONDS - Math.floor((now - startedAt) / 1000));
  const finished = left === 0;
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.card}>
          <PetView seed={seed} mood="stastne" size={140} />
          <Text style={s.task} numberOfLines={3}>{task.what}</Text>
          {!finished ? (
            <>
              <Text style={s.timer}>{mm}:{ss}</Text>
              <Text style={s.hint}>Len 2 minúty. Potom môžeš pokojne prestať.{'\n'}{petName} sa už teraz teší.</Text>
              <Pressable style={[s.btn, s.btnGhost]} onPress={onClose}>
                <Text style={[s.btnText, { color: C.ink }]}>Zavrieť (začaté sa počíta)</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={s.timer}>🎉</Text>
              <Text style={s.hint}>Začal si — to bola najťažšia časť. Pokračuješ, alebo je hotovo?</Text>
              <Pressable style={s.btn} onPress={() => onDone(task.id)}>
                <Text style={s.btnText}>Hotovo, úloha splnená</Text>
              </Pressable>
              <Pressable style={[s.btn, s.btnGhost]} onPress={onClose}>
                <Text style={[s.btnText, { color: C.ink }]}>Pokračujem ďalej</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(46,42,39,0.55)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: C.bg, borderRadius: 28, padding: 24, alignItems: 'center' },
  task: { fontSize: 18, fontWeight: '700', color: C.ink, textAlign: 'center', marginTop: 4 },
  timer: { fontSize: 64, fontWeight: '800', color: C.accentDark, marginVertical: 12, fontVariant: ['tabular-nums'] },
  hint: { fontSize: 15, color: C.soft, textAlign: 'center', lineHeight: 21, marginBottom: 18 },
  btn: { alignSelf: 'stretch', backgroundColor: C.accent, borderRadius: 16, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  btnGhost: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
