from .models import NotificationRecipient, Student, Volunteer, Staff


def _normalize_value(value):
    if value is None:
        return ""
    return str(value).strip().lower()


def _normalize_targets(values):
    normalized = (_normalize_value(value) for value in (values or []))
    return {value for value in normalized if value}


def _student_matches_targets(
    student,
    target_colleges,
    target_departments,
    target_years,
):
    if target_colleges:
        college_values = {_normalize_value(getattr(student, "college_id", None))}
        college = getattr(student, "college", None)
        if college is not None:
            college_values.add(_normalize_value(getattr(college, "name", "")))
            college_values.add(_normalize_value(getattr(college, "code", "")))
        college_values.discard("")
        if not target_colleges.intersection(college_values):
            return False

    if target_departments:
        department_values = {
            _normalize_value(getattr(student, "department_id", None))
        }
        department = getattr(student, "department", None)
        if department is not None:
            department_values.add(
                _normalize_value(getattr(department, "name", ""))
            )
            department_values.add(
                _normalize_value(getattr(department, "code", ""))
            )
        department_values.discard("")
        if not target_departments.intersection(department_values):
            return False

    if target_years:
        year_value = _normalize_value(getattr(student, "year", ""))
        if not year_value or year_value not in target_years:
            return False

    return True


def get_matching_student_user_ids(notification):
    if not getattr(notification, "notify_students", True):
        return set()

    target_colleges = _normalize_targets(notification.target_colleges)
    target_departments = _normalize_targets(notification.target_departments)
    target_years = _normalize_targets(notification.target_years)

    user_ids = set()

    students = Student.objects.select_related(
        "college",
        "department",
    ).all()

    for student in students:
        if _student_matches_targets(
            student,
            target_colleges,
            target_departments,
            target_years,
        ):
            if student.user_id is not None:
                user_ids.add(student.user_id)

    return user_ids


def get_matching_coordinator_user_ids(notification):
    """Coordinators whose Staff profile matches the notification targets.

    - college_coordinator: matches if target_colleges is empty OR contains
      their college (id / name / code). Department/year targets are ignored
      (they oversee the whole college).
    - department_coordinator: matches if college matches AND
      target_departments is empty OR contains their department.
    - Year targets are ignored for all coordinator roles (coordinators
      don't have a year; year-targeting is a student concept).
    """
    if not getattr(notification, "notify_coordinators", True):
        return set()

    target_colleges = _normalize_targets(notification.target_colleges)
    target_departments = _normalize_targets(notification.target_departments)

    user_ids = set()
    staff_qs = Staff.objects.filter(status="active").select_related(
        "college", "department"
    )
    for staff in staff_qs:
        if staff.user_id is None:
            continue

        college = staff.college
        if not college:
            continue

        college_values = {
            _normalize_value(staff.college_id),
            _normalize_value(college.name),
            _normalize_value(getattr(college, "code", "")),
        }
        college_values.discard("")

        college_match = (not target_colleges) or bool(
            target_colleges & college_values
        )
        if not college_match:
            continue

        if staff.role == "college_coordinator":
            # Department targets ignored for college coordinators
            user_ids.add(staff.user_id)
            continue

        if staff.role == "department_coordinator":
            department = staff.department
            if not department:
                # Misconfigured staff — no department, so cannot match
                # department-targeted notifications
                if not target_departments:
                    user_ids.add(staff.user_id)
                continue

            dept_values = {
                _normalize_value(staff.department_id),
                _normalize_value(department.name),
                _normalize_value(getattr(department, "code", "")),
            }
            dept_values.discard("")

            dept_match = (not target_departments) or bool(
                target_departments & dept_values
            )
            if dept_match:
                user_ids.add(staff.user_id)

    return user_ids


def get_matching_volunteer_user_ids(notification):
    """Volunteers that should receive this notification.

    Rules:
    1. All targets empty -> "everyone" -> all volunteers
    2. target_colleges non-empty -> volunteers whose Volunteer.college
       matches any value (id/name/code). Department and year targets are
       ignored for volunteers (they have neither).
    3. Only department/year targets set (no college) -> no volunteers
    """
    if not getattr(notification, "notify_volunteers", True):
        return set()

    target_colleges = _normalize_targets(notification.target_colleges)
    target_departments = _normalize_targets(notification.target_departments)
    target_years = _normalize_targets(notification.target_years)

    if not target_colleges and not target_departments and not target_years:
        return set(
            Volunteer.objects.exclude(user_id=None).values_list(
                "user_id",
                flat=True,
            )
        )

    if not target_colleges:
        return set()

    user_ids = set()
    volunteers = (
        Volunteer.objects.select_related("college")
        .exclude(user_id=None)
        .exclude(college_id=None)
    )
    for volunteer in volunteers:
        college = volunteer.college
        college_values = {
            _normalize_value(volunteer.college_id),
            _normalize_value(college.name),
            _normalize_value(getattr(college, "code", "")),
        } - {""}

        if target_colleges & college_values:
            user_ids.add(volunteer.user_id)

    return user_ids


def get_matching_recipient_user_ids(notification):
    user_ids = get_matching_student_user_ids(notification)
    user_ids.update(get_matching_coordinator_user_ids(notification))
    user_ids.update(get_matching_volunteer_user_ids(notification))
    return user_ids


def create_notification_recipients(notification):
    user_ids = get_matching_recipient_user_ids(notification)
    NotificationRecipient.objects.bulk_create(
        [
            NotificationRecipient(notification=notification, user_id=user_id)
            for user_id in user_ids
        ],
        ignore_conflicts=True,
    )
    return len(user_ids)
