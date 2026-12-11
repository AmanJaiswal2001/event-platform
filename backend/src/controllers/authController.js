const jwt = require('jsonwebtoken');
const env = require('../config/env');
const Organization = require('../models/Organization');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { fileUrl } = require('../middleware/upload');

const signToken = (org) => jwt.sign({ sub: org.id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

// POST /api/auth/signup  (multipart/form-data, optional "logo" file)
const signup = asyncHandler(async (req, res) => {
  const { name, email, phone, password, description } = req.body;

  if (await Organization.exists({ email })) {
    throw new ApiError(409, 'An account with this email already exists', { email: 'Email already registered' });
  }

  const org = await Organization.create({
    name,
    email,
    phone,
    password, // hashed by the model's pre-save hook
    description,
    logo: fileUrl(req.file),
  });

  res.status(201).json({ token: signToken(org), organization: org });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const org = await Organization.findOne({ email }).select('+password');

  // Same message for "no account" and "wrong password" so emails can't be probed
  if (!org || !(await org.comparePassword(password))) {
    throw new ApiError(401, 'Incorrect email or password');
  }
  if (!org.isActive) throw new ApiError(403, 'This account has been deactivated');

  res.json({ token: signToken(org), organization: org });
});

// GET /api/auth/me
const me = (req, res) => res.json({ organization: req.org });

module.exports = { signup, login, me };
