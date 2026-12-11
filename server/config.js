export function config(env = process.env) {
  const { MONGODB_URI: uri, SESSION_SECRET: secret } = env;
  if (!uri || !secret || secret.length < 32) {
    throw new Error('Set MONGODB_URI and SESSION_SECRET (at least 32 characters).');
  }
  const port = Number(env.PORT || 5000);
  const host = env.BIND_HOST || '127.0.0.1';
  const trustProxy = env.TRUST_PROXY === '1' ? 1 : 'loopback';
  const origin = new URL(env.APP_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:5173');
  if (origin.href !== origin.origin + '/' || !['http:', 'https:'].includes(origin.protocol)) {
    throw new Error('APP_ORIGIN must be a bare HTTP(S) origin.');
  }
  if (host === '0.0.0.0' && origin.protocol !== 'https:') {
    throw new Error('Set APP_ORIGIN to the hosted HTTPS address when BIND_HOST is 0.0.0.0.');
  }
  return { uri, secret, port, host, trustProxy, origin: origin.origin, secure: origin.protocol === 'https:' };
}
