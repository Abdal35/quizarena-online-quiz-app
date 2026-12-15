# QuizArena production image: build the React app, then serve
# frontend + API together from Django (one service, one origin).

# ---- Stage 1: build frontend ----
FROM node:22-alpine AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---- Stage 2: Django runtime ----
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DJANGO_DEBUG=0
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ backend/
COPY --from=frontend-build /build/frontend/dist frontend/dist
COPY entrypoint.sh entrypoint.sh
RUN chmod +x entrypoint.sh && \
    cd backend && python manage.py collectstatic --noinput
EXPOSE 8000
CMD ["./entrypoint.sh"]
