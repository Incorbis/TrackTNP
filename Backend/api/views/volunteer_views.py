from rest_framework import status
from rest_framework.response import Response
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView

from api.models import (
    ApplicationRoundResult,
    Company,
    DriveApplication,
    DriveRound,
    Volunteer,
)
from api.permissions import IsVolunteer
from api.serializers.company_serializers import DriveApplicationSerializer


def _volunteer_application(request, application_id):
    volunteer = get_object_or_404(Volunteer, user=request.user)
    application = get_object_or_404(
        DriveApplication.objects.select_related(
            "company", "student", "student__department"
        ).prefetch_related("company__rounds", "round_results__round"),
        pk=application_id,
    )
    if not volunteer.drives.filter(pk=application.company_id).exists():
        from rest_framework.exceptions import PermissionDenied
        raise PermissionDenied("This drive is not assigned to you.")
    return application


def _application_response(application):
    return DriveApplicationSerializer(application).data


def _round_payload(application):
    recorded = {
        item.round_id: item.result
        for item in application.round_results.all()
    }
    return [
        {
            "id": round_item.id,
            "name": round_item.name,
            "sequence": round_item.sequence,
            "result": recorded.get(round_item.id, "pending"),
        }
        for round_item in application.company.rounds.all()
    ]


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
            "rounds": [
                {
                    "id": round_item.id,
                    "name": round_item.name,
                    "sequence": round_item.sequence,
                }
                for round_item in drive.rounds.all()
            ],
        }

    def get(self, request):
        try:
            volunteer = Volunteer.objects.get(user=request.user)
        except Volunteer.DoesNotExist:
            return Response(
                {"detail": "Volunteer profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        assigned_drive_ids = set(
            volunteer.drives.values_list("id", flat=True)
        )
        # Include the legacy FK as well. Some existing volunteer rows were
        # assigned before the many-to-many backfill and still only have drive_id.
        if volunteer.drive_id:
            assigned_drive_ids.add(volunteer.drive_id)
        drives = list(
            Company.objects.filter(id__in=assigned_drive_ids)
            .prefetch_related("rounds")
            .order_by("company_name")
        )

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
                "attendance_status": application.attendance_status,
                "outcome": application.outcome,
                "rounds": _round_payload(application),
            }
            for application in DriveApplication.objects.filter(
                company__in=drives
            )
            .select_related("company", "student", "student__department")
            .prefetch_related("company__rounds", "round_results__round")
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


class VolunteerAttendanceView(APIView):
    permission_classes = [IsVolunteer]

    def patch(self, request, application_id):
        application = _volunteer_application(request, application_id)
        attendance_status = request.data.get("attendance_status")
        if attendance_status not in {"present", "absent"}:
            return Response(
                {"attendance_status": "Choose present or absent."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            application.attendance_status = attendance_status
            if attendance_status == "absent":
                application.round_results.all().delete()
                application.outcome = "pending"
                application.finalized_by = None
                application.finalized_at = None
                application.save(
                    update_fields=[
                        "attendance_status",
                        "outcome",
                        "finalized_by",
                        "finalized_at",
                        "updated_at",
                    ]
                )
            else:
                application.save(update_fields=["attendance_status", "updated_at"])

            Company.objects.filter(pk=application.company_id).update(
                candidates_present=DriveApplication.objects.filter(
                    company_id=application.company_id,
                    attendance_status="present",
                ).count()
            )

        application.refresh_from_db()
        return Response(_application_response(application))


class VolunteerRoundResultView(APIView):
    permission_classes = [IsVolunteer]

    def patch(self, request, application_id):
        application = _volunteer_application(request, application_id)
        if application.attendance_status != "present":
            return Response(
                {"detail": "Only present students can progress through rounds."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        round_id = request.data.get("round_id")
        result = request.data.get("result")
        if result not in {"passed", "failed"}:
            return Response(
                {"result": "Choose passed or failed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        round_item = get_object_or_404(
            DriveRound,
            pk=round_id,
            company_id=application.company_id,
        )
        previous_rounds = application.company.rounds.filter(
            sequence__lt=round_item.sequence
        )
        recorded = {
            item.round_id: item.result
            for item in application.round_results.all()
        }
        if any(recorded.get(item.id) != "passed" for item in previous_rounds):
            return Response(
                {"detail": "The student must pass every previous round first."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            round_result, _ = ApplicationRoundResult.objects.get_or_create(
                application=application,
                round=round_item,
            )
            round_result.result = result
            round_result.reviewed_by = request.user
            round_result.save(update_fields=["result", "reviewed_by", "updated_at"])
            if result == "failed":
                ApplicationRoundResult.objects.filter(
                    application=application,
                    round__sequence__gt=round_item.sequence,
                ).delete()
                application.outcome = "pending"
                application.finalized_by = None
                application.finalized_at = None
                application.save(
                    update_fields=[
                        "outcome",
                        "finalized_by",
                        "finalized_at",
                        "updated_at",
                    ]
                )

        application.refresh_from_db()
        return Response(_application_response(application))
