// Fáza 7: celkový stav terária („ako sa ti darí“) → dekorácie kvitnú, alebo šednú a zarastajú machom.
// Čistá funkcia z obyvateľov; nesmie to byť prehnané, preto len pár krokov a pomalé hrany.

export type ObyvatelStav = { stav: 'zive' | 'vajicko' | 'mrtve'; teplota: number };

/** Pohoda 0–1: priemerná teplota živých, nepochovaná mŕtva ju stiahne dole. Prázdne terárium = 0,5. */
export function pohoda(obyv: ObyvatelStav[]): number {
  const zive = obyv.filter((o) => o.stav === 'zive');
  const mrtve = obyv.filter((o) => o.stav === 'mrtve').length;
  if (!zive.length) return mrtve ? 0.2 : 0.5;
  const priemer = zive.reduce((s, o) => s + o.teplota, 0) / zive.length;
  return Math.max(0, Math.min(1, priemer - 0.12 * mrtve));
}

/** Pohoda zaokrúhlená na kroky 0,1 — pozadie sa prekreslí len pri zmene kroku. */
export const krokPohody = (p: number) => Math.round(Math.max(0, Math.min(1, p)) * 10) / 10;

export type Prostredie = {
  /** 0 = dobre, 1 = sivé, zvädnuté */ sedost: number;
  /** 0–1 kvety na rastlinách */ kvety: number;
  /** 0–1 mach na kameňoch a zemi */ mach: number;
  /** 0 = čistá, 1 = zakalená voda */ kal: number;
  /** blikanie lampy 0–1 (len keď je zle) */ blikanie: number;
};

const hladko = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function prostredie(p: number): Prostredie {
  return {
    sedost: 0.7 * (1 - hladko(0.15, 0.45, p)),
    kvety: hladko(0.6, 0.9, p),
    mach: 1 - hladko(0.1, 0.4, p),
    kal: 1 - hladko(0.15, 0.5, p),
    blikanie: 1 - hladko(0.05, 0.2, p),
  };
}
