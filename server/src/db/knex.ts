import knexFactory, { type Knex } from 'knex';
import { env } from '../config/env.js';

export const knexConfig: Knex.Config = {
  client: 'mssql',
  connection: {
    server: env.DB_HOST,
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    ...(env.DB_INSTANCE ? {} : { port: env.DB_PORT }),
    options: {
      instanceName: env.DB_INSTANCE,
      encrypt: env.DB_ENCRYPT,
      trustServerCertificate: env.DB_TRUST_SERVER_CERTIFICATE,
      // Dates are stored as UTC wall-clock values (as written by the previous backend).
      useUTC: true,
      enableArithAbort: true,
    },
  },
  pool: { min: 0, max: env.DB_POOL_MAX },
};

export const db: Knex = knexFactory(knexConfig);

export type Db = Knex | Knex.Transaction;
