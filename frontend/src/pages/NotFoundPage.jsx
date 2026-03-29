import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function NotFoundPage() {
  const token = useAuthStore((s) => s.token);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <p className="text-6xl font-bold text-slate-200">404</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-center text-sm text-slate-600">
        The link may be wrong or the page was removed. Check the URL or use the navigation bar.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Home
        </Link>
        {!token && (
          <Link
            to="/login"
            className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            Log in
          </Link>
        )}
        {token && (
          <Link
            to="/expenses"
            className="rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            My expenses
          </Link>
        )}
      </div>
    </div>
  );
}
