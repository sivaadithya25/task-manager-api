function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof SyntaxError && error.status === 400 && error.body !== undefined) {
    return res.status(400).json({ success: false, message: 'Invalid JSON request body', errors: [] });
  }

  console.error(`${req.method} ${req.path}: request failed`);
  const statusCode = Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 500
    ? error.statusCode
    : 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode < 500 ? error.message : 'Internal server error',
    errors: [],
  });
}

module.exports = errorMiddleware;
