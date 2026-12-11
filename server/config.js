export function config(env = process.env) {
  const { MONGODB_URI: uri, SESSION_SECRET: secret } = env;
  if (!uri || !secret || secret.length < 32) {
    throw new Error('Set MONGODB_URI and SESSION_SECRET (at least 32 characters).');
  }
  const port = Number(env.PORT || 5000);
  const origin = new URL(env.APP_ORIGIN || 'http://127.0.0.1:5173');
  if (origin.href !== origin.origin + '/' || !['http:', 'https:'].includes(origin.protocol)) {
    throw new Error('APP_ORIGIN must be a bare HTTP(S) origin.');
  }
  return { uri, secret, port, origin: origin.origin, secure: origin.protocol === 'https:' };
}
