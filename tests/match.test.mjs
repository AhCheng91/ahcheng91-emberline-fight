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
test('a key edge during hitstop reaches the two-frame action buffer', () => {
  const m = fight(); m.hitstop = 3; m.step(pair({ heavy: true }));
  assert.equal(m.fighters[0].buffer.key, 'heavy'); assert.equal(m.fighters[0].buffer.frames, 2);
  advance(m, 3); assert.equal(m.fighters[0].move.key, 'heavy');
});
test('a low shockwave chips low guard and misses a jumping defender', () => {
  const blocked = fight(); blocked.fighters[0].x = -.8; blocked.fighters[1].x = .8;
  for (let i = 0; i < 100; i++) blocked.step(pair({ crouch: true, guard: true }, { crouch: i === 0, light: i === 0 }));
  assert.equal(blocked.fighters[0].health, 98);
  const jump = fight(); jump.fighters[0].x = -.8; jump.fighters[1].x = .8;
  jump.step(pair({ jump: true }, { crouch: true, light: true })); advance(jump, 100);
  assert.equal(jump.fighters[0].health, 100);
});
test('corner pushback stays inside the stage and a zero-health KO awards the deciding pip', () => {
  const m = fight(); m.score = [1, 1]; m.fighters[0].x = 3.4; m.fighters[1].x = 5.15; m.fighters[1].health = 6;
  advance(m, 45, { light: true }); assert.equal(m.winner, 0); assert.deepEqual(m.score, [2, 1]); assert.equal(m.phase, 'matchOver');
  assert.ok(m.fighters[1].x <= 5.2);
});
