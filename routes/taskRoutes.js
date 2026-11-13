const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validationMiddleware');
const { createTask, getTasks, getTask, updateTask, deleteTask } = require('../controllers/taskController');
const { taskIdValidator, createTaskValidator, updateTaskValidator } = require('../validators/taskValidator');

const router = express.Router();
router.use(authenticateToken);
router.post('/', createTaskValidator, validateRequest, createTask);
router.get('/', getTasks);
router.get('/:id', taskIdValidator, validateRequest, getTask);
router.put('/:id', taskIdValidator, updateTaskValidator, validateRequest, updateTask);
router.delete('/:id', taskIdValidator, validateRequest, deleteTask);

module.exports = router;
