from django.urls import path

from . import views

urlpatterns = [
    path("csrf/", views.csrf),
    path("register/", views.register),
    path("login/", views.login_view),
    path("logout/", views.logout_view),
    path("me/", views.me),
    path("categories/", views.categories),
    path("quizzes/", views.quiz_list),
    path("quizzes/<int:pk>/", views.quiz_detail),
    path("quizzes/<int:pk>/submit/", views.submit_quiz),
    path("quizzes/<int:pk>/leaderboard/", views.leaderboard),
    path("my-results/", views.my_results),
]
