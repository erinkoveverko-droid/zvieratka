import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { AppData } from '../types';
import { C } from '../theme';
import { isOverdue } from '../logic/health';
import { PetView } from './PetView';

const DAY = 86_400_000;
const DN = ['ne', 'po', 'ut', 'st', 'št', 'pi', 'so'];

export function StatsView({ data, now }: { data: AppData; now: number }) {
  const since = now - 7 * DAY;
  const week = data.log.filter((e) => e.at >= since);
  const count = (evs: typeof data.log, type: string) => evs.filter((e) => e.type === type).length;
  const doneWeek = week.filter((e) => e.type === 'done');
  const onTimeWeek = doneWeek.filter((e) => e.onTime).length;
  const overdueNow = data.tasks.filter((t) => isOverdue(t, now)).length;

  // hotové úlohy po dňoch za posledných 7 dní
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = startToday.getTime() - (6 - i) * DAY;
    const n = data.log.filter((e) => e.type === 'done' && e.at >= start && e.at < start + DAY).length;
    return { label: DN[new Date(start).getDay()], n };
  });
  const max = Math.max(1, ...days.map((d) => d.n));

  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Text style={s.h1}>Štatistiky</Text>
      <Text style={s.sub}>Posledných 7 dní</Text>
      <View style={s.grid}>
        <Stat label="vytvorené" value={count(week, 'created')} />
        <Stat label="začaté" value={count(week, 'started')} />
        <Stat label="hotové" value={doneWeek.length} />
        <Stat label="načas" value={onTimeWeek} />
        <Stat label="teraz meškáš" value={overdueNow} bad={overdueNow > 0} />
        <Stat label="hotové celkovo" value={count(data.log, 'done')} />
      </View>

      <View style={s.card}>
        <Text style={s.cardTitle}>Hotové po dňoch</Text>
        <View style={s.bars}>
          {days.map((d, i) => (
            <View key={i} style={s.barCol}>
              <Text style={s.barN}>{d.n || ''}</Text>
              <View style={[s.bar, { height: 6 + (d.n / max) * 90 }]} />
              <Text style={s.barL}>{d.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <Text style={[s.h1, { fontSize: 22, marginTop: 24 }]}>🪦 Cintorín</Text>
      {data.graveyard.length === 0 ? (
        <Text style={s.sub}>Zatiaľ prázdny. Nech to tak aj ostane.</Text>
      ) : (
        [...data.graveyard].reverse().map((g, i) => {
          const days = Math.max(0, Math.round((g.diedAt - g.bornAt) / DAY));
          return (
            <View key={i} style={s.grave}>
              <View style={{ opacity: 0.5 }}>
                <PetView seed={g.seed} mood="duch" size={56} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.graveName}>{g.name}</Text>
                <Text style={s.graveText}>Žilo {days} {days === 1 ? 'deň' : days < 5 ? 'dni' : 'dní'} · zomrelo {new Date(g.diedAt).toLocaleDateString('sk-SK')}</Text>
                <Text style={s.graveText}>Zomrelo na: {g.cause}</Text>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

function Stat({ label, value, bad }: { label: string; value: number; bad?: boolean }) {
  return (
    <View style={s.stat}>
      <Text style={[s.statN, bad && { color: C.bad }]}>{value}</Text>
      <Text style={s.statL}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 120 },
  h1: { fontSize: 28, fontWeight: '800', color: C.ink },
  sub: { fontSize: 14, color: C.soft, marginTop: 4, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '31%', backgroundColor: C.card, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: C.line },
  statN: { fontSize: 26, fontWeight: '800', color: C.ink },
  statL: { fontSize: 12, color: C.soft, marginTop: 2 },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 16, marginTop: 16, borderWidth: 1, borderColor: C.line },
  cardTitle: { fontSize: 15, fontWeight: '700', color: C.ink, marginBottom: 12 },
  bars: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 130 },
  barCol: { alignItems: 'center', flex: 1 },
  bar: { width: 22, borderRadius: 8, backgroundColor: C.accent },
  barN: { fontSize: 12, color: C.ink, marginBottom: 4, fontWeight: '700' },
  barL: { fontSize: 12, color: C.soft, marginTop: 6 },
  grave: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 16, padding: 12, marginTop: 10, borderWidth: 1, borderColor: C.line },
  graveName: { fontSize: 16, fontWeight: '800', color: C.ink },
  graveText: { fontSize: 13, color: C.soft, marginTop: 2 },
});
