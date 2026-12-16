# QuizArena — Online Quiz App

A website where students log in, pick a quiz, answer questions before a
timer runs out, and see their score and a leaderboard.
Built exactly to the PRD: plain Django (no REST framework) + React.

## Tech stack

| Part | Tool |
| --- | --- |
| Frontend | React (Vite), Tailwind CSS, React Router, Axios, Framer Motion |
| Backend | Django only, `JsonResponse` views, Django session login |
| Database | SQLite (`db.sqlite3`), Django's default |

The React app sends requests to the Django API (e.g. `GET /api/quizzes/`)
through the Vite proxy and gets JSON back.

## Features

- Register / login / logout (Django sessions, no tokens to store)
- Quiz list with category filter, quiz detail with rules
- Play: one question at a time, 4 choices, Next/Previous, question dots,
  countdown timer that **auto-submits at zero**
- Instant score, percentage, pass (50%+) or try again, answer review
- Leaderboard per quiz (top 10: highest score, then shortest time)
- My Results history, dark mode, Framer Motion animations
- Professional footer on every page (quick links, categories, how it works)
- In-app **Admin Panel** at `/admin-panel` (staff login): dashboard stats,
  manage categories, quizzes and questions/choices, view/delete results,
  see registered users. Django's built-in admin also remains at `/admin/`
- Admin adds categories, quizzes, questions and choices at `/admin/`
  (choices are edited inline on the question page)
- Retaking a quiz keeps your higher score

Security rules kept: the API never sends `is_correct` before submitting,
and the score is always calculated on the backend.

## Run it (two terminals)

### 1. Backend — http://localhost:8000

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1      # Windows PowerShell
# source venv/bin/activate       # macOS / Linux
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_quizzes --with-demo-users
python manage.py runserver
```

Demo accounts created by the seed command (local demo only):
`admin / admin12345` (admin panel) and `ali / ali12345` (student).
Seed quizzes (8 quizzes, 10 questions each): Python Basics,
Math Challenge, General Knowledge, Web Basics, English Grammar,
Science Explorer, Computer Basics, Pakistan Studies.

To make your own admin instead:
`python manage.py createsuperuser`, then add quizzes at
http://localhost:8000/admin/

### 2. Frontend — http://localhost:5173

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173, register or log in as `ali`, and start a quiz.

> Keep both servers running. If the frontend shows errors, check:
> is Django running on port 8000, is the `/api` proxy in
> `vite.config.js` (restart `npm run dev` after changing it), and for a
> 403 on POST, did the app call `/api/csrf/` first (it does on startup).

## Tests

```bash
cd backend
python manage.py test
```

Covers auth, the 401 login check, `is_correct` never being sent,
backend scoring, best-score-on-retake, leaderboard and my-results.

## Project structure

```
online-quiz-app/
  frontend/            React + Vite + Tailwind
    src/
      api/axios.js     one Axios setup with CSRF settings
      components/      Navbar, QuizCard, QuestionCard, Timer, Button...
      context/         AuthContext (who is logged in)
      pages/           Home, Register, Login, QuizList, QuizDetail,
                       PlayQuiz, Result, Leaderboard, MyResults
      App.jsx          routes
  backend/             Django + SQLite
    backend/           settings, root urls (/admin/, /api/)
    quiz/              models, admin, views (11 endpoints), urls,
                       utils (api_login_required), tests,
                       management/commands/seed_quizzes.py
```

## API (11 endpoints)

| # | Method | URL | Login | What it does |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/csrf/` | No | Sets the CSRF cookie |
| 2 | POST | `/api/register/` | No | Create a student account |
| 3 | POST | `/api/login/` | No | Log in (session cookie) |
| 4 | POST | `/api/logout/` | Yes | Log out |
| 5 | GET | `/api/me/` | Yes | Who is logged in |
| 6 | GET | `/api/categories/` | Yes | List of categories |
| 7 | GET | `/api/quizzes/` | Yes | List quizzes (`?category=1` filters) |
| 8 | GET | `/api/quizzes/<id>/` | Yes | One quiz + questions, no correct answers |
| 9 | POST | `/api/quizzes/<id>/submit/` | Yes | Send answers, get score + review |
| 10 | GET | `/api/quizzes/<id>/leaderboard/` | Yes | Top 10 for that quiz |
| 11 | GET | `/api/my-results/` | Yes | Your past results |
