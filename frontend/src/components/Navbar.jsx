import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import Button from "./Button.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(
    () => localStorage.getItem("quizarena-theme") === "dark"
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("quizarena-theme", dark ? "dark" : "light");
  }, [dark]);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const linkClass = ({ isActive }) =>
    `rounded-full px-3 py-1.5 text-sm font-medium transition ${
      isActive ? "bg-white/15 text-white" : "text-slate-300 hover:text-white"
    }`;

  return (
    <header className="bg-[#14123a] text-white shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg">
            🎓
          </span>
          QuizArena
        </Link>

        <nav className="ml-2 flex items-center gap-1">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          {user && (
            <>
              <NavLink to="/quizzes" className={linkClass}>
                Quizzes
              </NavLink>
              <NavLink to="/my-results" className={linkClass}>
                My Results
              </NavLink>
              {user.is_staff && (
                <NavLink to="/admin-panel" className={linkClass}>
                  ⚙️ Admin Panel
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setDark((value) => !value)}
            className="rounded-full p-2 text-lg hover:bg-white/10"
            aria-label="Toggle dark mode"
            title="Toggle dark mode"
          >
            {dark ? "☀️" : "🌙"}
          </button>
          {user ? (
            <>
              <span className="hidden text-sm text-slate-300 sm:block">
                Hi, <span className="font-semibold text-white">{user.username}</span>
              </span>
              <Button variant="outline" onClick={handleLogout}>
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost">Login</Button>
              </Link>
              <Link to="/register">
                <Button>Register</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
