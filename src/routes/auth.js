const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config');
const { User } = require('../models');
const { authenticate } = require('../middleware/auth');
const { HttpError } = require('../utils');

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) throw new HttpError(400, 'Username and password are required');
  const user = await User.findOne({ where: { username: String(username).trim().toLowerCase() } });
  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    throw new HttpError(401, 'Invalid username or password');
  }
  if (!user.isActive) throw new HttpError(403, 'Your account is disabled. Contact your manager.');
  const token = jwt.sign({ id: user.id, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
  res.json({ token, user });
});

router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));

module.exports = router;
