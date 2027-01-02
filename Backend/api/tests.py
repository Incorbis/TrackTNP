from io import StringIO
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.management import call_command
from datetime import date, time
from django.db import IntegrityError, transaction
from api.models import (
    ApplicationRoundResult,
    College,
    Company,
    Department,
    DriveApplication,
    DriveRound,
    Notification,
    NotificationRecipient,
    Staff,
    Student,
    Volunteer,
)
from api.serializers.staff_serializers import StaffSerializer, VolunteerSerializer
from rest_framework.test import APITestCase


class AuthenticationTests(APITestCase):
    def setUp(self):
        self.User = get_user_model()

    def test_login_requires_active_account(self):
        user = self.User.objects.create_user(
            username="student@example.com",
            email="student@example.com",
            password="StrongPass!2026",
            role="student",
            is_active=False,
        )
        response = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": "StrongPass!2026"},
            format="json",
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data["detail"], "This account is inactive.")

    def test_login_returns_tokens_for_active_account(self):
        user = self.User.objects.create_user(
            username="active@example.com",
            email="active@example.com",
            password="StrongPass!2026",
            role="admin",
        )

        response = self.client.post(
            "/api/auth/login/",
            {"email": user.email.upper(), "password": "StrongPass!2026"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["role"], "admin")

    def test_user_emails_are_unique_without_case_sensitivity(self):
        self.User.objects.create_user(
            username="existing",
            email="Person@example.com",
            password="StrongPass!2026",
            role="student",
        )

    def test_staff_and_volunteer_creation_reject_duplicate_email(self):
        self.User.objects.create_user(
            username="existing",
            email="person@example.com",
            password="StrongPass!2026",
            role="student",
        )

        volunteer = VolunteerSerializer(data={
            "first_name": "New",
            "last_name": "Volunteer",
            "email": "PERSON@example.com",
            "phone_number": "9876543210",
        })
        self.assertFalse(volunteer.is_valid())
        self.assertIn("email", volunteer.errors)

        college = College.objects.create(name="Email Test College", code="ETC")
        staff = StaffSerializer(data={
            "first_name": "New",
            "last_name": "Coordinator",
            "email": "PERSON@example.com",
            "phone_number": "9876543211",
            "college": college.id,
            "role": "college_coordinator",
            "status": "active",
        })
        self.assertFalse(staff.is_valid())
        self.assertIn("email", staff.errors)

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                self.User.objects.create_user(
                    username="duplicate",
                    email="person@EXAMPLE.com",
                    password="StrongPass!2026",
                    role="student",
                )

    def test_createsuperuser_can_create_admin_role_account(self):
        with patch.dict("os.environ", {"DJANGO_SUPERUSER_PASSWORD": "StrongPass!2026"}):
            call_command(
                "createsuperuser",
                username="initial-admin",
                email="initial-admin@example.com",
                role="admin",
                interactive=False,
                stdout=StringIO(),
            )

        user = self.User.objects.get(username="initial-admin")
        self.assertEqual(user.role, "admin")
        self.assertTrue(user.is_active)
        self.assertTrue(user.is_superuser)

    def test_django_superuser_can_create_university_admin(self):
        owner = self.User.objects.create_superuser(
            username="platform-owner",
            email="owner@example.com",
            password="StrongPass!2026",
            role="admin",
        )
        self.client.force_login(owner)

        response = self.client.post(
            "/admin/api/user/add/",
            {
                "username": "university-admin",
                "email": "university-admin@example.com",
                "first_name": "University",
                "last_name": "Admin",
                "role": "admin",
                "password1": "StrongPass!2026",
                "password2": "StrongPass!2026",
            },
        )

        self.assertEqual(response.status_code, 302)
        university_admin = self.User.objects.get(username="university-admin")
        self.assertEqual(university_admin.role, "admin")
        self.assertTrue(university_admin.is_active)
        self.assertFalse(university_admin.is_staff)
        self.assertFalse(university_admin.is_superuser)

    def test_django_admin_rejects_case_insensitive_duplicate_email(self):
        owner = self.User.objects.create_superuser(
            username="platform-owner",
            email="owner@example.com",
            password="StrongPass!2026",
            role="admin",
        )
        self.User.objects.create_user(
            username="existing",
            email="university-admin@example.com",
            password="StrongPass!2026",
            role="admin",
        )
        self.client.force_login(owner)

        response = self.client.post(
            "/admin/api/user/add/",
            {
                "username": "duplicate-admin",
                "email": "UNIVERSITY-ADMIN@example.com",
                "first_name": "Duplicate",
                "last_name": "Admin",
                "role": "admin",
                "password1": "StrongPass!2026",
                "password2": "StrongPass!2026",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(self.User.objects.filter(username="duplicate-admin").exists())

    def test_public_registration_endpoint_is_disabled(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "email": "newstudent@example.com",
                "password": "StrongPass!2026",
                "first_name": "New",
                "last_name": "Student",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 404)
        self.assertFalse(self.User.objects.filter(email="newstudent@example.com").exists())

    def test_admin_api_is_not_public(self):
        response = self.client.get("/api/staff/")
        self.assertIn(response.status_code, (401, 403))


class AccountSettingsTests(APITestCase):
    def setUp(self):
        self.User = get_user_model()
        self.password = "StrongPass!2026"
        self.admin = self.User.objects.create_user(
            username="settings-admin",
            email="settings-admin@example.com",
            password=self.password,
            first_name="University",
            last_name="Admin",
            role="admin",
        )

    def test_admin_can_load_and_update_own_profile(self):
        self.client.force_authenticate(self.admin)

        profile = self.client.get("/api/account/settings/")
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.data["full_name"], "University Admin")
        self.assertEqual(profile.data["role"], "Admin")

        updated = self.client.patch(
            "/api/account/settings/",
            {
                "full_name": "Updated Admin Name",
                "email": "updated-admin@example.com",
                "phone_number": "+1 (415) 555-0198",
            },
            format="json",
        )

        self.assertEqual(updated.status_code, 200)
        self.admin.refresh_from_db()
        self.assertEqual(self.admin.first_name, "Updated")
        self.assertEqual(self.admin.last_name, "Admin Name")
        self.assertEqual(self.admin.email, "updated-admin@example.com")
        self.assertEqual(self.admin.phone_number, "14155550198")

    def test_profile_update_rejects_another_accounts_email(self):
        self.User.objects.create_user(
            username="other-account",
            email="other@example.com",
            password=self.password,
            role="volunteer",
        )
        self.client.force_authenticate(self.admin)

        response = self.client.patch(
            "/api/account/settings/",
            {"email": "OTHER@example.com"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_volunteer_can_load_own_settings(self):
        volunteer_user = self.User.objects.create_user(
            username="settings-volunteer",
            email="settings-volunteer@example.com",
            password=self.password,
            role="volunteer",
        )
        Volunteer.objects.create(user=volunteer_user, drive_name="Career Fair")
        self.client.force_authenticate(volunteer_user)

        response = self.client.get("/api/account/settings/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["department"], "Career Fair")
        self.assertEqual(response.data["role"], "Volunteer")

    def test_password_change_checks_current_password_and_updates_password(self):
        self.client.force_authenticate(self.admin)
        wrong_password = self.client.post(
            "/api/account/change-password/",
            {
                "current_password": "wrong-password",
                "new_password": "CompletelyDifferent!48",
            },
            format="json",
        )
        self.assertEqual(wrong_password.status_code, 400)
        self.assertIn("current_password", wrong_password.data)
        self.assertTrue(self.admin.check_password(self.password))

        changed = self.client.post(
            "/api/account/change-password/",
            {
                "current_password": self.password,
                "new_password": "CompletelyDifferent!48",
            },
            format="json",
        )

        self.assertEqual(changed.status_code, 200)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.check_password("CompletelyDifferent!48"))


class DriveResultsTests(APITestCase):
    def setUp(self):
        self.User = get_user_model()
        self.admin = self.User.objects.create_user(
            username="admin",
            password="StrongPass!2026",
            role="admin",
        )
        self.student_user = self.User.objects.create_user(
            username="student",
            password="StrongPass!2026",
            role="student",
        )
        self.college = College.objects.create(
            name="North College",
            code="NC",
            university_admin=self.admin,
        )
        self.department = Department.objects.create(
            college=self.college,
            name="Computer Science",
            code="CS",
        )
        self.student = Student.objects.create(
            user=self.student_user,
            prn_number="NC001",
            college=self.college,
            department=self.department,
            year="3",
            first_name="Sam",
            last_name="Student",
            gender="other",
            student_mobile="9876543210",
            student_email="student@example.com",
        )
        self.company = Company.objects.create(
            company_name="Example Tech",
            date=date(2026, 12, 20),
            month=12,
            year=2026,
            reg_end_date=date(2026, 12, 19),
            registration_time=time(17, 0),
            recruitment_method="everyone",
            registration_status="open",
        )

    def test_student_application_is_saved_idempotently(self):
        self.client.force_authenticate(user=self.student_user)
        url = f"/api/student/company-drives/{self.company.id}/apply/"
        first = self.client.post(url, {}, format="json")
        second = self.client.post(url, {}, format="json")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(DriveApplication.objects.count(), 1)
        self.company.refresh_from_db()
        self.assertEqual(self.company.total_registered, 1)

    def test_final_placement_requires_all_configured_rounds_passed(self):
        application = DriveApplication.objects.create(
            company=self.company,
            student=self.student,
        )
        round_item = DriveRound.objects.create(
            company=self.company,
            name="Technical Interview",
            sequence=1,
        )
        self.client.force_authenticate(user=self.admin)

        blocked = self.client.patch(
            f"/api/drive-applications/{application.id}/decision/",
            {"outcome": "placement"},
            format="json",
        )
        self.assertEqual(blocked.status_code, 400)

        passed = self.client.patch(
            f"/api/drive-applications/{application.id}/round-result/",
            {"round_id": round_item.id, "result": "passed"},
            format="json",
        )
        self.assertEqual(passed.status_code, 200)
        self.assertTrue(passed.data["ready_for_decision"])

        decision = self.client.patch(
            f"/api/drive-applications/{application.id}/decision/",
            {"outcome": "placement"},
            format="json",
        )
        self.assertEqual(decision.status_code, 200)
        self.assertEqual(decision.data["outcome"], "placement")

    def test_department_coordinator_results_are_scoped(self):
        other_college = College.objects.create(name="South College", code="SC")
        other_department = Department.objects.create(
            college=other_college,
            name="Electrical",
            code="EE",
        )
        other_user = self.User.objects.create_user(
            username="other-student",
            password="StrongPass!2026",
            role="student",
        )
        other_student = Student.objects.create(
            user=other_user,
            prn_number="SC001",
            college=other_college,
            department=other_department,
            year="3",
            first_name="Other",
            last_name="Student",
            gender="other",
            student_mobile="9876543211",
            student_email="other@example.com",
        )
        DriveApplication.objects.create(company=self.company, student=self.student)
        DriveApplication.objects.create(company=self.company, student=other_student)

        coordinator_user = self.User.objects.create_user(
            username="coordinator",
            password="StrongPass!2026",
            role="department_coordinator",
        )
        Staff.objects.create(
            user=coordinator_user,
            college=self.college,
            department=self.department,
            role="department_coordinator",
        )
        self.client.force_authenticate(user=coordinator_user)

        response = self.client.get("/api/drive-applications/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["student"], self.student.id)

    def test_university_admin_results_are_scoped_to_assigned_colleges(self):
        other_admin = self.User.objects.create_user(
            username="other-admin",
            email="other-admin@example.com",
            password="StrongPass!2026",
            role="admin",
        )
        other_college = College.objects.create(
            name="Far College",
            code="FC",
            university_admin=other_admin,
        )
        other_department = Department.objects.create(
            college=other_college,
            name="Physics",
            code="PHY",
        )
        other_user = self.User.objects.create_user(
            username="far-student",
            email="far-student@example.com",
            password="StrongPass!2026",
            role="student",
        )
        other_student = Student.objects.create(
            user=other_user,
            prn_number="FC001",
            college=other_college,
            department=other_department,
            year="3",
            first_name="Far",
            last_name="Student",
            gender="other",
            student_mobile="9876543220",
            student_email="far-student@example.com",
        )
        DriveApplication.objects.create(company=self.company, student=self.student)
        DriveApplication.objects.create(company=self.company, student=other_student)
        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/drive-applications/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["student"], self.student.id)


class AdminPeopleManagementTests(APITestCase):
    def setUp(self):
        self.User = get_user_model()
        self.admin = self.User.objects.create_user(
            username="people-admin",
            email="people-admin@example.com",
            password="StrongPass!2026",
            role="admin",
        )
        self.college = College.objects.create(
            name="Management College",
            code="MC",
            university_admin=self.admin,
        )
        self.department = Department.objects.create(
            college=self.college,
            name="Computing",
            code="COMP",
        )

    def test_staff_and_volunteer_endpoints_require_admin_authentication(self):
        payload = {
            "first_name": "Test",
            "last_name": "Person",
            "email": "person@example.com",
            "phone_number": "9876543210",
        }

        self.assertEqual(
            self.client.post("/api/staff/", payload, format="json").status_code,
            401,
        )
        self.assertEqual(
            self.client.post("/api/volunteers/", payload, format="json").status_code,
            401,
        )

    def test_admin_can_create_staff_and_volunteer_accounts(self):
        self.client.force_authenticate(user=self.admin)

        staff_response = self.client.post(
            "/api/staff/",
            {
                "first_name": "Casey",
                "last_name": "Coordinator",
                "email": "casey@example.com",
                "phone_number": "9876543210",
                "college": self.college.id,
                "department": self.department.id,
                "role": "department_coordinator",
                "status": "active",
            },
            format="json",
        )
        volunteer_response = self.client.post(
            "/api/volunteers/",
            {
                "first_name": "Taylor",
                "last_name": "Volunteer",
                "email": "taylor@example.com",
                "phone_number": "+91 98765 43210",
                "drive_name": "Career Fair",
                "drive_span_days": 3,
            },
            format="json",
        )

        self.assertEqual(staff_response.status_code, 201, staff_response.data)
        self.assertEqual(volunteer_response.status_code, 201, volunteer_response.data)
        self.assertEqual(staff_response.data["department_name"], "Computing")
        staff_user = self.User.objects.get(email="casey@example.com")
        volunteer_user = self.User.objects.get(email="taylor@example.com")
        self.assertEqual(staff_user.role, "department_coordinator")
        self.assertEqual(volunteer_user.role, "volunteer")
        self.assertEqual(volunteer_user.phone_number, "919876543210")
        self.assertFalse(staff_user.has_usable_password())
        self.assertFalse(volunteer_user.has_usable_password())

    def test_admin_created_accounts_use_django_password_hashers_and_can_log_in(self):
        self.client.force_authenticate(user=self.admin)
        password = "StrongPass!2026"

        staff_response = self.client.post(
            "/api/staff/",
            {
                "first_name": "Casey",
                "last_name": "Coordinator",
                "email": "casey@example.com",
                "phone_number": "9876543210",
                "college": self.college.id,
                "department": self.department.id,
                "role": "department_coordinator",
                "status": "active",
                "password": password,
            },
            format="json",
        )
        volunteer_response = self.client.post(
            "/api/volunteers/",
            {
                "first_name": "Taylor",
                "last_name": "Volunteer",
                "email": "taylor@example.com",
                "phone_number": "9876543210",
                "college": self.college.id,
                "password": password,
            },
            format="json",
        )

        self.assertEqual(staff_response.status_code, 201, staff_response.data)
        self.assertEqual(volunteer_response.status_code, 201, volunteer_response.data)

        for email in ("casey@example.com", "taylor@example.com"):
            user = self.User.objects.get(email=email)
            self.assertTrue(user.has_usable_password())
            self.assertTrue(user.password.startswith("pbkdf2_sha256$"))
            self.assertTrue(user.check_password(password))
            login = self.client.post(
                "/api/auth/login/",
                {"email": email, "password": password},
                format="json",
            )
            self.assertEqual(login.status_code, 200)

    def test_admin_created_password_is_not_whitespace_trimmed(self):
        self.client.force_authenticate(user=self.admin)
        password = "  StrongPass!2026  "

        response = self.client.post(
            "/api/volunteers/",
            {
                "first_name": "Taylor",
                "last_name": "Volunteer",
                "email": "taylor@example.com",
                "phone_number": "9876543210",
                "college": self.college.id,
                "password": password,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        user = self.User.objects.get(email="taylor@example.com")
        self.assertTrue(user.check_password(password))

    def test_admin_can_load_colleges_and_departments_for_staff_form(self):
        self.client.force_authenticate(user=self.admin)

        colleges = self.client.get("/api/colleges/")
        departments = self.client.get(
            "/api/departments/",
            {"college": self.college.id},
        )

        self.assertEqual(colleges.status_code, 200)
        self.assertEqual(departments.status_code, 200)
        self.assertEqual(colleges.data[0]["id"], self.college.id)
        self.assertEqual(departments.data[0]["id"], self.department.id)

    def test_university_admin_is_limited_to_assigned_colleges(self):
        other_admin = self.User.objects.create_user(
            username="other-university-admin",
            email="other-admin@example.com",
            password="StrongPass!2026",
            role="admin",
        )
        other_college = College.objects.create(
            name="Other College",
            code="OC",
            university_admin=other_admin,
        )
        other_department = Department.objects.create(
            college=other_college,
            name="Other Department",
            code="OD",
        )
        self.client.force_authenticate(user=self.admin)

        colleges = self.client.get("/api/colleges/")
        departments = self.client.get("/api/departments/")
        created = self.client.post(
            "/api/staff/",
            {
                "first_name": "Out",
                "last_name": "OfScope",
                "email": "out-of-scope@example.com",
                "phone_number": "9876543210",
                "college": other_college.id,
                "department": other_department.id,
                "role": "department_coordinator",
                "status": "active",
            },
            format="json",
        )

        self.assertEqual([item["id"] for item in colleges.data], [self.college.id])
        self.assertEqual([item["id"] for item in departments.data], [self.department.id])
        self.assertEqual(created.status_code, 400)

    def test_one_university_admin_can_own_multiple_colleges(self):
        second_college = College.objects.create(
            name="Second Managed College",
            code="SMC",
            university_admin=self.admin,
        )
        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/colleges/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)
        self.assertIn(second_college.id, [item["id"] for item in response.data])

    def test_phone_number_over_limit_returns_validation_error(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/api/volunteers/",
            {
                "first_name": "Long",
                "last_name": "Phone",
                "email": "long-phone@example.com",
                "phone_number": "+123456789012345678",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("phone_number", response.data)

    def test_staff_and_volunteer_updates_change_related_user_fields(self):
        staff_user = self.User.objects.create_user(
            username="old-staff",
            email="old-staff@example.com",
            password="StrongPass!2026",
            role="college_coordinator",
        )
        staff = Staff.objects.create(
            user=staff_user,
            college=self.college,
            role="college_coordinator",
        )
        volunteer_user = self.User.objects.create_user(
            username="old-volunteer",
            email="old-volunteer@example.com",
            password="StrongPass!2026",
            role="volunteer",
        )
        volunteer = Volunteer.objects.create(user=volunteer_user)
        self.client.force_authenticate(user=self.admin)

        staff_response = self.client.patch(
            f"/api/staff/{staff.id}/",
            {"first_name": "Updated", "email": "updated-staff@example.com"},
            format="json",
        )
        volunteer_response = self.client.patch(
            f"/api/volunteers/{volunteer.id}/",
            {"first_name": "Updated", "email": "updated-volunteer@example.com"},
            format="json",
        )

        self.assertEqual(staff_response.status_code, 200, staff_response.data)
        self.assertEqual(volunteer_response.status_code, 200, volunteer_response.data)
        staff_user.refresh_from_db()
        volunteer_user.refresh_from_db()
        self.assertEqual(staff_user.first_name, "Updated")
        self.assertEqual(staff_user.email, "updated-staff@example.com")
        self.assertEqual(volunteer_user.first_name, "Updated")
        self.assertEqual(volunteer_user.email, "updated-volunteer@example.com")


class VolunteerDashboardTests(APITestCase):
    def setUp(self):
        self.User = get_user_model()
        self.admin_user = self.User.objects.create_user(
            username="notification-admin",
            password="StrongPass!2026",
            role="admin",
        )
        self.volunteer_user = self.User.objects.create_user(
            username="volunteer",
            password="StrongPass!2026",
            role="volunteer",
        )
        Volunteer.objects.create(user=self.volunteer_user)
        self.notification = Notification.objects.create(
            title="Upcoming drive",
            message="Please assist during the upcoming company drive.",
            notification_type="drive",
        )
        NotificationRecipient.objects.create(
            notification=self.notification,
            user=self.volunteer_user,
        )

    def test_admin_broadcast_is_delivered_to_volunteers(self):
        self.client.force_authenticate(user=self.admin_user)
        response = self.client.post(
            "/api/notifications/",
            {
                "title": "Drive announcement",
                "message": "Please review the upcoming drive schedule.",
                "notificationType": "drive",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            NotificationRecipient.objects.filter(
                notification_id=response.data["id"],
                user=self.volunteer_user,
            ).exists()
        )

    def test_volunteer_can_read_and_mark_only_assigned_notifications(self):
        other_notification = Notification.objects.create(
            title="Private notice",
            message="This notice is not assigned to this volunteer.",
            notification_type="general",
        )
        self.client.force_authenticate(user=self.volunteer_user)

        response = self.client.get("/api/notifications/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [item["id"] for item in response.data["results"]],
            [self.notification.id],
        )
        self.assertFalse(response.data["results"][0]["isRead"])

        marked = self.client.post(
            f"/api/notifications/{self.notification.id}/mark_read/",
            {},
            format="json",
        )
        self.assertEqual(marked.status_code, 200)
        self.assertTrue(marked.data["isRead"])

        forbidden = self.client.post(
            f"/api/notifications/{other_notification.id}/mark_read/",
            {},
            format="json",
        )
        self.assertEqual(forbidden.status_code, 404)

    def test_volunteer_can_view_calendar_but_cannot_manage_events(self):
        self.client.force_authenticate(user=self.volunteer_user)

        self.assertEqual(self.client.get("/api/events/").status_code, 200)
        self.assertEqual(
            self.client.post("/api/events/", {}, format="json").status_code,
            403,
        )


class AdminStudentManagementTests(APITestCase):
    def setUp(self):
        self.User = get_user_model()
        self.admin = self.User.objects.create_user(
            username="student-admin",
            email="admin-students@example.com",
            password="StrongPass!2026",
            role="admin",
        )
        self.college = College.objects.create(
            name="Student Test College",
            code="STC",
            university_admin=self.admin,
        )
        self.department = Department.objects.create(
            college=self.college,
            name="Computer Science",
            code="CS",
        )
        self.client.force_authenticate(user=self.admin)

    def create_student(self, prn="STC-001", first_name="Jordan", email="jordan@example.com"):
        user = self.User.objects.create_user(
            username=email,
            email=email,
            role="student",
        )
        return Student.objects.create(
            user=user,
            prn_number=prn,
            college=self.college,
            department=self.department,
            year="3",
            first_name=first_name,
            last_name="Student",
            gender="other",
            student_mobile="9876543210",
            student_email=email,
        )

    def test_students_search_and_stats_use_database_records(self):
        self.create_student()

        response = self.client.get("/api/students/?search=Jor")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["prn_number"], "STC-001")

        stats = self.client.get("/api/students/stats/")
        self.assertEqual(stats.status_code, 200)
        self.assertEqual(stats.data["total_students"], 1)
        self.assertEqual(stats.data["active_students"], 1)
        self.assertEqual(stats.data["total_colleges"], 1)

    def test_admin_can_create_and_retrieve_student_details(self):
        created = self.client.post(
            "/api/students/",
            {
                "prn_number": "STC-002",
                "first_name": "Avery",
                "last_name": "Student",
                "email": "avery@example.com",
                "student_mobile": "9876543211",
                "college": self.college.id,
                "department": self.department.id,
                "year": "2",
                "gender": "female",
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)

        detail = self.client.get(f"/api/students/{created.data['id']}/")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.data["user_email"], "avery@example.com")
        self.assertEqual(detail.data["department_name"], "Computer Science")
        self.assertEqual(detail.data["qualifications"], [])
        self.assertEqual(detail.data["semester_results"], [])
        self.assertTrue(self.User.objects.get(email="avery@example.com").has_usable_password())

    def test_admin_can_create_student_with_password_that_can_log_in(self):
        password = "StrongPass!2026"
        created = self.client.post(
            "/api/students/",
            {
                "prn_number": "STC-010",
                "first_name": "Avery",
                "last_name": "Student",
                "email": "avery@example.com",
                "student_mobile": "9876543211",
                "college": self.college.id,
                "department": self.department.id,
                "year": "2",
                "gender": "female",
                "password": password,
            },
            format="json",
        )

        self.assertEqual(created.status_code, 201, created.data)
        user = self.User.objects.get(email="avery@example.com")
        self.assertTrue(user.password.startswith("pbkdf2_sha256$"))
        self.assertTrue(user.check_password(password))
        login = self.client.post(
            "/api/auth/login/",
            {"email": "avery@example.com", "password": password},
            format="json",
        )
        self.assertEqual(login.status_code, 200)

    def test_updating_student_sets_a_random_password_when_existing_password_is_unusable(self):
        student = self.create_student()
        self.assertFalse(student.user.has_usable_password())

        response = self.client.patch(
            f"/api/students/{student.id}/",
            {"is_verified": True},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        student.user.refresh_from_db()
        self.assertTrue(student.user.has_usable_password())

    def test_deleting_student_also_deletes_its_user(self):
        student = self.create_student()
        user_id = student.user_id

        response = self.client.delete(f"/api/students/{student.id}/")

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Student.objects.filter(pk=student.id).exists())
        self.assertFalse(self.User.objects.filter(pk=user_id).exists())

    def test_import_resolves_college_and_department_names_and_reports_bad_rows(self):
        response = self.client.post(
            "/api/students/import/",
            {
                "students": [
                    {
                        "PRN Number": "STC-003",
                        "Name": "Casey Student",
                        "Email": "casey@example.com",
                        "Phone": "9876543212",
                        "College": self.college.name,
                        "Department": self.department.name,
                        "Year": "4",
                    },
                    {
                        "PRN Number": "STC-004",
                        "Name": "Taylor Student",
                        "Email": "taylor@example.com",
                        "Phone": "9876543213",
                        "College": "Unknown College",
                        "Department": self.department.name,
                        "Year": "4",
                    },
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["created"], 1)
        self.assertEqual(len(response.data["errors"]), 1)
        self.assertTrue(Student.objects.filter(prn_number="STC-003").exists())

    def test_import_resolves_college_and_department_codes(self):
        response = self.client.post(
            "/api/students/import/",
            {
                "students": [
                    {
                        "PRN Number": "STC-005",
                        "Name": "Morgan Student",
                        "Email": "morgan@example.com",
                        "Phone": "9876543214",
                        "College Code": self.college.code,
                        "Department Code": self.department.code,
                        "Year": "2",
                    }
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["created"], 1)
        student = Student.objects.get(prn_number="STC-005")
        self.assertEqual(student.college, self.college)
        self.assertEqual(student.department, self.department)
