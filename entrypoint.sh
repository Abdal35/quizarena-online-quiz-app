#!/bin/sh
# Production start: prepare the database, seed demo quizzes, serve.
# On free hosting the disk is ephemeral, so this runs on every start
# and the demo content is always there.
set -e
cd "$(dirname "$0")/backend"

python manage.py migrate --noinput

# Seed quizzes + demo student. The admin account is only created when
# ADMIN_PASSWORD is set in the environment (never a known password live).
python manage.py seed_quizzes
python - <<'PY'
import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()
from django.contrib.auth.models import User

# Demo student for trying the site instantly (no admin rights).
if not User.objects.filter(username="ali").exists():
    User.objects.create_user("ali", "ali@mail.com", "ali12345")

admin_password = os.environ.get("ADMIN_PASSWORD", "")
if admin_password:
    admin, created = User.objects.get_or_create(
        username="admin", defaults={"email": "admin@example.com"}
    )
    admin.is_staff = True
    admin.is_superuser = True
    admin.set_password(admin_password)
    admin.save()
    print("Admin account ready (password from ADMIN_PASSWORD).")
PY

exec gunicorn backend.wsgi:application \
    --bind "0.0.0.0:${PORT:-8000}" \
    --workers 2 \
    --timeout 120
