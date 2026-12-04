// Fáza 5: cvrček zhora — jantárovo-hnedé sklo v tenkom olove, dlhé tykadlá, silné zadné stehná.
// Výška nad zemou (skok, pád) = posunutý tieň a mierne väčšie telo.
import { Skia, type SkCanvas, type SkPaint } from '@shopify/react-native-skia';
import type { Cvrcek } from '../creature/cvrcky';

export type FarbyCvrcka = { telo: SkPaint; kridla: SkPaint; olovo: SkPaint; tien: SkPaint; nohy: SkPaint; tyk: SkPaint };

export function farbyCvrcka(olovo: string): FarbyCvrcka {
  const p = (farba: string, ciara = 0) => {
    const x = Skia.Paint();
    x.setAntiAlias(true);
    x.setColor(Skia.Color(farba));
    if (ciara) { x.setStyle(1); x.setStrokeWidth(ciara); x.setStrokeCap(1); }
    return x;
  };
  return { telo: p('#7a5230'), kridla: p('#b98a52'), olovo: p(olovo, 0.9), tien: p('rgba(0,0,0,0.38)'), nohy: p('#4a311c', 1.3), tyk: p('#3a2614', 0.7) };
}

/** Nakreslí cvrčka. Schovaný = len tykadlá vytŕčajú z úkrytu. */
export function kresliCvrcka(c: SkCanvas, cv: Cvrcek, f: FarbyCvrcka) {
  if (cv.stav === 'zjedeny') return;
  const tyk = (dlzka: number, sila: number) => {
    const kmit = Math.sin(cv.noha * 1.7) * 0.25 * sila;
    for (const s of [-1, 1]) {
      const mx = 6 + dlzka * 0.5, my = s * (3 + kmit * 6);
      c.drawLine(6, s * 1.2, mx, my, f.tyk);
      c.drawLine(mx, my, 6 + dlzka, s * (6 + kmit * 10), f.tyk);
    }
  };
  if (cv.stav === 'skryty') {
    c.save();
    c.translate(cv.x, cv.y);
    c.rotate((cv.smer * 180) / Math.PI + 180, 0, 0);
    tyk(14, 1.5);
    c.restore();
    return;
  }
  const vyska = cv.z;
  const m = 1.25 * (1 + vyska / 110);
  // tieň (ďalej, keď je vyššie)
  c.save();
  c.translate(cv.x + 2 + vyska * 0.5, cv.y + 3 + vyska * 0.7);
  c.rotate((cv.smer * 180) / Math.PI, 0, 0);
  c.drawOval(Skia.XYWHRect(-10, -4.5, 20, 9), f.tien);
  c.restore();

  c.save();
  c.translate(cv.x, cv.y);
  c.rotate((cv.smer * 180) / Math.PI, 0, 0);
  c.scale(m, m);
  // nohy: 4 predné krátke (kmitajú pri chôdzi), 2 zadné so silným stehnom
  const kr = Math.sin(cv.noha) * 1.6;
  for (const s of [-1, 1]) {
    c.drawLine(3, s * 2, 5 + kr * s, s * 6, f.nohy);
    c.drawLine(0, s * 2.2, -1 - kr * s, s * 6.5, f.nohy);
    // zadné: pri skoku vystreté dozadu
    const vystrete = cv.stav === 'skok' ? 1 : 0;
    const koleno = { x: -2 - vystrete * 4, y: s * (6 - vystrete * 2) };
    const chodidlo = { x: -11 - vystrete * 6, y: s * (4.5 - vystrete * 2.5) };
    const st = Skia.Paint();
    st.setAntiAlias(true);
    st.setStyle(1);
    st.setStrokeCap(1);
    st.setStrokeWidth(2.6);
    st.setColor(f.telo.getColor());
    c.drawLine(-3, s * 1.5, koleno.x, koleno.y, st);
    c.drawLine(koleno.x, koleno.y, chodidlo.x, chodidlo.y, f.nohy);
  }
  // zadoček, hruď, hlava
  c.drawOval(Skia.XYWHRect(-9, -3.2, 11, 6.4), f.telo);
  c.drawOval(Skia.XYWHRect(-9, -3.2, 11, 6.4), f.olovo);
  // krídla (pri cvrlikaní sa trochu roztvoria)
  const roz = cv.cvrli * 0.9;
  for (const s of [-1, 1]) {
    c.save();
    c.rotate(s * (4 + roz * 10), 1, 0);
    c.drawOval(Skia.XYWHRect(-8.5, s > 0 ? -0.2 : -2.6, 10, 2.8), f.kridla);
    c.drawOval(Skia.XYWHRect(-8.5, s > 0 ? -0.2 : -2.6, 10, 2.8), f.olovo);
    c.restore();
  }
  c.drawOval(Skia.XYWHRect(1, -2.6, 4.5, 5.2), f.telo);
  c.drawCircle(6.4, 0, 2.3, f.telo);
  c.drawCircle(6.4, 0, 2.3, f.olovo);
  tyk(12, cv.stav === 'sedi' ? 1 : 0.4);
  c.restore();
}
