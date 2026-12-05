// Kreslenie jašterice cez Skiu. Telo = textúra skla natiahnutá na pás trojuholníkov
// pozdĺž chrbtice (drawVertices) → vo Fáze 3 stačí meniť body chrbtice.
import {
  AlphaType, BlendMode, BlurStyle, ColorType, FilterMode, MipmapMode, PaintStyle, Skia, StrokeCap, StrokeJoin,
  TileMode, VertexMode, type SkCanvas, type SkImage, type SkPoint,
} from '@shopify/react-native-skia';
import { farbaRole, vyfarbi } from '../creature/glass';
import type { Jasterica } from '../creature/lizard';
import type { Bod } from '../creature/skeleton';
import { skloPri } from '../art/palettes';
import { mix } from '../art/color';
import { JAZYK } from '../creature/behavior';

export function skloObrazok(j: Jasterica, teplota: number, vek: number): SkImage | null {
  const { sklo } = j;
  const px = vyfarbi(sklo, teplota, vek);
  return Skia.Image.MakeImage(
    { width: sklo.w, height: sklo.h, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul },
    Skia.Data.fromBytes(px),
    sklo.w * 4,
  );
}

function cesta(pts: Bod[]) {
  return Skia.Path.Polygon(pts, true);
}

/** Obrys tela (na tieň). */
export function obrysTela(k: Jasterica['kostra'], f = 1) {
  const { stavce } = k;
  const r = f === 1 ? k.r : k.r.map((x) => x * f);
  const lavy: Bod[] = [];
  const pravy: Bod[] = [];
  stavce.forEach((st, i) => {
    const nx = -Math.sin(st.a);
    const ny = Math.cos(st.a);
    lavy.push({ x: st.x - nx * r[i], y: st.y - ny * r[i] });
    pravy.push({ x: st.x + nx * r[i], y: st.y + ny * r[i] });
  });
  return cesta([...lavy, ...pravy.reverse()]);
}

/** Výraz (Fáza 3): oči 1 = otvorené, 0 = zavreté; zivanie 0–1 = priebeh zívnutia, < 0 = nie.
 *  bezTiena: tieň kreslí volajúci naraz pre všetky jašterice (jeden blur = lacnejšie). */
export type Vyraz = {
  oci: number; zivanie: number; bezTiena?: boolean; /** Fáza 5: vysunutie jazyka 0–1. */ jazyk?: number;
  /** Fáza 6: leží na chrbte — bruško namiesto skla chrbta, bez hrebeňa, krížiky namiesto očí. */
  naChrbte?: boolean;
  krizik?: boolean;
};

/** Tieň (svetlo zhora zľava): obrys tela, nohy, prsty farbou `tien`. */
export function kresliTien(c: SkCanvas, k: Jasterica['kostra'], tien: ReturnType<typeof Skia.Paint>, dx = 2.2, dy = 3) {
  c.save();
  c.translate(dx, dy);
  c.drawPath(obrysTela(k), tien);
  const tienCiara = tien.copy();
  tienCiara.setStyle(PaintStyle.Stroke);
  tienCiara.setStrokeCap(StrokeCap.Round);
  for (const n of k.nohy) {
    n.kusy.forEach((q) => c.drawPath(cesta(q.pts), tien));
    n.prsty.forEach((pr) => { tienCiara.setStrokeWidth(pr.w + 1); c.drawLine(pr.a.x, pr.a.y, pr.b.x, pr.b.y, tienCiara); });
  }
  c.restore();
}

export function kresliJastericu(
  c: SkCanvas, j: Jasterica, obr: SkImage, teplota: number, vek: number,
  kostra?: Jasterica['kostra'], vyraz?: Vyraz,
) {
  const { sklo } = j;
  const k = kostra ?? j.kostra;
  const p = sklo.paleta;
  const olovo = Skia.Color(p.olovo);

  if (!vyraz?.bezTiena) {
    const tien = Skia.Paint();
    tien.setAntiAlias(true);
    tien.setColor(Skia.Color('rgba(0,0,0,0.45)'));
    tien.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 2.2, true));
    kresliTien(c, k, tien);
  }

  const vypln = Skia.Paint();
  vypln.setAntiAlias(true);
  const linka = Skia.Paint();
  linka.setAntiAlias(true);
  linka.setStyle(PaintStyle.Stroke);
  linka.setStrokeJoin(StrokeJoin.Round);
  linka.setStrokeCap(StrokeCap.Round);
  linka.setColor(olovo);

  const kus = (q: { pts: Bod[]; rola: Parameters<typeof farbaRole>[1]; olovo: number }) => {
    const path = cesta(q.pts);
    vypln.setColor(Skia.Color(farbaRole(p, q.rola, teplota, vek)));
    c.drawPath(path, vypln);
    linka.setStrokeWidth(q.olovo);
    c.drawPath(path, linka);
  };

  k.pod.forEach(kus);

  // ——— nohy a prsty ———
  const farbaNohy = farbaRole(p, 'noha', teplota, vek);
  for (const n of k.nohy) {
    for (const pr of n.prsty) {
      linka.setStrokeWidth(pr.w + 1.1);
      c.drawLine(pr.a.x, pr.a.y, pr.b.x, pr.b.y, linka);
    }
    const prstSklo = linka.copy();
    prstSklo.setColor(Skia.Color(farbaNohy));
    for (const pr of n.prsty) {
      prstSklo.setStrokeWidth(Math.max(0.4, pr.w - 0.5));
      c.drawLine(pr.a.x + (pr.b.x - pr.a.x) * 0.3, pr.a.y + (pr.b.y - pr.a.y) * 0.3, pr.b.x, pr.b.y, prstSklo);
    }
    n.kusy.slice().reverse().forEach(kus);
  }

  if (vyraz?.naChrbte) {
    kresliBrucho(c, k, p, teplota, vek, linka, vypln);
  } else {
  // ——— telo: textúra na páse pozdĺž chrbtice ———
  const rT = sklo.h / sklo.ppu / 2;
  const pos: SkPoint[] = [];
  const tex: SkPoint[] = [];
  const idx: number[] = [];
  const cols = [-1, 0, 1];
  k.stavce.forEach((st, i) => {
    const nx = -Math.sin(st.a);
    const ny = Math.cos(st.a);
    for (const cc of cols) {
      const y = cc * rT;
      pos.push({ x: st.x + nx * y, y: st.y + ny * y });
      tex.push({ x: st.s * sklo.ppu, y: (y + rT) * sklo.ppu });
    }
    if (i > 0) {
      const a = (i - 1) * 3;
      const b = i * 3;
      for (let q = 0; q < 2; q++) idx.push(a + q, b + q, a + q + 1, a + q + 1, b + q, b + q + 1);
    }
  });
  const verts = Skia.MakeVertices(VertexMode.Triangles, pos, tex, undefined, idx);
  const telo = Skia.Paint();
  telo.setAntiAlias(true);
  telo.setShader(obr.makeShaderOptions(TileMode.Decal, TileMode.Decal, FilterMode.Linear, MipmapMode.None));
  c.drawVertices(verts, BlendMode.Dst, telo);

  k.nad.forEach(kus);
  }

  // ——— zívnutie: ústa sa otvoria pred čumákom ———
  if (vyraz && vyraz.zivanie >= 0) {
    const o = Math.sin(Math.PI * Math.min(1, vyraz.zivanie));
    const st0 = k.stavce[0];
    const iH = Math.min(k.stavce.length - 1, Math.round((k.H * 0.35) / k.ds));
    const st1 = k.stavce[iH];
    const tx = -Math.cos(st0.a);
    const ty = -Math.sin(st0.a);
    const w = k.r[iH] * 0.75;
    const usta = [
      { x: st1.x - ty * w * o * 0.6, y: st1.y + tx * w * o * 0.6 },
      { x: st0.x + tx * 5 * o - ty * w * o, y: st0.y + ty * 5 * o + tx * w * o },
      { x: st0.x + tx * 7 * o, y: st0.y + ty * 7 * o },
      { x: st0.x + tx * 5 * o + ty * w * o, y: st0.y + ty * 5 * o - tx * w * o },
      { x: st1.x + ty * w * o * 0.6, y: st1.y - tx * w * o * 0.6 },
    ];
    vypln.setColor(Skia.Color('#c8566a'));
    const pu = cesta(usta);
    c.drawPath(pu, vypln);
    linka.setStrokeWidth(0.9);
    c.drawPath(pu, linka);
  }

  // ——— jazyk (Fáza 5): ružový, s lepkavou guľkou na konci ———
  if (vyraz?.jazyk && vyraz.jazyk > 0.02) {
    const st0 = k.stavce[0];
    const tx = -Math.cos(st0.a), ty = -Math.sin(st0.a);
    const L = vyraz.jazyk * JAZYK;
    const j = Skia.Paint();
    j.setAntiAlias(true);
    j.setStyle(1);
    j.setStrokeCap(1);
    j.setStrokeWidth(2.4);
    j.setColor(Skia.Color('#d9627a'));
    c.drawLine(st0.x, st0.y, st0.x + tx * L, st0.y + ty * L, j);
    vypln.setColor(Skia.Color('#e98a9c'));
    c.drawCircle(st0.x + tx * L, st0.y + ty * L, 2.6, vypln);
  }

  // ——— oči: guľaté sklíčka s odleskom (viečko sa zatvára naprieč hlavou) ———
  const otv = vyraz ? Math.max(0, Math.min(1, vyraz.oci)) : 1;
  const aOci = k.stavce[Math.min(k.stavce.length - 1, Math.round((k.H * 0.5) / k.ds))].a;
  if (vyraz?.krizik) {
    // krížiky: dve olovené čiarky na svetlom sklíčku, nič viac
    for (const o of k.oci) {
      vypln.setColor(Skia.Color(farbaRole(p, 'svetle', 0.6, 0)));
      c.drawCircle(o.x, o.y, o.r + 1.3, vypln);
      linka.setStrokeWidth(Math.max(1, o.r * 0.45));
      const d = o.r * 0.95 + 0.5;
      c.drawLine(o.x - d, o.y - d, o.x + d, o.y + d, linka);
      c.drawLine(o.x - d, o.y + d, o.x + d, o.y - d, linka);
    }
    return;
  }
  for (const o of k.oci) {
    vypln.setColor(olovo);
    c.drawCircle(o.x, o.y, o.r + 0.8, vypln);
    if (otv < 0.98) {
      vypln.setColor(Skia.Color(farbaRole(p, 'svetle', teplota, vek)));
      c.drawCircle(o.x, o.y, o.r, vypln);
    }
    if (otv > 0.05) {
      c.save();
      c.translate(o.x, o.y);
      c.rotate((aOci * 180) / Math.PI, 0, 0);
      c.scale(1, otv);
      vypln.setColor(Skia.Color(skloPri(p.akcent, teplota, vek)));
      c.drawCircle(0, 0, o.r, vypln);
      vypln.setColor(Skia.Color('#0b0b0e'));
      c.drawCircle(0, 0, o.r * 0.5, vypln);
      c.restore();
      if (otv > 0.6) {
        vypln.setColor(Skia.Color('rgba(255,255,255,0.85)'));
        c.drawCircle(o.x - o.r * 0.35, o.y - o.r * 0.35, o.r * 0.28, vypln);
      }
    }
    if (otv < 0.98) {
      linka.setStrokeWidth(0.7);
      const cx = Math.cos(aOci) * o.r;
      const cy = Math.sin(aOci) * o.r;
      c.drawLine(o.x - cx, o.y - cy, o.x + cx, o.y + cy, linka);
    }
  }
}

/**
 * Fáza 6: bruško hore. Svetlé opálové sklo (farba brucha palety), priečne rady brušných
 * šupín ako olovené priečky, hrdlo do farby akcentu. Žiadna textúra chrbta → vidno, že leží na chrbte.
 */
function kresliBrucho(
  c: SkCanvas, k: Jasterica['kostra'], p: Jasterica['sklo']['paleta'], teplota: number, vek: number,
  linka: ReturnType<typeof Skia.Paint>, vypln: ReturnType<typeof Skia.Paint>,
) {
  const obrys = obrysTela(k);
  // mŕtva by bola sivá; bruško nechávame pastelové (nie morbídne), len trochu vybledne
  const brucho = skloPri(p.brucho, Math.max(0.5, teplota), Math.min(0.45, vek));
  vypln.setColor(Skia.Color(brucho));
  c.drawPath(obrys, vypln);
  // hrdlo (prvá polovica hlavy po krk) do akcentu, jemne
  const n = k.stavce.length;
  const iKrk = Math.min(n - 1, Math.round(k.krk / k.ds));
  const hrdlo: Bod[] = [];
  const hrdlo2: Bod[] = [];
  for (let i = Math.round(iKrk * 0.35); i <= iKrk; i++) {
    const st = k.stavce[i];
    const nx = -Math.sin(st.a), ny = Math.cos(st.a);
    const r = k.r[i] * 0.72;
    hrdlo.push({ x: st.x - nx * r, y: st.y - ny * r });
    hrdlo2.push({ x: st.x + nx * r, y: st.y + ny * r });
  }
  if (hrdlo.length > 2) {
    vypln.setColor(Skia.Color(mix(brucho, skloPri(p.akcent, 0.5, Math.min(0.45, vek)), 0.3)));
    vypln.setAlphaf(0.8);
    c.drawPath(cesta([...hrdlo, ...hrdlo2.reverse()]), vypln);
    vypln.setAlphaf(1);
  }
  // priečne rady šupín (brušné štítky), na chvoste hustejšie a užšie
  const sup = linka.copy();
  sup.setColor(Skia.Color(mix(brucho, p.olovo, 0.3)));
  sup.setStrokeWidth(0.55);
  const krok = Math.max(3, Math.round(5 / k.ds));
  for (let i = iKrk + krok; i < n - 2; i += i < k.panva / k.ds ? krok : Math.max(2, krok - 1)) {
    const st = k.stavce[i];
    const nx = -Math.sin(st.a), ny = Math.cos(st.a);
    const r = k.r[i] * 0.78;
    c.drawLine(st.x - nx * r, st.y - ny * r, st.x + nx * r, st.y + ny * r, sup);
  }
  // odlesk
  const lesk = Skia.Paint();
  lesk.setAntiAlias(true);
  lesk.setColor(Skia.Color('rgba(255,255,255,0.22)'));
  const iT = Math.min(n - 1, Math.round((k.krk + k.panva) / 2 / k.ds));
  const st = k.stavce[iT];
  c.drawCircle(st.x - Math.sin(st.a) * k.r[iT] * 0.35, st.y + Math.cos(st.a) * k.r[iT] * 0.35, k.r[iT] * 0.35, lesk);
  linka.setStrokeWidth(OBRYS);
  c.drawPath(obrys, linka);
  // jazyk vyplazený nabok (kreslený, nie morbídny)
  const h = k.stavce[0];
  const tx = -Math.cos(h.a), ty = -Math.sin(h.a);
  const nx = -Math.sin(h.a), ny = Math.cos(h.a);
  const j = Skia.Paint();
  j.setAntiAlias(true);
  j.setStyle(PaintStyle.Stroke);
  j.setStrokeCap(StrokeCap.Round);
  j.setStrokeWidth(2.2);
  j.setColor(Skia.Color('#d9627a'));
  const kon = { x: h.x + tx * 3 + nx * 4.5, y: h.y + ty * 3 + ny * 4.5 };
  c.drawLine(h.x + tx * 0.5, h.y + ty * 0.5, kon.x, kon.y, j);
}
const OBRYS = 1.4;
