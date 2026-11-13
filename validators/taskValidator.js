const { body, param } = require('express-validator');

const statuses = ['pending', 'in_progress', 'completed'];
const allowed = (fields) => body().custom((value) => {
  if (!value || typeof value !== 'object' || Object.keys(value).some((key) => !fields.includes(key))) {
    throw new Error(`Only these fields are allowed: ${fields.join(', ')}`);
  }
  return true;
});

const taskIdValidator = [
  param('id').isInt({ min: 1 }).withMessage('Task id must be a positive integer'),
];

const createTaskValidator = [
  allowed(['title', 'description', 'status']),
  body('title').isString().trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }).withMessage('Title must be at most 200 characters'),
  body('description').optional({ nullable: true }).isString().withMessage('Description must be a string'),
  body('status').optional().isIn(statuses).withMessage('Status must be pending, in_progress, or completed'),
];

const updateTaskValidator = [
  allowed(['title', 'description', 'status']),
  body().custom((value) => {
    if (Object.keys(value || {}).length === 0) throw new Error('At least one field is required');
    return true;
  }),
  body('title').optional().isString().trim().notEmpty().withMessage('Title cannot be empty').isLength({ max: 200 }).withMessage('Title must be at most 200 characters'),
  body('description').optional({ nullable: true }).isString().withMessage('Description must be a string'),
  body('status').optional().isIn(statuses).withMessage('Status must be pending, in_progress, or completed'),
];

module.exports = { taskIdValidator, createTaskValidator, updateTaskValidator };
