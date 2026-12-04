import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { EMPTY_DATA, CATEGORIES, type AppData, type Task } from './src/types';
import { loadData, saveData } from './src/storage';
import { rescheduleNotifications, setupNotifications } from './src/notifications';
import { addTask, cleanup, completeTask, deleteTask, hatch, startTask, tick } from './src/logic/actions';
import { causeOfDeath, healthAt, isOverdue, isSleepingHour, moodFor } from './src/logic/health';
import { PET_NAMES } from './src/logic/appearance';
import { speech } from './src/logic/speech';
import { C, formatAge, formatDue, formatLate, healthColor } from './src/theme';
import { EggView, PetView } from './src/components/PetView';
import { TaskForm } from './src/components/TaskForm';
import { StartTimer } from './src/components/StartTimer';
import { StatsView } from './src/components/StatsView';
import TerariumHost from './src/terarium/TerariumHost';
import GaleriaHost from './src/galeria/GaleriaHost';

type Tab = 'domov' | 'stats' | 'terarium' | 'galeria';

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [data, setData] = useState<AppData | null>(null);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState<Tab>('domov');
  const [formOpen, setFormOpen] = useState(false);
  const [timerTask, setTimerTask] = useState<Task | null>(null);
  const dataRef = useRef<AppData | null>(null);

  /** Jediné miesto, kde sa mení stav: uloží a preplánuje notifikácie. */
  const commit = useCallback((next: AppData) => {
    dataRef.current = next;
    setData(next);
    saveData(next);
    rescheduleNotifications(next, Date.now());
  }, []);

  const refresh = useCallback(() => {
    const t = Date.now();
    setNow(t);
    if (dataRef.current) {
      const next = tick(dataRef.current, t);
      if (next !== dataRef.current) commit(next);
    }
  }, [commit]);

  useEffect(() => {
    (async () => {
      const loaded = await loadData();
      const t = Date.now();
      commit(cleanup(tick(loaded, t), t));
      setupNotifications();
    })();
    const id = setInterval(refresh, 30_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [commit, refresh]);

  if (!data) {
    return (
      <View style={[s.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={C.accent} />
      </View>
    );
  }

  const act = (fn: (d: AppData, t: number) => AppData) => {
    const t = Date.now();
    setNow(t);
    commit(fn(dataRef.current ?? EMPTY_DATA, t));
  };

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>
        {tab === 'domov' ? (
          !data.pet || data.pet.diedAt !== undefined ? (
            <HatchScreen data={data} onHatch={(name) => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              act((d, t) => hatch(d, name, t));
            }} />
          ) : (
            <Home
              data={data}
              now={now}
              onAdd={() => setFormOpen(true)}
              onStart={(task) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                act((d, t) => startTask(d, task.id, t));
                setTimerTask(task);
              }}
              onDone={(task) => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                act((d, t) => completeTask(d, task.id, t));
              }}
              onDelete={(task) =>
                Alert.alert('Zmazať úlohu?', `„${task.what}“\n\nUž stratené zdravie sa tým nevráti.`, [
                  { text: 'Nie', style: 'cancel' },
                  { text: 'Zmazať', style: 'destructive', onPress: () => act((d, t) => deleteTask(d, task.id, t)) },
                ])
              }
            />
          )
        ) : tab === 'stats' ? (
          <StatsView data={data} now={now} />
        ) : tab === 'galeria' ? (
          <GaleriaHost />
        ) : (
          <TerariumHost />
        )}
      </View>

      <SafeAreaView edges={['bottom']} style={s.tabs}>
        <TabButton label="🐾 Domov" active={tab === 'domov'} onPress={() => setTab('domov')} />
        <TabButton label="📊 Štatistiky" active={tab === 'stats'} onPress={() => setTab('stats')} />
        <TabButton label="🦎 Terárium" active={tab === 'terarium'} onPress={() => setTab('terarium')} />
        <TabButton label="🎨 Galéria" active={tab === 'galeria'} onPress={() => setTab('galeria')} />
      </SafeAreaView>

      <TaskForm
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={(input) => {
          act((d, t) => addTask(d, input, t));
          setFormOpen(false);
        }}
      />
      {data.pet && (
        <StartTimer
          task={timerTask}
          seed={data.pet.seed}
          petName={data.pet.name}
          onClose={() => setTimerTask(null)}
          onDone={(id) => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            act((d, t) => completeTask(d, id, t));
            setTimerTask(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}

function Home({
  data,
  now,
  onAdd,
  onStart,
  onDone,
  onDelete,
}: {
  data: AppData;
  now: number;
  onAdd: () => void;
  onStart: (t: Task) => void;
  onDone: (t: Task) => void;
  onDelete: (t: Task) => void;
}) {
  const pet = data.pet!;
  const health = healthAt(pet, data.tasks, now);
  const mood = moodFor(health);
  const sleeping = isSleepingHour(now) && mood !== 'duch';
  const open = data.tasks.filter((t) => t.doneAt === undefined).sort((a, b) => a.due - b.due);
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const doneToday = data.tasks.filter((t) => t.doneAt !== undefined && t.doneAt >= startOfDay.getTime());

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.wrap}>
        <View style={s.header}>
          <Text style={s.name}>{pet.name}</Text>
          <Text style={s.age}>{formatAge(pet.bornAt, now)}</Text>
        </View>

        <View style={s.bubble}>
          <Text style={s.bubbleText}>{speech(pet, data.tasks, mood, sleeping, now)}</Text>
        </View>
        <View style={s.petWrap}>
          <PetView seed={pet.seed} mood={mood} sleeping={sleeping} />
        </View>

        <View style={s.healthRow}>
          <Text style={s.healthLabel}>Zdravie</Text>
          <Text style={[s.healthLabel, { color: healthColor(health) }]}>{Math.ceil(health)} %</Text>
        </View>
        <View style={s.healthTrack}>
          <View style={[s.healthFill, { width: `${Math.max(2, health)}%`, backgroundColor: healthColor(health) }]} />
        </View>

        <Text style={s.section}>Úlohy {open.length > 0 && <Text style={s.sectionN}>({open.length})</Text>}</Text>
        {open.length === 0 && <Text style={s.empty}>Žiadne úlohy. {pet.name} je z toho nervózne — pridaj aspoň jednu.</Text>}
        {open.map((t) => (
          <TaskCard key={t.id} task={t} now={now} onStart={onStart} onDone={onDone} onDelete={onDelete} />
        ))}

        {doneToday.length > 0 && (
          <>
            <Text style={[s.section, { fontSize: 16 }]}>Dnes hotové ✓ {doneToday.length}</Text>
            {doneToday.map((t) => (
              <Text key={t.id} style={s.doneItem}>✓ {t.what}</Text>
            ))}
          </>
        )}
      </ScrollView>

      <Pressable style={s.fab} onPress={onAdd}>
        <Text style={s.fabText}>＋ Nová úloha</Text>
      </Pressable>
    </View>
  );
}

function TaskCard({
  task,
  now,
  onStart,
  onDone,
  onDelete,
}: {
  task: Task;
  now: number;
  onStart: (t: Task) => void;
  onDone: (t: Task) => void;
  onDelete: (t: Task) => void;
}) {
  const late = isOverdue(task, now);
  const cat = CATEGORIES.find((c) => c.id === task.category);
  return (
    <Pressable onLongPress={() => onDelete(task)} style={[s.task, late && s.taskLate]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <Text style={{ fontSize: 22 }}>{cat?.emoji}</Text>
        <View style={{ flex: 1 }}>
          {task.when ? <Text style={s.taskWhen}>Keď {task.when} →</Text> : null}
          <Text style={s.taskWhat}>{task.what}</Text>
          <Text style={[s.taskDue, late && { color: C.bad, fontWeight: '700' }]}>
            {late ? formatLate(task.due, now) : formatDue(task.due, now)}
            {task.startedAt ? ' · začaté ✓' : ''}
          </Text>
        </View>
      </View>
      <View style={s.taskBtns}>
        {!task.startedAt && (
          <Pressable style={[s.smallBtn, s.smallBtnPrimary]} onPress={() => onStart(task)}>
            <Text style={[s.smallBtnText, { color: '#fff' }]}>▶ Začínam</Text>
          </Pressable>
        )}
        <Pressable style={s.smallBtn} onPress={() => onDone(task)}>
          <Text style={s.smallBtnText}>✓ Hotovo</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

function HatchScreen({ data, onHatch }: { data: AppData; onHatch: (name: string) => void }) {
  const dead = data.pet?.diedAt !== undefined ? data.pet : null;
  const [name, setName] = useState(() => PET_NAMES[Math.floor(Math.random() * PET_NAMES.length)]);
  return (
    <ScrollView contentContainerStyle={[s.wrap, { alignItems: 'center', paddingTop: 40 }]} keyboardShouldPersistTaps="handled">
      {dead ? (
        <>
          <PetView seed={dead.seed} mood="duch" size={180} />
          <Text style={[s.name, { textAlign: 'center' }]}>{dead.name} zomrelo 🕯️</Text>
          <Text style={[s.empty, { textAlign: 'center' }]}>
            Zomrelo na: {causeOfDeath(data.tasks, dead.diedAt!)}.{'\n'}Dostane miesto na cintoríne.
          </Text>
        </>
      ) : (
        <>
          <EggView size={180} />
          <Text style={[s.name, { textAlign: 'center' }]}>Máš vajíčko</Text>
          <Text style={[s.empty, { textAlign: 'center' }]}>
            Vyliahne sa z neho zvieratko, ktoré žije z tvojich splnených úloh. Keď 5 dní nič nespravíš, zomrie.
          </Text>
        </>
      )}
      <Text style={[s.section, { alignSelf: 'stretch' }]}>Meno {dead ? 'nového ' : ''}zvieratka</Text>
      <TextInput style={s.input} value={name} onChangeText={setName} maxLength={20} />
      <Pressable style={[s.bigBtn, { alignSelf: 'stretch' }]} onPress={() => onHatch(name)}>
        <Text style={s.fabText}>{dead ? '🥚 Pochovať a vyliahnuť nové' : '🥚 Vyliahnuť'}</Text>
      </Pressable>
    </ScrollView>
  );
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.tabBtn}>
      <Text style={[s.tabText, active && { color: C.accentDark }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  wrap: { padding: 20, paddingBottom: 120 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  name: { fontSize: 30, fontWeight: '800', color: C.ink, marginTop: 8 },
  age: { fontSize: 14, color: C.soft },
  bubble: {
    alignSelf: 'center',
    backgroundColor: C.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 14,
    borderWidth: 1,
    borderColor: C.line,
    maxWidth: '92%',
  },
  bubbleText: { fontSize: 15, color: C.ink, textAlign: 'center', lineHeight: 21 },
  petWrap: { alignItems: 'center', marginTop: 6 },
  healthRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  healthLabel: { fontSize: 14, fontWeight: '700', color: C.ink },
  healthTrack: { height: 14, backgroundColor: C.line, borderRadius: 7, overflow: 'hidden', marginTop: 6 },
  healthFill: { height: '100%', borderRadius: 7 },
  section: { fontSize: 20, fontWeight: '800', color: C.ink, marginTop: 26, marginBottom: 10 },
  sectionN: { color: C.soft, fontWeight: '600' },
  empty: { fontSize: 15, color: C.soft, lineHeight: 21, marginVertical: 8 },
  task: { backgroundColor: C.card, borderRadius: 18, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.line },
  taskLate: { borderColor: C.bad, backgroundColor: '#FFF1EF' },
  taskWhen: { fontSize: 13, color: C.soft },
  taskWhat: { fontSize: 17, fontWeight: '700', color: C.ink, marginTop: 1 },
  taskDue: { fontSize: 13, color: C.soft, marginTop: 4 },
  taskBtns: { flexDirection: 'row', gap: 8, marginTop: 12 },
  smallBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: C.bg, borderWidth: 1, borderColor: C.line },
  smallBtnPrimary: { backgroundColor: C.accent, borderColor: C.accent },
  smallBtnText: { fontSize: 15, fontWeight: '800', color: C.ink },
  doneItem: { fontSize: 14, color: C.soft, marginBottom: 4, textDecorationLine: 'line-through' },
  fab: {
    position: 'absolute',
    bottom: 16,
    left: 20,
    right: 20,
    backgroundColor: C.accent,
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  bigBtn: { backgroundColor: C.accent, borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginTop: 16 },
  input: {
    alignSelf: 'stretch',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    color: C.ink,
  },
  tabs: { flexDirection: 'row', backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line },
  tabBtn: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { fontSize: 15, fontWeight: '700', color: C.soft },
});
