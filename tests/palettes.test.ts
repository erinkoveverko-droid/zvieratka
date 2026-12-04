/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PALETY, aktivnePalety, skloPri } from '../src/art/palettes';
import { contrast, isHex, mix, saturation } from '../src/art/color';
import { SMERY, smer } from '../src/art/ui';

test('15–25 paliet, unikátne id, obe druhy', () => {
  assert.ok(PALETY.length >= 15 && PALETY.length <= 25);
  assert.equal(new Set(PALETY.map((p) => p.id)).size, PALETY.length);
  assert.ok(PALETY.filter((p) => p.druh === 'realna').length >= 6);
  assert.ok(PALETY.filter((p) => p.druh === 'vymyslena').length >= 6);
  assert.ok(aktivnePalety().length >= 10);
});

test('všetky farby sú platné hex a každá paleta má vzor', () => {
  for (const p of PALETY) {
    for (const c of [...p.sklo, p.brucho, p.akcent, p.olovo, p.podklad]) assert.ok(isHex(c), `${p.id}: ${c}`);
    assert.ok(p.vzory.length > 0, p.id);
  }
});

test('olovo je tmavé a sklo sa od neho odlíši (svetlé sklíčko ≥ 4.5:1)', () => {
  for (const p of PALETY) {
    assert.ok(contrast(p.olovo, '#ffffff') > 9, `${p.id} olovo príliš svetlé`);
    assert.ok(contrast(p.sklo[3], p.olovo) >= 4.5, `${p.id} svetlé sklo splýva s olovom`);
    const vzor = Math.max(contrast(p.sklo[0], p.sklo[1]), contrast(p.sklo[0], p.sklo[2]));
    assert.ok(vzor >= 1.6, `${p.id} vzor nie je vidno (${vzor.toFixed(2)})`);
  }
});

test('teplota: studené sklo je menej sýte, staré sklo šedne', () => {
  for (const p of PALETY) {
    const c = p.sklo[0];
    if (saturation(c) < 0.2) continue;
    assert.ok(saturation(skloPri(c, 0, 0)) < saturation(c));
    assert.ok(saturation(skloPri(c, 0.6, 1)) < saturation(c));
  }
  assert.equal(skloPri('#3f9a3a', 0.6, 0), '#3f9a3a');
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
});

test('smer UI: text čitateľný na pozadí aj karte', () => {
  for (const s of SMERY) {
    assert.ok(contrast(s.text, s.pozadie) >= 7, s.id);
    assert.ok(contrast(s.text, s.karta) >= 7, s.id);
    assert.ok(contrast(s.textTichy, s.pozadie) >= 4.5, s.id);
  }
  assert.equal(smer().id, 'noc');
});
