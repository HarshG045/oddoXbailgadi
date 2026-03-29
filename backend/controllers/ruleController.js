const ruleModel = require('../models/ruleModel');
const { evaluateRuleFromData, defaultRule } = require('../approvalEngine');
const { RULE_TYPES } = require('../config/constants');

function reasonForSimulation(rule, steps, passed) {
  if (!steps.length) return 'No approval steps in scenario.';
  const r = rule || defaultRule();
  if (r.type === RULE_TYPES.SEQUENTIAL) {
    return passed
      ? 'All approvers have approved in order.'
      : 'Sequential rule requires every step to be approved.';
  }
  if (r.type === RULE_TYPES.PERCENTAGE) {
    const total = steps.length;
    const approvedCount = steps.filter((s) => s.status === 'approved').length;
    const pct = (approvedCount / total) * 100;
    return `Approved ${approvedCount}/${total} (${pct.toFixed(1)}%). Threshold ${r.threshold}%.`;
  }
  if (r.type === RULE_TYPES.SPECIFIC) {
    const step = steps.find((x) => x.approver_id === r.specific_approver_id);
    return step && step.status === 'approved'
      ? 'Required approver has approved.'
      : 'Specific approver has not approved yet.';
  }
  if (r.type === RULE_TYPES.HYBRID) {
    return passed
      ? 'Hybrid: percentage or specific condition satisfied.'
      : 'Hybrid: neither percentage nor specific condition satisfied.';
  }
  return passed ? 'Rule passed.' : 'Rule did not pass.';
}

async function getRules(req, res) {
  try {
    const rules = await ruleModel.findByCompany(req.user.company_id);
    return res.json(rules);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to load rules' });
  }
}

async function createRule(req, res) {
  try {
    const { name, type, threshold, specific_approver_id } = req.body;
    if (!type) {
      return res.status(400).json({ message: 'type is required' });
    }
    const rule = await ruleModel.create({
      company_id: req.user.company_id,
      name,
      type,
      threshold: threshold ?? null,
      specific_approver_id: specific_approver_id ?? null,
    });
    return res.status(201).json(rule);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to create rule' });
  }
}

async function updateRule(req, res) {
  try {
    const id = Number(req.params.id);
    const existing = await ruleModel.findById(id);
    if (!existing || existing.company_id !== req.user.company_id) {
      return res.status(404).json({ message: 'Rule not found' });
    }
    const updated = await ruleModel.update(id, req.body);
    return res.json(updated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to update rule' });
  }
}

async function deleteRule(req, res) {
  try {
    const id = Number(req.params.id);
    const existing = await ruleModel.findById(id);
    if (!existing || existing.company_id !== req.user.company_id) {
      return res.status(404).json({ message: 'Rule not found' });
    }
    await ruleModel.deactivate(id);
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to delete rule' });
  }
}

async function simulateRule(req, res) {
  try {
    const { type, threshold, specific_approver_id, scenario, approver_slot } = req.body;
    const { total_approvers, approved_by } = scenario || {};
    if (!type || total_approvers == null || !Array.isArray(approved_by)) {
      return res
        .status(400)
        .json({ message: 'type, scenario.total_approvers, and scenario.approved_by are required' });
    }

    const specId =
      approver_slot != null && approver_slot !== ''
        ? Number(approver_slot)
        : specific_approver_id ?? null;

    const rule = {
      type,
      threshold: threshold ?? null,
      specific_approver_id: specId,
    };

    const steps = [];
    for (let i = 1; i <= Number(total_approvers); i += 1) {
      const approver_id = i;
      const status = approved_by.includes(approver_id) ? 'approved' : 'waiting';
      steps.push({ sequence: i, approver_id, status });
    }

    const { passed } = evaluateRuleFromData(rule, steps);
    const reason = reasonForSimulation(rule, steps, passed);

    return res.json({
      would_pass: passed,
      reason,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Simulation failed' });
  }
}

module.exports = { getRules, createRule, updateRule, deleteRule, simulateRule };
