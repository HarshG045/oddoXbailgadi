import api from './axios';

export async function submitExpense(payload) {
  const file = payload.receipt_file;
  if (file instanceof File) {
    const form = new FormData();
    form.append('amount', String(payload.amount));
    form.append('currency_code', payload.currency_code);
    form.append('category', payload.category);
    form.append('description', payload.description ?? '');
    form.append('date', payload.date);
    if (payload.receipt_text != null && payload.receipt_text !== '') {
      form.append('receipt_text', payload.receipt_text);
    }
    form.append('receipt', file);
    const { data } = await api.post('/api/expenses', form);
    return data;
  }
  const { data } = await api.post('/api/expenses', payload);
  return data;
}

export async function getMyExpenses() {
  const { data } = await api.get('/api/expenses');
  return data;
}

export async function getExpenseById(id) {
  const { data } = await api.get(`/api/expenses/${id}`);
  return data;
}
