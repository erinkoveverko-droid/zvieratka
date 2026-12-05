// ▶ Začínam: 2 minúty. Potom môžeš pokojne prestať — začať je to najťažšie.
import { F } from '../art/ui';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Tlacidlo, UI } from './spolocne';

export type CoBezi = { ulohaId: string; podId?: string; co: string; meno: string; liahnutie: boolean };

const SEKUND = 120;

export function Zacinam({ beh, onZavri, onHotovo }: { beh: CoBezi | null; onZavri: () => void; onHotovo: (b: CoBezi) => void }) {
  const [od, setOd] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!beh) return;
    setOd(Date.now());
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [beh]);
  if (!beh) return null;
  const zostava = Math.max(0, SEKUND - Math.floor((now - od) / 1000));
  const koniec = zostava === 0;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onZavri}>
      <View style={s.backdrop}>
        <View style={s.karta}>
          {beh.liahnutie && <Text style={s.liahnutie}>🥚 → 🦎 {beh.meno} sa vyliahla.</Text>}
          <Text style={s.co} numberOfLines={3}>{beh.co}</Text>
          {!koniec ? (
            <>
              <Text style={s.cas}>{Math.floor(zostava / 60)}:{String(zostava % 60).padStart(2, '0')}</Text>
              <Text style={s.hint}>Dve minúty. Potom môžeš prestať. {beh.meno} sa medzitým hreje.</Text>
              <Tlacidlo druh="tiche" text="Zavrieť (začaté sa počíta)" onPress={onZavri} />
            </>
          ) : (
            <>
              <Text style={s.cas}>✓</Text>
              <Text style={s.hint}>Začal si. To bola tá ťažká časť. Ideš ďalej, alebo hotovo?</Text>
              <Tlacidlo text="Hotovo" onPress={() => onHotovo(beh)} style={{ marginBottom: 8 }} />
              <Tlacidlo druh="tiche" text="Pokračujem" onPress={onZavri} />
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
  karta: { backgroundColor: UI.karta, borderRadius: 24, borderWidth: 2, borderColor: UI.olovo, padding: 22, alignSelf: 'stretch' },
  liahnutie: { color: UI.akcent, fontFamily: F.text, fontSize: 15, textAlign: 'center', marginBottom: 8 },
  co: { color: UI.text, fontSize: 20, fontFamily: F.nadpis, textAlign: 'center' },
  cas: { color: UI.akcent, fontSize: 64, fontFamily: F.tucne, textAlign: 'center', marginVertical: 12, fontVariant: ['tabular-nums'] },
  hint: { color: UI.textTichy, fontFamily: F.text, fontSize: 15, textAlign: 'center', lineHeight: 21, marginBottom: 16 },
});
