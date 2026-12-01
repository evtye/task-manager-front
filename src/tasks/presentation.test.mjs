import assert from 'node:assert/strict';
import { test } from 'node:test';
import { taskAttribute } from './presentation.ts';

test('task attributes correspond to the saved task type', () => {
  assert.deepEqual(taskAttribute({ type: 'task', priority: 'critical' }), ['Приоритет', 'Критический']);
  assert.deepEqual(taskAttribute({ type: 'bug', severity: 'blocker' }), ['Серьёзность', 'Блокирующая']);
  assert.equal(taskAttribute({ type: 'assignment' }), undefined);
});
