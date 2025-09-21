const errorHandler = (err, req, res, next) => {
  console.error('Error Stack:', err.stack);

  // Default error
  let error = {
    message: err.message || 'Internal Server Error',
    status: err.status || 500
  };

  // Firebase Auth errors
  if (err.code) {
    switch (err.code) {
      case 'auth/user-not-found':
        error.message = 'User not found';
        error.status = 404;
        break;
      case 'auth/wrong-password':
        error.message = 'Invalid credentials';
        error.status = 401;
        break;
      case 'auth/email-already-in-use':
        error.message = 'Email already in use';
        error.status = 409;
        break;
      case 'auth/weak-password':
        error.message = 'Password is too weak';
        error.status = 400;
        break;
      case 'auth/invalid-email':
        error.message = 'Invalid email format';
        error.status = 400;
        break;
      case 'auth/user-disabled':
        error.message = 'User account is disabled';
        error.status = 403;
        break;
      case 'auth/too-many-requests':
        error.message = 'Too many requests. Try again later.';
        error.status = 429;
        break;
      case 'permission-denied':
        error.message = 'Permission denied';
        error.status = 403;
        break;
      case 'not-found':
        error.message = 'Resource not found';
        error.status = 404;
        break;
      case 'already-exists':
        error.message = 'Resource already exists';
        error.status = 409;
        break;
      default:
        error.message = err.message || 'Firebase operation failed';
        error.status = 500;
    }
  }

  // Validation errors
  if (err.name === 'ValidationError') {
    error.message = 'Validation failed';
    error.status = 400;
    error.details = err.details;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.message = 'Invalid token';
    error.status = 401;
  }

  if (err.name === 'TokenExpiredError') {
    error.message = 'Token expired';
    error.status = 401;
  }

  // Multer errors (file upload)
  if (err.code === 'LIMIT_FILE_SIZE') {
    error.message = 'File size too large';
    error.status = 400;
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    error.message = 'Unexpected file field';
    error.status = 400;
  }

  // Don't expose internal errors in production
  if (process.env.NODE_ENV === 'production' && error.status === 500) {
    error.message = 'Something went wrong';
  }

  res.status(error.status).json({
    status: 'error',
    message: error.message,
    ...(error.details && { details: error.details }),
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
};

module.exports = errorHandler;