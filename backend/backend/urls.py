from django.conf import settings
from django.http import Http404
from django.shortcuts import render
from django.urls import include, path, re_path


def spa(request):
    """Serve the built React app; React Router handles the path."""
    if not (settings.FRONTEND_DIST / "index.html").exists():
        raise Http404("Frontend build not found. Run the Vite dev server instead.")
    return render(request, "index.html")


urlpatterns = [
    path("api/", include("quiz.urls")),
    # Everything else is a frontend route (but never swallow api/static).
    re_path(r"^(?!api/|static/).*$", spa),
]
