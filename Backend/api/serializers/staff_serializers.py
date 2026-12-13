import re

from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.db import transaction
from api.models import College, Department, Volunteer, Staff

User = get_user_model()


def validate_unique_user_email(value, current_user=None):
    email = value.strip().lower()
    users = User.objects.filter(email__iexact=email)
    if current_user is not None:
        users = users.exclude(pk=current_user.pk)
    if users.exists():
        raise serializers.ValidationError("A user with this email already exists.")
    return email


def normalize_phone_number(value):
    formatted = re.sub(r"[\s().-]", "", value)
    if not re.fullmatch(r"\+?\d+", formatted):
        raise serializers.ValidationError("Enter a valid phone number.")
    digits = formatted.lstrip("+")
    if not 7 <= len(digits) <= 15:
        raise serializers.ValidationError("Phone number must contain 7 to 15 digits.")
    return digits


class VolunteerSerializer(serializers.ModelSerializer):
    # Fields pulled from the related User, not stored on Volunteer itself
    first_name = serializers.CharField(write_only=True)
    last_name = serializers.CharField(write_only=True)
    email = serializers.EmailField(write_only=True)
    phone_number = serializers.CharField(write_only=True)
    password = serializers.CharField(write_only=True, required=False)

    # Read-only display fields, sourced from the linked user
    volunteer_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_phone_number = serializers.CharField(source='user.phone_number', read_only=True)

    class Meta:
        model = Volunteer
        fields = [
            'id',
            'first_name', 'last_name', 'email', 'phone_number', 'password',
            'volunteer_name', 'user_email', 'user_phone_number',
            'drive', 'drive_name', 'drive_span_days',
            'is_profile_complete', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'is_profile_complete', 'created_at', 'updated_at']

    def validate_email(self, value):
        current_user = self.instance.user if self.instance else None
        return validate_unique_user_email(value, current_user)

    def validate_phone_number(self, value):
        return normalize_phone_number(value)
 
    def validate_drive_span_days(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError("Drive span must be greater than 0.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name')
        email = validated_data.pop('email')
        phone_number = validated_data.pop('phone_number')
        password = validated_data.pop('password', None)

        user = User(
            username=email,
            first_name=first_name,
            last_name=last_name,
            email=email,
            phone_number=phone_number,
            role='volunteer',
        )
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()  # volunteer sets password later, e.g. via "set password" email link
        user.save()

        volunteer = Volunteer.objects.create(user=user, **validated_data)
        return volunteer

    @transaction.atomic
    def update(self, instance, validated_data):
        user = instance.user
        user.first_name = validated_data.pop('first_name', user.first_name)
        user.last_name = validated_data.pop('last_name', user.last_name)
        user.email = validated_data.pop('email', user.email)
        user.phone_number = validated_data.pop('phone_number', user.phone_number)
        password = validated_data.pop('password', None)
        if password:
            user.set_password(password)
        user.save()
        return super().update(instance, validated_data)


class StaffSerializer(serializers.ModelSerializer):
    first_name = serializers.CharField(write_only=True)
    last_name = serializers.CharField(write_only=True)
    email = serializers.EmailField(write_only=True)
    phone_number = serializers.CharField(write_only=True)
    password = serializers.CharField(write_only=True, required=False)

    staff_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_phone_number = serializers.CharField(source='user.phone_number', read_only=True)
    college_name = serializers.CharField(source='college.name', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)

    class Meta:
        model = Staff
        fields = [
            'id',
            'first_name', 'last_name', 'email', 'phone_number', 'password',
            'staff_name', 'user_email', 'user_phone_number',
            'college', 'college_name', 'department', 'department_name', 'role', 'status',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user.is_authenticated and not request.user.is_superuser:
            self.fields["college"].queryset = College.objects.filter(
                university_admin=request.user
            )
            self.fields["department"].queryset = Department.objects.filter(
                college__university_admin=request.user
            )

    def validate(self, attrs):
        college = attrs.get("college", getattr(self.instance, "college", None))
        department = attrs.get("department", getattr(self.instance, "department", None))
        if department and college and department.college_id != college.id:
            raise serializers.ValidationError(
                {"department": "Choose a department from the selected college."}
            )
        return attrs

    def validate_email(self, value):
        current_user = self.instance.user if self.instance else None
        return validate_unique_user_email(value, current_user)

    def validate_phone_number(self, value):
        return normalize_phone_number(value)

    @transaction.atomic
    def create(self, validated_data):
        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name')
        email = validated_data.pop('email')
        phone_number = validated_data.pop('phone_number')
        password = validated_data.pop('password', None)
        role = validated_data.get('role')

        user = User(
            username=email,
            first_name=first_name,
            last_name=last_name,
            email=email,
            phone_number=phone_number,
            role=role,  # keep User.role in sync with Staff.role
        )
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save()

        staff = Staff.objects.create(user=user, **validated_data)
        return staff

    @transaction.atomic
    def update(self, instance, validated_data):
        user = instance.user
        user.first_name = validated_data.pop('first_name', user.first_name)
        user.last_name = validated_data.pop('last_name', user.last_name)
        user.email = validated_data.pop('email', user.email)
        user.phone_number = validated_data.pop('phone_number', user.phone_number)
        user.role = validated_data.get('role', instance.role)
        password = validated_data.pop('password', None)
        if password:
            user.set_password(password)
        user.save()
        return super().update(instance, validated_data)