import { useState, useCallback, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FileUp, Receipt, HardDriveUpload } from 'lucide-react';
import CurrencyInput from '../components/CurrencyInput';
import ReceiptScanner from '../components/ReceiptScanner';
import * as expenseApi from '../api/expenseApi';
import { useAuthStore } from '../store/authStore';
import {
  loadDraft,
  clearDraft,
  useExpenseDraftSaver,
  formatDraftTime,
} from '../hooks/useExpenseDraft';

const DESC_MAX = 2000;

export default function ExpenseSubmitPage() {
  const user = useAuthStore((s) => s.user);
  const base = user?.company_currency_code || 'INR';
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [category, setCategory] = useState('other');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [receiptText, setReceiptText] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const proofInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [draftBanner, setDraftBanner] = useState(null);
  const navigate = useNavigate();

  useExpenseDraftSaver({ amount, currency, category, description, date, receiptText });

  useEffect(() => {
    const d = loadDraft();
    if (d && (d.amount || d.description || d.receiptText)) {
      setDraftBanner(d);
    }
  }, []);

  const onCurrencyChange = useCallback((vals) => {
    setAmount(vals.amount);
    setCurrency(vals.currency_code);
  }, []);

  const applyDraft = useCallback(() => {
    if (!draftBanner) return;
    const d = draftBanner;
    if (d.amount != null) setAmount(String(d.amount));
    if (d.currency) setCurrency(d.currency);
    if (d.category) setCategory(d.category);
    if (d.description != null) setDescription(d.description);
    if (d.date) setDate(d.date);
    if (d.receiptText != null) setReceiptText(d.receiptText);
    setDraftBanner(null);
    toast.success('Draft restored');
  }, [draftBanner]);

  const discardDraft = useCallback(() => {
    clearDraft();
    setDraftBanner(null);
    toast('Draft discarded', { icon: 'ℹ️' });
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    const n = parseFloat(amount);
    if (!amount || Number.isNaN(n) || n <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setLoading(true);
    try {
      await expenseApi.submitExpense({
        amount: n,
        currency_code: currency,
        category,
        description,
        date,
        receipt_text: receiptText || null,
        receipt_file: proofFile || undefined,
      });
      clearDraft();
      toast.success('Expense submitted');
      navigate('/expenses');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Submit failed');
    } finally {
      setLoading(false);
    }
  };

  const firstName = user?.name?.split?.(' ')?.[0] || 'there';

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', width: '100%' }}>
      <div className="page-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Submit expense</h1>
          <p className="page-subtitle">
            Hi {firstName} — drafts save automatically in this browser.
          </p>
        </div>
        <Link to="/expenses" className="saas-btn saas-btn-ghost">
          My expenses
        </Link>
      </div>

      {draftBanner && (
        <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 24 }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#92400e' }}>Unsaved draft</p>
          <p style={{ fontSize: 12, color: '#b45309', marginTop: 4 }}>
            Saved {formatDraftTime(draftBanner.savedAt)}. Restore fields or discard.
          </p>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button
              type="button"
              onClick={applyDraft}
              className="saas-btn saas-btn-primary"
              style={{ fontSize: 12, padding: '4px 12px' }}
            >
              Restore draft
            </button>
            <button
              type="button"
              onClick={discardDraft}
              className="saas-btn saas-btn-secondary"
              style={{ fontSize: 12, padding: '4px 12px' }}
            >
              Discard
            </button>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div className="saas-card">
          <h3 className="saas-card-title mb-4 border-b pb-3 border-gray-100">Expense Details</h3>
          
          <div className="saas-input-group">
            <label className="saas-label">Amount</label>
            <CurrencyInput
              companyCurrencyCode={base}
              initialAmount={amount}
              initialCurrency={currency}
              onChange={onCurrencyChange}
            />
          </div>

          <div className="saas-input-group">
            <label className="saas-label">Category</label>
            <select
              className="saas-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="travel">Travel</option>
              <option value="food">Food & Meals</option>
              <option value="accommodation">Accommodation</option>
              <option value="equipment">Office Equipment</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="saas-input-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <label className="saas-label">Description</label>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {description.length}/{DESC_MAX}
              </span>
            </div>
            <textarea
              className="saas-input"
              rows={3}
              maxLength={DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a brief reason for this expense..."
            />
          </div>

          <div className="saas-input-group mb-0">
            <label className="saas-label">Date</label>
            <input
              type="date"
              required
              className="saas-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        <div className="saas-card">
          <h3 className="saas-card-title mb-4 border-b pb-3 border-gray-100">Receipts & Proof</h3>
          
          <div className="saas-input-group" style={{ marginBottom: 20 }}>
            <label className="saas-label">AI Receipt Scanner (Optional)</label>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
              Use OCR to automatically fill in the amount, date, and description.
            </p>
            <ReceiptScanner
              onScan={(fields) => {
                if (fields.amount != null) setAmount(String(fields.amount));
                if (fields.date) setDate(fields.date);
                if (fields.description) setDescription(fields.description);
                if (fields.category) setCategory(fields.category);
                if (fields.receipt_text) setReceiptText(fields.receipt_text);
              }}
            />
          </div>

          <div className="saas-input-group mb-0" style={{ padding: 16, border: '1px dashed var(--border-light)', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg)' }}>
            <label className="saas-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <HardDriveUpload size={14} /> Attach Proof File (Required for approval)
            </label>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, marginBottom: 12 }}>
              Images or PDF, max 10MB. This file will be stored securely for your approvers.
            </p>
            <input
              ref={proofInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
              style={{ fontSize: 13 }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                setProofFile(f || null);
              }}
            />
            {proofFile && (
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-dark)', backgroundColor: 'white', padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border-light)' }}>
                <FileUp size={14} color="var(--primary)" />
                <span style={{ fontWeight: 500, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{proofFile.name}</span>
                <button
                  type="button"
                  style={{ color: 'var(--error)', border: 'none', background: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}
                  onClick={() => {
                    setProofFile(null);
                    if (proofInputRef.current) proofInputRef.current.value = '';
                  }}
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="saas-btn saas-btn-primary"
          style={{ width: '100%', padding: '12px', fontSize: 15 }}
        >
          {loading ? 'Submitting…' : 'Submit expense claim'}
        </button>
      </form>
    </div>
  );
}
