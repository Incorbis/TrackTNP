import re

from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from api.models import College, Department, Volunteer, Staff

User = get_user_model()


def validate_account_password(value):
    if not value:
        return value
    try:
        validate_password(value)
    except DjangoValidationError as error:
        raise serializers.ValidationError(list(error.messages)) from error
    return value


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


def normalize_mobile_number(value):
    digits = normalize_phone_number(value)
    local = digits[2:] if digits.startswith("91") and len(digits) == 12 else digits
    if len(local) != 10 or local[0] not in "6789":
        raise serializers.ValidationError(
            "Enter a valid 10-digit mobile number starting with 6-9 (optional +91)."
        )
    return digits


class VolunteerSerializer(serializers.ModelSerializer):
    # Fields pulled from the related User, not stored on Volunteer itself
    first_name = serializers.CharField(write_only=True, max_length=150)
    last_name = serializers.CharField(
        write_only=True, required=False, allow_blank=True, max_length=150
    )
    email = serializers.EmailField(write_only=True, max_length=254)
    phone_number = serializers.CharField(write_only=True)
    password = serializers.CharField(
        write_only=True, required=False, allow_blank=True, trim_whitespace=False
    )

    # Multi-drive assignment payload: list of currently active drive PKs.
    drive_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False,
    )

    # Read-only display fields, sourced from the linked user
    volunteer_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_first_name = serializers.CharField(source='user.first_name', read_only=True)
    user_last_name = serializers.CharField(source='user.last_name', read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_phone_number = serializers.CharField(source='user.phone_number', read_only=True)

    # Read-only summaries of every assigned drive, for list rows and modals
    drives = serializers.SerializerMethodField()
    college_name = serializers.CharField(source='college.name', read_only=True)

    class Meta:
        model = Volunteer
        fields = [
            'id',
            'first_name', 'last_name', 'email', 'phone_number', 'password',
            'volunteer_name', 'user_first_name', 'user_last_name',
            'user_email', 'user_phone_number',
            'college', 'college_name',
            'drive_ids', 'drives', 'drive', 'drive_name', 'drive_span_days',
            'is_profile_complete', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'is_profile_complete', 'created_at', 'updated_at',
            # drive_name mirrors the assigned drives; it must never be
            # free-typed by the client, otherwise the admin table and the
            # volunteer dashboard can disagree about assignments.
            'drive_name',
        ]

    def get_drives(self, volunteer):
        return [
            {
                'id': drive.id,
                'company_name': drive.company_name,
                'job_profile': drive.job_profile,
                'drive_type': drive.drive_type,
                'date': drive.date,
                'venue': drive.venue,
                'registration_status': drive.registration_status,
                'drive_completed': drive.drive_completed,
                'total_registered': drive.total_registered,
            }
            for drive in volunteer.drives.all()
        ]

    def validate_email(self, value):
        current_user = self.instance.user if self.instance else None
        return validate_unique_user_email(value, current_user)

    def validate_phone_number(self, value):
        return normalize_mobile_number(value)

    def validate_password(self, value):
        return validate_account_password(value)

    def _validated_active_drives(self, drive_ids):
        from api.models import Company
        if drive_ids is None:
            return None
        drives = Company.objects.filter(id__in=drive_ids)
        found_ids = {drive.id for drive in drives}
        missing = [pk for pk in drive_ids if pk not in found_ids]
        if missing:
            raise serializers.ValidationError(
                {'drive_ids': f'Drive(s) {missing} do not exist.'}
            )
        for drive in drives:
            if drive.registration_status != 'open' or drive.drive_completed:
                raise serializers.ValidationError(
                    {'drive_ids': 'Assign only drives that are currently open for registration and not completed.'}
                )
        return list(drives)

    def validate(self, attrs):
        if self.instance is None:
            for field in ('first_name', 'email', 'phone_number'):
                if not attrs.get(field):
                    raise serializers.ValidationError(
                        {field: 'This field is required when creating a volunteer.'}
                    )
        if 'drive_ids' in attrs:
            attrs['_resolved_drives'] = self._validated_active_drives(attrs.pop('drive_ids'))
        # Drop any legacy free-text drive span so it can never desync from
        # the assigned drives.
        attrs.pop('drive_span_days', None)
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        first_name = validated_data.pop('first_name')
        last_name = validated_data.pop('last_name', '')
        email = validated_data.pop('email')
        phone_number = validated_data.pop('phone_number')
        password = validated_data.pop('password', None)
        resolved_drives = validated_data.pop('_resolved_drives', None) or []
        college = validated_data.pop('college', None)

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

        volunteer = Volunteer.objects.create(
            user=user,
            college=college,
            drive=resolved_drives[0] if resolved_drives else None,
            # drive_name is derived, never client-supplied
            drive_name=', '.join(d.company_name for d in resolved_drives),
        )
        if resolved_drives:
            volunteer.drives.set(resolved_drives)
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

        if '_resolved_drives' in validated_data:
            resolved_drives = validated_data.pop('_resolved_drives') or []
            instance.drives.set(resolved_drives)
            validated_data['drive'] = resolved_drives[0] if resolved_drives else None
            validated_data['drive_name'] = ', '.join(
                d.company_name for d in resolved_drives
            )

        return super().update(instance, validated_data)


class StaffSerializer(serializers.ModelSerializer):
    first_name = serializers.CharField(write_only=True)
    last_name = serializers.CharField(write_only=True)
    email = serializers.EmailField(write_only=True)
    phone_number = serializers.CharField(write_only=True)
    password = serializers.CharField(
        write_only=True, required=False, allow_blank=True, trim_whitespace=False
    )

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

    def validate_password(self, value):
        return validate_account_password(value)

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