from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from api.models import DriveApplication, Volunteer
from api.permissions import IsVolunteer


class VolunteerSelfView(APIView):
    """
    GET /api/volunteer/me/

    Payload backing the volunteer dashboard. Returns every drive assigned
    to the authenticated volunteer (multi-assignment), plus the merged
    applicant list across those drives. A legacy single `assigned_drive`
    key (the first drive) is kept so older UI surfaces keep rendering.
    """

    permission_classes = [IsVolunteer]

    @staticmethod
    def _drive_payload(drive):
        return {
            "id": drive.id,
            "company_id": drive.id,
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

    def get(self, request):
        try:
            volunteer = Volunteer.objects.get(user=request.user)
        except Volunteer.DoesNotExist:
            return Response(
                {"detail": "Volunteer profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        drives = list(
            volunteer.drives.select_related(None).order_by("company_name")
        )
        # Fallback for rows not yet covered by the backfill (e.g. assigned
        # through the legacy single-drive FK moments before a restart).
        if not drives and volunteer.drive_id:
            drives = [volunteer.drive]

        assigned_drives = [self._drive_payload(drive) for drive in drives]

        applications = [
            {
                "id": application.id,
                "drive_id": application.company_id,
                "company_name": application.company.company_name,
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
                "outcome": application.outcome,
            }
            for application in DriveApplication.objects.filter(
                company__in=drives
            )
            .select_related("company", "student", "student__department")
            .order_by("company__company_name", "student__prn_number")
        ] if drives else []

        return Response({
            "id": volunteer.id,
            "name": volunteer.user.get_full_name() or volunteer.user.username,
            "drive_name": volunteer.drive_name,
            "drive_span_days": volunteer.drive_span_days,
            "assigned_drives": assigned_drives,
            # Legacy single-drive shape (first assigned drive) kept for
            # backward compatibility during UI migration.
            "assigned_drive": assigned_drives[0] if assigned_drives else None,
            "applicants": applications,
        })
