import { useState, useCallback } from 'react';
import api from '../api/axios';

/**
 * Server-side OCR: uploads the receipt image and returns structured fields
 * for the expense form and downstream approval (same parser as backend rules).
 */
export function useOCR() {
  const [loading, setLoading] = useState(false);

  const scanReceipt = useCallback(async (imageFile) => {
    setLoading(true);
    try {
      const form = new FormData();
      form.append('image', imageFile);
      const { data } = await api.post('/api/ocr/receipt', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return {
        amount: data.amount ?? null,
        date: data.date ?? null,
        description: data.description ?? '',
        category: data.category ?? 'other',
        merchant: data.merchant ?? null,
        receipt_text: data.rawText ?? '',
        rawText: data.rawText ?? '',
        confidence: data.confidence ?? null,
        amountCandidates: data.amountCandidates ?? [],
        amountConfidence: data.amountConfidence ?? null,
        dateCandidates: data.dateCandidates ?? [],
        dateConfidence: data.dateConfidence ?? null,
        parseWarnings: data.parseWarnings ?? [],
        needsReview: Boolean(data.needsReview),
      };
    } finally {
      setLoading(false);
    }
  }, []);

  return { scanReceipt, loading };
}
