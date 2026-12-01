import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canManageUsers, userInput } from './model.ts';

const admin = { id: 1, role: 'admin', is_active: true };
const user = { first_name: 'Иван', last_name: 'Иванов', email: 'ivan@example.test', role: 'employee', is_active: true };

test('managing users requires an active administrator', () => {
  assert.equal(canManageUsers(admin), true);
  assert.equal(canManageUsers({ ...admin, role: 'employee' }), false);
  assert.equal(canManageUsers({ ...admin, is_active: false }), false);
  assert.equal(canManageUsers(undefined), false);
});

test('user inputs are normalized, validated and reduced to changed fields for PATCH', () => {
  assert.deepEqual(userInput({ ...user, email: ' IVAN@EXAMPLE.TEST ' }, user), {});
  assert.deepEqual(userInput({ ...user, is_active: false }, user), { is_active: false });
  assert.throws(() => userInput({ ...user, first_name: '  ' }), /Имя/);
  assert.throws(() => userInput({ ...user, email: 'Display <x@example.com>' }), /Email/);
  assert.equal(userInput({ ...user, first_name: '😀'.repeat(80) }).first_name.length, 160);
});
