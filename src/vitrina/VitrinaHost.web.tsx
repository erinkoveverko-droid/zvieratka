// Web: najprv načítať CanvasKit (canvaskit.wasm v public/), potom lenivo obrazovku.
import { Text } from 'react-native';
import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import type { VitrinaProps } from './VitrinaScreen';
export default function VitrinaHost(props: VitrinaProps) {
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file: string) => `/${file}` }}
      getComponent={() => import('./VitrinaScreen')}
      componentProps={props}
      fallback={<Text>Načítavam Skiu…</Text>}
    />
  );
}
