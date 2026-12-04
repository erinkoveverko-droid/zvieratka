// Web: najprv načítať CanvasKit (canvaskit.wasm v public/), potom lenivo obrazovku.
import { Text } from 'react-native';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
export default function GaleriaHost() {
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file: string) => `/${file}` }}
      getComponent={() => import('./GaleriaScreen')}
      fallback={<Text>Načítavam Skiu…</Text>}
    />
  );
}
