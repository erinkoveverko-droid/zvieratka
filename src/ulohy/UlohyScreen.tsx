// Fáza 4: zoznam úloh. Každá úloha = jej jašterica (alebo vajíčko) s teplotou.
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { DataV2, Uloha } from '../model';
import { jeAktivna } from '../model';
import { teplotaAt, zmeskane } from '../logic/teplota';
import { formatDue, formatLate } from '../theme';
import { Cip, Karta, Tlacidlo, UI, farbaTeploty, stavTeploty, st } from './spolocne';

/** Najbližší nesplnený termín úlohy (alebo jej podúloh). */
export function najblizsiTermin(u: Uloha): number | undefined {
  const t = [u.typ === 'jednorazova' ? u.termin : undefined, ...u.podulohy.filter((p) => p.hotovo === undefined).map((p) => p.termin)]
    .filter((x): x is number => x !== undefined);
  return t.length ? Math.min(...t) : undefined;
}

export function UlohyScreen({ data, now, onNova, onOtvor, onZacni }: {
  data: DataV2; now: number; onNova: () => void; onOtvor: (u: Uloha) => void; onZacni: (u: Uloha) => void;
}) {
  const aktivne = data.ulohy.filter(jeAktivna).sort((a, b) => {
    const ma = zmeskane(a, now) > 0 ? 0 : 1, mb = zmeskane(b, now) > 0 ? 0 : 1;
    if (ma !== mb) return ma - mb;
    return (najblizsiTermin(a) ?? Infinity) - (najblizsiTermin(b) ?? Infinity);
  });
  const dnes = new Date(now); dnes.setHours(0, 0, 0, 0);
  const hotoveDnes = data.log.filter((e) => (e.typ === 'hotovo' || e.typ === 'poduloha') && e.at >= dnes.getTime()).length;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={st.nadpis}>Úlohy</Text>
        <Text style={st.tichy}>{hotoveDnes > 0 ? `dnes hotové: ${hotoveDnes}` : 'dnes zatiaľ nič. Ešte.'}</Text>
      </View>
      <Tlacidlo text="+ Nová úloha (vajíčko)" onPress={onNova} style={{ marginTop: 12 }} />

      {aktivne.length === 0 && (
        <Text style={[st.tichy, { marginTop: 16 }]}>Žiadne úlohy, žiadne jašterice. Terárium je prázdne a ticho. Až podozrivo.</Text>
      )}
      {aktivne.map((u) => {
        const t = teplotaAt(u, data.pauzy, now);
        const termin = najblizsiTermin(u);
        const mesk = zmeskane(u, now);
        const vajicko = u.jasterica.vylahnuta === undefined;
        const otvorene = u.podulohy.filter((p) => p.hotovo === undefined).length;
        return (
          <Pressable key={u.id} onPress={() => onOtvor(u)} accessibilityRole="button" accessibilityLabel={`${u.jasterica.meno}, ${u.nazov}`}>
            <Karta style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={st.text} numberOfLines={2}>{u.typ === 'oblast' ? '◇ ' : ''}{u.nazov}</Text>
                <Text style={st.tichy}>
                  {vajicko ? '🥚 ' : '🦎 '}{u.jasterica.meno} · <Text style={{ color: vajicko ? UI.textTichy : farbaTeploty(t) }}>{stavTeploty(u, t)}</Text>
                  {u.typ === 'oblast' ? ` · ${otvorene} podúloh` : ''}
                </Text>
                {termin !== undefined && (
                  <Text style={[st.tichy, mesk > 0 && { color: UI.teplo }]}>{mesk > 0 ? formatLate(termin, now) : formatDue(termin, now)}</Text>
                )}
              </View>
              <Cip text="▶ Začínam" on={false} onPress={() => onZacni(u)} />
            </Karta>
          </Pressable>
        );
      })}

      {data.trofeje.length > 0 && (
        <>
          <Text style={st.sekcia}>Na slobode</Text>
          <Text style={st.tichy}>
            {data.trofeje.length} {data.trofeje.length === 1 ? 'trofej visí' : data.trofeje.length < 5 ? 'trofeje visia' : 'trofejí visí'} vo Vitríne. Posledná: {data.trofeje[data.trofeje.length - 1].meno}.
          </Text>
        </>
      )}
    </ScrollView>
  );
}
