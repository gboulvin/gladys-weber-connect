// -----------------------------------------------------------------------------
// Dashboard widget: the state of the Weber devices.
//
// Declarative content (no HTML): the probe temperatures are LIVE tiles bound to
// the device features, the connection list and the refresh button are computed
// here from the last snapshot of the synchronization.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, MAX_PROBES, DEVICE_TYPE } from './devices/grill.js';

const logger = createLogger({ name: 'widgets' });

export const GRILL_STATUS_WIDGET = 'grill_status';
const ACTIONS = { REFRESH: 'refresh' };

// The core caps a widget content: stay well under it.
const MAX_DEVICES = 3;

const ONLINE = { en: 'Online', fr: 'En ligne', de: 'Online', es: 'En línea' };
const OFFLINE = { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' };

export const WIDGETS = {
  [GRILL_STATUS_WIDGET]: {
    async get(gladys, { sync }) {
      logger.debug(`onWidgetGet <- ${GRILL_STATUS_WIDGET}`);
      const devices = (sync.snapshot() ?? []).slice(0, MAX_DEVICES);
      const components = [];
      if (devices.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No Weber device yet. Configure the integration and add your devices.',
            fr: "Aucun appareil Weber. Configurez l'intégration et ajoutez vos appareils.",
            de: 'Noch kein Weber-Gerät. Integration konfigurieren und Geräte hinzufügen.',
            es: 'Aún no hay dispositivos Weber. Configure la integración y añada sus dispositivos.',
          },
        });
      }
      for (const device of devices) {
        const ids = gladys.externalIds(DEVICE_TYPE, device.id);
        components.push({
          type: 'status',
          items: [
            {
              label: device.name,
              icon: 'thermometer',
              value: device.online ? ONLINE : OFFLINE,
              color: device.online ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
            },
          ],
        });
        for (const probe of device.probes.slice(0, MAX_PROBES)) {
          components.push({
            type: 'value',
            label: {
              en: `Probe ${probe.index}`,
              fr: `Sonde ${probe.index}`,
              de: `Fühler ${probe.index}`,
              es: `Sonda ${probe.index}`,
            },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.probe(probe.index)),
          });
        }
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      // The snapshot changes at every read: index.js nudges the widget then.
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, sync }) {
      logger.info(`onWidgetAction <- ${GRILL_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const devices = await sync.refresh();
      return {
        en: `${devices.length} device(s) refreshed.`,
        fr: `${devices.length} appareil(s) actualisé(s).`,
        de: `${devices.length} Gerät(e) aktualisiert.`,
        es: `${devices.length} dispositivo(s) actualizado(s).`,
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
