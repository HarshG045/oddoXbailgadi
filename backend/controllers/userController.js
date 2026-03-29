const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    company_id: u.company_id,
    name: u.name,
    email: u.email,
    role: u.role,
    manager_id: u.manager_id,
    manager_name: u.manager_name,
    is_manager_approver: u.is_manager_approver,
    created_at: u.created_at,
  };
}

async function createUser(req, res) {
  try {
    const { name, email, password, role, manager_id, is_manager_approver } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'name, email, password, and role are required' });
    }
    const existing = await userModel.findByEmail(email);
    if (existing) {
      return res.status(400).json({ message: 'Email already in use' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await userModel.create({
      company_id: req.user.company_id,
      name,
      email,
      hashedPassword,
      role,
      manager_id: manager_id ?? null,
      is_manager_approver: !!is_manager_approver,
    });
    const row = await userModel.findById(user.id);
    const list = await userModel.listByCompany(req.user.company_id);
    const enriched = list.find((x) => x.id === user.id) || row;
    return res.status(201).json(publicUser(enriched));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to create user' });
  }
}

async function listUsers(req, res) {
  try {
    const rows = await userModel.listByCompany(req.user.company_id);
    return res.json(rows.map(publicUser));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to list users' });
  }
}

async function updateRole(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!role) {
      return res.status(400).json({ message: 'role is required' });
    }
    const target = await userModel.findById(Number(id));
    if (!target || target.company_id !== req.user.company_id) {
      return res.status(404).json({ message: 'User not found' });
    }
    const updated = await userModel.updateRole(Number(id), role);
    const list = await userModel.listByCompany(req.user.company_id);
    const enriched = list.find((x) => x.id === updated.id) || updated;
    return res.json(publicUser(enriched));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to update role' });
  }
}

async function updateManager(req, res) {
  try {
    const { id } = req.params;
    const { manager_id } = req.body;
    const target = await userModel.findById(Number(id));
    if (!target || target.company_id !== req.user.company_id) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (manager_id != null) {
      const mgr = await userModel.findById(Number(manager_id));
      if (!mgr || mgr.company_id !== req.user.company_id) {
        return res.status(400).json({ message: 'Invalid manager' });
      }
    }
    const updated = await userModel.updateManager(Number(id), manager_id ?? null);
    const list = await userModel.listByCompany(req.user.company_id);
    const enriched = list.find((x) => x.id === updated.id) || updated;
    return res.json(publicUser(enriched));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to update manager' });
  }
}

module.exports = { createUser, listUsers, updateRole, updateManager };
