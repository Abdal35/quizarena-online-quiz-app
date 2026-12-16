import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { errorMessage } from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-indigo-900";

// Separate login page for the admin/teacher only.
// Students use the normal /login page; this one only accepts staff accounts.
export default function AdminLogin() {
  const { user, loading, login, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Already signed in as admin? Go straight to the panel.
  useEffect(() => {
    if (!loading && user && user.is_staff) {
      navigate("/admin-panel", { replace: true });
    }
  }, [loading, user, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await login(form.username.trim(), form.password);
      if (!data.is_staff) {
        // Correct password, but this is a student account — not allowed here.
        await logout();
        setError(
          "This is not an admin account. Please sign in with the admin username."
        );
        return;
      }
      navigate("/admin-panel", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Could not log in. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-4xl py-10">
      <div className="grid overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 md:grid-cols-2">
        {/* Brand side */}
        <div className="bg-slate-900 p-8 text-white sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-lg font-extrabold">
              Q
            </span>
            <div>
              <p className="font-bold leading-tight">QuizArena</p>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                Administration
              </p>
            </div>
          </div>
          <h1 className="mt-10 text-3xl font-bold tracking-tight">
            Admin sign in
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Manage quizzes, questions, time limits, student results and users
            from one professional control panel.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-slate-300">
            {[
              "Create and edit quizzes with questions",
              "Adjust each quiz time limit in one click",
              "See student results and leaderboard data",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600/20 text-xs font-bold text-indigo-300">
                  ✓
                </span>
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-10 text-xs text-slate-500">
            Students should use the normal{" "}
            <Link to="/login" className="font-semibold text-slate-300 underline">
              student login
            </Link>
            .
          </p>
        </div>

        {/* Form side */}
        <div className="p-8 sm:p-10">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Sign in with your admin account to open the panel.
          </p>

          {error && (
            <p className="mt-5 rounded-lg bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="admin-username"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Admin username
              </label>
              <input
                id="admin-username"
                required
                autoComplete="username"
                autoFocus
                className={inputClass}
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="admin"
              />
            </div>
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  className={`${inputClass} pr-16`}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder="Your admin password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold uppercase tracking-wide text-slate-400 transition hover:text-indigo-600"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {busy ? "Signing in…" : "Sign in to Admin Panel"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            <Link to="/" className="font-semibold text-indigo-600 hover:underline">
              ← Back to website
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
