import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const CATEGORY_STYLES = {
  Python: "bg-indigo-600 text-white",
  Math: "bg-amber-500 text-white",
  "General Knowledge": "bg-slate-600 text-white",
  "Web Development": "bg-sky-600 text-white",
  English: "bg-rose-500 text-white",
  Science: "bg-emerald-600 text-white",
  "Computer Basics": "bg-cyan-700 text-white",
  "Pakistan Studies": "bg-green-700 text-white",
};

export default function QuizCard({ quiz }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
    >
      <span
        className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${
          CATEGORY_STYLES[quiz.category] || "bg-violet-600 text-white"
        }`}
      >
        {quiz.category}
      </span>
      <h3 className="mt-3 text-xl font-bold">{quiz.title}</h3>
      {quiz.description && (
        <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
          {quiz.description}
        </p>
      )}
      <div className="mt-4 flex gap-4 text-sm text-slate-600 dark:text-slate-300">
        <span>📄 {quiz.question_count} Questions</span>
        <span>⏱️ {quiz.time_limit_minutes} Minutes</span>
      </div>
      <Link
        to={`/quizzes/${quiz.id}`}
        className="mt-5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 py-2.5 text-center text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:brightness-110"
      >
        Start
      </Link>
    </motion.article>
  );
}
