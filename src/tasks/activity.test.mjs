import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allowedTransitions, canEditComment, commentText } from './activity.ts';

const task = { creator_id: 2, assignee_id: 3, status: 'new' };
const employee = { id: 3, role: 'employee', is_active: true };
const admin = { id: 1, role: 'admin', is_active: true };

test('creator, assignee and admin can choose only transitions of the current status', () => {
  assert.deepEqual(allowedTransitions(task, employee), ['in_progress', 'cancelled']);
  assert.deepEqual(allowedTransitions({ ...task, status: 'in_progress' }, { ...employee, id: 2 }), ['done', 'cancelled']);
  assert.deepEqual(allowedTransitions({ ...task, status: 'done' }, admin), []);
  assert.deepEqual(allowedTransitions({ ...task, status: 'cancelled' }, admin), []);
  assert.deepEqual(allowedTransitions(task, { ...employee, id: 4 }), []);
  assert.deepEqual(allowedTransitions(task, { ...admin, is_active: false }), []);
});

test('comment changes belong to the active author or administrator', () => {
  const comment = { author_id: 3 };
  assert.equal(canEditComment(comment, employee), true);
  assert.equal(canEditComment(comment, admin), true);
  assert.equal(canEditComment(comment, { ...employee, id: 2 }), false);
  assert.equal(canEditComment(comment, undefined), false);
});

test('comment text is trimmed and checked in Unicode characters', () => {
  assert.equal(commentText('  Текст  '), 'Текст');
  assert.equal(commentText('👍'.repeat(2000)).length, 4000);
  assert.throws(() => commentText(' '), /Комментарий/);
  assert.throws(() => commentText('a'.repeat(2001)), /Комментарий/);
});
