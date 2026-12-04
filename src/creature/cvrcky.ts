// Fáza 5: cvrčky. Skáču, utekajú pred jaštericou, schovávajú sa pri kameňoch a pod kôrou.
// Lovený cvrček sa unavuje (každý skok ho stojí silu), takže lov sa vždy skončí.

import { rng } from '../logic/random';
import type { Bod } from './skeleton';
import type { Kruh, Svet } from './behavior';

export type StavCvrcka = 'pada' | 'sedi' | 'chodi' | 'skok' | 'skryty' | 'chyteny' | 'zjedeny';

export type Cvrcek = {
  id: number;
  /** Kľúč jašterice (úlohy), pre ktorú je. */
  pre: string;
  x: number;
  y: number;
  smer: number;
  /** Výška nad zemou (pád pri vhodení, oblúk skoku). */
  z: number;
  stav: StavCvrcka;
  /** Čas v aktuálnom stave (s). */
  t: number;
  skokOd: Bod;
  skokDo: Bod;
  skokTrvanie: number;
  skokVyska: number;
  ciel: Bod | null; // kam kráča (úkryt)
  ukryt: Kruh | null;
  skrytyDo: number; // s, kým vylezie
  /** 0–1: unavený cvrček neskočí (lov sa dá dokončiť). */
  unava: number;
  /** Kto ho práve loví (index jašterice), -1 = nikto. */
  lovec: number;
  reakcia: number; // s do ďalšej možnej reakcie na hrozbu
  noha: number; // fáza nôh / tykadiel (render)
  cvrli: number; // 0–1 vibrácia krídel (render)
  rnd: () => number;
  /** Testovací (🧪): po zjedení sa nič nezapisuje. */
  test?: boolean;
};

export type Hrozba = Bod & { v: number; lovi: boolean };

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const OKRAJ_CVRCKA = 42;

/** Bod mimo kameňov a ďalej od stien. */
export function vSvete(b: Bod, svet: Svet): Bod {
  let x = clamp(b.x, OKRAJ_CVRCKA, svet.w - OKRAJ_CVRCKA);
  let y = clamp(b.y, OKRAJ_CVRCKA, svet.h - OKRAJ_CVRCKA);
  for (const k of svet.kamene) {
    const dx = x - k.x, dy = y - k.y;
    const d = Math.hypot(dx, dy) || 1;
    const min = k.r + 9;
    if (d < min) { x = k.x + (dx / d) * min; y = k.y + (dy / d) * min; }
  }
  return { x: clamp(x, OKRAJ_CVRCKA, svet.w - OKRAJ_CVRCKA), y: clamp(y, OKRAJ_CVRCKA, svet.h - OKRAJ_CVRCKA) };
}

/** Nový cvrček: vhodený zhora na náhodné voľné miesto (padá z výšky). */
export function makeCvrcek(id: number, pre: string, svet: Svet, seed: number): Cvrcek {
  const rnd = rng(seed ^ 0xc5c5);
  const b = vSvete({ x: svet.w * (0.15 + 0.7 * rnd()), y: svet.h * (0.15 + 0.7 * rnd()) }, svet);
  return {
    id, pre, x: b.x, y: b.y, smer: rnd() * Math.PI * 2, z: 70, stav: 'pada', t: 0,
    skokOd: b, skokDo: b, skokTrvanie: 0.3, skokVyska: 0, ciel: null, ukryt: null, skrytyDo: 0,
    unava: 0, lovec: -1, reakcia: 0, noha: rnd() * 10, cvrli: 0, rnd,
  };
}

export const viditelny = (c: Cvrcek) => c.stav === 'sedi' || c.stav === 'chodi' || c.stav === 'skok';
export const zivy = (c: Cvrcek) => c.stav !== 'zjedeny' && c.stav !== 'chyteny';

function skoc(c: Cvrcek, smer: number, dlzka: number, svet: Svet) {
  const ciel = vSvete({ x: c.x + Math.cos(smer) * dlzka, y: c.y + Math.sin(smer) * dlzka }, svet);
  c.stav = 'skok';
  c.t = 0;
  c.skokOd = { x: c.x, y: c.y };
  c.skokDo = ciel;
  c.smer = Math.atan2(ciel.y - c.y, ciel.x - c.x);
  const d = Math.hypot(ciel.x - c.x, ciel.y - c.y);
  c.skokTrvanie = 0.22 + d / 320;
  c.skokVyska = 8 + d * 0.22;
  c.ciel = null;
}

/** Minutý jazyk: cvrček odskočí (ak ešte vládze), lovený sa unaví. */
export function uniknut(c: Cvrcek, od: Bod, svet: Svet) {
  if (c.stav !== 'sedi' && c.stav !== 'chodi') return;
  if (c.unava >= 1) return;
  skoc(c, Math.atan2(c.y - od.y, c.x - od.x) + (c.rnd() - 0.5) * 1.4, (45 + c.rnd() * 45) * (1 - c.unava * 0.5), svet);
  c.unava = Math.min(1, c.unava + 0.24);
}

/** Najbližší úkryt pre cvrčka: okraj kameňa alebo okraj kôry. */
function najblizsiUkryt(c: Cvrcek, svet: Svet): { b: Bod; k: Kruh } {
  let naj: { b: Bod; k: Kruh } | null = null;
  let dn = Infinity;
  for (const k of [...svet.kamene, svet.ukryt]) {
    const a = Math.atan2(c.y - k.y, c.x - k.x) + (c.rnd() - 0.5) * 0.8;
    const r = k === svet.ukryt ? k.r * 0.9 : k.r + 10;
    const b = vSvete({ x: k.x + Math.cos(a) * r, y: k.y + Math.sin(a) * r }, svet);
    const d = Math.hypot(b.x - c.x, b.y - c.y);
    if (d < dn) { dn = d; naj = { b, k }; }
  }
  return naj!;
}

/**
 * Krok cvrčka. `hrozby` = hlavy jašteríc (s rýchlosťou a či loví).
 * Lovený cvrček sa schová len nakrátko a každý skok ho unaví.
 */
export function krokCvrcka(c: Cvrcek, hrozby: Hrozba[], svet: Svet, noc: boolean, dt: number) {
  if (c.stav === 'zjedeny' || c.stav === 'chyteny') return;
  c.t += dt;
  c.reakcia -= dt;
  const loveny = c.lovec >= 0;
  c.noha += dt * (c.stav === 'chodi' ? 14 : 3);
  if (!loveny) c.unava = Math.max(0, c.unava - dt * 0.03);

  if (c.stav === 'pada') {
    c.z = Math.max(0, c.z - dt * (60 + c.t * 400));
    if (c.z <= 0) { c.stav = 'sedi'; c.t = 0; c.reakcia = 0.4; }
    return;
  }
  if (c.stav === 'skok') {
    const p = Math.min(1, c.t / c.skokTrvanie);
    c.x = c.skokOd.x + (c.skokDo.x - c.skokOd.x) * p;
    c.y = c.skokOd.y + (c.skokDo.y - c.skokOd.y) * p;
    c.z = Math.sin(Math.PI * p) * c.skokVyska;
    if (p >= 1) { c.z = 0; c.stav = 'sedi'; c.t = 0; c.reakcia = 0.25 + c.unava * 0.5; }
    return;
  }
  if (c.stav === 'skryty') {
    // lovený vylezie skôr (nervozita), inak si posedí
    c.skrytyDo -= dt * (loveny ? 3 : 1);
    if (c.skrytyDo <= 0) { c.stav = 'sedi'; c.t = 0; c.ukryt = null; }
    return;
  }

  // hrozba: najbližšia hlava jašterice
  let naj: Hrozba | null = null;
  let dn = Infinity;
  for (const h of hrozby) {
    const d = Math.hypot(h.x - c.x, h.y - c.y);
    if (d < dn) { dn = d; naj = h; }
  }
  // plížiaca sa jašterica je takmer neviditeľná, rýchla zďaleka
  const dosah = naj ? (naj.v > 28 ? 95 : naj.v > 20 ? 55 : 30) : 0;
  if (naj && dn < dosah && c.reakcia <= 0 && c.unava < 1) {
    c.reakcia = 0.3;
    const pReakcie = (1 - c.unava * 0.7) * (naj.lovi ? 0.4 : naj.v > 28 ? 0.75 : 0.55);
    if (c.rnd() < pReakcie) {
      // skok prec (s odchýlkou), unavený skáče kratšie
      const prec = Math.atan2(c.y - naj.y, c.x - naj.x) + (c.rnd() - 0.5) * 1.6;
      skoc(c, prec, (50 + c.rnd() * 55) * (1 - c.unava * 0.5), svet);
      if (loveny) c.unava = Math.min(1, c.unava + 0.24);
      return;
    }
  }

  if (c.stav === 'chodi' && c.ciel) {
    const dx = c.ciel.x - c.x, dy = c.ciel.y - c.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) {
      c.stav = c.ukryt ? 'skryty' : 'sedi';
      c.t = 0;
      c.skrytyDo = loveny ? 2 + c.rnd() * 2 : 6 + c.rnd() * 12;
      c.ciel = null;
      return;
    }
    c.smer = Math.atan2(dy, dx);
    const v = 22;
    c.x += (dx / d) * Math.min(d, v * dt);
    c.y += (dy / d) * Math.min(d, v * dt);
    if (c.t > 6) { c.stav = 'sedi'; c.t = 0; c.ukryt = null; }
    return;
  }

  // sedí: občas cvrlí (hlavne v noci), občas sa presunie alebo schová
  c.cvrli = noc || c.t % 7 < 1.2 ? Math.max(0, Math.sin(c.t * 40)) : 0;
  const nervozne = naj && dn < 160 ? 1 : 0;
  if (c.t > 1.2 && c.rnd() < dt * (0.08 + nervozne * 0.25) * (loveny ? 0.3 : 1)) {
    if (c.rnd() < 0.55 + nervozne * 0.3) {
      const u = najblizsiUkryt(c, svet);
      c.ciel = u.b;
      c.ukryt = u.k;
    } else {
      c.ciel = vSvete({ x: c.x + (c.rnd() - 0.5) * 80, y: c.y + (c.rnd() - 0.5) * 80 }, svet);
      c.ukryt = null;
    }
    c.stav = 'chodi';
    c.t = 0;
  }
}
