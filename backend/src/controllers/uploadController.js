const ApiError = require('../utils/ApiError');
const { fileUrl } = require('../middleware/upload');

// POST /api/uploads  (multipart, field "image") -> { url }
const uploadImage = (req, res) => {
  if (!req.file) throw new ApiError(400, 'No image received');
  res.status(201).json({ url: fileUrl(req.file) });
};

module.exports = { uploadImage };
