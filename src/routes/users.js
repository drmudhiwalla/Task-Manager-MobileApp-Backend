const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { authenticate, requireRole } = require('../middleware/auth');
const { HttpError } = require('../utils');

router.use(authenticate, requireRole('manager'));

// List staff (managers are not listed)
router.get('/', async (_req, res) => {
  res.json(await User.findAll({ where: { role: 'staff' }, order: [['name', 'ASC']] }));
});

router.post('/', async (req, res) => {
  const { name, username, password } = req.body || {};
  if (!name?.trim() || !username?.trim() || !password) throw new HttpError(400, 'Name, username and password are required');
  if (String(password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  const uname = username.trim().toLowerCase();
  if (await User.findOne({ where: { username: uname } })) throw new HttpError(409, 'Username already taken');
  const user = await User.create({
    name: name.trim(),
    username: uname,
    passwordHash: await bcrypt.hash(String(password), 10),
    role: 'staff',
  });
  res.status(201).json(user);
});

router.patch('/:id', async (req, res) => {
  const user = await User.findOne({ where: { id: req.params.id, role: 'staff' } });
  if (!user) throw new HttpError(404, 'Staff member not found');
  const { name, isActive, password } = req.body || {};
  if (name !== undefined) user.name = String(name).trim();
  if (isActive !== undefined) user.isActive = !!isActive;
  if (password) {
    if (String(password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    user.passwordHash = await bcrypt.hash(String(password), 10);
  }
  await user.save();
  res.json(user);
});

module.exports = router;
