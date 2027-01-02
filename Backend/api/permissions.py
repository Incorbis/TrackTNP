from rest_framework.permissions import BasePermission, SAFE_METHODS
from api.models import Staff


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "admin")


class IsAdminOrStaff(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role in {"admin", "college_coordinator", "department_coordinator"}


class IsAdminOrCoordinator(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return request.user.role in {"admin", "college_coordinator", "department_coordinator"}


class IsStudent(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "student")


class IsVolunteer(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "volunteer")


class IsAdminOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return bool(request.user and request.user.is_authenticated)
        return bool(request.user and request.user.is_authenticated and request.user.role == "admin")


class IsAdminOrStaffResults(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            if request.user.role == "admin":
                return True
            if request.user.role not in {"college_coordinator", "department_coordinator"}:
                return False
            try:
                profile = Staff.objects.get(user=request.user)
            except Staff.DoesNotExist:
                return False
            return profile.status == "active" and profile.role == request.user.role
        return request.user.role == "admin"


class IsCalendarReader(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.role == "admin":
            return True
        if request.user.role in {"student", "volunteer"}:
            return request.method in SAFE_METHODS
        if request.user.role not in {"college_coordinator", "department_coordinator"}:
            return False
        staff = Staff.objects.filter(user=request.user, status="active").first()
        return bool(staff and staff.role == request.user.role)