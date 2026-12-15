import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import api, { errorMessage } from "../api/axios.js";

export default function QuizDetail() {
  const { id } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/quizzes/${id}/`)
      .then(({ data }) => setQuiz(data))
      .catch((err) => setError(errorMessage(err, "Could not load this quiz.")));
  }, [id]);

  if (error) {
    return (
      <p className="mx-auto mt-10 max-w-xl rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
        {error}
      </p>
    );
  }
  if (!quiz) {
    return <p className="py-16 text-center text-slate-500">Loading…</p>;
  }

  return (
    <section className="mx-auto max-w-2xl py-10">
      <div className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white">
          {quiz.category}
        </span>
        <h1 className="mt-4 text-3xl font-extrabold">{quiz.title}</h1>
        {quiz.description && (
          <p className="mt-2 text-slate-500 dark:text-slate-400">
            {quiz.description}
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-slate-100 p-4 text-center dark:bg-slate-800">
            <p className="text-2xl font-extrabold">{quiz.question_count}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Questions</p>
          </div>
          <div className="rounded-2xl bg-slate-100 p-4 text-center dark:bg-slate-800">
            <p className="text-2xl font-extrabold">{quiz.time_limit_minutes} min</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Time limit</p>
          </div>
        </div>

        <h2 className="mt-8 font-bold">Rules</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
          <li>One question at a time, with 4 choices and one correct answer.</li>
          <li>You can go back with Previous and change your answers.</li>
          <li>When the timer reaches zero, the quiz submits by itself.</li>
          <li>You pass with 50% or more. Your best score is kept.</li>
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to={`/quizzes/${quiz.id}/play`}
            className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-3 font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:brightness-110"
          >
            ▶ Start Quiz
          </Link>
          <Link
            to={`/quizzes/${quiz.id}/leaderboard`}
            className="rounded-full border border-slate-300 px-8 py-3 font-semibold transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            🏆 Leaderboard
          </Link>
        </div>
      </div>
    </section>
  );
}
