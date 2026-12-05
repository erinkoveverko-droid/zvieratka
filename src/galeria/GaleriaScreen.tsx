// Fáza 2: debug galéria — 24 náhodných jašteríc, posuvníky teploty a veku.
// Generuje sa po jednej (UI nezamrzne), meria sa čas generovania.
import { F } from '../art/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Canvas, Picture, Skia, createPicture, type SkCanvas } from '@shopify/react-native-skia';
import { makeJasterica, type Jasterica } from '../creature/lizard';
import { CRTY, dominantne } from '../creature/genome';
import { kresliJastericu, skloObrazok } from '../render/jasterica';
import { smer } from '../art/ui';
import { newSeed } from '../logic/random';

const POCET = 24;
const MEDZERA = 12;
const UI = smer();

const NAZVY_CRT: Record<string, string> = {
  lenivost: 'lenivosť', zvedavost: 'zvedavosť', odvaha: 'odvaha', spolocenskost: 'spoločenskosť',
  zravost: 'žravosť', nervozita: 'nervozita', marnivost: 'márnivosť', tvrdohlavost: 'tvrdohlavosť',
};
const NAZVY_VZOROV: Record<string, string> = { pasy: 'pásy', skvrny: 'škvrny', oka: 'oká', labyrint: 'labyrint', mramor: 'mramor' };

/** Otočí jaštericu po uhlopriečke (hlava hore vpravo) a zmestí ju do štvorca. */
function umiestnenie(j: Jasterica, strana: number) {
  const k = j.kostra;
  const hlava = k.stavce[0];
  const panva = k.stavce[Math.round(k.panva / k.ds)];
  const uhol = (3 * Math.PI) / 4 - Math.atan2(panva.y - hlava.y, panva.x - hlava.x);
  const cos = Math.cos(uhol);
  const sin = Math.sin(uhol);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x: number, y: number, m: number) => {
    const rx = x * cos - y * sin;
    const ry = x * sin + y * cos;
    x0 = Math.min(x0, rx - m); x1 = Math.max(x1, rx + m);
    y0 = Math.min(y0, ry - m); y1 = Math.max(y1, ry + m);
  };
  k.stavce.forEach((st, i) => add(st.x, st.y, k.r[i] + 2));
  k.nohy.forEach((n) => n.prsty.forEach((p) => add(p.b.x, p.b.y, 2)));
  [...k.pod, ...k.nad].forEach((q) => q.pts.forEach((p) => add(p.x, p.y, 1)));
  const okraj = 10;
  const m = Math.min((strana - 2 * okraj) / (x1 - x0), (strana - 2 * okraj) / (y1 - y0));
  return { uhol, m, tx: strana / 2 - ((x0 + x1) / 2) * m, ty: strana / 2 - ((y0 + y1) / 2) * m };
}

function Posuvnik({ nazov, hodnota, onZmena, testID }: { nazov: string; hodnota: number; onZmena: (v: number) => void; testID?: string }) {
  const [sirka, setSirka] = useState(1);
  const [lokalna, setLokalna] = useState(hodnota);
  const ref = useRef({ sirka, onZmena, x0: 0 });
  ref.current.sirka = sirka;
  ref.current.onZmena = onZmena;
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          ref.current.x0 = e.nativeEvent.locationX;
          setLokalna(Math.min(1, Math.max(0, ref.current.x0 / ref.current.sirka)));
        },
        onPanResponderMove: (_, g) => setLokalna(Math.min(1, Math.max(0, (ref.current.x0 + g.dx) / ref.current.sirka))),
        onPanResponderRelease: (_, g) => ref.current.onZmena(Math.min(1, Math.max(0, (ref.current.x0 + g.dx) / ref.current.sirka))),
      }),
    [],
  );
  return (
    <View style={s.posRiadok}>
      <Text style={s.posNazov}>{nazov} {lokalna.toFixed(2)}</Text>
      <View testID={testID} style={s.posDraha} onLayout={(e) => setSirka(e.nativeEvent.layout.width)} {...pan.panHandlers}>
        <View pointerEvents="none" style={[s.posVypln, { width: `${lokalna * 100}%` }]} />
        <View pointerEvents="none" style={[s.posGulka, { left: lokalna * sirka - 11 }]} />
      </View>
    </View>
  );
}

function kresbaKarty(j: Jasterica, strana: number, teplota: number, vek: number) {
  const img = skloObrazok(j, teplota, vek);
  const u = umiestnenie(j, strana);
  return (c: SkCanvas) => {
    if (!img) return;
    c.save();
    c.translate(u.tx, u.ty);
    c.scale(u.m, u.m);
    c.rotate((u.uhol * 180) / Math.PI, 0, 0);
    kresliJastericu(c, j, img, teplota, vek);
    c.restore();
  };
}

function Karta({ j, strana, vyska, vybrana, onPress }: { j: Jasterica; strana: number; vyska: number; vybrana: boolean; onPress: () => void }) {
  const g = j.genom;
  return (
    <Pressable onPress={onPress} style={[s.karta, { width: strana, height: vyska }, vybrana && s.kartaVybrana]}>
      <View style={{ height: strana - 4 }} />
      <Text style={s.meno} numberOfLines={1}>{g.meno}</Text>
      <Text style={s.drobne} numberOfLines={1}>{j.sklo.paleta.nazov} · {NAZVY_VZOROV[g.vzor]} · {j.ms.toFixed(0)} ms</Text>
    </Pressable>
  );
}

function Detail({ j }: { j: Jasterica }) {
  const g = j.genom;
  const t = g.telo;
  return (
    <View style={s.detail}>
      <Text style={s.meno}>{g.meno}</Text>
      <Text style={s.drobne}>
        Rodný list · {g.rodnyList.hmotnost} g · znamenie: {g.rodnyList.znamenie} · semienko {g.seed}
      </Text>
      <Text style={s.text}>{g.rodnyList.priNarodeni}</Text>
      <Text style={s.text}>{g.rodnyList.poznamka}</Text>
      <Text style={[s.drobne, { marginTop: 6 }]}>
        Povaha: {dominantne(g.osobnost).map((c) => NAZVY_CRT[c]).join(', ')}
      </Text>
      {CRTY.map((c) => (
        <View key={c} style={s.crta}>
          <Text style={[s.drobne, { width: 110 }]}>{NAZVY_CRT[c]}</Text>
          <View style={s.crtaDraha}><View style={[s.crtaVypln, { width: `${g.osobnost[c] * 100}%` }]} /></View>
        </View>
      ))}
      <Text style={[s.drobne, { marginTop: 6 }]}>
        hlava {t.tvarHlavy} · prsty {t.pocetPrstov} · hrebeň {t.hreben ? 'áno' : '–'} · ostne {t.ostne || '–'} · golier {t.golier ? 'áno' : '–'} · rohy {t.rohy || '–'} · chvost ×{t.pomerChvosta}
      </Text>
    </View>
  );
}

export default function GaleriaScreen() {
  const { width } = useWindowDimensions();
  const [zaklad, setZaklad] = useState(20261204);
  const [jasterice, setJasterice] = useState<Jasterica[]>([]);
  const [teplota, setTeplota] = useState(0.6);
  const [vek, setVek] = useState(0);
  const [vybrana, setVybrana] = useState<number | null>(null);

  useEffect(() => {
    let zrusene = false;
    setJasterice([]);
    setVybrana(null);
    const dalsia = (i: number) => {
      if (zrusene || i >= POCET) return;
      const j = makeJasterica(zaklad + i * 7919);
      setJasterice((a) => [...a, j]);
      setTimeout(() => dalsia(i + 1), 0);
    };
    const t = setTimeout(() => dalsia(0), 0);
    return () => { zrusene = true; clearTimeout(t); };
  }, [zaklad]);

  const casy = jasterice.map((j) => j.ms);
  const priemer = casy.length ? casy.reduce((a, b) => a + b, 0) / casy.length : 0;
  const max = casy.length ? Math.max(...casy) : 0;
  const strana = Math.floor((Math.min(width, 700) - 12 * 3) / 2);
  // Jedno plátno pre celú mriežku (web má limit ~16 WebGL plátien, mobil šetrí pamäť).
  const VYSKA_KARTY = strana + 48;
  const sirkaMriezky = strana * 2 + MEDZERA;
  const vyskaMriezky = Math.ceil(POCET / 2) * (VYSKA_KARTY + MEDZERA);
  const kresby = useMemo(
    () => jasterice.map((j) => kresbaKarty(j, strana, teplota, vek)),
    [jasterice, strana, teplota, vek],
  );
  const obraz = useMemo(() => {
    if (!kresby.length) return null;
    return createPicture((c) => {
      const pozadie = Skia.Paint();
      pozadie.setColor(Skia.Color(UI.terarium));
      kresby.forEach((kresli, i) => {
        const x = (i % 2) * (strana + MEDZERA);
        const y = Math.floor(i / 2) * (VYSKA_KARTY + MEDZERA);
        c.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, y, strana, VYSKA_KARTY), 14, 14), pozadie);
        c.save();
        c.translate(x, y);
        kresli(c);
        c.restore();
      });
    }, Skia.XYWHRect(0, 0, sirkaMriezky, vyskaMriezky));
  }, [kresby, strana, sirkaMriezky, vyskaMriezky, VYSKA_KARTY]);

  return (
    <ScrollView style={s.obrazovka} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Text style={s.nadpis}>Galéria jašteríc</Text>
      <Text testID="gen" style={s.drobne}>
        {jasterice.length}/{POCET} · generovanie Ø {priemer.toFixed(0)} ms, max {max.toFixed(0)} ms (cieľ &lt; 300)
      </Text>
      <Posuvnik nazov="Teplota" hodnota={teplota} onZmena={setTeplota} testID="teplota" />
      <Posuvnik nazov="Vek" hodnota={vek} onZmena={setVek} testID="vek" />
      <Pressable style={s.tlacidlo} onPress={() => setZaklad(newSeed())}>
        <Text style={s.tlacidloText}>Nové semienka</Text>
      </Pressable>
      {vybrana !== null && jasterice[vybrana] && <Detail j={jasterice[vybrana]} />}
      <View>
        {obraz && (
          <Canvas pointerEvents="none" style={{ position: 'absolute', left: 0, top: 12, width: sirkaMriezky, height: vyskaMriezky }}>
            <Picture picture={obraz} />
          </Canvas>
        )}
        <View style={s.mriezka}>
          {jasterice.map((j, i) => (
            <Karta key={j.genom.seed} j={j} strana={strana} vyska={VYSKA_KARTY} vybrana={vybrana === i} onPress={() => setVybrana(vybrana === i ? null : i)} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  obrazovka: { flex: 1, backgroundColor: UI.pozadie },
  nadpis: { color: UI.text, fontSize: 22, fontFamily: F.nadpis, marginBottom: 4 },
  text: { color: UI.text, fontFamily: F.text, fontSize: 15, marginTop: 2 },
  drobne: { color: UI.textTichy, fontFamily: F.text, fontSize: 12 },
  meno: { color: UI.text, fontSize: 16, fontFamily: F.nadpis, marginTop: 4 },
  mriezka: { flexDirection: 'row', flexWrap: 'wrap', gap: MEDZERA, marginTop: 12 },
  karta: { borderRadius: 14, borderWidth: 2, borderColor: UI.olovo, overflow: 'hidden', paddingHorizontal: 8, paddingBottom: 6 },
  kartaVybrana: { borderColor: UI.akcent },
  detail: { backgroundColor: UI.karta, borderRadius: 14, padding: 12, marginTop: 12, borderWidth: 2, borderColor: UI.olovo },
  crta: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  crtaDraha: { flex: 1, height: 6, backgroundColor: UI.olovo, borderRadius: 3 },
  crtaVypln: { height: 6, backgroundColor: UI.akcent, borderRadius: 3 },
  posRiadok: { marginTop: 10 },
  posNazov: { color: UI.text, fontFamily: F.text, fontSize: 14, marginBottom: 6 },
  posDraha: { height: 44, justifyContent: 'center' },
  posVypln: { position: 'absolute', left: 0, height: 6, backgroundColor: UI.akcent, borderRadius: 3 },
  posGulka: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: UI.text, borderWidth: 2, borderColor: UI.olovo },
  tlacidlo: { marginTop: 10, alignSelf: 'flex-start', paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: 14, borderWidth: 2, borderColor: UI.olovo, backgroundColor: UI.karta },
  tlacidloText: { color: UI.text, fontFamily: F.text, fontSize: 15 },
});
