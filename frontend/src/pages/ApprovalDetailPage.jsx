import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import * as approvalApi from '../api/approvalApi';
import ApprovalStepper from '../components/ApprovalStepper';
import ReceiptAttachment from '../components/ReceiptAttachment';
import { useAuthStore } from '../store/authStore';

export default function ApprovalDetailPage() {
  const { id } = useParams();
  const user = useAuthStore((s) => s.user);
  const [data, setData] = useState(null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const d = await approvalApi.getDetail(id);
      setData(d);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded bg-slate-200" />
          <div className="h-40 rounded-lg bg-slate-100" />
          <div className="h-32 rounded-lg bg-slate-100" />
        </div>
      </div>
    );
  }

  const { expense, steps, logs } = data;

  const copyExpenseId = async () => {
    try {
      await navigator.clipboard.writeText(String(expense.id));
      toast.success('Expense ID copied');
    } catch {
      toast.error('Could not copy');
    }
  };

  const current = steps
    .filter((s) => s.status === 'waiting')
    .sort((a, b) => a.sequence - b.sequence)[0];
  const isMyTurn = current && current.approver_id === user?.id;

  const onAction = async (action) => {
    setActing(true);
    try {
      await approvalApi.takeAction(id, action, comment);
      toast.success(action === 'approved' ? 'Approved' : 'Rejected');
      setComment('');
      await load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Action failed');
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold text-slate-900">Expense review</h1>
          <button
            type="button"
            onClick={copyExpenseId}
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100"
          >
            Copy expense ID
          </button>
        </div>
        <div className="mt-4 grid gap-2 text-sm text-slate-700">
          <p>
            <span className="font-medium">Employee:</span> {expense.user_name}
          </p>
          <p>
            <span className="font-medium">Amount:</span> {expense.amount} {expense.currency_code}{' '}
            (base {expense.amount_in_base})
          </p>
          <p className="capitalize">
            <span className="font-medium">Category:</span> {expense.category}
          </p>
          <p>
            <span className="font-medium">Date:</span> {expense.date?.slice?.(0, 10)}
          </p>
          <p>
            <span className="font-medium">Description:</span> {expense.description}
          </p>
          <p>
            <span className="font-medium">Proof file:</span>{' '}
            {expense.has_receipt ? (
              <span className="text-emerald-800">Yes</span>
            ) : (
              <span className="text-slate-500">Not uploaded</span>
            )}
          </p>
          <p>
            <span className="font-medium">Status:</span> {expense.status}
          </p>
        </div>
        {expense.has_receipt && (
          <ReceiptAttachment expenseId={expense.id} title="Submitted receipt / proof" />
        )}
      </div>

      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-800">Approval chain</h2>
        <ApprovalStepper steps={steps} />
      </div>

      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-800">Audit log</h2>
        <ul className="mt-2 space-y-2 text-sm text-slate-700">
          {logs.map((l) => (
            <li key={l.id} className="border-b border-slate-100 pb-2 last:border-0">
              <span className="font-medium">{l.approver_name}</span>{' '}
              <span className="text-slate-600">{l.action}</span> —{' '}
              {new Date(l.created_at).toLocaleString()}
              {l.comment && (
                <span className="block text-xs text-slate-500">“{l.comment}”</span>
              )}
            </li>
          ))}
          {!logs.length && <li className="text-slate-500">No actions yet.</li>}
        </ul>
      </div>

      {isMyTurn && expense.status === 'pending' && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
          <label className="text-sm font-medium text-slate-700">Comment</label>
          <textarea
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              disabled={acting}
              onClick={() => onAction('approved')}
              className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              {acting ? 'Working…' : 'Approve'}
            </button>
            <button
              type="button"
              disabled={acting}
              onClick={() => onAction('rejected')}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {acting ? 'Working…' : 'Reject'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
