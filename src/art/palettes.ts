// Palety jašteríc pre vitrážové sklo (Fáza 1).
// Reálne = podľa skutočných druhov (len farby, nie druh — jašterica je vždy vymyslená).
// Vymyslené = pekné kombinácie z vitráží a minerálov.
// Erik môže paletu vyškrtnúť: aktivna: false.

import { grey, mix } from './color';

export type Vzor = 'pasy' | 'skvrny' | 'oka' | 'labyrint' | 'mramor';

export type Paleta = {
  id: string;
  nazov: string;
  druh: 'realna' | 'vymyslena';
  /** Odkiaľ farby sú (druh alebo inšpirácia). */
  zdroj: string;
  /** Sklo: [0] základ tela, [1] vzor, [2] druhý vzor, [3] svetlé sklíčka / odlesk. */
  sklo: [string, string, string, string];
  /** Brucho a spodok (u pohľadu zhora len okraje a hrdlo). */
  brucho: string;
  /** Akcent: oko, hrdelný vak, hrebeň, chvost. */
  akcent: string;
  /** Olovená linka medzi sklíčkami. */
  olovo: string;
  /** Podklad za sklom (medailón, trofej, karta). */
  podklad: string;
  /** Vzory, ktoré k palete sedia (prvý = najtypickejší). */
  vzory: Vzor[];
  aktivna: boolean;
};

const OLOVO = '#17161a';
const PATINA = '#232a27';
const MED = '#5a3b22';
const STRIEBRO = '#3c434c';

export const PALETY: Paleta[] = [
  // ——— reálne ———
  {
    id: 'anolis', nazov: 'Anolis', druh: 'realna', zdroj: 'anolis rudohrdlý (Anolis carolinensis)',
    sklo: ['#3f9a3a', '#2a6b2f', '#7cc04a', '#c9e58a'], brucho: '#d9e4b8', akcent: '#e0457b',
    olovo: OLOVO, podklad: '#0f1a12', vzory: ['mramor', 'skvrny'], aktivna: true,
  },
  {
    id: 'scink-modrochvosty', nazov: 'Modrý chvost', druh: 'realna', zdroj: 'scink päťpásy, mláďa (Plestiodon fasciatus)',
    sklo: ['#2b2420', '#e8d27a', '#2f6fd6', '#8fb8f2'], brucho: '#8a7d6b', akcent: '#2f6fd6',
    olovo: OLOVO, podklad: '#121014', vzory: ['pasy'], aktivna: true,
  },
  {
    id: 'leopardi', nazov: 'Leopard', druh: 'realna', zdroj: 'gekon leopardí (Eublepharis macularius)',
    sklo: ['#f2c14e', '#3b2f2a', '#9b8aa6', '#fbe7a6'], brucho: '#f4ead2', akcent: '#e98a3a',
    olovo: OLOVO, podklad: '#1a1410', vzory: ['skvrny', 'pasy'], aktivna: true,
  },
  {
    id: 'agama', nazov: 'Agama', druh: 'realna', zdroj: 'agama tropická, samec (Agama agama)',
    sklo: ['#2c3e9e', '#f2662a', '#f3efe4', '#6a82e0'], brucho: '#c9cde0', akcent: '#f2662a',
    olovo: OLOVO, podklad: '#0f1020', vzory: ['pasy'], aktivna: true,
  },
  {
    id: 'chameleon', nazov: 'Chameleón', druh: 'realna', zdroj: 'chameleón pantherový (Furcifer pardalis)',
    sklo: ['#43c774', '#cf3a22', '#3a7bd5', '#f2d43c'], brucho: '#f0e6a0', akcent: '#f2d43c',
    olovo: OLOVO, podklad: '#0d1a14', vzory: ['pasy', 'mramor'], aktivna: true,
  },
  {
    id: 'heloderma', nazov: 'Korálka', druh: 'realna', zdroj: 'korálovec jedovatý (Heloderma suspectum)',
    sklo: ['#1f1a1a', '#f08a5d', '#e8b04a', '#f7c9a8'], brucho: '#5a4a44', akcent: '#f08a5d',
    olovo: '#0c0b0d', podklad: '#1a0f0c', vzory: ['labyrint', 'mramor'], aktivna: true,
  },
  {
    id: 'lacerta', nazov: 'Zelená jašterica', druh: 'realna', zdroj: 'jašterica zelená, samec (Lacerta viridis)',
    sklo: ['#6fb83f', '#1f3a1c', '#a8d65c', '#dff0a4'], brucho: '#e9e38a', akcent: '#3d6fd1',
    olovo: OLOVO, podklad: '#101a0e', vzory: ['skvrny'], aktivna: true,
  },
  {
    id: 'murova', nazov: 'Múrová', druh: 'realna', zdroj: 'jašterica múrová (Podarcis muralis)',
    sklo: ['#8a7a64', '#3a3128', '#b8a68a', '#d9ccb4'], brucho: '#e07a3a', akcent: '#4f8fd0',
    olovo: OLOVO, podklad: '#16130f', vzory: ['labyrint', 'skvrny'], aktivna: true,
  },
  {
    id: 'phelsuma', nazov: 'Denný gekon', druh: 'realna', zdroj: 'felzuma veľká (Phelsuma grandis)',
    sklo: ['#3ccf4e', '#e2452f', '#24a03a', '#b8f0a0'], brucho: '#f2f0c8', akcent: '#e2452f',
    olovo: OLOVO, podklad: '#0b1a0e', vzory: ['skvrny'], aktivna: true,
  },
  {
    id: 'tiliqua', nazov: 'Modrý jazyk', druh: 'realna', zdroj: 'scink modrojazyký (Tiliqua scincoides)',
    sklo: ['#d8c7a4', '#6e5a45', '#a8916f', '#efe4cc'], brucho: '#c9bda4', akcent: '#3157c9',
    olovo: OLOVO, podklad: '#15120e', vzory: ['pasy'], aktivna: true,
  },
  {
    id: 'pogona', nazov: 'Púštny drak', druh: 'realna', zdroj: 'agama bradatá (Pogona vitticeps)',
    sklo: ['#d9a86a', '#b5642f', '#f2d6a0', '#fbecc8'], brucho: '#efdcb4', akcent: '#c94f2a',
    olovo: MED, podklad: '#1c140c', vzory: ['mramor', 'skvrny'], aktivna: true,
  },
  {
    id: 'uroplatus', nazov: 'Lišajník', druh: 'realna', zdroj: 'listovitý gekon (Uroplatus)',
    sklo: ['#8c8b6a', '#5a4e3c', '#b8b89a', '#d8d6bc'], brucho: '#a39d82', akcent: '#c23a2a',
    olovo: PATINA, podklad: '#13140f', vzory: ['mramor', 'labyrint'], aktivna: true,
  },
  // ——— vymyslené ———
  {
    id: 'katedrala', nazov: 'Katedrála', druh: 'vymyslena', zdroj: 'gotické okná: rubín, kobalt, jantár',
    sklo: ['#1f3fa8', '#b3122e', '#e8a317', '#7fa8ff'], brucho: '#157a4a', akcent: '#e8a317',
    olovo: OLOVO, podklad: '#0c0d18', vzory: ['oka', 'skvrny'], aktivna: true,
  },
  {
    id: 'absint', nazov: 'Absint', druh: 'vymyslena', zdroj: 'secesné sklo, chartreuse a nefrit',
    sklo: ['#b7d63a', '#3f8f6b', '#e8f0c0', '#f4fadc'], brucho: '#7fb88f', akcent: '#d65aa0',
    olovo: PATINA, podklad: '#0e1712', vzory: ['mramor', 'oka'], aktivna: true,
  },
  {
    id: 'polnoc', nazov: 'Polnoc', druh: 'vymyslena', zdroj: 'nočná obloha, fialová a ľad',
    sklo: ['#1a2a6c', '#5b3a9e', '#9fd4f0', '#e4f4ff'], brucho: '#3a4a8c', akcent: '#f2e27a',
    olovo: STRIEBRO, podklad: '#080a16', vzory: ['skvrny', 'oka'], aktivna: true,
  },
  {
    id: 'lava', nazov: 'Láva', druh: 'vymyslena', zdroj: 'žeravé uhlíky',
    sklo: ['#8a1c1c', '#ff5a1f', '#ffb238', '#ffe2a0'], brucho: '#c2401f', akcent: '#ffe2a0',
    olovo: '#120a08', podklad: '#140806', vzory: ['labyrint', 'mramor'], aktivna: true,
  },
  {
    id: 'ladovec', nazov: 'Ľadovec', druh: 'vymyslena', zdroj: 'ľad a hlboká voda',
    sklo: ['#6fb1d6', '#2e6f9e', '#bfe6f2', '#eef9fb'], brucho: '#d8eef4', akcent: '#2e6f9e',
    olovo: STRIEBRO, podklad: '#0a1218', vzory: ['mramor', 'pasy'], aktivna: true,
  },
  {
    id: 'ametyst', nazov: 'Ametyst a med', druh: 'vymyslena', zdroj: 'geóda: fialová, med, mliečne sklo',
    sklo: ['#7b3fa0', '#c98a3d', '#e9c8f0', '#f6e6fa'], brucho: '#b98fcc', akcent: '#c98a3d',
    olovo: MED, podklad: '#140c18', vzory: ['oka', 'skvrny'], aktivna: true,
  },
  {
    id: 'mach', nazov: 'Rašelinisko', druh: 'vymyslena', zdroj: 'mach, rašelina, suchá tráva',
    sklo: ['#5d7a3a', '#3b2f20', '#a3b56a', '#c9a95a'], brucho: '#8a9a5a', akcent: '#c9a95a',
    olovo: PATINA, podklad: '#11140c', vzory: ['labyrint', 'mramor'], aktivna: true,
  },
  {
    id: 'koral', nazov: 'Korál', druh: 'vymyslena', zdroj: 'útes: korál a tyrkys',
    sklo: ['#ff7f6a', '#2fb5a8', '#ffd3a8', '#fff0e0'], brucho: '#ffb89a', akcent: '#1f7f9e',
    olovo: OLOVO, podklad: '#0c1517', vzory: ['skvrny', 'oka'], aktivna: true,
  },
  {
    id: 'tiffany', nazov: 'Tiffany jeseň', druh: 'vymyslena', zdroj: 'tiffanyho lampa: medená fólia, opálové sklo',
    sklo: ['#c96a2b', '#7a8c3a', '#e8b85a', '#f6dca0'], brucho: '#e6c48a', akcent: '#8a2f1f',
    olovo: MED, podklad: '#160f0a', vzory: ['mramor', 'skvrny'], aktivna: true,
  },
];

export const aktivnePalety = () => PALETY.filter((p) => p.aktivna);

export function paleta(id: string): Paleta | undefined {
  return PALETY.find((p) => p.id === id);
}

// ——— Pravidlá skla podľa teploty a veku (zo štýlového sprievodcu) ———
const TEPLE_SVETLO = '#fff1cf';
const STUDENE_SKLO = '#6c7a89';

/**
 * Farba sklíčka pri danej teplote a veku.
 * teplota 0–1: 0 = studená (matná, sivomodrá), 0.6 = zdravá (farba palety), 1 = vyhriata (žiari).
 * vek 0–1: šednutie, 1 = stará jašterica.
 */
export function skloPri(hex: string, teplota: number, vek: number): string {
  const t = Math.min(1, Math.max(0, teplota));
  const v = Math.min(1, Math.max(0, vek));
  let c = hex;
  if (t < 0.6) c = mix(c, STUDENE_SKLO, ((0.6 - t) / 0.6) * 0.6);
  else c = mix(c, TEPLE_SVETLO, ((t - 0.6) / 0.4) * 0.18);
  if (v > 0) c = mix(c, mix(grey(c), '#3a3a3a', 0.15), v * 0.7);
  return c;
}
