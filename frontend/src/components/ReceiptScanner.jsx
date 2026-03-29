import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useOCR } from '../hooks/useOCR';

export default function ReceiptScanner({ onScan }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const { scanReceipt, loading } = useOCR();
  const [extracted, setExtracted] = useState('');
  const [warnings, setWarnings] = useState([]);
  const [amountOptions, setAmountOptions] = useState([]);
  const [needsReview, setNeedsReview] = useState(false);

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setWarnings([]);
    setAmountOptions([]);
    setNeedsReview(false);
    let result;
    try {
      result = await scanReceipt(file);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Could not read receipt');
      return;
    }
    setExtracted(result.rawText || '');
    setWarnings(result.parseWarnings || []);
    setAmountOptions(result.amountCandidates || []);
    setNeedsReview(Boolean(result.needsReview));

    if (result.needsReview) {
      toast('Please confirm amount and date — the receipt layout was hard to read.', {
        icon: '⚠️',
        duration: 4500,
      });
    }

    onScan?.({
      amount: result.amount,
      date: result.date,
      description: result.description,
      category: result.category,
      receipt_text: result.receipt_text ?? result.rawText,
      merchant: result.merchant,
      confidence: result.confidence,
      needsReview: result.needsReview,
      amountCandidates: result.amountCandidates,
      parseWarnings: result.parseWarnings,
    });
  };

  const applyAmount = (value) => {
    onScan?.({ amount: value });
    toast.success(`Amount set to ${value}`);
  };

  return (
    <div className="space-y-2">
      <details className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <summary className="cursor-pointer font-medium text-slate-800">Tips for clearer scans</summary>
        <ul className="mt-2 list-inside list-disc space-y-1 text-slate-600">
          <li>Use bright, even light and avoid glare on shiny thermal paper.</li>
          <li>Fill the frame, keep text sharp, and avoid heavy shadows.</li>
          <li>If OCR looks wrong, fix fields manually or try another photo.</li>
        </ul>
      </details>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPick}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="rounded-md border border-dashed border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
      >
        Scan receipt
      </button>
      {loading && (
        <p className="text-sm text-slate-600">Reading receipt…</p>
      )}
      {warnings.length > 0 && (
        <ul className="list-inside list-disc rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      {amountOptions.length > 0 && needsReview && (
        <div className="rounded-md border border-slate-200 bg-white p-2">
          <p className="mb-1 text-xs font-medium text-slate-700">
            {amountOptions.length > 1
              ? 'Other amounts detected — tap one if the amount field is wrong'
              : 'Confirm this amount or pick another value below'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {amountOptions.slice(0, 6).map((c, i) => (
              <button
                key={`${c.value}-${i}`}
                type="button"
                onClick={() => applyAmount(c.value)}
                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-800 hover:bg-slate-100"
              >
                {c.value}
              </button>
            ))}
          </div>
        </div>
      )}
      {preview && (
        <img
          src={preview}
          alt="Receipt preview"
          className="max-h-40 rounded border border-slate-200 object-contain"
        />
      )}
      {extracted && (
        <div className="max-h-24 overflow-auto rounded border border-slate-100 bg-slate-50 p-2 text-xs text-slate-600">
          {extracted.slice(0, 2000)}
        </div>
      )}
    </div>
  );
}
