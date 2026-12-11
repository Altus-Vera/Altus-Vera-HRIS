import { createApp } from './app.js';
import { env } from './config/env.js';
import { db } from './db/knex.js';
import { logger } from './lib/logger.js';

const app = createApp();

await db.raw('SELECT 1');
const server = app.listen(env.PORT, () => {
  logger.info(`HRIS API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

const shutdown = (signal: string) => {
  logger.info(`${signal} received, shutting down`);
  server.close(() => {
    void db.destroy().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => logger.error({ err }, 'Unhandled promise rejection'));
