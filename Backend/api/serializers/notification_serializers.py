from rest_framework import serializers

from ..models import Notification, Staff
from ..notifications import create_notification_recipients


class NotificationListSerializer(serializers.ModelSerializer):
    notificationType = serializers.CharField(source="notification_type")
    targetColleges = serializers.JSONField(source="target_colleges")
    targetDepartments = serializers.JSONField(source="target_departments")
    targetYears = serializers.JSONField(source="target_years")
    notifyStudents = serializers.BooleanField(source="notify_students", read_only=True)
    notifyVolunteers = serializers.BooleanField(source="notify_volunteers", read_only=True)
    notifyCoordinators = serializers.BooleanField(source="notify_coordinators", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    createdBy = serializers.SerializerMethodField()
    isRead = serializers.SerializerMethodField()
    recipientCount = serializers.SerializerMethodField()
    readCount = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = [
            "id",
            "title",
            "message",
            "notificationType",
            "targetColleges",
            "targetDepartments",
            "targetYears",
            "notifyStudents",
            "notifyVolunteers",
            "notifyCoordinators",
            "createdBy",
            "createdAt",
            "isRead",
            "recipientCount",
            "readCount",
        ]

    def get_createdBy(self, obj):
        if not obj.created_by:
            return None

        return (
            obj.created_by.get_full_name()
            or obj.created_by.username
        )

    def get_isRead(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        prefetched = getattr(obj, "current_user_recipients", None)
        if prefetched is not None:
            return bool(prefetched and prefetched[0].is_read)
        return obj.recipients.filter(user=request.user, is_read=True).exists()

    def get_recipientCount(self, obj):
        annotated = getattr(obj, "annotated_recipient_count", None)
        if annotated is not None:
            return annotated
        return obj.recipients.count()

    def get_readCount(self, obj):
        annotated = getattr(obj, "annotated_read_count", None)
        if annotated is not None:
            return annotated
        return obj.recipients.filter(is_read=True).count()


class NotificationCreateSerializer(serializers.ModelSerializer):
    notificationType = serializers.ChoiceField(
        source="notification_type",
        choices=Notification.NOTIFICATION_TYPE_CHOICES
    )

    targetColleges = serializers.ListField(
        source="target_colleges",
        child=serializers.CharField(),
        required=False,
        default=list
    )

    targetDepartments = serializers.ListField(
        source="target_departments",
        child=serializers.CharField(),
        required=False,
        default=list
    )

    targetYears = serializers.ListField(
        source="target_years",
        child=serializers.CharField(),
        required=False,
        default=list
    )

    notifyStudents = serializers.BooleanField(
        source="notify_students",
        required=False,
        default=True,
    )

    notifyVolunteers = serializers.BooleanField(
        source="notify_volunteers",
        required=False,
        default=True,
    )

    notifyCoordinators = serializers.BooleanField(
        source="notify_coordinators",
        required=False,
        default=True,
    )

    class Meta:
        model = Notification
        fields = [
            "id",
            "title",
            "message",
            "notificationType",
            "targetColleges",
            "targetDepartments",
            "targetYears",
            "notifyStudents",
            "notifyVolunteers",
            "notifyCoordinators",
        ]

    def validate_title(self, value):
        value = value.strip()

        if len(value) < 5:
            raise serializers.ValidationError(
                "Title must be at least 5 characters."
            )

        if len(value) > 200:
            raise serializers.ValidationError(
                "Title must not exceed 200 characters."
            )

        return value

    def validate_message(self, value):
        value = value.strip()

        if len(value) < 10:
            raise serializers.ValidationError(
                "Message must be at least 10 characters."
            )

        return value

    def validate(self, attrs):
        notify_students = attrs.get(
            "notify_students",
            getattr(self.instance, "notify_students", True),
        )
        notify_volunteers = attrs.get(
            "notify_volunteers",
            getattr(self.instance, "notify_volunteers", True),
        )
        notify_coordinators = attrs.get(
            "notify_coordinators",
            getattr(self.instance, "notify_coordinators", True),
        )
        if not (notify_students or notify_volunteers or notify_coordinators):
            raise serializers.ValidationError(
                "Select at least one recipient group (students, volunteers, or coordinators)."
            )

        request = self.context.get("request")
        user = getattr(request, "user", None)
        role = getattr(user, "role", None)

        if role not in {"college_coordinator", "department_coordinator"}:
            return attrs

        try:
            staff = Staff.objects.select_related("college", "department").get(
                user=user
            )
        except Staff.DoesNotExist:
            raise serializers.ValidationError(
                "No staff profile is linked to this account."
            )

        if not staff.college_id:
            raise serializers.ValidationError(
                "Your staff profile is not linked to a college."
            )

        attrs["target_colleges"] = [str(staff.college_id)]

        if role == "department_coordinator":
            if not staff.department_id:
                raise serializers.ValidationError(
                    "Your staff profile is not linked to a department."
                )
            attrs["target_departments"] = [str(staff.department_id)]

        return attrs

    def create(self, validated_data):
        request = self.context.get("request")

        notification = Notification.objects.create(
            **validated_data,
            created_by=(
                request.user
                if request and request.user.is_authenticated
                else None
            ),
        )

        create_notification_recipients(notification)

        return notification

    def to_representation(self, instance):
        return NotificationListSerializer(
            instance,
            context=self.context
        ).data


class NotificationStatsSerializer(serializers.Serializer):
    totalNotifications = serializers.IntegerField()
    totalRecipients = serializers.IntegerField()
    byType = serializers.DictField(
        child=serializers.IntegerField()
    )