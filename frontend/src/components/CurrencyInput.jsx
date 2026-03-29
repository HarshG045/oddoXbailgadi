import { useState, useEffect, useRef, useCallback } from 'react';
import * as currencyApi from '../api/currencyApi';

const COMMON = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'SGD', 'AED', 'CHF'];

export default function CurrencyInput({
  companyCurrencyCode = 'INR',
  onChange,
  initialAmount,
  initialCurrency,
}) {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [converted, setConverted] = useState(null);
  const [convLoading, setConvLoading] = useState(false);
  const timerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const emit = useCallback((amt, cur) => {
    onChangeRef.current?.({ amount: amt, currency_code: cur });
  }, []);

  const runConvert = useCallback(
    async (amt, cur) => {
      const n = parseFloat(amt);
      if (!amt || Number.isNaN(n) || n <= 0) {
        setConverted(null);
        return;
      }
      setConvLoading(true);
      try {
        const res = await currencyApi.convert(n, cur, companyCurrencyCode);
        setConverted(res.converted);
      } catch {
        setConverted(null);
      } finally {
        setConvLoading(false);
      }
    },
    [companyCurrencyCode]
  );

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      runConvert(amount, currency);
    }, 500);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [amount, currency, runConvert]);

  /** Sync display when parent amount changes (e.g. OCR / chip). Parent already holds the value from OCR. */
  useEffect(() => {
    if (initialAmount === undefined) return;
    const s = String(initialAmount);
    setAmount((prev) => (prev === s ? prev : s));
  }, [initialAmount]);

  useEffect(() => {
    if (initialCurrency === undefined || initialCurrency === '') return;
    setCurrency((prev) => (prev === initialCurrency ? prev : initialCurrency));
  }, [initialCurrency]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="number"
          min="0"
          step="0.01"
          className="saas-input"
          style={{ width: '100%' }}
          placeholder="Amount"
          value={amount}
          onChange={(e) => {
            const v = e.target.value;
            setAmount(v);
            emit(v, currency);
          }}
        />
        <select
          className="saas-input"
          style={{ width: 'auto' }}
          value={currency}
          onChange={(e) => {
            const v = e.target.value;
            setCurrency(v);
            emit(amount, v);
          }}
        >
          {COMMON.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
        {convLoading
          ? 'Converting…'
          : converted != null
            ? `≈ ${companyCurrencyCode} ${converted.toFixed(2)}`
            : `Approximate in ${companyCurrencyCode}`}
      </p>
    </div>
  );
}
