// Fáza 8: vypáli syntetizované zvuky do assets/sounds/*.wav (npm run zvuky). Súbory sú v gite, appka ich len prehrá.
import { mkdirSync, writeFileSync } from 'node:fs';
import { SR, ZVUKY, syntetizuj, wav, type NazovZvuku } from '../src/zvuk/synteza';

mkdirSync('assets/sounds', { recursive: true });
for (const k of Object.keys(ZVUKY) as NazovZvuku[]) {
  const x = syntetizuj(k);
  const b = wav(x);
  writeFileSync(`assets/sounds/${k}.wav`, b);
  console.log(`${k}.wav  ${(x.length / SR).toFixed(2)} s  ${(b.length / 1024).toFixed(0)} kB`);
}
