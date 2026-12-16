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
    # Admin panel (staff only)
    path("admin/stats/", views.admin_stats),
    path("admin/categories/", views.admin_categories),
    path("admin/categories/<int:pk>/", views.admin_category_detail),
    path("admin/quizzes/", views.admin_quizzes),
    path("admin/quizzes/<int:pk>/", views.admin_quiz_detail),
    path("admin/quizzes/<int:pk>/questions/", views.admin_add_question),
    path("admin/questions/<int:pk>/", views.admin_question_detail),
    path("admin/results/", views.admin_results),
    path("admin/results/<int:pk>/", views.admin_result_detail),
    path("admin/users/", views.admin_users),
    path("admin/users/<int:pk>/", views.admin_user_detail),
]
