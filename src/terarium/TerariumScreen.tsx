// Terárium: jašterice Erikových úloh žijú (Fáza 3 pohyb, Fáza 4 skutočné dáta: vajíčka, teplota, vek, mŕtve).
// Slučka cez setTimeout: 30 FPS pri pohybe, 10 FPS v pokoji, na pozadí stop.
// Fáza 5: cvrčky za splnenú prácu, lov, krádeže, rozlúčková hostina a odchod na slobodu.
// 🧪 = testovacie ovládače z Fázy 3 (čas, spánok, teplota, vek) + FPS + „Cvrček“ (testovací, nezapisuje sa).
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { Canvas, Picture, Skia, createPicture, type SkCanvas, type SkImage, type SkPicture } from '@shopify/react-native-skia';
import { makeJasterica, type Jasterica } from '../creature/lizard';
import { makeSvet, makeZviera, krokTerarium, cielFps, miestoVajicka, type Svet, type Zviera, type Cinnost, type Okolie, type UdalostTerarium } from '../creature/behavior';
import { makeCvrcek, type Cvrcek } from '../creature/cvrcky';
import { farbyCvrcka, kresliCvrcka } from '../render/cvrcek';
import { napozuj } from '../creature/motion';
import { makeFpsMeter } from '../creature/chain';
import { kresliJastericu, kresliTien, skloObrazok } from '../render/jasterica';
import { denNoc, type Rozvrh } from '../logic/dennoc';
import { paleta } from '../art/palettes';
import { rng } from '../logic/random';
import { smer } from '../art/ui';

const UI = smer();
const SIRKA_SVETA = 540; // jednotky jašterice na šírku obrazovky

const POPIS: Record<Cinnost, string> = {
  tulanie: 'túla sa', pauza: 'premýšľa', vyhrievanie: 'vyhrieva sa', ukryt: 'schováva sa',
  spanok: 'spí', skumanie: 'okukuje suseda', utek: 'uteká', lov: 'loví', odchod: 'odchádza na slobodu',
};

type Cas = 'teraz' | 'den' | 'noc';
type Nastavenie = { test: boolean; cas: Cas; teplota: number; vek: number; spanok: number };

export type Obyvatel = {
  kluc: string; seed: number; stav: 'zive' | 'vajicko' | 'mrtve'; teplota: number; vek: number;
  /** Fáza 5: čakajúce cvrčky pre túto jaštericu. */
  cvrcky: number;
  /** Hotová úloha, cvrčky zjedené → odíde na slobodu. */
  odchadza?: boolean;
};
export type TerariumProps = {
  obyvatelia: Obyvatel[];
  rozvrh: Rozvrh;
  vstalO: number | null;
  onTuk?: (kluc: string) => void;
  /** Cvrček (patriaci jašterici `kluc`) bol zjedený — jej alebo zlodejkou. */
  onZjedla?: (kluc: string) => void;
  onOdisla?: (kluc: string) => void;
};

function okolie(n: Nastavenie, rozvrh: Rozvrh, vstalO: number | null): Okolie {
  if (n.test && n.cas === 'den') return { noc: false, svetlo: 1, ospalost: Math.max(0, (7.5 - n.spanok) / 3.5) * 0.9 };
  if (n.test && n.cas === 'noc') return { noc: true, svetlo: 0, ospalost: 1 };
  const d = denNoc(new Date(), rozvrh, vstalO ? new Date(vstalO) : null, n.test && n.spanok !== 8 ? n.spanok : undefined);
  return { noc: d.noc, svetlo: d.svetlo, ospalost: d.ospalost };
}

/** Jašterica zo semienka sa generuje raz (≈30 ms) a kešuje. */
const kesJasteric = new Map<number, Jasterica>();
function jastericaZo(seed: number): Jasterica {
  let j = kesJasteric.get(seed);
  if (!j) { j = makeJasterica(seed); kesJasteric.set(seed, j); }
  return j;
}
const q = (x: number) => Math.round(x * 20) / 20; // textúra sa prepočíta len po krokoch 0,05

/** Sklenené vajíčko vo farbách budúcej jašterice (svetlé sklo, aby bolo vidno aj v tme). */
function kresliVajicko(c: SkCanvas, x: number, y: number, seed: number) {
  const pal = paleta(jastericaZo(seed).genom.paletaId);
  const [zaklad, vzor, , svetle] = pal?.sklo ?? ['#c9b98f', '#8a6d3b', '#000', '#f3ead2'];
  const p = Skia.Paint();
  p.setAntiAlias(true);
  p.setColor(Skia.Color('rgba(0,0,0,0.45)'));
  c.drawOval(Skia.XYWHRect(x - 18, y - 22, 44, 56), p);
  const r = Skia.XYWHRect(x - 22, y - 29, 44, 58);
  p.setShader(Skia.Shader.MakeRadialGradient({ x: x - 7, y: y - 12 }, 40, [Skia.Color('#fffaf0'), Skia.Color(svetle), Skia.Color(zaklad)], [0, 0.45, 1], 0));
  c.drawOval(r, p);
  p.setShader(null);
  p.setColor(Skia.Color(vzor));
  const rr = rng(seed);
  for (let i = 0; i < 6; i++) c.drawCircle(x - 12 + rr() * 24, y - 16 + rr() * 34, 2.5 + rr() * 3.5, p);
  const o = Skia.Paint();
  o.setAntiAlias(true);
  o.setStyle(1);
  o.setStrokeWidth(3);
  o.setColor(Skia.Color(UI.olovo));
  c.drawOval(r, o);
  c.drawLine(x - 21, y + 3, x + 21, y - 4, o);
  o.setStrokeWidth(1.5);
  o.setColor(Skia.Color('rgba(255,240,200,0.5)'));
  c.drawOval(Skia.XYWHRect(x - 25, y - 32, 50, 64), o);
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

let cvrcekId = 1;
/** 🧪 ladenie: stav lovu pre webové snímky (len v testovacom režime). */
const ladenie: { lovy: number[]; spomal?: number; mierka?: number; zive?: Zviera[]; cv?: Cvrcek[] } = { lovy: [] };
(globalThis as { __terarium?: typeof ladenie }).__terarium = ladenie;

export default function TerariumScreen({ obyvatelia, rozvrh, vstalO, onTuk, onZjedla, onOdisla }: TerariumProps) {
  const [rozmer, setRozmer] = useState<{ w: number; h: number } | null>(null);
  const [pic, setPic] = useState<SkPicture | null>(null);
  const [stat, setStat] = useState({ fps: 0, ms: 0, ciel: 30 });
  const [zoznam, setZoznam] = useState<string[]>([]);
  const [nast, setNast] = useState<Nastavenie>({ test: false, cas: 'teraz', teplota: 0.6, vek: 0, spanok: 8 });
  const nastRef = useRef(nast);
  nastRef.current = nast;
  const denRef = useRef({ rozvrh, vstalO });
  denRef.current = { rozvrh, vstalO };
  const aktivna = useRef(AppState.currentState === 'active');
  const cbRef = useRef({ onZjedla, onOdisla });
  cbRef.current = { onZjedla, onOdisla };
  const cvRef = useRef<Cvrcek[]>([]);

  const mierka = rozmer ? rozmer.w / SIRKA_SVETA : 1;
  const svet = useMemo(() => (rozmer ? makeSvet(SIRKA_SVETA, rozmer.h / mierka) : null), [rozmer, mierka]);
  const pozadie = useMemo(() => (svet ? kresliPozadie(svet) : null), [svet]);

  // Živé zvieratá prežívajú zmeny dát (kľúč = úloha + semienko), nové sa liahnu na mieste vajíčka.
  const zvRef = useRef(new Map<string, Zviera>());
  const scena = useMemo(() => {
    if (!svet) return { zive: [] as Zviera[], mrtve: [] as Zviera[], vajicka: [] as { kluc: string; seed: number; x: number; y: number }[], kluce: new Map<Zviera, string>() };
    const stare = zvRef.current;
    const nove = new Map<string, Zviera>();
    const kluce = new Map<Zviera, string>();
    const zive: Zviera[] = [], mrtve: Zviera[] = [];
    const vajicka: { kluc: string; seed: number; x: number; y: number }[] = [];
    obyvatelia.forEach((o, i) => {
      const id = `${o.kluc}:${o.seed}`;
      if (o.stav === 'vajicko') { vajicka.push({ kluc: o.kluc, seed: o.seed, ...miestoVajicka(o.seed, svet) }); return; }
      let z = stare.get(id);
      if (!z) z = makeZviera(i, jastericaZo(o.seed), svet, o.seed, o.teplota, o.vek, miestoVajicka(o.seed, svet));
      z.teplota = o.teplota;
      z.vek = o.vek;
      z.kluc = o.kluc;
      z.odchod = !!o.odchadza;
      if (z.odisla) return;
      if (o.stav === 'mrtve') { z.oci = 0; z.zivanie = -1; z.lov = null; z.jazyk = 0; mrtve.push(z); } else zive.push(z);
      nove.set(id, z);
      kluce.set(z, o.kluc);
    });
    zvRef.current = nove;
    // cvrčky: dorovnaj počet podľa dát (nové padnú zhora), cudzie bez majiteľa zmiznú
    const ciel = new Map(obyvatelia.filter((o) => o.stav === 'zive').map((o) => [o.kluc, Math.min(5, o.cvrcky)]));
    const cv = cvRef.current.filter((c) => c.lovec >= 0 || c.stav === 'chyteny' || (ciel.get(c.pre) ?? 0) > 0);
    for (const [kluc, n] of ciel) {
      const moje = cv.filter((c) => c.pre === kluc);
      for (let k = moje.length; k < n; k++) cv.push(makeCvrcek(cvrcekId++, kluc, svet, Date.now() + cvrcekId * 7919));
      for (let k = moje.length; k > n; k--) {
        const volny = moje.find((c) => c.lovec < 0 && c.stav !== 'chyteny' && cv.includes(c));
        if (volny) cv.splice(cv.indexOf(volny), 1);
      }
    }
    // poradie jašteríc sa mohlo zmeniť → lovci podľa nového poradia
    for (const c of cv) c.lovec = -1;
    zive.forEach((z, i) => { if (z.lov) z.lov.c.lovec = i; });
    cvRef.current = cv;
    return { zive, mrtve, vajicka, kluce };
  }, [svet, obyvatelia]);
  const scenaRef = useRef(scena);
  scenaRef.current = scena;

  // Textúry skla podľa teploty a veku (v teste prebije posuvník), kešované po krokoch 0,05.
  const texKes = useRef(new Map<string, SkImage | null>());
  const textury = useMemo(() => {
    const m = new Map<Zviera, SkImage | null>();
    for (const z of [...scena.zive, ...scena.mrtve]) {
      const mrtva = scena.mrtve.includes(z);
      const t = mrtva ? 0 : q(nast.test ? nast.teplota : z.teplota);
      const v = mrtva ? 1 : q(nast.test ? nast.vek : z.vek);
      const k = `${z.j.genom.seed}:${t}:${v}`;
      if (!texKes.current.has(k)) texKes.current.set(k, skloObrazok(z.j, t, v));
      m.set(z, texKes.current.get(k) ?? null);
    }
    if (texKes.current.size > 80) texKes.current.clear();
    return m;
  }, [scena, nast.test, nast.teplota, nast.vek]);
  const texRef = useRef(textury);
  texRef.current = textury;

  useEffect(() => {
    if (!nast.test) return;
    scena.zive.forEach((z) => { z.teplota = nast.teplota; z.vek = nast.vek; });
  }, [scena, nast.test, nast.teplota, nast.vek]);

  useEffect(() => {
    if (!svet || !pozadie) return;
    const meter = makeFpsMeter(1000);
    let timer: ReturnType<typeof setTimeout> | null = null;
    let last = Date.now();
    let next = last;
    let praca = 0, pocet = 0, lastStat = last;
    let fps = 30;
    let ok = okolie(nastRef.current, denRef.current.rozvrh, denRef.current.vstalO);
    let okT = 0;
    const tienFarba = Skia.Paint();
    tienFarba.setAntiAlias(true);
    tienFarba.setColor(Skia.Color('rgba(0,0,0,0.32)'));
    const farbyCv = farbyCvrcka(UI.olovo);

    const snimok = () => {
      timer = null;
      if (!aktivna.current) return;
      const now = Date.now();
      const dt = Math.min(0.1, (now - last) / 1000) * (nastRef.current.test ? ladenie.spomal ?? 1 : 1);
      last = now;
      const t0 = Date.now();
      if (now - okT > 5000 || nastRef.current.test) { ok = okolie(nastRef.current, denRef.current.rozvrh, denRef.current.vstalO); okT = now; }
      const { zive, mrtve, vajicka } = scenaRef.current;
      const cv = cvRef.current;
      const ud: UdalostTerarium[] = [];
      const hybe = krokTerarium(zive, svet, ok, dt, cv, ud);
      if (nastRef.current.test) Object.assign(ladenie, { mierka, zive, cv }); // pre Playwright (scripts/lov-snimky.cjs)
      for (const u of ud) {
        if (u.typ === 'zjedla') {
          const k = cv.indexOf(u.c);
          if (k >= 0) cv.splice(k, 1);
          if (!u.c.test) cbRef.current.onZjedla?.(u.c.pre);
          if (nastRef.current.test) ladenie.lovy.push(Math.round(u.trvanie * 10) / 10);
        } else cbRef.current.onOdisla?.(u.z.kluc);
      }
      fps = cielFps(hybe);
      const tex = texRef.current;
      setPic(createPicture((c) => {
        c.save();
        c.scale(mierka, mierka);
        c.drawPicture(pozadie);
        kresliLampu(c, svet, ok.svetlo);
        for (const v of vajicka) kresliVajicko(c, v.x, v.y, v.seed);
        // cvrčky na zemi pod jaštericami, vo vzduchu a na jazyku nad nimi
        for (const x of cv) if (x.z < 3 && x.stav !== 'chyteny' && x.stav !== 'skryty') kresliCvrcka(c, x, farbyCv);
        const vsetky = [...mrtve, ...zive.filter((z) => !z.odisla)];
        const kostry = vsetky.map((z) => napozuj(z.j.kostra, z.telo));
        // ostrý tieň bez rozmazania (blur na každom snímku je drahý, hlavne bez GPU)
        kostry.forEach((k) => kresliTien(c, k, tienFarba));
        vsetky.forEach((z, i) => {
          const img = tex.get(z);
          if (!img) return;
          kresliJastericu(c, z.j, img, z.teplota, z.vek, kostry[i], { oci: z.oci, zivanie: z.zivanie, bezTiena: true, jazyk: z.jazyk });
        });
        for (const x of cv) if (x.z >= 3 || x.stav === 'chyteny') kresliCvrcka(c, x, farbyCv);
        kresliUkryt(c, svet);
        // schované cvrčky: z úkrytu vytŕčajú len tykadlá
        for (const x of cv) if (x.stav === 'skryty') kresliCvrcka(c, x, farbyCv);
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
        if (nastRef.current.test) {
          setStat({ fps: f, ms: praca / Math.max(1, pocet), ciel: fps });
          setZoznam(zive.map((z) => `${z.j.genom.meno}: ${POPIS[z.cinnost]}`));
        }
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
  }, [svet, pozadie, mierka]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!rozmer || rozmer.w !== width || rozmer.h !== height) setRozmer({ w: width, h: height });
  };
  /** Ťuk: najbližšia jašterica (ktorýkoľvek bod chrbtice) alebo vajíčko do ~40 jednotiek. */
  const tuk = (e: GestureResponderEvent) => {
    if (!onTuk) return;
    const x = e.nativeEvent.locationX / mierka, y = e.nativeEvent.locationY / mierka;
    let naj: string | null = null, d = 40;
    const { zive, mrtve, vajicka, kluce } = scenaRef.current;
    for (const z of [...zive, ...mrtve]) {
      for (let i = 0; i < z.telo.px.length; i++) {
        const dd = Math.hypot(z.telo.px[i] - x, z.telo.py[i] - y);
        if (dd < d) { d = dd; naj = kluce.get(z) ?? null; }
      }
    }
    for (const v of vajicka) {
      const dd = Math.hypot(v.x - x, v.y - y);
      if (dd < d) { d = dd; naj = v.kluc; }
    }
    if (naj) onTuk(naj);
  };
  const chip = (label: string, aktivny: boolean, fn: () => void) => (
    <Pressable key={label} onPress={fn} style={[s.chip, aktivny && s.chipOn]}>
      <Text style={[s.chipText, aktivny && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
  /** Testovací cvrček pre náhodnú živú jaštericu (nezapisuje sa do dát). */
  const testovaciCvrcek = () => {
    const { zive } = scenaRef.current;
    if (!svet || !zive.length) return;
    const z = zive[Math.floor(Math.random() * zive.length)];
    const c = makeCvrcek(cvrcekId++, z.kluc, svet, Date.now());
    c.test = true;
    cvRef.current.push(c);
  };
  const nastav = (z: Partial<Nastavenie>) => setNast((n) => ({ ...n, ...z }));

  return (
    <View style={s.wrap}>
      <Pressable style={s.plocha} onLayout={onLayout} onPress={tuk} accessibilityLabel="Terárium">
        {rozmer && <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">{pic && <Picture picture={pic} />}</Canvas>}
      </Pressable>
      {nast.test && (
        <View style={s.badge} pointerEvents="none">
          <Text style={s.badgeText} testID="fps">
            {stat.fps.toFixed(1)} FPS (cieľ {stat.ciel}) · {stat.ms.toFixed(1)} ms
          </Text>
          {zoznam.map((t, i) => <Text key={i} style={s.zoznam}>{t}</Text>)}
        </View>
      )}
      <Pressable onPress={() => nastav({ test: !nast.test })} style={s.test} accessibilityLabel="Testovacie ovládače">
        <Text style={{ fontSize: 16 }}>🧪</Text>
      </Pressable>
      {nast.test && (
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
            {chip('+ Cvrček', false, testovaciCvrcek)}
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: UI.pozadie },
  plocha: { flex: 1, overflow: 'hidden', backgroundColor: UI.terarium },
  badge: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontVariant: ['tabular-nums'] },
  zoznam: { color: UI.textTichy, fontSize: 10 },
  test: { position: 'absolute', top: 6, right: 6, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  panel: { backgroundColor: UI.karta, paddingVertical: 6, paddingHorizontal: 6, gap: 6 },
  riadok: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 14, borderWidth: 1.5, borderColor: UI.olovo, backgroundColor: UI.pozadie },
  chipOn: { backgroundColor: UI.akcent },
  chipText: { color: UI.text, fontSize: 12 },
  chipTextOn: { color: UI.olovo, fontWeight: '700' },
});
