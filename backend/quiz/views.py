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
from django.views.decorators.http import (
    require_GET,
    require_http_methods,
    require_POST,
)

from .models import Category, Choice, Question, Quiz, Result
from .utils import api_admin_required, api_login_required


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
    # Usernames are case-insensitive: "Ali", "ALI" and "ali" are one account.
    username = str(data.get("username", "")).strip().lower()
    email = str(data.get("email", "")).strip()
    password = data.get("password", "")
    if not username or not password:
        return JsonResponse(
            {"error": "Username and password are required"}, status=400
        )
    if User.objects.filter(username__iexact=username).exists():
        return JsonResponse({"error": "This username is taken"}, status=400)
    try:
        validate_password(password)
    except ValidationError as exc:
        return JsonResponse({"error": " ".join(exc.messages)}, status=400)
    user = User.objects.create_user(username=username, email=email, password=password)
    login(request, user)  # straight into the app, session cookie set
    return JsonResponse(
        {"username": user.username, "is_staff": user.is_staff}, status=201
    )


@require_POST
def login_view(request):
    data, error = _json_body(request)
    if error:
        return error
    username = str(data.get("username", "")).strip()
    password = data.get("password", "")
    # Case-insensitive username lookup ("Ali" can log in as "ali").
    account = User.objects.filter(username__iexact=username).first()
    if account is None:
        return JsonResponse(
            {
                "error": "Account not found. Please register first — "
                "on the free demo server, old accounts are cleared "
                "when the server restarts."
            },
            status=400,
        )
    if not account.is_active:
        return JsonResponse(
            {"error": "This account is inactive. Please contact the admin."},
            status=400,
        )
    user = authenticate(request, username=account.username, password=password)
    if user is None:
        return JsonResponse({"error": "Wrong password. Please try again."}, status=400)
    login(request, user)
    return JsonResponse(
        {"username": user.username, "is_staff": user.is_staff}
    )


@require_POST
@api_login_required
def logout_view(request):
    logout(request)
    return JsonResponse({"ok": True})


@require_GET
@api_login_required
def me(request):
    return JsonResponse(
        {"username": request.user.username, "is_staff": request.user.is_staff}
    )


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


# ------------------------------------------------------- admin panel APIs
# Staff-only endpoints powering the in-app Admin Panel (/admin-panel).
# Unlike the student quiz_detail, these DO include is_correct so the
# teacher can edit questions and mark the right answer.


def _quiz_admin_dict(quiz):
    return {
        "id": quiz.id,
        "title": quiz.title,
        "description": quiz.description,
        "category_id": quiz.category_id,
        "category": quiz.category.name,
        "time_limit_minutes": quiz.time_limit_minutes,
        "question_count": quiz.questions.count(),
        "result_count": quiz.results.count(),
    }


def _validate_choices(choices):
    """Return an error message, or None when the choices are valid."""
    if not isinstance(choices, list) or len(choices) < 2:
        return "Add at least 2 choices"
    texts = [str(c.get("text", "")).strip() for c in choices if isinstance(c, dict)]
    if len(texts) != len(choices) or any(not text for text in texts):
        return "Every choice needs text"
    if sum(1 for c in choices if c.get("is_correct")) != 1:
        return "Mark exactly one choice as correct"
    return None


def _save_choices(question, choices):
    question.choices.all().delete()
    Choice.objects.bulk_create(
        [
            Choice(
                question=question,
                text=str(choice["text"]).strip(),
                is_correct=bool(choice.get("is_correct")),
            )
            for choice in choices
        ]
    )


@require_GET
@api_admin_required
def admin_stats(request):
    recent = (
        Result.objects.select_related("user", "quiz")
        .order_by("-created_at")[:8]
    )
    return JsonResponse(
        {
            "total_users": User.objects.count(),
            "total_categories": Category.objects.count(),
            "total_quizzes": Quiz.objects.count(),
            "total_questions": Question.objects.count(),
            "total_results": Result.objects.count(),
            "recent_results": [
                {
                    "id": r.id,
                    "username": r.user.username,
                    "quiz_title": r.quiz.title,
                    "score": r.score,
                    "total": r.total,
                    "created_at": r.created_at.isoformat(),
                }
                for r in recent
            ],
            "quizzes": [
                _quiz_admin_dict(quiz)
                for quiz in Quiz.objects.select_related("category").order_by(
                    "category__name", "title"
                )
            ],
        }
    )


@require_http_methods(["GET", "POST"])
@api_admin_required
def admin_categories(request):
    if request.method == "GET":
        return JsonResponse(
            [
                {
                    "id": c.id,
                    "name": c.name,
                    "quiz_count": c.quizzes.count(),
                }
                for c in Category.objects.all()
            ],
            safe=False,
        )
    data, error = _json_body(request)
    if error:
        return error
    name = str(data.get("name", "")).strip()
    if not name:
        return JsonResponse({"error": "Category name is required"}, status=400)
    if Category.objects.filter(name__iexact=name).exists():
        return JsonResponse({"error": "This category already exists"}, status=400)
    category = Category.objects.create(name=name)
    return JsonResponse(
        {"id": category.id, "name": category.name, "quiz_count": 0}, status=201
    )


@require_http_methods(["PUT", "DELETE"])
@api_admin_required
def admin_category_detail(request, pk):
    category = get_object_or_404(Category, pk=pk)
    if request.method == "DELETE":
        category.delete()  # cascades to its quizzes, questions and results
        return JsonResponse({"ok": True})
    data, error = _json_body(request)
    if error:
        return error
    name = str(data.get("name", "")).strip()
    if not name:
        return JsonResponse({"error": "Category name is required"}, status=400)
    if Category.objects.filter(name__iexact=name).exclude(pk=pk).exists():
        return JsonResponse({"error": "This category already exists"}, status=400)
    category.name = name
    category.save()
    return JsonResponse(
        {"id": category.id, "name": category.name, "quiz_count": category.quizzes.count()}
    )


def _quiz_from_payload(data):
    """Validate a quiz payload. Returns (fields, error_response)."""
    title = str(data.get("title", "")).strip()
    if not title:
        return None, JsonResponse({"error": "Quiz title is required"}, status=400)
    category = Category.objects.filter(pk=data.get("category_id")).first()
    if category is None:
        return None, JsonResponse({"error": "Choose a category"}, status=400)
    try:
        minutes = int(data.get("time_limit_minutes", 10))
    except (TypeError, ValueError):
        minutes = 0
    if minutes < 1:
        return None, JsonResponse(
            {"error": "Time limit must be at least 1 minute"}, status=400
        )
    fields = {
        "title": title,
        "description": str(data.get("description", "")).strip(),
        "category": category,
        "time_limit_minutes": minutes,
    }
    return fields, None


@require_http_methods(["GET", "POST"])
@api_admin_required
def admin_quizzes(request):
    if request.method == "GET":
        return JsonResponse(
            [
                _quiz_admin_dict(quiz)
                for quiz in Quiz.objects.select_related("category").order_by(
                    "category__name", "title"
                )
            ],
            safe=False,
        )
    data, error = _json_body(request)
    if error:
        return error
    fields, error = _quiz_from_payload(data)
    if error:
        return error
    quiz = Quiz.objects.create(**fields)
    return JsonResponse(_quiz_admin_dict(quiz), status=201)


@require_http_methods(["GET", "PUT", "DELETE"])
@api_admin_required
def admin_quiz_detail(request, pk):
    quiz = get_object_or_404(
        Quiz.objects.select_related("category").prefetch_related(
            "questions__choices"
        ),
        pk=pk,
    )
    if request.method == "DELETE":
        quiz.delete()
        return JsonResponse({"ok": True})
    if request.method == "PUT":
        data, error = _json_body(request)
        if error:
            return error
        fields, error = _quiz_from_payload(data)
        if error:
            return error
        for key, value in fields.items():
            setattr(quiz, key, value)
        quiz.save()
        return JsonResponse(_quiz_admin_dict(quiz))
    data = _quiz_admin_dict(quiz)
    data["questions"] = [
        {
            "id": question.id,
            "text": question.text,
            "choices": [
                {"id": c.id, "text": c.text, "is_correct": c.is_correct}
                for c in question.choices.all()
            ],
        }
        for question in quiz.questions.all()
    ]
    return JsonResponse(data)


@require_POST
@api_admin_required
def admin_add_question(request, pk):
    quiz = get_object_or_404(Quiz, pk=pk)
    data, error = _json_body(request)
    if error:
        return error
    text = str(data.get("text", "")).strip()
    if not text:
        return JsonResponse({"error": "Question text is required"}, status=400)
    problem = _validate_choices(data.get("choices"))
    if problem:
        return JsonResponse({"error": problem}, status=400)
    question = Question.objects.create(quiz=quiz, text=text)
    _save_choices(question, data["choices"])
    return JsonResponse({"id": question.id, "text": question.text}, status=201)


@require_http_methods(["PUT", "DELETE"])
@api_admin_required
def admin_question_detail(request, pk):
    question = get_object_or_404(Question, pk=pk)
    if request.method == "DELETE":
        question.delete()
        return JsonResponse({"ok": True})
    data, error = _json_body(request)
    if error:
        return error
    text = str(data.get("text", "")).strip()
    if not text:
        return JsonResponse({"error": "Question text is required"}, status=400)
    problem = _validate_choices(data.get("choices"))
    if problem:
        return JsonResponse({"error": problem}, status=400)
    question.text = text
    question.save()
    _save_choices(question, data["choices"])
    return JsonResponse({"id": question.id, "text": question.text})


@require_GET
@api_admin_required
def admin_results(request):
    results = (
        Result.objects.select_related("user", "quiz")
        .order_by("-created_at")[:100]
    )
    return JsonResponse(
        [
            {
                "id": r.id,
                "username": r.user.username,
                "quiz_id": r.quiz_id,
                "quiz_title": r.quiz.title,
                "score": r.score,
                "total": r.total,
                "percentage": round(r.score / r.total * 100) if r.total else 0,
                "time_taken_seconds": r.time_taken_seconds,
                "created_at": r.created_at.isoformat(),
            }
            for r in results
        ],
        safe=False,
    )


@require_http_methods(["PUT", "DELETE"])
@api_admin_required
def admin_result_detail(request, pk):
    """Edit a result's score/time, or delete it (admin only)."""
    result = get_object_or_404(Result, pk=pk)
    if request.method == "DELETE":
        result.delete()
        return JsonResponse({"ok": True})

    data, error = _json_body(request)
    if error:
        return error
    try:
        score = int(data.get("score", result.score))
        total = int(data.get("total", result.total))
        time_taken = int(data.get("time_taken_seconds", result.time_taken_seconds))
    except (TypeError, ValueError):
        return JsonResponse({"error": "Score, total and time must be numbers."}, status=400)
    if total < 1 or score < 0 or score > total or time_taken < 0:
        return JsonResponse(
            {"error": "Score must be between 0 and total, and time cannot be negative."},
            status=400,
        )
    result.score = score
    result.total = total
    result.time_taken_seconds = time_taken
    result.save()
    return JsonResponse({"ok": True, "score": score, "total": total})


@require_http_methods(["GET", "POST"])
@api_admin_required
def admin_users(request):
    if request.method == "POST":
        return _admin_create_user(request)
    users = User.objects.annotate(result_count=Count("results")).order_by(
        "-date_joined"
    )
    return JsonResponse(
        [
            {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "is_staff": user.is_staff,
                "is_active": user.is_active,
                "result_count": user.result_count,
                "date_joined": user.date_joined.isoformat(),
            }
            for user in users
        ],
        safe=False,
    )


@require_http_methods(["PUT", "DELETE"])
@api_admin_required
def admin_user_detail(request, pk):
    """Edit/update, activate/deactivate, or delete one user (admin only)."""
    target = get_object_or_404(User, pk=pk)
    is_self = target.pk == request.user.pk

    if request.method == "DELETE":
        if is_self:
            return JsonResponse(
                {"error": "You cannot delete your own admin account."}, status=400
            )
        target.delete()
        return JsonResponse({"ok": True})

    data, error = _json_body(request)
    if error:
        return error

    username = str(data.get("username", target.username)).strip().lower()
    email = str(data.get("email", target.email)).strip()
    is_staff = bool(data.get("is_staff", target.is_staff))
    is_active = bool(data.get("is_active", target.is_active))
    new_password = str(data.get("new_password", "") or "")

    if not username:
        return JsonResponse({"error": "Username is required."}, status=400)
    if User.objects.filter(username=username).exclude(pk=target.pk).exists():
        return JsonResponse(
            {"error": "This username is already taken."}, status=400
        )
    if email and "@" not in email:
        return JsonResponse({"error": "Enter a valid email address."}, status=400)
    if is_self and not is_active:
        return JsonResponse(
            {"error": "You cannot deactivate your own admin account."}, status=400
        )
    if is_self and not is_staff:
        return JsonResponse(
            {"error": "You cannot remove your own admin access."}, status=400
        )
    if new_password:
        try:
            validate_password(new_password, user=target)
        except ValidationError as exc:
            return JsonResponse({"error": " ".join(exc.messages)}, status=400)

    target.username = username
    target.email = email
    target.is_staff = is_staff
    target.is_active = is_active
    if new_password:
        target.set_password(new_password)
    target.save()
    return JsonResponse(
        {
            "id": target.id,
            "username": target.username,
            "email": target.email,
            "is_staff": target.is_staff,
            "is_active": target.is_active,
        }
    )


def _admin_create_user(request):
    """Create a new student/admin user from the admin panel."""
    data, error = _json_body(request)
    if error:
        return error
    username = str(data.get("username", "")).strip().lower()
    email = str(data.get("email", "")).strip()
    password = str(data.get("password", "") or "")
    is_staff = bool(data.get("is_staff", False))
    is_active = bool(data.get("is_active", True))

    if not username or not password:
        return JsonResponse(
            {"error": "Username and password are required."}, status=400
        )
    if User.objects.filter(username=username).exists():
        return JsonResponse({"error": "This username is already taken."}, status=400)
    if email and "@" not in email:
        return JsonResponse({"error": "Enter a valid email address."}, status=400)
    try:
        validate_password(password)
    except ValidationError as exc:
        return JsonResponse({"error": " ".join(exc.messages)}, status=400)

    user = User.objects.create_user(
        username=username, email=email, password=password
    )
    user.is_staff = is_staff
    user.is_active = is_active
    user.save()
    return JsonResponse(
        {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "is_staff": user.is_staff,
            "is_active": user.is_active,
        },
        status=201,
    )
