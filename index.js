// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The logic
// lives in src/ (weber.js: cloud client, sync.js: read loop, devices/grill.js,
// scenes.js, widgets.js). Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig, isConfigured } from './src/config.js';
import { createWeberClient } from './src/weber.js';
import { createSync, errorMessage } from './src/sync.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const client = createWeberClient();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Every new snapshot may change what the widget shows.
const sync = createSync({
  gladys,
  client,
  getConfig: () => config,
  onChange: () => refreshWidgets(gladys),
});

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the Weber cloud');
  await gladys.publishDiscoveredDevices(await sync.discover());
});

// --- Manifest action: "Test the connection" button ---------------------------
gladys.onAction('test_connection', async () => {
  if (!isConfigured(config)) {
    return errorMessage({ code: 'config' });
  }
  try {
    const count = await client.testConnection(config);
    return {
      en: `Connection OK: ${count} device(s) found.`,
      fr: `Connexion OK : ${count} appareil(s) trouvé(s).`,
      de: `Verbindung OK: ${count} Gerät(e) gefunden.`,
      es: `Conexión correcta: ${count} dispositivo(s) encontrado(s).`,
    };
  } catch (err) {
    return errorMessage(err);
  }
});

// --- Scene actions ------------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, sync }));
}

// --- Dashboard widgets --------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, sync }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config, sync }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  // Restart the loop: the interval or the account may have changed.
  sync.start();
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    sync.start();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.on('disconnected', () => sync.stop());

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  sync.stop();
});

logger.info('Starting the Weber Connect integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
