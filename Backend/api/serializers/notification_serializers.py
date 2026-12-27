from rest_framework import serializers

from ..models import Notification, NotificationRecipient, Student


class NotificationListSerializer(serializers.ModelSerializer):
    notificationType = serializers.CharField(source="notification_type")
    targetColleges = serializers.JSONField(source="target_colleges")
    targetDepartments = serializers.JSONField(source="target_departments")
    targetYears = serializers.JSONField(source="target_years")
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
        return obj.recipients.count()

    def get_readCount(self, obj):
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

        # ---------------------------------------------------------
        # Create recipient rows for matching students
        # ---------------------------------------------------------

        target_colleges = notification.target_colleges or []
        target_departments = notification.target_departments or []
        target_years = notification.target_years or []

        students = Student.objects.select_related(
            "college",
            "department",
            "user",
        ).all()

        matching_students = []

        for student in students:

            # Empty target = all
            college_match = (
                not target_colleges
                or str(student.college_id) in [str(x) for x in target_colleges]
                or str(student.college.name) in [str(x) for x in target_colleges]
                or str(getattr(student.college, "code", "")) in [
                    str(x) for x in target_colleges
                ]
            )

            department_match = (
                not target_departments
                or str(student.department_id) in [
                    str(x) for x in target_departments
                ]
                or str(student.department.name) in [
                    str(x) for x in target_departments
                ]
                or str(getattr(student.department, "code", "")) in [
                    str(x) for x in target_departments
                ]
            )

            year_match = (
                not target_years
                or str(student.year) in [
                    str(x) for x in target_years
                ]
            )

            if college_match and department_match and year_match:
                matching_students.append(
                    NotificationRecipient(
                        notification=notification,
                        user=student.user,
                    )
                )

        if not target_colleges and not target_departments and not target_years:
            from ..models import Volunteer
            matching_students.extend(
                NotificationRecipient(
                    notification=notification,
                    user_id=user_id,
                )
                for user_id in Volunteer.objects.values_list("user_id", flat=True)
            )

        NotificationRecipient.objects.bulk_create(
            matching_students,
            ignore_conflicts=True,
        )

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