function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return String(iso);
  }
}

export default function ApprovalStepper({ steps = [] }) {
  const sorted = [...steps].sort((a, b) => a.sequence - b.sequence);

  return (
    <div className="w-full overflow-x-auto py-4">
      <div className="flex min-w-max items-start gap-2">
        {sorted.map((s, idx) => {
          const isLast = idx === sorted.length - 1;
          let circle =
            'flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-semibold';
          let line = 'border-slate-200';
          if (s.status === 'approved') {
            circle += ' border-green-500 bg-green-50 text-green-700';
          } else if (s.status === 'rejected') {
            circle += ' border-red-500 bg-red-50 text-red-700';
          } else {
            circle += ' border-slate-300 bg-slate-50 text-slate-600';
          }

          return (
            <div key={s.id || idx} className="flex items-start">
              <div className="flex flex-col items-center">
                <div className={circle}>
                  {s.status === 'approved' ? (
                    <span aria-hidden="true">✓</span>
                  ) : s.status === 'rejected' ? (
                    <span aria-hidden="true">✕</span>
                  ) : (
                    <span>{s.sequence}</span>
                  )}
                </div>
                <p className="mt-2 max-w-[120px] text-center text-xs text-slate-700">
                  {s.approver_name}
                </p>
                {s.acted_at && (
                  <p className="text-[10px] text-slate-500">{formatDate(s.acted_at)}</p>
                )}
                {s.status === 'rejected' && s.comment && (
                  <p className="mt-1 max-w-[140px] text-center text-xs text-red-600">
                    {s.comment}
                  </p>
                )}
              </div>
              {!isLast && (
                <div
                  className={`mx-1 mt-5 h-0.5 w-10 flex-shrink-0 ${line} bg-slate-200`}
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
