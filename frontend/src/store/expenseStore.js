import { create } from 'zustand';

export const useExpenseStore = create((set) => ({
  expenses: [],
  loading: false,
  setExpenses: (expenses) => set({ expenses }),
  setLoading: (loading) => set({ loading }),
  addExpense: (expense) =>
    set((state) => ({ expenses: [expense, ...state.expenses] })),
  updateExpense: (id, patch) =>
    set((state) => ({
      expenses: state.expenses.map((e) =>
        e.id === id ? { ...e, ...patch } : e
      ),
    })),
}));
