import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import api, { errorMessage } from "../api/axios.js";
import Button from "../components/Button.jsx";
import QuestionCard from "../components/QuestionCard.jsx";
import Timer from "../components/Timer.jsx";

export default function PlayQuiz() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: choiceId }
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const startedAtRef = useRef(null);
  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    api
      .get(`/quizzes/${id}/`)
      .then(({ data }) => {
        setQuiz(data);
        setSecondsLeft(data.time_limit_minutes * 60);
        startedAtRef.current = Date.now();
      })
      .catch((err) => setError(errorMessage(err, "Could not load this quiz.")));
  }, [id]);

  const submit = useCallback(async () => {
    if (submittedRef.current || !quiz) return;
    submittedRef.current = true;
    setSubmitting(true);
    const timeTaken = Math.round((Date.now() - startedAtRef.current) / 1000);
    const payload = {
      time_taken_seconds: timeTaken,
      answers: Object.entries(answersRef.current).map(([question, choice]) => ({
        question: Number(question),
        choice,
      })),
    };
    try {
      const { data } = await api.post(`/quizzes/${quiz.id}/submit/`, payload);
      navigate("/result", {
        replace: true,
        state: { result: data, quizId: quiz.id, quizTitle: quiz.title },
      });
    } catch (err) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(errorMessage(err, "Could not submit. Please try again."));
    }
  }, [quiz, navigate]);

  // Countdown timer: at zero the quiz submits by itself (PRD must-have).
  useEffect(() => {
    if (secondsLeft === null) return;
    if (secondsLeft <= 0) {
      submit();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, submit]);

  if (error && !quiz) {
    return (
      <p className="mx-auto mt-10 max-w-xl rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
        {error}
      </p>
    );
  }
  if (!quiz) {
    return <p className="py-16 text-center text-slate-500">Loading…</p>;
  }
  if (quiz.questions.length === 0) {
    return (
      <p className="py-16 text-center text-slate-500">
        This quiz has no questions yet.
      </p>
    );
  }

  const question = quiz.questions[current];
  const total = quiz.questions.length;
  const answeredCount = Object.keys(answers).length;
  const isLast = current === total - 1;

  function handleSubmitClick() {
    if (answeredCount < total) {
      const ok = window.confirm(
        `You answered ${answeredCount} of ${total} questions. Submit anyway?`
      );
      if (!ok) return;
    }
    submit();
  }

  return (
    <section className="mx-auto max-w-3xl py-8">
      <div className="rounded-3xl bg-[#14123a] px-6 py-5 text-white">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="font-bold">{quiz.title}</h1>
          <span className="text-sm text-slate-300">
            Question {current + 1} of {total}
          </span>
          <div className="ml-auto">
            <Timer secondsLeft={secondsLeft ?? 0} />
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-violet-500"
            animate={{ width: `${((current + 1) / total) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      <div className="mt-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={question.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.25 }}
          >
            <QuestionCard
              question={question}
              selectedChoiceId={answers[question.id]}
              onSelect={(questionId, choiceId) =>
                setAnswers((prev) => ({ ...prev, [questionId]: choiceId }))
              }
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Question dots: jump to any question, answered ones are filled. */}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {quiz.questions.map((item, index) => (
          <button
            key={item.id}
            onClick={() => setCurrent(index)}
            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${
              index === current
                ? "bg-indigo-600 text-white"
                : answers[item.id]
                  ? "bg-indigo-200 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200"
                  : "bg-white text-slate-500 ring-1 ring-slate-300 dark:bg-slate-900 dark:ring-slate-700"
            }`}
          >
            {index + 1}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-5 rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-6 flex items-center gap-3">
        <Button
          variant="outline"
          disabled={current === 0 || submitting}
          onClick={() => setCurrent((value) => value - 1)}
        >
          ← Previous
        </Button>
        <span className="mx-auto text-sm text-slate-500 dark:text-slate-400">
          {answeredCount} of {total} answered
        </span>
        {isLast ? (
          <Button disabled={submitting} onClick={handleSubmitClick}>
            {submitting ? "Submitting…" : "✓ Submit Quiz"}
          </Button>
        ) : (
          <>
            <Button
              disabled={submitting}
              onClick={() => setCurrent((value) => value + 1)}
            >
              Next →
            </Button>
            <Button variant="outline" disabled={submitting} onClick={handleSubmitClick}>
              Submit
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
