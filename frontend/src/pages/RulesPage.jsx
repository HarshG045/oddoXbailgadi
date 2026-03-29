import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import * as ruleApi from '../api/ruleApi';
import RuleBuilder from '../components/RuleBuilder';

export default function RulesPage() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await ruleApi.getRules();
      setRules(data);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load rules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    try {
      await ruleApi.deleteRule(id);
      toast.success('Rule deactivated');
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Approval rules</h1>
      <div className="mt-6">
        <RuleBuilder onSaved={load} />
      </div>
      <div className="mt-10">
        <h2 className="text-lg font-semibold text-slate-800">Active rules</h2>
        {loading ? (
          <p className="mt-2 text-slate-600">Loading…</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {rules.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4"
              >
                <div>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-800">
                    {r.type}
                  </span>
                  <p className="mt-1 font-medium text-slate-900">{r.name || 'Rule'}</p>
                  <p className="text-xs text-slate-600">
                    {r.type === 'percentage' && r.threshold != null && `${r.threshold}% threshold`}
                    {r.type === 'specific' && r.specific_approver_name && (
                      <>Approver: {r.specific_approver_name}</>
                    )}
                    {r.type === 'hybrid' && (
                      <>
                        {r.threshold}% or {r.specific_approver_name || 'specific approver'}
                      </>
                    )}
                    {r.type === 'sequential' && 'All approvers in order'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => remove(r.id)}
                    className="rounded-md border border-red-200 px-3 py-1.5 text-xs text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
            {!rules.length && (
              <li className="text-sm text-slate-600">No active rules yet.</li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
