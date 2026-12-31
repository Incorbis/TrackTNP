from rest_framework.routers import DefaultRouter
from django.urls import path, include

from api.views import (
    InternshipViewSet,
    CertificationViewSet,
    OfferLetterViewSet,
    CompanyViewSet,
    VolunteerViewSet,
    StaffViewSet,
    CalendarEventViewSet,
    NotificationViewSet,
    StudentCompanyDriveViewSet,
    ProjectViewSet,
    DriveApplicationViewSet,
    DriveRoundViewSet,
)
from api.views.auth_views import LoginView, LogoutView
from api.views.account_views import AccountSettingsView, AccountPasswordChangeView
from rest_framework_simplejwt.views import TokenRefreshView
from api.views.volunteer_views import (
    VolunteerAttendanceView,
    VolunteerRoundResultView,
    VolunteerSelfView,
)
from api.views.org_views import CollegeViewSet, DepartmentViewSet
from api.views.staff_views import StaffSelfView
from api.views.coordinator_views import CoordinatorOfferLetterView
from api.views.admin_student_views import AdminStudentViewSet
from api.views.student_views import StudentProfileCompleteView
from api.views.overview_views import AdminOverviewStatsView
from api.views.student_overview_views import StudentOverviewStatsView


router = DefaultRouter()


router.register(
    r"internships",
    InternshipViewSet,
    basename="internship",
)


router.register(
    r"certifications",
    CertificationViewSet,
    basename="certification",
)

router.register(
    r"projects",
    ProjectViewSet,
    basename="project",
)


router.register(
    r"offer-letters",
    OfferLetterViewSet,
    basename="offerletter",
)


router.register(
    r"companies",
    CompanyViewSet,
    basename="company",
)


router.register(
    r"notifications",
    NotificationViewSet,
    basename="notification",
)


# ============================================================
# STUDENT COMPANY DRIVES
# ============================================================

router.register(
    r"student/company-drives",
    StudentCompanyDriveViewSet,
    basename="student-company-drive",
)
router.register(
    r'volunteers',
    VolunteerViewSet,
    basename='volunteer'
)

router.register(
    r'staff',
    StaffViewSet,
    basename='staff'
)
router.register(r'events', CalendarEventViewSet, basename='calendarevent')
router.register(r"drive-applications", DriveApplicationViewSet, basename="drive-application")
router.register(r"drive-rounds", DriveRoundViewSet, basename="drive-round")
router.register(r"colleges", CollegeViewSet, basename="college")
router.register(r"departments", DepartmentViewSet, basename="department")
router.register(r"students", AdminStudentViewSet, basename="admin-student")


urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("account/settings/", AccountSettingsView.as_view(), name="account-settings"),
    path("account/change-password/", AccountPasswordChangeView.as_view(), name="account-change-password"),
    path("volunteer/me/", VolunteerSelfView.as_view(), name="volunteer-self"),
    path(
        "volunteer/applications/<int:application_id>/attendance/",
        VolunteerAttendanceView.as_view(),
        name="volunteer-application-attendance",
    ),
    path(
        "volunteer/applications/<int:application_id>/round-result/",
        VolunteerRoundResultView.as_view(),
        name="volunteer-application-round-result",
    ),
    path("students/complete-profile/", StudentProfileCompleteView.as_view(), name="student-complete-profile"),
    path("student/overview-stats/", StudentOverviewStatsView.as_view(), name="student-overview-stats"),
    path("admin/overview-stats/", AdminOverviewStatsView.as_view(), name="admin-overview-stats"),
    path("staff/me/", StaffSelfView.as_view(), name="staff-self"),
    path("coordinator/offer-letters/", CoordinatorOfferLetterView.as_view(), name="coordinator-offer-letters"),
    path(
        "",
        include(router.urls),
    ),
]
