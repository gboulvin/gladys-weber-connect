// -----------------------------------------------------------------------------
// Synchronization with the Weber cloud.
//
// One read gives every device of the account, so a single loop (not Gladys'
// per-device poll) reads once, publishes every state, and fires the scene
// events. The last snapshot is kept in memory for the widget and the scene
// action outputs.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { buildDevice, buildStates, detectEvents } from './devices/grill.js';
import { isConfigured } from './config.js';

const logger = createLogger({ name: 'sync' });

const MESSAGES = {
  config: {
    en: 'Fill in the email, password and API URL, then save.',
    fr: "Renseignez l'e-mail, le mot de passe et l'URL de l'API, puis enregistrez.",
    de: 'E-Mail, Passwort und API-URL ausfüllen und speichern.',
    es: 'Rellene el correo, la contraseña y la URL de la API y guarde.',
  },
  auth: {
    en: 'The Weber cloud refused the email or password.',
    fr: "Le cloud Weber a refusé l'e-mail ou le mot de passe.",
    de: 'Die Weber-Cloud hat E-Mail oder Passwort abgelehnt.',
    es: 'La nube de Weber rechazó el correo o la contraseña.',
  },
  network: {
    en: 'The Weber cloud cannot be reached.',
    fr: 'Le cloud Weber est injoignable.',
    de: 'Die Weber-Cloud ist nicht erreichbar.',
    es: 'No se puede acceder a la nube de Weber.',
  },
  api: {
    en: 'The Weber cloud answered with an error.',
    fr: 'Le cloud Weber a répondu par une erreur.',
    de: 'Die Weber-Cloud hat mit einem Fehler geantwortet.',
    es: 'La nube de Weber respondió con un error.',
  },
};

export const errorMessage = (err) => MESSAGES[err?.code] ?? MESSAGES.api;

export function createSync({ gladys, client, getConfig, onChange = () => {} }) {
  let snapshot = null;
  let timer = null;
  let running = null;

  async function readAndPublish() {
    const config = getConfig();
    if (!isConfigured(config)) {
      await gladys.setConnectionStatus(false, MESSAGES.config);
      return snapshot ?? [];
    }
    let devices;
    try {
      devices = await client.fetchDevices(config);
    } catch (err) {
      logger.error(`Read failed: ${err.message}`);
      await gladys.setConnectionStatus(false, errorMessage(err)).catch(() => {});
      throw err;
    }
    const events = detectEvents(gladys, snapshot, devices);
    snapshot = devices;
    await gladys.setConnectionStatus(true);
    const states = devices.flatMap((device) => buildStates(gladys, device));
    // Batches of up to 100 states per request.
    for (let i = 0; i < states.length; i += 100) {
      await gladys.publishStates(states.slice(i, i + 100));
    }
    for (const { key, data } of events) {
      try {
        await gladys.publishSceneEvent(key, data);
      } catch (err) {
        logger.error(`Scene event ${key} failed: ${err.message}`);
      }
    }
    onChange(devices);
    return devices;
  }

  /** Read now. Concurrent calls share one request. */
  function refresh() {
    running ??= readAndPublish().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    refresh,
    snapshot: () => snapshot,
    /** The discovery payloads, from a fresh read. */
    async discover() {
      const devices = await refresh();
      return devices.map((device) => buildDevice(gladys, device));
    },
    start() {
      this.stop();
      const tick = () => refresh().catch(() => {});
      tick();
      timer = setInterval(tick, getConfig().poll_frequency * 1000);
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
  };
}
