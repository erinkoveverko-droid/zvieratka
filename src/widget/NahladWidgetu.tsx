// Náhľad widgetu v appke (Nastavenia) a na webe: ten istý strom FlexWidget/TextWidget/SvgWidget
// preložený na View/Text/SvgXml. Na ploche ho kreslí Android natívne, tu je to len približná kópia.
import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import type { StavWidgetu } from '../logic/widget';
import { TerariumWidget } from './TerariumWidget';

type Props = { style?: Record<string, unknown>; children?: ReactNode; text?: string; svg?: string; maxLines?: number };

const rozmer = (v: unknown) => (v === 'match_parent' ? '100%' : v === 'wrap_content' ? undefined : (v as number | undefined));

function styl(s: Record<string, unknown> = {}): ViewStyle & TextStyle {
  const { width, height, flexGap, fontFamily, truncate: _t, ...rest } = s;
  return {
    ...(rest as ViewStyle & TextStyle),
    width: rozmer(width) as ViewStyle['width'],
    height: rozmer(height) as ViewStyle['height'],
    ...(flexGap !== undefined ? { gap: flexGap as number } : {}),
    ...(fontFamily ? { fontFamily: 'Georgia, serif', fontWeight: '600' } : {}),
  };
}

function preloz(n: ReactNode, k?: string | number): ReactNode {
  if (!isValidElement(n)) return null;
  const el = n as ReactElement<Props>;
  const p = el.props;
  if (el.type === FlexWidget) {
    return <View key={k} style={styl(p.style)}>{Children.toArray(p.children).map((c, i) => preloz(c, i))}</View>;
  }
  if (el.type === TextWidget) {
    return <Text key={k} numberOfLines={p.maxLines} style={styl(p.style)}>{p.text}</Text>;
  }
  if (el.type === SvgWidget) {
    const s = styl(p.style);
    return <View key={k} style={s}><SvgXml xml={p.svg ?? ''} width={s.width as number} height={s.height as number} /></View>;
  }
  return null;
}

export function NahladWidgetu({ stav, sirka, vyska }: { stav: StavWidgetu; sirka: number; vyska: number }) {
  return (
    <View testID="nahlad-widgetu" style={{ width: sirka, height: vyska }}>
      {preloz(TerariumWidget({ stav, sirka }))}
    </View>
  );
}
