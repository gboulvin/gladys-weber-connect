// -----------------------------------------------------------------------------
// Weber cloud client.
//
// IMPORTANT: Weber publishes no documented public API. The two calls below
// (`POST /login`, `GET /devices`) and the response shape are an ASSUMPTION
// kept in this single file, behind `parseDevices`, so that adapting them to the
// real service touches nothing else. This is why the API base URL is a user
// setting instead of a constant: no host name is hard-coded here.
//
// The token lives in memory only (the rootfs is read-only, and nothing secret
// should land on /data). Passwords and tokens are never logged.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'weber' });

const REQUEST_TIMEOUT_MS = 15_000;

export class WeberError extends Error {
  constructor(message, { code } = {}) {
    super(message);
    this.name = 'WeberError';
    // 'config' | 'auth' | 'network' | 'api'
    this.code = code ?? 'api';
  }
}

const toNumber = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/**
 * Normalize the cloud answer into the shape the rest of the code uses.
 * Temperatures are in degrees Celsius; a missing reading is `null`.
 */
export function parseDevices(raw) {
  const list = Array.isArray(raw) ? raw : (raw?.devices ?? []);
  return list
    .filter((device) => device && device.id !== undefined && device.id !== null)
    .map((device) => {
      const id = String(device.id);
      return {
        id,
        name: String(device.name ?? `Weber ${id}`),
        online: device.online !== false,
        battery: toNumber(device.battery),
        ambient: toNumber(device.ambient_temperature),
        probes: (Array.isArray(device.probes) ? device.probes : []).map((probe, i) => ({
          index: i + 1,
          temperature: toNumber(probe?.temperature),
          target: toNumber(probe?.target),
        })),
      };
    });
}

export function createWeberClient({ fetchImpl = globalThis.fetch } = {}) {
  let token = null;
  let tokenOwner = null;

  async function call(config, path, { method = 'GET', body, auth = true } = {}) {
    if (!/^https:\/\//.test(config.api_url)) {
      throw new WeberError('The API URL must start with https://', { code: 'config' });
    }
    let response;
    try {
      response = await fetchImpl(`${config.api_url}${path}`, {
        method,
        headers: {
          'content-type': 'application/json',
          ...(auth ? { authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new WeberError(`Weber cloud unreachable: ${err.message}`, { code: 'network' });
    }
    if (response.status === 401 || response.status === 403) {
      throw new WeberError(`Weber cloud refused the request (${response.status})`, {
        code: 'auth',
      });
    }
    if (!response.ok) {
      throw new WeberError(`Weber cloud answered ${response.status}`, { code: 'api' });
    }
    return response.json();
  }

  async function login(config) {
    logger.info('Logging in to the Weber cloud');
    const answer = await call(config, '/login', {
      method: 'POST',
      body: { email: config.email, password: config.password },
      auth: false,
    });
    if (!answer?.token) {
      throw new WeberError('The Weber cloud sent no token', { code: 'auth' });
    }
    token = answer.token;
    tokenOwner = `${config.api_url}|${config.email}|${config.password}`;
  }

  /** Check the credentials, resolve the number of devices. */
  async function testConnection(config) {
    token = null;
    return (await fetchDevices(config)).length;
  }

  /** Resolve the normalized devices; log in again once when the token expired. */
  async function fetchDevices(config) {
    if (!token || tokenOwner !== `${config.api_url}|${config.email}|${config.password}`) {
      await login(config);
    }
    try {
      return parseDevices(await call(config, '/devices'));
    } catch (err) {
      if (err.code !== 'auth') {
        throw err;
      }
      await login(config);
      return parseDevices(await call(config, '/devices'));
    }
  }

  return { fetchDevices, testConnection };
}
