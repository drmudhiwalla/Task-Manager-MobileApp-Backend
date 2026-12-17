const path = require('path');
const fs = require('fs');
const { Sequelize } = require('sequelize');
const { db } = require('./config');

let sequelize;
if (db.dialect === 'sqlite') {
  const storage = path.resolve(db.storage);
  fs.mkdirSync(path.dirname(storage), { recursive: true });
  sequelize = new Sequelize({ dialect: 'sqlite', storage, logging: false });
} else {
  sequelize = new Sequelize(db.name, db.user, db.pass, {
    dialect: db.dialect,
    host: db.host,
    port: db.port,
    logging: false,
  });
}

module.exports = sequelize;
