from django.db.models import Avg, Max
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.models import (
    Certification,
    Company,
    DriveApplication,
    Internship,
    OfferLetter,
    Project,
    Student,
)
from api.permissions import IsStudent
from api.serializers.student_overview_serializers import (
    StudentOverviewStatsSerializer,
)
from api.views.company_views import check_student_company_eligibility


class StudentOverviewStatsView(APIView):
    """
    GET /api/student/overview-stats/

    Aggregate response backing the student Overview page. Every number is
    scoped to the authenticated student; eligibility counting reuses the
    exact rules the drive list and apply endpoints enforce.
    """

    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        try:
            student = Student.objects.select_related(
                "college", "department"
            ).get(user=request.user)
        except Student.DoesNotExist:
            return Response(
                {"detail": "Student not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        applications = DriveApplication.objects.filter(student=student)

        applied_drives = applications.count()
        placements = applications.filter(outcome="placement").count()
        internship_selections = applications.filter(
            outcome="internship"
        ).count()

        # Count open, incomplete drives this student is eligible for, using
        # the same eligibility function the drive list/apply flow uses.
        eligible_open_drives = 0
        open_companies = Company.objects.filter(
            registration_status="open",
            drive_completed=False,
        ).only(
            "id", "eligible_batch_years", "eligible_branches",
            "eligible_colleges", "ssc_criteria", "hsc_criteria",
            "cgpa_criteria", "backlog_criteria",
        )
        for company in open_companies:
            result = check_student_company_eligibility(student, company)
            if result["eligible"]:
                eligible_open_drives += 1

        offer_letters = OfferLetter.objects.filter(student=student)
        package_stats = offer_letters.aggregate(
            highest=Max("package_value"),
            average=Avg("package_value"),
        )

        data = {
            "applied_drives": applied_drives,
            "eligible_open_drives": eligible_open_drives,
            "internships": Internship.objects.filter(student=student).count(),
            "certifications": Certification.objects.filter(
                student=student
            ).count(),
            "projects": Project.objects.filter(student=student).count(),
            "offer_letters": offer_letters.count(),
            "placements": placements,
            "internship_selections": internship_selections,
            "highest_package_lpa": float(package_stats["highest"] or 0),
            "average_package_lpa": float(package_stats["average"] or 0),
            "is_placed": placements > 0,
        }

        return Response(
            StudentOverviewStatsSerializer(data).data,
            status=status.HTTP_200_OK,
        )
