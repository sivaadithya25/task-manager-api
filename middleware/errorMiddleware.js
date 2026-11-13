function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof SyntaxError && error.status === 400 && error.body !== undefined) {
    return res.status(400).json({ success: false, message: 'Invalid JSON request body', errors: [] });
  }

  console.error(`${req.method} ${req.originalUrl}:`, error.message);
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : 'Internal server error',
    errors: [],
  });
}

module.exports = errorMiddleware;
