import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import api, { errorMessage } from "../api/axios.js";
import { formatTime } from "../components/Timer.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:focus:ring-indigo-900";
const cardClass =
  "rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800";

// Professional solid buttons for the admin panel only.
function Button({ children, variant = "primary", className = "", ...props }) {
  const styles = {
    primary:
      "bg-[var(--qa-accent,#4f46e5)] text-white hover:brightness-110 disabled:opacity-50",
    outline:
      "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-50",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// Minimal line icons (no emojis) for a professional admin interface.
const ICON_PATHS = {
  dashboard: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  quizzes: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  categories: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  results: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
};

function Icon({ name, className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

const TABS = [
  { id: "dashboard", icon: "dashboard", label: "Dashboard", hint: "Overview & stats" },
  { id: "quizzes", icon: "quizzes", label: "Quizzes", hint: "Quizzes & questions" },
  { id: "categories", icon: "categories", label: "Categories", hint: "Group your quizzes" },
  { id: "results", icon: "results", label: "Results", hint: "Student scores" },
  { id: "users", icon: "users", label: "Users", hint: "Registered students" },
];

const emptyChoices = () => [
  { text: "", is_correct: true },
  { text: "", is_correct: false },
  { text: "", is_correct: false },
  { text: "", is_correct: false },
];


// Admin panel color schemes — admin picks one, it is remembered.
const COLOR_SCHEMES = [
  { id: "indigo", name: "Indigo", accent: "#4f46e5", deep: "#1e1b4b" },
  { id: "emerald", name: "Emerald", accent: "#059669", deep: "#022c22" },
  { id: "violet", name: "Violet", accent: "#7c3aed", deep: "#2e1065" },
  { id: "rose", name: "Rose", accent: "#e11d48", deep: "#4c0519" },
  { id: "amber", name: "Amber", accent: "#d97706", deep: "#451a03" },
  { id: "sky", name: "Sky", accent: "#0284c7", deep: "#082f49" },
];

export default function AdminPanel() {
  const { user } = useAuth();
  const [tab, setTab] = useState("dashboard");
  const [quizSearch, setQuizSearch] = useState("");
  const [quizCategoryFilter, setQuizCategoryFilter] = useState("");
  const [listSearch, setListSearch] = useState("");
  const [stats, setStats] = useState(null);
  const [categories, setCategories] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);

  const [quizForm, setQuizForm] = useState({
    title: "",
    description: "",
    category_id: "",
    time_limit_minutes: 10,
  });
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null); // with questions
  const [timeEdits, setTimeEdits] = useState({}); // quizId -> minutes being typed
  const [schemeId, setSchemeId] = useState(
    () => localStorage.getItem("quizarena-admin-scheme") || "indigo"
  );
  const scheme =
    COLOR_SCHEMES.find((item) => item.id === schemeId) || COLOR_SCHEMES[0];
  function pickScheme(id) {
    setSchemeId(id);
    localStorage.setItem("quizarena-admin-scheme", id);
  }
  const [editingUser, setEditingUser] = useState(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({
    username: "", email: "", password: "", is_staff: false, is_active: true,
  });
  const [editingResult, setEditingResult] = useState(null);
  const [resultForm, setResultForm] = useState({
    score: 0, total: 10, time_taken_seconds: 0,
  });
  const [userForm, setUserForm] = useState({
    username: "",
    email: "",
    is_staff: false,
    is_active: true,
    new_password: "",
  });

  const [questionForm, setQuestionForm] = useState({
    text: "",
    choices: emptyChoices(),
  });
  const [editingQuestion, setEditingQuestion] = useState(null);

  const loadAll = useCallback(async () => {
    try {
      const [statsRes, catRes, quizRes, resultRes, userRes] = await Promise.all([
        api.get("/admin/stats/"),
        api.get("/admin/categories/"),
        api.get("/admin/quizzes/"),
        api.get("/admin/results/"),
        api.get("/admin/users/"),
      ]);
      setStats(statsRes.data);
      setCategories(catRes.data);
      setQuizzes(quizRes.data);
      setResults(resultRes.data);
      setUsers(userRes.data);
    } catch (err) {
      setError(errorMessage(err, "Could not load the admin panel."));
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function flash(message) {
    setNotice(message);
    setError("");
    setTimeout(() => setNotice(""), 3500);
  }

  async function run(action, successMessage) {
    try {
      await action();
      flash(successMessage);
      await loadAll();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    }
  }

  // ---------------------------------------------------------- categories
  async function saveCategory(event) {
    event.preventDefault();
    const ok = await run(
      () =>
        editingCategory
          ? api.put(`/admin/categories/${editingCategory.id}/`, {
              name: categoryName,
            })
          : api.post("/admin/categories/", { name: categoryName }),
      editingCategory ? "Category updated." : "Category added."
    );
    if (ok) {
      setCategoryName("");
      setEditingCategory(null);
    }
  }

  // -------------------------------------------------------------- quizzes
  async function saveQuiz(event) {
    event.preventDefault();
    const payload = {
      ...quizForm,
      category_id: Number(quizForm.category_id),
      time_limit_minutes: Number(quizForm.time_limit_minutes),
    };
    const ok = await run(
      () =>
        editingQuiz
          ? api.put(`/admin/quizzes/${editingQuiz.id}/`, payload)
          : api.post("/admin/quizzes/", payload),
      editingQuiz ? "Quiz updated." : "Quiz created. Now add its questions."
    );
    if (ok) {
      setQuizForm({ title: "", description: "", category_id: "", time_limit_minutes: 10 });
      setEditingQuiz(null);
    }
  }

  async function createUser(event) {
    event.preventDefault();
    const ok = await run(
      () => api.post("/admin/users/", newUser),
      `User "${newUser.username}" created.`
    );
    if (ok) {
      setShowAddUser(false);
      setNewUser({ username: "", email: "", password: "", is_staff: false, is_active: true });
    }
  }

  function startEditResult(r) {
    setEditingResult(r);
    setResultForm({
      score: r.score, total: r.total, time_taken_seconds: r.time_taken_seconds,
    });
  }

  async function saveResult(event) {
    event.preventDefault();
    const ok = await run(
      () => api.put(`/admin/results/${editingResult.id}/`, resultForm),
      "Result updated."
    );
    if (ok) setEditingResult(null);
  }

  function startEditUser(u) {
    setEditingUser(u);
    setUserForm({
      username: u.username,
      email: u.email || "",
      is_staff: u.is_staff,
      is_active: u.is_active,
      new_password: "",
    });
  }

  async function saveUser(event) {
    event.preventDefault();
    const ok = await run(
      () => api.put(`/admin/users/${editingUser.id}/`, userForm),
      `User "${userForm.username}" updated.`
    );
    if (ok) setEditingUser(null);
  }

  // Quick activate / deactivate from the users list.
  function toggleUserActive(u) {
    run(
      () =>
        api.put(`/admin/users/${u.id}/`, {
          username: u.username,
          email: u.email || "",
          is_staff: u.is_staff,
          is_active: !u.is_active,
        }),
      u.is_active
        ? `"${u.username}" deactivated — they cannot log in now.`
        : `"${u.username}" activated — they can log in again.`
    );
  }

  // Adjust one quiz's time limit directly from the list.
  async function saveQuizTime(quiz) {
    const minutes = Number(timeEdits[quiz.id] ?? quiz.time_limit_minutes);
    if (!minutes || minutes < 1) {
      setError("Time must be at least 1 minute.");
      return;
    }
    const ok = await run(
      () =>
        api.put(`/admin/quizzes/${quiz.id}/`, {
          title: quiz.title,
          description: quiz.description,
          category_id: quiz.category_id,
          time_limit_minutes: minutes,
        }),
      `"${quiz.title}" time set to ${minutes} minute${minutes === 1 ? "" : "s"}.`
    );
    if (ok) {
      setTimeEdits((prev) => {
        const next = { ...prev };
        delete next[quiz.id];
        return next;
      });
    }
  }

  async function openQuiz(quiz) {
    try {
      const { data } = await api.get(`/admin/quizzes/${quiz.id}/`);
      setSelectedQuiz(data);
      setEditingQuestion(null);
      setQuestionForm({ text: "", choices: emptyChoices() });
    } catch (err) {
      setError(errorMessage(err, "Could not open this quiz."));
    }
  }

  async function refreshSelectedQuiz() {
    if (!selectedQuiz) return;
    const { data } = await api.get(`/admin/quizzes/${selectedQuiz.id}/`);
    setSelectedQuiz(data);
  }

  // ------------------------------------------------------------ questions
  async function saveQuestion(event) {
    event.preventDefault();
    if (!selectedQuiz) return;
    const ok = await run(
      () =>
        editingQuestion
          ? api.put(`/admin/questions/${editingQuestion.id}/`, questionForm)
          : api.post(`/admin/quizzes/${selectedQuiz.id}/questions/`, questionForm),
      editingQuestion ? "Question updated." : "Question added."
    );
    if (ok) {
      setQuestionForm({ text: "", choices: emptyChoices() });
      setEditingQuestion(null);
      await refreshSelectedQuiz();
    }
  }

  function editQuestion(question) {
    setEditingQuestion(question);
    const choices = question.choices.map((c) => ({
      text: c.text,
      is_correct: c.is_correct,
    }));
    while (choices.length < 4) choices.push({ text: "", is_correct: false });
    setQuestionForm({ text: question.text, choices });
  }

  // ------------------------------------------------------------------ UI
  const statCards = stats
    ? [
        { icon: "users", label: "Users", value: stats.total_users, tile: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400" },
        { icon: "categories", label: "Categories", value: stats.total_categories, tile: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400" },
        { icon: "quizzes", label: "Quizzes", value: stats.total_quizzes, tile: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400" },
        { icon: "quizzes", label: "Questions", value: stats.total_questions, tile: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400" },
        { icon: "results", label: "Results", value: stats.total_results, tile: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400" },
      ]
    : [];

  const tabCounts = {
    quizzes: quizzes.length,
    categories: categories.length,
    results: results.length,
    users: users.length,
  };

  const filteredQuizzes = quizzes.filter(
    (quiz) =>
      quiz.title.toLowerCase().includes(quizSearch.trim().toLowerCase()) &&
      (!quizCategoryFilter || quiz.category === quizCategoryFilter)
  );
  const filteredResults = results.filter((r) =>
    `${r.username} ${r.quiz_title}`
      .toLowerCase()
      .includes(listSearch.trim().toLowerCase())
  );
  const filteredUsers = users.filter((u) =>
    `${u.username} ${u.email}`.toLowerCase().includes(listSearch.trim().toLowerCase())
  );

  const activeTab = TABS.find((item) => item.id === tab);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative left-1/2 w-[100vw] max-w-[1400px] -translate-x-1/2 px-4 py-6 sm:px-6"
      style={{ "--qa-accent": scheme.accent }}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[264px_1fr]">
        {/* Dark professional sidebar */}
        <aside
          className="sticky top-4 z-40 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl text-white shadow-lg lg:top-6 lg:max-h-[calc(100vh-3rem)]"
          style={{
            background: `linear-gradient(165deg, ${scheme.deep} 0%, #0f172a 55%, ${scheme.accent}33 130%)`,
          }}
        >
          <div className="flex items-center gap-3 border-b border-white/10 p-5">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold"
              style={{ background: scheme.accent }}
            >
              Q
            </span>
            <div className="min-w-0">
              <p className="truncate font-bold leading-tight">QuizArena</p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">
                Administration
              </p>
            </div>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto p-3 lg:flex-col lg:overflow-visible">
            {TABS.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setListSearch("");
                }}
                style={
                  tab === item.id
                    ? { background: scheme.accent, boxShadow: `0 8px 20px -8px ${scheme.accent}` }
                    : undefined
                }
                className={`flex min-w-fit items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition lg:min-w-0 ${
                  tab === item.id
                    ? "text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                <span className="flex-1">
                  <span className="block text-sm font-semibold leading-tight">
                    {item.label}
                  </span>
                  <span
                    className={`hidden text-xs lg:block ${
                      tab === item.id ? "text-white/80" : "text-slate-500"
                    }`}
                  >
                    {item.hint}
                  </span>
                </span>
                {tabCounts[item.id] !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                      tab === item.id
                        ? "bg-white/20 text-white"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {tabCounts[item.id]}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="hidden border-t border-white/10 p-5 lg:block">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold uppercase">
                {(user ? user.username : "a").slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {user ? user.username : "admin"}
                </p>
                <p className="text-xs text-slate-400">Administrator</p>
              </div>
              <span className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" />
            </div>
            <Link
              to="/quizzes"
              className="mt-4 flex items-center justify-center rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              View Website
            </Link>
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Color Scheme
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {COLOR_SCHEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.name}
                    aria-label={`${item.name} color scheme`}
                    onClick={() => pickScheme(item.id)}
                    className={`h-8 w-8 rounded-full transition ${
                      scheme.id === item.id
                        ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900"
                        : "ring-1 ring-white/25 hover:scale-110"
                    }`}
                    style={{ background: item.accent }}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Current: <span className="font-semibold text-white">{scheme.name}</span>
              </p>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-400">
              Tip: create a quiz, open its Questions, add 4 choices and mark
              the correct one — students see it instantly.
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          {/* Top bar */}
          <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl bg-white px-6 py-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <span
              className="hidden h-12 w-1.5 shrink-0 rounded-full sm:block"
              style={{ background: scheme.accent }}
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {activeTab ? activeTab.label : "Admin Panel"}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {activeTab ? activeTab.hint : ""} · Signed in as{" "}
                {user ? user.username : "admin"}
              </p>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 lg:hidden">
                {COLOR_SCHEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.name}
                    aria-label={`${item.name} color scheme`}
                    onClick={() => pickScheme(item.id)}
                    className={`h-6 w-6 rounded-full transition ${
                      scheme.id === item.id
                        ? "ring-2 ring-slate-900 ring-offset-2 dark:ring-white"
                        : "ring-1 ring-slate-300 hover:scale-110"
                    }`}
                    style={{ background: item.accent }}
                  />
                ))}
              </div>
              <Button onClick={() => setTab("quizzes")}>+ Add Quiz</Button>
              <Link
                to="/quizzes"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
              >
                View Website
              </Link>
            </div>
          </div>

      {error && (
        <p className="mb-5 rounded-2xl bg-red-50 px-4 py-3 font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}

      {/* ------------------------------------------------------ Dashboard */}
      {tab === "dashboard" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {statCards.map((card, index) => (
              <motion.button
                key={card.label}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() =>
                  setTab(
                    card.label === "Questions"
                      ? "quizzes"
                      : card.label.toLowerCase()
                  )
                }
                className="rounded-2xl border-t-4 border-t-[var(--qa-accent,#4f46e5)] bg-white p-5 text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 dark:ring-slate-800"
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.tile}`}>
                  <Icon name={card.icon} />
                </span>
                <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {card.value}
                </p>
                <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  {card.label}
                </p>
              </motion.button>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className={cardClass}>
              <h2 className="text-lg font-bold tracking-tight">Recent Results</h2>
              {stats?.recent_results.length ? (
                <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.recent_results.map((r) => (
                    <li key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
                      <span className="font-semibold">{r.username}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {r.quiz_title}
                      </span>
                      <span className="ml-auto font-bold tabular-nums">
                        {r.score}/{r.total}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-slate-500">
                  No results yet. Students' scores will appear here.
                </p>
              )}
            </div>

            <div className={cardClass}>
              <h2 className="text-lg font-bold tracking-tight">Quizzes Overview</h2>
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {(stats?.quizzes || []).map((quiz) => (
                  <li key={quiz.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="font-semibold">{quiz.title}</span>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {quiz.category}
                    </span>
                    <span className="ml-auto text-slate-500 dark:text-slate-400">
                      {quiz.question_count} Qs · {quiz.result_count} attempts
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- Quizzes */}
      {tab === "quizzes" && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[380px_1fr]">
          <form onSubmit={saveQuiz} className={cardClass}>
            <h2 className="text-lg font-bold tracking-tight">
              {editingQuiz ? "Edit Quiz" : "Add New Quiz"}
            </h2>
            <div className="mt-4 space-y-3">
              <input
                required
                className={inputClass}
                placeholder="Quiz title, e.g. Python Basics"
                value={quizForm.title}
                onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
              />
              <textarea
                className={inputClass}
                rows={2}
                placeholder="Description (optional)"
                value={quizForm.description}
                onChange={(e) =>
                  setQuizForm({ ...quizForm, description: e.target.value })
                }
              />
              <select
                required
                className={inputClass}
                value={quizForm.category_id}
                onChange={(e) =>
                  setQuizForm({ ...quizForm, category_id: e.target.value })
                }
              >
                <option value="">Choose category…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <label className="block text-sm font-semibold">
                Time limit (minutes)
                <input
                  type="number"
                  min="1"
                  required
                  className={`${inputClass} mt-1`}
                  value={quizForm.time_limit_minutes}
                  onChange={(e) =>
                    setQuizForm({ ...quizForm, time_limit_minutes: e.target.value })
                  }
                />
              </label>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {editingQuiz ? "Save Changes" : "Create Quiz"}
                </Button>
                {editingQuiz && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingQuiz(null);
                      setQuizForm({
                        title: "",
                        description: "",
                        category_id: "",
                        time_limit_minutes: 10,
                      });
                    }}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </form>

          <div className="space-y-4">
            <div className={`${cardClass} flex flex-wrap gap-3 !p-4`}>
              <input
                className={`${inputClass} min-w-[180px] flex-1`}
                placeholder="Search quiz by name…"
                value={quizSearch}
                onChange={(e) => setQuizSearch(e.target.value)}
              />
              <select
                className={`${inputClass} w-auto`}
                value={quizCategoryFilter}
                onChange={(e) => setQuizCategoryFilter(e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {filteredQuizzes.length === 0 && (
              <p className={`${cardClass} text-center text-slate-500`}>
                No quiz found. Try another search, or create a new quiz.
              </p>
            )}
            {filteredQuizzes.map((quiz) => (
              <div key={quiz.id} className={cardClass}>
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <h3 className="font-extrabold">{quiz.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {quiz.category} · {quiz.question_count} questions ·{" "}
                      {quiz.time_limit_minutes} min · {quiz.result_count} attempts
                    </p>
                  </div>
                  <div className="ml-auto flex flex-wrap gap-2">
                    <Button onClick={() => openQuiz(quiz)}>
                      {selectedQuiz?.id === quiz.id ? "Questions Open" : "Questions"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingQuiz(quiz);
                        setQuizForm({
                          title: quiz.title,
                          description: quiz.description,
                          category_id: quiz.category_id,
                          time_limit_minutes: quiz.time_limit_minutes,
                        });
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete "${quiz.title}" with all its questions and results?`
                          )
                        ) {
                          run(
                            () => api.delete(`/admin/quizzes/${quiz.id}/`),
                            "Quiz deleted."
                          ).then(() => {
                            if (selectedQuiz?.id === quiz.id) setSelectedQuiz(null);
                          });
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Time limit: adjust freely, preset or custom minutes */}
                <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100 dark:bg-slate-800/50 dark:ring-slate-800">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Time limit
                  </span>
                  <div className="flex overflow-hidden rounded-lg ring-1 ring-slate-300 dark:ring-slate-700">
                    {[5, 10, 15, 20, 30].map((preset) => {
                      const current = Number(
                        timeEdits[quiz.id] ?? quiz.time_limit_minutes
                      );
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setTimeEdits((prev) => ({
                              ...prev,
                              [quiz.id]: preset,
                            }))
                          }
                          className={`px-3 py-1.5 text-sm font-semibold transition ${
                            current === preset
                              ? "bg-[var(--qa-accent,#4f46e5)] text-white"
                              : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                          }`}
                        >
                          {preset}m
                        </button>
                      );
                    })}
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    Custom
                    <input
                      type="number"
                      min="1"
                      max="180"
                      className="w-20 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-indigo-900"
                      value={timeEdits[quiz.id] ?? quiz.time_limit_minutes}
                      onChange={(e) =>
                        setTimeEdits((prev) => ({
                          ...prev,
                          [quiz.id]: e.target.value,
                        }))
                      }
                    />
                    minutes
                  </label>
                  <Button
                    disabled={
                      Number(timeEdits[quiz.id] ?? quiz.time_limit_minutes) ===
                      quiz.time_limit_minutes
                    }
                    onClick={() => saveQuizTime(quiz)}
                  >
                    Save Time
                  </Button>
                </div>

                {selectedQuiz?.id === quiz.id && (
                  <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
                    <h4 className="font-bold">
                      Questions ({selectedQuiz.questions.length})
                    </h4>
                    <ol className="mt-3 space-y-3">
                      {selectedQuiz.questions.map((question, index) => (
                        <li
                          key={question.id}
                          className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60"
                        >
                          <div className="flex items-start gap-3">
                            <p className="font-semibold">
                              {index + 1}. {question.text}
                            </p>
                            <div className="ml-auto flex shrink-0 gap-2">
                              <button
                                className="text-sm font-semibold text-indigo-600 hover:underline"
                                onClick={() => editQuestion(question)}
                              >
                                Edit
                              </button>
                              <button
                                className="text-sm font-semibold text-red-600 hover:underline"
                                onClick={() => {
                                  if (window.confirm("Delete this question?")) {
                                    run(
                                      () =>
                                        api.delete(
                                          `/admin/questions/${question.id}/`
                                        ),
                                      "Question deleted."
                                    ).then(refreshSelectedQuiz);
                                  }
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                            {question.choices.map((choice) => (
                              <li
                                key={choice.id}
                                className={
                                  choice.is_correct
                                    ? "font-bold text-green-600 dark:text-green-400"
                                    : "text-slate-600 dark:text-slate-300"
                                }
                              >
                                {choice.is_correct ? "✓" : "•"} {choice.text}
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ol>

                    <form
                      onSubmit={saveQuestion}
                      className="mt-5 rounded-2xl border border-dashed border-slate-300 p-4 dark:border-slate-700"
                    >
                      <h4 className="font-bold">
                        {editingQuestion ? "Edit Question" : "Add Question"}
                      </h4>
                      <input
                        required
                        className={`${inputClass} mt-3`}
                        placeholder="Question text"
                        value={questionForm.text}
                        onChange={(e) =>
                          setQuestionForm({ ...questionForm, text: e.target.value })
                        }
                      />
                      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                        Write 4 choices and select the correct one:
                      </p>
                      <div className="mt-2 space-y-2">
                        {questionForm.choices.map((choice, index) => (
                          <div key={index} className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="correct-choice"
                              checked={choice.is_correct}
                              onChange={() =>
                                setQuestionForm({
                                  ...questionForm,
                                  choices: questionForm.choices.map((c, i) => ({
                                    ...c,
                                    is_correct: i === index,
                                  })),
                                })
                              }
                              className="h-5 w-5 accent-indigo-600"
                              aria-label={`Choice ${index + 1} is correct`}
                            />
                            <input
                              required
                              className={inputClass}
                              placeholder={`Choice ${index + 1}`}
                              value={choice.text}
                              onChange={(e) =>
                                setQuestionForm({
                                  ...questionForm,
                                  choices: questionForm.choices.map((c, i) =>
                                    i === index ? { ...c, text: e.target.value } : c
                                  ),
                                })
                              }
                            />
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 flex gap-2">
                        <Button type="submit">
                          {editingQuestion ? "Save Question" : "Add Question"}
                        </Button>
                        {editingQuestion && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setEditingQuestion(null);
                              setQuestionForm({ text: "", choices: emptyChoices() });
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </form>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------- Categories */}
      {tab === "categories" && (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[380px_1fr]">
          <form onSubmit={saveCategory} className={cardClass}>
            <h2 className="text-lg font-bold tracking-tight">
              {editingCategory ? "Edit Category" : "Add Category"}
            </h2>
            <input
              required
              className={`${inputClass} mt-4`}
              placeholder="Category name, e.g. Science"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
            />
            <div className="mt-4 flex gap-2">
              <Button type="submit" className="flex-1">
                {editingCategory ? "Save Changes" : "Add Category"}
              </Button>
              {editingCategory && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryName("");
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>

          <div className={cardClass}>
            <h2 className="text-lg font-bold tracking-tight">All Categories</h2>
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {categories.map((category) => (
                <li key={category.id} className="flex items-center gap-3 py-3">
                  <span className="font-semibold">{category.name}</span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {category.quiz_count} quizzes
                  </span>
                  <div className="ml-auto flex gap-3">
                    <button
                      className="text-sm font-semibold text-indigo-600 hover:underline"
                      onClick={() => {
                        setEditingCategory(category);
                        setCategoryName(category.name);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      className="text-sm font-semibold text-red-600 hover:underline"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete category "${category.name}"? Its quizzes, questions and results will also be deleted.`
                          )
                        ) {
                          run(
                            () => api.delete(`/admin/categories/${category.id}/`),
                            "Category deleted."
                          );
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- Results */}
      {tab === "results" && (
        <div className="space-y-6">
          {editingResult && (
            <form onSubmit={saveResult} className={cardClass}>
              <h2 className="text-lg font-bold tracking-tight">
                Edit Result — {editingResult.username} · {editingResult.quiz_title}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-semibold">Score</label>
                  <input type="number" min="0" className={inputClass} required
                    value={resultForm.score}
                    onChange={(e) => setResultForm({ ...resultForm, score: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Total Questions</label>
                  <input type="number" min="1" className={inputClass} required
                    value={resultForm.total}
                    onChange={(e) => setResultForm({ ...resultForm, total: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Time Taken (seconds)</label>
                  <input type="number" min="0" className={inputClass} required
                    value={resultForm.time_taken_seconds}
                    onChange={(e) => setResultForm({ ...resultForm, time_taken_seconds: e.target.value })} />
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button type="submit">Update Result</Button>
                <Button type="button" variant="outline" onClick={() => setEditingResult(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        <div className={`${cardClass} overflow-x-auto`}>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold tracking-tight">Student Results</h2>
            <input
              className={`${inputClass} ml-auto w-auto min-w-[200px]`}
              placeholder="Search student or quiz…"
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
            />
          </div>
          {filteredResults.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No results yet.</p>
          ) : (
            <table className="mt-4 w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-400 dark:bg-slate-800/60">
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Student</th>
                  <th className="py-2 pr-3 font-semibold">Quiz</th>
                  <th className="py-2 pr-3 font-semibold">Score</th>
                  <th className="py-2 pr-3 font-semibold">Time</th>
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                  >
                    <td className="py-2.5 pr-3 font-semibold">{r.username}</td>
                    <td className="py-2.5 pr-3">{r.quiz_title}</td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      {r.score}/{r.total} ({r.percentage}%)
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">
                      {formatTime(r.time_taken_seconds)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500 dark:text-slate-400">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-2.5">
                      <button
                        className="mr-3 font-semibold text-[var(--qa-accent,#4f46e5)] hover:underline"
                        onClick={() => startEditResult(r)}
                      >
                        Edit
                      </button>
                      <button
                        className="font-semibold text-red-600 hover:underline"
                        onClick={() => {
                          if (window.confirm("Delete this result?")) {
                            run(
                              () => api.delete(`/admin/results/${r.id}/`),
                              "Result deleted."
                            );
                          }
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        </div>
      )}

      {/* ---------------------------------------------------------- Users */}
      {tab === "users" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create, edit, activate, deactivate or delete any user.
            </p>
            <Button className="ml-auto" onClick={() => setShowAddUser((v) => !v)}>
              {showAddUser ? "Close" : "+ Add User"}
            </Button>
          </div>

          {showAddUser && (
            <form onSubmit={createUser} className={cardClass}>
              <h2 className="text-lg font-bold tracking-tight">Add New User</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold">Username</label>
                  <input className={inputClass} required value={newUser.username}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    placeholder="e.g. sara" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Email</label>
                  <input className={inputClass} type="email" value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    placeholder="student@example.com" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Password</label>
                  <input className={inputClass} type="password" required autoComplete="new-password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="Set a password for this user" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-semibold">Role</label>
                    <select className={inputClass}
                      value={newUser.is_staff ? "admin" : "student"}
                      onChange={(e) => setNewUser({ ...newUser, is_staff: e.target.value === "admin" })}>
                      <option value="student">Student</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-semibold">Status</label>
                    <select className={inputClass}
                      value={newUser.is_active ? "active" : "inactive"}
                      onChange={(e) => setNewUser({ ...newUser, is_active: e.target.value === "active" })}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button type="submit">Create User</Button>
                <Button type="button" variant="outline" onClick={() => setShowAddUser(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}

          {editingUser && (
            <form onSubmit={saveUser} className={cardClass}>
              <h2 className="text-lg font-bold tracking-tight">
                Edit User — {editingUser.username}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold">Username</label>
                  <input
                    className={inputClass}
                    required
                    value={userForm.username}
                    onChange={(e) =>
                      setUserForm({ ...userForm, username: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Email</label>
                  <input
                    className={inputClass}
                    type="email"
                    value={userForm.email}
                    onChange={(e) =>
                      setUserForm({ ...userForm, email: e.target.value })
                    }
                    placeholder="student@example.com"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Role</label>
                  <select
                    className={inputClass}
                    value={userForm.is_staff ? "admin" : "student"}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        is_staff: e.target.value === "admin",
                      })
                    }
                  >
                    <option value="student">Student</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold">Status</label>
                  <select
                    className={inputClass}
                    value={userForm.is_active ? "active" : "inactive"}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        is_active: e.target.value === "active",
                      })
                    }
                  >
                    <option value="active">Active (can log in)</option>
                    <option value="inactive">Inactive (cannot log in)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-semibold">
                    New Password{" "}
                    <span className="font-normal text-slate-400">
                      (leave empty to keep the old password)
                    </span>
                  </label>
                  <input
                    className={inputClass}
                    type="password"
                    autoComplete="new-password"
                    value={userForm.new_password}
                    onChange={(e) =>
                      setUserForm({ ...userForm, new_password: e.target.value })
                    }
                    placeholder="Only fill if resetting the password"
                  />
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button type="submit">Update User</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingUser(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}

          <div className={`${cardClass} overflow-x-auto`}>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-bold tracking-tight">Registered Users</h2>
              <input
                className={`${inputClass} ml-auto w-auto min-w-[200px]`}
                placeholder="Search user…"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
              />
            </div>
            <table className="mt-4 w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-400 dark:bg-slate-800/60">
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="px-3 py-2.5 font-semibold">Username</th>
                  <th className="px-3 py-2.5 font-semibold">Email</th>
                  <th className="px-3 py-2.5 font-semibold">Role</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-3 py-2.5 font-semibold">Quizzes Taken</th>
                  <th className="px-3 py-2.5 font-semibold">Joined</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isSelf = user && u.username === user.username;
                  return (
                    <tr
                      key={u.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-3 py-3 font-semibold">
                        {u.username}
                        {isSelf && (
                          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            You
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">{u.email || "—"}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            u.is_staff
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                              : "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                          }`}
                        >
                          {u.is_staff ? "Admin" : "Student"}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            u.is_active
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                              : "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              u.is_active ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                          {u.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-3 py-3 tabular-nums">{u.result_count}</td>
                      <td className="px-3 py-3 text-slate-500 dark:text-slate-400">
                        {new Date(u.date_joined).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditUser(u)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => toggleUserActive(u)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                              u.is_active
                                ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30"
                                : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30"
                            }`}
                          >
                            {u.is_active ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete user "${u.username}"? Their results will also be deleted.`
                                )
                              ) {
                                run(
                                  () => api.delete(`/admin/users/${u.id}/`),
                                  `User "${u.username}" deleted.`
                                );
                              }
                            }}
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500">
                No user found. Try another search.
              </p>
            )}
          </div>
        </div>
      )}
        </div>
      </div>

      {/* Success toast */}
      <AnimatePresence>
        {notice && (
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-xl ring-1 ring-white/20"
          >
            {notice}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
