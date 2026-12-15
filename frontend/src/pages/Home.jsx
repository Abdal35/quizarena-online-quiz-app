import { motion } from "framer-motion";
import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

const FEATURES = [
  { icon: "⏱️", title: "Timer Challenge", text: "Beat the clock on each quiz" },
  { icon: "📊", title: "Instant Score", text: "Get immediate results and feedback" },
  { icon: "🏆", title: "Leaderboard", text: "Compete and track top scores" },
];

export default function Home() {
  const { user } = useAuth();
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-4xl py-12 text-center"
    >
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
        Test Your Knowledge,{" "}
        <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
          Win the Leaderboard
        </span>
      </h1>
      <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-500 dark:text-slate-400">
        Practice quizzes, challenge your skills, and climb the leaderboard with
        instant feedback and timed challenges.
      </p>
      <Link
        to={user ? "/quizzes" : "/register"}
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-3.5 font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:brightness-110"
      >
        → Start a Quiz
      </Link>

      <div className="mt-12 grid gap-4 text-left sm:grid-cols-3">
        {FEATURES.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.1 }}
            className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-xl dark:bg-amber-500/20">
              {feature.icon}
            </span>
            <h2 className="mt-3 font-bold">{feature.title}</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {feature.text}
            </p>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
