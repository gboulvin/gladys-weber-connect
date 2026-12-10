import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWeberClient, parseDevices, WeberError } from '../src/weber.js';
import { CLOUD_DEVICES } from './helpers.js';

const config = { email: 'a@b.c', password: 'secret', api_url: 'https://weber.test' };

const reply = (status, body) => ({ status, ok: status < 400, json: async () => body });

test('parseDevices normalizes the cloud answer', () => {
  const [device] = parseDevices({ devices: CLOUD_DEVICES });
  assert.equal(device.id, 'ABC123');
  assert.equal(device.ambient, 180);
  assert.deepEqual(device.probes[0], { index: 1, temperature: 40, target: 74 });
  assert.deepEqual(device.probes[1], { index: 2, temperature: null, target: null });
});

test('parseDevices tolerates junk', () => {
  assert.deepEqual(parseDevices(null), []);
  assert.deepEqual(parseDevices([{ name: 'no id' }, null]), []);
});

test('the client logs in once, then reuses the token', async () => {
  const seen = [];
  const client = createWeberClient({
    fetchImpl: async (url, init) => {
      seen.push([url, init.headers.authorization]);
      return url.endsWith('/login') ? reply(200, { token: 't1' }) : reply(200, CLOUD_DEVICES);
    },
  });
  await client.fetchDevices(config);
  await client.fetchDevices(config);
  assert.equal(seen.filter(([url]) => url.endsWith('/login')).length, 1);
  assert.equal(seen.at(-1)[1], 'Bearer t1');
});

test('the client logs in again when the token expired', async () => {
  let logins = 0;
  let devicesCalls = 0;
  const client = createWeberClient({
    fetchImpl: async (url) => {
      if (url.endsWith('/login')) {
        logins += 1;
        return reply(200, { token: `t${logins}` });
      }
      devicesCalls += 1;
      return devicesCalls === 2 ? reply(401, {}) : reply(200, CLOUD_DEVICES);
    },
  });
  await client.fetchDevices(config);
  assert.equal((await client.fetchDevices(config)).length, 1);
  assert.equal(logins, 2);
});

test('errors carry a code and never the password', async () => {
  const refused = createWeberClient({ fetchImpl: async () => reply(401, {}) });
  await assert.rejects(refused.fetchDevices(config), (e) => e.code === 'auth');
  const down = createWeberClient({
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  await assert.rejects(
    down.fetchDevices(config),
    (e) => e instanceof WeberError && e.code === 'network' && !e.message.includes('secret'),
  );
  await assert.rejects(
    down.fetchDevices({ ...config, api_url: 'http://x' }),
    (e) => e.code === 'config',
  );
});
