export default function KeyboardHelpModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="help-title" className="text-lg font-semibold text-slate-900">
            Tips &amp; shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          These work when you are not typing in a field (inputs, text areas, selects).
        </p>
        <ul className="mt-4 space-y-3 text-sm text-slate-700">
          <li className="flex justify-between gap-4 border-b border-slate-100 pb-2">
            <span className="text-slate-600">Open this help</span>
            <kbd className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs">
              ?
            </kbd>
          </li>
          <li className="flex justify-between gap-4 border-b border-slate-100 pb-2">
            <span className="text-slate-600">Close dialog</span>
            <span className="text-xs text-slate-500">Esc or ✕</span>
          </li>
        </ul>
        <div className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-medium text-slate-800">My expenses</p>
          <p className="mt-1">
            Use search and sort together with status filters. Export CSV matches whatever is on screen.
          </p>
        </div>
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-medium text-slate-800">Submit expense</p>
          <p className="mt-1">
            Drafts save in this browser automatically. Proof files are not stored in drafts—pick the file
            again after refresh if needed.
          </p>
        </div>
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-medium text-slate-800">Managers</p>
          <p className="mt-1">Pending queue supports search, category filters, and sort by date or amount.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-md bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
