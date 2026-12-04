// Fáza 6: uloženie trofeje ako PNG. Android: súbor do cache + systémové „Zdieľať“ (Uložiť do Fotiek/Drive/…).
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function ulozPng(bytes: Uint8Array, nazov: string): Promise<string> {
  const f = new File(Paths.cache, nazov);
  if (f.exists) f.delete();
  f.create();
  f.write(bytes);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(f.uri, { mimeType: 'image/png', dialogTitle: 'Uložiť trofej' });
    return 'Vyber, kam ju uložiť (Fotky, Drive…).';
  }
  return `Uložené: ${f.uri}`;
}
