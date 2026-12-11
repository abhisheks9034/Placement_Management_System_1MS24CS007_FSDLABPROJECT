const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || null;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || {});
    message = duplicateFields.length
      ? `Duplicate value for ${duplicateFields.join(', ')}. Please use a unique value.`
      : 'Duplicate record already exists.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const fieldErrors = {};
    Object.values(err.errors).forEach((val) => {
      fieldErrors[val.path] = val.message;
    });
    errors = fieldErrors;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join('. ');
  }

  if (process.env.NODE_ENV !== 'test' && statusCode >= 500) {
    console.error('Server Error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};

module.exports = { notFound, errorHandler };
