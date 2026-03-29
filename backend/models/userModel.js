const pool = require('../config/db');

async function findByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function create({
  company_id,
  name,
  email,
  hashedPassword,
  role,
  manager_id,
  is_manager_approver,
}) {
  const [result] = await pool.query(
    `INSERT INTO users (company_id, name, email, password, role, manager_id, is_manager_approver)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      company_id,
      name,
      email,
      hashedPassword,
      role || 'employee',
      manager_id ?? null,
      is_manager_approver ?? false,
    ]
  );
  return findById(result.insertId);
}

async function updateRole(id, role) {
  await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  return findById(id);
}

async function updateManager(id, manager_id) {
  await pool.query('UPDATE users SET manager_id = ? WHERE id = ?', [manager_id, id]);
  return findById(id);
}

async function listByCompany(company_id) {
  const [rows] = await pool.query(
    `SELECT u.id, u.company_id, u.name, u.email, u.role, u.manager_id, u.is_manager_approver, u.created_at,
            m.name AS manager_name
     FROM users u
     LEFT JOIN users m ON m.id = u.manager_id
     WHERE u.company_id = ?
     ORDER BY u.name ASC`,
    [company_id]
  );
  return rows;
}

async function listApproversByCompany(company_id) {
  const [rows] = await pool.query(
    `SELECT id, name, email, role, manager_id, is_manager_approver
     FROM users
     WHERE company_id = ? AND role IN ('admin', 'manager')
     ORDER BY id ASC`,
    [company_id]
  );
  return rows;
}

module.exports = {
  findByEmail,
  findById,
  create,
  updateRole,
  updateManager,
  listByCompany,
  listApproversByCompany,
};
