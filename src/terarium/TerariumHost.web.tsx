// Web: najprv načítať CanvasKit (canvaskit.wasm v public/), potom lenivo obrazovku.
import { Text } from 'react-native';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import type { TerariumProps } from './TerariumScreen';
export default function TerariumHost(props: TerariumProps) {
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file: string) => `/${file}` }}
      getComponent={() => import('./TerariumScreen')}
      componentProps={props}
      fallback={<Text>Načítavam Skiu…</Text>}
    />
  );
}
