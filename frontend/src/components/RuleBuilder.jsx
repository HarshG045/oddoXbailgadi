import { useState, useEffect } from 'react';
import api from '../api/axios';
import * as ruleApi from '../api/ruleApi';

const TYPES = [
  { value: 'sequential', label: 'all approvers approve in order' },
  { value: 'percentage', label: '% of approvers approve' },
  { value: 'specific', label: 'specific approver (auto-approve)' },
  { value: 'hybrid', label: 'hybrid (% OR specific)' },
];

export default function RuleBuilder({ onSaved }) {
  const [type, setType] = useState('sequential');
  const [name, setName] = useState('Default approval rule');
  const [threshold, setThreshold] = useState(60);
  const [specificApproverId, setSpecificApproverId] = useState('');
  const [hybridPct, setHybridPct] = useState(50);
  const [hybridSpec, setHybridSpec] = useState('');
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);

  const [simOpen, setSimOpen] = useState(false);
  const [totalApprovers, setTotalApprovers] = useState(3);
  const [approvedIds, setApprovedIds] = useState('1,2');
  const [approverSlot, setApproverSlot] = useState(1);
  const [simResult, setSimResult] = useState(null);
  const [simLoading, setSimLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/api/users');
        setUsers(data);
      } catch {
        setUsers([]);
      }
    })();
  }, []);

  const buildPayload = () => {
    if (type === 'sequential') {
      return { name, type: 'sequential', threshold: null, specific_approver_id: null };
    }
    if (type === 'percentage') {
      return { name, type: 'percentage', threshold: Number(threshold), specific_approver_id: null };
    }
    if (type === 'specific') {
      return {
        name,
        type: 'specific',
        threshold: null,
        specific_approver_id: specificApproverId ? Number(specificApproverId) : null,
      };
    }
    return {
      name,
      type: 'hybrid',
      threshold: Number(hybridPct),
      specific_approver_id: hybridSpec ? Number(hybridSpec) : null,
    };
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await ruleApi.createRule(buildPayload());
      onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  const runSimulate = async () => {
    setSimLoading(true);
    setSimResult(null);
    try {
      const approved_by = approvedIds
        .split(',')
        .map((x) => parseInt(x.trim(), 10))
        .filter((n) => !Number.isNaN(n));
      const payload = {
        ...buildPayload(),
        approver_slot: approverSlot,
        scenario: {
          total_approvers: Number(totalApprovers),
          approved_by,
        },
      };
      const res = await ruleApi.simulateRule(payload);
      setSimResult(res);
    } catch (e) {
      setSimResult({ would_pass: false, reason: e.response?.data?.message || e.message });
    } finally {
      setSimLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">Rule builder</h3>
      <p className="mt-2 text-sm text-slate-600">
        Approve if{' '}
        <select
          className="rounded border border-slate-300 px-2 py-1 text-sm"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </p>

      <div className="mt-3 space-y-3">
        <div>
          <label className="text-xs font-medium text-slate-600">Rule name</label>
          <input
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {type === 'percentage' && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="100"
              className="w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
            />
            <span className="text-sm text-slate-600">% of approvers must approve</span>
          </div>
        )}

        {type === 'specific' && (
          <div>
            <label className="text-xs text-slate-600">Approver</label>
            <select
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              value={specificApproverId}
              onChange={(e) => setSpecificApproverId(e.target.value)}
            >
              <option value="">Select approver</option>
              {users
                .filter((u) => u.role === 'manager' || u.role === 'admin')
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
            </select>
          </div>
        )}

        {type === 'hybrid' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min="1"
              max="100"
              className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm"
              value={hybridPct}
              onChange={(e) => setHybridPct(e.target.value)}
            />
            <span className="text-sm text-slate-600">% approve OR</span>
            <select
              className="rounded-md border border-slate-300 px-2 py-1 text-sm"
              value={hybridSpec}
              onChange={(e) => setHybridSpec(e.target.value)}
            >
              <option value="">Specific approver</option>
              {users
                .filter((u) => u.role === 'manager' || u.role === 'admin')
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
            </select>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Rule'}
        </button>
        <button
          type="button"
          onClick={() => setSimOpen(true)}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-800 hover:bg-slate-50"
        >
          Test This Rule
        </button>
      </div>

      {simOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-4 shadow-xl">
            <h4 className="font-semibold text-slate-900">Simulate</h4>
            <div className="mt-3 space-y-2">
              <label className="text-xs text-slate-600">Total approvers</label>
              <input
                type="number"
                min="1"
                className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
                value={totalApprovers}
                onChange={(e) => setTotalApprovers(e.target.value)}
              />
              <label className="text-xs text-slate-600">
                Approved by (comma-separated ids 1…n)
              </label>
              <input
                className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
                value={approvedIds}
                onChange={(e) => setApprovedIds(e.target.value)}
              />
              <label className="text-xs text-slate-600">
                Specific approver slot (1…n) for specific/hybrid
              </label>
              <input
                type="number"
                min="1"
                className="w-full rounded border border-slate-300 px-2 py-1 text-sm"
                value={approverSlot}
                onChange={(e) => setApproverSlot(e.target.value)}
              />
            </div>
            {simResult && (
              <p
                className={`mt-3 text-sm font-medium ${
                  simResult.would_pass ? 'text-green-700' : 'text-red-700'
                }`}
              >
                {simResult.would_pass ? 'PASS ✓' : 'FAIL ✗'} — {simResult.reason}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
                onClick={() => setSimOpen(false)}
              >
                Close
              </button>
              <button
                type="button"
                disabled={simLoading}
                onClick={runSimulate}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {simLoading ? 'Running…' : 'Run'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
