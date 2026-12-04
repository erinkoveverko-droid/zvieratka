// Fáza 0 (spike): 5 tvorov (reťaz bodov) na Skia plátne, limit 30 FPS, FPS počítadlo.
// Slučka beží cez setTimeout (budí JS len 30× za s, nie pri každom vsyncu),
// na pozadí stojí. Každý snímok = jeden SkPicture → jedna zmena propu.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Canvas, Picture, Skia, createPicture, type SkPicture } from '@shopify/react-native-skia';
import { makeChain, makeFpsMeter, stepChain, type Chain, type World } from '../creature/chain';
import { rng } from '../logic/random';

const MAX_FPS = 30;
const COUNT = 5;

function drawScene(chains: Chain[], world: World): SkPicture {
  return createPicture((canvas) => {
    const bg = Skia.Paint();
    bg.setColor(Skia.Color('#E9DCC2'));
    canvas.drawRect(Skia.XYWHRect(0, 0, world.w, world.h), bg);
    const shadow = Skia.Paint();
    shadow.setColor(Skia.Color('rgba(60,40,20,0.22)'));
    const body = Skia.Paint();
    body.setAntiAlias(true);
    shadow.setAntiAlias(true);
    for (const c of chains) {
      const n = c.pts.length;
      // tieň (posun doprava dole)
      for (let i = n - 1; i >= 0; i--) {
        const r = c.radius * (1 - (i / n) * 0.75);
        canvas.drawCircle(c.pts[i].x + 4, c.pts[i].y + 5, r, shadow);
      }
      for (let i = n - 1; i >= 0; i--) {
        const r = c.radius * (1 - (i / n) * 0.75);
        const l = 38 + (i % 2) * 8;
        body.setColor(Skia.Color(`hsl(${c.hue}, 45%, ${l}%)`));
        canvas.drawCircle(c.pts[i].x, c.pts[i].y, r, body);
      }
      // oči
      const h = c.pts[0];
      const eye = Skia.Paint();
      eye.setColor(Skia.Color('#1b1b1b'));
      for (const side of [-1, 1]) {
        const a = c.heading + side * 0.7;
        canvas.drawCircle(h.x + Math.cos(a) * c.radius * 0.6, h.y + Math.sin(a) * c.radius * 0.6, 1.8, eye);
      }
    }
  }, Skia.XYWHRect(0, 0, world.w, world.h));
}

export default function SpikeScreen() {
  const [world, setWorld] = useState<World | null>(null);
  const [picture, setPicture] = useState<SkPicture | null>(null);
  const [stats, setStats] = useState({ fps: 0, ms: 0 });
  const active = useRef(AppState.currentState === 'active');

  const chains = useMemo(
    () => (world ? Array.from({ length: COUNT }, (_, i) => makeChain(1000 + i * 77, world)) : []),
    [world],
  );

  useEffect(() => {
    if (!world) return;
    const noise = rng(12345);
    const fpsMeter = makeFpsMeter(1000);
    let timer: ReturnType<typeof setTimeout> | null = null;
    let last = Date.now();
    let next = last;
    let workSum = 0;
    let workN = 0;
    let lastStats = last;

    const frame = () => {
      timer = null;
      if (!active.current) return;
      const now = Date.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t0 = Date.now();
      for (const c of chains) stepChain(c, dt, world, noise() * 2 - 1);
      setPicture(drawScene(chains, world));
      workSum += Date.now() - t0;
      workN++;
      const fps = fpsMeter(now);
      if (now - lastStats >= 1000) {
        setStats({ fps, ms: workSum / Math.max(1, workN) });
        workSum = 0;
        workN = 0;
        lastStats = now;
      }
      next += 1000 / MAX_FPS;
      if (next < now) next = now; // nedobiehame zameškané snímky
      timer = setTimeout(frame, Math.max(0, next - Date.now()));
    };
    const start = () => {
      if (timer) return;
      last = Date.now();
      next = last;
      frame();
    };
    const sub = AppState.addEventListener('change', (s) => {
      active.current = s === 'active';
      if (active.current) start();
      else if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    });
    if (active.current) start();
    return () => {
      sub.remove();
      if (timer) clearTimeout(timer);
    };
  }, [world, chains]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!world || world.w !== width || world.h !== height) setWorld({ w: width, h: height });
  };

  return (
    <View style={s.wrap} onLayout={onLayout}>
      {world && (
        <Canvas style={StyleSheet.absoluteFill}>{picture && <Picture picture={picture} />}</Canvas>
      )}
      <View style={s.badge} pointerEvents="none">
        <Text style={s.badgeText} testID="fps">
          {stats.fps.toFixed(1)} FPS · {stats.ms.toFixed(1)} ms/snímok
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#E9DCC2' },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: { color: '#fff', fontSize: 12, fontVariant: ['tabular-nums'] },
});
