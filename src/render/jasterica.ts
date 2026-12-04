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
function obrysTela(k: Jasterica['kostra']) {
  const { stavce, r } = k;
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
export type Vyraz = { oci: number; zivanie: number; bezTiena?: boolean; /** Fáza 5: vysunutie jazyka 0–1. */ jazyk?: number };

/** Tieň (svetlo zhora zľava): obrys tela, nohy, prsty farbou `tien`. */
export function kresliTien(c: SkCanvas, k: Jasterica['kostra'], tien: ReturnType<typeof Skia.Paint>) {
  c.save();
  c.translate(2.2, 3);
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
