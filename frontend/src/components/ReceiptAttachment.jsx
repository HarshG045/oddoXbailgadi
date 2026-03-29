import { useEffect, useState, useRef } from 'react';
import api from '../api/axios';

/**
 * Loads receipt/proof with auth (blob) and shows image or PDF inline.
 */
export default function ReceiptAttachment({ expenseId, title = 'Receipt / proof' }) {
  const [url, setUrl] = useState(null);
  const [mime, setMime] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const blobRef = useRef(null);

  useEffect(() => {
    if (!expenseId) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/api/expenses/${expenseId}/receipt`, {
          responseType: 'blob',
        });
        const type = res.data?.type || '';
        const blobUrl = URL.createObjectURL(res.data);
        blobRef.current = blobUrl;
        if (!cancelled) {
          setMime(type);
          setUrl(blobUrl);
        } else {
          URL.revokeObjectURL(blobUrl);
        }
      } catch {
        if (!cancelled) setError('Could not load attachment');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      if (blobRef.current) {
        URL.revokeObjectURL(blobRef.current);
        blobRef.current = null;
      }
    };
  }, [expenseId]);

  if (loading) {
    return <p className="text-xs text-slate-500">Loading attachment…</p>;
  }
  if (error) {
    return <p className="text-xs text-red-600">{error}</p>;
  }
  if (!url) return null;

  const isPdf = mime.includes('pdf');

  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-medium text-slate-700">{title}</p>
      {isPdf ? (
        <embed
          title="Receipt PDF"
          src={url}
          type="application/pdf"
          className="h-[min(480px,70vh)] w-full max-w-2xl rounded-md border border-slate-200 bg-white"
        />
      ) : (
        <img
          src={url}
          alt="Receipt"
          className="max-h-[min(480px,70vh)] max-w-full rounded-md border border-slate-200 object-contain"
        />
      )}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-xs font-medium text-slate-700 underline hover:text-slate-900"
      >
        Open in new tab
      </a>
    </div>
  );
}
