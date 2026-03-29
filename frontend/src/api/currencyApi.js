import api from './axios';

export async function convert(amount, from, to) {
  const { data } = await api.get('/api/currency/convert', {
    params: { amount, from, to },
  });
  return data;
}

export async function getCountries() {
  const { data } = await api.get('/api/currency/countries');
  return data;
}
