// Fáza 0 (spike): tvor = reťaz bodov. Hlava sa túla, zvyšok ju ťahá
// s pevnou vzdialenosťou článkov (follow-the-leader). Čisté funkcie.
import { rng } from '../logic/random';

export type Pt = { x: number; y: number };
export type Chain = {
  pts: Pt[];        // [0] = hlava
  heading: number;  // smer hlavy (rad)
  speed: number;    // px/s
  turn: number;     // aktuálna zatáčavosť (rad/s)
  link: number;     // dĺžka článku
  radius: number;   // polomer hlavy
  hue: number;      // 0–360
};
export type World = { w: number; h: number };

export function makeChain(seed: number, world: World): Chain {
  const r = rng(seed);
  const n = 10 + Math.floor(r() * 8);
  const link = 7 + r() * 5;
  const x = world.w * (0.2 + 0.6 * r());
  const y = world.h * (0.2 + 0.6 * r());
  const heading = r() * Math.PI * 2;
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    pts.push({ x: x - Math.cos(heading) * link * i, y: y - Math.sin(heading) * link * i });
  }
  return { pts, heading, speed: 30 + r() * 40, turn: 0, link, radius: 6 + r() * 4, hue: Math.floor(r() * 360) };
}

/** Posun o dt sekúnd. `noise` je hodnota z <-1,1> (náhodné kormidlovanie). Mutuje a vracia c (kvôli GC). */
export function stepChain(c: Chain, dt: number, world: World, noise: number): Chain {
  const margin = 30;
  const head = c.pts[0];
  c.turn += noise * 4 * dt;
  c.turn *= 0.98;
  // odpudenie od okrajov: zatoč smerom do stredu
  if (head.x < margin || head.x > world.w - margin || head.y < margin || head.y > world.h - margin) {
    const toCenter = Math.atan2(world.h / 2 - head.y, world.w / 2 - head.x);
    let d = toCenter - c.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    c.turn = Math.sign(d) * 2.5;
  }
  c.turn = Math.max(-3, Math.min(3, c.turn));
  c.heading += c.turn * dt;
  head.x = Math.max(0, Math.min(world.w, head.x + Math.cos(c.heading) * c.speed * dt));
  head.y = Math.max(0, Math.min(world.h, head.y + Math.sin(c.heading) * c.speed * dt));
  for (let i = 1; i < c.pts.length; i++) {
    const a = c.pts[i - 1];
    const b = c.pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    b.x = a.x + (dx / d) * c.link;
    b.y = a.y + (dy / d) * c.link;
  }
  return c;
}

/** Počítadlo FPS: vráti FPS za posledné okno (ms). */
export function makeFpsMeter(windowMs = 1000) {
  let frames = 0;
  let start = -1;
  let fps = 0;
  return (t: number): number => {
    if (start < 0) start = t;
    frames++;
    if (t - start >= windowMs) {
      fps = (frames * 1000) / (t - start);
      frames = 0;
      start = t;
    }
    return fps;
  };
}

/** Limit FPS: true, ak od posledného kreslenia ubehlo aspoň 1000/maxFps (s toleranciou 2 ms). */
export function shouldDraw(now: number, last: number, maxFps: number): boolean {
  return now - last >= 1000 / maxFps - 2;
}
