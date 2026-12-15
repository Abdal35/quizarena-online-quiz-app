import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import api, { errorMessage } from "../api/axios.js";
import { formatTime } from "../components/Timer.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const MEDALS = ["🏆", "🥈", "🥉"];

export default function Leaderboard() {
  const { id } = useParams();
  const { user } = useAuth();
  const [quiz, setQuiz] = useState(null);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/quizzes/${id}/`)
      .then(({ data }) => setQuiz(data))
      .catch(() => setQuiz(null));
    api
      .get(`/quizzes/${id}/leaderboard/`)
      .then(({ data }) => setRows(data))
      .catch((err) =>
        setError(errorMessage(err, "Could not load the leaderboard."))
      );
  }, [id]);

  return (
    <section className="mx-auto max-w-2xl py-10">
      <div className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold">
          🏆 Leaderboard
        </h1>
        {quiz && (
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            Top 10 students for <span className="font-semibold">{quiz.title}</span>
          </p>
        )}

        {error && (
          <p className="mt-6 rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </p>
        )}
        {rows === null && !error && (
          <p className="py-10 text-center text-slate-500">Loading…</p>
        )}
        {rows !== null && rows.length === 0 && (
          <p className="py-10 text-center text-slate-500">
            No results yet. Be the first to take this quiz!
          </p>
        )}

        {rows !== null && rows.length > 0 && (
          <table className="mt-6 w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-2 font-semibold">Rank</th>
                <th className="py-2 pr-2 font-semibold">Student</th>
                <th className="py-2 pr-2 font-semibold">Score</th>
                <th className="py-2 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const isMe = user && row.username === user.username;
                return (
                  <tr
                    key={row.rank}
                    className={`border-b border-slate-100 last:border-0 dark:border-slate-800 ${
                      isMe ? "bg-indigo-50 font-bold dark:bg-indigo-500/10" : ""
                    }`}
                  >
                    <td className="py-3 pr-2">
                      {MEDALS[row.rank - 1] || (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-sm font-bold dark:bg-slate-700">
                          {row.rank}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-2">
                      {row.username}
                      {isMe && <span className="text-indigo-600"> (you)</span>}
                    </td>
                    <td className="py-3 pr-2 tabular-nums">
                      {row.score}/{row.total}
                    </td>
                    <td className="py-3 tabular-nums">
                      {formatTime(row.time_taken_seconds)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to={`/quizzes/${id}`}
            className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:brightness-110"
          >
            Take this Quiz
          </Link>
          <Link
            to="/quizzes"
            className="rounded-full border border-slate-300 px-6 py-3 font-semibold transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            All Quizzes
          </Link>
        </div>
      </div>
    </section>
  );
}
