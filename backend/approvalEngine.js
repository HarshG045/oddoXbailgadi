const userModel = require('./models/userModel');
const expenseModel = require('./models/expenseModel');
const approvalModel = require('./models/approvalModel');
const ruleModel = require('./models/ruleModel');
const { STATUSES } = require('./config/constants');
const { RULE_TYPES } = require('./config/constants');

function defaultRule() {
  return { type: RULE_TYPES.SEQUENTIAL, threshold: null, specific_approver_id: null };
}

function evaluateRuleFromData(rule, stepsOrdered) {
  const steps = [...stepsOrdered].sort((a, b) => a.sequence - b.sequence);
  const total = steps.length;
  if (total === 0) {
    return { passed: false };
  }

  const r = rule || defaultRule();

  if (r.type === RULE_TYPES.SEQUENTIAL) {
    const allApproved = steps.every((s) => s.status === 'approved');
    return { passed: allApproved };
  }

  if (r.type === RULE_TYPES.PERCENTAGE) {
    const threshold = Number(r.threshold) || 0;
    const approvedCount = steps.filter((s) => s.status === 'approved').length;
    const pct = (approvedCount / total) * 100;
    return { passed: pct >= threshold };
  }

  if (r.type === RULE_TYPES.SPECIFIC) {
    const sid = r.specific_approver_id;
    if (!sid) return { passed: false };
    const step = steps.find((s) => s.approver_id === sid);
    return { passed: !!(step && step.status === 'approved') };
  }

  if (r.type === RULE_TYPES.HYBRID) {
    const pctRule = { ...r, type: RULE_TYPES.PERCENTAGE };
    const specRule = { ...r, type: RULE_TYPES.SPECIFIC };
    const p1 = evaluateRuleFromData(pctRule, steps).passed;
    const p2 = evaluateRuleFromData(specRule, steps).passed;
    return { passed: p1 || p2 };
  }

  return { passed: false };
}

async function evaluateRule(expense_id, company_id) {
  const rule = (await ruleModel.findActiveOne(company_id)) || defaultRule();
  const steps = await approvalModel.findByExpense(expense_id);
  const slim = steps.map((s) => ({
    sequence: s.sequence,
    approver_id: s.approver_id,
    status: s.status,
  }));
  return evaluateRuleFromData(rule, slim);
}

async function initApprovalFlow(expense_id, company_id, submitter) {
  const submitterRow =
    typeof submitter === 'object' && submitter.id
      ? await userModel.findById(submitter.id)
      : await userModel.findById(submitter);

  let approvers = await userModel.listApproversByCompany(company_id);
  const seen = new Set();
  approvers = approvers.filter((a) => {
    if (seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  });

  let ordered = [];

  if (
    submitterRow &&
    submitterRow.manager_id &&
    submitterRow.is_manager_approver
  ) {
    const manager = await userModel.findById(submitterRow.manager_id);
    if (
      manager &&
      manager.company_id === company_id &&
      (manager.role === 'admin' || manager.role === 'manager')
    ) {
      ordered.push(manager);
      for (const a of approvers) {
        if (a.id !== manager.id) ordered.push(a);
      }
    } else {
      ordered = approvers;
    }
  } else {
    ordered = approvers;
  }

  if (!ordered.length) {
    await expenseModel.updateStatus(expense_id, STATUSES.APPROVED);
    return;
  }

  const steps = ordered.map((a, idx) => ({
    expense_id,
    approver_id: a.id,
    sequence: idx + 1,
    status: 'waiting',
  }));

  await approvalModel.createSteps(steps);
}

async function processAction(expense_id, approver_id, action, comment) {
  const expense = await expenseModel.findById(expense_id);
  if (!expense) {
    const err = new Error('Expense not found');
    err.statusCode = 404;
    throw err;
  }

  const step = await approvalModel.findCurrentStep(expense_id);
  if (!step) {
    const err = new Error('No pending approval step');
    err.statusCode = 400;
    throw err;
  }

  if (step.approver_id !== approver_id) {
    const err = new Error('You are not the current approver for this expense');
    err.statusCode = 403;
    throw err;
  }

  const now = new Date();
  if (action === 'rejected') {
    await approvalModel.updateStep(step.id, {
      status: 'rejected',
      comment,
      acted_at: now,
    });
    await approvalModel.logAction({
      expense_id,
      approver_id,
      action: 'rejected',
      comment,
    });
    await expenseModel.updateStatus(expense_id, STATUSES.REJECTED);
    return expenseModel.findById(expense_id);
  }

  if (action === 'approved') {
    await approvalModel.updateStep(step.id, {
      status: 'approved',
      comment,
      acted_at: now,
    });
    await approvalModel.logAction({
      expense_id,
      approver_id,
      action: 'approved',
      comment,
    });

    const { passed } = await evaluateRule(expense_id, expense.company_id);
    if (passed) {
      await expenseModel.updateStatus(expense_id, STATUSES.APPROVED);
    }
    return expenseModel.findById(expense_id);
  }

  const err = new Error('Invalid action');
  err.statusCode = 400;
  throw err;
}

module.exports = {
  initApprovalFlow,
  processAction,
  evaluateRule,
  evaluateRuleFromData,
  defaultRule,
};
