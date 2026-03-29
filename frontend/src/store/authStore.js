import { create } from 'zustand';
import { normalizeUser } from '../lib/roles';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null,
  role: null,
  company_id: null,
  setAuth: (user, token) => {
    localStorage.setItem('token', token);
    const u = normalizeUser(user);
    set({
      user: u,
      token,
      role: u?.role ?? null,
      company_id: u?.company_id ?? null,
    });
  },
  setUser: (user) => {
    const u = normalizeUser(user);
    set({
      user: u,
      role: u?.role ?? null,
      company_id: u?.company_id ?? null,
    });
  },
  logout: () => {
    localStorage.removeItem('token');
    set({ user: null, token: null, role: null, company_id: null });
  },
  isAdmin: () => get().user?.role === 'admin',
  isManager: () => get().user?.role === 'manager',
}));

