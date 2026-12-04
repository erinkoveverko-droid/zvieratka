// Web: stiahnutie PNG cez odkaz.
export async function ulozPng(bytes: Uint8Array, nazov: string): Promise<string> {
  const blob = new Blob([bytes as BlobPart], { type: 'image/png' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nazov;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  (globalThis as { __trofejPng?: number }).__trofejPng = bytes.length; // pre Playwright
  return 'Stiahnuté.';
}
