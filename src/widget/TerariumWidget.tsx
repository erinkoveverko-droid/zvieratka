// Fáza 9: widget na ploche (react-native-android-widget). Kreslí sa z dát, appka pri tom nemusí bežať.
// Celý widget = jedno tlačidlo, ťuk otvorí appku.
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { W, teplomerSvg, type StavWidgetu } from '../logic/widget';

export const MENO_WIDGETU = 'Terarium';
export const PISMO_WIDGETU = 'Fraunces_600SemiBold';

export function TerariumWidget({ stav, sirka }: { stav: StavWidgetu; sirka: number }) {
  const MENO = 86;
  const STUPNE = 40;
  const svgSirka = Math.max(48, sirka - 24 - MENO - STUPNE - 12);
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        width: 'match_parent', height: 'match_parent', flexDirection: 'column',
        backgroundColor: W.pozadie, borderRadius: 22, borderWidth: 2, borderColor: W.olovo,
        paddingHorizontal: 12, paddingVertical: 10,
      }}
    >
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
        <TextWidget text="Terárium" style={{ fontSize: 17, fontFamily: PISMO_WIDGETU, color: W.text }} />
        <FlexWidget style={{ flex: 1 }} />
        <TextWidget text={`${stav.navyse > 0 ? `+ ${stav.navyse} ďalšie · ` : ''}${stav.cas}`} style={{ fontSize: 11, color: W.tichy }} />
      </FlexWidget>

      {stav.riadky.map((r) => (
        <FlexWidget key={r.id} style={{ width: 'match_parent', height: 22, flexDirection: 'row', alignItems: 'center' }}>
          <TextWidget
            text={r.meno}
            maxLines={1}
            truncate="END"
            style={{ width: MENO, fontSize: 13, color: r.stav === 'zije' ? W.text : W.tichy, fontStyle: r.stav === 'vajicko' ? 'italic' : 'normal' }}
          />
          <SvgWidget svg={teplomerSvg(r, svgSirka)} style={{ width: svgSirka, height: 16, marginHorizontal: 6 }} />
          <TextWidget
            text={r.stav === 'vajicko' ? '🥚' : r.stav === 'mrtva' ? '✝' : `${r.stupne} °C`}
            style={{ width: STUPNE, fontSize: 13, textAlign: 'right', color: r.stav === 'zije' && r.teplota < 0.25 ? W.chlad : W.text }}
          />
        </FlexWidget>
      ))}

      {stav.prazdne ? (
        <FlexWidget style={{ flex: 1, width: 'match_parent', justifyContent: 'center', alignItems: 'center' }}>
          <TextWidget text={stav.hlaska} maxLines={2} style={{ fontSize: 13, fontStyle: 'italic', color: W.tichy, textAlign: 'center' }} />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ flex: 1 }} />
      )}
      {stav.prazdne ? null : <FlexWidget style={{ width: 'match_parent', height: 1, backgroundColor: '#2a2a33', marginBottom: 5 }} />}
      {stav.najblizsia ? (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
          <TextWidget text="▶ " style={{ fontSize: 13, color: W.akcent }} />
          <FlexWidget style={{ flex: 1 }}>
            <TextWidget text={stav.najblizsia.nazov} maxLines={1} truncate="END" style={{ fontSize: 13, color: W.text }} />
          </FlexWidget>
          <TextWidget
            text={`  ${stav.najblizsia.kedy}`}
            style={{ fontSize: 12, color: stav.najblizsia.meskas ? W.teplo : W.tichy }}
          />
        </FlexWidget>
      ) : null}
      {stav.prazdne ? null : <TextWidget text={stav.hlaska} maxLines={1} truncate="END" style={{ fontSize: 11, fontStyle: 'italic', color: W.tichy, marginTop: 2 }} />}
    </FlexWidget>
  );
}
