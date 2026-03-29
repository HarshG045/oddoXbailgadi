import api from './axios';

export async function getRules() {
  const { data } = await api.get('/api/rules');
  return data;
}

export async function createRule(payload) {
  const { data } = await api.post('/api/rules', payload);
  return data;
}

export async function updateRule(id, payload) {
  const { data } = await api.put(`/api/rules/${id}`, payload);
  return data;
}

export async function deleteRule(id) {
  const { data } = await api.delete(`/api/rules/${id}`);
  return data;
}

export async function simulateRule(payload) {
  const { data } = await api.post('/api/rules/simulate', payload);
  return data;
}
