// Fáza 6: trofej = vitrážový medailón jašterice, ktorá odišla na slobodu.
// Kreslí sa do plochy 1000 × 1250 (volajúci si ju zmenší): medailón hore, olovená tabuľka dole.
// Prstenec s nápisom (úloha hore, dátumy dole), sklíčka v farbách jej palety, vo vnútri svetlé
// Voronoi sklo, jašterica v plnej sile, stuha s menom. `lesk` 0–1 = svetelný pás cez sklo (animácia).
import { BlendMode, PaintStyle, Skia, StrokeCap, StrokeJoin, type SkCanvas, type SkFont, type SkTypeface } from '@shopify/react-native-skia';
import type { Trofej } from '../model';
import type { Jasterica } from '../creature/lizard';
import { obal } from '../creature/skeleton';
import { skloPri, type Paleta } from '../art/palettes';
import { mix } from '../art/color';
import { kruh, voronoi, type P } from '../art/voronoi';
import { rng } from '../logic/random';
import { dlzkaZivota, obdobie, uspechTrofeje } from '../logic/pamat';
import { stupne } from '../logic/teplota';
import { kresliJastericu, skloObrazok } from './jasterica';

export const TROFEJ_W = 1000;
export const TROFEJ_H = 1250;
const CX = 500, CY = 480, R = 440;
const R_NAPIS = 0.86, R_SKLO = 0.74;

export type PismaTrofeje = { nadpis: SkTypeface | null; kurziva: SkTypeface | null };

const farba = (hex: string, a = 1) => { const c = Skia.Color(hex); return a === 1 ? c : Skia.Color(`rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`); };

function polygon(pts: P[]) { return Skia.Path.Polygon(pts, true); }

function linka(hex: string, w: number) {
  const p = Skia.Paint();
  p.setAntiAlias(true);
  p.setStyle(PaintStyle.Stroke);
  p.setStrokeJoin(StrokeJoin.Round);
  p.setStrokeCap(StrokeCap.Round);
  p.setStrokeWidth(w);
  p.setColor(farba(hex));
  return p;
}

/** Medzikružie od uhla a0 po a1 ako polygón. */
function vysek(r0: number, r1: number, a0: number, a1: number): P[] {
  const n = Math.max(3, Math.ceil(((a1 - a0) / (Math.PI * 2)) * 96));
  const von: P[] = [], dnu: P[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    von.push({ x: CX + Math.cos(a) * r1, y: CY + Math.sin(a) * r1 });
    dnu.push({ x: CX + Math.cos(a) * r0, y: CY + Math.sin(a) * r0 });
  }
  return [...von, ...dnu.reverse()];
}

/** Text po oblúku: hore (zľava doprava, písmená von) alebo dole (písmená dnu, čitateľné). */
function textNaOblúku(c: SkCanvas, text: string, font: SkFont, r: number, stredUhol: number, hore: boolean, paint: ReturnType<typeof Skia.Paint>) {
  const ids = font.getGlyphIDs(text);
  const sirky = font.getGlyphWidths(ids);
  const spolu = sirky.reduce((a, b) => a + b, 0);
  const rr = hore ? r : r + font.getSize() * 0.72;
  let a = stredUhol + (hore ? -1 : 1) * (spolu / rr) / 2;
  const rsx = sirky.map((w) => {
    const stred = a + (hore ? 1 : -1) * (w / 2 / rr);
    const rot = hore ? stred + Math.PI / 2 : stred - Math.PI / 2;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const px = CX + Math.cos(stred) * rr, py = CY + Math.sin(stred) * rr;
    // počiatok glyfu = stred mínus polovica šírky pozdĺž smeru písania
    const x = px - cs * (w / 2), y = py - sn * (w / 2);
    a += (hore ? 1 : -1) * (w / rr);
    return Skia.RSXform(cs, sn, x, y);
  });
  const blob = Skia.TextBlob.MakeFromRSXformGlyphs(ids, rsx, font);
  c.drawTextBlob(blob, 0, 0, paint);
}

/** Skráti text, aby sa zmestil do šírky (s „…“). */
function zmestit(text: string, font: SkFont, max: number): string {
  if (font.getTextWidth(text) <= max) return text;
  let t = text;
  while (t.length > 1 && font.getTextWidth(`${t}…`) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function textStred(c: SkCanvas, text: string, font: SkFont, x: number, y: number, paint: ReturnType<typeof Skia.Paint>) {
  c.drawText(text, x - font.getTextWidth(text) / 2, y, paint, font);
}

/** Zalomí text do riadkov danej šírky (max `riadkov`). */
function zalom(text: string, font: SkFont, max: number, riadkov: number): string[] {
  const slova = text.split(/\s+/);
  const out: string[] = [];
  let r = '';
  for (const s of slova) {
    const t = r ? `${r} ${s}` : s;
    if (font.getTextWidth(t) <= max) r = t;
    else { if (r) out.push(r); r = s; }
  }
  if (r) out.push(r);
  if (out.length > riadkov) { out.length = riadkov; out[riadkov - 1] = zmestit(`${out[riadkov - 1]} …`, font, max); }
  return out;
}

const kes = new Map<string, ReturnType<typeof voronoi>>();
function bunkyPozadia(seed: number) {
  const k = `${seed}`;
  let b = kes.get(k);
  if (!b) {
    const r = rng(seed ^ 0x51ab);
    const body: P[] = [];
    const rr = R * R_SKLO;
    // hustejšie pri okraji (ako skutočná vitráž), riedke v strede za jaštericou
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(0.08 + 0.92 * r()) * rr * 1.02;
      body.push({ x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d });
    }
    b = voronoi(body, kruh(CX, CY, rr, 96));
    kes.set(k, b);
    if (kes.size > 40) kes.clear();
  }
  return b;
}

export function kresliTrofej(c: SkCanvas, t: Trofej, j: Jasterica, pisma: PismaTrofeje, lesk = -1) {
  const p: Paleta = j.sklo.paleta;
  const T = 0.92, V = 0; // v plnej sile: teplá, mladá
  const sk = (hex: string) => skloPri(hex, T, V);
  const olovo = p.olovo;
  const zlato = mix(sk(p.akcent), '#f3d27a', 0.55);

  // ——— pozadie: tmavé sklo podkladu, svetlo zhora ———
  const bg = Skia.Paint();
  bg.setShader(Skia.Shader.MakeRadialGradient({ x: CX, y: CY - 120 }, 900,
    [farba(mix(p.podklad, '#ffffff', 0.08)), farba(mix(p.podklad, '#000000', 0.35)), farba('#08080b')], [0, 0.55, 1], 0));
  c.drawRect(Skia.XYWHRect(0, 0, TROFEJ_W, TROFEJ_H), bg);
  // žiara za medailónom
  const ziara = Skia.Paint();
  ziara.setShader(Skia.Shader.MakeRadialGradient({ x: CX, y: CY }, R * 1.25,
    [farba(sk(p.akcent), 0.35), farba(sk(p.akcent), 0.08), farba(sk(p.akcent), 0)], [0.6, 0.85, 1], 0));
  c.drawCircle(CX, CY, R * 1.25, ziara);

  // ——— prstenec s nápisom (tmavé olovo s jemným leskom) ———
  const vypln = Skia.Paint();
  vypln.setAntiAlias(true);
  vypln.setShader(Skia.Shader.MakeSweepGradient(CX, CY,
    [farba(mix(olovo, '#ffffff', 0.12)), farba(olovo), farba(mix(olovo, '#ffffff', 0.18)), farba(olovo), farba(mix(olovo, '#ffffff', 0.12))], null, 0));
  c.drawCircle(CX, CY, R, vypln);
  vypln.setShader(null);

  // ——— sklenený veniec: sklíčka striedavo v farbách palety ———
  const N = 30;
  const farbyVenca = [p.akcent, p.sklo[0], p.sklo[1], p.sklo[2], p.sklo[0], p.sklo[3]];
  const r0 = R * R_SKLO, r1 = R * (R_NAPIS - 0.015);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / N) * Math.PI * 2 - Math.PI / 2;
    const hex = sk(farbyVenca[i % farbyVenca.length]);
    const am = (a0 + a1) / 2;
    vypln.setShader(Skia.Shader.MakeLinearGradient(
      { x: CX + Math.cos(am) * r1, y: CY + Math.sin(am) * r1 }, { x: CX + Math.cos(am) * r0, y: CY + Math.sin(am) * r0 },
      [farba(mix(hex, '#000000', 0.2)), farba(hex), farba(mix(hex, '#ffffff', 0.3))], [0, 0.5, 1], 0));
    c.drawPath(polygon(vysek(r0, r1, a0, a1)), vypln);
  }
  vypln.setShader(null);
  const olovoHrube = linka(olovo, 7);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 - Math.PI / 2;
    c.drawLine(CX + Math.cos(a) * r0, CY + Math.sin(a) * r0, CX + Math.cos(a) * r1, CY + Math.sin(a) * r1, olovoHrube);
  }

  // ——— vnútro: svetlé Voronoi sklo ———
  const bunky = bunkyPozadia(t.seed);
  const svetleFarby = [mix(sk(p.sklo[3]), '#fffaf0', 0.35), mix(sk(p.brucho), '#fffaf0', 0.3), mix(sk(p.sklo[3]), sk(p.podklad), 0.35), mix(sk(p.brucho), sk(p.akcent), 0.18)];
  const rb = rng(t.seed ^ 0x77);
  for (const b of bunky) {
    const hex = svetleFarby[Math.floor(rb() * svetleFarby.length)];
    const d = Math.hypot(b.stred.x - CX, b.stred.y - CY) / (R * R_SKLO);
    vypln.setShader(Skia.Shader.MakeRadialGradient({ x: b.stred.x - 18, y: b.stred.y - 22 }, 120,
      [farba(mix(hex, '#ffffff', 0.25)), farba(mix(hex, '#000000', 0.08 + 0.22 * d))], null, 0));
    c.drawPath(polygon(b.bunka), vypln);
  }
  vypln.setShader(null);
  const olovoTenke = linka(olovo, 4.5);
  for (const b of bunky) c.drawPath(polygon(b.bunka), olovoTenke);
  // svetlo zhora zľava do skla
  const lampa = Skia.Paint();
  lampa.setBlendMode(BlendMode.Screen);
  lampa.setShader(Skia.Shader.MakeRadialGradient({ x: CX - R * 0.35, y: CY - R * 0.45 }, R * 0.9,
    [farba('#fff6dc', 0.45), farba('#fff6dc', 0)], null, 0));
  c.drawCircle(CX, CY, R * R_SKLO, lampa);

  // ——— jašterica v plnej sile ———
  const img = skloObrazok(j, T, V);
  if (img) {
    const ob = obal(j.kostra);
    // dlhá a tenká → natočiť šikmo, nech využije kruh; potom vpasovať do štvorca
    const uhol = ob.w > ob.h * 1.6 ? -32 : ob.h > ob.w * 1.6 ? 58 : 0;
    const ur = (uhol * Math.PI) / 180;
    const w2 = Math.abs(ob.w * Math.cos(ur)) + Math.abs(ob.h * Math.sin(ur));
    const h2 = Math.abs(ob.w * Math.sin(ur)) + Math.abs(ob.h * Math.cos(ur));
    const priestor = R * R_SKLO * 1.42;
    const m = Math.min(priestor / w2, priestor / h2);
    c.save();
    c.translate(CX, CY - 40);
    c.rotate(uhol, 0, 0);
    c.scale(m, m);
    c.translate(-(ob.x + ob.w / 2), -(ob.y + ob.h / 2));
    kresliJastericu(c, j, img, T, V);
    c.restore();
  }

  // ——— obruby: zlatý okraj zvonka, olovo medzi pásmi ———
  c.drawCircle(CX, CY, R * R_SKLO, linka(olovo, 10));
  c.drawCircle(CX, CY, r1, linka(olovo, 8));
  c.drawCircle(CX, CY, R - 3, linka(zlato, 6));
  c.drawCircle(CX, CY, R + 6, linka(olovo, 8));

  // ——— nápis na prstenci ———
  const pismo = pisma.nadpis;
  if (pismo) {
    const fNap = Skia.Font(pismo, 34);
    const zl = Skia.Paint();
    zl.setAntiAlias(true);
    zl.setColor(farba(zlato));
    const rN = R * ((R_NAPIS + 1) / 2) - 12;
    const uloha = zmestit(t.uloha.toUpperCase(), fNap, Math.PI * rN * 0.86);
    textNaOblúku(c, uloha, fNap, rN, -Math.PI / 2, true, zl);
    const datumy = obdobie(t.narodena, t.odisla);
    textNaOblúku(c, datumy, fNap, rN - 26, Math.PI / 2, false, zl);
    // hviezdičky (kosoštvorce) medzi nápismi
    for (const a of [0, Math.PI]) {
      const x = CX + Math.cos(a) * (rN + 4), y = CY + Math.sin(a) * (rN + 4);
      c.drawPath(polygon([{ x, y: y - 11 }, { x: x + 7, y }, { x, y: y + 11 }, { x: x - 7, y }]), zl);
    }
  }

  // ——— stuha s menom ———
  const sy = CY + R * 0.5, sw = R * 1.25, sh = 92;
  const stuha = sk(p.sklo[1]);
  const tmava = mix(stuha, '#000000', 0.35);
  const konce = (s: number) => polygon([
    { x: CX + s * (sw / 2 - 30), y: sy - sh / 2 + 24 }, { x: CX + s * (sw / 2 + 70), y: sy - sh / 2 + 24 },
    { x: CX + s * (sw / 2 + 40), y: sy + 10 }, { x: CX + s * (sw / 2 + 70), y: sy + sh / 2 + 24 }, { x: CX + s * (sw / 2 - 30), y: sy + sh / 2 + 24 },
  ]);
  vypln.setColor(farba(tmava));
  c.drawPath(konce(-1), vypln);
  c.drawPath(konce(1), vypln);
  c.drawPath(konce(-1), linka(olovo, 6));
  c.drawPath(konce(1), linka(olovo, 6));
  const telo = Skia.Path.Polygon([
    { x: CX - sw / 2, y: sy - sh / 2 }, { x: CX, y: sy - sh / 2 - 14 }, { x: CX + sw / 2, y: sy - sh / 2 },
    { x: CX + sw / 2, y: sy + sh / 2 }, { x: CX, y: sy + sh / 2 - 14 }, { x: CX - sw / 2, y: sy + sh / 2 },
  ], true);
  vypln.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: sy - sh / 2 }, { x: 0, y: sy + sh / 2 },
    [farba(mix(stuha, '#ffffff', 0.25)), farba(stuha), farba(mix(stuha, '#000000', 0.2))], [0, 0.5, 1], 0));
  c.drawPath(telo, vypln);
  vypln.setShader(null);
  c.drawPath(telo, linka(olovo, 7));
  if (pismo) {
    const fMeno = Skia.Font(pismo, 58);
    const sv = Skia.Paint();
    sv.setAntiAlias(true);
    const meno = zmestit(t.meno, fMeno, sw - 60);
    sv.setColor(farba('#000000', 0.45));
    textStred(c, meno, fMeno, CX + 2, sy + 22, sv);
    sv.setColor(farba('#fff8e8'));
    textStred(c, meno, fMeno, CX, sy + 19, sv);
  }

  kresliLesk(c, t.seed, -1);

  // ——— tabuľka: najväčší úspech ———
  const ty = CY + R + 52, th = TROFEJ_H - ty - 40;
  const tab = Skia.RRectXY(Skia.XYWHRect(110, ty, TROFEJ_W - 220, th), 26, 26);
  vypln.setShader(Skia.Shader.MakeLinearGradient({ x: 0, y: ty }, { x: 0, y: ty + th },
    [farba(mix(p.podklad, '#000000', 0.15)), farba(mix(p.podklad, '#000000', 0.5))], null, 0));
  c.drawRRect(tab, vypln);
  vypln.setShader(null);
  c.drawRRect(tab, linka(olovo, 7));
  c.drawRRect(Skia.RRectXY(Skia.XYWHRect(122, ty + 12, TROFEJ_W - 244, th - 24), 18, 18), linka(zlato, 2));
  if (pismo) {
    const fMaly = Skia.Font(pismo, 24);
    const zl = Skia.Paint();
    zl.setAntiAlias(true);
    zl.setColor(farba(zlato));
    textStred(c, 'N A J V Ä Č Š Í   Ú S P E C H', fMaly, CX, ty + 50, zl);
    const fUsp = Skia.Font(pisma.kurziva ?? pismo, 40);
    const biela = Skia.Paint();
    biela.setAntiAlias(true);
    biela.setColor(farba('#f4ecdc'));
    const riadky = zalom(uspechTrofeje(t), fUsp, TROFEJ_W - 300, 2);
    riadky.forEach((rr, i) => textStred(c, rr, fUsp, CX, ty + 100 + i * 46 + (riadky.length === 1 ? 14 : 0), biela));
    const tich = Skia.Paint();
    tich.setAntiAlias(true);
    tich.setColor(farba('#f4ecdc', 0.62));
    const info = [`žila ${dlzkaZivota(t.narodena, t.odisla)}`, t.teplota !== undefined ? `odišla pri ${stupne(t.teplota)} °C` : null, t.typ === 'oblast' ? 'oblasť' : null]
      .filter(Boolean).join('  ·  ');
    textStred(c, info, fMaly, CX, ty + th - 30, tich);
  }
}

/** Svetelný efekt: pás svetla cez medailón (lesk 0–1) a iskry na okraji. lesk < 0 = len tiché iskry. */
export function kresliLesk(c: SkCanvas, seed: number, lesk: number) {
  const t = { seed };
  if (lesk >= 0 && lesk <= 1) {
    const x = -R * 1.4 + lesk * R * 2.8;
    const pas = Skia.Paint();
    pas.setBlendMode(BlendMode.Plus);
    pas.setShader(Skia.Shader.MakeLinearGradient({ x: CX + x - 140, y: CY - 140 }, { x: CX + x + 140, y: CY + 140 },
      [farba('#ffffff', 0), farba('#fff3d0', 0.32), farba('#ffffff', 0)], [0, 0.5, 1], 0));
    c.save();
    c.clipPath(Skia.Path.Polygon(kruh(CX, CY, R, 96), true), 1, true);
    c.drawRect(Skia.XYWHRect(0, 0, TROFEJ_W, TROFEJ_H), pas);
    c.restore();
  }
  const iskra = Skia.Paint();
  iskra.setAntiAlias(true);
  iskra.setBlendMode(BlendMode.Plus);
  const ri = rng(t.seed ^ 0x15);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * (0.55 + ri() * 0.5), d = R * (0.8 + ri() * 0.18);
    const x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d;
    const s = 10 + ri() * 14;
    const faza = lesk >= 0 ? Math.max(0, 1 - Math.abs(lesk - (i + 1) / 6) * 5) : 0.35;
    iskra.setShader(Skia.Shader.MakeRadialGradient({ x, y }, s, [farba('#ffffff', 0.9 * faza + 0.1), farba('#fff3d0', 0)], null, 0));
    c.drawCircle(x, y, s, iskra);
    iskra.setShader(null);
    iskra.setColor(farba('#ffffff', 0.5 * faza + 0.15));
    c.drawPath(polygon([{ x, y: y - s * 1.4 }, { x: x + 2, y }, { x, y: y + s * 1.4 }, { x: x - 2, y }]), iskra);
    c.drawPath(polygon([{ x: x - s * 1.4, y }, { x, y: y + 2 }, { x: x + s * 1.4, y }, { x, y: y - 2 }]), iskra);
  }

}
