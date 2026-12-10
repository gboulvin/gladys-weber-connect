// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Each is declared
// in the manifest `scene_actions` (key, fields, outputs) and handled here under
// the same key; index.js registers them with `gladys.onSceneAction`.
//
// Rules: fields arrive resolved; resolve an object of the declared scalar
// `outputs`; throwing fails THIS action only; never fire a scene event as a
// consequence of an action (a scene bound to it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { deviceExternalId } from './devices/grill.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the cloud now instead of waiting for the next interval.
  async refresh_devices(gladys, { sync }) {
    logger.info('Scene action refresh_devices');
    const devices = await sync.refresh();
    return {
      device_count: devices.length,
      offline_count: devices.filter((device) => !device.online).length,
    };
  },

  // Read one probe of one device, to branch on it in the rest of the scene.
  async get_probe_temperature(gladys, { fields, sync }) {
    logger.info(`Scene action get_probe_temperature <- ${fields.device}`);
    const devices = await sync.refresh();
    const device = devices.find((d) => deviceExternalId(gladys, d) === fields.device);
    if (!device) {
      throw new Error(`Unknown device ${fields.device}`);
    }
    const probe = device.probes.find((p) => String(p.index) === String(fields.probe));
    if (!probe || probe.temperature === null) {
      throw new Error(`No reading for probe ${fields.probe}`);
    }
    return { temperature: probe.temperature, target: probe.target ?? 0 };
  },
};
