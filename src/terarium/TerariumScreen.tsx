// Fáza 3: terárium — 5 jašteríc žije (chôdza, nohy, vlnenie, správanie, deň/noc).
// Slučka cez setTimeout: 30 FPS pri pohybe, 10 FPS v pokoji, na pozadí stop.
// Ovládače dole sú testovacie (čas, teplota, vek, spánok), kým nie je Fáza 4.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Canvas, Picture, Skia, createPicture, type SkCanvas, type SkImage, type SkPicture } from '@shopify/react-native-skia';
import { makeJasterica } from '../creature/lizard';
import { makeSvet, makeZviera, krokTerarium, cielFps, type Svet, type Zviera, type Cinnost, type Okolie } from '../creature/behavior';
import { napozuj } from '../creature/motion';
import { makeFpsMeter } from '../creature/chain';
import { kresliJastericu, kresliTien, skloObrazok } from '../render/jasterica';
import { denNoc } from '../logic/dennoc';
import { rng } from '../logic/random';
import { smer } from '../art/ui';

const UI = smer();
const SEMIENKA = [4101, 7723, 9182, 1337, 5550];
const SIRKA_SVETA = 540; // jednotky jašterice na šírku obrazovky

const POPIS: Record<Cinnost, string> = {
  tulanie: 'túla sa', pauza: 'premýšľa', vyhrievanie: 'vyhrieva sa', ukryt: 'schováva sa',
  spanok: 'spí', skumanie: 'okukuje suseda', utek: 'uteká',
};

type Cas = 'teraz' | 'den' | 'noc';
type Nastavenie = { cas: Cas; teplota: number; vek: number; spanok: number };

function okolie(n: Nastavenie): Okolie {
  if (n.cas === 'den') return { noc: false, svetlo: 1, ospalost: Math.max(0, (7.5 - n.spanok) / 3.5) * 0.9 };
  if (n.cas === 'noc') return { noc: true, svetlo: 0, ospalost: 1 };
  const d = denNoc(new Date(), undefined, null, n.spanok === 8 ? undefined : n.spanok);
  return { noc: d.noc, svetlo: d.svetlo, ospalost: d.ospalost };
}

function kresliPozadie(svet: Svet): SkPicture {
  return createPicture((c) => {
    const p = Skia.Paint();
    p.setAntiAlias(true);
    p.setColor(Skia.Color(UI.terarium));
    c.drawRect(Skia.XYWHRect(0, 0, svet.w, svet.h), p);
    // hrabanka: drobné zrnká
    const r = rng(99);
    for (let i = 0; i < 420; i++) {
      p.setColor(Skia.Color(`rgba(${120 + r() * 60},${90 + r() * 40},${60 + r() * 30},${0.08 + r() * 0.14})`));
      c.drawCircle(r() * svet.w, r() * svet.h, 1 + r() * 3.5, p);
    }
    // kamene: sivé sklo v olove
    const olovo = Skia.Paint();
    olovo.setAntiAlias(true);
    olovo.setStyle(1);
    olovo.setStrokeWidth(3);
    olovo.setColor(Skia.Color(UI.olovo));
    for (const k of svet.kamene) {
      const tien = Skia.Paint();
      tien.setColor(Skia.Color('rgba(0,0,0,0.45)'));
      c.drawCircle(k.x + 5, k.y + 7, k.r, tien);
      const body = [];
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = k.r * (0.85 + 0.15 * Math.sin(i * 2.3 + k.x));
        body.push({ x: k.x + Math.cos(a) * rr, y: k.y + Math.sin(a) * rr });
      }
      const cesta = Skia.Path.Polygon(body, true);
      p.setColor(Skia.Color('#5d5a57'));
      c.drawPath(cesta, p);
      // fazety
      for (let i = 0; i < n; i += 2) {
        const f = Skia.Path.Polygon([{ x: k.x - k.r * 0.15, y: k.y - k.r * 0.2 }, body[i], body[(i + 1) % n]], true);
        p.setColor(Skia.Color(i % 4 ? '#6f6b66' : '#4a4846'));
        c.drawPath(f, p);
        c.drawPath(f, olovo);
      }
      c.drawPath(cesta, olovo);
    }
  }, Skia.XYWHRect(0, 0, svet.w, svet.h));
}

function kresliUkryt(c: SkCanvas, svet: Svet) {
  // polená kôra nad jaštericami, priesvitná, aby bolo vidieť, kto spí
  const u = svet.ukryt;
  const p = Skia.Paint();
  p.setAntiAlias(true);
  const rect = Skia.XYWHRect(u.x - u.r * 1.1, u.y - u.r * 0.75, u.r * 2.2, u.r * 1.5);
  const rr = Skia.RRectXY(rect, u.r * 0.7, u.r * 0.7);
  p.setColor(Skia.Color('rgba(0,0,0,0.35)'));
  c.save();
  c.translate(6, 8);
  c.drawRRect(rr, p);
  c.restore();
  p.setColor(Skia.Color('rgba(92,60,38,0.80)'));
  c.drawRRect(rr, p);
  const l = Skia.Paint();
  l.setAntiAlias(true);
  l.setStyle(1);
  l.setStrokeWidth(3);
  l.setColor(Skia.Color(UI.olovo));
  c.drawRRect(rr, l);
  // letokruhy / pruhy kôry
  l.setStrokeWidth(2);
  l.setColor(Skia.Color('rgba(40,24,14,0.7)'));
  for (let i = -3; i <= 3; i++) {
    const y = u.y + i * u.r * 0.18;
    c.drawLine(u.x - u.r * 0.85, y, u.x + u.r * 0.85, y + Math.sin(i) * 4, l);
  }
}

function kresliLampu(c: SkCanvas, svet: Svet, svetlo: number) {
  if (svetlo <= 0.02) return;
  const L = svet.lampa;
  const p = Skia.Paint();
  p.setShader(
    Skia.Shader.MakeRadialGradient(
      { x: L.x, y: L.y }, L.r * 1.6,
      [Skia.Color(`rgba(255,190,90,${0.42 * svetlo})`), Skia.Color(`rgba(255,150,60,${0.12 * svetlo})`), Skia.Color('rgba(255,140,60,0)')],
      [0, 0.55, 1], 0,
    ),
  );
  c.drawCircle(L.x, L.y, L.r * 1.6, p);
}

export default function TerariumScreen() {
  const [rozmer, setRozmer] = useState<{ w: number; h: number } | null>(null);
  const [pic, setPic] = useState<SkPicture | null>(null);
  const [stat, setStat] = useState({ fps: 0, ms: 0, ciel: 30 });
  const [zoznam, setZoznam] = useState<string[]>([]);
  const [nast, setNast] = useState<Nastavenie>({ cas: 'teraz', teplota: 0.6, vek: 0, spanok: 8 });
  const nastRef = useRef(nast);
  nastRef.current = nast;
  const aktivna = useRef(AppState.currentState === 'active');

  const mierka = rozmer ? rozmer.w / SIRKA_SVETA : 1;
  const svet = useMemo(() => (rozmer ? makeSvet(SIRKA_SVETA, rozmer.h / mierka) : null), [rozmer, mierka]);
  const zvierata = useMemo(
    () => (svet ? SEMIENKA.map((s, i) => makeZviera(i, makeJasterica(s), svet, s)) : []),
    [svet],
  );
  const pozadie = useMemo(() => (svet ? kresliPozadie(svet) : null), [svet]);
  const textury = useMemo<(SkImage | null)[]>(
    () => zvierata.map((z) => skloObrazok(z.j, nast.teplota, nast.vek)),
    [zvierata, nast.teplota, nast.vek],
  );
  const texRef = useRef(textury);
  texRef.current = textury;

  useEffect(() => {
    zvierata.forEach((z) => { z.teplota = nast.teplota; z.vek = nast.vek; });
  }, [zvierata, nast.teplota, nast.vek]);

  useEffect(() => {
    if (!svet || !pozadie) return;
    const meter = makeFpsMeter(1000);
    let timer: ReturnType<typeof setTimeout> | null = null;
    let last = Date.now();
    let next = last;
    let praca = 0, pocet = 0, lastStat = last;
    let fps = 30;
    let ok = okolie(nastRef.current);
    let okT = 0;
    const tienFarba = Skia.Paint();
    tienFarba.setAntiAlias(true);
    tienFarba.setColor(Skia.Color('rgba(0,0,0,0.32)'));

    const snimok = () => {
      timer = null;
      if (!aktivna.current) return;
      const now = Date.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t0 = Date.now();
      if (now - okT > 5000 || nastRef.current.cas !== 'teraz') { ok = okolie(nastRef.current); okT = now; }
      const hybe = krokTerarium(zvierata, svet, ok, dt);
      fps = cielFps(hybe);
      const tex = texRef.current;
      setPic(createPicture((c) => {
        c.save();
        c.scale(mierka, mierka);
        c.drawPicture(pozadie);
        kresliLampu(c, svet, ok.svetlo);
        const kostry = zvierata.map((z) => napozuj(z.j.kostra, z.telo));
        // tiene všetkých naraz do jednej vrstvy s jedným rozmazaním (lacnejšie než blur na každý kus)
        // ostrý tieň bez rozmazania (blur na každom snímku je drahý, hlavne bez GPU)
        kostry.forEach((k) => kresliTien(c, k, tienFarba));
        zvierata.forEach((z, i) => {
          const img = tex[i];
          if (!img) return;
          kresliJastericu(c, z.j, img, z.teplota, z.vek, kostry[i], { oci: z.oci, zivanie: z.zivanie, bezTiena: true });
        });
        kresliUkryt(c, svet);
        if (ok.svetlo < 1) {
          const tma = Skia.Paint();
          tma.setColor(Skia.Color(`rgba(6,10,28,${0.6 * (1 - ok.svetlo)})`));
          c.drawRect(Skia.XYWHRect(0, 0, svet.w, svet.h), tma);
        }
        c.restore();
      }, Skia.XYWHRect(0, 0, svet.w * mierka, svet.h * mierka)));
      praca += Date.now() - t0;
      pocet++;
      const f = meter(now);
      if (now - lastStat >= 1000) {
        setStat({ fps: f, ms: praca / Math.max(1, pocet), ciel: fps });
        setZoznam(zvierata.map((z) => `${z.j.genom.meno}: ${POPIS[z.cinnost]}`));
        praca = 0; pocet = 0; lastStat = now;
      }
      next += 1000 / fps;
      if (next < now) next = now;
      timer = setTimeout(snimok, Math.max(0, next - Date.now()));
    };
    const start = () => {
      if (timer) return;
      last = Date.now();
      next = last;
      snimok();
    };
    const sub = AppState.addEventListener('change', (s) => {
      aktivna.current = s === 'active';
      if (aktivna.current) start();
      else if (timer) { clearTimeout(timer); timer = null; }
    });
    if (aktivna.current) start();
    return () => { sub.remove(); if (timer) clearTimeout(timer); };
  }, [svet, pozadie, zvierata, mierka]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!rozmer || rozmer.w !== width || rozmer.h !== height) setRozmer({ w: width, h: height });
  };
  const chip = (label: string, aktivny: boolean, fn: () => void) => (
    <Pressable key={label} onPress={fn} style={[s.chip, aktivny && s.chipOn]}>
      <Text style={[s.chipText, aktivny && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
  const nastav = (z: Partial<Nastavenie>) => setNast((n) => ({ ...n, ...z }));

  return (
    <View style={s.wrap}>
      <View style={s.plocha} onLayout={onLayout}>
        {rozmer && <Canvas style={StyleSheet.absoluteFill}>{pic && <Picture picture={pic} />}</Canvas>}
        <View style={s.badge} pointerEvents="none">
          <Text style={s.badgeText} testID="fps">
            {stat.fps.toFixed(1)} FPS (cieľ {stat.ciel}) · {stat.ms.toFixed(1)} ms
          </Text>
          {zoznam.map((t) => <Text key={t} style={s.zoznam}>{t}</Text>)}
        </View>
      </View>
      <View style={s.panel}>
        <View style={s.riadok}>
          {chip('Teraz', nast.cas === 'teraz', () => nastav({ cas: 'teraz' }))}
          {chip('Deň', nast.cas === 'den', () => nastav({ cas: 'den' }))}
          {chip('Noc', nast.cas === 'noc', () => nastav({ cas: 'noc' }))}
          {chip('Spal 8 h', nast.spanok === 8, () => nastav({ spanok: 8 }))}
          {chip('Spal 5 h', nast.spanok === 5, () => nastav({ spanok: 5 }))}
        </View>
        <View style={s.riadok}>
          {chip('Studené', nast.teplota === 0.15, () => nastav({ teplota: 0.15 }))}
          {chip('Zdravé', nast.teplota === 0.6, () => nastav({ teplota: 0.6 }))}
          {chip('Horúce', nast.teplota === 0.95, () => nastav({ teplota: 0.95 }))}
          {chip('Mladé', nast.vek === 0, () => nastav({ vek: 0 }))}
          {chip('Staré', nast.vek === 0.9, () => nastav({ vek: 0.9 }))}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: UI.pozadie },
  plocha: { flex: 1, overflow: 'hidden', backgroundColor: UI.terarium },
  badge: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontVariant: ['tabular-nums'] },
  zoznam: { color: UI.textTichy, fontSize: 10 },
  panel: { backgroundColor: UI.karta, paddingVertical: 6, paddingHorizontal: 6, gap: 6 },
  riadok: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 14, borderWidth: 1.5, borderColor: UI.olovo, backgroundColor: UI.pozadie },
  chipOn: { backgroundColor: UI.akcent },
  chipText: { color: UI.text, fontSize: 12 },
  chipTextOn: { color: UI.olovo, fontWeight: '700' },
});
