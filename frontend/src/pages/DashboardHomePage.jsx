import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  DollarSign,
  ClipboardCheck,
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileText,
  Receipt,
  PlusCircle,
  BarChart3,
  SlidersHorizontal,
  ShieldCheck,
} from 'lucide-react';
import * as expenseApi from '../api/expenseApi';
import * as approvalApi from '../api/approvalApi';
import api from '../api/axios';
import { useAuthStore } from '../store/authStore';
import {
  roleDashboardLabel,
  seesApprovalQueue,
  isAdminNav,
  isManagerNav,
  isEmployeeNav,
  canSubmitExpense,
} from '../lib/roles';
import '../styles/employee-dashboard.css';

function badgeClass(status) {
  if (status === 'pending') return 'waiting';
  if (status === 'approved') return 'approved';
  if (status === 'rejected') return 'rejected';
  return 'draft';
}

function badgeLabel(status) {
  if (status === 'pending') return 'Pending';
  if (status === 'approved') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  return status || '—';
}

function sumBase(list, pred) {
  return list.filter(pred).reduce((acc, e) => acc + Number(e.amount_in_base ?? e.amount ?? 0), 0);
}

function WorkflowStrip({ expenses }) {
  const draftAmt = sumBase(expenses, (e) => !e.status || e.status === 'draft');
  const waitingAmt = sumBase(expenses, (e) => e.status === 'pending');
  const approvedAmt = sumBase(expenses, (e) => e.status === 'approved');

  const stages = [
    { key: 'draft', label: 'Draft / other', amount: draftAmt, icon: <FileText size={16} /> },
    { key: 'waiting', label: 'Pending review', amount: waitingAmt, icon: <Clock size={16} /> },
    { key: 'approved', label: 'Approved', amount: approvedAmt, icon: <CheckCircle2 size={16} /> },
  ];

  return (
    <div className="workflow-card">
      <div className="workflow-card-title">Your expense pipeline</div>
      <div className="workflow-flow">
        {stages.map((stage, i) => (
          <Fragment key={stage.key}>
            <div className={`workflow-stage ${stage.key}`}>
              <div className={`workflow-stage-bubble ${stage.key}`}>{stage.icon}</div>
              <div className="workflow-stage-label">{stage.label}</div>
              <div className="workflow-stage-amount">{formatMoney(stage.amount)}</div>
            </div>
            {i < stages.length - 1 && (
              <div className="workflow-arrow">
                <div className="workflow-arrow-line" />
              </div>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function formatMoney(n) {
  const v = Number(n) || 0;
  return v.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export default function DashboardHomePage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;
  const showQueue = seesApprovalQueue(role);
  const [expenses, setExpenses] = useState([]);
  const [pending, setPending] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const exp = await expenseApi.getMyExpenses();
        if (!cancelled) setExpenses(Array.isArray(exp) ? exp : []);

        if (seesApprovalQueue(role)) {
          const p = await approvalApi.getPending();
          if (!cancelled) setPending(Array.isArray(p) ? p : []);
        }
        if (isAdminNav(role)) {
          try {
            const { data } = await api.get('/api/analytics');
            if (!cancelled) setAnalytics(data);
          } catch {
            if (!cancelled) setAnalytics(null);
          }
        }
      } catch (e) {
        if (!cancelled) toast.error(e.response?.data?.message || 'Failed to load dashboard');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [role]);

  const firstName = user?.name?.split?.(/\s+/)?.[0] || 'there';
  const baseCode =
    user?.company_currency_code ||
    expenses[0]?.company_currency_code ||
    pending[0]?.company_currency_code ||
    '';

  const myStats = useMemo(() => {
    const pendingC = expenses.filter((e) => e.status === 'pending').length;
    const approvedC = expenses.filter((e) => e.status === 'approved').length;
    const totalBase = sumBase(expenses, () => true);
    return { pendingC, approvedC, total: expenses.length, totalBase };
  }, [expenses]);

  const recentExpenses = useMemo(() => {
    const copy = [...expenses];
    copy.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return copy.slice(0, 6);
  }, [expenses]);

  const recentPending = useMemo(() => {
    const copy = [...pending];
    copy.sort((a, b) => new Date(b.expense_created_at) - new Date(a.expense_created_at));
    return copy.slice(0, 6);
  }, [pending]);

  const queueTotal = pending.reduce(
    (acc, p) => acc + Number(p.amount_in_base != null ? p.amount_in_base : p.amount ?? 0),
    0
  );

  const statusCount = (s) => analytics?.by_status?.find((x) => x.status === s)?.count ?? 0;
  const companyExpenseTotal =
    analytics?.by_category?.reduce((acc, c) => acc + Number(c.total_amount || 0), 0) ?? 0;

  if (loading) {
    return (
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <div className="page-header" style={{ marginBottom: 24 }}>
          <div className="h-7 w-64 animate-pulse rounded-lg bg-slate-200/80" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="saas-card h-28 animate-pulse bg-white/60" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{roleDashboardLabel(role)}</h1>
          <p className="page-subtitle">
            Hi {firstName} — here is what is happening with reimbursements{baseCode ? ` (${baseCode})` : ''}.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          {isAdminNav(role) && (
            <Link to="/analytics" className="saas-btn saas-btn-primary">
              <BarChart3 size={16} /> Open analytics
            </Link>
          )}
          {showQueue && (
            <Link to="/approvals" className="saas-btn saas-btn-primary">
              <ClipboardCheck size={16} /> Review queue
            </Link>
          )}
          {canSubmitExpense(role) && (
            <Link to="/expenses/new" className="saas-btn saas-btn-primary">
              <PlusCircle size={16} /> New expense
            </Link>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 20,
          marginBottom: 24,
        }}
      >
        {isAdminNav(role) && (
          <>
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">Your approval queue</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                    {pending.length}
                  </h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: '#fffbeb',
                    borderRadius: 8,
                    color: '#92400e',
                  }}
                >
                  <ClipboardCheck size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Items waiting for your sign-off
              </div>
            </div>
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">Queue total (base)</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                    {queueTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: 'var(--primary-light)',
                    borderRadius: 8,
                    color: 'var(--primary)',
                  }}
                >
                  <DollarSign size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Assigned pending amounts</div>
            </div>
            {analytics && (
              <>
                <div className="saas-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: 14,
                    }}
                  >
                    <div>
                      <p className="saas-card-subtitle">Company spend (tracked)</p>
                      <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                        {(companyExpenseTotal ?? 0).toFixed(2)}
                      </h2>
                    </div>
                    <div
                      style={{
                        padding: 8,
                        backgroundColor: 'var(--primary-light)',
                        borderRadius: 8,
                        color: 'var(--primary)',
                      }}
                    >
                      <DollarSign size={18} />
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    From analytics — all categories
                  </div>
                </div>
                <div className="saas-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: 14,
                    }}
                  >
                    <div>
                      <p className="saas-card-subtitle">Approved claims</p>
                      <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                        {statusCount('approved')}
                      </h2>
                    </div>
                    <div
                      style={{
                        padding: 8,
                        backgroundColor: '#ecfdf5',
                        borderRadius: 8,
                        color: '#065f46',
                      }}
                    >
                      <TrendingUp size={18} />
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: '#059669', fontWeight: 500 }}>
                    Pending: {statusCount('pending')}
                  </div>
                </div>
                <div className="saas-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: 14,
                    }}
                  >
                    <div>
                      <p className="saas-card-subtitle">Rejected</p>
                      <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                        {statusCount('rejected')}
                      </h2>
                    </div>
                    <div
                      style={{
                        padding: 8,
                        backgroundColor: '#EEF2F6',
                        borderRadius: 8,
                        color: '#3B82F6',
                      }}
                    >
                      <Activity size={18} />
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Company-wide status mix</div>
                </div>
              </>
            )}
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">Your claims</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                    {myStats.total}
                  </h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: 'var(--primary-light)',
                    borderRadius: 8,
                    color: 'var(--primary)',
                  }}
                >
                  <Receipt size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Pending {myStats.pendingC} · approved {myStats.approvedC}
              </div>
            </div>
          </>
        )}

        {isManagerNav(role) && (
          <>
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">Pending approvals</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>{pending.length}</h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: '#fffbeb',
                    borderRadius: 8,
                    color: '#92400e',
                  }}
                >
                  <ClipboardCheck size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Waiting for your decision</div>
            </div>
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">Queue total (base)</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                    {queueTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: 'var(--primary-light)',
                    borderRadius: 8,
                    color: 'var(--primary)',
                  }}
                >
                  <DollarSign size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                My claims: {myStats.total} · pending {myStats.pendingC}
              </div>
            </div>
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">My approved</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                    {myStats.approvedC}
                  </h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: '#ecfdf5',
                    borderRadius: 8,
                    color: '#065f46',
                  }}
                >
                  <TrendingUp size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Total (base){' '}
                {myStats.totalBase.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
            </div>
          </>
        )}

        {isEmployeeNav(role) && (
          <>
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">Pending</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                    {myStats.pendingC}
                  </h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: '#fffbeb',
                    borderRadius: 8,
                    color: '#92400e',
                  }}
                >
                  <Clock size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Awaiting approval</div>
            </div>
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">Approved</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                    {myStats.approvedC}
                  </h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: '#ecfdf5',
                    borderRadius: 8,
                    color: '#065f46',
                  }}
                >
                  <TrendingUp size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: '#059669', fontWeight: 500 }}>
                Total claims: {myStats.total}
              </div>
            </div>
            <div className="saas-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <div>
                  <p className="saas-card-subtitle">Total (base)</p>
                  <h2 style={{ fontSize: '26px', marginTop: 4, color: 'var(--text-dark)' }}>
                    {myStats.totalBase.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </h2>
                </div>
                <div
                  style={{
                    padding: 8,
                    backgroundColor: 'var(--primary-light)',
                    borderRadius: 8,
                    color: 'var(--primary)',
                  }}
                >
                  <DollarSign size={18} />
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Sum of listed amounts</div>
            </div>
          </>
        )}

        {isAdminNav(role) && !analytics && (
          <div className="saas-card" style={{ gridColumn: '1 / -1' }}>
            <p className="saas-card-subtitle">Analytics could not be loaded. Open the analytics page to retry.</p>
            <Link to="/analytics" className="saas-btn saas-btn-secondary" style={{ marginTop: 12 }}>
              Analytics
            </Link>
          </div>
        )}
      </div>

      {expenses.length > 0 && <WorkflowStrip expenses={expenses} />}

      <div className="dashboard-home-split">
        <div className="expense-table-card" style={{ minHeight: 280 }}>
          <div className="expense-table-header">
            <span className="expense-table-title">
              {showQueue ? 'Latest in your approval queue' : 'Recent expenses'}
            </span>
            <Link
              to={showQueue ? '/approvals' : '/expenses'}
              className="saas-btn saas-btn-ghost"
              style={{ fontSize: 12 }}
            >
              View all
            </Link>
          </div>
          <div className="expense-table-scroll">
            <table className="expense-table">
              <thead>
                <tr>
                  {showQueue ? (
                    <>
                      <th>Employee</th>
                      <th>Description</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </>
                  ) : (
                    <>
                      <th>Description</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {showQueue &&
                  (recentPending.length ? (
                    recentPending.map((p) => (
                      <tr key={p.expense_id}>
                        <td className="desc-cell">
                          <Link
                            to={`/approvals/${p.expense_id}`}
                            style={{ color: 'inherit', fontWeight: 500, textDecoration: 'none' }}
                          >
                            {p.employee_name || '—'}
                          </Link>
                        </td>
                        <td className="desc-cell">{(p.description || '').slice(0, 48)}</td>
                        <td className="amount-cell">
                          {baseCode}{' '}
                          {Number(p.amount_in_base ?? p.amount ?? 0).toLocaleString('en-IN', {
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td>
                          <span className="status-badge waiting">
                            <span className="status-dot" />
                            Pending
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ color: '#7c7a9a', textAlign: 'center', padding: 24 }}>
                        No pending items — you are all caught up.
                      </td>
                    </tr>
                  ))}
                {!showQueue &&
                  (recentExpenses.length ? (
                    recentExpenses.map((e) => (
                      <tr key={e.id}>
                        <td className="desc-cell">{(e.description || '—').slice(0, 56)}</td>
                        <td>{e.date?.slice?.(0, 10) ?? e.date ?? '—'}</td>
                        <td className="amount-cell">
                          {e.currency_code || baseCode}{' '}
                          {Number(e.amount ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </td>
                        <td>
                          <span className={`status-badge ${badgeClass(e.status)}`}>
                            <span className="status-dot" />
                            {badgeLabel(e.status)}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} style={{ color: '#7c7a9a', textAlign: 'center', padding: 24 }}>
                        No expenses yet — submit your first claim.
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="saas-card">
          <div className="saas-card-header">
            <h3 className="saas-card-title">Quick actions</h3>
            <p className="saas-card-subtitle">Shortcuts from the reference dashboard</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {canSubmitExpense(role) && (
              <Link to="/expenses/new" className="saas-btn saas-btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span className="flex items-center gap-2">
                  <PlusCircle size={15} /> Submit expense
                </span>
                <ArrowUpRight size={15} color="var(--text-muted)" />
              </Link>
            )}
            <Link to="/expenses" className="saas-btn saas-btn-secondary" style={{ justifyContent: 'space-between' }}>
              <span className="flex items-center gap-2">
                <Receipt size={15} /> My expenses
              </span>
              <ArrowUpRight size={15} color="var(--text-muted)" />
            </Link>
            {showQueue && (
              <Link to="/approvals" className="saas-btn saas-btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span className="flex items-center gap-2">
                  <ClipboardCheck size={15} /> Approval queue
                </span>
                <ArrowUpRight size={15} color="var(--text-muted)" />
              </Link>
            )}
            {isAdminNav(role) && (
              <>
                <Link to="/admin" className="saas-btn saas-btn-secondary" style={{ justifyContent: 'space-between' }}>
                  <span className="flex items-center gap-2">
                    <ShieldCheck size={15} /> User admin
                  </span>
                  <ArrowUpRight size={15} color="var(--text-muted)" />
                </Link>
                <Link to="/rules" className="saas-btn saas-btn-secondary" style={{ justifyContent: 'space-between' }}>
                  <span className="flex items-center gap-2">
                    <SlidersHorizontal size={15} /> Rules
                  </span>
                  <ArrowUpRight size={15} color="var(--text-muted)" />
                </Link>
                <Link
                  to="/analytics"
                  className="saas-btn saas-btn-secondary"
                  style={{ justifyContent: 'space-between' }}
                >
                  <span className="flex items-center gap-2">
                    <BarChart3 size={15} /> Analytics
                  </span>
                  <ArrowUpRight size={15} color="var(--text-muted)" />
                </Link>
              </>
            )}
            <Link to="/settings" className="saas-btn saas-btn-secondary" style={{ justifyContent: 'space-between' }}>
              <span>Account settings</span>
              <ArrowUpRight size={15} color="var(--text-muted)" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
