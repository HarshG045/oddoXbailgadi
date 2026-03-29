const pool = require('../config/db');

async function create({
  user_id,
  company_id,
  amount,
  currency_code,
  amount_in_base,
  category,
  description,
  date,
  receipt_text,
  receipt_file_path,
  receipt_original_name,
}) {
  const [result] = await pool.query(
    `INSERT INTO expenses (user_id, company_id, amount, currency_code, amount_in_base, category, description, date, receipt_text, receipt_file_path, receipt_original_name, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      user_id,
      company_id,
      amount,
      currency_code,
      amount_in_base,
      category,
      description ?? null,
      date,
      receipt_text ?? null,
      receipt_file_path ?? null,
      receipt_original_name ?? null,
    ]
  );
  return findById(result.insertId);
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT e.*, u.name AS user_name, u.email AS user_email,
            c.currency_code AS company_currency_code
     FROM expenses e
     JOIN users u ON u.id = e.user_id
     JOIN companies c ON c.id = e.company_id
     WHERE e.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function findByUser(user_id) {
  const [rows] = await pool.query(
    `SELECT e.*,
            comp.currency_code AS company_currency_code,
            cs.id AS current_step_id,
            cs.approver_id AS current_approver_id,
            cs.sequence AS current_sequence,
            cs.status AS current_step_status,
            a.name AS current_approver_name
     FROM expenses e
     JOIN companies comp ON comp.id = e.company_id
     LEFT JOIN approval_steps cs ON cs.id = (
       SELECT s.id FROM approval_steps s
       WHERE s.expense_id = e.id AND s.status = 'waiting'
       ORDER BY s.sequence ASC LIMIT 1
     )
     LEFT JOIN users a ON a.id = cs.approver_id
     WHERE e.user_id = ?
     ORDER BY e.date DESC, e.created_at DESC`,
    [user_id]
  );
  return rows;
}

async function findByCompany(company_id) {
  const [rows] = await pool.query(
    `SELECT e.*, u.name AS user_name
     FROM expenses e
     JOIN users u ON u.id = e.user_id
     WHERE e.company_id = ?
     ORDER BY e.created_at DESC`,
    [company_id]
  );
  return rows;
}

async function updateStatus(id, status) {
  await pool.query('UPDATE expenses SET status = ? WHERE id = ?', [status, id]);
  return findById(id);
}

module.exports = {
  create,
  findById,
  findByUser,
  findByCompany,
  updateStatus,
};
