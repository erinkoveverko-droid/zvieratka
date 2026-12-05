// Fáza 4: karta jašterice (ťuk v teráriu alebo v zozname): meno, rodný list, povaha, teplota, vek, úloha.
import { F } from '../art/ui';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { DataV2, Hrob, Uloha } from '../model';
import { makeGenom, dominantne, type Crta } from '../creature/genome';
import { teplotaAt, vekAt, stupne, zmeskane } from '../logic/teplota';
import { hlaska } from '../logic/hlasky';
import { aktivnaPauza } from '../logic/ulohy';
import { denNoc } from '../logic/dennoc';
import { formatDue, formatLate } from '../theme';
import { Cip, Karta, Tlacidlo, UI, farbaTeploty, st } from './spolocne';
import { VyberTerminu, terminZ } from './UlohaForm';

const CRTA: Record<Crta, string> = {
  lenivost: 'lenivá', zvedavost: 'zvedavá', odvaha: 'odvážna', spolocenskost: 'spoločenská',
  zravost: 'žravá', nervozita: 'nervózna', marnivost: 'márnivá', tvrdohlavost: 'tvrdohlavá',
};

export type AkcieKarty = {
  onZacni: (u: Uloha, podId?: string) => void;
  onHotovo: (u: Uloha, podId?: string) => void;
  onZrus: (u: Uloha) => void;
  onPridajPod: (u: Uloha, co: string, termin?: number) => void;
  onZmazPod: (u: Uloha, podId: string) => void;
  onPochovaj: (h: Hrob) => void;
};

export function textVeku(v: number) {
  return v < 0.05 ? 'mladá' : v < 0.4 ? 'dospelá' : v < 0.8 ? 'starne' : 'stará';
}

export function KartaJasterice({ uloha, hrob, data, now, onZavri, akcie }: {
  uloha: Uloha | null; hrob: Hrob | null; data: DataV2; now: number; onZavri: () => void; akcie: AkcieKarty;
}) {
  const seed = uloha?.jasterica.seed ?? hrob?.seed ?? 0;
  const genom = useMemo(() => makeGenom(seed), [seed]);
  const [potvrd, setPotvrd] = useState(false);
  const [novaPod, setNovaPod] = useState('');
  const [dni, setDni] = useState<number | null>(null);
  const [hodina, setHodina] = useState(18);
  if (!uloha && !hrob) return null;
  const zavri = () => { setPotvrd(false); setNovaPod(''); onZavri(); };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={zavri}>
      <Pressable style={st.backdrop} onPress={zavri}>
        <Pressable style={st.sheet} onPress={() => {}}>
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
            {hrob ? (
              <>
                <Text style={st.nadpis}>✝ {hrob.meno}</Text>
                <Text style={[st.tichy, { marginTop: 4 }]}>
                  Vychladla {new Date(hrob.zomrela).toLocaleDateString('sk-SK')}. Príčina: {hrob.pricina}.
                </Text>
                {hrob.uloha && <Text style={[st.text, { marginTop: 10 }]}>Patrila k úlohe „{hrob.uloha}“. Úloha ostáva, má nové vajíčko.</Text>}
                {hrob.pochovana === undefined ? (
                  <>
                    <Text style={[st.text, { marginTop: 10 }]}>Leží na chrbte v teráriu. Chyť ju prstom a prenes do jamy vpravo dole.</Text>
                    <Tlacidlo druh="tiche" text="Pochovať bez prenášania" onPress={() => { akcie.onPochovaj(hrob); zavri(); }} style={{ marginTop: 16 }} />
                  </>
                ) : (
                  <Text style={[st.tichy, { marginTop: 10 }]}>Pochovaná {new Date(hrob.pochovana).toLocaleDateString('sk-SK')}. Náhrobok je vo Vitríne.</Text>
                )}
              </>
            ) : uloha ? (
              <Obsah u={uloha} data={data} now={now} genom={genom} />
            ) : null}

            {uloha && (
              <>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <Tlacidlo text={uloha.jasterica.vylahnuta === undefined ? '▶ Začínam (vyliahne sa)' : '▶ Začínam'} onPress={() => { akcie.onZacni(uloha); zavri(); }} style={{ flex: 2 }} />
                  <Tlacidlo druh="tiche" text={uloha.typ === 'oblast' ? '✓ Sedenie' : '✓ Hotovo'} onPress={() => { akcie.onHotovo(uloha); zavri(); }} style={{ flex: 1 }} />
                </View>

                {uloha.typ === 'oblast' && (
                  <>
                    <Text style={st.sekcia}>Podúlohy</Text>
                    {uloha.podulohy.length === 0 && <Text style={st.tichy}>Zatiaľ žiadne. Celá oblasť sa dá robiť aj bez nich.</Text>}
                    {uloha.podulohy.map((p) => (
                      <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={[st.text, p.hotovo !== undefined && { color: UI.textTichy, textDecorationLine: 'line-through' }]}>{p.co}</Text>
                          {p.termin !== undefined && p.hotovo === undefined && (
                            <Text style={[st.tichy, p.termin < now && { color: UI.teplo }]}>{p.termin < now ? formatLate(p.termin, now) : formatDue(p.termin, now)}</Text>
                          )}
                        </View>
                        {p.hotovo === undefined ? (
                          <>
                            <Cip text="▶" label={`Začínam: ${p.co}`} on={false} onPress={() => { akcie.onZacni(uloha, p.id); zavri(); }} />
                            <Cip text="✓" label={`Hotovo: ${p.co}`} on={false} onPress={() => akcie.onHotovo(uloha, p.id)} />
                          </>
                        ) : null}
                        <Cip text="✕" label={`Zmazať podúlohu: ${p.co}`} on={false} onPress={() => akcie.onZmazPod(uloha, p.id)} />
                      </View>
                    ))}
                    <TextInput style={[st.input, { marginTop: 4 }]} value={novaPod} onChangeText={setNovaPod} placeholder="nová podúloha" placeholderTextColor={UI.textTichy} />
                    <View style={{ marginTop: 8 }}>
                      <VyberTerminu dni={dni} hodina={hodina} setDni={setDni} setHodina={setHodina} bezTerminu />
                    </View>
                    <Tlacidlo druh="tiche" text="+ Pridať podúlohu" disabled={!novaPod.trim()} style={{ marginTop: 8 }}
                      onPress={() => { akcie.onPridajPod(uloha, novaPod, terminZ(dni, hodina)); setNovaPod(''); setDni(null); }} />
                  </>
                )}

                <Tlacidlo
                  druh="nebezpecne" style={{ marginTop: 22 }}
                  text={potvrd ? 'Naozaj? Ťukni ešte raz.' : uloha.typ === 'oblast' ? 'Uzavrieť oblasť (odíde s trofejou)' : uloha.jasterica.vylahnuta === undefined ? 'Zrušiť úlohu (vajíčko zmizne)' : 'Zrušiť úlohu (odíde bez trofeje)'}
                  onPress={() => { if (potvrd) { akcie.onZrus(uloha); zavri(); } else setPotvrd(true); }}
                />
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Obsah({ u, data, now, genom }: { u: Uloha; data: DataV2; now: number; genom: ReturnType<typeof makeGenom> }) {
  const vajicko = u.jasterica.vylahnuta === undefined;
  const t = teplotaAt(u, data.pauzy, now);
  const v = vekAt(u, data.pauzy, now);
  const noc = denNoc(new Date(now), data.rozvrh, null).noc;
  const mesk = zmeskane(u, now);
  return (
    <>
      <Text style={st.nadpis}>{vajicko ? `🥚 ${u.jasterica.meno} (vo vajíčku)` : u.jasterica.meno}</Text>
      <Text style={[st.tichy, { marginTop: 2 }]}>
        {u.typ === 'oblast' ? 'Oblasť' : 'Úloha'}: „{u.nazov}“{u.ked ? ` · keď ${u.ked}` : ''}
      </Text>
      {u.typ === 'jednorazova' && u.termin !== undefined && (
        <Text style={[st.tichy, mesk > 0 && { color: UI.teplo }]}>{mesk > 0 ? formatLate(u.termin, now) : `termín ${formatDue(u.termin, now)}`}</Text>
      )}
      <Karta style={{ marginTop: 12 }}>
        <Text style={[st.text, { fontStyle: 'italic' }]}>„{hlaska(u, t, noc, !!aktivnaPauza(data, now), now)}“</Text>
      </Karta>
      {!vajicko && (
        <View style={{ marginTop: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={st.tichy}>Teplota</Text>
            <Text style={[st.text, { color: farbaTeploty(t), fontFamily: F.tucne }]}>{stupne(t)} °C</Text>
          </View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: UI.olovo, marginTop: 4, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(3, t * 100)}%`, height: '100%', backgroundColor: farbaTeploty(t) }} />
          </View>
          <Text style={[st.tichy, { marginTop: 6 }]}>Vek: {textVeku(v)}</Text>
        </View>
      )}
      <Text style={st.sekcia}>Rodný list</Text>
      <Text style={st.tichy}>
        {genom.rodnyList.hmotnost} g · {genom.rodnyList.znamenie} · {genom.rodnyList.priNarodeni}
      </Text>
      <Text style={[st.tichy, { marginTop: 4 }]}>{genom.rodnyList.poznamka}</Text>
      <Text style={[st.tichy, { marginTop: 4 }]}>Povaha: {dominantne(genom.osobnost, 3).map((c) => CRTA[c]).join(', ')}</Text>
    </>
  );
}
