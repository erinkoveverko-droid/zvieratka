// Štýl appky (Fáza 1). Zvolený smer: „Kostolná noc“ — tmavé olovo, sklo žiari.
// Ďalšie smery sú tu kvôli porovnaniu (Erik môže na konci vybrať iný: zmeň ZVOLENY_SMER).

export type Smer = {
  id: string;
  nazov: string;
  popis: string;
  pozadie: string;   // plocha appky
  karta: string;     // karty, modály
  olovo: string;     // rámy, linky
  text: string;
  textTichy: string;
  akcent: string;    // hlavné tlačidlo „▶ Začínam“
  teplo: string;     // teplota OK
  chlad: string;     // teplota nízko
  terarium: string;  // podklad terária (pohľad zhora)
};

export const SMERY: Smer[] = [
  {
    id: 'noc', nazov: 'Kostolná noc',
    popis: 'Tmavé olovo, sklo svieti ako okno v noci. Na OLED šetrí batériu.',
    pozadie: '#121218', karta: '#1c1c24', olovo: '#0a0a0d', text: '#efe8dc', textTichy: '#9d968c',
    akcent: '#f0a830', teplo: '#f07a3a', chlad: '#6c8fb8', terarium: '#1b1814',
  },
  {
    id: 'herbar', nazov: 'Herbár',
    popis: 'Svetlý papier, sklo ako vylisované v knihe. Čitateľné cez deň, sklo menej žiari.',
    pozadie: '#ede6d8', karta: '#f7f2e8', olovo: '#2b2722', text: '#24201b', textTichy: '#655d52',
    akcent: '#1f5f8a', teplo: '#c4502a', chlad: '#5a7f9c', terarium: '#cdbf9f',
  },
  {
    id: 'dzungla', nazov: 'Džungľa',
    popis: 'Hlboká zeleň a vlhký mach. Silná atmosféra, zelené jašterice v nej zanikajú.',
    pozadie: '#0f1d17', karta: '#17291f', olovo: '#07100b', text: '#e6efe2', textTichy: '#8fa595',
    akcent: '#e8c547', teplo: '#f08a4a', chlad: '#7aa0b8', terarium: '#1d2a1a',
  },
];

export const ZVOLENY_SMER = 'noc';

export const smer = (): Smer => SMERY.find((s) => s.id === ZVOLENY_SMER) ?? SMERY[0];

/** Tvary a rozmery (dp). */
export const TVAR = {
  polomer: 14,       // tlačidlá a karty = „sklíčka“
  olovo: 2,          // hrúbka rámu tlačidiel a kariet
  olovoSklo: 2.2,    // linka medzi sklíčkami jašterice pri mierke 1
  medzera: 12,
  dotyk: 48,         // min. veľkosť dotykovej plochy
};

/** Písmo: nadpisy a mená jašteríc / text. Fáza 10: načítané cez expo-font v App.tsx (`SUBORY_PISIEM`). */
export const PISMO = {
  nadpis: 'Fraunces',              // 600, mená jašteríc, nadpisy, trofeje
  text: 'Atkinson Hyperlegible',   // texty, tlačidlá, čísla
  velkosti: { titul: 28, nadpis: 20, text: 16, drobne: 13 },
};

/** Fáza 10: rodiny písma v RN štýloch. Vlastné písmo na Androide nemá syntetickú hrúbku → každá hrúbka = vlastná rodina, bez fontWeight. */
export const F = {
  nadpis: 'Fraunces-SemiBold',
  kurziva: 'Fraunces-Italic',
  text: 'Atkinson',
  tucne: 'Atkinson-Bold',
} as const;
