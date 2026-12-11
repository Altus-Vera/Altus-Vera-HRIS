import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from '../lib/logger.js';
import { db } from './knex.js';

/** Applies pending schema migrations (`npm run migrate`, or `npm run migrate -- down` to roll back the last batch). */
const directory = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');
const config = { directory, loadExtensions: ['.js', '.ts'], tableName: 'knex_migrations' };

try {
  if (process.argv[2] === 'down') {
    const [batch, files] = await db.migrate.rollback(config);
    logger.info({ batch, files }, 'Rolled back migrations');
  } else {
    const [batch, files] = await db.migrate.latest(config);
    logger.info({ batch, files }, files.length ? 'Applied migrations' : 'Schema is up to date');
  }
} catch (err) {
  logger.error({ err }, 'Migration failed');
  process.exitCode = 1;
} finally {
  await db.destroy();
}
