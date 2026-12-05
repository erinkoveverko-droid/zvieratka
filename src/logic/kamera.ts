// Fáza 7: kamera terária — posun a zoom prstom. Súradnice: „obrazovka“ = jednotky sveta pri zoom 1 (už vydelené mierkou).
export type Kamera = { z: number; x: number; y: number };
export const ZOOM_MAX = 3;
export const KAMERA_0: Kamera = { z: 1, x: 0, y: 0 };

/** Ľavý horný roh viditeľnej časti ostane vo svete, zoom 1–ZOOM_MAX. */
export function obmedz(k: Kamera, w: number, h: number): Kamera {
  const z = Math.max(1, Math.min(ZOOM_MAX, k.z));
  return { z, x: Math.max(0, Math.min(w - w / z, k.x)), y: Math.max(0, Math.min(h - h / z, k.y)) };
}
/** Bod obrazovky → bod sveta. */
export const naSvet = (k: Kamera, sx: number, sy: number) => ({ x: k.x + sx / k.z, y: k.y + sy / k.z });

/** Zoom o faktor f okolo bodu obrazovky (sx, sy): ten bod ostane pod prstami. */
export function zoomOkolo(k: Kamera, f: number, sx: number, sy: number, w: number, h: number): Kamera {
  const p = naSvet(k, sx, sy);
  const z = Math.max(1, Math.min(ZOOM_MAX, k.z * f));
  return obmedz({ z, x: p.x - sx / z, y: p.y - sy / z }, w, h);
}
/** Posun o (dx, dy) v obrazovke (ťahanie prstom: svet ide s prstom). */
export const posun = (k: Kamera, dx: number, dy: number, w: number, h: number): Kamera =>
  obmedz({ z: k.z, x: k.x - dx / k.z, y: k.y - dy / k.z }, w, h);

/** Pinch: z východiskovej kamery k0, vzdialenosť prstov d0 → d, stred m0 → m. */
export function pinch(k0: Kamera, d0: number, d: number, m0: { x: number; y: number }, m: { x: number; y: number }, w: number, h: number): Kamera {
  const z = zoomOkolo(k0, d0 > 0 ? d / d0 : 1, m0.x, m0.y, w, h);
  return posun(z, m.x - m0.x, m.y - m0.y, w, h);
}
