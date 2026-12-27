from django.db import transaction
from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from api.models import ApplicationRoundResult, DriveApplication, DriveRound, Staff
from api.permissions import IsAdmin, IsAdminOrStaffResults
from api.serializers.company_serializers import DriveApplicationSerializer, DriveRoundSerializer


class DriveRoundViewSet(viewsets.ModelViewSet):
    queryset = DriveRound.objects.select_related("company").all()
    serializer_class = DriveRoundSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        queryset = super().get_queryset()
        company_id = self.request.query_params.get("company")
        if company_id:
            queryset = queryset.filter(company_id=company_id)
        return queryset

    def perform_destroy(self, instance):
        if instance.application_results.exists():
            from rest_framework.exceptions import ValidationError
            raise ValidationError({"detail": "A round with recorded candidate results cannot be deleted."})
        instance.delete()


class DriveApplicationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = DriveApplicationSerializer
    permission_classes = [IsAdminOrStaffResults]

    def get_queryset(self):
        queryset = DriveApplication.objects.select_related(
            "company", "student", "student__college", "student__department"
        ).prefetch_related("company__rounds", "round_results__round")
        user = self.request.user
        if user.role == "admin" and user.is_superuser:
            pass
        elif user.role == "admin":
            queryset = queryset.filter(student__college__university_admin=user)
        else:
            try:
                staff = Staff.objects.get(user=user, status="active")
            except Staff.DoesNotExist:
                return queryset.none()
            queryset = queryset.filter(student__college_id=staff.college_id)
            if user.role == "department_coordinator":
                if not staff.department_id:
                    return queryset.none()
                queryset = queryset.filter(student__department_id=staff.department_id)

        company_id = self.request.query_params.get("company")
        outcome = self.request.query_params.get("outcome")
        search = self.request.query_params.get("search", "").strip()
        if company_id:
            queryset = queryset.filter(company_id=company_id)
        if outcome:
            queryset = queryset.filter(outcome=outcome)
        if search:
            queryset = queryset.filter(
                Q(student__first_name__icontains=search)
                | Q(student__last_name__icontains=search)
                | Q(student__prn_number__icontains=search)
                | Q(company__company_name__icontains=search)
            )
        return queryset

    @action(detail=True, methods=["patch"], permission_classes=[IsAdmin], url_path="round-result")
    def record_round_result(self, request, pk=None):
        application = self.get_object()
        if application.attendance_status != "present":
            return Response(
                {"detail": "Only present students can progress through rounds."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        round_id = request.data.get("round_id")
        result = request.data.get("result")
        if result not in {choice[0] for choice in ApplicationRoundResult.RESULT_CHOICES}:
            return Response(
                {"result": "Choose pending, passed, or failed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        round_item = get_object_or_404(DriveRound, pk=round_id, company_id=application.company_id)
        previous_rounds = application.company.rounds.filter(
            sequence__lt=round_item.sequence
        )
        recorded = {
            result.round_id: result.result
            for result in application.round_results.all()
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

            if result != "passed":
                ApplicationRoundResult.objects.filter(
                    application=application,
                    round__sequence__gt=round_item.sequence,
                ).delete()
                application.outcome = "pending"
                application.finalized_by = None
                application.finalized_at = None
                application.save(update_fields=["outcome", "finalized_by", "finalized_at", "updated_at"])

        application.refresh_from_db()
        return Response(self.get_serializer(application).data)

    @action(detail=True, methods=["patch"], permission_classes=[IsAdmin], url_path="decision")
    def set_decision(self, request, pk=None):
        application = self.get_object()
        if application.attendance_status != "present":
            return Response(
                {"detail": "Only present students can receive a final decision."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        outcome = request.data.get("outcome")
        valid_outcomes = {choice[0] for choice in DriveApplication.OUTCOME_CHOICES}
        if outcome not in valid_outcomes:
            return Response(
                {"outcome": "Choose pending, internship, placement, or not_selected."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        configured_rounds = list(application.company.rounds.all())
        recorded = {
            result.round_id: result.result
            for result in application.round_results.all()
        }
        round_states = [recorded.get(item.id, "pending") for item in configured_rounds]
        all_rounds_passed = bool(round_states) and all(state == "passed" for state in round_states)
        all_rounds_completed = bool(round_states) and all(state != "pending" for state in round_states)

        if outcome in {"internship", "placement"} and not all_rounds_passed:
            return Response(
                {"detail": "A placement outcome requires every configured round to be passed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if outcome == "not_selected" and not all_rounds_completed:
            return Response(
                {"detail": "Complete every configured round before finalizing this candidate."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        application.outcome = outcome
        application.finalized_by = request.user if outcome != "pending" else None
        application.finalized_at = timezone.now() if outcome != "pending" else None
        application.save(update_fields=["outcome", "finalized_by", "finalized_at", "updated_at"])
        return Response(self.get_serializer(application).data)
