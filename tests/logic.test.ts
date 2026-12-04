/// <reference types="node" />
// Spustenie: npm test   (Node 22+, bez ďalších balíkov)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMPTY_DATA } from '../src/types';
import { HOUR, DAY, healthAt, moodFor, materialize } from '../src/logic/health';
import { addTask, completeTask, deleteTask, hatch, startTask, tick } from '../src/logic/actions';
import { planNotifications, shiftOutOfQuietHours } from '../src/logic/notifyPlan';
import { appearanceFromSeed } from '../src/logic/appearance';

const T0 = new Date(2026, 11, 7, 10, 0, 0).getTime(); // pondelok 10:00

test('bez úloh a bez aktivity zviera zomrie presne za 5 dní', () => {
  const d = hatch(EMPTY_DATA, 'Test', T0);
  const pet = d.pet!;
  assert.equal(healthAt(pet, [], T0), 100);
  assert.ok(healthAt(pet, [], T0 + 119 * HOUR) > 0);
  assert.equal(healthAt(pet, [], T0 + 120 * HOUR), 0);
  const dead = tick(d, T0 + 130 * HOUR);
  assert.ok(Math.abs(dead.pet!.diedAt! - (T0 + 120 * HOUR)) < 60_000);
});

test('zmeškaná úloha zrýchľuje chradnutie', () => {
  let d = hatch(EMPTY_DATA, 'Test', T0);
  d = addTask(d, { when: '', what: 'kapitola 2', category: 'skola', due: T0 + HOUR }, T0);
  const withTask = healthAt(d.pet!, d.tasks, T0 + 25 * HOUR);
  const without = healthAt(d.pet!, [], T0 + 25 * HOUR);
  assert.ok(withTask < without);
});

test('začatie a dokončenie pridávajú zdravie, začatie len raz', () => {
  let d = hatch(EMPTY_DATA, 'Test', T0);
  d = addTask(d, { when: 'prídem domov', what: 'odsek', category: 'skola', due: T0 + 5 * HOUR }, T0);
  const id = d.tasks[0].id;
  d = startTask(d, id, T0 + HOUR);
  const afterStart = d.pet!.health;
  assert.ok(afterStart > healthAt(hatch(EMPTY_DATA, 'x', T0).pet!, [], T0 + HOUR));
  d = startTask(d, id, T0 + HOUR);
  assert.equal(d.pet!.health, afterStart);
  d = completeTask(d, id, T0 + 2 * HOUR);
  assert.ok(d.pet!.health > afterStart - 5);
  assert.equal(d.pet!.traits.skola, 1);
  assert.equal(d.log.filter((e) => e.type === 'done')[0].onTime, true);
});

test('zmazanie zmeškanej úlohy nevráti už stratené zdravie', () => {
  let d = hatch(EMPTY_DATA, 'Test', T0);
  d = addTask(d, { when: '', what: 'x', category: 'praca', due: T0 }, T0);
  const before = healthAt(d.pet!, d.tasks, T0 + 10 * HOUR);
  d = deleteTask(d, d.tasks[0].id, T0 + 10 * HOUR);
  assert.ok(Math.abs(d.pet!.health - before) < 0.001);
});

test('nové vajíčko po smrti: hrob s príčinou, staré úlohy posunuté', () => {
  let d = hatch(EMPTY_DATA, 'Prvé', T0);
  d = addTask(d, { when: '', what: 'kapitola 2', category: 'skola', due: T0 + HOUR }, T0);
  d = tick(d, T0 + 10 * DAY);
  assert.ok(d.pet!.diedAt);
  d = hatch(d, 'Druhé', T0 + 10 * DAY);
  assert.equal(d.graveyard.length, 1);
  assert.match(d.graveyard[0].cause, /kapitola 2/);
  assert.ok(d.tasks[0].due > T0 + 10 * DAY);
  assert.equal(moodFor(healthAt(d.pet!, d.tasks, T0 + 10 * DAY)), 'stastne');
});

test('notifikácie: nikdy v noci, zoradené, obsahujú meno', () => {
  let d = hatch(EMPTY_DATA, 'Bubo', T0);
  d = addTask(d, { when: 'po obede', what: 'gitara 20 min', category: 'hudba', due: T0 + 13 * HOUR }, T0); // 23:00
  const plan = planNotifications(d.pet, d.tasks, T0);
  assert.ok(plan.length > 3);
  for (const n of plan) {
    const h = new Date(n.at).getHours();
    assert.ok(h >= 8 && h < 23, `notifikácia o ${h}:00`);
    assert.ok(n.title.includes('Bubo'));
  }
  for (let i = 1; i < plan.length; i++) assert.ok(plan[i].at >= plan[i - 1].at);
  assert.ok(plan.some((n) => n.body.includes('gitara 20 min')));
  assert.ok(plan.some((n) => n.title.includes('👻')));
});

test('nočný kľud presúva na 8:00', () => {
  const late = new Date(2026, 11, 7, 23, 30).getTime();
  const shifted = new Date(shiftOutOfQuietHours(late));
  assert.equal(shifted.getDate(), 8);
  assert.equal(shifted.getHours(), 8);
  const early = new Date(2026, 11, 7, 5, 0).getTime();
  assert.equal(new Date(shiftOutOfQuietHours(early)).getHours(), 8);
});

test('rovnaké semienko = rovnaké zviera, rôzne = rôzne', () => {
  assert.deepEqual(appearanceFromSeed(42), appearanceFromSeed(42));
  assert.notDeepEqual(appearanceFromSeed(42).body, appearanceFromSeed(43).body);
  assert.match(appearanceFromSeed(7).body, /^#[0-9a-f]{6}$/);
});

test('materialize je idempotentné', () => {
  const d = hatch(EMPTY_DATA, 'x', T0);
  const a = materialize(d.pet!, [], T0 + 5 * HOUR);
  const b = materialize(a, [], T0 + 5 * HOUR);
  assert.equal(a.health, b.health);
});
