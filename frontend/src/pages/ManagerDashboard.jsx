import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import * as approvalApi from '../api/approvalApi';
import { useApprovalStore } from '../store/approvalStore';
import ExpenseTableSkeleton from '../components/ExpenseTableSkeleton';

const CATEGORIES = ['all', 'travel', 'food', 'accommodation', 'equipment', 'other'];

export default function ManagerDashboard() {
  const { pending, setPending } = useApprovalStore();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await approvalApi.getPending();
        setPending(data);
      } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to load');
      } finally {
        setLoading(false);
      }
    })();
  }, [setPending]);

  const filtered = useMemo(() => {
    let r = pending;
    if (category !== 'all') {
      r = r.filter((p) => p.category === category);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((p) => {
        const name = String(p.employee_name || '').toLowerCase();
        const desc = String(p.description || '').toLowerCase();
        const cat = String(p.category || '').toLowerCase();
        const id = String(p.expense_id ?? '');
        return name.includes(q) || desc.includes(q) || cat.includes(q) || id.includes(q);
      });
    }
    const arr = [...r];
    const base = (p) => Number(p.amount_in_base != null ? p.amount_in_base : p.amount);
    if (sort === 'newest') {
      arr.sort((a, b) => new Date(b.expense_created_at) - new Date(a.expense_created_at));
    } else if (sort === 'oldest') {
      arr.sort((a, b) => new Date(a.expense_created_at) - new Date(b.expense_created_at));
    } else if (sort === 'amount_high') {
      arr.sort((a, b) => base(b) - base(a));
    } else if (sort === 'amount_low') {
      arr.sort((a, b) => base(a) - base(b));
    }
    return arr;
  }, [pending, search, category, sort]);

  const count = pending.length;
  const withProof = pending.filter((p) => p.has_receipt).length;
  const filteredCount = filtered.length;

  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title">Pending approvals</h1>
          <p className="page-subtitle">
            Review team expenses — search, category chips, and sort (newest or by amount). Proof items show a badge.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ backgroundColor: '#fffbeb', color: '#92400e', padding: '4px 12px', borderRadius: 999, fontSize: 13, fontWeight: 600 }}>
            {count} open
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', marginBottom: 24 }}>
        <div className="saas-card">
          <p className="saas-card-subtitle" style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 600 }}>Awaiting your action</p>
          <p style={{ marginTop: 4, fontSize: 24, fontWeight: 600, color: 'var(--text-dark)' }}>{count}</p>
        </div>
        <div className="saas-card">
          <p className="saas-card-subtitle" style={{ textTransform: 'uppercase', fontSize: 11, fontWeight: 600 }}>Include proof file</p>
          <p style={{ marginTop: 4, fontSize: 24, fontWeight: 600, color: 'var(--text-dark)' }}>{withProof}</p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>receipts or PDFs attached</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <label className="sr-only" htmlFor="mgr-search">Search</label>
          <input
            id="mgr-search"
            type="search"
            placeholder="Search employee, description, expense #…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="saas-input"
            style={{ width: '100%', maxWidth: 320 }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={category === c ? 'saas-btn saas-btn-primary' : 'saas-btn saas-btn-ghost'}
                style={{ textTransform: 'capitalize', borderRadius: 999, padding: '4px 12px', fontSize: 12 }}
              >
                {c}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="mgr-sort">Sort order</label>
          <select
            id="mgr-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="saas-input"
            style={{ width: 'auto' }}
          >
            <option value="newest">Newest submitted</option>
            <option value="oldest">Oldest submitted</option>
            <option value="amount_high">Amount high → low</option>
            <option value="amount_low">Amount low → high</option>
          </select>
        </div>
      </div>

      {filteredCount !== count && !loading && (
        <p style={{ marginTop: 12, fontSize: 13, color: 'var(--text-muted)' }}>
          Showing {filteredCount} of {count} (filters active)
        </p>
      )}

      {loading ? (
        <div style={{ marginTop: 32 }}>
          <ExpenseTableSkeleton rows={5} />
        </div>
      ) : (
        <div style={{ marginTop: 24, display: 'grid', gap: 16 }}>
          {filtered.map((p) => (
            <div key={p.step_id} className="saas-card" style={{ transition: 'border-color 0.2s', padding: 20 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-dark)' }}>{p.employee_name}</p>
                    {p.has_receipt && (
                      <span
                        style={{ backgroundColor: 'var(--bg)', color: 'var(--text-label)', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}
                        title="Has receipt or proof file"
                      >
                        📎 Proof
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', textTransform: 'capitalize', marginTop: 2 }}>{p.category}</p>
                  {p.description && (
                    <p style={{ marginTop: 6, fontSize: 13, color: 'var(--text-label)', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {p.description}
                    </p>
                  )}
                  <p style={{ marginTop: 12, fontSize: 20, fontWeight: 600, color: 'var(--text-dark)' }}>
                    {p.company_currency_code}{' '}
                    {p.amount_in_base != null
                      ? Number(p.amount_in_base).toFixed(2)
                      : p.amount}
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    #{p.expense_id} · Submitted {new Date(p.expense_created_at).toLocaleString()}
                  </p>
                </div>
                <Link
                  to={`/approvals/${p.expense_id}`}
                  className="saas-btn saas-btn-primary"
                  style={{ flexShrink: 0 }}
                >
                  Review
                </Link>
              </div>
            </div>
          ))}
          {!filtered.length && (
            <div style={{ border: '1px dashed var(--border-light)', backgroundColor: 'var(--bg)', borderRadius: 'var(--radius-lg)', padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              {pending.length
                ? 'No items match your filters. Clear search or set category to “all”.'
                : 'No pending items. You are all caught up.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
