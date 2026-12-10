import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { parseDevices } from '../src/weber.js';
import {
  buildDevice,
  buildStates,
  detectEvents,
  DEVICE_OFFLINE_TRIGGER,
  TARGET_REACHED_TRIGGER,
} from '../src/devices/grill.js';
import { CLOUD_DEVICES, clone } from './helpers.js';

const gladys = createFakeGladys();
const devices = () => parseDevices(clone(CLOUD_DEVICES));

test('Gladys accepts the discovery payload', async () => {
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(devices().map((d) => buildDevice(fresh, d)));
  assert.equal(fresh.fake.discoveredDevices.length, 1);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const [device] = devices().map((d) => buildDevice(gladys, d));
  assert.equal(device.features.length, 2 + 2 * 2);
  for (const f of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[key], undefined, `${f.external_id} lacks ${key}`);
    }
    assert.ok(f.min <= f.max);
  }
});

test('the external id comes from the cloud id, not the name', () => {
  const [a] = devices();
  const renamed = { ...a, name: 'Other name' };
  assert.equal(buildDevice(gladys, a).external_id, buildDevice(gladys, renamed).external_id);
});

test('only the readings the cloud sent are published', () => {
  const states = buildStates(gladys, devices()[0]);
  const ids = states.map((s) => s.device_feature_external_id);
  assert.equal(states.length, 4); // ambient, battery, probe 1 + target 1
  assert.ok(ids.every((id) => id.includes('ABC123')));
  assert.ok(states.every((s) => Number.isFinite(s.state)));
});

test('target_reached fires on the edge only, never at startup nor while above', () => {
  const [before] = [devices()];
  const reached = devices();
  reached[0].probes[0].temperature = 75;
  assert.deepEqual(detectEvents(gladys, null, reached), []);
  const events = detectEvents(gladys, before, reached);
  assert.equal(events.length, 1);
  assert.equal(events[0].key, TARGET_REACHED_TRIGGER);
  assert.equal(events[0].data.probe, '1');
  assert.deepEqual(detectEvents(gladys, reached, reached), []);
});

test('device_offline fires when a device goes offline, once', () => {
  const online = devices();
  const offline = devices();
  offline[0].online = false;
  const events = detectEvents(gladys, online, offline);
  assert.deepEqual(
    events.map((e) => e.key),
    [DEVICE_OFFLINE_TRIGGER],
  );
  assert.deepEqual(detectEvents(gladys, offline, offline), []);
});
