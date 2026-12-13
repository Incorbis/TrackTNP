from django.db.models import Q

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Notification, NotificationRecipient, Student

from .serializers import (
    NotificationCreateSerializer,
    NotificationListSerializer,
    NotificationStatsSerializer,
)
from api.permissions import IsAdmin


class NotificationPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100


class NotificationViewSet(viewsets.ModelViewSet):
    """
    Notification API.

    GET    /api/notifications/
    GET    /api/notifications/stats/
    POST   /api/notifications/
    DELETE /api/notifications/{id}/
    POST   /api/notifications/{id}/mark_read/
    """

    queryset = Notification.objects.all()

    pagination_class = NotificationPagination

    def get_permissions(self):
        if self.action in {"create", "update", "partial_update", "destroy", "stats"}:
            return [IsAdmin()]
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.action == "create":
            return NotificationCreateSerializer

        return NotificationListSerializer

    def get_queryset(self):
        queryset = super().get_queryset().prefetch_related(
            "recipients",
        )

        # ---------------------------------------------------------
        # STUDENT TARGET FILTER
        # ---------------------------------------------------------
        #
        # Only apply this filtering when the logged-in request
        # belongs to a Student.
        #
        # Empty target list means "everyone".
        # ---------------------------------------------------------

        student = None

        if self.request.user.is_authenticated:
            try:
                student = Student.objects.select_related(
                    "college",
                    "department",
                ).get(
                    user=self.request.user
                )
            except Student.DoesNotExist:
                student = None

        if student:
            matching_ids = []

            for notification in queryset:

                target_colleges = (
                    notification.target_colleges or []
                )

                target_departments = (
                    notification.target_departments or []
                )

                target_years = (
                    notification.target_years or []
                )

                # -------------------------------------------------
                # College matching
                # -------------------------------------------------

                college_match = (
                    not target_colleges
                    or str(student.college_id)
                    in [str(value) for value in target_colleges]
                    or str(student.college.name)
                    in [str(value) for value in target_colleges]
                    or str(getattr(student.college, "code", ""))
                    in [str(value) for value in target_colleges]
                )

                # -------------------------------------------------
                # Department matching
                # -------------------------------------------------

                department_match = (
                    not target_departments
                    or str(student.department_id)
                    in [
                        str(value)
                        for value in target_departments
                    ]
                    or str(student.department.name)
                    in [
                        str(value)
                        for value in target_departments
                    ]
                    or str(getattr(student.department, "code", ""))
                    in [
                        str(value)
                        for value in target_departments
                    ]
                )

                # -------------------------------------------------
                # Year matching
                # -------------------------------------------------

                year_match = (
                    not target_years
                    or str(student.year)
                    in [
                        str(value)
                        for value in target_years
                    ]
                )

                # -------------------------------------------------
                # Final match
                # -------------------------------------------------

                if (
                    college_match
                    and department_match
                    and year_match
                ):
                    matching_ids.append(notification.id)

            queryset = queryset.filter(
                id__in=matching_ids
            )
        elif self.request.user.is_authenticated and self.request.user.role == "volunteer":
            queryset = queryset.filter(
                recipients__user=self.request.user,
            ).distinct()

        # ---------------------------------------------------------
        # SEARCH
        # ---------------------------------------------------------

        search = self.request.query_params.get(
            "search",
            ""
        ).strip()

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(message__icontains=search)
            )

        # ---------------------------------------------------------
        # NOTIFICATION TYPE
        # ---------------------------------------------------------

        notification_type = self.request.query_params.get(
            "notificationType",
            "all"
        )

        if (
            notification_type
            and notification_type != "all"
        ):
            queryset = queryset.filter(
                notification_type=notification_type
            )

        return queryset

    @action(
        detail=False,
        methods=["get"]
    )
    def stats(self, request):
        queryset = Notification.objects.all()

        by_type = {
            key: queryset.filter(
                notification_type=key
            ).count()
            for key, _ in Notification.NOTIFICATION_TYPE_CHOICES
        }

        data = {
            "totalNotifications": queryset.count(),
            "totalRecipients": NotificationRecipient.objects.count(),
            "byType": by_type,
        }

        return Response(
            NotificationStatsSerializer(data).data
        )

    @action(
        detail=True,
        methods=["post"],
        url_path="mark_read"
    )
    def mark_read(self, request, pk=None):

        notification = self.get_object()

        # Authentication is required to mark a notification
        # as read.
        if not request.user.is_authenticated:
            return Response(
                {
                    "detail": (
                        "Authentication is required "
                        "to mark a notification as read."
                    )
                },
                status=401,
            )

        receipt, _ = (
            NotificationRecipient.objects.get_or_create(
                notification=notification,
                user=request.user,
            )
        )

        receipt.mark_read()

        return Response(
            NotificationListSerializer(
                notification,
                context={
                    "request": request
                },
            ).data
        )