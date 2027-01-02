from rest_framework import viewsets
from rest_framework.permissions import BasePermission, SAFE_METHODS

from api.models import CalendarEvent, Staff, Student, Volunteer
from api.serializers import CalendarEventSerializer
from api.permissions import IsCalendarReader


COORDINATOR_ROLES = {"college_coordinator", "department_coordinator"}


def _normalize(value):
    if value is None:
        return ""
    return str(value).strip().lower()


def _normalize_targets(values):
    return {_normalize(v) for v in (values or []) if v not in (None, "")}


def _student_matches_event(student, event):
    t_colleges = _normalize_targets(event.target_colleges)
    t_depts = _normalize_targets(event.target_departments)
    t_years = _normalize_targets(event.target_years)

    if t_colleges:
        values = {_normalize(student.college_id)}
        if student.college:
            values.add(_normalize(student.college.name))
            values.add(_normalize(getattr(student.college, "code", "")))
        values.discard("")
        if not t_colleges & values:
            return False

    if t_depts:
        values = {_normalize(student.department_id)}
        if student.department:
            values.add(_normalize(student.department.name))
            values.add(_normalize(getattr(student.department, "code", "")))
        values.discard("")
        if not t_depts & values:
            return False

    if t_years:
        year = _normalize(student.year)
        if not year or year not in t_years:
            return False

    return True


def _coordinator_matches_event(staff, event):
    """College coordinator: matches if target_colleges is empty OR contains their
    college (id / name / code, normalized). Department and year targets are
    IGNORED (they oversee the whole college).

    Department coordinator: same as above AND target_departments is empty OR
    contains their department. Year targets ignored.

    Empty target list on any dimension = "no constraint" = everyone.
    """
    t_colleges = _normalize_targets(event.target_colleges)
    t_depts = _normalize_targets(event.target_departments)

    college = staff.college
    if college is None:
        return False

    college_values = {
        _normalize(staff.college_id),
        _normalize(college.name),
        _normalize(getattr(college, "code", "")),
    } - {""}

    college_ok = (not t_colleges) or bool(t_colleges & college_values)
    if not college_ok:
        return False

    if staff.role == "department_coordinator":
        dept = staff.department
        if dept is None:
            return not t_depts

        dept_values = {
            _normalize(staff.department_id),
            _normalize(dept.name),
            _normalize(getattr(dept, "code", "")),
        } - {""}

        dept_ok = (not t_depts) or bool(t_depts & dept_values)
        return dept_ok

    return True


def _volunteer_matches_event(volunteer, event):
    """Volunteers have only a college (no department/year).

    - All targets empty -> everyone -> matches all events
    - target_colleges non-empty -> match volunteer.college (id/name/code)
    - Only department/year targets -> no volunteers match
    """
    t_colleges = _normalize_targets(event.target_colleges)
    t_depts = _normalize_targets(event.target_departments)
    t_years = _normalize_targets(event.target_years)

    if not t_colleges and not t_depts and not t_years:
        return True
    if not t_colleges:
        return False

    college = volunteer.college
    if college is None:
        return False

    college_values = {
        _normalize(volunteer.college_id),
        _normalize(college.name),
        _normalize(getattr(college, "code", "")),
    } - {""}

    return bool(t_colleges & college_values)


class CanModifyCalendarEvent(BasePermission):
    """Coordinators may only edit or delete events they created."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        if getattr(request.user, "role", None) in {"student", "volunteer"}:
            return False
        return True

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        if request.user.role in COORDINATOR_ROLES:
            return obj.created_by_id == request.user.id
        return True


class CalendarEventViewSet(viewsets.ModelViewSet):
    queryset = CalendarEvent.objects.all()
    serializer_class = CalendarEventSerializer
    permission_classes = [IsCalendarReader, CanModifyCalendarEvent]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        # --- Admin / superuser: see all (unchanged) ---
        if user.is_staff or user.is_superuser or getattr(user, "role", None) == "admin":
            return queryset

        # --- Students (and legacy volunteer Student rows): only matching events ---
        if getattr(user, "role", None) == "student":
            try:
                student = Student.objects.select_related(
                    "college", "department"
                ).get(user=user)
            except Student.DoesNotExist:
                return queryset.none()

            # Python-side matching is fine at current event volume; migrate to
            # JSONField __contains or a CalendarEventRecipient table if events
            # grow into the thousands.
            matching_ids = [
                e.id for e in queryset if _student_matches_event(student, e)
            ]
            return queryset.filter(id__in=matching_ids)

        # --- Volunteers: match by their own Volunteer.college profile ---
        if getattr(user, "role", None) == "volunteer":
            try:
                student = Student.objects.select_related(
                    "college", "department"
                ).get(user=user)
            except Student.DoesNotExist:
                student = None
            if student is not None:
                matching_ids = [
                    e.id for e in queryset if _student_matches_event(student, e)
                ]
                return queryset.filter(id__in=matching_ids)

            volunteer = (
                Volunteer.objects.select_related("college").filter(user=user).first()
            )
            if not volunteer:
                return queryset.none()

            matching_ids = [
                e.id for e in queryset if _volunteer_matches_event(volunteer, e)
            ]
            return queryset.filter(id__in=matching_ids)

        # --- Coordinators ---
        if getattr(user, "role", None) in COORDINATOR_ROLES:
            staff = (
                Staff.objects.filter(user=user, status="active")
                .select_related("college", "department")
                .first()
            )
            if not staff:
                return queryset.none()

            # Python-side matching is fine at current event volume; migrate to
            # JSONB __contains with normalized string storage or a
            # CalendarEventRecipient table if events grow into the thousands.
            matching_ids = []
            for event in queryset.select_related("company"):
                if event.created_by_id == user.id:
                    matching_ids.append(event.id)
                    continue
                if _coordinator_matches_event(staff, event):
                    matching_ids.append(event.id)

            return queryset.filter(id__in=matching_ids)

        return queryset.none()

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)