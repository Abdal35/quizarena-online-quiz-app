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


def api_admin_required(view):
    """Admin panel APIs: logged in AND staff (teacher/admin) only."""

    @wraps(view)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"error": "Please log in"}, status=401)
        if not request.user.is_staff:
            return JsonResponse(
                {"error": "Admin access only"}, status=403
            )
        return view(request, *args, **kwargs)

    return wrapper
