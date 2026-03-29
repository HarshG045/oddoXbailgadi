const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const expenseModel = require('../models/expenseModel');
const approvalModel = require('../models/approvalModel');
const approvalEngine = require('../approvalEngine');
const { fetchConversion } = require('./currencyController');
const { relativePathFromFile, UPLOAD_ROOT } = require('../middleware/expenseUpload');

const CATEGORIES = ['travel', 'food', 'accommodation', 'equipment', 'other'];

function sanitizeExpense(e) {
  if (!e) return null;
  const hasReceipt = Boolean(e.receipt_file_path);
  const { receipt_file_path: _path, ...rest } = e;
  return {
    ...rest,
    has_receipt: hasReceipt,
    receipt_original_name: e.receipt_original_name ?? null,
  };
}

async function canViewReceiptFile(user, expense) {
  if (!expense || user.company_id !== expense.company_id) return false;
  if (user.role === 'admin') return true;
  if (expense.user_id === user.id) return true;
  const steps = await approvalModel.findByExpense(expense.id);
  return steps.some((s) => s.approver_id === user.id);
}

async function submitExpense(req, res) {
  try {
    const body = req.body || {};
    const {
      amount,
      currency_code,
      category,
      description,
      date,
      receipt_text,
    } = body;

    if (amount == null || !currency_code || !category || !date) {
      return res
        .status(400)
        .json({ message: 'amount, currency_code, category, and date are required' });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Invalid category' });
    }

    const numAmount = Number(amount);
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }

    const [companies] = await pool.query(
      'SELECT currency_code FROM companies WHERE id = ?',
      [req.user.company_id]
    );
    const baseCurrency = companies[0]?.currency_code || 'INR';

    const { converted } = await fetchConversion(numAmount, currency_code, baseCurrency);

    let receipt_file_path = null;
    let receipt_original_name = null;
    if (req.file) {
      receipt_file_path = relativePathFromFile(req, req.file);
      receipt_original_name = req.file.originalname || null;
    }

    const expense = await expenseModel.create({
      user_id: req.user.id,
      company_id: req.user.company_id,
      amount: numAmount,
      currency_code,
      amount_in_base: converted,
      category,
      description: description ?? '',
      date,
      receipt_text: receipt_text ?? null,
      receipt_file_path,
      receipt_original_name,
    });

    await approvalEngine.initApprovalFlow(expense.id, req.user.company_id, req.user);

    const full = await expenseModel.findById(expense.id);
    return res.status(201).json(sanitizeExpense(full));
  } catch (err) {
    if (req.file?.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (_) {}
    }
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to submit expense' });
  }
}

async function getReceipt(req, res) {
  try {
    const id = Number(req.params.id);
    const expense = await expenseModel.findById(id);
    if (!expense || !expense.receipt_file_path) {
      return res.status(404).json({ message: 'Receipt not found' });
    }
    const allowed = await canViewReceiptFile(req.user, expense);
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const abs = path.join(UPLOAD_ROOT, expense.receipt_file_path);
    if (!fs.existsSync(abs)) {
      return res.status(404).json({ message: 'File missing on server' });
    }
    const ext = path.extname(abs).toLowerCase();
    const mime =
      ext === '.pdf'
        ? 'application/pdf'
        : ext === '.png'
          ? 'image/png'
          : ext === '.webp'
            ? 'image/webp'
            : ext === '.gif'
              ? 'image/gif'
              : 'image/jpeg';
    res.setHeader('Content-Type', mime);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${(expense.receipt_original_name || 'receipt').replace(/"/g, '')}"`
    );
    return res.sendFile(path.resolve(abs));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to load receipt' });
  }
}

async function getMyExpenses(req, res) {
  try {
    const rows = await expenseModel.findByUser(req.user.id);
    return res.json(rows.map(sanitizeExpense));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to load expenses' });
  }
}

async function getExpenseById(req, res) {
  try {
    const id = Number(req.params.id);
    const expense = await expenseModel.findById(id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    if (expense.company_id !== req.user.company_id) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (req.user.role === 'employee' && expense.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const steps = await approvalModel.findByExpense(id);
    const logs = await approvalModel.findLogs(id);
    return res.json({
      expense: sanitizeExpense(expense),
      steps: steps.map((s) => ({
        id: s.id,
        expense_id: s.expense_id,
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
    return res.status(500).json({ message: err.message || 'Failed to load expense' });
  }
}

module.exports = { submitExpense, getMyExpenses, getExpenseById, getReceipt };
