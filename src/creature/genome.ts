// Genóm jašterice zo semienka (Fáza 2): telo G1, osobnosť G4, meno a rodný list G5.
// Deterministické: rovnaké semienko = rovnaká jašterica. Každá časť má vlastný prúd
// náhody, aby pridanie génu do tela nezmenilo meno ani povahu.

import { aktivnePalety, type Paleta, type Vzor } from '../art/palettes';
import { pick, rng } from '../logic/random';

export type TvarHlavy = 'spicata' | 'okruhla' | 'trojuholnik' | 'lopata';

export type TeloGeny = {
  dlzkaTela: number; // trup 0.8–1.25
  pomerChvosta: number; // chvost / trup 1.1–2.1
  sirkaTela: number; // 0.8–1.3
  tvarHlavy: TvarHlavy;
  dlzkaHlavy: number; // 0.85–1.2
  sirkaHlavy: number; // 0.85–1.2
  dlzkaNoh: number; // 0.8–1.25
  hrubkaNoh: number; // 0.8–1.25
  pocetPrstov: 3 | 4 | 5;
  hreben: number; // 0 = žiadny, inak výška 0.3–1
  ostne: number; // 0 = žiadne, inak počet bočných ostňov na stranu 3–7
  golier: number; // 0 = žiadny, inak veľkosť 0.4–1
  rohy: 0 | 1 | 2 | 3;
  velkostOci: number; // 0.8–1.3
  hrubkaChvosta: number; // 0.75–1.3
  ohyb: number; // póza: -1–1 (smer a sila esíčka)
};

export type Osobnost = {
  lenivost: number;
  zvedavost: number;
  odvaha: number;
  spolocenskost: number;
  zravost: number;
  nervozita: number;
  marnivost: number;
  tvrdohlavost: number;
};
export type Crta = keyof Osobnost;
export const CRTY: Crta[] = [
  'lenivost', 'zvedavost', 'odvaha', 'spolocenskost', 'zravost', 'nervozita', 'marnivost', 'tvrdohlavost',
];

export type RodnyList = {
  hmotnost: number; // gramy
  znamenie: string;
  priNarodeni: string;
  poznamka: string;
};

export type Genom = {
  seed: number;
  telo: TeloGeny;
  paletaId: string;
  vzor: Vzor;
  vzorMierka: number; // 0.8–1.3
  osobnost: Osobnost;
  meno: string;
  rodnyList: RodnyList;
};

const SEKCIA = { telo: 0x7e10, farba: 0xfa4b, povaha: 0x9a7a, meno: 0x3e70 };

const medzi = (r: () => number, a: number, b: number) => a + (b - a) * r();
const zaokr = (x: number) => Math.round(x * 1000) / 1000;

function teloZo(seed: number): TeloGeny {
  const r = rng(seed ^ SEKCIA.telo);
  const s = (a: number, b: number) => zaokr(medzi(r, a, b));
  return {
    dlzkaTela: s(0.8, 1.25),
    pomerChvosta: s(1.1, 2.1),
    sirkaTela: s(0.8, 1.3),
    tvarHlavy: pick(r, ['spicata', 'okruhla', 'trojuholnik', 'lopata'] as const),
    dlzkaHlavy: s(0.85, 1.2),
    sirkaHlavy: s(0.85, 1.2),
    dlzkaNoh: s(0.8, 1.25),
    hrubkaNoh: s(0.8, 1.25),
    pocetPrstov: pick(r, [5, 5, 5, 4, 4, 3] as const),
    hreben: r() < 0.35 ? s(0.3, 1) : (r(), 0),
    ostne: r() < 0.3 ? 3 + Math.floor(r() * 5) : (r(), 0),
    golier: r() < 0.18 ? s(0.4, 1) : (r(), 0),
    rohy: pick(r, [0, 0, 0, 0, 0, 1, 2, 2, 3] as const),
    velkostOci: s(0.8, 1.3),
    hrubkaChvosta: s(0.75, 1.3),
    ohyb: s(-1, 1),
  };
}

function povahaZo(seed: number): Osobnost {
  const r = rng(seed ^ SEKCIA.povaha);
  // Mierne „vyhranené“ čísla: druhá mocnina odsunie väčšinu čŕt nižšie, pár vyčnieva.
  const c = () => zaokr(Math.pow(r(), 1.4));
  return {
    lenivost: c(), zvedavost: c(), odvaha: c(), spolocenskost: c(),
    zravost: c(), nervozita: c(), marnivost: c(), tvrdohlavost: c(),
  };
}

// ——— Meno ———
const ZACIATKY = ['Bru', 'Šu', 'Kva', 'Pi', 'Mo', 'Ža', 'Fi', 'Ro', 'Klo', 'Ťa', 'Lu', 'Hu', 'Gre', 'Ve', 'Dor', 'Zu', 'Tro', 'Ple', 'Ma', 'Bo', 'Ci', 'Ňu', 'Šte', 'Fla'];
const STREDY = ['', '', 'mi', 'ri', 'ko', 'la', 'bu', 'še', 'ta', 'vo', 'ni', 'pe'];
const KONCE = ['la', 'ška', 'na', 'ra', 'ta', 'ka', 'mila', 'lína', 'ďa', 'nka', 'zia', 'ula', 'ena', 'ica'];
const PRIDAVKY = ['', '', '', '', '', ' Veľká', ' Malá', ' z Kameňa', ' Tretia', ' Nespokojná', ' Prvá', ' z Lampy', ' Mladšia'];

export function menoZo(seed: number): string {
  const r = rng(seed ^ SEKCIA.meno);
  const m = pick(r, ZACIATKY) + pick(r, STREDY) + pick(r, KONCE);
  return m + pick(r, PRIDAVKY);
}

// ——— Rodný list (suchý, pasívne vtipný) ———
const ZNAMENIA = ['Teplý kameň', 'Lampa', 'Cvrček', 'Odložená úloha', 'Pondelok', 'Termostat', 'Svlečená koža', 'Mucha na skle'];
const PRI_NARODENI: Record<Crta, string[]> = {
  lenivost: ['Vyliahla sa až na tretí pokus. Prvé dva odložila.', 'Prvý pohyb: zívnutie.'],
  zvedavost: ['Hneď skontrolovala všetky rohy terária. Dvakrát.', 'Ešte mokrá oňuchala sklo.'],
  odvaha: ['Zasyčala na vlastný tieň a vyhrala.', 'Vyliezla prvá. Ostatní ešte neboli, ale aj tak.'],
  spolocenskost: ['Prvé, čo urobila, bolo, že si ľahla k niekomu.', 'Pozdravila lampu.'],
  zravost: ['Zjedla časť škrupiny. Vraj nechutila, zjedla aj zvyšok.', 'Prvý pohľad patril cvrčkovi.'],
  nervozita: ['Lekla sa vlastného chvosta.', 'Vyliahla sa a hneď sa schovala späť.'],
  marnivost: ['Prvých desať minút si prezerala odraz v skle.', 'Škrupinu si odložila ako suvenír.'],
  tvrdohlavost: ['Odmietla sa vyliahnuť, kým sa nezmenilo svetlo.', 'Vyliahla sa opačným koncom. Zámerne.'],
};
const POZNAMKY: Record<Crta, string> = {
  lenivost: 'Odporúčaný režim: teplo, pokoj, žiadne termíny.',
  zvedavost: 'Pozor na otvorené viečko.',
  odvaha: 'Na cvrčky chodí čelne. Cvrčky sú z toho nervózne.',
  spolocenskost: 'Sama sa nudí. Nahlas.',
  zravost: 'Porcie nepočíta. Počíta len cvrčky.',
  nervozita: 'Neťukať na sklo. Ani potichu.',
  marnivost: 'Fotiť len z ľavej strany.',
  tvrdohlavost: 'Rady prijíma. Neriadi sa nimi.',
};

export function dominantne(o: Osobnost, kolko = 2): Crta[] {
  return [...CRTY].sort((a, b) => o[b] - o[a]).slice(0, kolko);
}

function rodnyListZo(seed: number, telo: TeloGeny, o: Osobnost): RodnyList {
  const r = rng(seed ^ SEKCIA.meno ^ 0x11);
  const [prva] = dominantne(o, 1);
  const objem = telo.dlzkaTela * telo.sirkaTela * (1 + telo.pomerChvosta * 0.25);
  return {
    hmotnost: Math.round(4 + objem * 6 + r() * 3),
    znamenie: pick(r, ZNAMENIA),
    priNarodeni: pick(r, PRI_NARODENI[prva]),
    poznamka: POZNAMKY[prva],
  };
}

export function makeGenom(seed: number): Genom {
  const telo = teloZo(seed);
  const rf = rng(seed ^ SEKCIA.farba);
  const palety = aktivnePalety();
  const p: Paleta = pick(rf, palety);
  // Typický vzor palety častejšie, ostatné zriedka.
  const vzor = rf() < 0.65 ? p.vzory[0] : pick(rf, p.vzory);
  const osobnost = povahaZo(seed);
  return {
    seed,
    telo,
    paletaId: p.id,
    vzor,
    vzorMierka: zaokr(medzi(rf, 0.8, 1.3)),
    osobnost,
    meno: menoZo(seed),
    rodnyList: rodnyListZo(seed, telo, osobnost),
  };
}
