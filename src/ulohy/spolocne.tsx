// Fáza 4: spoločné kúsky UI v smere „Kostolná noc“ (tmavé olovo, sklíčka, jantárový akcent).
import { F } from '../art/ui';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { smer, TVAR } from '../art/ui';
import type { Uloha } from '../model';
import { PRAHY, stupne } from '../logic/teplota';

export const UI = smer();

export function Tlacidlo({ text, onPress, druh = 'hlavne', style, disabled }: {
  text: string; onPress: () => void; druh?: 'hlavne' | 'tiche' | 'nebezpecne'; style?: ViewStyle; disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        st.btn,
        druh === 'hlavne' && { backgroundColor: UI.akcent },
        druh === 'tiche' && { backgroundColor: UI.karta },
        druh === 'nebezpecne' && { backgroundColor: '#3a1d1d' },
        (pressed || disabled) && { opacity: 0.6 },
        style,
      ]}
    >
      <Text style={[st.btnText, druh === 'hlavne' ? { color: UI.olovo } : { color: UI.text }]}>{text}</Text>
    </Pressable>
  );
}

/** Čip je vizuálne 36 dp, dotyková plocha cez hitSlop 48 dp (Fáza 10, prístupnosť). `label` = pre čítačku pri ikonách (▶ ✓ ✕). */
export function Cip({ text, on, onPress, label }: { text: string; on: boolean; onPress: () => void; label?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} hitSlop={6} onPress={onPress} style={[st.chip, on && { backgroundColor: UI.akcent }]}>
      <Text style={[st.chipText, on && { color: UI.olovo, fontFamily: F.tucne }]}>{text}</Text>
    </Pressable>
  );
}

export function Karta({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[st.karta, style]}>{children}</View>;
}

export function farbaTeploty(t: number) {
  return t < PRAHY.studena ? UI.chlad : t < PRAHY.chladna ? '#b9a27a' : UI.teplo;
}

/** „31 °C“ alebo „vajíčko“ */
export function stavTeploty(u: Uloha, t: number) {
  return u.jasterica.vylahnuta === undefined ? 'vajíčko' : `${stupne(t)} °C`;
}

export const st = StyleSheet.create({
  btn: { minHeight: TVAR.dotyk, borderRadius: TVAR.polomer, borderWidth: TVAR.olovo, borderColor: UI.olovo, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 16, fontFamily: F.tucne },
  chip: { paddingHorizontal: 12, paddingVertical: 8, minHeight: 36, borderRadius: 16, borderWidth: 1.5, borderColor: UI.olovo, backgroundColor: UI.karta, justifyContent: 'center' },
  chipText: { color: UI.text, fontFamily: F.text, fontSize: 14 },
  karta: { backgroundColor: UI.karta, borderRadius: TVAR.polomer, borderWidth: TVAR.olovo, borderColor: UI.olovo, padding: 14 },
  nadpis: { color: UI.text, fontSize: 22, fontFamily: F.nadpis },
  sekcia: { color: UI.textTichy, fontSize: 13, fontFamily: F.tucne, letterSpacing: 1, textTransform: 'uppercase', marginTop: 18, marginBottom: 8 },
  text: { color: UI.text, fontFamily: F.text, fontSize: 16 },
  tichy: { color: UI.textTichy, fontFamily: F.text, fontSize: 14 },
  input: { backgroundColor: UI.pozadie, color: UI.text, borderRadius: 12, borderWidth: 1.5, borderColor: UI.olovo, paddingHorizontal: 12, paddingVertical: 10, fontFamily: F.text, fontSize: 16 },
  riadok: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: UI.pozadie, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: TVAR.olovo, borderColor: UI.olovo, maxHeight: '90%' },
});
