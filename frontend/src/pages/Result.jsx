import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";

export default function Result() {
  const location = useLocation();
  const { result, quizId, quizTitle } = location.state || {};
  const [shownScore, setShownScore] = useState(0);

  // Count the score up from 0 (PRD animation).
  useEffect(() => {
    if (!result) return;
    let value = 0;
    const step = Math.max(1, Math.round(result.score / 20));
    const timer = setInterval(() => {
      value += step;
      if (value >= result.score) {
        setShownScore(result.score);
        clearInterval(timer);
      } else {
        setShownScore(value);
      }
    }, 50);
    return () => clearInterval(timer);
  }, [result]);

  if (!result) {
    return <Navigate to="/quizzes" replace />;
  }

  return (
    <section className="mx-auto max-w-2xl py-10">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
      >
        <h1 className="text-2xl font-extrabold">{quizTitle}</h1>

        <div className="mx-auto mt-6 flex h-44 w-44 flex-col items-center justify-center rounded-full border-8 border-violet-600">
          <span className="text-5xl font-extrabold tabular-nums">
            {shownScore}/{result.total}
          </span>
          <span className="text-xl font-bold text-violet-600">
            {result.percentage}%
          </span>
        </div>

        <span
          className={`mt-5 inline-block rounded-full px-4 py-1.5 text-sm font-bold ${
            result.passed
              ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400"
              : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400"
          }`}
        >
          {result.passed ? "✓ Passed" : "Try again"}
        </span>
        <p className="mt-3 text-slate-500 dark:text-slate-400">
          {result.passed
            ? `Great job! You scored ${result.score} out of ${result.total}.`
            : `You scored ${result.score} out of ${result.total}. You need 50% to pass — try again!`}
        </p>
        {result.best_score > result.score && (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your best score on this quiz is still {result.best_score}/{result.total}.
          </p>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to={`/quizzes/${quizId}/leaderboard`}
            className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:brightness-110"
          >
            🏆 View Leaderboard
          </Link>
          <Link
            to="/quizzes"
            className="rounded-full border border-slate-300 px-6 py-3 font-semibold transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            More Quizzes
          </Link>
        </div>
      </motion.div>

      {result.review?.length > 0 && (
        <div className="mt-6 rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <h2 className="text-xl font-extrabold">Review your answers</h2>
          <ol className="mt-4 space-y-4">
            {result.review.map((item, index) => (
              <li
                key={item.question_id}
                className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60"
              >
                <p className="font-semibold">
                  {index + 1}. {item.question}{" "}
                  <span>{item.is_correct ? "✅" : "❌"}</span>
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Your answer: {item.your_choice || "— not answered —"}
                </p>
                {!item.is_correct && (
                  <p className="text-sm font-medium text-green-600 dark:text-green-400">
                    Correct answer: {item.correct_choice}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
