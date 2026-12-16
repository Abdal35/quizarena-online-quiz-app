"""
Django admin panel (/admin/) — professional Unfold theme.

QuizArena branding and sidebar navigation live in settings.UNFOLD.
This file makes every model easy to manage: search, filters, counts,
inline questions/choices, and user activate/deactivate actions.
"""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import Group, User
from unfold.admin import ModelAdmin, TabularInline
from unfold.forms import AdminPasswordChangeForm, UserChangeForm, UserCreationForm

from .models import Category, Choice, Question, Quiz, Result

admin.site.site_title = "QuizArena Admin"
admin.site.site_header = "QuizArena Administration"
admin.site.index_title = "Dashboard"


class ChoiceInline(TabularInline):
    model = Choice
    extra = 4  # a question normally has 4 choices


class QuestionInline(TabularInline):
    model = Question
    extra = 0
    show_change_link = True


@admin.register(Category)
class CategoryAdmin(ModelAdmin):
    list_display = ("name", "quiz_count")
    search_fields = ("name",)
    ordering = ("name",)

    @admin.display(description="Quizzes")
    def quiz_count(self, obj):
        return obj.quizzes.count()


@admin.register(Quiz)
class QuizAdmin(ModelAdmin):
    list_display = (
        "title",
        "category",
        "time_limit_minutes",
        "question_count",
        "result_count",
    )
    list_filter = ("category",)
    search_fields = ("title", "description")
    ordering = ("title",)
    inlines = [QuestionInline]

    @admin.display(description="Questions")
    def question_count(self, obj):
        return obj.questions.count()

    @admin.display(description="Attempts")
    def result_count(self, obj):
        return obj.results.count()


@admin.register(Question)
class QuestionAdmin(ModelAdmin):
    list_display = ("text", "quiz", "correct_choice")
    list_filter = ("quiz", "quiz__category")
    search_fields = ("text",)
    inlines = [ChoiceInline]

    @admin.display(description="Correct Answer")
    def correct_choice(self, obj):
        choice = obj.choices.filter(is_correct=True).first()
        return choice.text if choice else "— not set —"


@admin.register(Choice)
class ChoiceAdmin(ModelAdmin):
    list_display = ("text", "question", "is_correct")
    list_filter = ("is_correct", "question__quiz")
    search_fields = ("text",)


@admin.register(Result)
class ResultAdmin(ModelAdmin):
    list_display = (
        "user",
        "quiz",
        "score",
        "total",
        "percentage",
        "time_taken_seconds",
        "created_at",
    )
    list_filter = ("quiz", "quiz__category")
    search_fields = ("user__username", "quiz__title")
    readonly_fields = ("created_at",)
    ordering = ("-created_at",)

    @admin.display(description="Percentage")
    def percentage(self, obj):
        if not obj.total:
            return "—"
        return f"{round(obj.score * 100 / obj.total)}%"


# --------------------------------------------------------------------- users
admin.site.unregister(User)
admin.site.unregister(Group)


@admin.register(User)
class UserAdmin(BaseUserAdmin, ModelAdmin):
    form = UserChangeForm
    add_form = UserCreationForm
    change_password_form = AdminPasswordChangeForm

    list_display = (
        "username",
        "email",
        "role",
        "is_active",
        "result_count",
        "date_joined",
    )
    list_filter = ("is_active", "is_staff", "is_superuser")
    search_fields = ("username", "email")
    ordering = ("username",)
    actions = ["activate_users", "deactivate_users"]

    @admin.display(description="Role")
    def role(self, obj):
        if obj.is_superuser:
            return "Super Admin"
        return "Admin" if obj.is_staff else "Student"

    @admin.display(description="Quizzes Taken")
    def result_count(self, obj):
        return obj.results.count()

    @admin.action(description="Activate selected users (allow login)")
    def activate_users(self, request, queryset):
        updated = queryset.update(is_active=True)
        self.message_user(request, f"{updated} user(s) activated.")

    @admin.action(description="Deactivate selected users (block login)")
    def deactivate_users(self, request, queryset):
        # Never let an admin lock themselves out by accident.
        updated = queryset.exclude(pk=request.user.pk).update(is_active=False)
        self.message_user(request, f"{updated} user(s) deactivated.")


@admin.register(Group)
class GroupAdmin(ModelAdmin):
    search_fields = ("name",)
