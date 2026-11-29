import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../game/src/match.js';
import { stageShot } from '../game/src/shots.js';
for (const name of ['cover', 'select', 'range', 'ko', 'title', 'clash', 'guard']) {
  test(`${name} replay runs real rules, freezes deterministically beyond sixty frames`, () => {
    const a = new Match(7), b = new Match(7); const result = stageShot(name, a); stageShot(name, b);
    assert.ok(a.frame > 60); assert.ok(result.frozen); assert.deepEqual(a.snapshot(), b.snapshot());
    if (name === 'cover') { assert.deepEqual(a.score, [1, 1]); assert.equal(a.fighters[0].health, 82); assert.equal(a.combo[0].count, 2); assert.equal(a.timer, 2460); assert.ok(a.fighters[1].health / 110 < .61); assert.equal(a.fighters[0].meter, 70); assert.equal(Math.round(a.fighters[1].meter), 45); }
    if (name === 'ko') { assert.deepEqual(a.score, [2, 1]); assert.equal(a.winner, 0); assert.equal(a.fighters[1].health, 0); assert.equal(a.fighters[0].health, 82); }
    if (name === 'guard') { assert.equal(a.lastContact.blocked, true); assert.equal(a.fighters[0].health, 100); assert.equal(a.fighters[1].health, 110); assert.equal(a.timer, 3180); }
  });
}
