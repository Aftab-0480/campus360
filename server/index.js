import { createApp } from './app.js';
import { config } from './config.js';
import { connect, seedDirectory } from './models.js';

try {
  const settings = config();
  await connect(settings.uri);
  await seedDirectory();
  const server = createApp(settings).listen(settings.port, settings.host, () => {
    console.log('CampusCare API listening on ' + settings.host + ':' + settings.port);
  });
  server.on('error', error => {
    console.error('CampusCare could not listen:', error.code);
    process.exit(1);
  });
} catch (error) {
  const message = (error.code === 18 || error.code === 8000) && /auth|credential|password/i.test(error.message)
    ? 'MongoDB rejected authentication. Check the database username and password in MONGODB_URI.'
    : error.name === 'MongooseServerSelectionError'
    ? 'Could not connect to MongoDB. Start the local MongoDB server or check the configured Atlas connection.'
    : error.message.startsWith('Set MONGODB_URI') || error.message.startsWith('APP_ORIGIN must') || error.message.startsWith('Set APP_ORIGIN')
      ? error.message
      : 'Check .env, MongoDB permissions, and the application port (' + error.name + ').';
  console.error('Startup failed. ' + message);
  process.exit(1);
}
