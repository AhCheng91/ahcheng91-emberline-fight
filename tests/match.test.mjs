import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../game/src/match.js';
import { neutralInput } from '../game/src/input.js';
const pair = (a = {}, b = {}) => [{ ...neutralInput(), ...a }, { ...neutralInput(), ...b }];
function fight() { const m = new Match(7); for (let i = 0; i < 100; i++) m.step(); return m; }
function advance(m, frames, a = {}, b = {}) { for (let i = 0; i < frames; i++) m.step(pair(i === 0 ? a : {}, b)); }
test('identical seed and frame inputs reproduce exact match state and events', () => {
  const a = fight(), b = fight();
  for (let i = 0; i < 4000; i++) {
    const input = pair({ move: i % 170 < 80 ? 1 : -1, light: i % 32 === 0, heavy: i % 81 === 0 }, { move: i % 150 < 60 ? -1 : 1, heavy: i % 47 === 0, guard: i % 100 < 20 });
    a.step(input); b.step(input); assert.deepEqual(a.events, b.events);
  }
  assert.deepEqual(a.snapshot(), b.snapshot());
});
test('VOLT reaches outside KILN jab range and one active window hits only once', () => {
  const m = fight(); m.fighters[0].x = -1.4; m.fighters[1].x = 1.4;
  advance(m, 35, { light: true }); assert.equal(m.fighters[1].health, 104);
  advance(m, 35, {}, { light: true }); assert.equal(m.fighters[0].health, 100);
});
test('away guards mids, crouch guards lows, overhead defeats low guard', () => {
  const m = fight(); m.fighters[0].x = -.8; m.fighters[1].x = .8;
  advance(m, 40, { light: true }, { move: 1 }); assert.equal(m.fighters[1].health, 110);
  m.fighters[0].x = -.8; m.fighters[1].x = .8;
  for (let i = 0; i < 50; i++) m.step(pair({ crouch: true, guard: true }, { heavy: i === 0 }));
  assert.equal(m.fighters[0].health, 83);
});
test('super requires fifty meter, spends it, and multi-hit damage scales', () => {
  const m = fight(); advance(m, 1, { super: true }); assert.notEqual(m.fighters[0].state, 'attack');
  m.fighters[0].meter = 50; m.fighters[0].x = -1; m.fighters[1].x = 1;
  advance(m, 110, { super: true }); assert.equal(m.combo[0].count, 5); assert.equal(m.fighters[0].meter, 0);
  assert.ok(m.combo[0].damage < 36); assert.ok(m.combo[0].damage > 20);
});
test('timer ends a round and rematch resets scores and health', () => {
  const m = fight(); m.timer = 1; m.fighters[0].health = 80; m.fighters[1].health = 70; m.step();
  assert.equal(m.score[0], 1); assert.equal(m.phase, 'roundOver');
  m.reset(); assert.deepEqual(m.score, [0, 0]); assert.equal(m.fighters[0].health, 100);
});
test('hitstop freezes action and timer but not the frame counter', () => {
  const m = fight(); m.fighters[0].x = -1; m.fighters[1].x = 1;
  advance(m, 9, { light: true }); const timer = m.timer, x = m.fighters[1].x, frame = m.frame;
  assert.ok(m.hitstop > 0); m.step(); assert.equal(m.timer, timer); assert.equal(m.fighters[1].x, x); assert.equal(m.frame, frame + 1);
});
