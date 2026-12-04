require('dotenv').config();

const required = ['JWT_SECRET'];
if (!process.env.DATABASE_URL) {
  required.push('DB_USER', 'DB_HOST', 'DB_NAME', 'DB_PASSWORD', 'DB_PORT');
}
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const { checkDatabaseConnection, pool } = require('./config/db');
const errorMiddleware = require('./middleware/errorMiddleware');

const app = express();
const configuredOrigins = [process.env.CLIENT_URL, process.env.CORS_ORIGIN]
  .filter(Boolean)
  .flatMap((origins) => origins.split(','))
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  ...configuredOrigins,
  ...(process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:3000', 'http://localhost:5173']),
]);

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
}));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', async (req, res, next) => {
  try {
    await checkDatabaseConnection();
    return res.status(200).json({ success: true, message: 'Service is healthy', data: { database: 'connected' } });
  } catch (error) {
    return res.status(503).json({ success: false, message: 'Database is unavailable', errors: [] });
  }
});
app.get('/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    return res.status(200).json({
      success: true,
      message: 'PostgreSQL Connected Successfully!',
      time: result.rows[0].now,
    });
  } catch (error) {
    return res.status(503).json({ success: false, message: 'PostgreSQL Connection Failed' });
  }
});
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found', errors: [] }));
app.use(errorMiddleware);

async function start() {
  try {
    await checkDatabaseConnection();
    const port = Number(process.env.PORT || 5000);
    const server = app.listen(port, () => console.log(`Task Manager API listening on port ${port}`));
    const shutdown = async () => { server.close(() => pool.end().then(() => process.exit(0))); };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Unable to connect to PostgreSQL');
    await pool.end();
    process.exit(1);
  }
}

if (require.main === module) start();
module.exports = app;
