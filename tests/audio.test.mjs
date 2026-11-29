import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../game/src/audio.js';
test('audio silently degrades when WebAudio or a window is unavailable', async () => {
  const audio = createAudio(); assert.equal(audio.available(), false);
  assert.doesNotThrow(() => audio.play('super')); await assert.doesNotReject(() => audio.unlock());
  assert.doesNotThrow(() => audio.play({ type: 'hit' })); assert.equal(audio.available(), false);
});
