# Online Quiz App — PRD Summary (from user, 2026-12-12)

Source: Claude artifact PRD pasted by user in chat.

## Stack (fixed by PRD)
- Frontend: React (Vite), Tailwind CSS, React Router, Axios, Framer Motion
- Backend: Plain Django (NO DRF), JsonResponse views, Django session auth, SQLite
- Vite proxy /api -> http://localhost:8000 (no CORS), Axios CSRF cookie/header

## Users
- Student: register, login, take quizzes, score, history, leaderboard
- Admin/teacher: Django admin /admin/ adds Category/Quiz/Question/Choice (Choice inline)

## Pages (8)
Home /, Register /register, Login /login, Quiz list /quizzes (login),
Quiz detail /quizzes/:id (login), Play /quizzes/:id/play (login),
Result /result (login), Leaderboard /quizzes/:id/leaderboard (login)
Nice-to-have: category filter, My Results, correct answers after submit, animations, dark mode

## Models (5 + User)
Category(name unique), Quiz(title, description, category FK, time_limit_minutes=10),
Question(quiz FK, text), Choice(question FK, text, is_correct),
Result(user FK, quiz FK, score, total, time_taken_seconds, created_at auto_now,
unique_together user+quiz; retake keeps higher score)

## API (11)
GET /api/csrf/, POST /api/register/, POST /api/login/, POST /api/logout/,
GET /api/me/, GET /api/categories/, GET /api/quizzes/ (?category=),
GET /api/quizzes/<id>/ (NO is_correct), POST /api/quizzes/<id>/submit/
(score on backend, pass >=50%), GET /api/quizzes/<id>/leaderboard/ (top10,
-score, time), GET /api/my-results/

## Play rules
One question at a time, 4 choices, Next/Previous, counter, countdown timer,
auto-submit at 0, score immediately after.

## Build order (PRD section 6)
1 Setup, 2 Auth, 3 Quiz list/detail, 4 Play+submit, 5 Result/leaderboard, 6 Polish/demo

## Design direction proposed 2026-12-12 (awaiting user confirmation)
Brand working name: QuizArena. Light background #F6F7FB, indigo #4F46E5 -> violet
gradient primary, amber accent for timer/score, dark navy navbar/text #0F172A,
rounded-2xl cards, soft shadows, category chips, progress bar on play screen.
