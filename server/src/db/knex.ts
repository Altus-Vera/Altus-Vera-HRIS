import knexFactory, { type Knex } from 'knex';
import { env } from '../config/env.js';
import { configurePgTypes } from './pgTypes.js';

configurePgTypes();

/** Encrypted connections verify the server certificate; plain connections are for a local database only. */
const ssl = env.DB_SSL === 'require' ? { rejectUnauthorized: true } : false;

export const knexConfig: Knex.Config = {
  client: 'pg',
  connection: env.DATABASE_URL
    ? { connectionString: env.DATABASE_URL, ssl }
    : { host: env.DB_HOST, port: env.DB_PORT, database: env.DB_NAME, user: env.DB_USER, password: env.DB_PASSWORD, ssl },
  pool: { min: 0, max: env.DB_POOL_MAX },
  // Statements that hang must not hold a connection for ever.
  acquireConnectionTimeout: 30_000,
};

export const db: Knex = knexFactory(knexConfig);

export type Db = Knex | Knex.Transaction;
