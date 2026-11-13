const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');

const publicUser = ({ id, name, email, created_at: createdAt }) => ({ id, name, email, createdAt });

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 12);
    const result = await query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
      [name, email, hashedPassword],
    );
    return res.status(201).json({ success: true, message: 'User registered successfully', data: { user: publicUser(result.rows[0]) } });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'Email address is already registered', errors: [] });
    }
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const result = await query('SELECT id, name, email, password, created_at FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password', errors: [] });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
    return res.status(200).json({ success: true, message: 'Login successful', data: { token, user: publicUser(user) } });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login };
