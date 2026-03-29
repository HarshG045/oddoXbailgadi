const pool = require('../config/db');

async function findByCompany(company_id) {
  const [rows] = await pool.query(
    `SELECT r.*, u.name AS specific_approver_name
     FROM rules r
     LEFT JOIN users u ON u.id = r.specific_approver_id
     WHERE r.company_id = ? AND r.is_active = TRUE
     ORDER BY r.created_at DESC`,
    [company_id]
  );
  return rows;
}

async function findActiveOne(company_id) {
  const [rows] = await pool.query(
    `SELECT * FROM rules WHERE company_id = ? AND is_active = TRUE ORDER BY id DESC LIMIT 1`,
    [company_id]
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query('SELECT * FROM rules WHERE id = ?', [id]);
  return rows[0] || null;
}

async function create({ company_id, name, type, threshold, specific_approver_id }) {
  const [result] = await pool.query(
    `INSERT INTO rules (company_id, name, type, threshold, specific_approver_id, is_active)
     VALUES (?, ?, ?, ?, ?, TRUE)`,
    [company_id, name ?? null, type, threshold ?? null, specific_approver_id ?? null]
  );
  return findById(result.insertId);
}

async function update(id, data) {
  const fields = [];
  const vals = [];
  if (data.name !== undefined) {
    fields.push('name = ?');
    vals.push(data.name);
  }
  if (data.type !== undefined) {
    fields.push('type = ?');
    vals.push(data.type);
  }
  if (data.threshold !== undefined) {
    fields.push('threshold = ?');
    vals.push(data.threshold);
  }
  if (data.specific_approver_id !== undefined) {
    fields.push('specific_approver_id = ?');
    vals.push(data.specific_approver_id);
  }
  if (!fields.length) return findById(id);
  vals.push(id);
  await pool.query(`UPDATE rules SET ${fields.join(', ')} WHERE id = ?`, vals);
  return findById(id);
}

async function deactivate(id) {
  await pool.query('UPDATE rules SET is_active = FALSE WHERE id = ?', [id]);
  return findById(id);
}

module.exports = {
  findByCompany,
  findActiveOne,
  findById,
  create,
  update,
  deactivate,
};
