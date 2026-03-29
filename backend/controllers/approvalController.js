const expenseModel = require('../models/expenseModel');
const approvalModel = require('../models/approvalModel');
const approvalEngine = require('../approvalEngine');
async function getPending(req, res) {
  try {
    const rows = await approvalModel.findPendingForApprover(req.user.id);
    return res.json(
      rows.map((r) => ({
        step_id: r.id,
        expense_id: r.expense_id,
        sequence: r.sequence,
        amount: r.amount,
        amount_in_base: r.amount_in_base,
        currency_code: r.currency_code,
        company_currency_code: r.company_currency_code,
        category: r.category,
        description: r.description,
        date: r.date,
        expense_status: r.expense_status,
        employee_name: r.employee_name,
        employee_email: r.employee_email,
        expense_created_at: r.expense_created_at,
        has_receipt: Boolean(r.receipt_file_path),
      }))
    );
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to load pending' });
  }
}

async function takeAction(req, res) {
  try {
    const expenseId = Number(req.params.id);
    const { action, comment } = req.body;
    if (!['approved', 'rejected'].includes(action)) {
      return res.status(400).json({ message: 'action must be approved or rejected' });
    }
    try {
      const expense = await approvalEngine.processAction(
        expenseId,
        req.user.id,
        action,
        comment ?? null
      );
      if (!expense || expense.company_id !== req.user.company_id) {
        return res.status(403).json({ message: 'Forbidden' });
      }
      return res.json({
        expense_id: expense.id,
        status: expense.status,
      });
    } catch (e) {
      if (e.statusCode) {
        return res.status(e.statusCode).json({ message: e.message });
      }
      throw e;
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Action failed' });
  }
}

async function canAccessApprovalDetail(user, expense) {
  if (user.role === 'admin' && expense.company_id === user.company_id) {
    return true;
  }
  const steps = await approvalModel.findByExpense(expense.id);
  return steps.some((s) => s.approver_id === user.id);
}

async function getDetail(req, res) {
  try {
    const expenseId = Number(req.params.id);
    const expense = await expenseModel.findById(expenseId);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    const allowed = await canAccessApprovalDetail(req.user, expense);
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const steps = await approvalModel.findByExpense(expenseId);
    const logs = await approvalModel.findLogs(expenseId);

    return res.json({
      expense: {
        id: expense.id,
        user_id: expense.user_id,
        user_name: expense.user_name,
        company_id: expense.company_id,
        amount: expense.amount,
        currency_code: expense.currency_code,
        amount_in_base: expense.amount_in_base,
        category: expense.category,
        description: expense.description,
        date: expense.date,
        receipt_text: expense.receipt_text,
        has_receipt: Boolean(expense.receipt_file_path),
        receipt_original_name: expense.receipt_original_name ?? null,
        status: expense.status,
        created_at: expense.created_at,
      },
      steps: steps.map((s) => ({
        id: s.id,
        approver_id: s.approver_id,
        approver_name: s.approver_name,
        sequence: s.sequence,
        status: s.status,
        comment: s.comment,
        acted_at: s.acted_at,
      })),
      logs: logs.map((l) => ({
        id: l.id,
        approver_id: l.approver_id,
        approver_name: l.approver_name,
        action: l.action,
        comment: l.comment,
        created_at: l.created_at,
      })),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to load detail' });
  }
}

module.exports = { getPending, takeAction, getDetail };
