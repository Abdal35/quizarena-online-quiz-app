"""
All 11 API endpoints from the PRD (section 5).

Plain Django views returning JsonResponse. Login uses Django sessions.

Three rules from the PRD:
1. Never send is_correct in quiz_detail.
2. The score is calculated here on the backend, never on the frontend.
3. Pass = 50% or more. Leaderboard: highest score, then shortest time.
"""

import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db.models import Count
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import Category, Choice, Quiz, Result
from .utils import api_login_required


def _json_body(request):
    """Parse a JSON request body. Returns (data, error_response)."""
    try:
        data = json.loads(request.body or b"{}")
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None, JsonResponse({"error": "Invalid JSON"}, status=400)
    if not isinstance(data, dict):
        return None, JsonResponse({"error": "Invalid JSON"}, status=400)
    return data, None


# ---------------------------------------------------------------- auth (1-5)


@ensure_csrf_cookie
@require_GET
def csrf(request):
    return JsonResponse({"ok": True})


@require_POST
def register(request):
    data, error = _json_body(request)
    if error:
        return error
    username = str(data.get("username", "")).strip()
    email = str(data.get("email", "")).strip()
    password = data.get("password", "")
    if not username or not password:
        return JsonResponse(
            {"error": "Username and password are required"}, status=400
        )
    if User.objects.filter(username=username).exists():
        return JsonResponse({"error": "This username is taken"}, status=400)
    try:
        validate_password(password)
    except ValidationError as exc:
        return JsonResponse({"error": " ".join(exc.messages)}, status=400)
    User.objects.create_user(username=username, email=email, password=password)
    return JsonResponse({"username": username}, status=201)


@require_POST
def login_view(request):
    data, error = _json_body(request)
    if error:
        return error
    user = authenticate(
        request, username=data.get("username"), password=data.get("password")
    )
    if user is None:
        return JsonResponse({"error": "Wrong username or password"}, status=400)
    login(request, user)
    return JsonResponse({"username": user.username})


@require_POST
@api_login_required
def logout_view(request):
    logout(request)
    return JsonResponse({"ok": True})


@require_GET
@api_login_required
def me(request):
    return JsonResponse({"username": request.user.username})


# ------------------------------------------------------------- quizzes (6-8)


@require_GET
@api_login_required
def categories(request):
    data = [
        {"id": category.id, "name": category.name}
        for category in Category.objects.all()
    ]
    return JsonResponse(data, safe=False)


@require_GET
@api_login_required
def quiz_list(request):
    quizzes = Quiz.objects.select_related("category").annotate(
        question_count=Count("questions")
    )
    category_id = request.GET.get("category")
    if category_id:
        quizzes = quizzes.filter(category_id=category_id)
    data = [
        {
            "id": quiz.id,
            "title": quiz.title,
            "description": quiz.description,
            "category": quiz.category.name,
            "category_id": quiz.category_id,
            "question_count": quiz.question_count,
            "time_limit_minutes": quiz.time_limit_minutes,
        }
        for quiz in quizzes
    ]
    return JsonResponse(data, safe=False)


@require_GET
@api_login_required
def quiz_detail(request, pk):
    quiz = get_object_or_404(
        Quiz.objects.select_related("category").prefetch_related(
            "questions__choices"
        ),
        pk=pk,
    )
    questions = []
    for question in quiz.questions.all():
        questions.append(
            {
                "id": question.id,
                "text": question.text,
                # only id and text, never is_correct
                "choices": [
                    {"id": c.id, "text": c.text} for c in question.choices.all()
                ],
            }
        )
    return JsonResponse(
        {
            "id": quiz.id,
            "title": quiz.title,
            "description": quiz.description,
            "category": quiz.category.name,
            "time_limit_minutes": quiz.time_limit_minutes,
            "question_count": len(questions),
            "questions": questions,
        }
    )


# ------------------------------------------------------------ submit (9)


@require_POST
@api_login_required
def submit_quiz(request, pk):
    quiz = get_object_or_404(
        Quiz.objects.prefetch_related("questions__choices"), pk=pk
    )
    data, error = _json_body(request)
    if error:
        return error
    answers = data.get("answers", [])
    if not isinstance(answers, list):
        return JsonResponse({"error": "answers must be a list"}, status=400)

    # The student's pick per question (first pick wins, duplicates ignored).
    picks = {}
    for answer in answers:
        if not isinstance(answer, dict):
            continue
        question_id = answer.get("question")
        if question_id not in picks:
            picks[question_id] = answer.get("choice")

    total = quiz.questions.count()
    score = 0
    review = []  # correct answers, revealed only AFTER submitting
    for question in quiz.questions.all():
        choices = list(question.choices.all())
        correct = next((c for c in choices if c.is_correct), None)
        picked_id = picks.get(question.id)
        picked = next((c for c in choices if c.id == picked_id), None)
        is_right = bool(picked and picked.is_correct)
        if is_right:
            score += 1
        review.append(
            {
                "question_id": question.id,
                "question": question.text,
                "your_choice": picked.text if picked else None,
                "correct_choice": correct.text if correct else None,
                "is_correct": is_right,
            }
        )

    try:
        time_taken = max(0, int(data.get("time_taken_seconds", 0)))
    except (TypeError, ValueError):
        time_taken = 0

    # One result per student per quiz; a retake keeps the higher score.
    result, created = Result.objects.get_or_create(
        user=request.user,
        quiz=quiz,
        defaults={
            "score": score,
            "total": total,
            "time_taken_seconds": time_taken,
        },
    )
    if not created and score > result.score:
        result.score = score
        result.total = total
        result.time_taken_seconds = time_taken
        result.save()

    percentage = round(score / total * 100) if total else 0
    return JsonResponse(
        {
            "score": score,
            "total": total,
            "percentage": percentage,
            "passed": percentage >= 50,
            "best_score": result.score,
            "review": review,
        }
    )


# ------------------------------------------------- leaderboard / history (10-11)


@require_GET
@api_login_required
def leaderboard(request, pk):
    quiz = get_object_or_404(Quiz, pk=pk)
    results = (
        Result.objects.filter(quiz=quiz)
        .select_related("user")
        .order_by("-score", "time_taken_seconds")[:10]
    )
    data = [
        {
            "rank": index + 1,
            "username": result.user.username,
            "score": result.score,
            "total": result.total,
            "time_taken_seconds": result.time_taken_seconds,
        }
        for index, result in enumerate(results)
    ]
    return JsonResponse(data, safe=False)


@require_GET
@api_login_required
def my_results(request):
    results = (
        Result.objects.filter(user=request.user)
        .select_related("quiz", "quiz__category")
        .order_by("-created_at")
    )
    data = [
        {
            "id": result.id,
            "quiz_id": result.quiz_id,
            "quiz_title": result.quiz.title,
            "category": result.quiz.category.name,
            "score": result.score,
            "total": result.total,
            "percentage": round(result.score / result.total * 100)
            if result.total
            else 0,
            "passed": bool(result.total and result.score / result.total >= 0.5),
            "time_taken_seconds": result.time_taken_seconds,
            "created_at": result.created_at.isoformat(),
        }
        for result in results
    ]
    return JsonResponse(data, safe=False)
