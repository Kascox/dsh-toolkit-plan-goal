import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Config } from '../index.js';

test('maxGoalRounds defaults to 50 and accepts positive overrides', () => {
  assert.equal(Config({}).maxGoalRounds.get(), 50);
  assert.equal(Config({ maxGoalRounds: 12 }).maxGoalRounds.get(), 12);
  assert.throws(() => Config({ maxGoalRounds: 0 }));
});
