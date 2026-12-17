import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadMongoPassword } from '../src/secrets.js';

const SECRET = 'projects/p/secrets/mongodb-password/versions/latest';

function fakeClient(value) {
  const calls = [];
  return {
    calls,
    async accessSecretVersion(request) {
      calls.push(request);
      return [{ payload: { data: Buffer.from(value) } }];
    },
  };
}

test('reads the password from the named secret version', async () => {
  const env = { MONGODB_PASSWORD_SECRET: SECRET };
  const client = fakeClient('s3cret\n');

  await loadMongoPassword({ env, client });

  assert.equal(env.MONGODB_PASSWORD, 's3cret');
  assert.deepEqual(client.calls, [{ name: SECRET }]);
});

test('a password already in the environment wins', async () => {
  const env = { MONGODB_PASSWORD: 'local', MONGODB_PASSWORD_SECRET: SECRET };
  const client = fakeClient('remote');

  await loadMongoPassword({ env, client });

  assert.equal(env.MONGODB_PASSWORD, 'local');
  assert.equal(client.calls.length, 0);
});

test('does nothing without a secret name', async () => {
  const env = {};
  const client = fakeClient('remote');

  await loadMongoPassword({ env, client });

  assert.deepEqual(env, {});
  assert.equal(client.calls.length, 0);
});
