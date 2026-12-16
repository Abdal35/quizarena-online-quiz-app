import json

from django.contrib.auth.models import User
from django.test import TestCase

from .models import Category, Choice, Question, Quiz, Result


def post_json(client, url, payload):
    return client.post(url, data=json.dumps(payload), content_type="application/json")


class QuizApiTests(TestCase):
    def setUp(self):
        category = Category.objects.create(name="Python")
        self.quiz = Quiz.objects.create(
            title="Python Basics",
            description="Test your Python basics.",
            category=category,
            time_limit_minutes=10,
        )
        self.questions = []
        for i in range(4):
            question = Question.objects.create(
                quiz=self.quiz, text=f"Question {i + 1}?"
            )
            Choice.objects.create(question=question, text="wrong")
            correct = Choice.objects.create(
                question=question, text="right", is_correct=True
            )
            self.questions.append((question, correct))

    def register_and_login(self, username="ali"):
        response = post_json(
            self.client,
            "/api/register/",
            {"username": username, "email": "ali@mail.com", "password": "mypassword123"},
        )
        self.assertEqual(response.status_code, 201)
        response = post_json(
            self.client,
            "/api/login/",
            {"username": username, "password": "mypassword123"},
        )
        self.assertEqual(response.status_code, 200)

    def test_login_required_returns_401_json(self):
        response = self.client.get("/api/quizzes/")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {"error": "Please log in"})

    def test_register_login_me_logout(self):
        self.register_and_login()
        response = self.client.get("/api/me/")
        self.assertEqual(response.json(), {"username": "ali", "is_staff": False})
        response = post_json(self.client, "/api/logout/", {})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/me/").status_code, 401)

    def test_wrong_password_and_duplicate_username(self):
        self.register_and_login()
        post_json(self.client, "/api/logout/", {})
        response = post_json(
            self.client, "/api/login/", {"username": "ali", "password": "nope-nope"}
        )
        self.assertEqual(response.status_code, 400)
        response = post_json(
            self.client,
            "/api/register/",
            {"username": "ali", "password": "mypassword123"},
        )
        self.assertEqual(response.status_code, 400)

    def test_quiz_detail_never_sends_is_correct(self):
        self.register_and_login()
        response = self.client.get(f"/api/quizzes/{self.quiz.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("is_correct", response.content.decode())
        self.assertEqual(response.json()["question_count"], 4)

    def test_quiz_list_and_category_filter(self):
        self.register_and_login()
        data = self.client.get("/api/quizzes/").json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["question_count"], 4)
        self.assertEqual(data[0]["category"], "Python")
        empty = self.client.get("/api/quizzes/?category=9999").json()
        self.assertEqual(empty, [])

    def test_submit_scores_on_backend_and_keeps_best(self):
        self.register_and_login()
        answers = [
            {"question": q.id, "choice": c.id} for q, c in self.questions[:3]
        ]
        response = post_json(
            self.client,
            f"/api/quizzes/{self.quiz.id}/submit/",
            {"time_taken_seconds": 120, "answers": answers},
        )
        data = response.json()
        self.assertEqual(
            (data["score"], data["total"], data["percentage"], data["passed"]),
            (3, 4, 75, True),
        )
        self.assertEqual(len(data["review"]), 4)

        # A worse retake must not lower the stored best score.
        response = post_json(
            self.client,
            f"/api/quizzes/{self.quiz.id}/submit/",
            {"time_taken_seconds": 60, "answers": []},
        )
        self.assertEqual(response.json()["score"], 0)
        result = Result.objects.get(quiz=self.quiz)
        self.assertEqual(result.score, 3)

    def test_leaderboard_order_and_my_results(self):
        self.register_and_login()
        answers = [
            {"question": q.id, "choice": c.id} for q, c in self.questions
        ]
        post_json(
            self.client,
            f"/api/quizzes/{self.quiz.id}/submit/",
            {"time_taken_seconds": 200, "answers": answers},
        )
        board = self.client.get(f"/api/quizzes/{self.quiz.id}/leaderboard/").json()
        self.assertEqual(board[0]["rank"], 1)
        self.assertEqual(board[0]["username"], "ali")
        self.assertEqual(board[0]["score"], 4)

        mine = self.client.get("/api/my-results/").json()
        self.assertEqual(len(mine), 1)
        self.assertEqual(mine[0]["quiz_title"], "Python Basics")
        self.assertTrue(mine[0]["passed"])

    def test_csrf_endpoint_sets_cookie(self):
        response = self.client.get("/api/csrf/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("csrftoken", response.cookies)


class AdminPanelApiTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Python")
        self.admin = User.objects.create_user(
            "teacher", password="teacherpass123", is_staff=True
        )
        self.student = User.objects.create_user("ali", password="mypassword123")

    def login(self, username, password):
        return post_json(
            self.client, "/api/login/", {"username": username, "password": password}
        )

    def test_student_and_guest_cannot_use_admin_apis(self):
        self.assertEqual(self.client.get("/api/admin/stats/").status_code, 401)
        self.login("ali", "mypassword123")
        self.assertEqual(self.client.get("/api/admin/stats/").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/quizzes/").status_code, 403)

    def test_admin_full_quiz_management_flow(self):
        self.login("teacher", "teacherpass123")

        stats = self.client.get("/api/admin/stats/").json()
        self.assertEqual(stats["total_categories"], 1)
        self.assertEqual(stats["total_users"], 2)

        # Create category + quiz
        response = post_json(
            self.client, "/api/admin/categories/", {"name": "Science"}
        )
        self.assertEqual(response.status_code, 201)
        science_id = response.json()["id"]
        response = post_json(
            self.client,
            "/api/admin/quizzes/",
            {
                "title": "Science Explorer",
                "description": "Everyday science.",
                "category_id": science_id,
                "time_limit_minutes": 5,
            },
        )
        self.assertEqual(response.status_code, 201)
        quiz_id = response.json()["id"]

        # Add a question; exactly one correct choice is enforced
        bad = post_json(
            self.client,
            f"/api/admin/quizzes/{quiz_id}/questions/",
            {
                "text": "2 + 2?",
                "choices": [
                    {"text": "4", "is_correct": True},
                    {"text": "5", "is_correct": True},
                ],
            },
        )
        self.assertEqual(bad.status_code, 400)
        response = post_json(
            self.client,
            f"/api/admin/quizzes/{quiz_id}/questions/",
            {
                "text": "Which planet is the Red Planet?",
                "choices": [
                    {"text": "Venus", "is_correct": False},
                    {"text": "Mars", "is_correct": True},
                    {"text": "Earth", "is_correct": False},
                    {"text": "Jupiter", "is_correct": False},
                ],
            },
        )
        self.assertEqual(response.status_code, 201)
        question_id = response.json()["id"]

        # Admin detail includes is_correct for editing
        detail = self.client.get(f"/api/admin/quizzes/{quiz_id}/").json()
        self.assertEqual(detail["question_count"], 1)
        self.assertTrue(detail["questions"][0]["choices"][1]["is_correct"])

        # Edit question, then delete it, then delete the quiz
        response = self.client.put(
            f"/api/admin/questions/{question_id}/",
            data=json.dumps(
                {
                    "text": "Which planet is known as the Red Planet?",
                    "choices": [
                        {"text": "Mars", "is_correct": True},
                        {"text": "Venus", "is_correct": False},
                    ],
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            self.client.delete(f"/api/admin/questions/{question_id}/").status_code,
            200,
        )
        self.assertEqual(
            self.client.delete(f"/api/admin/quizzes/{quiz_id}/").status_code, 200
        )
        self.assertFalse(Quiz.objects.filter(pk=quiz_id).exists())

    def test_admin_users_and_results_lists(self):
        self.login("teacher", "teacherpass123")
        users = self.client.get("/api/admin/users/").json()
        self.assertEqual({u["username"] for u in users}, {"teacher", "ali"})
        self.assertEqual(self.client.get("/api/admin/results/").json(), [])

    def test_admin_can_edit_deactivate_and_delete_users(self):
        self.login("teacher", "teacherpass123")
        url = f"/api/admin/users/{self.student.pk}/"

        # Edit username/email, promote, then deactivate.
        response = self.client.put(
            url,
            data='{"username": "ali2", "email": "ali2@example.com",'
            ' "is_staff": false, "is_active": false}',
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.student.refresh_from_db()
        self.assertEqual(self.student.username, "ali2")
        self.assertFalse(self.student.is_active)

        # Inactive user cannot log in; reactivating restores login.
        self.client.post("/api/logout/")
        self.assertEqual(self.login("ali2", "mypassword123").status_code, 400)
        self.login("teacher", "teacherpass123")
        self.client.put(
            url,
            data='{"username": "ali2", "email": "ali2@example.com",'
            ' "is_staff": false, "is_active": true}',
            content_type="application/json",
        )
        self.client.post("/api/logout/")
        self.assertEqual(self.login("ali2", "mypassword123").status_code, 200)

        # Admin cannot delete/deactivate themselves, but can delete others.
        self.client.post("/api/logout/")
        self.login("teacher", "teacherpass123")
        self.assertEqual(
            self.client.delete(f"/api/admin/users/{self.admin.pk}/").status_code,
            400,
        )
        self.assertEqual(self.client.delete(url).status_code, 200)
        self.assertFalse(User.objects.filter(pk=self.student.pk).exists())

    def test_admin_can_create_user_and_edit_result(self):
        self.login("teacher", "teacherpass123")
        created = post_json(
            self.client,
            "/api/admin/users/",
            {"username": "sara", "email": "sara@example.com",
             "password": "sarapassword123", "is_staff": False, "is_active": True},
        )
        self.assertEqual(created.status_code, 201)
        self.assertTrue(User.objects.filter(username="sara").exists())

        quiz = Quiz.objects.create(
            title="T", description="d", category=self.category,
            time_limit_minutes=5,
        )
        result = Result.objects.create(
            user=self.student, quiz=quiz, score=3, total=10,
            time_taken_seconds=120,
        )
        response = self.client.put(
            f"/api/admin/results/{result.pk}/",
            data='{"score": 8, "total": 10, "time_taken_seconds": 90}',
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        result.refresh_from_db()
        self.assertEqual((result.score, result.time_taken_seconds), (8, 90))

    def test_login_case_insensitive_and_clear_errors(self):
        # Register auto-logs in and normalizes the username.
        response = post_json(
            self.client, "/api/register/",
            {"username": "SaraKhan", "email": "s@example.com",
             "password": "sarapassword123"},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.client.get("/api/me/").json()["username"], "sarakhan")
        self.client.post("/api/logout/")
        # Same user, different letter case: must log in, not "wrong password".
        self.assertEqual(self.login("SARAKHAN", "sarapassword123").status_code, 200)
        self.client.post("/api/logout/")
        # Unknown account and wrong password get different, clear messages.
        missing = self.login("nobody99", "whatever123")
        self.assertIn("Account not found", missing.json()["error"])
        wrong = self.login("sarakhan", "wrongpass123")
        self.assertIn("Wrong password", wrong.json()["error"])
