import { create } from 'zustand';

export const useApprovalStore = create((set) => ({
  pending: [],
  setPending: (pending) => set({ pending }),
  updatePending: (expenseId) =>
    set((state) => ({
      pending: state.pending.filter((p) => p.expense_id !== expenseId),
    })),
}));
