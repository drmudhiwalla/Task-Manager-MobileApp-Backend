const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { User } = require('../models');
const { HttpError } = require('../utils');

const authenticate = async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new HttpError(401, 'Not authenticated');
  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
  const user = await User.findByPk(payload.id);
  if (!user || !user.isActive) throw new HttpError(401, 'Account disabled or not found');
  req.user = user;
  next();
};

const requireRole = (role) => (req, _res, next) => {
  if (req.user.role !== role) throw new HttpError(403, `${role} access only`);
  next();
};

module.exports = { authenticate, requireRole };
