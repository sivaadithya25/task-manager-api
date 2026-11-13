const { query } = require('../config/db');

async function createTask(req, res, next) {
  try {
    const { title, description = null, status = 'pending' } = req.body;
    const result = await query(
      'INSERT INTO tasks (title, description, status, user_id) VALUES ($1, $2, $3, $4) RETURNING id, title, description, status, user_id, created_at, updated_at',
      [title, description, status, req.user.id],
    );
    return res.status(201).json({ success: true, message: 'Task created successfully', data: { task: result.rows[0] } });
  } catch (error) { return next(error); }
}

async function getTasks(req, res, next) {
  try {
    const result = await query('SELECT id, title, description, status, user_id, created_at, updated_at FROM tasks WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]);
    return res.status(200).json({ success: true, message: 'Tasks retrieved successfully', data: { tasks: result.rows } });
  } catch (error) { return next(error); }
}

async function getTask(req, res, next) {
  try {
    const result = await query('SELECT id, title, description, status, user_id, created_at, updated_at FROM tasks WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Task not found', errors: [] });
    return res.status(200).json({ success: true, message: 'Task retrieved successfully', data: { task: result.rows[0] } });
  } catch (error) { return next(error); }
}

async function updateTask(req, res, next) {
  try {
    const fields = [];
    const values = [];
    for (const field of ['title', 'description', 'status']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        fields.push(`${field} = $${values.length + 1}`);
        values.push(req.body[field]);
      }
    }
    values.push(req.params.id, req.user.id);
    const result = await query(
      `UPDATE tasks SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${values.length - 1} AND user_id = $${values.length} RETURNING id, title, description, status, user_id, created_at, updated_at`,
      values,
    );
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Task not found', errors: [] });
    return res.status(200).json({ success: true, message: 'Task updated successfully', data: { task: result.rows[0] } });
  } catch (error) { return next(error); }
}

async function deleteTask(req, res, next) {
  try {
    const result = await query('DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id', [req.params.id, req.user.id]);
    if (result.rowCount === 0) return res.status(404).json({ success: false, message: 'Task not found', errors: [] });
    return res.status(200).json({ success: true, message: 'Task deleted successfully', data: {} });
  } catch (error) { return next(error); }
}

module.exports = { createTask, getTasks, getTask, updateTask, deleteTask };
