// Fáza 6: Voronoi bunky ako polygóny (pre pozadie medailónu trofeje). Čisté funkcie.
// n ≤ ~80 bodov: každá bunka = konvexný obal orezaný polrovinami (O(n²)), potom kruhom.
export type P = { x: number; y: number };

/** Orezanie konvexného polygónu polrovinou { p : (p - a)·n ≤ c } (Sutherland–Hodgman). */
function orez(poly: P[], nx: number, ny: number, c: number): P[] {
  const out: P[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = a.x * nx + a.y * ny - c, db = b.x * nx + b.y * ny - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

/** Kruh ako konvexný polygón (n strán). */
export function kruh(cx: number, cy: number, r: number, n = 72): P[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  });
}

/** Bunky Voronoi bodov `body` vnútri konvexnej hranice `hranica`. Prázdne bunky vynechá. */
export function voronoi(body: P[], hranica: P[]): { stred: P; bunka: P[] }[] {
  const res: { stred: P; bunka: P[] }[] = [];
  for (let i = 0; i < body.length; i++) {
    let poly = hranica.slice();
    const a = body[i];
    for (let j = 0; j < body.length && poly.length; j++) {
      if (i === j) continue;
      const b = body[j];
      const nx = b.x - a.x, ny = b.y - a.y;
      // bližšie k a než k b: p·n ≤ (|b|² - |a|²) / 2
      poly = orez(poly, nx, ny, (b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y) / 2);
    }
    if (poly.length >= 3) res.push({ stred: a, bunka: poly });
  }
  return res;
}

/** Plocha polygónu (kladná pri ľubovoľnom smere). */
export function plocha(p: P[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}
