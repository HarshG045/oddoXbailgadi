import api from './axios';

export async function getPending() {
  const { data } = await api.get('/api/approvals/pending');
  return data;
}

export async function takeAction(id, action, comment) {
  const { data } = await api.post(`/api/approvals/${id}/action`, { action, comment });
  return data;
}

export async function getDetail(id) {
  const { data } = await api.get(`/api/approvals/${id}`);
  return data;
}
