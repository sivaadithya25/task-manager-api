const { body } = require('express-validator');

const allowed = (fields) => body().custom((value) => {
  if (!value || typeof value !== 'object' || Object.keys(value).some((key) => !fields.includes(key))) {
    throw new Error(`Only these fields are allowed: ${fields.join(', ')}`);
  }
  return true;
});

const registerValidator = [
  allowed(['name', 'email', 'password']),
  body('name').isString().trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }).withMessage('Name must be at most 100 characters'),
  body('email').isEmail().normalizeEmail().withMessage('A valid email is required').isLength({ max: 150 }).withMessage('Email must be at most 150 characters'),
  body('password').isString().isLength({ min: 8 }).withMessage('Password must contain at least 8 characters'),
];

const loginValidator = [
  allowed(['email', 'password']),
  body('email').isEmail().normalizeEmail().withMessage('A valid email is required'),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

module.exports = { registerValidator, loginValidator };
