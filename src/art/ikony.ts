// Fáza 10: ikony tabov ako malé vitráže (olovené obrysy so sklenenou výplňou, voľba z Fázy 1 namiesto emoji).
// Aktívna = sklo svieti, neaktívna = tlmené sklo. Čisté SVG reťazce (SvgXml), 24 × 24.

export type IkonaTabu = 'terarium' | 'ulohy' | 'vitrina' | 'nastavenia';

const OLOVO = '#0a0a0d';
const SVIETI = { zelena: '#5fbf6a', zelena2: '#2f8f5a', jantar: '#f0a830', jantar2: '#d9772e', modra: '#4f86c6', cervena: '#c8473d', svetla: '#efe0b8' };
const TLMENE = { zelena: '#56645a', zelena2: '#45524a', jantar: '#7a6a52', jantar2: '#6a5646', modra: '#4f5d70', cervena: '#6a4c4a', svetla: '#8d8778' };

export function ikonaTabu(k: IkonaTabu, aktivna: boolean): string {
  const c = aktivna ? SVIETI : TLMENE;
  const o = `stroke="${OLOVO}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
  let telo = '';
  if (k === 'terarium') {
    // jašterica zhora: nohy, chvost, telo z dvoch sklíčok, hlava
    const nohy = 'M9.2 9 L5 6.4 L4.2 4.6 M14.8 9 L19 6.4 L19.8 4.6 M9.2 14 L5 16.6 L4.4 18.6 M14.8 14 L19 16.6 L19.6 18.6';
    const chvost = 'M12 16.8 C12 19.6 13.6 21.8 17 22.4';
    telo = `
      <path d="${nohy}" stroke="${OLOVO}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="${nohy}" stroke="${c.zelena2}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="${chvost}" stroke="${OLOVO}" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <path d="${chvost}" stroke="${c.zelena2}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <path d="M12 6.6 C15.2 6.6 16 9.2 16 11.6 C16 14.8 14.4 17.4 12 17.4 C9.6 17.4 8 14.8 8 11.6 C8 9.2 8.8 6.6 12 6.6 Z" fill="${c.zelena}" ${o}/>
      <path d="M8.1 11.8 L15.9 11.8 M12 6.6 L12 11.8" ${o}/>
      <path d="M12 1.2 C14.2 1.2 14.8 3.2 14.6 4.8 C14.4 6.4 13.4 7.2 12 7.2 C10.6 7.2 9.6 6.4 9.4 4.8 C9.2 3.2 9.8 1.2 12 1.2 Z" fill="${c.jantar}" ${o}/>`;
  } else if (k === 'ulohy') {
    // zvitok: tri sklenené pásy (úlohy) v olove
    telo = `
      <rect x="5" y="3.5" width="14" height="17" rx="2.2" fill="${c.svetla}" ${o}/>
      <path d="M5 9.2 H19 M5 14.8 H19" ${o}/>
      <rect x="7.2" y="5.4" width="3" height="2" rx="0.6" fill="${c.jantar}" stroke="none"/>
      <rect x="7.2" y="11" width="3" height="2" rx="0.6" fill="${c.zelena}" stroke="none"/>
      <rect x="7.2" y="16.6" width="3" height="2" rx="0.6" fill="${c.modra}" stroke="none"/>`;
  } else if (k === 'vitrina') {
    // medailón: stuha + kruh zo štyroch sklíčok
    telo = `
      <path d="M6.2 1.6 L10.2 1.6 L12.6 8.8 L9.2 9.6 Z" fill="${c.cervena}" ${o}/>
      <path d="M17.8 1.6 L13.8 1.6 L11.4 8.8 L14.8 9.6 Z" fill="${c.modra}" ${o}/>
      <circle cx="12" cy="15" r="6.6" fill="${c.jantar}" ${o}/>
      <path d="M12 8.4 V21.6 M5.4 15 H18.6" ${o}/>
      <path d="M12 8.4 A6.6 6.6 0 0 1 18.6 15 L12 15 Z" fill="${c.jantar2}" ${o}/>
      <path d="M5.4 15 A6.6 6.6 0 0 0 12 21.6 L12 15 Z" fill="${c.jantar2}" ${o}/>
      <circle cx="12" cy="15" r="2.2" fill="${c.svetla}" ${o}/>`;
  } else {
    // nastavenia: ozubené koleso ako rozeta
    const zuby = Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      const x = 12 + Math.cos(a) * 8.4, y = 12 + Math.sin(a) * 8.4;
      return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="2.1" fill="${i % 2 ? c.modra : c.jantar}" ${o}/>`;
    }).join('');
    telo = `${zuby}
      <circle cx="12" cy="12" r="6.6" fill="${c.modra}" ${o}/>
      <path d="M12 5.4 V18.6 M5.4 12 H18.6" ${o}/>
      <circle cx="12" cy="12" r="2.4" fill="${c.svetla}" ${o}/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">${telo}</svg>`;
}
