import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api, { errorMessage } from "../api/axios.js";
import { formatTime } from "../components/Timer.jsx";

export default function MyResults() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/my-results/")
      .then(({ data }) => setRows(data))
      .catch((err) => setError(errorMessage(err, "Could not load your results.")));
  }, []);

  return (
    <section className="py-8">
      <h1 className="text-3xl font-extrabold">My Results</h1>
      <p className="mt-1 text-slate-500 dark:text-slate-400">
        Your best score on every quiz you have taken.
      </p>

      {error && (
        <p className="mt-6 rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}
      {rows === null && !error && (
        <p className="py-16 text-center text-slate-500">Loading…</p>
      )}
      {rows !== null && rows.length === 0 && (
        <div className="py-16 text-center">
          <p className="text-slate-500">You have not taken any quiz yet.</p>
          <Link
            to="/quizzes"
            className="mt-4 inline-block rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:brightness-110"
          >
            Start a Quiz
          </Link>
        </div>
      )}

      {rows !== null && rows.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3 font-semibold">Quiz</th>
                <th className="px-5 py-3 font-semibold">Score</th>
                <th className="px-5 py-3 font-semibold">Result</th>
                <th className="px-5 py-3 font-semibold">Time</th>
                <th className="px-5 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                >
                  <td className="px-5 py-3">
                    <Link
                      to={`/quizzes/${row.quiz_id}/leaderboard`}
                      className="font-semibold hover:text-indigo-600"
                    >
                      {row.quiz_title}
                    </Link>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {row.category}
                    </span>
                  </td>
                  <td className="px-5 py-3 tabular-nums">
                    {row.score}/{row.total} ({row.percentage}%)
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        row.passed
                          ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400"
                          : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400"
                      }`}
                    >
                      {row.passed ? "Passed" : "Try again"}
                    </span>
                  </td>
                  <td className="px-5 py-3 tabular-nums">
                    {formatTime(row.time_taken_seconds)}
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-500 dark:text-slate-400">
                    {new Date(row.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
