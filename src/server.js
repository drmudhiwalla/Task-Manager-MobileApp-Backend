const { port } = require('./config');
const { sequelize } = require('./models');
const ensureManager = require('./seed');
const app = require('./app');

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // creates tables if missing
    await ensureManager();
    app.listen(port, '0.0.0.0', () => console.log(`API running on http://0.0.0.0:${port}`));
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
})();
