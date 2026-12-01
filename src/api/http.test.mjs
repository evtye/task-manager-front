import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApi, requestError } from './http.ts';
import { chooseActor } from '../session/selection.ts';

test('writes use the user selected for that request; reads leave out the actor', async () => {
  const calls = [];
  const api = createApi('http://localhost:8081/', async (url, options) => {
    calls.push([url, options]);
    return new Response(null, { status: 204 });
  });

  await api('/users', { method: 'POST', actor: 1, body: { role: 'employee' } });
  await api('/users/3', { method: 'DELETE', actor: 2 });
  await api('/users', { actor: 2, query: { is_active: false, offset: 0, q: ' ' } });

  assert.deepEqual(calls.map(([, options]) => options.headers.get('X-User-ID')), ['1', '2', null]);
  assert.equal(calls[2][0], 'http://localhost:8081/api/v1/users?is_active=false&offset=0');
  assert.equal(calls[0][1].body, '{"role":"employee"}');
});

test('error reporting carries HTTP status, server details and Request ID', async () => {
  const details = [{ field: 'email', message: 'already exists' }];
  const api = createApi('http://localhost:8081', async () => Response.json(
    { code: 'EMAIL_CONFLICT', message: 'Duplicate email', request_id: 'trace-1', details },
    { status: 409, headers: { 'X-Request-ID': 'trace-1' } },
  ));
  await assert.rejects(api('/users', { method: 'POST', actor: 1, body: {} }), (error) => {
    assert.deepEqual(requestError(error), {
      status: 409, code: 'EMAIL_CONFLICT', message: 'Duplicate email',
      requestId: 'trace-1', details,
    });
    return true;
  });
});

test('initial or unavailable selection falls back to the first active user by ID', () => {
  const users = [{ id: 5, is_active: true }, { id: 2, is_active: false }, { id: 3, is_active: true }];
  assert.equal(chooseActor(users, null), 3);
  assert.equal(chooseActor(users, 5), 5);
  assert.equal(chooseActor(users, 2), 3);
  assert.equal(chooseActor([], 5), null);
});
