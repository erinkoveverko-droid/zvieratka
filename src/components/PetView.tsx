import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';
import { appearanceFromSeed } from '../logic/appearance';
import type { Mood } from '../logic/health';

type Props = { seed: number; mood: Mood; sleeping?: boolean; size?: number };

export function PetView({ seed, mood, sleeping = false, size = 220 }: Props) {
  const a = useMemo(() => appearanceFromSeed(seed, mood === 'chore'), [seed, mood]);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const duration = mood === 'stastne' && !sleeping ? 700 : mood === 'duch' ? 1800 : 1600;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [anim, mood, sleeping]);

  const lift = mood === 'stastne' && !sleeping ? -10 : mood === 'duch' ? -14 : -3;
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, lift] });
  const scaleY = anim.interpolate({ inputRange: [0, 1], outputRange: [1, mood === 'chore' ? 0.97 : 1.03] });

  return (
    <Animated.View style={{ width: size, height: size, transform: [{ translateY }, { scaleY }] }}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        {mood === 'duch' ? <Ghost /> : <Creature a={a} mood={mood} sleeping={sleeping} />}
      </Svg>
    </Animated.View>
  );
}

function Ghost() {
  return (
    <G>
      <Ellipse cx={100} cy={185} rx={45} ry={6} fill="#000" opacity={0.08} />
      <Path
        d="M45 170 L45 95 Q45 40 100 40 Q155 40 155 95 L155 170 Q146 158 137 170 Q128 182 119 170 Q110 158 100 170 Q91 182 82 170 Q73 158 64 170 Q55 182 45 170 Z"
        fill="#F4F1FF"
        stroke="#C9C2E8"
        strokeWidth={3}
        opacity={0.92}
      />
      <Ellipse cx={80} cy={95} rx={10} ry={14} fill="#3B3355" />
      <Ellipse cx={120} cy={95} rx={10} ry={14} fill="#3B3355" />
      <Ellipse cx={100} cy={128} rx={8} ry={10} fill="#3B3355" opacity={0.8} />
    </G>
  );
}

function Creature({ a, mood, sleeping }: { a: ReturnType<typeof appearanceFromSeed>; mood: Mood; sleeping: boolean }) {
  const cx = 100;
  const cy = 120;
  const rx = 62 * a.width;
  const ry = 56 * a.height;
  const top = cy - ry;
  const g = a.eyeGap;
  const eyeY = cy - 12;
  const mouthY = cy + 10;

  return (
    <G>
      <Ellipse cx={cx} cy={cy + ry + 8} rx={rx * 0.8} ry={7} fill="#000" opacity={0.08} />

      {/* uši / tykadlá — za telom */}
      {a.ears === 'okruhle' && (
        <G>
          <Circle cx={cx - rx * 0.6} cy={top + 10} r={18} fill={a.body} />
          <Circle cx={cx + rx * 0.6} cy={top + 10} r={18} fill={a.body} />
          <Circle cx={cx - rx * 0.6} cy={top + 10} r={9} fill={a.belly} />
          <Circle cx={cx + rx * 0.6} cy={top + 10} r={9} fill={a.belly} />
        </G>
      )}
      {a.ears === 'spicate' && (
        <G>
          <Polygon points={`${cx - rx * 0.75},${top + 25} ${cx - rx * 0.55},${top - 25} ${cx - rx * 0.2},${top + 10}`} fill={a.body} />
          <Polygon points={`${cx + rx * 0.75},${top + 25} ${cx + rx * 0.55},${top - 25} ${cx + rx * 0.2},${top + 10}`} fill={a.body} />
          <Polygon points={`${cx - rx * 0.62},${top + 15} ${cx - rx * 0.53},${top - 10} ${cx - rx * 0.35},${top + 8}`} fill={a.belly} />
          <Polygon points={`${cx + rx * 0.62},${top + 15} ${cx + rx * 0.53},${top - 10} ${cx + rx * 0.35},${top + 8}`} fill={a.belly} />
        </G>
      )}
      {a.ears === 'zajacie' && (
        <G>
          <Ellipse cx={cx - 24} cy={top - 14} rx={12} ry={34} fill={a.body} rotation={-12} origin={`${cx - 24}, ${top - 14}`} />
          <Ellipse cx={cx + 24} cy={top - 14} rx={12} ry={34} fill={a.body} rotation={12} origin={`${cx + 24}, ${top - 14}`} />
          <Ellipse cx={cx - 24} cy={top - 12} rx={6} ry={24} fill={a.belly} rotation={-12} origin={`${cx - 24}, ${top - 12}`} />
          <Ellipse cx={cx + 24} cy={top - 12} rx={6} ry={24} fill={a.belly} rotation={12} origin={`${cx + 24}, ${top - 12}`} />
        </G>
      )}
      {a.ears === 'tykadla' && (
        <G>
          <Line x1={cx - 14} y1={top + 6} x2={cx - 30} y2={top - 30} stroke={a.dark} strokeWidth={4} strokeLinecap="round" />
          <Line x1={cx + 14} y1={top + 6} x2={cx + 30} y2={top - 30} stroke={a.dark} strokeWidth={4} strokeLinecap="round" />
          <Circle cx={cx - 30} cy={top - 32} r={7} fill={a.body} stroke={a.dark} strokeWidth={3} />
          <Circle cx={cx + 30} cy={top - 32} r={7} fill={a.body} stroke={a.dark} strokeWidth={3} />
        </G>
      )}
      {a.tail && <Ellipse cx={cx + rx - 4} cy={cy + ry * 0.45} rx={16} ry={11} fill={a.dark} opacity={0.9} />}

      {/* telo */}
      <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={a.body} />
      <Ellipse cx={cx} cy={cy + ry * 0.35} rx={rx * 0.6} ry={ry * 0.5} fill={a.belly} />
      {a.spots.map((s, i) => (
        <Circle key={i} cx={cx + s.x * rx} cy={cy + s.y * ry} r={s.r} fill={a.dark} opacity={0.22} />
      ))}
      <Ellipse cx={cx - 26} cy={cy + ry - 3} rx={15} ry={8} fill={a.dark} />
      <Ellipse cx={cx + 26} cy={cy + ry - 3} rx={15} ry={8} fill={a.dark} />

      {/* líca */}
      {a.blush && mood !== 'chore' && (
        <G opacity={0.45}>
          <Ellipse cx={cx - g - 12} cy={eyeY + 16} rx={9} ry={5} fill="#FF7B9C" />
          <Ellipse cx={cx + g + 12} cy={eyeY + 16} rx={9} ry={5} fill="#FF7B9C" />
        </G>
      )}

      {/* oči */}
      {sleeping ? (
        <G>
          <Path d={`M${cx - g - 7} ${eyeY} Q${cx - g} ${eyeY + 7} ${cx - g + 7} ${eyeY}`} stroke="#2B2B2B" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d={`M${cx + g - 7} ${eyeY} Q${cx + g} ${eyeY + 7} ${cx + g + 7} ${eyeY}`} stroke="#2B2B2B" strokeWidth={3} fill="none" strokeLinecap="round" />
          <SvgText x={cx + rx * 0.55} y={top + 5} fontSize={18} fontWeight="bold" fill="#7A7A9A">z</SvgText>
          <SvgText x={cx + rx * 0.75} y={top - 12} fontSize={24} fontWeight="bold" fill="#7A7A9A">Z</SvgText>
        </G>
      ) : mood === 'chore' ? (
        <G>
          <Line x1={cx - g - 8} y1={eyeY + 2} x2={cx - g + 8} y2={eyeY + 2} stroke="#2B2B2B" strokeWidth={3} strokeLinecap="round" />
          <Line x1={cx + g - 8} y1={eyeY + 2} x2={cx + g + 8} y2={eyeY + 2} stroke="#2B2B2B" strokeWidth={3} strokeLinecap="round" />
          <Path d={`M${cx + rx * 0.55} ${top + 18} Q${cx + rx * 0.62} ${top + 32} ${cx + rx * 0.55} ${top + 36} Q${cx + rx * 0.48} ${top + 32} ${cx + rx * 0.55} ${top + 18} Z`} fill="#7EC8F0" />
        </G>
      ) : (
        <G>
          <Circle cx={cx - g} cy={eyeY} r={mood === 'smutne' ? 6 : 8} fill="#2B2B2B" />
          <Circle cx={cx + g} cy={eyeY} r={mood === 'smutne' ? 6 : 8} fill="#2B2B2B" />
          <Circle cx={cx - g + 2.5} cy={eyeY - 2.5} r={2.6} fill="#fff" />
          <Circle cx={cx + g + 2.5} cy={eyeY - 2.5} r={2.6} fill="#fff" />
          {mood === 'smutne' && (
            <G>
              <Line x1={cx - g - 9} y1={eyeY - 10} x2={cx - g + 6} y2={eyeY - 15} stroke="#2B2B2B" strokeWidth={2.5} strokeLinecap="round" />
              <Line x1={cx + g + 9} y1={eyeY - 10} x2={cx + g - 6} y2={eyeY - 15} stroke="#2B2B2B" strokeWidth={2.5} strokeLinecap="round" />
              <Ellipse cx={cx - g - 3} cy={eyeY + 13} rx={3} ry={5} fill="#7EC8F0" />
            </G>
          )}
        </G>
      )}

      {/* ústa */}
      {sleeping ? (
        <Circle cx={cx} cy={mouthY + 2} r={3.5} fill="#2B2B2B" opacity={0.7} />
      ) : mood === 'stastne' ? (
        <Path d={`M${cx - 10} ${mouthY} Q${cx} ${mouthY + 12} ${cx + 10} ${mouthY}`} stroke="#2B2B2B" strokeWidth={3} fill="none" strokeLinecap="round" />
      ) : mood === 'smutne' ? (
        <Path d={`M${cx - 9} ${mouthY + 7} Q${cx} ${mouthY - 2} ${cx + 9} ${mouthY + 7}`} stroke="#2B2B2B" strokeWidth={3} fill="none" strokeLinecap="round" />
      ) : (
        <Path d={`M${cx - 10} ${mouthY + 4} Q${cx - 5} ${mouthY} ${cx} ${mouthY + 4} Q${cx + 5} ${mouthY + 8} ${cx + 10} ${mouthY + 4}`} stroke="#2B2B2B" strokeWidth={3} fill="none" strokeLinecap="round" />
      )}
    </G>
  );
}

export function EggView({ size = 160 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Ellipse cx={100} cy={180} rx={50} ry={7} fill="#000" opacity={0.08} />
      <Path d="M100 25 C150 25 165 110 160 135 C155 165 130 178 100 178 C70 178 45 165 40 135 C35 110 50 25 100 25 Z" fill="#FFF3D6" stroke="#E8C98A" strokeWidth={3} />
      <Circle cx={80} cy={80} r={10} fill="#F6B8A0" opacity={0.7} />
      <Circle cx={125} cy={115} r={14} fill="#A8D8C8" opacity={0.7} />
      <Circle cx={90} cy={140} r={8} fill="#C9B8F0" opacity={0.7} />
    </Svg>
  );
}
