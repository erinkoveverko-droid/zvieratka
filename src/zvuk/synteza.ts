// Fáza 8: vlastná syntéza zvukov (čisté funkcie). Skript `scripts/zvuky.ts` ich vypáli do `assets/sounds/*.wav`.
// Žiadne nahrávky ani cudzie licencie: všetko je súčet sínusov, šumu a obálok.
import { rng } from '../logic/random';

export const SR = 22050;

export type NazovZvuku = 'cvrlik1' | 'cvrlik2' | 'suchot' | 'jazyk' | 'lampa' | 'sklo' | 'liahnutie' | 'trofej';

const TAU = Math.PI * 2;
const n = (s: number) => Math.round(s * SR);

/** Obálka: rýchly nábeh, exponenciálny dozvuk (k = čas poklesu na ~37 %). */
const zvon = (t: number, nabeh: number, k: number) => (t < 0 ? 0 : t < nabeh ? t / nabeh : Math.exp(-(t - nabeh) / k));

/** Dvojpólový pásmový filter (biquad, RBJ). */
function pasmo(x: Float32Array, f: number, q: number) {
  const w = (TAU * f) / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w);
  const b0 = a, b2 = -a, a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y;
    x[i] = y;
  }
  return x;
}

/** Jednopólový dolný priepust. */
function dolny(x: Float32Array, f: number) {
  const k = 1 - Math.exp((-TAU * f) / SR);
  let y = 0;
  for (let i = 0; i < x.length; i++) { y += k * (x[i] - y); x[i] = y; }
  return x;
}

/** Na koniec: odstráni jednosmernú zložku, jemné nábehy/doznenia (bez cvaknutí), špička = 0,9. */
export function dokonci(x: Float32Array) {
  let dc = 0;
  for (const v of x) dc += v;
  dc /= x.length || 1;
  let mx = 0;
  for (let i = 0; i < x.length; i++) { x[i] -= dc; mx = Math.max(mx, Math.abs(x[i])); }
  const g = mx > 0 ? 0.9 / mx : 0;
  const fi = n(0.002), fo = n(0.012);
  for (let i = 0; i < x.length; i++) {
    let e = 1;
    if (i < fi) e = i / fi;
    if (i > x.length - fo) e = Math.min(e, (x.length - i) / fo);
    x[i] *= g * e;
  }
  return x;
}

/** Cvrček: 2 cvrliknutia po 3–4 pulzoch na ~4,4 kHz (trenie krídel). */
function cvrlik(variant: number) {
  const r = rng(11 + variant);
  const f = 4250 + variant * 330;
  const x = new Float32Array(n(0.62));
  const pulzy = 3 + variant;
  for (let ch = 0; ch < 2; ch++) {
    const t0 = 0.01 + ch * 0.3;
    for (let p = 0; p < pulzy; p++) {
      const s = t0 + p * 0.034, d = 0.022 + r() * 0.004;
      for (let i = n(s); i < n(s + d + 0.01) && i < x.length; i++) {
        const t = i / SR - s;
        const e = Math.sin(Math.PI * Math.min(1, t / d)) ** 2 * (ch ? 0.8 : 1);
        const ff = f * (1 - 0.03 * (t / d)); // pulz mierne klesá
        x[i] += e * (Math.sin(TAU * ff * t) + 0.18 * Math.sin(TAU * 2 * ff * t));
      }
    }
  }
  return x;
}

/** Šuchot: zrnká pásmového šumu (lístie, piesok pod labkami). */
function suchot() {
  const r = rng(23);
  const L = n(0.42);
  const sum = new Float32Array(L).map(() => r() * 2 - 1);
  pasmo(sum, 2600, 0.7);
  const x = new Float32Array(L);
  for (let g = 0; g < 26; g++) {
    const s = n(r() * 0.36), d = n(0.008 + r() * 0.03), a = 0.4 + r() * 0.6;
    for (let i = 0; i < d && s + i < L; i++) x[s + i] += sum[s + i] * a * Math.sin((Math.PI * i) / d);
  }
  for (let i = 0; i < L; i++) x[i] *= Math.sin((Math.PI * i) / L) ** 0.6 + 0.08 * sum[i];
  return dolny(x, 6000);
}

/** Jazyk: rýchle „švih“ (klesajúci tón) a mäkké „mľask“. */
function jazyk() {
  const r = rng(31);
  const x = new Float32Array(n(0.17));
  let faza = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const f = 300 + 1700 * Math.exp(-t / 0.012);
    faza += (TAU * f) / SR;
    x[i] += 0.7 * Math.sin(faza) * zvon(t, 0.002, 0.018);
    const tm = t - 0.055; // mľask
    if (tm > 0) x[i] += (0.6 * Math.sin(TAU * 140 * tm) + 0.35 * (r() * 2 - 1)) * zvon(tm, 0.001, 0.02);
  }
  return dolny(x, 4500);
}

/** Lampa: elektrické bzučanie (100 Hz + harmonické), trhané ako pri slabom kontakte. */
function lampa() {
  const r = rng(41);
  const L = n(0.7);
  const x = new Float32Array(L);
  const useky = [[0.0, 0.07], [0.12, 0.16], [0.2, 0.38], [0.45, 0.48], [0.53, 0.68]];
  for (let i = 0; i < L; i++) {
    const t = i / SR;
    let b = 0;
    for (let h = 1; h <= 14; h++) b += Math.sin(TAU * 100 * h * t + h) / h ** 1.1;
    let e = 0;
    for (const [a, z] of useky) if (t >= a && t <= z) e = Math.min(1, (t - a) / 0.004, (z - t) / 0.004);
    x[i] = b * e * 0.5;
    if (e > 0 && r() < 0.0025) x[i] += r() * 2 - 1; // praskanie
  }
  return dolny(x, 3000);
}

/** Ťuk na sklo: niekoľko neharmonických vidov sklenenej tabule + krátke cvaknutie nechtom. */
function sklo() {
  const r = rng(53);
  const x = new Float32Array(n(0.4));
  const vidy = [[1, 1, 0.09], [2.32, 0.55, 0.06], [4.25, 0.35, 0.04], [6.63, 0.18, 0.025]];
  const f0 = 1240;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    for (const [m, a, k] of vidy) x[i] += a * Math.sin(TAU * f0 * m * t) * zvon(t, 0.0015, k);
    if (t < 0.003) x[i] += (r() * 2 - 1) * (1 - t / 0.003) * 0.8;
  }
  return x;
}

/** Liahnutie: tri praskliny škrupiny, šuchot a posledné „puk“. */
function liahnutie() {
  const r = rng(67);
  const L = n(1.0);
  const x = new Float32Array(L);
  const praskliny = [[0.02, 0.6], [0.24, 0.8], [0.36, 0.5], [0.62, 1]];
  for (const [s, a] of praskliny) {
    const z = n(s);
    for (let k = 0; k < 5; k++) { // každá prasklina = pár drobných lupnutí
      const o = z + n(k * 0.006 + r() * 0.004);
      for (let i = 0; i < n(0.012) && o + i < L; i++) x[o + i] += (r() * 2 - 1) * a * Math.exp(-i / n(0.0025));
    }
  }
  pasmo(x, 3200, 0.9);
  for (let i = n(0.78); i < L; i++) { // puk: škrupina odpadla
    const t = i / SR - 0.78;
    x[i] += 0.5 * Math.sin(TAU * (520 - 900 * t) * t) * zvon(t, 0.002, 0.05);
  }
  return x;
}

/** Trofej: sklenená zvonkohra C–E–G–C (zvonové čiastkové tóny), krátke trblietanie. */
function trofej() {
  const r = rng(79);
  const L = n(2.2);
  const x = new Float32Array(L);
  const tony = [1046.5, 1318.5, 1568, 2093];
  const cast = [[1, 1, 0.9], [2.76, 0.35, 0.35], [5.4, 0.15, 0.15]];
  tony.forEach((f, j) => {
    const s = 0.02 + j * 0.13;
    for (let i = n(s); i < L; i++) {
      const t = i / SR - s;
      for (const [m, a, k] of cast) x[i] += a * Math.sin(TAU * f * m * t) * zvon(t, 0.003, k * (j === 3 ? 1.4 : 1)) * (j === 3 ? 1 : 0.75);
    }
  });
  for (let g = 0; g < 18; g++) { // trblietky
    const s = 0.5 + r() * 1.2, f = 3000 + r() * 2500;
    for (let i = n(s); i < Math.min(L, n(s + 0.15)); i++) {
      const t = i / SR - s;
      x[i] += 0.06 * Math.sin(TAU * f * t) * zvon(t, 0.002, 0.04);
    }
  }
  return x;
}

export const ZVUKY: Record<NazovZvuku, () => Float32Array> = {
  cvrlik1: () => cvrlik(0), cvrlik2: () => cvrlik(1), suchot, jazyk, lampa, sklo, liahnutie, trofej,
};

export const syntetizuj = (nazov: NazovZvuku) => dokonci(ZVUKY[nazov]());

/** WAV 16 bit mono. */
export function wav(x: Float32Array, sr = SR): Uint8Array {
  const b = new ArrayBuffer(44 + x.length * 2);
  const v = new DataView(b);
  const s = (o: number, t: string) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVE');
  s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  s(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(x[i] * 32767))), true);
  return new Uint8Array(b);
}
