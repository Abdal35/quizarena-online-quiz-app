from functools import wraps

from django.http import JsonResponse


def api_login_required(view):
    """Like @login_required, but answers with 401 JSON instead of a redirect."""

    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"error": "Please log in"}, status=401)
        return view(request, *args, **kwargs)

    return wrapper
