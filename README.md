<p align="center">
  <img src="docs/assets/banner.svg" alt="QuizArena — Online Quiz App" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Django-5.2-092E20?style=for-the-badge&logo=django&logoColor=white" alt="Django">
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/Tailwind-CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/Tests-12%2F12%20Passing-22C55E?style=for-the-badge" alt="Tests">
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

## Website Pages

<p align="center">
  <img src="docs/assets/pages-poster.svg" alt="QuizArena website pages poster" width="100%">
</p>

| Page | Route | Who | What it does |
| --- | --- | --- | --- |
| Home | `/` | Everyone | Hero, featured quizzes, how it works |
| Register | `/register` | Guests | Create a student account |
| Login | `/login` | Students | Session login |
| Quiz List | `/quizzes` | Students | All quizzes with category filter |
| Quiz Detail | `/quizzes/:id` | Students | Rules, questions count, time limit |
| Play Quiz | `/quizzes/:id/play` | Students | One question at a time, countdown timer, auto-submit |
| Result | `/result` | Students | Score, percentage, pass/fail, answer review |
| Leaderboard | `/quizzes/:id/leaderboard` | Students | Top 10 — highest score, then fastest time |
| My Results | `/my-results` | Students | Personal attempt history |
| Admin Login | `/admin-login` | Admin only | Separate professional admin sign-in |
| Quiz Admin Panel | `/admin-panel` | Admin only | Dashboard, quizzes, time limits, results, users |
| Django Admin | `/admin/` | Admin only | Full database control with Unfold theme |

---

## Features

| Area | Features |
| --- | --- |
| Student | Register / login / logout, category filter, dark mode |
| Quiz Play | 4 choices per question, Next/Previous, question dots, timer auto-submit at zero |
| Results | Backend-calculated score, 50% pass rule, correct-answer review, retake keeps best score |
| Leaderboard | Top 10 per quiz, sorted by score then shortest time |
| Quiz Admin Panel | Stats dashboard, quiz/question/category CRUD, per-quiz time limit (5/10/15/20/30 min or custom), results management |
| User Management | Edit user, change role, reset password, activate/deactivate login, delete user |
| Django Admin | Professional Unfold theme, branded sidebar, search, filters, bulk activate/deactivate |
| Security | `is_correct` never sent before submit, score calculated only on backend, staff-only admin APIs |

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
        AdminUI["Django Admin<br/>Unfold Theme"]
        Static["WhiteNoise<br/>Serves React Build"]
    end
    DB[("SQLite Database<br/>Categories - Quizzes<br/>Questions - Choices - Results")]
    React -->|"Axios /api/* + CSRF header"| API
    API --> Auth
    API --> DB
    AdminUI --> DB
    Static --> React
```

### How a quiz attempt flows

```mermaid
sequenceDiagram
    actor Student
    participant React as React App
    participant Django as Django API
    participant DB as SQLite
    Student->>React: Login and choose a quiz
    React->>Django: GET /api/quizzes/:id/
    Django-->>React: Questions + choices (no is_correct)
    Student->>React: Answer questions before timer ends
    React->>Django: POST /api/quizzes/:id/submit/
    Django->>DB: Calculate score and save best result
    Django-->>React: Score, percentage, answer review
    React-->>Student: Result + leaderboard rank
```

### Data model

```mermaid
erDiagram
    CATEGORY ||--o{ QUIZ : contains
    QUIZ ||--o{ QUESTION : has
    QUESTION ||--o{ CHOICE : has
    USER ||--o{ RESULT : earns
    QUIZ ||--o{ RESULT : receives
    CATEGORY { string name }
    QUIZ { string title string description int time_limit_minutes }
    QUESTION { string text }
    CHOICE { string text boolean is_correct }
    RESULT { int score int total int time_taken_seconds datetime created_at }
```

---

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React + Vite | Fast single-page app |
| Styling | Tailwind CSS | Responsive, dark-mode-ready UI |
| Routing | React Router | Student and admin pages |
| HTTP | Axios | API calls with CSRF handling |
| Animation | Framer Motion | Smooth page/card transitions |
| Backend | Django 5 (no REST framework) | `JsonResponse` API + session auth |
| Admin Theme | Django Unfold | Professional Django admin panel |
| Database | SQLite | Simple, zero-config storage |
| Serving | Gunicorn + WhiteNoise | Production app + static files |
| Deployment | Docker + Render | One service for frontend and API |

---

## Demo Content

| Quiz | Category | Questions | Time |
| --- | --- | ---: | ---: |
| Python Basics | Programming | 10 | 10 min |
| Math Challenge | Mathematics | 10 | 15 min |
| General Knowledge | General | 10 | 10 min |
| Web Basics | Programming | 10 | 10 min |
| English Grammar | Language | 10 | 10 min |
| Science Explorer | Science | 10 | 10 min |
| Computer Basics | Computer Science | 10 | 10 min |
| Pakistan Studies | General | 10 | 10 min |

Seed it any time with:

```bash
python manage.py seed_quizzes --with-demo-users
```

---

## API Reference

### Student API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/csrf/` | Set CSRF cookie |
| `POST` | `/api/register/` | Create student account |
| `POST` | `/api/login/` | Session login |
| `POST` | `/api/logout/` | Session logout |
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
| `GET/PUT/DELETE` | `/api/admin/quizzes/:id/` | Quiz detail, update (incl. time limit), delete |
| `POST` | `/api/admin/quizzes/:id/questions/` | Add question with 4 choices |
| `PUT/DELETE` | `/api/admin/questions/:id/` | Update / delete question |
| `GET` | `/api/admin/results/` | All student results |
| `DELETE` | `/api/admin/results/:id/` | Delete a result |
| `GET` | `/api/admin/users/` | All users with role + active status |
| `PUT/DELETE` | `/api/admin/users/:id/` | Edit user / activate / deactivate / delete |

---

## Admin Panels

QuizArena ships with **two** professional admin panels:

| Panel | URL | Best for |
| --- | --- | --- |
| Quiz Admin Panel | `/admin-panel` | Day-to-day work: dashboard, quizzes, questions, time limits, results, user edit/activate/delete |
| Django Admin | `/admin/` | Full database control with the Unfold theme, bulk actions, groups and permissions |

Admin sign-in is separate from student login at
[`/admin-login`](https://quizarena-ab62.onrender.com/admin-login) — student
accounts are rejected there.

---

## Run Locally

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

### 2. Frontend — http://localhost:5173

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to Django on port 8000, so there are no CORS issues.

### Tests

```bash
cd backend
python manage.py test quiz
# Ran 12 tests — OK
```

---

## Project Structure

```text
online-quiz-app/
├── backend/
│   ├── backend/            # Django settings, URLs, WSGI
│   ├── quiz/
│   │   ├── models.py       # Category, Quiz, Question, Choice, Result
│   │   ├── views.py        # Student API + admin API (JsonResponse)
│   │   ├── admin.py        # Professional Django admin (Unfold)
│   │   ├── tests.py        # 12 API tests
│   │   └── management/     # seed_quizzes command
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── api/            # Axios + CSRF setup
│       ├── components/     # Navbar, Footer, ProtectedRoute
│       ├── context/        # AuthContext
│       └── pages/          # Home, Quizzes, Play, Result, Admin
├── docs/assets/            # Banner + pages poster (SVG)
├── Dockerfile              # Frontend build + Django in one image
├── entrypoint.sh           # Migrate, seed, create admin, start Gunicorn
└── render.yaml             # Render deployment blueprint
```

---

## Deployment

The app deploys as **one Docker service**: Node builds the React frontend,
then Django + Gunicorn serves the frontend, the API, and both admin panels
from a single origin.

| Setting | Value |
| --- | --- |
| Platform | Render (free Docker web service) |
| Live URL | https://quizarena-ab62.onrender.com |
| Region | Singapore |
| Admin password | Set via `ADMIN_PASSWORD` environment variable |
| Secret key | Set via `DJANGO_SECRET_KEY` environment variable |

> Note: the free instance sleeps when idle (~50s wake) and its SQLite
> database reseeds demo content on restart.

---

## Author

**Muhammad Abdal** — BS IT, IUB Bahawalnagar

Built from a product requirements document (PRD): plain Django backend,
React frontend, session authentication, and a complete quiz experience
with professional admin control.
