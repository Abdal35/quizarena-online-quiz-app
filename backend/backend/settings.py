"""
Django settings for the QuizArena backend.

Plain Django only (no REST framework): views return JsonResponse and
login uses Django's built-in session authentication, per the PRD.
"""

import os
from pathlib import Path

from django.templatetags.static import static

BASE_DIR = Path(__file__).resolve().parent.parent

# Development key. In production set DJANGO_SECRET_KEY in the environment.
SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY",
    "django-insecure-quizarena-dev-key-change-me-in-production",
)

DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"

ALLOWED_HOSTS = [
    "localhost",
    "127.0.0.1",
    "[::1]",
    ".onrender.com",
] + [h.strip() for h in os.environ.get("ALLOWED_HOSTS", "").split(",") if h.strip()]

# Render terminates HTTPS at its proxy and forwards the original scheme.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
CSRF_TRUSTED_ORIGINS = [
    "https://*.onrender.com",
] + [
    o.strip() for o in os.environ.get("CSRF_TRUSTED_ORIGINS", "").split(",") if o.strip()
]

# In production Django also serves the built React app (frontend/dist),
# so the whole site is one service on one origin. In development the
# Vite dev server serves the frontend and proxies /api here instead.
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"

INSTALLED_APPS = [
    # Professional Django admin theme (must come before django.contrib.admin)
    "unfold",
    "unfold.contrib.filters",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "quiz",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "backend.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [FRONTEND_DIST] if FRONTEND_DIST.exists() else [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "backend.wsgi.application"
ASGI_APPLICATION = "backend.asgi.application"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Karachi"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
# Serve the React build's assets (JS/CSS) through WhiteNoise too.
WHITENOISE_ROOT = FRONTEND_DIST if FRONTEND_DIST.exists() else None
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage"
    },
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# The React app talks to Django through the Vite proxy, so the browser
# sees one origin and the session/CSRF cookies just work (no CORS needed).
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = False  # Axios must read the csrftoken cookie.


# ---------------------------------------------------------------------------
# Django admin panel (/admin/) — professional Unfold theme, QuizArena branded
# ---------------------------------------------------------------------------
UNFOLD = {
    "SITE_TITLE": "QuizArena Admin",
    "SITE_HEADER": "QuizArena",
    "SITE_SUBHEADER": "Administration",
    "SITE_URL": "/",
    "SITE_SYMBOL": "Q",
    "SHOW_HISTORY": True,
    # QuizArena customization: fixed always-visible sidebar with a
    # distinct dark gradient + color scheme picker (see quiz/static/quiz/)
    "STYLES": [
        lambda request: static("quiz/admin-custom.css"),
    ],
    "SCRIPTS": [
        lambda request: static("quiz/admin-custom.js"),
    ],
    "SHOW_VIEW_ON_SITE": True,
    "COLORS": {
        "primary": {
            "50": "238 242 255",
            "100": "224 231 255",
            "200": "199 210 254",
            "300": "165 180 252",
            "400": "129 140 248",
            "500": "99 102 241",
            "600": "79 70 229",
            "700": "67 56 202",
            "800": "55 48 163",
            "900": "49 46 129",
            "950": "30 27 75",
        },
    },
    "SIDEBAR": {
        "show_search": True,
        "show_all_applications": False,
        "navigation": [
            {
                "title": "Quiz Management",
                "separator": True,
                "items": [
                    {
                        "title": "Dashboard",
                        "icon": "dashboard",
                        "link": "/admin/",
                    },
                    {
                        "title": "Quizzes",
                        "icon": "quiz",
                        "link": "/admin/quiz/quiz/",
                    },
                    {
                        "title": "Questions",
                        "icon": "help",
                        "link": "/admin/quiz/question/",
                    },
                    {
                        "title": "Choices",
                        "icon": "checklist",
                        "link": "/admin/quiz/choice/",
                    },
                    {
                        "title": "Categories",
                        "icon": "folder",
                        "link": "/admin/quiz/category/",
                    },
                    {
                        "title": "Results",
                        "icon": "leaderboard",
                        "link": "/admin/quiz/result/",
                    },
                ],
            },
            {
                "title": "People & Access",
                "separator": True,
                "items": [
                    {
                        "title": "Users",
                        "icon": "people",
                        "link": "/admin/auth/user/",
                    },
                    {
                        "title": "Groups",
                        "icon": "groups",
                        "link": "/admin/auth/group/",
                    },
                ],
            },
            {
                "title": "QuizArena",
                "separator": True,
                "items": [
                    {
                        "title": "View Website",
                        "icon": "language",
                        "link": "/",
                    },
                    {
                        "title": "Quiz Admin Panel",
                        "icon": "tune",
                        "link": "/admin-panel",
                    },
                ],
            },
        ],
    },
}
