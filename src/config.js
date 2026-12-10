// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module only provides defaults and normalizes the
// received object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  api_url: '',
  // Seconds between two reads of the Weber cloud. Cooking temperatures move
  // slowly, and a short interval only loads the cloud for nothing.
  poll_frequency: 60,
};

export const MIN_POLL_FREQUENCY = 30;
export const MAX_POLL_FREQUENCY = 3600;

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    email: String(raw.email ?? DEFAULT_CONFIG.email).trim(),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    api_url: String(raw.api_url ?? DEFAULT_CONFIG.api_url)
      .trim()
      .replace(/\/+$/, ''),
    // Clamp: a form can send anything, and 0 would spin the loop.
    poll_frequency: Number.isFinite(frequency)
      ? Math.min(MAX_POLL_FREQUENCY, Math.max(MIN_POLL_FREQUENCY, frequency))
      : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the credentials needed to reach the Weber cloud are all there. */
export function isConfigured(config) {
  return Boolean(config.email && config.password && config.api_url);
}
