/**
 * Parse raw OCR text into fields used by expense submission and downstream approval.
 * Handles unstructured / noisy receipts: broken lines, odd spacing, missing labels.
 */

const CATEGORIES = ['travel', 'food', 'accommodation', 'equipment', 'other'];

const MIN_PLAUSIBLE_AMOUNT = 0.01;
const MAX_PLAUSIBLE_AMOUNT = 50_000_000;

function parseFloatSafe(s) {
  const cleaned = String(s).replace(/[\s,]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

/** Collapse OCR junk, fix common spacing in numbers */
function normalizeOcrText(raw) {
  let t = String(raw || '')
    .replace(/\r/g, '\n')
    .replace(/[\u00A0\t]+/g, ' ')
    .replace(/[–—−]/g, '-');

  const lines = t.split('\n').map((l) => l.trim());
  const merged = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1];
    if (
      next &&
      /^\d[\d,\s]*$/.test(line) &&
      /^\.\d{1,2}\s*$/.test(next)
    ) {
      merged.push(line.replace(/\s/g, '') + next.trim());
      i++;
      continue;
    }
    merged.push(line);
  }
  return merged.filter(Boolean).join('\n');
}

function looksLikePhoneOrId(s) {
  const digits = s.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) return true;
  if (digits.length === 12 && digits.startsWith('91')) return true;
  return false;
}

function isPlausibleAmount(n) {
  if (Number.isNaN(n) || n < MIN_PLAUSIBLE_AMOUNT || n > MAX_PLAUSIBLE_AMOUNT) return false;
  if (n === Math.floor(n) && n > 1900 && n < 2100) return false;
  return true;
}

/**
 * Score lines for "total" semantics (messy receipts may spell oddly).
 */
function lineTotalScore(line) {
  const lower = line.toLowerCase();
  let score = 0;
  if (/(grand\s*total|g\.?\s*total|net\s*total)/i.test(line)) score += 80;
  else if (/(^|[^a-z])total([^a-z]|$)|\btotal\s*[:=₹]|\bamt\.?\s*[:=]/i.test(line)) score += 55;
  else if (/(amount\s*payable|balance\s*due|net\s*pay|payable|net\s*amt|final\s*amt)/i.test(line)) score += 45;
  else if (/(sub\s*total|subtotal)/i.test(line)) score += 25;
  else if (/₹|inr|rs\.?\s*\d|rupees?/i.test(line)) score += 15;
  if (/(tax|gst|cgst|sgst|vat|discount|rate|qty|@)/i.test(lower) && !/total/i.test(lower)) score -= 30;
  return score;
}

/**
 * Collect all number-like tokens from text (handles "1 234.50", "1,234.56").
 */
function extractNumberTokens(line) {
  const out = [];
  const re = /(?:₹|rs\.?|inr)?\s*([\d\s,]+(?:\.\d{1,4})?)\s*(?:₹|inr|rs\.?)?/gi;
  let m;
  while ((m = re.exec(line)) !== null) {
    const raw = m[1].replace(/\s/g, '').replace(/,/g, '');
    if (!raw || raw === '.') continue;
    const n = parseFloatSafe(raw);
    if (!isPlausibleAmount(n)) continue;
    out.push({ n, raw: m[0] });
  }
  const fallback = line.match(/[\d][\d\s,]*\.?\d*/g) || [];
  for (const chunk of fallback) {
    const n = parseFloatSafe(chunk.replace(/\s/g, ''));
    if (!isPlausibleAmount(n)) continue;
    if (!out.some((o) => Math.abs(o.n - n) < 0.001)) out.push({ n, raw: chunk });
  }
  return out;
}

/**
 * Returns { value, candidates: [{ value, score, hint }] }
 */
function parseAmountWithCandidates(text) {
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  const scored = [];

  lines.forEach((line, idx) => {
    const fromBottom = lines.length - 1 - idx;
    const bottomBoost = fromBottom <= 4 ? 8 : 0;
    const totalLine = lineTotalScore(line);

    for (const { n } of extractNumberTokens(line)) {
      if (looksLikePhoneOrId(String(n))) continue;
      let score = totalLine + bottomBoost;
      if (totalLine >= 45) score += 40;
      else if (totalLine >= 25) score += 20;
      if (/₹|inr|rs\.?/i.test(line)) score += 25;
      if (/\d+\.\d{2}\b/.test(line) && n === parseFloatSafe(line.match(/[\d,]+\.\d{2}/)?.[0] || '')) {
        score += 5;
      }
      scored.push({
        value: Math.round(n * 100) / 100,
        score,
        hint: line.slice(0, 72),
      });
    }
  });

  const wholeTextNums = [];
  const globalRe = /(?:₹\s*|rs\.?\s*|inr\s*)?([\d,]+\.\d{2})\b|(?:₹\s*|rs\.?\s*)([\d,]+)\b/gi;
  let gm;
  while ((gm = globalRe.exec(text)) !== null) {
    const s = gm[1] || gm[2];
    if (!s) continue;
    const n = parseFloatSafe(s);
    if (!isPlausibleAmount(n)) continue;
    wholeTextNums.push({ value: Math.round(n * 100) / 100, score: 12, hint: '(from full text)' });
  }

  const merged = [...scored, ...wholeTextNums];
  const byValue = new Map();
  for (const c of merged) {
    const k = c.value;
    const prev = byValue.get(k);
    if (!prev || c.score > prev.score) byValue.set(k, c);
  }

  let candidates = Array.from(byValue.values()).sort((a, b) => b.score - a.score || b.value - a.value);

  if (!candidates.length) {
    const loose = text.match(/[\d,]+\.\d{2}\b/g) || [];
    for (const s of loose) {
      const n = parseFloatSafe(s);
      if (!isPlausibleAmount(n)) continue;
      candidates.push({
        value: Math.round(n * 100) / 100,
        score: 3,
        hint: 'decimal pattern',
      });
    }
    candidates = candidates.sort((a, b) => b.value - a.value);
    const uniq = [];
    const seen = new Set();
    for (const c of candidates) {
      if (seen.has(c.value)) continue;
      seen.add(c.value);
      uniq.push(c);
    }
    candidates = uniq.slice(0, 8);
  }

  if (!candidates.length) {
    const ints = text.match(/\b\d{3,7}\b/g) || [];
    for (const s of ints) {
      const n = parseFloatSafe(s);
      if (!isPlausibleAmount(n) || n > 100000) continue;
      candidates.push({ value: n, score: 1, hint: 'digits only' });
    }
    candidates = candidates.sort((a, b) => b.score - a.score).slice(0, 5);
  }

  const best = candidates[0] || null;
  const amount = best ? best.value : null;

  let amountConfidence = 'low';
  if (best) {
    if (best.score >= 60) amountConfidence = 'high';
    else if (best.score >= 30) amountConfidence = 'medium';
  }

  const cleaned = candidates.filter((c) => c.score >= 0).slice(0, 8);

  return {
    amount,
    amountCandidates: cleaned.length ? cleaned : candidates.slice(0, 8),
    amountConfidence,
  };
}

function parseDateWithCandidates(text) {
  const found = [];
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) {
    found.push({
      value: `${iso[1]}-${iso[2]}-${iso[3]}`,
      score: 90,
      hint: 'ISO date',
    });
  }

  const slash = /\b(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{2,4})\b/g;
  let m;
  while ((m = slash.exec(text)) !== null) {
    let d = parseInt(m[1], 10);
    let mo = parseInt(m[2], 10);
    let y = parseInt(m[3].length === 2 ? `20${m[3]}` : m[3], 10);
    if (y < 1990 || y > 2100) continue;
    if (mo > 12 && d <= 12) {
      const t = d;
      d = mo;
      mo = t;
    }
    if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
    const isoDate = `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    found.push({ value: isoDate, score: 50, hint: m[0] });
  }

  const byValue = new Map();
  for (const f of found) {
    const prev = byValue.get(f.value);
    if (!prev || f.score > prev.score) byValue.set(f.value, f);
  }
  const dateCandidates = Array.from(byValue.values()).sort((a, b) => b.score - a.score);
  const date = dateCandidates[0]?.value ?? null;

  let dateConfidence = 'low';
  if (dateCandidates[0]) {
    if (dateCandidates[0].score >= 80) dateConfidence = 'high';
    else if (dateCandidates[0].score >= 40) dateConfidence = 'medium';
  }

  return { date, dateCandidates, dateConfidence };
}

function inferCategory(text) {
  const t = text.toLowerCase();
  if (/(hotel|lodge|inn|resort|accommodation|oyo|booking\.com)/.test(t)) return 'accommodation';
  if (/(uber|ola|cab|taxi|flight|train|travel|irctc|railway|metro|bus\s*ticket)/.test(t)) return 'travel';
  if (/(restaurant|cafe|coffee|food|pizza|dining|swiggy|zomato|mcdonald|kfc|domino)/.test(t)) return 'food';
  if (/(equipment|electronics|amazon|flipkart|hardware|computer|laptop)/.test(t)) return 'equipment';
  return 'other';
}

function parseDescription(text) {
  const lines = text
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const skip =
    /^(gst|tax|sub\s*total|(?:grand\s*)?total|invoice|bill|date|time|thank|www\.|ph:|phone|mob|\d+\s*$|[₹rs]|item\s*\d+)/i;
  const nameLine =
    lines.find(
      (l) =>
        l.length > 3 &&
        !skip.test(l) &&
        !/^[\d\s.,]+$/.test(l) &&
        !/^\d/.test(l)
    ) || lines[0];
  if (nameLine) return nameLine.slice(0, 120);
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.slice(0, 80) || 'Receipt';
}

function buildParseWarnings({ amount, amountConfidence, date, dateConfidence, rawText }) {
  const warnings = [];
  if (!rawText || rawText.trim().length < 8) {
    warnings.push('Very little text was read — try a sharper, well-lit photo.');
  }
  if (amount == null) {
    warnings.push('Could not detect an amount automatically. Enter it manually or pick a suggestion.');
  } else if (amountConfidence === 'low') {
    warnings.push('Amount is uncertain — confirm against your receipt.');
  }
  if (date == null) {
    warnings.push('No date found in the scan; using the form date is fine.');
  } else if (dateConfidence === 'low') {
    warnings.push('Date may be wrong if the layout was unusual.');
  }
  return warnings;
}

/**
 * @param {string} rawText
 */
function parseReceiptText(rawText) {
  const text = normalizeOcrText(rawText);
  const { amount, amountCandidates, amountConfidence } = parseAmountWithCandidates(text);
  const { date, dateCandidates, dateConfidence } = parseDateWithCandidates(text);
  const description = parseDescription(text);
  const category = inferCategory(text);
  const merchant = description ? description.split(/[|\-–]/)[0].trim().slice(0, 80) : null;

  const parseWarnings = buildParseWarnings({
    amount,
    amountConfidence,
    date,
    dateConfidence,
    rawText: text,
  });

  const needsReview =
    amount == null ||
    amountConfidence === 'low' ||
    (date != null && dateConfidence === 'low') ||
    parseWarnings.length >= 2;

  return {
    amount,
    amountCandidates,
    amountConfidence,
    date,
    dateCandidates,
    dateConfidence,
    description,
    category: CATEGORIES.includes(category) ? category : 'other',
    merchant,
    rawText: text,
    parseWarnings,
    needsReview,
  };
}

module.exports = {
  parseReceiptText,
  CATEGORIES,
};
