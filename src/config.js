require('dotenv').config();
if (!process.env.TZ) process.env.TZ = 'Asia/Kolkata';

module.exports = {
  port: Number(process.env.PORT) || 4000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    name: process.env.DB_NAME || 'drmudhiwala_tasks',
    user: process.env.DB_USER || 'root',
    pass: process.env.DB_PASS || '',
  },
  seed: {
    name: process.env.SEED_MANAGER_NAME || 'Manager',
    username: process.env.SEED_MANAGER_USERNAME || 'manager',
    password: process.env.SEED_MANAGER_PASSWORD || 'manager123',
  },
};

