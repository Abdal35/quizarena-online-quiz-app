import { Link, Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

/** Pages marked "Login needed" in the PRD send guests to /login. */
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="py-16 text-center text-slate-500">Loading…</p>;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (adminOnly && !user.is_staff) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-5xl">🔒</p>
        <h1 className="mt-4 text-2xl font-extrabold">Admin access only</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          This panel is for teachers/admins. Please log in with an admin account.
        </p>
        <Link
          to="/quizzes"
          className="mt-6 inline-block rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:brightness-110"
        >
          Back to Quizzes
        </Link>
      </div>
    );
  }
  return children;
}
