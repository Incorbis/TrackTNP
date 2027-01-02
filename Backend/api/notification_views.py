from django.db.models import (
    Count,
    IntegerField,
    OuterRef,
    Prefetch,
    Q,
    Subquery,
)
from django.db.models.functions import Coalesce

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Notification, NotificationRecipient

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
        queryset = super().get_queryset()
        user = self.request.user

        if not user.is_authenticated:
            return queryset.none()

        if user.is_staff or user.is_superuser or user.role == "admin":
            pass
        elif user.role in {
            "student",
            "volunteer",
            "college_coordinator",
            "department_coordinator",
        }:
            queryset = queryset.filter(
                recipients__user=user,
            ).distinct()
        else:
            return queryset.none()

        recipient_counts = (
            NotificationRecipient.objects.filter(notification=OuterRef("pk"))
            .order_by()
            .values("notification")
            .annotate(total=Count("id"))
            .values("total")
        )
        read_counts = (
            NotificationRecipient.objects.filter(
                notification=OuterRef("pk"),
                is_read=True,
            )
            .order_by()
            .values("notification")
            .annotate(total=Count("id"))
            .values("total")
        )

        queryset = queryset.annotate(
            annotated_recipient_count=Coalesce(
                Subquery(recipient_counts, output_field=IntegerField()),
                0,
            ),
            annotated_read_count=Coalesce(
                Subquery(read_counts, output_field=IntegerField()),
                0,
            ),
        ).prefetch_related(
            Prefetch(
                "recipients",
                queryset=NotificationRecipient.objects.filter(user=user),
                to_attr="current_user_recipients",
            )
        )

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

        notification = self.get_queryset().get(pk=notification.pk)

        return Response(
            NotificationListSerializer(
                notification,
                context={
                    "request": request
                },
            ).data
        )