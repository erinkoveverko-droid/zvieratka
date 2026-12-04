/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeChain, stepChain, makeFpsMeter, shouldDraw } from '../src/creature/chain';

const W = { w: 360, h: 640 };

test('reťaz drží dĺžku článkov a ostáva v plátne', () => {
  const c = makeChain(42, W);
  let s = 1;
  for (let i = 0; i < 3000; i++) {
    s = (s * 16807) % 2147483647;
    stepChain(c, 1 / 30, W, (s / 2147483647) * 2 - 1);
  }
  for (const p of c.pts) {
    assert.ok(p.x >= -c.link * c.pts.length && p.x <= W.w + c.link * c.pts.length);
  }
  assert.ok(c.pts[0].x >= 0 && c.pts[0].x <= W.w && c.pts[0].y >= 0 && c.pts[0].y <= W.h);
  for (let i = 1; i < c.pts.length; i++) {
    const d = Math.hypot(c.pts[i].x - c.pts[i - 1].x, c.pts[i].y - c.pts[i - 1].y);
    assert.ok(Math.abs(d - c.link) < 1e-6);
  }
});

test('rovnaké semienko = rovnaký tvor', () => {
  assert.deepEqual(makeChain(7, W), makeChain(7, W));
});

test('FPS meter a limit 30 FPS', () => {
  const m = makeFpsMeter(1000);
  let fps = 0;
  for (let t = 0; t <= 1040; t += 1000 / 30) fps = m(t);
  assert.ok(Math.abs(fps - 30) < 1.5);
  assert.equal(shouldDraw(16, 0, 30), false);
  assert.equal(shouldDraw(33, 0, 30), true);
});
