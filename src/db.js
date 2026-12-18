const { Sequelize } = require('sequelize');
const { db } = require('./config');

const sequelize = new Sequelize(db.name, db.user, db.pass, {
  dialect: 'mysql',
  host: db.host,
  port: db.port,
  logging: false,
  timezone: '+05:30',
});

module.exports = sequelize;
