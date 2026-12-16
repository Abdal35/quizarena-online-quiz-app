import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

/** Pages marked "Login needed" in the PRD send guests to /login.
 *  The admin panel sends guests to the separate /admin-login page. */
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return <p className="py-16 text-center text-slate-500">Loading…</p>;
  }
  if (!user) {
    return (
      <Navigate
        to={adminOnly ? "/admin-login" : "/login"}
        state={{ from: location.pathname }}
        replace
      />
    );
  }
  if (adminOnly && !user.is_staff) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-lg font-extrabold text-white">
          Q
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">
          Admin access only
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          You are signed in as a student ({user.username}). Sign out and use
          the admin login to open the panel.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate("/admin-login");
            }}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Go to Admin Login
          </button>
          <Link
            to="/quizzes"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Back to Quizzes
          </Link>
        </div>
      </div>
    );
  }
  return children;
}
