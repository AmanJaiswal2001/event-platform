const { ZodError } = require('zod');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

/** Turns any thrown error into a JSON response: { message, details? } */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }

  if (err instanceof ZodError) {
    const details = {};
    err.issues.forEach((issue) => {
      const key = issue.path.join('.') || 'form';
      if (!details[key]) details[key] = issue.message;
    });
    const first = Object.values(details)[0];
    return res.status(400).json({ message: first || 'Invalid input', details });
  }

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be smaller than 5 MB' : err.message;
    return res.status(400).json({ message });
  }

  if (err.name === 'CastError') {
    return res.status(404).json({ message: 'Not found' });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {}).pop();
    return res.status(409).json({ message: `This ${field || 'value'} is already in use` });
  }

  console.error(err);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
}

module.exports = errorHandler;
