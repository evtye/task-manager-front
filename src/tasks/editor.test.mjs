import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canEditTask, createTaskInput, taskDraft, taskPatch, withTaskType } from './editor.ts';

test('switching task → bug → assignment → task discards hidden subtype values', () => {
  const task = { ...taskDraft(), title: 'Example', priority: 'high' };
  const bug = { ...withTaskType(task, 'bug'), severity: 'major' };
  assert.equal(bug.priority, '');
  assert.equal('priority' in JSON.parse(JSON.stringify(createTaskInput(bug))), false);
  const assignment = withTaskType(bug, 'assignment');
  assert.equal(assignment.severity, '');
  assert.deepEqual(createTaskInput(assignment), {
    type: 'assignment', title: 'Example', description: '', assignee_id: null, due_date: null,
  });
  const returned = withTaskType(assignment, 'task');
  assert.equal(returned.priority, '');
  assert.throws(() => createTaskInput(returned), /приоритет/);
});

test('new tasks omit creator_id and PATCH sends only changed fields, including null to unassign', () => {
  const original = { ...createTaskInput({ ...taskDraft(), title: 'Example', priority: 'high' }), id: 17, creator_id: 2, assignee_id: 3 };
  const draft = { ...taskDraft(original), assignee_id: '' };
  assert.equal('creator_id' in createTaskInput(draft), false);
  assert.deepEqual(taskPatch(draft, original), { assignee_id: null });
  assert.throws(() => taskPatch(taskDraft(original), original), /Измените/);
  assert.throws(() => createTaskInput({ ...draft, title: ' ', assignee_id: '2' }), /Название/);
  assert.throws(() => createTaskInput({ ...draft, due_date: '2026-02-30' }), /Срок/);
});

test('task editing and deletion require an active creator or admin', () => {
  const task = { creator_id: 2, assignee_id: 3 };
  assert.equal(canEditTask(task, { id: 2, is_active: true, role: 'employee' }), true);
  assert.equal(canEditTask(task, { id: 1, is_active: true, role: 'admin' }), true);
  assert.equal(canEditTask(task, { id: 3, is_active: true, role: 'employee' }), false);
  assert.equal(canEditTask(task, { id: 1, is_active: false, role: 'admin' }), false);
});
