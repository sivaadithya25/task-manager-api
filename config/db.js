const { Pool } = require('pg');

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
const required = hasDatabaseUrl ? [] : ['DB_USER', 'DB_HOST', 'DB_NAME', 'DB_PASSWORD', 'DB_PORT'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(`Missing database environment variables: ${missing.join(', ')}`);
}

const pool = new Pool({
  ...(hasDatabaseUrl
    ? { connectionString: process.env.DATABASE_URL }
    : {
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_NAME,
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT),
      }),
  max: Number(process.env.DB_POOL_MAX || 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

pool.on('error', () => {
  console.error('Unexpected PostgreSQL pool error');
});

const query = (text, params) => pool.query(text, params);

const checkDatabaseConnection = () => pool.query('SELECT 1');

module.exports = { pool, query, checkDatabaseConnection };
