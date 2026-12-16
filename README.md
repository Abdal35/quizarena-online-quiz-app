<p align="center">
  <img src="docs/assets/banner.svg" alt="QuizArena — Online Quiz App" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Django-5.2-092E20?style=for-the-badge&logo=django&logoColor=white" alt="Django">
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/Tailwind-CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/Tests-14%2F14%20Passing-22C55E?style=for-the-badge" alt="Tests">
</p>

<h1 align="center">QuizArena — Online Quiz App</h1>

<p align="center">
  Students log in, pick a quiz, answer questions before the timer runs out,<br>
  and instantly see their score, answer review, and leaderboard rank.
</p>

<p align="center">
  <a href="https://quizarena-ab62.onrender.com"><strong>Live Demo</strong></a> ·
  <a href="https://quizarena-ab62.onrender.com/admin-login"><strong>Admin Login</strong></a> ·
  <a href="#api-reference"><strong>API Reference</strong></a> ·
  <a href="#run-locally"><strong>Run Locally</strong></a>
</p>

> **Demo student account:** `ali` / `ali12345` — the free server sleeps when
> idle, so the first visit may take ~50 seconds to wake up.

---

## All Pages — Desktop Web Version

<p align="center">
  <img src="docs/assets/pages-poster.svg" alt="QuizArena — all pages, desktop web version" width="100%">
</p>

| Page | Route | Who | What it does |
| --- | --- | --- | --- |
| Home | `/` | Everyone | Hero, featured quizzes, how it works |
| Register / Login | `/register` · `/login` | Students | Create account, session login (case-insensitive username) |
| Quiz List | `/quizzes` | Students | All quizzes with category filter |
| Quiz Detail | `/quizzes/:id` | Students | Rules, question count, time limit |
| Play Quiz | `/quizzes/:id/play` | Students | One question at a time, countdown timer, auto-submit |
| Result | `/result` | Students | Score, percentage, pass/fail, answer review |
| Leaderboard | `/quizzes/:id/leaderboard` | Students | Top 10 — highest score, then fastest time |
| My Results | `/my-results` | Students | Personal attempt history |
| Admin Login | `/admin-login` | Admin only | Separate admin sign-in (student accounts rejected) |
| Admin Panel | `/admin-panel` | Admin only | Dashboard, quizzes, time limits, results, users |

---

## Features

| Area | Features |
| --- | --- |
| Student | Register / login / logout, category filter, dark mode, 30-day session |
| Quiz Play | 4 choices per question, Next/Previous, question dots, timer auto-submit at zero |
| Results | Backend-calculated score, 50% pass rule, correct-answer review, retake keeps best score |
| Leaderboard | Top 10 per quiz, sorted by score then shortest time |
| Admin Panel | Stats dashboard, quiz/question/category CRUD, per-quiz time limit (presets or custom), results management, fixed sidebar with color schemes |
| User Management | Create / edit user, change role, reset password, activate/deactivate login, delete user |
| Security | `is_correct` never sent before submit, score calculated only on backend, staff-only admin APIs |

Demo content: **8 quizzes · 80 questions** — Python, Math, General Knowledge,
Web, English Grammar, Science, Computer Basics, Pakistan Studies.

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Student / Admin Browser"]
        React["React + Vite + Tailwind<br/>React Router - Axios - Framer Motion"]
    end
    subgraph Server["Django Server - one Docker service"]
        API["Plain Django Views<br/>JsonResponse API"]
        Auth["Session Authentication<br/>plus CSRF"]
        Static["WhiteNoise<br/>Serves React Build"]
    end
    DB[("Database<br/>Categories - Quizzes - Questions<br/>Choices - Results - Users")]
    React -->|"Axios /api/* + CSRF header"| API
    API --> Auth
    API --> DB
    Static --> React
```

```mermaid
erDiagram
    CATEGORY ||--o{ QUIZ : contains
    QUIZ ||--o{ QUESTION : has
    QUESTION ||--o{ CHOICE : has
    USER ||--o{ RESULT : earns
    QUIZ ||--o{ RESULT : receives
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React + Vite, React Router, Axios, Framer Motion |
| Styling | Tailwind CSS (responsive, dark mode) |
| Backend | Django 5 — plain `JsonResponse` views, session auth, no REST framework |
| Database | PostgreSQL on Render (permanent); SQLite fallback for local dev |
| Serving | Gunicorn + WhiteNoise |
| Deployment | Docker on Render — one service for frontend + API |

---

## API Reference

### Student API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/csrf/` | Set CSRF cookie |
| `POST` | `/api/register/` | Create account (auto-login) |
| `POST` | `/api/login/` · `/api/logout/` | Session login / logout |
| `GET` | `/api/me/` | Current user (`username`, `is_staff`) |
| `GET` | `/api/categories/` | List categories |
| `GET` | `/api/quizzes/?category=` | List quizzes, optional filter |
| `GET` | `/api/quizzes/:id/` | Quiz + questions (never sends `is_correct`) |
| `POST` | `/api/quizzes/:id/submit/` | Submit answers, backend calculates score |
| `GET` | `/api/quizzes/:id/leaderboard/` | Top 10 results |
| `GET` | `/api/my-results/` | Logged-in student's results |

### Admin API (staff only)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/stats/` | Dashboard totals + recent results |
| `GET/POST` | `/api/admin/categories/` | List / create categories |
| `PUT/DELETE` | `/api/admin/categories/:id/` | Update / delete category |
| `GET/POST` | `/api/admin/quizzes/` | List / create quizzes |
| `GET/PUT/DELETE` | `/api/admin/quizzes/:id/` | Detail, update (incl. time limit), delete |
| `POST` | `/api/admin/quizzes/:id/questions/` | Add question with 4 choices |
| `PUT/DELETE` | `/api/admin/questions/:id/` | Update / delete question |
| `GET` | `/api/admin/results/` | All student results |
| `PUT/DELETE` | `/api/admin/results/:id/` | Edit / delete a result |
| `GET/POST` | `/api/admin/users/` | List / create users |
| `PUT/DELETE` | `/api/admin/users/:id/` | Edit, activate/deactivate, delete user |

---

## Run Locally

```bash
# Backend — http://localhost:8000
cd backend
python -m venv venv
source venv/bin/activate        # Windows: .\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_quizzes --with-demo-users
python manage.py runserver
```

```bash
# Frontend — http://localhost:5173 (proxies /api to Django, no CORS)
cd frontend
npm install
npm run dev
```

```bash
# Tests
cd backend && python manage.py test quiz   # 14 tests
```

---

## Project Structure

```text
online-quiz-app/
├── backend/
│   ├── backend/            # Django settings, URLs, WSGI
│   ├── quiz/               # Models, views, tests, seed command
│   └── requirements.txt
├── frontend/src/           # Pages, components, AuthContext, Axios setup
├── docs/assets/            # Banner + pages poster
├── Dockerfile              # Frontend build + Django in one image
├── entrypoint.sh           # Migrate, seed, create admin, start Gunicorn
└── render.yaml             # Render deployment blueprint
```

---

## Deployment

One Docker service on Render: Node builds the React frontend, then
Django + Gunicorn serves the frontend, API, and admin panel from a
single origin — https://quizarena-ab62.onrender.com

**Permanent database:** a Render PostgreSQL database (`quizarena-db`,
Singapore) is connected through `DATABASE_URL`. Everything is saved in
it — users (username, email, securely hashed password), quizzes,
questions, choices, results, and leaderboards. When a user logs in
again, all their details are exactly as they left them; nothing has to
be set up again after a restart or sleep.

Environment variables: `DJANGO_SECRET_KEY`, `ADMIN_PASSWORD`,
`DATABASE_URL`.

---

## Author

**Muhammad Abdal** — BS IT, IUB Bahawalnagar
