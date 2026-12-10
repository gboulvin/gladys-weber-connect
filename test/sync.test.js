import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createSync } from '../src/sync.js';
import { WeberError } from '../src/weber.js';
import { normalizeConfig } from '../src/config.js';
import { parseDevices } from '../src/weber.js';
import { CLOUD_DEVICES, clone, fakeClient } from './helpers.js';

const config = normalizeConfig({ email: 'a@b.c', password: 'p', api_url: 'https://w.test' });
const parsed = () => parseDevices(clone(CLOUD_DEVICES));

test('a refresh publishes the states and the connection status', async () => {
  const gladys = createFakeGladys();
  const sync = createSync({ gladys, client: fakeClient([parsed()]), getConfig: () => config });
  await sync.refresh();
  assert.equal(gladys.fake.states.length, 4);
  assert.equal(sync.snapshot().length, 1);
});

test('a reached target fires exactly one scene event with declared data', async () => {
  const gladys = createFakeGladys();
  const hot = parsed();
  hot[0].probes[0].temperature = 80;
  const client = fakeClient([parsed(), hot]);
  const sync = createSync({ gladys, client, getConfig: () => config });
  await sync.refresh();
  await sync.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, 'target_reached');
});

test('concurrent refreshes share one cloud request', async () => {
  const gladys = createFakeGladys();
  const client = fakeClient([parsed()]);
  const sync = createSync({ gladys, client, getConfig: () => config });
  await Promise.all([sync.refresh(), sync.refresh()]);
  assert.equal(client.calls, 1);
});

test('a cloud failure rejects and keeps the last snapshot', async () => {
  const gladys = createFakeGladys();
  const client = fakeClient([parsed(), new WeberError('down', { code: 'network' })]);
  const sync = createSync({ gladys, client, getConfig: () => config });
  await sync.refresh();
  await assert.rejects(sync.refresh(), /down/);
  assert.equal(sync.snapshot().length, 1);
});

test('without credentials nothing is read', async () => {
  const gladys = createFakeGladys();
  const client = fakeClient([parsed()]);
  const sync = createSync({ gladys, client, getConfig: () => normalizeConfig() });
  assert.deepEqual(await sync.refresh(), []);
  assert.equal(client.calls, 0);
});

test('discover returns one payload per device', async () => {
  const gladys = createFakeGladys();
  const sync = createSync({ gladys, client: fakeClient([parsed()]), getConfig: () => config });
  const found = await sync.discover();
  await gladys.publishDiscoveredDevices(found);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});
