import { z } from 'zod';

const bool = (def: boolean) =>
  z
    .enum(['true', 'false', '1', '0'])
    .optional()
    .transform((v) => (v === undefined ? def : v === 'true' || v === '1'));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  /** PostgreSQL. A full connection URL (Neon, Render…) takes precedence over the DB_* parts. */
  DATABASE_URL: z.string().optional().transform((v) => v || undefined),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_NAME: z.string().default('altusvera_hris'),
  DB_USER: z.string().default(''),
  DB_PASSWORD: z.string().default(''),
  /** TLS to the database: off (local only), require (encrypted, certificate verified). */
  DB_SSL: z.enum(['off', 'require']).default('require'),
  DB_POOL_MAX: z.coerce.number().int().positive().default(10),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_ISSUER: z.string().default('AltuVera.HRIS'),
  JWT_AUDIENCE: z.string().default('AltuVera.HRIS.Client'),
  JWT_EXPIRY_MINUTES: z.coerce.number().int().positive().default(480),
  AUTH_RATE_LIMIT: z.coerce.number().int().positive().default(20),
  API_RATE_LIMIT: z.coerce.number().int().positive().default(600),

  UPLOAD_DIR: z.string().default('./uploads'),
  /** Premium AI features. Off by default: HR data is sent to Anthropic only when switched on. */
  AI_ENABLED: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  AI_MODEL: z.string().default('claude-opus-5-5'),
  /** Initial administrator created by `npm run seed` when no admin account exists. */
  SEED_ADMIN_USERNAME: z.string().trim().min(3).default('admin'),
  SEED_ADMIN_EMAIL: z.string().trim().email().default('admin@altusvera.com'),
  SEED_ADMIN_PASSWORD: z.string().optional().transform((v) => v || undefined),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
  // Logger depends on env, so fail loudly on stderr before anything starts.
  process.stderr.write(`Invalid environment configuration:\n${issues}\n`);
  process.exit(1);
}
if (!parsed.data.DATABASE_URL && !parsed.data.DB_USER) {
  process.stderr.write('Invalid environment configuration:\n  Set DATABASE_URL, or DB_HOST/DB_NAME/DB_USER/DB_PASSWORD.\n');
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
  isProduction: parsed.data.NODE_ENV === 'production',
};
