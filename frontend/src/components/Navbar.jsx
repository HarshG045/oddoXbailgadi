import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import KeyboardHelpModal from './KeyboardHelpModal';

function NavLink({ to, children }) {
  const location = useLocation();
  const active =
    location.pathname === to ||
    (to !== '/' && location.pathname.startsWith(to));
  return (
    <Link
      to={to}
      className={`rounded-md px-3 py-2 text-sm font-medium ${
        active
          ? 'bg-slate-800 text-white'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </Link>
  );
}

function isTypingTarget(el) {
  if (!el || typeof el !== 'object') return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  return false;
}

export default function Navbar() {
  const { user, logout, isAdmin, isManager } = useAuthStore();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (helpOpen && e.key === 'Escape') {
        e.preventDefault();
        setHelpOpen(false);
        return;
      }
      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        if (isTypingTarget(e.target)) return;
        e.preventDefault();
        setHelpOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [helpOpen]);

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="text-lg font-semibold text-slate-900">
              ReimbursePro
            </Link>
            <nav className="flex flex-wrap gap-1">
              {isAdmin() && (
                <>
                  <NavLink to="/admin">Dashboard</NavLink>
                  <NavLink to="/expenses/new">Submit Expense</NavLink>
                  <NavLink to="/rules">Rules</NavLink>
                  <NavLink to="/analytics">Analytics</NavLink>
                  <NavLink to="/expenses">My Expenses</NavLink>
                </>
              )}
              {isManager() && !isAdmin() && (
                <>
                  <NavLink to="/manager">Pending Approvals</NavLink>
                  <NavLink to="/expenses">My Expenses</NavLink>
                </>
              )}
              {user?.role === 'employee' && (
                <>
                  <NavLink to="/expenses/new">Submit Expense</NavLink>
                  <NavLink to="/expenses">My Expenses</NavLink>
                </>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              title="Tips & shortcuts (?)"
            >
              Help
            </button>
            <span className="hidden text-sm text-slate-600 sm:inline">{user?.name}</span>
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-800"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <KeyboardHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
