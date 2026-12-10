import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createSync } from '../src/sync.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS, GRILL_STATUS_WIDGET, refreshWidgets } from '../src/widgets.js';
import { deviceExternalId } from '../src/devices/grill.js';
import { normalizeConfig } from '../src/config.js';
import { parseDevices } from '../src/weber.js';
import { CLOUD_DEVICES, clone, fakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ email: 'a@b.c', password: 'p', api_url: 'https://w.test' });
const setup = () => {
  const gladys = createFakeGladys();
  const sync = createSync({
    gladys,
    client: fakeClient([parseDevices(clone(CLOUD_DEVICES))]),
    getConfig: () => config,
  });
  return { gladys, sync };
};
const declaredOutputs = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

test('refresh_devices returns the declared outputs', async () => {
  const { gladys, sync } = setup();
  const out = await SCENE_ACTIONS.refresh_devices(gladys, { fields: {}, sync });
  assert.deepEqual(out, { device_count: 1, offline_count: 0 });
  assert.deepEqual(Object.keys(out), declaredOutputs('refresh_devices'));
});

test('get_probe_temperature reads a probe', async () => {
  const { gladys, sync } = setup();
  const device = deviceExternalId(gladys, { id: 'ABC123' });
  const out = await SCENE_ACTIONS.get_probe_temperature(gladys, {
    fields: { device, probe: '1' },
    sync,
  });
  assert.deepEqual(out, { temperature: 40, target: 74 });
  assert.deepEqual(Object.keys(out), declaredOutputs('get_probe_temperature'));
});

test('get_probe_temperature fails on an unknown device or an empty probe', async () => {
  const { gladys, sync } = setup();
  await assert.rejects(
    SCENE_ACTIONS.get_probe_temperature(gladys, { fields: { device: 'x', probe: '1' }, sync }),
    /Unknown device/,
  );
  const device = deviceExternalId(gladys, { id: 'ABC123' });
  await assert.rejects(
    SCENE_ACTIONS.get_probe_temperature(gladys, { fields: { device, probe: '2' }, sync }),
    /No reading/,
  );
});

test('trigger data only carries keys the trigger declares', async () => {
  const gladys = createFakeGladys();
  const hot = parseDevices(clone(CLOUD_DEVICES));
  hot[0].probes[0].temperature = 80;
  const sync = createSync({
    gladys,
    client: fakeClient([parseDevices(clone(CLOUD_DEVICES)), hot]),
    getConfig: () => config,
  });
  await sync.refresh();
  await sync.refresh();
  const { key, data } = gladys.fake.sceneEvents[0];
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const k of Object.keys(data)) assert.ok(declared.includes(k), `data.${k} undeclared`);
});

test('the widget content is valid, empty or filled', async () => {
  const { gladys, sync } = setup();
  const widget = WIDGETS[GRILL_STATUS_WIDGET];
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { sync })), []);
  await sync.refresh();
  const content = await widget.get(gladys, { sync });
  assert.deepEqual(validateWidgetContent(content), []);
  const live = content.components.filter((c) => c.device_feature);
  assert.equal(live.length, 2);
});

test('the widget refresh button reads the cloud, an unknown action fails', async () => {
  const { gladys, sync } = setup();
  const widget = WIDGETS[GRILL_STATUS_WIDGET];
  const toast = await widget.action(gladys, { actionKey: 'refresh', sync });
  assert.ok(toast.en && toast.en.length <= 200);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', sync }), /Unknown widget action/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
