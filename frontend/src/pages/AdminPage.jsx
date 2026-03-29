import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';

export default function AdminPage() {
  const [tab, setTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    manager_id: '',
    is_manager_approver: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/users');
      setUsers(data);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/users', {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        manager_id: form.manager_id ? Number(form.manager_id) : null,
        is_manager_approver: form.is_manager_approver,
      });
      toast.success('User created');
      setModal(false);
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'employee',
        manager_id: '',
        is_manager_approver: false,
      });
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Create failed');
    } finally {
      setSubmitting(false);
    }
  };

  const changeRole = async (id, role) => {
    try {
      await api.patch(`/api/users/${id}/role`, { role });
      toast.success('Role updated');
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Update failed');
    }
  };

  const changeManager = async (id, manager_id) => {
    try {
      await api.patch(`/api/users/${id}/manager`, {
        manager_id: manager_id ? Number(manager_id) : null,
      });
      toast.success('Manager updated');
      load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Admin dashboard</h1>
          <p className="page-subtitle">Manage your organization, rules, and insights.</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, borderBottom: '1px solid var(--border-light)', marginBottom: 24 }}>
        {['overview', 'users', 'rules', 'analytics'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className="saas-btn saas-btn-ghost"
            style={{
              padding: '12px 16px',
              borderRadius: 0,
              textTransform: 'capitalize',
              borderBottom: tab === t ? '2px solid var(--primary)' : '2px solid transparent',
              color: tab === t ? 'var(--primary)' : 'var(--text-muted)',
              fontWeight: tab === t ? 600 : 500,
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
          <Link to="/expenses/new" className="saas-card" style={{ display: 'block', textDecoration: 'none' }}>
            <p className="saas-card-title">Submit expense</p>
            <p className="saas-card-subtitle">Create a claim with optional receipt scan and proof file</p>
          </Link>
          <button
            type="button"
            onClick={() => setTab('users')}
            className="saas-card"
            style={{ textAlign: 'left', cursor: 'pointer', border: '1px solid var(--border-light)', background: 'var(--card-bg)' }}
          >
            <p className="saas-card-title">Team &amp; roles</p>
            <p className="saas-card-subtitle">
              {loading ? '…' : `${users.length} users`} in your company
            </p>
          </button>
          <Link to="/rules" className="saas-card" style={{ display: 'block', textDecoration: 'none' }}>
            <p className="saas-card-title">Approval rules</p>
            <p className="saas-card-subtitle">Configure who approves which expenses</p>
          </Link>
          <Link to="/analytics" className="saas-card" style={{ display: 'block', textDecoration: 'none' }}>
            <p className="saas-card-title">Analytics</p>
            <p className="saas-card-subtitle">Spending trends and reports</p>
          </Link>
          <Link to="/expenses" className="saas-card" style={{ display: 'block', textDecoration: 'none' }}>
            <p className="saas-card-title">My expenses</p>
            <p className="saas-card-subtitle">History, proof files, and approval status</p>
          </Link>
        </div>
      )}

      {tab === 'users' && (
        <div className="saas-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-light)' }}>
            <h2 className="saas-card-title" style={{ fontSize: 16 }}>Company users</h2>
            <button
              type="button"
              onClick={() => setModal(true)}
              className="saas-btn saas-btn-primary"
            >
              Add User
            </button>
          </div>
          {loading ? (
            <p style={{ padding: 24, color: 'var(--text-muted)' }}>Loading…</p>
          ) : (
            <div className="saas-table-container" style={{ border: 'none', borderRadius: 0 }}>
              <table className="saas-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Manager</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 500 }}>{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <select
                          className="saas-input"
                          style={{ padding: '6px 10px', width: 'auto' }}
                          value={u.role}
                          onChange={(e) => changeRole(u.id, e.target.value)}
                        >
                          <option value="employee">employee</option>
                          <option value="manager">manager</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td>
                        <select
                          className="saas-input"
                          style={{ padding: '6px 10px', maxWidth: 180 }}
                          value={u.manager_id ?? ''}
                          onChange={(e) => changeManager(u.id, e.target.value || '')}
                        >
                          <option value="">— Unassigned —</option>
                          {users
                            .filter((x) => x.id !== u.id && x.role !== 'employee')
                            .map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'rules' && (
        <div className="saas-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p className="saas-card-title" style={{ marginBottom: 8 }}>Manage approval rules for your organization.</p>
          <Link
            to="/rules"
            className="saas-btn saas-btn-primary"
            style={{ marginTop: 16 }}
          >
            Open Rules
          </Link>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="saas-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <p className="saas-card-title" style={{ marginBottom: 8 }}>View spending analytics and trends.</p>
          <Link
            to="/analytics"
            className="saas-btn saas-btn-primary"
            style={{ marginTop: 16 }}
          >
            Open Analytics
          </Link>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 className="modal-title">Add user</h3>
            <p className="modal-desc" style={{ marginBottom: 20 }}>Create a new member account for your organization.</p>
            <form onSubmit={addUser} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="saas-input-group" style={{ marginBottom: 0 }}>
                <input
                  required
                  placeholder="Full Name"
                  className="saas-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="saas-input-group" style={{ marginBottom: 0 }}>
                <input
                  required
                  type="email"
                  placeholder="Email"
                  className="saas-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="saas-input-group" style={{ marginBottom: 0 }}>
                <input
                  required
                  type="password"
                  placeholder="Password"
                  className="saas-input"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="saas-input-group" style={{ marginBottom: 0 }}>
                <select
                  className="saas-input"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="saas-input-group" style={{ marginBottom: 0 }}>
                <select
                  className="saas-input"
                  value={form.manager_id}
                  onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
                >
                  <option value="">Manager (optional)</option>
                  {users.filter(m => m.role !== 'employee').map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-dark)' }}>
                <input
                  type="checkbox"
                  checked={form.is_manager_approver}
                  onChange={(e) => setForm({ ...form, is_manager_approver: e.target.checked })}
                />
                Manager is approver in chain
              </label>
              <div className="modal-actions" style={{ marginTop: 24 }}>
                <button
                  type="button"
                  className="saas-btn saas-btn-secondary"
                  onClick={() => setModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="saas-btn saas-btn-primary"
                >
                  {submitting ? 'Saving…' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
