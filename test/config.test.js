import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the account and the URL', () => {
  const config = normalizeConfig({
    email: ' a@b.c ',
    api_url: 'https://x.test/// ',
    password: 'p',
  });
  assert.equal(config.email, 'a@b.c');
  assert.equal(config.api_url, 'https://x.test');
  assert.ok(isConfigured(config));
  assert.ok(!isConfigured(normalizeConfig({ email: 'a@b.c' })));
});

test('normalizeConfig coerces and clamps the refresh interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 1 }).poll_frequency, 30);
  assert.equal(normalizeConfig({ poll_frequency: 99999 }).poll_frequency, 3600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 60);
});
