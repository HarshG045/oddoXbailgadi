import { useEffect, useRef } from 'react';

const STORAGE_KEY = 'reimbursepro_expense_draft_v1';

function readDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function loadDraft() {
  return readDraft();
}

export function clearDraft() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Debounced save of form fields (no File objects).
 */
export function useExpenseDraftSaver({ amount, currency, category, description, date, receiptText }) {
  const timer = useRef(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const payload = {
        amount,
        currency,
        category,
        description,
        date,
        receiptText,
        savedAt: new Date().toISOString(),
      };
      const hasContent =
        (amount && String(amount).trim() !== '') ||
        (description && String(description).trim() !== '') ||
        (receiptText && String(receiptText).trim() !== '');
      try {
        if (hasContent) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        /* quota / private mode */
      }
    }, 700);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [amount, currency, category, description, date, receiptText]);
}

export function formatDraftTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return '';
  }
}
