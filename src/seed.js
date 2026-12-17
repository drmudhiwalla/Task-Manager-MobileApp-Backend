const bcrypt = require('bcryptjs');
const { User } = require('./models');
const { seed } = require('./config');

// Creates the first manager account if none exists
module.exports = async function ensureManager() {
  if (await User.findOne({ where: { role: 'manager' } })) return;
  await User.create({
    name: seed.name,
    username: seed.username.toLowerCase(),
    passwordHash: await bcrypt.hash(seed.password, 10),
    role: 'manager',
  });
  console.log(`Created manager account "${seed.username}" (password from SEED_MANAGER_PASSWORD, default manager123). Change it!`);
};
