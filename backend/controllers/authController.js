const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const pool = require('../config/db');
const { ROLES } = require('../config/constants');

async function userWithCompanyCurrency(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.company_id, c.currency_code AS company_currency_code
     FROM users u
     JOIN companies c ON c.id = u.company_id
     WHERE u.id = ?`,
    [userId]
  );
  return rows[0] || null;
}

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      company_id: user.company_id,
      name: user.name,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    company_id: u.company_id,
    company_currency_code: u.company_currency_code,
  };
}

async function signup(req, res) {
  try {
    const companyName = req.body.companyName || req.body.company_name;
    const { country, currency_code, name, email, password } = req.body;
    if (!companyName || !name || !email || !password) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const existing = await userModel.findByEmail(email);
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [cRes] = await conn.query(
        `INSERT INTO companies (name, country, currency_code) VALUES (?, ?, ?)`,
        [companyName, country || null, currency_code || 'INR']
      );
      const companyId = cRes.insertId;
      const [uRes] = await conn.query(
        `INSERT INTO users (company_id, name, email, password, role, manager_id, is_manager_approver)
         VALUES (?, ?, ?, ?, ?, NULL, FALSE)`,
        [companyId, name, email, hashedPassword, ROLES.ADMIN]
      );
      await conn.commit();
      const user = await userWithCompanyCurrency(uRes.insertId);
      const token = signToken(user);
      return res.status(201).json({
        token,
        user: publicUser(user),
      });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Signup failed' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }
    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const full = await userWithCompanyCurrency(user.id);
    const token = signToken(user);
    return res.json({
      token,
      user: publicUser(full || user),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Login failed' });
  }
}

async function getMe(req, res) {
  try {
    const user = await userWithCompanyCurrency(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json(publicUser(user));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to load profile' });
  }
}

module.exports = { signup, login, getMe };
