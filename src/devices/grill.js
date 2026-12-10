// -----------------------------------------------------------------------------
// Device type: WEBER GRILL / THERMOMETER.
//
// One Gladys device per Weber device of the account. Its external_id comes
// from the cloud id of the device (never its name, which the user can change):
// it is forever, see CLAUDE.md. Everything is read-only: the cloud only reports.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'grill';

// Scene trigger keys, as declared in the manifest `scene_triggers`.
export const TARGET_REACHED_TRIGGER = 'target_reached';
export const DEVICE_OFFLINE_TRIGGER = 'device_offline';

// Weber thermometers have at most four probes.
export const MAX_PROBES = 4;

export const FEATURE = {
  AMBIENT: 'ambient',
  BATTERY: 'battery',
  probe: (index) => `probe-${index}`,
  target: (index) => `probe-${index}-target`,
};

const temperatureFeature = (ids, key, name, min, max) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.CELSIUS,
  min,
  max,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export function deviceExternalId(gladys, weberDevice) {
  return gladys.externalIds(DEVICE_TYPE, weberDevice.id).device;
}

/** The discovery payload of one Weber device. */
export function buildDevice(gladys, weberDevice) {
  const ids = gladys.externalIds(DEVICE_TYPE, weberDevice.id);
  const features = [
    temperatureFeature(ids, FEATURE.AMBIENT, 'Ambient temperature', -50, 500),
    {
      name: 'Battery',
      external_id: ids.feature(FEATURE.BATTERY),
      category: DEVICE_FEATURE_CATEGORIES.BATTERY,
      type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
      unit: DEVICE_FEATURE_UNITS.PERCENT,
      min: 0,
      max: 100,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    },
  ];
  for (const probe of weberDevice.probes.slice(0, MAX_PROBES)) {
    features.push(
      temperatureFeature(ids, FEATURE.probe(probe.index), `Probe ${probe.index}`, -50, 500),
      temperatureFeature(ids, FEATURE.target(probe.index), `Probe ${probe.index} target`, -50, 500),
    );
  }
  return { name: weberDevice.name, external_id: ids.device, features };
}

/** The states to publish for one Weber device: only the readings the cloud sent. */
export function buildStates(gladys, weberDevice) {
  const ids = gladys.externalIds(DEVICE_TYPE, weberDevice.id);
  const candidates = [
    [FEATURE.AMBIENT, weberDevice.ambient],
    [FEATURE.BATTERY, weberDevice.battery],
  ];
  for (const probe of weberDevice.probes.slice(0, MAX_PROBES)) {
    candidates.push([FEATURE.probe(probe.index), probe.temperature]);
    candidates.push([FEATURE.target(probe.index), probe.target]);
  }
  return candidates
    .filter(([, state]) => state !== null)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}

/**
 * Compare two snapshots and list the scene events to fire. Events are EDGES,
 * never levels: a probe already above its target at startup, or still above it
 * at the next read, is not a new "target reached" (the core admits 300 events
 * a minute). The first snapshot has no predecessor, so it fires nothing.
 */
export function detectEvents(gladys, previous, next) {
  if (!previous) {
    return [];
  }
  const before = new Map(previous.map((device) => [device.id, device]));
  const events = [];
  for (const device of next) {
    const old = before.get(device.id);
    if (!old) {
      continue;
    }
    const device_id = deviceExternalId(gladys, device);
    if (old.online && !device.online) {
      events.push({
        key: DEVICE_OFFLINE_TRIGGER,
        data: { device: device_id, device_name: device.name },
      });
    }
    for (const probe of device.probes.slice(0, MAX_PROBES)) {
      const oldProbe = old.probes.find((p) => p.index === probe.index);
      const reached = (p) =>
        p && p.temperature !== null && p.target !== null && p.temperature >= p.target;
      if (reached(probe) && oldProbe && !reached(oldProbe)) {
        events.push({
          key: TARGET_REACHED_TRIGGER,
          data: {
            device: device_id,
            probe: String(probe.index),
            device_name: device.name,
            temperature: probe.temperature,
            target: probe.target,
          },
        });
      }
    }
  }
  return events;
}
