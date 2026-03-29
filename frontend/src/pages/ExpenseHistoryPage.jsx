import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import * as expenseApi from '../api/expenseApi';
import StatusBadge from '../components/StatusBadge';
import ApprovalStepper from '../components/ApprovalStepper';
import ReceiptAttachment from '../components/ReceiptAttachment';
import ExpenseTableSkeleton from '../components/ExpenseTableSkeleton';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { filterAndSortExpenses, buildExpenseCsv, downloadTextFile } from '../lib/expenseUtils';
import { formatRelativeDay } from '../lib/time';

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  } catch {
    toast.error('Could not copy');
  }
}

export default function ExpenseHistoryPage() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [expanded, setExpanded] = useState({});
  const [detail, setDetail] = useState({});
  const { expenses, setExpenses, loading, setLoading } = useExpenseStore();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await expenseApi.getMyExpenses();
        setExpenses(data);
      } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to load');
      } finally {
        setLoading(false);
      }
    })();
  }, [setExpenses, setLoading]);

  const toggle = async (id) => {
    const next = !expanded[id];
    setExpanded((prev) => ({ ...prev, [id]: next }));
    if (next && !detail[id]) {
      try {
        const d = await expenseApi.getExpenseById(id);
        setDetail((prev) => ({ ...prev, [id]: d }));
      } catch (e) {
        toast.error(e.response?.data?.message || 'Could not load details');
      }
    }
  };

  const filtered = useMemo(
    () => filterAndSortExpenses(expenses, { statusFilter: filter, search, sort }),
    [expenses, filter, search, sort]
  );

  const stats = useMemo(() => {
    const pending = expenses.filter((e) => e.status === 'pending').length;
    const approved = expenses.filter((e) => e.status === 'approved').length;
    const withProof = expenses.filter((e) => e.has_receipt).length;
    const baseTotal = expenses.reduce(
      (acc, e) => acc + (e.amount_in_base != null ? Number(e.amount_in_base) : 0),
      0
    );
    return { pending, approved, total: expenses.length, withProof, baseTotal };
  }, [expenses]);

  const exportCsv = () => {
    if (!filtered.length) {
      toast.error('Nothing to export');
      return;
    }
    const rows = filtered.map((e) => ({
      id: e.id,
      date: e.date?.slice?.(0, 10) ?? e.date,
      category: e.category,
      amount: e.amount,
      currency_code: e.currency_code,
      amount_in_base: e.amount_in_base,
      company_currency: e.company_currency_code,
      status: e.status,
      has_receipt: e.has_receipt ? 'yes' : 'no',
      description: (e.description || '').replace(/\r?\n/g, ' '),
    }));
    const csv = buildExpenseCsv(rows, [
      'id',
      'date',
      'category',
      'amount',
      'currency_code',
      'amount_in_base',
      'company_currency',
      'status',
      'has_receipt',
      'description',
    ]);
    const name = `expenses-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadTextFile(name, csv);
    toast.success('Download started');
  };

  const firstName = user?.name?.split?.(' ')?.[0] || 'there';
  const baseCurrencyLabel =
    user?.company_currency_code || expenses[0]?.company_currency_code || '—';

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title">My expenses</h1>
          <p className="page-subtitle">
            Hi {firstName} — search, sort, and export your claims (export matches filters below).
          </p>
        </div>
        <Link to="/expenses/new" className="saas-btn saas-btn-primary">
          New expense
        </Link>
      </div>

      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 24 }}>
        <div className="saas-card">
          <p className="saas-card-subtitle" style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 600 }}>Pending</p>
          <p style={{ marginTop: 4, fontSize: 24, fontWeight: 600, color: '#92400e' }}>{stats.pending}</p>
        </div>
        <div className="saas-card">
          <p className="saas-card-subtitle" style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 600 }}>Approved</p>
          <p style={{ marginTop: 4, fontSize: 24, fontWeight: 600, color: '#065f46' }}>{stats.approved}</p>
        </div>
        <div className="saas-card">
          <p className="saas-card-subtitle" style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 600 }}>With proof file</p>
          <p style={{ marginTop: 4, fontSize: 24, fontWeight: 600, color: 'var(--text-dark)' }}>{stats.withProof}</p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>of {stats.total} total</p>
        </div>
        <div className="saas-card">
          <p className="saas-card-subtitle" style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 600 }}>Total (base)</p>
          <p style={{ marginTop: 4, fontSize: 24, fontWeight: 600, color: 'var(--text-dark)' }}>
            {baseCurrencyLabel}{' '}
            {stats.total ? stats.baseTotal.toFixed(2) : '0.00'}
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>sum of listed claims</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['all', 'pending', 'approved', 'rejected'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={filter === f ? 'saas-btn saas-btn-primary' : 'saas-btn saas-btn-ghost'}
              style={{ textTransform: 'capitalize', borderRadius: 999 }}
            >
              {f}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <label className="sr-only" htmlFor="exp-search">Search</label>
          <input
            id="exp-search"
            type="search"
            placeholder="Search category, description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="saas-input"
            style={{ width: 220 }}
          />
          <label className="sr-only" htmlFor="exp-sort">Sort</label>
          <select
            id="exp-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="saas-input"
            style={{ width: 'auto' }}
          >
            <option value="date_desc">Newest first</option>
            <option value="date_asc">Oldest first</option>
            <option value="amount_desc">Amount high → low</option>
            <option value="amount_asc">Amount low → high</option>
          </select>
          <button
            type="button"
            onClick={exportCsv}
            className="saas-btn saas-btn-secondary"
          >
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ marginTop: 16 }}>
          <ExpenseTableSkeleton />
        </div>
      ) : (
        <div className="saas-table-container" style={{ maxHeight: 'min(70vh, 720px)' }}>
          <table className="saas-table">
            <thead>
              <tr>
                <th style={{ position: 'sticky', top: 0, zIndex: 10 }}>Date</th>
                <th style={{ position: 'sticky', top: 0, zIndex: 10 }}>Category</th>
                <th style={{ position: 'sticky', top: 0, zIndex: 10, textAlign: 'right' }}>Amount</th>
                <th style={{ position: 'sticky', top: 0, zIndex: 10 }}>Base</th>
                <th style={{ position: 'sticky', top: 0, zIndex: 10, textAlign: 'center' }}>Proof</th>
                <th style={{ position: 'sticky', top: 0, zIndex: 10 }}>Status</th>
                <th style={{ position: 'sticky', top: 0, zIndex: 10 }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => {
                const rel = formatRelativeDay(e.date);
                return (
                <Fragment key={e.id}>
                  <tr
                    style={{ cursor: 'pointer' }}
                    onClick={() => toggle(e.id)}
                  >
                    <td>
                      <div style={{ fontWeight: 500, color: 'var(--text-dark)' }}>
                        {e.date?.slice?.(0, 10) ?? e.date}
                      </div>
                      {rel ? <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{rel}</div> : null}
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{e.category}</td>
                    <td style={{ textAlign: 'right', fontWeight: 500, color: 'var(--text-dark)' }}>
                      {e.amount} {e.currency_code}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {e.company_currency_code ?? ''}{' '}
                      {e.amount_in_base != null ? Number(e.amount_in_base).toFixed(2) : '—'}
                    </td>
                    <td
                      style={{ textAlign: 'center', fontSize: 18 }}
                      title={e.has_receipt ? 'Has attachment' : 'No file'}
                    >
                      {e.has_receipt ? '📎' : '—'}
                    </td>
                    <td>
                      <StatusBadge status={e.status} />
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {expanded[e.id] ? 'Hide' : 'Show'}
                    </td>
                  </tr>
                  {expanded[e.id] && detail[e.id] && (
                    <tr>
                      <td colSpan={7} style={{ backgroundColor: 'var(--bg)', padding: 16 }}>
                        <div style={{ display: 'grid', gap: 16 }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)' }}>
                              Expense #{e.id}
                            </span>
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                copyToClipboard(String(e.id));
                              }}
                              className="saas-btn saas-btn-secondary"
                              style={{ padding: '2px 6px', fontSize: 11 }}
                            >
                              Copy ID
                            </button>
                          </div>
                          {detail[e.id].expense?.description && (
                            <p style={{ fontSize: 13, color: 'var(--text-dark)' }}>
                              <span style={{ fontWeight: 500 }}>Description:</span>{' '}
                              {detail[e.id].expense.description}
                            </p>
                          )}
                          {detail[e.id].expense?.receipt_text && (
                            <details style={{ fontSize: 13, color: 'var(--text-dark)' }}>
                              <summary style={{ cursor: 'pointer', fontWeight: 500 }}>
                                Scanned text (OCR preview)
                              </summary>
                              <pre style={{ marginTop: 8, maxHeight: 160, overflow: 'auto', whiteSpace: 'pre-wrap', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)', backgroundColor: '#fff', padding: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                                {String(detail[e.id].expense.receipt_text).slice(0, 6000)}
                              </pre>
                            </details>
                          )}
                          {detail[e.id].expense?.has_receipt && (
                            <ReceiptAttachment expenseId={e.id} />
                          )}
                          <div className="saas-card">
                            <ApprovalStepper steps={detail[e.id].steps} />
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !filtered.length && (
        <p style={{ marginTop: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
          No expenses match this view. Try another status or clear search.
        </p>
      )}
    </div>
  );
}
