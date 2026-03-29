const pool = require('../config/db');

async function createSteps(steps) {
  if (!steps.length) return [];
  const values = steps.map(() => '(?, ?, ?, ?)').join(', ');
  const flat = [];
  for (const s of steps) {
    flat.push(s.expense_id, s.approver_id, s.sequence, s.status || 'waiting');
  }
  await pool.query(
    `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES ${values}`,
    flat
  );
  return findByExpense(steps[0].expense_id);
}

async function findByExpense(expense_id) {
  const [rows] = await pool.query(
    `SELECT s.*, u.name AS approver_name, u.email AS approver_email
     FROM approval_steps s
     JOIN users u ON u.id = s.approver_id
     WHERE s.expense_id = ?
     ORDER BY s.sequence ASC`,
    [expense_id]
  );
  return rows;
}

async function findCurrentStep(expense_id) {
  const [rows] = await pool.query(
    `SELECT s.*, u.name AS approver_name
     FROM approval_steps s
     JOIN users u ON u.id = s.approver_id
     WHERE s.expense_id = ? AND s.status = 'waiting'
     ORDER BY s.sequence ASC
     LIMIT 1`,
    [expense_id]
  );
  return rows[0] || null;
}

async function updateStep(id, { status, comment, acted_at }) {
  await pool.query(
    `UPDATE approval_steps SET status = ?, comment = ?, acted_at = ? WHERE id = ?`,
    [status, comment ?? null, acted_at, id]
  );
  const [rows] = await pool.query('SELECT * FROM approval_steps WHERE id = ?', [id]);
  return rows[0] || null;
}

async function logAction({ expense_id, approver_id, action, comment }) {
  const [result] = await pool.query(
    `INSERT INTO approval_logs (expense_id, approver_id, action, comment) VALUES (?, ?, ?, ?)`,
    [expense_id, approver_id, action, comment ?? null]
  );
  const [rows] = await pool.query('SELECT * FROM approval_logs WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function findLogs(expense_id) {
  const [rows] = await pool.query(
    `SELECT l.*, u.name AS approver_name
     FROM approval_logs l
     JOIN users u ON u.id = l.approver_id
     WHERE l.expense_id = ?
     ORDER BY l.created_at ASC`,
    [expense_id]
  );
  return rows;
}

async function findPendingForApprover(approver_id) {
  const [rows] = await pool.query(
    `SELECT s.*, e.amount, e.amount_in_base, e.currency_code, e.category, e.description, e.date, e.status AS expense_status,
            e.receipt_file_path,
            e.user_id, e.company_id, e.created_at AS expense_created_at,
            u.name AS employee_name, u.email AS employee_email,
            c.currency_code AS company_currency_code
     FROM approval_steps s
     JOIN expenses e ON e.id = s.expense_id
     JOIN users u ON u.id = e.user_id
     JOIN companies c ON c.id = e.company_id
     WHERE s.approver_id = ? AND s.status = 'waiting'
     ORDER BY e.created_at ASC`,
    [approver_id]
  );
  return rows;
}

module.exports = {
  createSteps,
  findByExpense,
  findCurrentStep,
  updateStep,
  logAction,
  findLogs,
  findPendingForApprover,
};
