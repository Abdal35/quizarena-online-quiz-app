import { useEffect, useState } from "react";

import api, { errorMessage } from "../api/axios.js";
import QuizCard from "../components/QuizCard.jsx";

export default function QuizList() {
  const [quizzes, setQuizzes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null); // null = All
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/categories/")
      .then(({ data }) => setCategories(data))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    const url = selectedCategory
      ? `/quizzes/?category=${selectedCategory}`
      : "/quizzes/";
    api
      .get(url)
      .then(({ data }) => setQuizzes(data))
      .catch((err) => setError(errorMessage(err, "Could not load quizzes.")))
      .finally(() => setLoading(false));
  }, [selectedCategory]);

  const chipClass = (active) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold transition ${
      active
        ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/25"
        : "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
    }`;

  return (
    <section className="py-8">
      <h1 className="text-3xl font-extrabold">Choose Your Quiz</h1>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          className={chipClass(selectedCategory === null)}
          onClick={() => setSelectedCategory(null)}
        >
          All
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            className={chipClass(selectedCategory === category.id)}
            onClick={() => setSelectedCategory(category.id)}
          >
            {category.name}
          </button>
        ))}
      </div>

      {loading && <p className="py-16 text-center text-slate-500">Loading…</p>}
      {error && (
        <p className="mt-8 rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}
      {!loading && !error && quizzes.length === 0 && (
        <p className="py-16 text-center text-slate-500">
          No quizzes here yet. Ask your teacher to add one in the admin panel.
        </p>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {quizzes.map((quiz) => (
          <QuizCard key={quiz.id} quiz={quiz} />
        ))}
      </div>
    </section>
  );
}
