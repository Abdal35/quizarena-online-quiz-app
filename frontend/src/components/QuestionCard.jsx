import { motion } from "framer-motion";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

/** One question with its choices. The chosen answer grows and changes colour. */
export default function QuestionCard({ question, selectedChoiceId, onSelect }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 sm:p-8">
      <h2 className="text-xl font-bold sm:text-2xl">{question.text}</h2>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {question.choices.map((choice, index) => {
          const selected = choice.id === selectedChoiceId;
          return (
            <motion.button
              key={choice.id}
              type="button"
              onClick={() => onSelect(question.id, choice.id)}
              animate={{ scale: selected ? 1.03 : 1 }}
              whileTap={{ scale: 0.98 }}
              className={`flex items-center gap-3 rounded-full px-4 py-3 text-left font-medium transition ${
                selected
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30"
                  : "bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  selected
                    ? "bg-white/25 text-white"
                    : "bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {LETTERS[index]}
              </span>
              {choice.text}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
