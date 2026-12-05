// Fáza 9: čo ukazuje widget na ploche. Čistá funkcia dát a času (widget si dáta prečíta sám, appka nemusí bežať).
import { jeAktivna, naRozlucke, type DataV2, type Uloha } from '../model';
import { PRAHY, stupne, teplotaAt, vekAt, zmeskane } from './teplota';
import { aktivnaPauza } from './ulohy';
import { denNoc } from './dennoc';
import { makeGenom } from '../creature/genome';
import { paleta, skloPri } from '../art/palettes';
import { mix } from '../art/color';
import { formatDue, formatLate } from '../theme';
import { pick, rng } from './random';

/** Farby widgetu = „Kostolná noc“ (src/art/ui.ts), aby widget a appka boli jedno. */
export const W = {
  pozadie: '#121218', olovo: '#0a0a0d', text: '#efe8dc', tichy: '#9d968c',
  teplo: '#f07a3a', chlad: '#6c8fb8', akcent: '#f0a830', prazdne: '#24242c',
} as const;

/** Ako často sa widget obnoví sám (Android minimum je 30 min). Teplota klesá ~0,2 °C/h, hodina stačí. */
export const OBNOVA_MS = 60 * 60 * 1000;

export type RiadokWidgetu = {
  id: string;
  meno: string;
  stav: 'zije' | 'vajicko' | 'mrtva';
  /** 0–1 (mŕtva 0, vajíčko = teplota liahnutia, na teplomeri sa nekreslí) */
  teplota: number;
  stupne: number;
  /** Farba sklíčka podľa jej palety, teploty a veku. */
  farba: string;
  uloha: string;
};

export type StavWidgetu = {
  riadky: RiadokWidgetu[];
  /** Koľko sa nezmestilo. */
  navyse: number;
  najblizsia?: { nazov: string; kedy: string; meskas: boolean };
  hlaska: string;
  /** „14:30“ — kedy bol widget naposledy prepočítaný (aby bolo vidno, že ukazuje pravdu). */
  cas: string;
  prazdne: boolean;
};

const farbaJasterice = (seed: number, t: number, vek: number) => {
  const p = paleta(makeGenom(seed).paletaId);
  return skloPri(p?.sklo[0] ?? '#8a9a5b', t, vek);
};

/** Najbližší nesplnený termín (aj podúloh). */
export function terminUlohy(u: Uloha): number | undefined {
  const t = [u.typ === 'jednorazova' ? u.termin : undefined, ...u.podulohy.filter((p) => p.hotovo === undefined).map((p) => p.termin)]
    .filter((x): x is number => x !== undefined);
  return t.length ? Math.min(...t) : undefined;
}

const hh = (t: number) => {
  const d = new Date(t);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/**
 * Poradie: mŕtve (treba pochovať) → živé od najstudenejšej → vajíčka.
 * Na widgete je najprv to, čo horí.
 */
export function stavWidgetu(d: DataV2, now: number, maxRiadkov = 4): StavWidgetu {
  const mrtve: RiadokWidgetu[] = d.hroby.filter((h) => h.pochovana === undefined).map((h) => ({
    id: h.id, meno: h.meno, stav: 'mrtva' as const, teplota: 0, stupne: stupne(0),
    farba: farbaJasterice(h.seed, 0, 1), uloha: h.uloha ?? '',
  }));
  const aktivne = d.ulohy.filter((u) => jeAktivna(u) || naRozlucke(u, now));
  const zive: RiadokWidgetu[] = aktivne.filter((u) => u.jasterica.vylahnuta !== undefined && jeAktivna(u)).map((u) => {
    const t = teplotaAt(u, d.pauzy, now);
    return {
      id: u.id, meno: u.jasterica.meno, stav: 'zije' as const, teplota: t, stupne: stupne(t),
      farba: farbaJasterice(u.jasterica.seed, t, vekAt(u, d.pauzy, now)), uloha: u.nazov,
    };
  }).sort((a, b) => a.teplota - b.teplota);
  const vajicka: RiadokWidgetu[] = aktivne.filter((u) => u.jasterica.vylahnuta === undefined).map((u) => ({
    id: u.id, meno: 'vajíčko', stav: 'vajicko' as const, teplota: u.jasterica.teplota, stupne: stupne(u.jasterica.teplota),
    farba: mix(farbaJasterice(u.jasterica.seed, 0.6, 0), '#e8dcc4', 0.55), uloha: u.nazov,
  }));
  const vsetky = [...mrtve, ...zive, ...vajicka];
  const max = Math.max(0, maxRiadkov);

  // Najbližšia úloha: najskorší termín (aj zmeškaný); bez termínov úloha najstudenejšej jašterice.
  const sTerminom = d.ulohy.filter(jeAktivna)
    .map((u) => ({ u, t: terminUlohy(u) }))
    .filter((x): x is { u: Uloha; t: number } => x.t !== undefined)
    .sort((a, b) => a.t - b.t)[0];
  let najblizsia: StavWidgetu['najblizsia'];
  if (sTerminom) {
    const mesk = sTerminom.t < now;
    najblizsia = { nazov: sTerminom.u.nazov, kedy: mesk ? formatLate(sTerminom.t, now) : formatDue(sTerminom.t, now), meskas: mesk };
  } else if (zive[0]) {
    najblizsia = { nazov: zive[0].uloha, kedy: 'bez termínu', meskas: false };
  } else if (vajicka[0]) {
    najblizsia = { nazov: vajicka[0].uloha, kedy: 'čaká na ▶', meskas: false };
  }

  return {
    riadky: vsetky.slice(0, max),
    navyse: Math.max(0, vsetky.length - max),
    najblizsia,
    hlaska: hlaskaWidgetu(d, now, mrtve, zive, vajicka),
    cas: hh(now),
    prazdne: vsetky.length === 0,
  };
}

/** Jedna veta pod teplomermi. Mení sa raz za hodinu (widget sa aj tak častejšie neobnoví). */
export function hlaskaWidgetu(d: DataV2, now: number, mrtve: RiadokWidgetu[], zive: RiadokWidgetu[], vajicka: RiadokWidgetu[]): string {
  const r = rng(Math.floor(now / 3_600_000));
  if (mrtve[0]) return pick(r, [`${mrtve[0].meno} leží na chrbte. Čaká na pochovanie.`, `${mrtve[0].meno} to vzdala. Jama je v teráriu vpravo dole.`]);
  const pauza = aktivnaPauza(d, now);
  if (pauza && pauza.typ !== 'list') return pauza.typ === 'choroba' ? 'Choroba. Nikto nechladne. Lieč sa.' : 'Dovolenka. Nikto nechladne. Nezvykaj si.';
  if (!zive.length && !vajicka.length) return pick(r, ['Prázdne terárium. Ticho, pokoj, žiadna práca. Podozrivé.', 'Nikto tu nebýva. Pridaj úlohu, vyliahne sa nájomníčka.']);
  if (denNoc(new Date(now), d.rozvrh).noc) return pick(r, ['Všetky spia. Ty by si mal tiež.', 'Zzz. Teplomery počkajú do rána.']);
  const naj = zive[0];
  if (naj && naj.teplota < PRAHY.kriticka) return pick(r, [`${naj.meno}: ${naj.stupne} °C. Dve minúty by ju zachránili.`, `${naj.meno} už necíti chvost.`]);
  if (naj && naj.teplota < PRAHY.studena) return pick(r, [`${naj.meno} sivne. „${naj.uloha}“ by ju zohrialo.`, `${naj.meno} mrzne. Nehovorí nič. Len sa pozerá.`]);
  const mesk = d.ulohy.some((u) => jeAktivna(u) && zmeskane(u, now) > 0);
  if (mesk) return pick(r, ['Niečo mešká. Jašterice to vedia.', 'Termín bol. Jašterice sú tu stále. Zatiaľ.']);
  if (naj && naj.teplota < PRAHY.chladna) return pick(r, [`${naj.meno} by brala lampu.`, 'Trochu chladno. Nie je to výčitka. Ešte.']);
  if (!naj) return pick(r, ['Samé vajíčka. Ťukni ▶ Začínam a uvidíš.', 'Vajíčka nechladnú. Ani sa samé nevyliahnu.']);
  return pick(r, ['Všetky sa vyhrievajú. Podozrivo dobrý deň.', 'Teplo. Takto by to mohlo ostať.', 'Vitráž žiari. Nikto nič nevyčíta.']);
}

/** Koľko riadkov jašteríc sa zmestí do výšky widgetu (dp). */
export function riadkovPreVysku(vyska: number): number {
  const HLAVA = 26, PATA = 40, RIADOK = 22, OKRAJ = 28; // „+ N ďalšie“ je v hlavičke
  return Math.max(1, Math.min(6, Math.floor((vyska - HLAVA - PATA - OKRAJ) / RIADOK)));
}

const esc = (s: string) => s.replace(/[<>&"]/g, '');

/**
 * Vitrážový teplomer: banka vo farbe jašterice + trubica zo sklíčok oddelených olovom.
 * Plné sklíčka od chladnej modrej po teplú oranžovú, prázdne tmavé sklo.
 */
export function teplomerSvg(r: Pick<RiadokWidgetu, 'stav' | 'teplota' | 'farba'>, sirka: number, vyska = 16): string {
  const w = Math.max(40, Math.round(sirka));
  const h = vyska;
  const rb = h / 2 - 1; // polomer banky
  const x0 = h + 1;     // začiatok trubice
  const th = Math.round(h * 0.5);
  const y0 = (h - th) / 2;
  const dlzka = w - x0 - 2;
  const n = Math.max(6, Math.min(14, Math.round(dlzka / 9)));
  const seg = dlzka / n;
  const plne = r.stav === 'zije' ? Math.max(r.teplota > 0 ? 1 : 0, Math.round(r.teplota * n)) : 0;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`;
  s += `<rect x="${x0 - 2}" y="${y0 - 1.5}" width="${dlzka + 3.5}" height="${th + 3}" rx="${(th + 3) / 2}" fill="${W.olovo}"/>`;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * seg;
    const f = i < plne ? mix(W.chlad, W.teplo, n === 1 ? 1 : i / (n - 1)) : (r.stav === 'vajicko' ? '#2c2a26' : W.prazdne);
    const rx = i === n - 1 ? th / 2 : 1;
    s += `<rect x="${(x + 0.6).toFixed(1)}" y="${y0}" width="${(seg - 1.2).toFixed(1)}" height="${th}" rx="${rx}" fill="${esc(f)}"/>`;
    if (i < plne) s += `<rect x="${(x + 1.4).toFixed(1)}" y="${y0 + 1}" width="${Math.max(1, seg - 4).toFixed(1)}" height="1.2" fill="#ffffff" fill-opacity="0.28"/>`;
  }
  s += `<circle cx="${h / 2}" cy="${h / 2}" r="${rb + 1}" fill="${W.olovo}"/>`;
  s += `<circle cx="${h / 2}" cy="${h / 2}" r="${rb - 0.6}" fill="${esc(r.farba)}"/>`;
  s += `<circle cx="${h / 2 - rb * 0.35}" cy="${h / 2 - rb * 0.35}" r="${rb * 0.28}" fill="#ffffff" fill-opacity="0.35"/>`;
  if (r.stav === 'mrtva') {
    const c = h / 2, k = rb * 0.45;
    s += `<path d="M${c - k} ${c - k}L${c + k} ${c + k}M${c + k} ${c - k}L${c - k} ${c + k}" stroke="${W.olovo}" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  return s + '</svg>';
}
