import { test } from 'node:test';
import assert from 'node:assert/strict';

let definition;
globalThis.window = { __ModuleLoader__: { load(value) { definition = value; } } };
try { await import('../client.js'); } finally { delete globalThis.window; }
const review = { plan: '# Check\nStep one', id: 'review', approve: { label: 'Approve' } };

function setup({ key = 'key', conflict = false, fail = false, clear = true, maxGoalRounds = 50 } = {}) {
  const events = [];
  const ref = { id: 'new', revision: 1 };
  const pending = { kind: 'plan-review', key, answer(payload) {
    events.push(['answer', payload]);
    if (fail) throw new Error('closed');
  } };
  let run;
  definition.factory(() => ({})).apply({
    effect: fn => fn(), locale: { register() {}, bind: () => key => key },
    slots: { inject: (_, fn) => fn(), register(slot) {
      assert.equal(slot.name, 'conversation.plan-review.actions');
      run = slot.inject('session').runGoalMode;
    } },
    uiSession: { pendingInteractions: { getSnapshot: () => new Map([['session', pending]]) } },
    remote: { goals: {
      create(id, body) {
        events.push(['create', id, body.objective, body.maxGoalRounds]);
        return conflict ? { ok: false, error: { code: 'GOAL_ALREADY_EXISTS' } } : { ok: true, value: { ref } };
      },
      clear(id, target) { events.push(['clear', id, target]); return { ok: clear }; },
    } },
  }, { maxGoalRounds: { get: () => maxGoalRounds } });
  return { events, ref, click: () => run(review, 'key') };
}

test('only an explicit action creates a goal before approval', async () => {
  const { events, click } = setup();
  assert.deepEqual(events, []);
  assert.deepEqual(await click(), { ok: true });
  assert.deepEqual(events[0].slice(0, 2), ['create', 'session']);
  assert.ok(events[0][2].endsWith(review.plan));
  assert.equal(events[0][3], 50);
  assert.deepEqual(events[1], ['answer', { answers: [{ id: 'review', selected: ['Approve'] }] }]);
});
test('uses the configured maxGoalRounds and falls back for invalid values', async () => {
  const custom = setup({ maxGoalRounds: 12 });
  await custom.click();
  assert.equal(custom.events[0][3], 12);
  const invalid = setup({ maxGoalRounds: 0 });
  await invalid.click();
  assert.equal(invalid.events[0][3], 50);
});
test('stale review does nothing', async () => {
  const { events, click } = setup({ key: 'other' });
  assert.equal((await click()).error, 'stale');
  assert.deepEqual(events, []);
});
test('existing goal is neither replaced nor approved', async () => {
  const { events, click } = setup({ conflict: true });
  assert.equal((await click()).error, 'goalExists');
  assert.deepEqual(events.map(e => e[0]), ['create']);
});
for (const clear of [true, false]) test(`approval failed, cleanup success=${clear}`, async () => {
  const { events, click, ref } = setup({ fail: true, clear });
  assert.equal((await click()).error, clear ? 'failedclosed' : 'rollbackFailed');
  assert.deepEqual(events[2], ['clear', 'session', ref]);
});
