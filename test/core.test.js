import test from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../server/config.js';
import { demoEmail, validDay, validPassword } from '../server/validation.js';
import { guidance } from '../server/guidance.js';

test('signup normalization accepts only demo email addresses and bcrypt-safe passwords', () => {
  assert.equal(demoEmail(' Avery@CAMPUS.EXAMPLE '), 'avery@campus.example');
  assert.equal(demoEmail('avery@example.com'), null);
  assert.equal(demoEmail({ $ne: null }), null);
  assert.equal(validPassword('synth-passphrase'), true);
  assert.equal(validPassword('short'), false);
  assert.equal(validPassword('é'.repeat(37)), false);
});

test('appointment day validation rejects nonexistent and past days', () => {
  assert.equal(validDay('2028-02-29', '2028-02-28'), true);
  assert.equal(validDay('2027-02-29', '2027-02-28'), false);
  assert.equal(validDay('2028-02-27', '2028-02-28'), false);
});

test('cookie configuration requires a strong secret and selects HTTPS mode', () => {
  assert.throws(() => config({ MONGODB_URI: 'mongodb://localhost' }));
  const env = { MONGODB_URI: 'mongodb://localhost', SESSION_SECRET: 'x'.repeat(32) };
  assert.equal(config(env).secure, false);
  assert.equal(config({ ...env, APP_ORIGIN: 'https://localhost:5000' }).secure, true);
  assert.throws(() => config({ ...env, APP_ORIGIN: 'https://localhost/path' }));
});

test('guidance falls back on opt-out, missing config, provider failure and unexpected output', async () => {
  const env = { OPENAI_API_KEY: 'mock', OPENAI_MODEL: 'mock-model' };
  const offline = await guidance('housing', true, {});
  assert.equal(offline.source, 'offline');
  let calls = 0;
  const mock = async (_url, options) => {
    calls++;
    assert.deepEqual(JSON.parse(options.body).messages.at(-1), { role: 'user', content: 'housing' });
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'housing' } }] }) };
  };
  assert.deepEqual(await guidance('housing', false, env, mock), offline);
  assert.equal(calls, 0);
  assert.deepEqual(await guidance('housing', true, env, mock), { ...offline, source: 'ai' });
  assert.equal(calls, 1);
  assert.deepEqual(await guidance('housing', true, env, async () => ({ ok: false })), offline);
  assert.deepEqual(await guidance('housing', true, env, async () => { throw new Error('timeout'); }), offline);
  assert.deepEqual(await guidance('housing', true, env, async () => ({
    ok: true, json: async () => ({ choices: [{ message: { content: 'financial' } }] })
  })), offline);
});
