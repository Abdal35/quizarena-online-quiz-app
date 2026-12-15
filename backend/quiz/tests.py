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
        self.assertEqual(response.json(), {"username": "ali"})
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
