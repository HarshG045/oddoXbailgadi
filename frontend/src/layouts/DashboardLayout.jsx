import { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Receipt,
  ClipboardCheck,
  ShieldCheck,
  Bell,
  Settings,
  LogOut,
  User,
  ChevronDown,
  PlusCircle,
  BarChart3,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { isAdminNav, isEmployeeNav, isManagerNav } from '../lib/roles';
import '../styles/DashboardLayout.css';
import '../styles/dashboard-shell.css';

function formatRole(role) {
  if (!role) return 'User';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

function displayName(user) {
  if (!user) return '';
  if (user.name && String(user.name).trim()) return user.name;
  return user.email || 'User';
}

function initialsFrom(user) {
  const n = displayName(user);
  if (!n) return '?';
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return n.slice(0, 2).toUpperCase();
}

export default function DashboardLayout() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const role = user?.role;

  const isEmployee = isEmployeeNav(role);
  const isManager = isManagerNav(role);
  const isAdmin = isAdminNav(role);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    logout();
    navigate('/login');
  };

  const handleSettings = () => {
    setDropdownOpen(false);
    navigate('/settings');
  };

  const name = displayName(user);
  const initials = initialsFrom(user);

  return (
    <div className="dashboard-wrapper">
      <header className="top-nav">
        <div className="top-nav-brand">
          <div className="brand-logo">
            <img
              src="/favicon.svg"
              alt=""
              width="28"
              height="28"
              style={{ objectFit: 'contain', display: 'block' }}
            />
          </div>
          <span className="brand-name">Reimbursement Manager</span>
        </div>

        <nav className="top-nav-links">
          <NavLink to="/" end className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={15} /> Dashboard
          </NavLink>
          {isEmployee && (
            <>
              <NavLink
                to="/expenses"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <Receipt size={15} /> My expenses
              </NavLink>
              <NavLink
                to="/expenses/new"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <PlusCircle size={15} /> Submit
              </NavLink>
            </>
          )}
          {isManager && (
            <>
              <NavLink
                to="/approvals"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <ClipboardCheck size={15} /> Approvals
              </NavLink>
              <NavLink
                to="/expenses"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <Receipt size={15} /> My expenses
              </NavLink>
            </>
          )}
          {isAdmin && (
            <>
              <NavLink
                to="/approvals"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <ClipboardCheck size={15} /> Approvals
              </NavLink>
              <NavLink
                to="/admin"
                end
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <ShieldCheck size={15} /> Admin
              </NavLink>
              <NavLink
                to="/expenses/new"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <PlusCircle size={15} /> Submit
              </NavLink>
              <NavLink
                to="/rules"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <SlidersHorizontal size={15} /> Rules
              </NavLink>
              <NavLink
                to="/analytics"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <BarChart3 size={15} /> Analytics
              </NavLink>
              <NavLink
                to="/expenses"
                className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
              >
                <Receipt size={15} /> My expenses
              </NavLink>
            </>
          )}
          {!isEmployee && !isManager && !isAdmin && (
            <NavLink
              to="/expenses"
              className={({ isActive }) => `top-nav-link ${isActive ? 'active' : ''}`}
            >
              <Receipt size={15} /> My expenses
            </NavLink>
          )}
        </nav>

        <div className="top-nav-right">
          <button type="button" className="icon-btn" aria-label="Notifications">
            <Bell size={18} />
          </button>

          <div className="profile-dropdown-wrapper" ref={dropdownRef}>
            <button
              type="button"
              className="profile-trigger"
              onClick={() => setDropdownOpen((o) => !o)}
              aria-haspopup="true"
              aria-expanded={dropdownOpen}
            >
              <div className="avatar">{initials}</div>
              <div className="user-info">
                <span className="user-name">{name || 'User'}</span>
                <span className="user-role">{formatRole(role)}</span>
              </div>
              <ChevronDown size={14} className={`dropdown-chevron ${dropdownOpen ? 'open' : ''}`} />
            </button>

            {dropdownOpen && (
              <div className="profile-dropdown">
                <div className="dropdown-header">
                  <div className="avatar" style={{ width: 36, height: 36, fontSize: 14 }}>
                    {initials}
                  </div>
                  <div>
                    <div className="user-name">{name || 'User'}</div>
                    <div className="user-role">{formatRole(role)}</div>
                  </div>
                </div>
                <div className="dropdown-divider" />
                <button type="button" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                  <User size={14} /> Profile
                </button>
                <button type="button" className="dropdown-item" onClick={handleSettings}>
                  <Settings size={14} /> Settings
                </button>
                <div className="dropdown-divider" />
                <button type="button" className="dropdown-item danger" onClick={handleLogout}>
                  <LogOut size={14} /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="page-container dashboard-page-shell">
        <Outlet />
      </main>
    </div>
  );
}
