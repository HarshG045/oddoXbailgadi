const axios = require('axios');
const pool = require('../config/db');

const rateCache = {};
const RATE_TTL_MS = 60 * 60 * 1000;
let countriesCache = { data: null, expires: 0 };
const COUNTRIES_TTL_MS = 24 * 60 * 60 * 1000;

async function fetchLatestRates(from) {
  const now = Date.now();
  const key = from.toUpperCase();
  if (rateCache[key] && rateCache[key].expires > now) {
    return rateCache[key].rates;
  }
  const url = `https://api.exchangerate-api.com/v4/latest/${key}`;
  const { data } = await axios.get(url, { timeout: 15000 });
  const rates = data.rates || {};
  rateCache[key] = { rates, expires: now + RATE_TTL_MS };
  return rates;
}

async function fetchConversion(amount, from, to) {
  const fromC = String(from).toUpperCase();
  const toC = String(to).toUpperCase();
  if (fromC === toC) {
    return { converted: Number(amount), rate: 1, from: fromC, to: toC };
  }
  const rates = await fetchLatestRates(fromC);
  const rate = rates[toC];
  if (rate == null) {
    throw new Error(`Conversion rate not available for ${fromC} to ${toC}`);
  }
  const converted = Number(amount) * rate;
  return { converted, rate, from: fromC, to: toC };
}

async function convert(req, res) {
  try {
    const amount = Number(req.query.amount);
    const from = req.query.from;
    const to = req.query.to;
    if (Number.isNaN(amount) || !from || !to) {
      return res.status(400).json({ message: 'amount, from, and to are required' });
    }
    const result = await fetchConversion(amount, from, to);
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Conversion failed' });
  }
}

async function getCountries(req, res) {
  try {
    const now = Date.now();
    if (countriesCache.data && countriesCache.expires > now) {
      return res.json(countriesCache.data);
    }
    const { data } = await axios.get(
      'https://restcountries.com/v3.1/all?fields=name,currencies',
      { timeout: 20000 }
    );
    const list = [];
    for (const c of data) {
      const name = c.name?.common || '';
      const cur = c.currencies || {};
      for (const code of Object.keys(cur)) {
        list.push({
          name,
          currency_code: code,
          currency_name: cur[code]?.name || code,
        });
      }
    }
    list.sort((a, b) => a.name.localeCompare(b.name));
    countriesCache = { data: list, expires: now + COUNTRIES_TTL_MS };
    return res.json(list);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Failed to load countries' });
  }
}

async function getAnalytics(req, res) {
  try {
    const companyId = req.user.company_id;

    const [byCategory] = await pool.query(
      `SELECT category, COALESCE(SUM(amount_in_base),0) AS total_amount, COUNT(*) AS count
       FROM expenses WHERE company_id = ? GROUP BY category`,
      [companyId]
    );

    const [byStatus] = await pool.query(
      `SELECT status, COUNT(*) AS count FROM expenses WHERE company_id = ? GROUP BY status`,
      [companyId]
    );

    const [byMonth] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month,
              COALESCE(SUM(amount_in_base),0) AS total_amount
       FROM expenses WHERE company_id = ?
       GROUP BY month ORDER BY month ASC`,
      [companyId]
    );

    const [topSpenders] = await pool.query(
      `SELECT u.name AS user_name, COALESCE(SUM(e.amount_in_base),0) AS total_amount
       FROM expenses e
       JOIN users u ON u.id = e.user_id
       WHERE e.company_id = ?
       GROUP BY u.id, u.name
       ORDER BY total_amount DESC
       LIMIT 5`,
      [companyId]
    );

    return res.json({
      by_category: byCategory,
      by_status: byStatus,
      by_month: byMonth,
      top_spenders: topSpenders,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Analytics failed' });
  }
}

module.exports = {
  convert,
  getCountries,
  getAnalytics,
  fetchConversion,
};
