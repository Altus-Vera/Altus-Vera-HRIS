import fs from 'node:fs';

// Tests run against the database configured in .env (or the environment). Logs are silenced.
if (fs.existsSync('.env')) process.loadEnvFile('.env');
process.env.LOG_LEVEL = 'silent';
process.env.NODE_ENV = 'test';
