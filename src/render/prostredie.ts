// Fáza 7: kreslenie prostredia terária. Všetko statické sa kreslí do SkPicture raz (pri zmene pohody / počasia /
// svetla po krokoch) a na snímku sa len položí → žiadna práca navyše za snímok.
import { FilterMode, MipmapMode, Skia, createPicture, type SkCanvas, type SkImage, type SkPicture } from '@shopify/react-native-skia';
import type { Svet } from '../creature/behavior';
import type { Dekoracie, Rastlina } from '../creature/dekoracie';
import type { Jasterica } from '../creature/lizard';
import type { Prostredie } from '../logic/prostredie';
import type { Nalada } from '../logic/pocasie';
import { mix } from '../art/color';
import { rng } from '../logic/random';
import { smer } from '../art/ui';
import { termoFarba, termoJasterica, termoScena } from '../art/termo';
import { kresliTien, obrysTela } from './jasterica';

const UI = smer();
const paint = (farba?: string) => {
  const p = Skia.Paint();
  p.setAntiAlias(true);
  if (farba) p.setColor(Skia.Color(farba));
  return p;
};
const olovo = (w: number) => {
  const l = paint(UI.olovo);
  l.setStyle(1);
  l.setStrokeWidth(w);
  return l;
};

function polygonKamena(k: { x: number; y: number; r: number }) {
  const body = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = k.r * (0.85 + 0.15 * Math.sin(i * 2.3 + k.x));
    body.push({ x: k.x + Math.cos(a) * rr, y: k.y + Math.sin(a) * rr });
  }
  return body;
}

/** Zem, mach, kamene a miska s vodou (pod jaštericami). */
export function kresliZem(svet: Svet, dek: Dekoracie, pr: Prostredie): SkPicture {
  return createPic(svet, (c) => {
    const p = paint(UI.terarium);
    c.drawRect(Skia.XYWHRect(0, 0, svet.w, svet.h), p);
    // hrabanka: drobné zrnká (pri zlej pohode sivšie)
    const r = rng(99);
    for (let i = 0; i < 420; i++) {
      const sed = pr.sedost * 0.6;
      const R = 120 + r() * 60, G = 90 + r() * 40, B = 60 + r() * 30;
      const m = (R + G + B) / 3;
      p.setColor(Skia.Color(`rgba(${R + (m - R) * sed},${G + (m - G) * sed},${B + (m - B) * sed},${0.08 + r() * 0.14})`));
      c.drawCircle(r() * svet.w, r() * svet.h, 1 + r() * 3.5, p);
    }
    // kamene: sivé sklo v olove
    const l3 = olovo(3);
    for (const k of svet.kamene) {
      if (k === svet.voda) continue;
      const tien = paint('rgba(0,0,0,0.45)');
      c.drawCircle(k.x + 5, k.y + 7, k.r, tien);
      const body = polygonKamena(k);
      const n = body.length;
      const cesta = Skia.Path.Polygon(body, true);
      p.setColor(Skia.Color(mix('#5d5a57', '#5f6650', pr.mach * 0.5)));
      c.drawPath(cesta, p);
      for (let i = 0; i < n; i += 2) {
        const f = Skia.Path.Polygon([{ x: k.x - k.r * 0.15, y: k.y - k.r * 0.2 }, body[i], body[(i + 1) % n]], true);
        p.setColor(Skia.Color(mix(i % 4 ? '#6f6b66' : '#4a4846', '#6b7a52', pr.mach * (i % 4 ? 0.55 : 0.3))));
        c.drawPath(f, p);
        c.drawPath(f, l3);
      }
      c.drawPath(cesta, l3);
    }
    // mach: fľaky pribúdajú postupne s jeho silou (pod kameňmi aj na nich)
    const machy = dek.mach.filter((m) => m.prah < pr.mach);
    for (const m of machy) {
      p.setColor(Skia.Color(`rgba(98,112,70,${0.35 + 0.25 * pr.mach})`));
      c.drawCircle(m.x, m.y, m.r, p);
      p.setColor(Skia.Color(`rgba(128,140,90,${0.3 * pr.mach})`));
      c.drawCircle(m.x - m.r * 0.25, m.y - m.r * 0.25, m.r * 0.5, p);
    }
    if (svet.voda) kresliVodu(c, svet.voda, pr.kal);
  });
}

/** Miska s vodou: hlinený okraj, voda čistá modrá → zakalená zelenohnedá. */
function kresliVodu(c: SkCanvas, v: { x: number; y: number; r: number }, kal: number) {
  c.drawCircle(v.x + 4, v.y + 6, v.r, paint('rgba(0,0,0,0.45)'));
  c.drawCircle(v.x, v.y, v.r, paint('#8a6a4c'));
  const voda = paint();
  const stred = mix('#3d7fa8', '#5f6a3c', kal);
  const kraj = mix('#1f4c6e', '#3b3f26', kal);
  voda.setShader(Skia.Shader.MakeRadialGradient({ x: v.x - v.r * 0.2, y: v.y - v.r * 0.25 }, v.r * 0.85,
    [Skia.Color(stred), Skia.Color(kraj)], [0, 1], 0));
  c.drawCircle(v.x, v.y, v.r * 0.76, voda);
  // odlesk (pri kale slabší)
  const lesk = paint(`rgba(255,255,255,${0.35 - 0.25 * kal})`);
  lesk.setStyle(1);
  lesk.setStrokeWidth(2.5);
  lesk.setStrokeCap(1);
  const body = Array.from({ length: 9 }, (_, i) => {
    const a = ((200 + (i / 8) * 60) * Math.PI) / 180;
    return { x: v.x + Math.cos(a) * v.r * 0.55, y: v.y + Math.sin(a) * v.r * 0.55 };
  });
  const obluk = Skia.Path.Polygon(body, false);
  c.drawPath(obluk, lesk);
  const l = olovo(3);
  c.drawCircle(v.x, v.y, v.r, l);
  l.setStrokeWidth(2);
  c.drawCircle(v.x, v.y, v.r * 0.76, l);
}

const ZELENE = ['#3f8a4a', '#5aa65a', '#2f6e44', '#78b860'];
const KVETY = ['#e98aa8', '#f2c94c', '#b48ae0'];

function kresliRastlinu(c: SkCanvas, ra: Rastlina, pr: Prostredie) {
  const p = paint();
  const l = olovo(2);
  const tien = paint('rgba(0,0,0,0.35)');
  const vadne = pr.sedost; // 0–0,7
  const listy = ra.listy.map((li, i) => {
    const d = li.d * (1 - 0.22 * vadne);
    const ohyb = (i % 2 ? 1 : -1) * 0.5 * vadne; // zvädnuté listy sa stáčajú
    const tip = { x: ra.x + Math.cos(li.a + ohyb) * d, y: ra.y + Math.sin(li.a + ohyb) * d };
    const st = { x: ra.x + Math.cos(li.a) * d * 0.5, y: ra.y + Math.sin(li.a) * d * 0.5 };
    const nx = -Math.sin(li.a) * d * li.s, ny = Math.cos(li.a) * d * li.s;
    return { pts: [{ x: ra.x, y: ra.y }, { x: st.x + nx, y: st.y + ny }, tip, { x: st.x - nx, y: st.y - ny }], i, tip };
  });
  c.save();
  c.translate(5, 7);
  for (const li of listy) c.drawPath(Skia.Path.Polygon(li.pts, true), tien);
  c.restore();
  for (const li of listy) {
    const zelena = ZELENE[li.i % ZELENE.length];
    p.setColor(Skia.Color(mix(zelena, '#8d8576', vadne / 0.7 * 0.75)));
    const path = Skia.Path.Polygon(li.pts, true);
    c.drawPath(path, p);
    c.drawPath(path, l);
    const zila = olovo(1.2);
    c.drawLine(ra.x, ra.y, li.tip.x, li.tip.y, zila);
  }
  // kvety: pribúdajú s pohodou (0–3), sklenené päťlístky
  const n = Math.round(pr.kvety * ra.kvety.length);
  for (const kv of ra.kvety.slice(0, n)) {
    const x = ra.x + Math.cos(kv.a) * kv.d, y = ra.y + Math.sin(kv.a) * kv.d;
    p.setColor(Skia.Color(KVETY[kv.farba]));
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      c.drawCircle(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4.2, p);
      c.drawCircle(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4.2, olovo(1.2));
    }
    p.setColor(Skia.Color('#f6e7a8'));
    c.drawCircle(x, y, 3, p);
  }
}

/** Rastliny pri stenách — nad jaštericami (prevísajú), kreslí sa raz. */
export function kresliRastliny(svet: Svet, dek: Dekoracie, pr: Prostredie): SkPicture {
  return createPic(svet, (c) => dek.rastliny.forEach((ra) => kresliRastlinu(c, ra, pr)));
}

/** Nálada počasia: závoj, teplá škvrna slnka z okna vľavo hore, kvapky na skle, námraza v rohoch. `den` 0–1. */
export function kresliNaladu(svet: Svet, n: Nalada, den: number): SkPicture | null {
  if (den <= 0.02 || (n.zavojSila <= 0 && n.slnko <= 0 && n.kvapky <= 0 && n.namraza <= 0)) return null;
  return createPic(svet, (c) => {
    const { w, h } = svet;
    if (n.zavojSila > 0) {
      const [r, g, b] = n.zavoj;
      c.drawRect(Skia.XYWHRect(0, 0, w, h), paint(`rgba(${r},${g},${b},${n.zavojSila * den})`));
    }
    if (n.slnko > 0) {
      const s = paint();
      s.setShader(Skia.Shader.MakeRadialGradient({ x: w * 0.05, y: h * 0.02 }, Math.max(w, h) * 0.75,
        [Skia.Color(`rgba(255,214,140,${0.2 * n.slnko * den})`), Skia.Color(`rgba(255,200,120,${0.07 * n.slnko * den})`), Skia.Color('rgba(255,200,120,0)')],
        [0, 0.5, 1], 0));
      c.drawRect(Skia.XYWHRect(0, 0, w, h), s);
    }
    if (n.kvapky > 0) {
      const r = rng(4242);
      const pocet = Math.round(40 * n.kvapky);
      const kv = paint(`rgba(200,225,255,${0.22 * den})`);
      const lesk = paint(`rgba(255,255,255,${0.45 * den})`);
      const stopa = paint(`rgba(200,225,255,${0.12 * den})`);
      stopa.setStyle(1);
      stopa.setStrokeWidth(1.5);
      for (let i = 0; i < pocet; i++) {
        const x = r() * w, y = r() * h, rr = 2 + r() * 4.5;
        if (r() < 0.3) c.drawLine(x, y - rr * (4 + r() * 8), x, y, stopa);
        c.drawOval(Skia.XYWHRect(x - rr, y - rr * 1.15, rr * 2, rr * 2.3), kv);
        c.drawCircle(x - rr * 0.35, y - rr * 0.45, rr * 0.3, lesk);
      }
    }
    if (n.namraza > 0) {
      const r = rng(77);
      const roh = paint();
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) {
        roh.setShader(Skia.Shader.MakeRadialGradient({ x, y }, Math.min(w, h) * 0.32,
          [Skia.Color(`rgba(225,240,255,${0.32 * n.namraza})`), Skia.Color('rgba(225,240,255,0)')], [0, 1], 0));
        c.drawCircle(x, y, Math.min(w, h) * 0.32, roh);
      }
      // kryštáliky
      const k = paint(`rgba(240,248,255,${0.5 * n.namraza})`);
      k.setStyle(1);
      k.setStrokeWidth(1);
      for (let i = 0; i < 36; i++) {
        const [x0, y0] = [[0, 0], [w, 0], [0, h], [w, h]][i % 4];
        const a = r() * Math.PI * 2, d = r() * Math.min(w, h) * 0.22;
        const x = x0 + (x0 ? -1 : 1) * Math.abs(Math.cos(a)) * d, y = y0 + (y0 ? -1 : 1) * Math.abs(Math.sin(a)) * d;
        const s = 3 + r() * 5;
        for (let q = 0; q < 3; q++) {
          const b = (q / 3) * Math.PI;
          c.drawLine(x - Math.cos(b) * s, y - Math.sin(b) * s, x + Math.cos(b) * s, y + Math.sin(b) * s, k);
        }
      }
    }
  });
}

// ——— termokamera ———

/** Teplotné pozadie: zem, horúca škvrna pod lampou, kamene nahriate lampou, studená voda, chladné rastliny a kôra. */
export function kresliTermoPozadie(svet: Svet, dek: Dekoracie, svetlo: number): SkPicture {
  const T = termoScena(svetlo);
  return createPic(svet, (c) => {
    const { w, h } = svet;
    c.drawRect(Skia.XYWHRect(0, 0, w, h), paint(termoFarba(T.zem)));
    const L = svet.lampa;
    const tepl = paint();
    const kroky = [T.podLampou, (T.podLampou + T.zem) / 2 + 2, T.zem + 1, T.zem];
    tepl.setShader(Skia.Shader.MakeRadialGradient({ x: L.x, y: L.y }, L.r * 2.4, kroky.map((t) => Skia.Color(termoFarba(t))), [0, 0.3, 0.65, 1], 0));
    c.drawCircle(L.x, L.y, L.r * 2.4, tepl);
    for (const k of svet.kamene) {
      if (k === svet.voda) continue;
      const blizko = Math.max(0, 1 - Math.hypot(k.x - L.x, k.y - L.y) / (L.r * 3.5));
      const t = T.zem + (T.kamenPriLampe - T.zem) * blizko;
      c.drawPath(Skia.Path.Polygon(polygonKamena(k), true), paint(termoFarba(t + 1)));
    }
    if (svet.voda) {
      c.drawCircle(svet.voda.x, svet.voda.y, svet.voda.r, paint(termoFarba(T.zem - 1)));
      c.drawCircle(svet.voda.x, svet.voda.y, svet.voda.r * 0.76, paint(termoFarba(T.voda)));
    }
    const u = svet.ukryt;
    c.drawRRect(Skia.RRectXY(Skia.XYWHRect(u.x - u.r * 1.1, u.y - u.r * 0.75, u.r * 2.2, u.r * 1.5), u.r * 0.7, u.r * 0.7), paint(termoFarba(T.kora, 0.55)));
    const rast = paint(termoFarba(T.rastlina, 0.8));
    for (const ra of dek.rastliny) for (const li of ra.listy) {
      const tip = { x: ra.x + Math.cos(li.a) * li.d, y: ra.y + Math.sin(li.a) * li.d };
      const st = { x: ra.x + Math.cos(li.a) * li.d * 0.5, y: ra.y + Math.sin(li.a) * li.d * 0.5 };
      const nx = -Math.sin(li.a) * li.d * li.s, ny = Math.cos(li.a) * li.d * li.s;
      c.drawPath(Skia.Path.Polygon([{ x: ra.x, y: ra.y }, { x: st.x + nx, y: st.y + ny }, tip, { x: st.x - nx, y: st.y - ny }], true), rast);
    }
  });
}

/** Termo jašterica: povrch (obrys + nohy), teplejšie jadro pozdĺž chrbtice. Mŕtva = `stupne` zeme. */
export function kresliTermoJastericu(c: SkCanvas, k: Jasterica['kostra'], teplota: number | null, zemC: number) {
  const t = teplota === null ? { jadro: zemC + 0.5, povrch: zemC } : termoJasterica(teplota);
  kresliTien(c, k, paint(termoFarba(t.povrch)), 0, 0);
  // jadro: dve užšie siluety tela (2 výplne namiesto desiatok čiar)
  const p = paint(termoFarba((t.povrch + t.jadro) / 2));
  c.drawPath(obrysTela(k, 0.7), p);
  p.setColor(Skia.Color(termoFarba(t.jadro)));
  c.drawPath(obrysTela(k, 0.38), p);
}

const createPic = (svet: Svet, fn: (c: SkCanvas) => void): SkPicture => createPicture(fn, Skia.XYWHRect(0, 0, svet.w, svet.h));

/** Statickú vrstvu raz „vypáli“ do obrázka: na snímku je to len blit, nie prehrávanie prechodov a stoviek tvarov.
 *  `hustota` = pixely na jednotku sveta (mierka × hustota displeja, termo stačí polovičná). */
export function naObrazok(pic: SkPicture | null, w: number, h: number, hustota: number): SkImage | null {
  if (!pic) return null;
  const s = Skia.Surface.Make(Math.max(1, Math.ceil(w * hustota)), Math.max(1, Math.ceil(h * hustota)));
  if (!s) return null;
  const c = s.getCanvas();
  c.scale(hustota, hustota);
  c.drawPicture(pic);
  s.flush();
  return s.makeImageSnapshot();
}
const blit = Skia.Paint();
/** Vypálený obrázok cez celý svet (súradnice sveta). */
export function polozObrazok(c: SkCanvas, img: SkImage, w: number, h: number) {
  c.drawImageRectOptions(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(0, 0, w, h), FilterMode.Linear, MipmapMode.None, blit);
}
