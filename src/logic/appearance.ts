import { pick, rng } from './random';

export type Ears = 'okruhle' | 'spicate' | 'zajacie' | 'ziadne' | 'tykadla';

export type Appearance = {
  hue: number;
  body: string;
  belly: string;
  dark: string;
  width: number;
  height: number;
  ears: Ears;
  spots: { x: number; y: number; r: number }[];
  blush: boolean;
  eyeGap: number;
  tail: boolean;
};

function hsl(h: number, s: number, l: number) {
  // HSL → hex, aby to SVG na Androide určite zobrazilo.
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const x = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  return `#${x(f(0))}${x(f(8))}${x(f(4))}`;
}

/** Z jedného čísla (semienka) vygeneruje unikátny vzhľad zvieraťa. */
export function appearanceFromSeed(seed: number, sick = false): Appearance {
  const r = rng(seed);
  let hue = Math.floor(r() * 360);
  let sat = 55 + r() * 25;
  if (sick) {
    hue = 85;
    sat = 25;
  }
  const spotCount = Math.floor(r() * 4);
  const spots = Array.from({ length: spotCount }, () => ({
    // relatívne k elipse tela (-1..1), aby škvrny nikdy nevyliezli von
    x: r() * 1.2 - 0.6,
    y: r() * 1.1 - 0.5,
    r: 5 + r() * 8,
  }));
  return {
    hue,
    body: hsl(hue, sat, sick ? 72 : 70),
    belly: hsl(hue, sat * 0.6, 88),
    dark: hsl(hue, sat, 40),
    width: 0.85 + r() * 0.3,
    height: 0.85 + r() * 0.25,
    ears: pick(r, ['okruhle', 'spicate', 'zajacie', 'ziadne', 'tykadla'] as const),
    spots,
    blush: r() > 0.35,
    eyeGap: 20 + r() * 12,
    tail: r() > 0.5,
  };
}

export const PET_NAMES = [
  'Fazuľka', 'Pľuzgier', 'Bubo', 'Mrňa', 'Kvak', 'Knedlík', 'Šuplík', 'Bambuľa',
  'Pupák', 'Hruštík', 'Čučo', 'Žmolko', 'Pirôžok', 'Bublina', 'Lievanec', 'Ťapko',
];
