// Fáza 6: tab „Vitrína“ — trofeje (vitrážové medailóny jašteríc na slobode) a cintorín s náhrobkami.
// Trofej: ťuk → detail so svetelným efektom a „Uložiť obrázok“ (PNG 1000 × 1250).
import { F } from '../art/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Canvas, Picture, Skia, createPicture, useTypeface, type SkPicture } from '@shopify/react-native-skia';
import type { DataV2, Hrob, Trofej } from '../model';
import { makeJasterica, type Jasterica } from '../creature/lizard';
import { TROFEJ_H, TROFEJ_W, kresliLesk, kresliTrofej, type PismaTrofeje } from '../render/trofej';
import { paleta } from '../art/palettes';
import { skloPri } from '../art/palettes';
import { mix } from '../art/color';
import { makeGenom } from '../creature/genome';
import { dlzkaZivota, epitaf, obdobie, uspechTrofeje } from '../logic/pamat';
import { Tlacidlo, UI, st } from '../ulohy/spolocne';
import { ulozPng } from './ulozObrazok';

export type VitrinaProps = { data: DataV2; now: number; cast?: 'trofeje' | 'cintorin' };

const kes = new Map<number, Jasterica>();
const jasterica = (seed: number) => {
  let j = kes.get(seed);
  if (!j) { j = makeJasterica(seed); kes.set(seed, j); }
  return j;
};

function usePisma(): PismaTrofeje {
  const nadpis = useTypeface(require('../../assets/fonts/Fraunces_600SemiBold.ttf'));
  const kurziva = useTypeface(require('../../assets/fonts/Fraunces_400Regular_Italic.ttf'));
  return useMemo(() => ({ nadpis, kurziva }), [nadpis, kurziva]);
}

function obrazTrofeje(t: Trofej, pisma: PismaTrofeje, w: number): SkPicture {
  const m = w / TROFEJ_W;
  return createPicture((c) => {
    c.scale(m, m);
    kresliTrofej(c, t, jasterica(t.seed), pisma);
  }, Skia.XYWHRect(0, 0, w, TROFEJ_H * m));
}

export default function VitrinaScreen({ data, now, cast: start = 'trofeje' }: VitrinaProps) {
  const [cast, setCast] = useState(start);
  const [detail, setDetail] = useState<Trofej | null>(null);
  const pisma = usePisma();
  const { width } = useWindowDimensions();
  const sirka = Math.min(width, 560);
  const palec = Math.floor((sirka - 16 * 2 - 12) / 2);

  const trofeje = useMemo(() => [...data.trofeje].reverse(), [data.trofeje]);
  const hroby = useMemo(() => [...data.hroby].reverse(), [data.hroby]);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.prepinac}>
        <Pressable onPress={() => setCast('trofeje')} style={[s.seg, cast === 'trofeje' && s.segOn]} accessibilityRole="tab" accessibilityState={{ selected: cast === 'trofeje' }}>
          <Text style={[s.segText, cast === 'trofeje' && s.segTextOn]}>Trofeje ({trofeje.length})</Text>
        </Pressable>
        <Pressable onPress={() => setCast('cintorin')} style={[s.seg, cast === 'cintorin' && s.segOn]} accessibilityRole="tab" accessibilityState={{ selected: cast === 'cintorin' }}>
          <Text style={[s.segText, cast === 'cintorin' && s.segTextOn]}>Cintorín ({hroby.length})</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {cast === 'trofeje' ? (
          <>
            <Text style={st.tichy}>
              {trofeje.length ? 'Jašterice, ktoré odišli na slobodu, lebo si veci dotiahol. Ťukni a pozri sa zblízka.' : 'Vitrína je prázdna. Dokonči jednorazovú úlohu a jej jašterica tu nechá trofej.'}
            </Text>
            <View style={s.mriezka}>
              {trofeje.map((t) => <Palec key={t.id} t={t} w={palec} pisma={pisma} onPress={() => setDetail(t)} />)}
            </View>
          </>
        ) : (
          <>
            <Text style={st.tichy}>{hroby.length ? 'Tu ležia tie, ktoré vychladli. Nesú to statočne.' : 'Prázdny. Nech to tak ostane.'}</Text>
            <View style={s.mriezka}>
              {hroby.map((h) => <Nahrobok key={h.id} h={h} w={palec} />)}
            </View>
            {data.v1?.pet && data.v1.pet.diedAt === undefined && (
              <Text style={[st.tichy, { marginTop: 12 }]}>{data.v1.pet.name} (v1) nie je tu. Odišlo do dôchodku a nechce nič robiť.</Text>
            )}
          </>
        )}
      </ScrollView>
      {detail && <Detail t={detail} pisma={pisma} onZavri={() => setDetail(null)} now={now} />}
    </View>
  );
}

function Palec({ t, w, pisma, onPress }: { t: Trofej; w: number; pisma: PismaTrofeje; onPress: () => void }) {
  const pic = useMemo(() => obrazTrofeje(t, pisma, w), [t, pisma, w]);
  const h = Math.round((w * TROFEJ_H) / TROFEJ_W);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Trofej ${t.meno}, ${t.uloha}`} style={{ width: w }}>
      <View style={[s.ram, { width: w, height: h }]}>
        <Canvas style={{ width: w, height: h }}>
          <Picture picture={pic} />
        </Canvas>
      </View>
    </Pressable>
  );
}

function Detail({ t, pisma, onZavri }: { t: Trofej; pisma: PismaTrofeje; onZavri: () => void; now: number }) {
  const { width, height } = useWindowDimensions();
  const w = Math.min(width - 24, (height - 170) * (TROFEJ_W / TROFEJ_H), 640);
  const h = (w * TROFEJ_H) / TROFEJ_W;
  const zaklad = useMemo(() => obrazTrofeje(t, pisma, w), [t, pisma, w]);
  const [lesk, setLesk] = useState<SkPicture | null>(null);
  const [sprava, setSprava] = useState<string | null>(null);
  const zije = useRef(true);

  // svetelný pás: 1,4 s pri ~30 FPS, potom 4 s ticho (žiadne kreslenie)
  useEffect(() => {
    zije.current = true;
    let timer: ReturnType<typeof setTimeout>;
    let od = Date.now();
    const m = w / TROFEJ_W;
    const krok = () => {
      if (!zije.current) return;
      const u = (Date.now() - od) / 1400;
      if (u > 1) {
        setLesk(null);
        timer = setTimeout(() => { od = Date.now(); krok(); }, 4000);
        return;
      }
      setLesk(createPicture((c) => { c.scale(m, m); kresliLesk(c, t.seed, u); }, Skia.XYWHRect(0, 0, w, h)));
      timer = setTimeout(krok, 33);
    };
    timer = setTimeout(krok, 300);
    return () => { zije.current = false; clearTimeout(timer); };
  }, [t, w, h]);

  const uloz = async () => {
    try {
      const surf = Skia.Surface.Make(TROFEJ_W, TROFEJ_H) ?? Skia.Surface.MakeOffscreen(TROFEJ_W, TROFEJ_H);
      if (!surf) throw new Error('surface');
      const c = surf.getCanvas();
      kresliTrofej(c, t, jasterica(t.seed), pisma);
      kresliLesk(c, t.seed, 0.62);
      surf.flush();
      const bytes = surf.makeImageSnapshot().encodeToBytes();
      const meno = t.meno.normalize('NFD').replace(/[^\w]/g, '').toLowerCase() || 'jasterica';
      setSprava(await ulozPng(bytes, `trofej-${meno}.png`));
    } catch {
      setSprava('Nepodarilo sa uložiť. Sklo je krehké.');
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onZavri}>
      <View style={s.detail}>
        <Canvas style={{ width: w, height: h }} accessibilityLabel={`Trofej ${t.meno}: ${t.uloha}, ${uspechTrofeje(t)}`}>
          <Picture picture={zaklad} />
          {lesk && <Picture picture={lesk} />}
        </Canvas>
        <Text style={[st.tichy, { marginTop: 8, textAlign: 'center' }]}>
          {t.meno} · „{t.uloha}“ · {obdobie(t.narodena, t.odisla)} · žila {dlzkaZivota(t.narodena, t.odisla)}
        </Text>
        {sprava && <Text style={[st.text, { marginTop: 6, textAlign: 'center' }]}>{sprava}</Text>}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, alignSelf: 'stretch', paddingHorizontal: 12 }}>
          <Tlacidlo text="Uložiť obrázok" onPress={uloz} style={{ flex: 1 }} disabled={!pisma.nadpis} />
          <Tlacidlo druh="tiche" text="Zavrieť" onPress={onZavri} style={{ flex: 1 }} />
        </View>
      </View>
    </Modal>
  );
}

/** Náhrobok: vychladnuté sklo jej palety v olovenom ráme, krížik, meno, dátumy, príčina, epitaf. */
function Nahrobok({ h, w }: { h: Hrob; w: number }) {
  const p = paleta(makeGenom(h.seed).paletaId);
  const sklo = mix(skloPri(p?.sklo[0] ?? '#8a8478', 0.1, 1), '#d9d4e2', 0.45);
  const lezi = h.pochovana === undefined;
  return (
    <View style={{ width: w, alignItems: 'center' }} accessibilityLabel={`Hrob: ${h.meno}, ${h.pricina}`}>
      <View style={[s.kamen, { backgroundColor: sklo }, lezi && { borderStyle: 'dashed', opacity: 0.75 }]}>
        <View style={s.kriz}>
          <View style={s.krizV} />
          <View style={s.krizH} />
        </View>
        <Text style={s.meno} numberOfLines={1}>{h.meno}{h.zV1 ? ' (v1)' : ''}</Text>
        <Text style={s.datum}>{obdobie(h.narodena, h.zomrela)}</Text>
        <Text style={s.pricina} numberOfLines={3}>{h.pricina}</Text>
        <Text style={s.epitaf} numberOfLines={3}>{lezi ? 'Ešte leží v teráriu. Prenes ju do jamy.' : epitaf(h)}</Text>
      </View>
      <View style={s.hlina} />
    </View>
  );
}

const TMAVY = '#17161a';
const s = StyleSheet.create({
  prepinac: { flexDirection: 'row', margin: 16, marginBottom: 0, borderWidth: 2, borderColor: UI.olovo, borderRadius: 14, overflow: 'hidden' },
  seg: { flex: 1, paddingVertical: 10, alignItems: 'center', backgroundColor: UI.karta, minHeight: 44, justifyContent: 'center' },
  segOn: { backgroundColor: UI.akcent },
  segText: { color: UI.text, fontSize: 15, fontFamily: F.tucne },
  segTextOn: { color: UI.olovo, fontFamily: F.tucne },
  mriezka: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 },
  ram: { borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: UI.olovo, backgroundColor: '#08080b' },
  detail: { flex: 1, backgroundColor: 'rgba(5,5,8,0.94)', alignItems: 'center', justifyContent: 'center', padding: 12 },
  kamen: {
    width: '100%', minHeight: 210, borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 6, borderBottomRightRadius: 6,
    borderWidth: 4, borderColor: TMAVY, alignItems: 'center', paddingTop: 22, paddingHorizontal: 12, paddingBottom: 12,
  },
  kriz: { width: 22, height: 30, marginBottom: 8 },
  krizV: { position: 'absolute', left: 8, top: 0, width: 6, height: 30, backgroundColor: TMAVY, borderRadius: 2 },
  krizH: { position: 'absolute', left: 0, top: 8, width: 22, height: 6, backgroundColor: TMAVY, borderRadius: 2 },
  meno: { color: TMAVY, fontSize: 17, fontFamily: F.nadpis },
  datum: { color: '#2e2b33', fontFamily: F.text, fontSize: 12, marginTop: 2 },
  pricina: { color: '#2e2b33', fontFamily: F.kurziva, fontSize: 12, marginTop: 6, textAlign: 'center' },
  epitaf: { color: TMAVY, fontFamily: F.text, fontSize: 13, marginTop: 8, textAlign: 'center' },
  hlina: { width: '112%', height: 14, borderRadius: 8, backgroundColor: '#4a3322', marginTop: -4, borderWidth: 2, borderColor: TMAVY },
});
