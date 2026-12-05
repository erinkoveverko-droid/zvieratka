// Terárium: jašterice Erikových úloh žijú (Fáza 3 pohyb, Fáza 4 skutočné dáta: vajíčka, teplota, vek, mŕtve).
// Slučka cez setTimeout: 30 FPS pri pohybe, 10 FPS v pokoji, na pozadí stop.
// Fáza 5: cvrčky za splnenú prácu, lov, krádeže, rozlúčková hostina a odchod na slobodu.
// Fáza 6: stará jašterica pri smrti padne na chrbát (krížiky), Erik ju prstom prenesie do jamy vpravo dole.
// Fáza 7: dekorácie podľa pohody (kvitne / šedne a zarastá), počasie (Open-Meteo) → nálada, posun/zoom prstom, termokamera 🌡.
// 🧪 = testovacie ovládače z Fázy 3 (čas, spánok, teplota, vek) + FPS + „Cvrček“ (testovací, nezapisuje sa).
import { F } from '../art/ui';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AppState, PanResponder, PixelRatio, Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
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
import { SMRT_S, drzVnutri, miestoHrobu, nadJamou, osTela, pochovanie, posunTelo, pozaMrtvej, prevrat, type Jama } from '../creature/smrt';
import { smer } from '../art/ui';
import { makeDekoracie } from '../creature/dekoracie';
import { krokPohody, pohoda, prostredie } from '../logic/prostredie';
import { naladaPocasia, type Pocasie, type TypPocasia } from '../logic/pocasie';
import { KAMERA_0, naSvet, pinch, posun, zoomOkolo, type Kamera } from '../logic/kamera';
import { TERMO_MAX, TERMO_MIN, termoFarba, termoScena } from '../art/termo';
import { zahraj } from '../zvuk/prehravac';
import { dalsieCvrliknutie } from '../logic/zvuky';
import { kresliNaladu, kresliRastliny, kresliTermoJastericu, kresliTermoPozadie, kresliZem, naObrazok, polozObrazok } from '../render/prostredie';

const UI = smer();
const SIRKA_SVETA = 540; // jednotky jašterice na šírku obrazovky

const POPIS: Record<Cinnost, string> = {
  tulanie: 'túla sa', pauza: 'premýšľa', vyhrievanie: 'vyhrieva sa', ukryt: 'schováva sa',
  spanok: 'spí', skumanie: 'okukuje suseda', utek: 'uteká', lov: 'loví', odchod: 'odchádza na slobodu',
};

type Cas = 'teraz' | 'den' | 'noc';
type Nastavenie = { test: boolean; cas: Cas; teplota: number; vek: number; spanok: number; pohoda: number | null; pocasie: TypPocasia | null };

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
  /** Fáza 6: mŕtvu jaštericu prstom preniesol do jamy. */
  onPochovaj?: (kluc: string) => void;
  /** Fáza 7: aktuálne počasie (null = vypnuté / nedostupné). */
  pocasie?: Pocasie | null;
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

/** Jama na hrob: kôpka hliny, tmavá diera a malý sklenený náhrobok. Svieti, keď nad ňou držíš telo. */
function kresliJamu(c: SkCanvas, j: Jama, svieti: number, kopcek: number) {
  const p = Skia.Paint();
  p.setAntiAlias(true);
  // vyhádzaná hlina okolo
  p.setColor(Skia.Color('rgba(70,48,30,0.85)'));
  c.drawOval(Skia.XYWHRect(j.x - j.r * 1.25, j.y - j.r * 0.85, j.r * 2.5, j.r * 1.7), p);
  const r = rng(5);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = j.r * (0.95 + r() * 0.35);
    p.setColor(Skia.Color(`rgba(${90 + r() * 40},${62 + r() * 25},${38 + r() * 20},0.9)`));
    c.drawCircle(j.x + Math.cos(a) * d * 1.2, j.y + Math.sin(a) * d * 0.8, 2 + r() * 4, p);
  }
  // diera (alebo čerstvý kopček po pochovaní)
  const diera = Skia.XYWHRect(j.x - j.r * 0.85, j.y - j.r * 0.55, j.r * 1.7, j.r * 1.1);
  if (kopcek > 0) {
    p.setColor(Skia.Color('#6b4a2e'));
    c.drawOval(diera, p);
    p.setColor(Skia.Color(`rgba(150,110,70,${0.5 * kopcek})`));
    c.drawOval(Skia.XYWHRect(j.x - j.r * 0.55, j.y - j.r * 0.35, j.r * 1.1, j.r * 0.6), p);
  } else {
    p.setShader(Skia.Shader.MakeRadialGradient({ x: j.x, y: j.y + j.r * 0.1 }, j.r, [Skia.Color('#0b0806'), Skia.Color('#2a1c12')], [0.4, 1], 0));
    c.drawOval(diera, p);
    p.setShader(null);
  }
  if (svieti > 0) {
    const o = Skia.Paint();
    o.setAntiAlias(true);
    o.setStyle(1);
    o.setStrokeWidth(3 + 2 * svieti);
    o.setColor(Skia.Color(UI.akcent));
    o.setAlphaf(0.35 + 0.5 * svieti);
    c.drawOval(Skia.XYWHRect(j.x - j.r * 1.05, j.y - j.r * 0.72, j.r * 2.1, j.r * 1.44), o);
  }
  // malý náhrobok za jamou: šedofialové sklo v olove, krížik z olova
  const nx = j.x + j.r * 0.15, ny = j.y - j.r * 0.95, w = j.r * 0.62, h = j.r * 0.8;
  const tB = Skia.PathBuilder.Make();
  tB.moveTo(nx - w / 2, ny + h / 2);
  tB.lineTo(nx - w / 2, ny - h / 2 + w / 2);
  tB.arcToTangent(nx - w / 2, ny - h / 2, nx, ny - h / 2, w / 2);
  tB.arcToTangent(nx + w / 2, ny - h / 2, nx + w / 2, ny - h / 2 + w / 2, w / 2);
  tB.lineTo(nx + w / 2, ny + h / 2);
  tB.close();
  const t = tB.build();
  p.setColor(Skia.Color('rgba(0,0,0,0.45)'));
  c.save(); c.translate(4, 5); c.drawPath(t, p); c.restore();
  p.setShader(Skia.Shader.MakeLinearGradient({ x: nx - w / 2, y: ny - h / 2 }, { x: nx + w / 2, y: ny + h / 2 }, [Skia.Color('#9a93ad'), Skia.Color('#5d5870')], null, 0));
  c.drawPath(t, p);
  p.setShader(null);
  const l = Skia.Paint();
  l.setAntiAlias(true);
  l.setStyle(1);
  l.setStrokeWidth(2.5);
  l.setStrokeCap(1);
  l.setColor(Skia.Color(UI.olovo));
  c.drawPath(t, l);
  c.drawLine(nx, ny - h * 0.28, nx, ny + h * 0.3, l);
  c.drawLine(nx - w * 0.22, ny - h * 0.08, nx + w * 0.22, ny - h * 0.08, l);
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
const ladenie: { lovy: number[]; spomal?: number; mierka?: number; kamera?: Kamera; zive?: Zviera[]; cv?: Cvrcek[]; mrtve?: Zviera[]; jama?: Jama | null } = { lovy: [] };
(globalThis as { __terarium?: typeof ladenie }).__terarium = ladenie;

export default function TerariumScreen({ obyvatelia, rozvrh, vstalO, onTuk, onZjedla, onOdisla, onPochovaj, pocasie = null }: TerariumProps) {
  const [rozmer, setRozmer] = useState<{ w: number; h: number } | null>(null);
  const [pic, setPic] = useState<SkPicture | null>(null);
  const [stat, setStat] = useState({ fps: 0, ms: 0, ciel: 30 });
  const [zoznam, setZoznam] = useState<string[]>([]);
  const [nast, setNast] = useState<Nastavenie>({ test: false, cas: 'teraz', teplota: 0.6, vek: 0, spanok: 8, pohoda: null, pocasie: null });
  const [termo, setTermo] = useState(false);
  const termoRef = useRef(termo);
  termoRef.current = termo;
  const kamRef = useRef<Kamera>(KAMERA_0);
  const [zoom, setZoom] = useState(1);
  const nastRef = useRef(nast);
  nastRef.current = nast;
  const denRef = useRef({ rozvrh, vstalO });
  denRef.current = { rozvrh, vstalO };
  const aktivna = useRef(AppState.currentState === 'active');
  const cbRef = useRef({ onZjedla, onOdisla, onPochovaj, onTuk });
  cbRef.current = { onZjedla, onOdisla, onPochovaj, onTuk };
  /** Fáza 6: kedy (ms) zomrela — prevrátenie sa prehrá len pri smrti „na očiach“, inak už leží. */
  const smrtRef = useRef(new Map<Zviera, number>());
  /** Pochovávanie: začiatok (ms) a jama. */
  const pochRef = useRef(new Map<Zviera, number>());
  const pochovaneRef = useRef(new Set<Zviera>());
  /** 🧪 testovacia smrť (nezapisuje sa). */
  const testMrtveRef = useRef(new Set<Zviera>());
  const tahRef = useRef<{ z: Zviera | null; x0: number; y0: number; x: number; y: number; pohyb: number; k0: Kamera; posuva: boolean } | null>(null);
  const kopcekRef = useRef(0);
  const [lezi, setLezi] = useState(0);
  const cvRef = useRef<Cvrcek[]>([]);

  const mierka = rozmer ? rozmer.w / SIRKA_SVETA : 1;
  const svet = useMemo(() => (rozmer ? makeSvet(SIRKA_SVETA, rozmer.h / mierka) : null), [rozmer, mierka]);
  const jama = useMemo(() => (svet ? miestoHrobu(svet) : null), [svet]);
  const dek = useMemo(() => (svet ? makeDekoracie(svet) : null), [svet]);
  // pohoda po krokoch 0,1 → zem a rastliny sa prekreslia len pri zmene kroku
  const krok = nast.test && nast.pohoda !== null ? nast.pohoda : krokPohody(pohoda(obyvatelia));
  const prost = useMemo(() => prostredie(krok), [krok]);
  // statické vrstvy vypálené do obrázkov (blit je lacnejší než prehrávať prechody a stovky tvarov každý snímok)
  const hustota = mierka * Math.min(2, PixelRatio.get());
  const pozadie = useMemo(() => (svet && dek ? naObrazok(kresliZem(svet, dek, prost), svet.w, svet.h, hustota) : null), [svet, dek, prost, hustota]);
  const rastliny = useMemo(() => (svet && dek ? naObrazok(kresliRastliny(svet, dek, prost), svet.w, svet.h, hustota) : null), [svet, dek, prost, hustota]);
  const nalada = useMemo(() => {
    if (nast.test && nast.pocasie) return naladaPocasia({ typ: nast.pocasie, kod: 0, teplota: nast.pocasie === 'sneh' ? -3 : 8, oblacnost: 90, zrazky: 2, den: true, cas: 0 });
    return naladaPocasia(pocasie);
  }, [pocasie, nast.test, nast.pocasie]);
  const vzhladRef = useRef({ prost, rastliny, nalada, dek });
  vzhladRef.current = { prost, rastliny, nalada, dek };

  // Živé zvieratá prežívajú zmeny dát (kľúč = úloha + semienko), nové sa liahnu na mieste vajíčka.
  const zvRef = useRef(new Map<string, Zviera>());
  const scena = useMemo(() => {
    if (!svet) return { zive: [] as Zviera[], mrtve: [] as Zviera[], vajicka: [] as { kluc: string; seed: number; x: number; y: number }[], kluce: new Map<Zviera, string>() };
    const stare = zvRef.current;
    const nove = new Map<string, Zviera>();
    const kluce = new Map<Zviera, string>();
    const zive: Zviera[] = [], mrtve: Zviera[] = [];
    // jašterica, ktorá práve zomrela, má v dátach nový kľúč (hrob) → spoznáme ju podľa semienka
    const ziveSeedom = new Map<number, Zviera>();
    for (const [id, z] of stare) if (!id.startsWith('hrob:') && !smrtRef.current.has(z)) ziveSeedom.set(z.j.genom.seed, z);
    const vajicka: { kluc: string; seed: number; x: number; y: number }[] = [];
    obyvatelia.forEach((o, i) => {
      const id = `${o.kluc}:${o.seed}`;
      if (o.stav === 'vajicko') { vajicka.push({ kluc: o.kluc, seed: o.seed, ...miestoVajicka(o.seed, svet) }); return; }
      let z = stare.get(id);
      if (!z && o.stav === 'mrtve') {
        z = ziveSeedom.get(o.seed);
        if (z) smrtRef.current.set(z, Date.now()); // zomrela teraz, pred očami
      }
      if (!z) z = makeZviera(i, jastericaZo(o.seed), svet, o.seed, o.teplota, o.vek, miestoVajicka(o.seed, svet));
      if (o.stav === 'mrtve' && !smrtRef.current.has(z)) smrtRef.current.set(z, 0); // už ležala
      z.teplota = o.teplota;
      z.vek = o.vek;
      z.kluc = o.kluc;
      z.odchod = !!o.odchadza;
      if (z.odisla) return;
      if (o.stav === 'mrtve') {
        if (pochovaneRef.current.has(z)) return;
        z.oci = 0; z.zivanie = -1; z.lov = null; z.jazyk = 0; z.hybe = false; mrtve.push(z);
      } else zive.push(z);
      nove.set(id, z);
      kluce.set(z, o.kluc);
    });
    zvRef.current = nove;
    for (const z of [...smrtRef.current.keys()]) if (!mrtve.includes(z) && !testMrtveRef.current.has(z)) smrtRef.current.delete(z);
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
      const mrtva = scena.mrtve.includes(z) || testMrtveRef.current.has(z);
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
    // kešované obrázky závislé od svetla (po krokoch 0,05): nálada počasia a termo pozadie
    let naladaKes: { kluc: string; n: unknown; pic: SkImage | null } = { kluc: '', n: null, pic: null };
    let termoKes: { kluc: number; pic: SkImage | null } = { kluc: -1, pic: null };
    // Fáza 8: zvuky zo scény (fázy lovu, cvrčky, blikanie lampy)
    const fazy = new WeakMap<Zviera, string | undefined>();
    const zvukRnd = Math.random;
    let cvrlikO = 0;
    let blikalo = false;

    const snimok = () => {
      timer = null;
      if (!aktivna.current) return;
      const now = Date.now();
      const dt = Math.min(0.1, (now - last) / 1000) * (nastRef.current.test ? ladenie.spomal ?? 1 : 1);
      last = now;
      const t0 = Date.now();
      if (now - okT > 5000 || nastRef.current.test) { ok = okolie(nastRef.current, denRef.current.rozvrh, denRef.current.vstalO); okT = now; }
      const sc = scenaRef.current;
      const tm = testMrtveRef.current;
      const zive = tm.size ? sc.zive.filter((z) => !tm.has(z)) : sc.zive;
      const mrtve = [...sc.mrtve, ...sc.zive.filter((z) => tm.has(z))].filter((z) => !pochovaneRef.current.has(z));
      const { vajicka } = sc;
      const cv = cvRef.current;
      // pochovávanie: telo sa vtiahne do jamy; potom sa zapíše (a jama ostane chvíľu s čerstvým kopčekom)
      let animuje = false;
      for (const [z, od] of pochRef.current) {
        const b = pochovanie((now - od) / 1000);
        animuje = true;
        if (b.hotovo) {
          pochRef.current.delete(z);
          pochovaneRef.current.add(z);
          kopcekRef.current = now;
          if (!tm.has(z)) cbRef.current.onPochovaj?.(sc.kluce.get(z) ?? z.kluc);
        }
      }
      for (const z of mrtve) if (now - (smrtRef.current.get(z) ?? 0) < SMRT_S * 1000) animuje = true;
      if (tahRef.current?.z) animuje = true;
      const ud: UdalostTerarium[] = [];
      const hybe = krokTerarium(zive, svet, ok, dt, cv, ud);
      if (nastRef.current.test) Object.assign(ladenie, { mierka, zive, cv, mrtve, jama, kamera: kamRef.current }); // pre Playwright (scripts/lov-snimky.cjs, smrt-snimky.cjs)
      for (const u of ud) {
        if (u.typ === 'zjedla') {
          const k = cv.indexOf(u.c);
          if (k >= 0) cv.splice(k, 1);
          if (!u.c.test) cbRef.current.onZjedla?.(u.c.pre);
          if (nastRef.current.test) ladenie.lovy.push(Math.round(u.trvanie * 10) / 10);
        } else cbRef.current.onOdisla?.(u.z.kluc);
      }
      for (const z of zive) {
        const f = z.lov?.faza;
        if (f !== fazy.get(z)) {
          if (f === 'vypad') zahraj('suchot', 0.8);
          else if (f === 'jazyk') zahraj('jazyk');
          fazy.set(z, f);
        }
      }
      if (now >= cvrlikO) {
        const sedi = cv.reduce((a, x) => a + (x.stav === 'sedi' ? 1 : 0), 0);
        if (cvrlikO && sedi) zahraj('cvrlik', ok.noc ? 1 : 0.8);
        const d = dalsieCvrliknutie(Math.max(1, sedi), ok.noc, zvukRnd);
        cvrlikO = now + d * 1000;
      }
      fps = cielFps(hybe || animuje);
      const tex = texRef.current;
      const vz = vzhladRef.current;
      const termoNa = termoRef.current;
      const den = q(ok.svetlo * vz.nalada.svetlo);
      if (!termoNa && (naladaKes.n !== vz.nalada || naladaKes.kluc !== String(den))) naladaKes = { kluc: String(den), n: vz.nalada, pic: naObrazok(kresliNaladu(svet, vz.nalada, den), svet.w, svet.h, hustota) };
      if (termoNa && termoKes.kluc !== q(ok.svetlo) && vz.dek) termoKes = { kluc: q(ok.svetlo), pic: naObrazok(kresliTermoPozadie(svet, vz.dek, q(ok.svetlo)), svet.w, svet.h, mierka * 0.5) };
      const T = termoScena(ok.svetlo);
      // lampa pri zlej pohode občas zabliká (jemne)
      const blik = vz.prost.blikanie > 0 && Math.sin(now / 53) * Math.sin(now / 137) > 0.82 ? 1 - 0.4 * vz.prost.blikanie : 1;
      if (blik < 1 && !blikalo) zahraj('lampa');
      blikalo = blik < 1;
      const kam = kamRef.current;
      setPic(createPicture((c) => {
        c.save();
        c.scale(mierka * kam.z, mierka * kam.z);
        c.translate(-kam.x, -kam.y);
        if (termoNa) {
          if (termoKes.pic) polozObrazok(c, termoKes.pic, svet.w, svet.h);
          const pv = Skia.Paint();
          pv.setAntiAlias(true);
          pv.setColor(Skia.Color(termoFarba(T.vajicko)));
          for (const v of vajicka) c.drawOval(Skia.XYWHRect(v.x - 9, v.y - 12, 18, 24), pv);
          if (jama && (mrtve.length || pochRef.current.size)) { pv.setColor(Skia.Color(termoFarba(T.zem - 3))); c.drawCircle(jama.x, jama.y, jama.r, pv); }
          pv.setColor(Skia.Color(termoFarba(T.cvrcek)));
          for (const x of cv) if (x.stav !== 'skryty' && x.stav !== 'zjedeny') c.drawCircle(x.x, x.y, 4.5, pv);
        } else {
        polozObrazok(c, pozadie, svet.w, svet.h);
        kresliLampu(c, svet, ok.svetlo * blik);
        for (const v of vajicka) kresliVajicko(c, v.x, v.y, v.seed);
        const kopcek = Math.max(0, 1 - (now - kopcekRef.current) / 4000);
        if (jama && (mrtve.length || kopcek > 0 || pochRef.current.size)) {
          const tah = tahRef.current?.z;
          const nad = tah ? (() => { const o = osTela(napozuj(tah.j.kostra, tah.telo)); return nadJamou(o.x, o.y, jama); })() : false;
          kresliJamu(c, jama, nad ? 1 : tah ? 0.25 + 0.2 * Math.sin(now / 200) : 0, mrtve.length ? 0 : kopcek);
        }
        // cvrčky na zemi pod jaštericami, vo vzduchu a na jazyku nad nimi
        for (const x of cv) if (x.z < 3 && x.stav !== 'chyteny' && x.stav !== 'skryty') kresliCvrcka(c, x, farbyCv);
        }
        // mŕtve: prevrátené na chrbát (zrkadlo cez os tela), ťahané sú „vo vzduchu“
        for (const z of mrtve) {
          const pr = prevrat((now - (smrtRef.current.get(z) ?? 0)) / 1000);
          let k = napozuj(z.j.kostra, z.telo);
          if (pr.f < 0) k = pozaMrtvej(k);
          const os = osTela(k);
          const tah = tahRef.current?.z === z;
          const od = pochRef.current.get(z);
          const b = od !== undefined ? pochovanie((now - od) / 1000) : null;
          const zdvih = tah ? 0.8 : pr.zdvih;
          c.save();
          if (b && jama) c.translate((jama.x - os.x) * b.vtah, (jama.y - os.y) * b.vtah);
          c.translate(os.x, os.y);
          if (b) c.scale(b.mierka, b.mierka);
          c.rotate(((os.a + pr.kyv) * 180) / Math.PI, 0, 0);
          c.scale(1 + 0.12 * zdvih, Math.sign(pr.f || 1) * Math.max(0.06, Math.abs(pr.f)) * (1 + 0.12 * zdvih));
          c.rotate((-os.a * 180) / Math.PI, 0, 0);
          c.translate(-os.x, -os.y);
          if (termoNa) { kresliTermoJastericu(c, k, null, T.zem); c.restore(); continue; }
          c.save();
          c.translate(zdvih * 7, zdvih * 9);
          kresliTien(c, k, tienFarba);
          c.restore();
          const img = tex.get(z);
          if (img) kresliJastericu(c, z.j, img, z.teplota, z.vek, k, { oci: pr.oci, zivanie: -1, bezTiena: true, naChrbte: pr.f < 0, krizik: pr.krizik });
          c.restore();
        }
        const vsetky = zive.filter((z) => !z.odisla);
        const kostry = vsetky.map((z) => napozuj(z.j.kostra, z.telo));
        if (termoNa) {
          kostry.forEach((k, i) => kresliTermoJastericu(c, k, vsetky[i].teplota, T.zem));
          // kôra je chladnejšia a zakryje, kto pod ňou spí (priesvitne)
          const u = svet.ukryt;
          const pk = Skia.Paint();
          pk.setColor(Skia.Color(termoFarba(T.kora, 0.6)));
          c.drawRRect(Skia.RRectXY(Skia.XYWHRect(u.x - u.r * 1.1, u.y - u.r * 0.75, u.r * 2.2, u.r * 1.5), u.r * 0.7, u.r * 0.7), pk);
          c.restore();
          return;
        }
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
        if (vz.rastliny) polozObrazok(c, vz.rastliny, svet.w, svet.h);
        if (naladaKes.pic) polozObrazok(c, naladaKes.pic, svet.w, svet.h);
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
        setLezi(mrtve.length);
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
  }, [svet, pozadie, mierka, jama, hustota]);

  const plochaRef = useRef({ x: 0, y: 0 });
  const plochaView = useRef<ComponentRef<typeof View>>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!rozmer || rozmer.w !== width || rozmer.h !== height) setRozmer({ w: width, h: height });
  };
  /** Ťuk: najbližšia jašterica (ktorýkoľvek bod chrbtice) alebo vajíčko do ~40 jednotiek. */
  const najblizsi = (x: number, y: number, lenMrtve: boolean) => {
    let naj: { kluc: string | null; z: Zviera | null } | null = null, d = lenMrtve ? 48 : 40;
    const { zive, mrtve, vajicka, kluce } = scenaRef.current;
    const tm = testMrtveRef.current;
    const mrtveVsetky = [...mrtve, ...zive.filter((z) => tm.has(z))].filter((z) => !pochovaneRef.current.has(z) && !pochRef.current.has(z));
    for (const z of lenMrtve ? mrtveVsetky : [...zive.filter((z) => !tm.has(z)), ...mrtveVsetky]) {
      for (let i = 0; i < z.telo.px.length; i++) {
        const dd = Math.hypot(z.telo.px[i] - x, z.telo.py[i] - y);
        if (dd < d) { d = dd; naj = { kluc: kluce.get(z) ?? null, z: mrtveVsetky.includes(z) ? z : null }; }
      }
    }
    if (!lenMrtve) for (const v of vajicka) {
      const dd = Math.hypot(v.x - x, v.y - y);
      if (dd < d) { d = dd; naj = { kluc: v.kluc, z: null }; }
    }
    return naj;
  };
  const mierkaRef = useRef(mierka);
  mierkaRef.current = mierka;
  const svetRef = useRef(svet);
  svetRef.current = svet;
  const jamaRef = useRef(jama);
  jamaRef.current = jama;
  /** Ťuk otvorí kartu; mŕtvu jaštericu možno chytiť a prstom preniesť do jamy.
   *  Fáza 7: dva prsty = zoom + posun; jeden prst po prázdnom mieste pri priblížení = posun kamery. */
  const pinchRef = useRef<{ k0: Kamera; d0: number; m0: { x: number; y: number } } | null>(null);
  const nastavKameru = (k: Kamera) => {
    kamRef.current = k;
    setZoom((z) => (Math.abs(z - k.z) > 0.01 ? k.z : z));
  };
  const pan = useMemo(() => {
    const dvaPrsty = (e: GestureResponderEvent) => {
      const t = e.nativeEvent.touches;
      if (t.length < 2) return null;
      const m = mierkaRef.current;
      // pageX/Y: locationX pri viacerých prstoch na Androide býva voči rôznym prvkom
      const ax = t[0].pageX / m, ay = t[0].pageY / m, bx = t[1].pageX / m, by = t[1].pageY / m;
      return { d: Math.hypot(ax - bx, ay - by), m: { x: (ax + bx) / 2 - plochaRef.current.x / m, y: (ay + by) / 2 - plochaRef.current.y / m } };
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => !tahRef.current?.z && !pinchRef.current,
      onPanResponderGrant: (e) => {
        const m = mierkaRef.current;
        const sx = e.nativeEvent.locationX / m, sy = e.nativeEvent.locationY / m;
        plochaRef.current = { x: e.nativeEvent.pageX - e.nativeEvent.locationX, y: e.nativeEvent.pageY - e.nativeEvent.locationY };
        const { x, y } = naSvet(kamRef.current, sx, sy);
        const n = najblizsi(x, y, true);
        tahRef.current = { z: n?.z ?? null, x0: x, y0: y, x, y, pohyb: 0, k0: kamRef.current, posuva: false };
      },
      onPanResponderMove: (e, g) => {
        const t = tahRef.current;
        const sv = svetRef.current;
        if (!t || !sv) return;
        const m = mierkaRef.current;
        const dva = dvaPrsty(e);
        if (dva) {
          // druhý prst: pustí, čo držal, a zoomuje/posúva
          if (!pinchRef.current) pinchRef.current = { k0: kamRef.current, d0: dva.d, m0: dva.m };
          const pc = pinchRef.current;
          nastavKameru(pinch(pc.k0, pc.d0, dva.d, pc.m0, dva.m, sv.w, sv.h));
          t.pohyb = 99; t.z = null;
          return;
        }
        if (pinchRef.current) return; // po pinchi až do pustenia nič
        const k = kamRef.current;
        t.pohyb = Math.max(t.pohyb, Math.hypot(g.dx, g.dy));
        if (!t.z) {
          if (t.k0.z > 1.01 && t.pohyb > 6) { t.posuva = true; nastavKameru(posun(t.k0, g.dx / m, g.dy / m, sv.w, sv.h)); }
          return;
        }
        const p = drzVnutri(t.x0 + g.dx / m / k.z, t.y0 + g.dy / m / k.z, sv);
        if (t.pohyb > 6) posunTelo(t.z.telo, p.x - t.x, p.y - t.y);
        t.x = p.x; t.y = p.y;
      },
      onPanResponderRelease: () => {
        const t = tahRef.current;
        tahRef.current = null;
        if (pinchRef.current) { pinchRef.current = null; return; }
        if (!t) return;
        const j = jamaRef.current;
        if (t.z && t.pohyb > 6) {
          const o = osTela(napozuj(t.z.j.kostra, t.z.telo));
          if (j && nadJamou(o.x, o.y, j)) { pochRef.current.set(t.z, Date.now()); zahraj('suchot'); }
          return;
        }
        if (t.pohyb < 12) {
          zahraj('sklo');
          const n = najblizsi(t.x0, t.y0, false);
          if (n?.kluc && !(n.z && testMrtveRef.current.has(n.z))) cbRef.current.onTuk?.(n.kluc);
        }
      },
      onPanResponderTerminate: () => { tahRef.current = null; pinchRef.current = null; },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // web: koliesko myši = zoom (na mobile pinch); 🧪 ladenie.kamera pre Playwright
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = plochaView.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    const kolieso = (ev: WheelEvent) => {
      const sv = svetRef.current;
      if (!sv) return;
      ev.preventDefault();
      const r = el.getBoundingClientRect();
      const m = mierkaRef.current;
      nastavKameru(zoomOkolo(kamRef.current, ev.deltaY < 0 ? 1.15 : 1 / 1.15, (ev.clientX - r.left) / m, (ev.clientY - r.top) / m, sv.w, sv.h));
    };
    el.addEventListener('wheel', kolieso, { passive: false });
    return () => el.removeEventListener('wheel', kolieso);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rozmer]);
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
  /** 🧪 testovacia smrť: náhodná živá padne na chrbát (len na obrazovke, dáta sa nemenia). */
  const testovaciaSmrt = () => {
    const { zive } = scenaRef.current;
    const kandidati = zive.filter((z) => !testMrtveRef.current.has(z) && !z.odisla);
    if (!kandidati.length) return;
    // radšej tá, ktorá nie je pod kôrou (aby bolo prevrátenie vidno)
    const u = svet?.ukryt;
    const z = u ? kandidati.reduce((a, b) => (Math.hypot(b.telo.px[0] - u.x, b.telo.py[0] - u.y) > Math.hypot(a.telo.px[0] - u.x, a.telo.py[0] - u.y) ? b : a)) : kandidati[0];
    if (z.lov) { z.lov.c.lovec = -1; z.lov = null; }
    z.jazyk = 0; z.zivanie = -1; z.hybe = false;
    testMrtveRef.current.add(z);
    smrtRef.current.set(z, Date.now());
    setNast((n) => ({ ...n })); // prepočet textúr (sivé sklo)
  };
  const nastav = (z: Partial<Nastavenie>) => setNast((n) => ({ ...n, ...z }));

  return (
    <View style={s.wrap}>
      <View ref={plochaView} style={s.plocha} onLayout={onLayout} accessibilityLabel="Plocha terária" {...pan.panHandlers}>
        {rozmer && <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">{pic && <Picture picture={pic} />}</Canvas>}
        {termo && (
        <View style={s.legenda} pointerEvents="none" accessibilityLabel={`Termokamera, stupnica ${TERMO_MIN} až ${TERMO_MAX} stupňov`}>
          <Text style={s.legendaText}>{TERMO_MIN} °C</Text>
          <View style={s.pruh}>
            {Array.from({ length: 16 }, (_, i) => <View key={i} style={{ flex: 1, backgroundColor: termoFarba(TERMO_MIN + ((TERMO_MAX - TERMO_MIN) * (i + 0.5)) / 16) }} />)}
          </View>
          <Text style={s.legendaText}>{TERMO_MAX} °C</Text>
        </View>
      )}
      </View>
      {lezi > 0 && (
        <View style={s.rada} pointerEvents="none">
          <Text style={s.radaText}>{lezi === 1 ? 'Niekto vychladol. Prenes ho prstom do jamy vpravo dole.' : `Vychladli ${lezi}. Prenes ich prstom do jamy vpravo dole.`}</Text>
        </View>
      )}
      {nast.test && (
        <View style={s.badge} pointerEvents="none">
          <Text style={s.badgeText} testID="fps">
            {stat.fps.toFixed(1)} FPS (cieľ {stat.ciel}) · {stat.ms.toFixed(1)} ms
          </Text>
          {zoznam.map((t, i) => <Text key={i} style={s.zoznam}>{t}</Text>)}
        </View>
      )}
      <Pressable onPress={() => nastav({ test: !nast.test })} style={s.test} hitSlop={4} accessibilityLabel="Testovacie ovládače">
        <Text style={{ fontSize: 16 }}>🧪</Text>
      </Pressable>
      <Pressable onPress={() => setTermo((t) => !t)} style={[s.test, s.termoBtn, termo && s.termoBtnOn]} hitSlop={4} accessibilityLabel={termo ? 'Vypnúť termokameru' : 'Termokamera'} accessibilityRole="switch" accessibilityState={{ checked: termo }}>
        <Text style={{ fontSize: 16 }}>🌡</Text>
      </Pressable>
      {zoom > 1.01 && (
        <Pressable onPress={() => nastavKameru(KAMERA_0)} style={[s.test, s.zoomBtn]} hitSlop={4} accessibilityLabel="Celé terárium">
          <Text style={s.zoomText}>{zoom.toFixed(1)}×</Text>
        </Pressable>
      )}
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
            {chip('Smrť', false, testovaciaSmrt)}
          </View>
          <View style={s.riadok}>
            {chip('Pohoda: dáta', nast.pohoda === null, () => nastav({ pohoda: null }))}
            {chip('Darí sa', nast.pohoda === 0.9, () => nastav({ pohoda: 0.9 }))}
            {chip('Nedarí sa', nast.pohoda === 0.1, () => nastav({ pohoda: 0.1 }))}
            {chip('Počasie: skutočné', nast.pocasie === null, () => nastav({ pocasie: null }))}
            {chip('Jasno', nast.pocasie === 'jasno', () => nastav({ pocasie: 'jasno' }))}
            {chip('Dážď', nast.pocasie === 'dazd', () => nastav({ pocasie: 'dazd' }))}
            {chip('Sneh', nast.pocasie === 'sneh', () => nastav({ pocasie: 'sneh' }))}
            {chip('Búrka', nast.pocasie === 'burka', () => nastav({ pocasie: 'burka' }))}
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: UI.pozadie, userSelect: 'none' },
  plocha: { flex: 1, overflow: 'hidden', backgroundColor: UI.terarium },
  badge: { position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: '#fff', fontFamily: F.text, fontSize: 11, fontVariant: ['tabular-nums'] },
  rada: { position: 'absolute', top: 54, left: 16, right: 16, alignItems: 'center' },
  radaText: { color: UI.text, fontFamily: F.text, fontSize: 13, backgroundColor: 'rgba(18,18,24,0.78)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, overflow: 'hidden', textAlign: 'center' },
  zoznam: { color: UI.textTichy, fontFamily: F.text, fontSize: 10 },
  test: { position: 'absolute', top: 6, right: 6, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  termoBtn: { right: 52 },
  termoBtnOn: { backgroundColor: 'rgba(222,62,48,0.85)' },
  zoomBtn: { right: 98, width: 48 },
  zoomText: { color: '#fff', fontSize: 12, fontFamily: F.tucne, fontVariant: ['tabular-nums'] },
  legenda: { position: 'absolute', left: 16, right: 16, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 },
  legendaText: { color: '#fff', fontFamily: F.text, fontSize: 11, fontVariant: ['tabular-nums'] },
  pruh: { flex: 1, height: 8, flexDirection: 'row', borderRadius: 4, overflow: 'hidden' },
  panel: { backgroundColor: UI.karta, paddingVertical: 6, paddingHorizontal: 6, gap: 6 },
  riadok: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 14, borderWidth: 1.5, borderColor: UI.olovo, backgroundColor: UI.pozadie },
  chipOn: { backgroundColor: UI.akcent },
  chipText: { color: UI.text, fontFamily: F.text, fontSize: 12 },
  chipTextOn: { color: UI.olovo, fontFamily: F.tucne },
});
