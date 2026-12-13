from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from api.models import DriveApplication, Volunteer
from api.permissions import IsVolunteer


class VolunteerSelfView(APIView):
    permission_classes = [IsVolunteer]

    def get(self, request):
        try:
            volunteer = Volunteer.objects.select_related("drive").get(user=request.user)
        except Volunteer.DoesNotExist:
            return Response(
                {"detail": "Volunteer profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        drive = volunteer.drive
        assigned_drive = None
        if drive:
            assigned_drive = {
                "id": drive.id,
                "company_name": drive.company_name,
                "job_profile": drive.job_profile,
                "drive_type": drive.drive_type,
                "date": drive.date,
                "venue": drive.venue,
                "salary_offered": drive.salary_offered,
                "internship_stipend": drive.internship_stipend,
                "eligible_branches": drive.eligible_branches,
                "eligible_batch_years": drive.eligible_batch_years,
                "registration_status": drive.registration_status,
                "drive_completed": drive.drive_completed,
                "total_registered": drive.total_registered,
                "candidates_present": drive.candidates_present,
                "total_selected": drive.total_selected,
            }
        applications = []
        if drive:
            applications = [
                {
                    "id": application.id,
                    "name": " ".join(
                        part
                        for part in (
                            application.student.first_name,
                            application.student.middle_name,
                            application.student.last_name,
                        )
                        if part
                    ),
                    "prn_number": application.student.prn_number,
                    "department": application.student.department.name,
                    "year": application.student.year,
                }
                for application in DriveApplication.objects.filter(
                    company=drive
                ).select_related("student", "student__department").order_by("student__prn_number")
            ]

        return Response({
            "id": volunteer.id,
            "name": volunteer.user.get_full_name() or volunteer.user.username,
            "drive_name": volunteer.drive_name,
            "drive_span_days": volunteer.drive_span_days,
            "assigned_drive": assigned_drive,
            "applicants": applications,
        })
