import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function ProtectedRoute({ children, role, roles }) {
  const { token, user } = useAuthStore();
  const allowed = roles ?? (role ? [role] : null);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        Loading…
      </div>
    );
  }

  if (allowed?.length && !allowed.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
