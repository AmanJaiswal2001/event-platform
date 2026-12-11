const jwt = require('jsonwebtoken');
const env = require('../config/env');
const Organization = require('../models/Organization');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/** Requires "Authorization: Bearer <token>" and puts the organization on req.org */
const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Please log in');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Session expired, please log in again');
  }

  const org = await Organization.findById(payload.sub);
  if (!org) throw new ApiError(401, 'Account not found');
  if (!org.isActive) throw new ApiError(403, 'This account has been deactivated');

  req.org = org;
  next();
});

module.exports = { requireAuth };
