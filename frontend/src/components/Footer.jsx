import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

const CATEGORIES = [
  "Python",
  "Math",
  "General Knowledge",
  "Web Development",
  "English",
  "Science",
  "Computer Basics",
  "Pakistan Studies",
];

export default function Footer() {
  const { user } = useAuth();
  const year = new Date().getFullYear();

  const headingClass =
    "text-sm font-bold uppercase tracking-wider text-amber-400";
  const linkClass =
    "text-sm text-slate-300 transition hover:text-white hover:underline";

  return (
    <footer className="mt-16 bg-gradient-to-b from-[#1b1850] to-[#100e33] text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div>
          <Link to="/" className="flex items-center gap-2 text-2xl font-extrabold">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xl">
              🎓
            </span>
            QuizArena
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-300">
            Test your knowledge, beat the timer, and win the leaderboard.
            Timed quizzes with instant scores — made for students, by students.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              ⏱️ Timed Quizzes
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              🏆 Leaderboard
            </span>
          </div>
        </div>

        {/* Quick links */}
        <nav>
          <h3 className={headingClass}>Quick Links</h3>
          <ul className="mt-4 space-y-2.5">
            <li>
              <Link to="/" className={linkClass}>
                Home
              </Link>
            </li>
            <li>
              <Link to="/quizzes" className={linkClass}>
                All Quizzes
              </Link>
            </li>
            {user ? (
              <>
                <li>
                  <Link to="/my-results" className={linkClass}>
                    My Results
                  </Link>
                </li>
                <li>
                  <Link
                    to={user.is_staff ? "/admin-panel" : "/admin-login"}
                    className={linkClass}
                  >
                    {user.is_staff ? "Admin Panel" : "Admin Login"}
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to="/login" className={linkClass}>
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/register" className={linkClass}>
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link to="/admin-login" className={linkClass}>
                    Admin Login
                  </Link>
                </li>
              </>
            )}
          </ul>
        </nav>

        {/* Categories */}
        <nav>
          <h3 className={headingClass}>Quiz Categories</h3>
          <ul className="mt-4 grid grid-cols-1 gap-2.5">
            {CATEGORIES.slice(0, 5).map((category) => (
              <li key={category}>
                <Link to="/quizzes" className={linkClass}>
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* How it works */}
        <div>
          <h3 className={headingClass}>How It Works</h3>
          <ol className="mt-4 space-y-3 text-sm text-slate-300">
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold">
                1
              </span>
              Pick a quiz and start the timer
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold">
                2
              </span>
              Answer every question before time runs out
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold">
                3
              </span>
              See your score and climb the leaderboard
            </li>
          </ol>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-5 text-sm text-slate-400">
          <p>© {year} QuizArena. All rights reserved.</p>
          <p className="ml-auto">
            Built with React &amp; Django ·{" "}
            <a
              href="https://github.com/Abdal35/quizarena-online-quiz-app"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-slate-300 transition hover:text-white hover:underline"
            >
              GitHub
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
