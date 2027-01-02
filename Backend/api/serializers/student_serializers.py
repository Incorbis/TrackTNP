import secrets

from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.db import transaction
from api.models import (
    Achievement,
    CodingPlatform,
    College,
    Certification,
    Department,
    Internship,
    OfferLetter,
    PastQualification,
    Project,
    SemesterResult,
    Student,
)
from api.serializers.staff_serializers import (
    normalize_phone_number,
    validate_account_password,
    validate_unique_user_email,
)

User = get_user_model()


class StudentAdminListSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    college_name = serializers.CharField(source="college.name", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)

    class Meta:
        model = Student
        fields = [
            "id", "prn_number", "first_name", "middle_name", "last_name",
            "user_email", "student_email", "student_mobile", "status", "year",
            "college", "college_name", "department", "department_name", "gender",
        ]


class PastQualificationAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = PastQualification
        exclude = ["student"]


class SemesterResultAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = SemesterResult
        exclude = ["student"]


class CodingPlatformAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = CodingPlatform
        exclude = ["student"]


class AchievementAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Achievement
        exclude = ["student"]


class StudentAdminSerializer(StudentAdminListSerializer):
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(
        write_only=True, required=False, allow_blank=True, trim_whitespace=False
    )
    student_email = serializers.EmailField(required=False)
    college = serializers.PrimaryKeyRelatedField(queryset=College.objects.all())
    department = serializers.PrimaryKeyRelatedField(queryset=Department.objects.all())
    gender = serializers.ChoiceField(choices=Student.GENDER_CHOICES, default="other")

    class Meta(StudentAdminListSerializer.Meta):
        fields = StudentAdminListSerializer.Meta.fields + [
            "email", "password", "parent_mobile", "personal_email", "is_verified",
        ]
        read_only_fields = ["id", "user_email", "college_name", "department_name"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request and request.user.is_authenticated and not request.user.is_superuser:
            colleges = College.objects.filter(university_admin=request.user)
            self.fields["college"].queryset = colleges
            self.fields["department"].queryset = Department.objects.filter(college__in=colleges)

    def validate_email(self, value):
        current_user = self.instance.user if self.instance else None
        return validate_unique_user_email(value, current_user)

    def validate_password(self, value):
        return validate_account_password(value)

    def validate_student_mobile(self, value):
        return normalize_phone_number(value)

    def validate_year(self, value):
        value = str(value).strip()
        if value in {"1", "2", "3", "4"}:
            return value
        if len(value) != 4 or not value.isdigit():
            raise serializers.ValidationError("Batch year must be a four-digit year.")
        return value

    def validate(self, attrs):
        college = attrs.get("college", getattr(self.instance, "college", None))
        department = attrs.get("department", getattr(self.instance, "department", None))
        if college and department and department.college_id != college.id:
            raise serializers.ValidationError(
                {"department": "Choose a department from the selected college."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        email = validated_data.pop("email")
        password = validated_data.pop("password", "")
        validated_data.setdefault("student_email", email)
        student_mobile = validated_data["student_mobile"]
        user = User(
            username=email,
            email=email,
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            phone_number=student_mobile,
            role="student",
        )
        user.set_password(password or secrets.token_urlsafe(32))
        user.save()
        return Student.objects.create(user=user, **validated_data)

    @transaction.atomic
    def update(self, instance, validated_data):
        email = validated_data.pop("email", None)
        password = validated_data.pop("password", "")
        if email:
            validated_data["student_email"] = email
        user = instance.user
        user.first_name = validated_data.get("first_name", instance.first_name)
        user.last_name = validated_data.get("last_name", instance.last_name)
        user.phone_number = validated_data.get("student_mobile", instance.student_mobile)
        if password:
            user.set_password(password)
        elif not user.has_usable_password():
            user.set_password(secrets.token_urlsafe(32))
        if email:
            user.email = email
            user.username = email
        user.save()
        return super().update(instance, validated_data)


class InternshipSerializer(serializers.ModelSerializer):
    class Meta:
        model = Internship
        fields = [
            'id',
            'student',
            'company_name',
            'company_type',
            'stipend',
            'start_date',
            'end_date',
            'offer_letter',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'student', 'created_at', 'updated_at']

    def validate(self, data):
        start = data.get('start_date') or getattr(self.instance, 'start_date', None)
        end = data.get('end_date') or getattr(self.instance, 'end_date', None)
        if start and end and end < start:
            raise serializers.ValidationError("end_date cannot be before start_date.")
        return data
    

class CertificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Certification
        fields = [
            'id', 'student', 'certification_name', 'platform',
            'duration', 'certificate_file', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'student', 'created_at', 'updated_at']

    def validate_duration(self, value):
        if value <= 0:
            raise serializers.ValidationError("Duration must be greater than 0.")
        return value
    
class OfferLetterSerializer(serializers.ModelSerializer):
    class Meta:
        model = OfferLetter
        fields = [
            'id', 'student', 'company', 'company_name', 'company_type',
            'offer_type', 'package_value', 'status',
            'offer_letter_file', 'joining_letter_file',
            'joining_date', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'student', 'created_at', 'updated_at']

    def validate_package_value(self, value):
        if value <= 0:
            raise serializers.ValidationError("Package value must be greater than 0.")
        return value

    def validate(self, data):
        status = data.get('status') or getattr(self.instance, 'status', 'offer')
        joining_letter = data.get('joining_letter_file') or getattr(self.instance, 'joining_letter_file', None)
        if status == 'final' and not joining_letter:
            raise serializers.ValidationError(
                {"joining_letter_file": "Joining letter is required for a final offer."}
            )
        return data
    
class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = [
            'id', 'student', 'project_title', 'technologies',
            'group_members', 'description', 'project_link',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'student', 'created_at', 'updated_at']

    def validate_group_members(self, value):
        if value <= 0:
            raise serializers.ValidationError("Group members must be greater than 0.")
        return value

    def validate_description(self, value):
        if len(value.strip()) < 20:
            raise serializers.ValidationError("Description must be at least 20 characters.")
        return value


class StudentAdminDetailSerializer(StudentAdminListSerializer):
    qualifications = PastQualificationAdminSerializer(many=True, read_only=True)
    semester_results = SemesterResultAdminSerializer(many=True, read_only=True)
    coding_platforms = CodingPlatformAdminSerializer(many=True, read_only=True)
    achievements = AchievementAdminSerializer(many=True, read_only=True)
    internships = InternshipSerializer(many=True, read_only=True)
    certifications = CertificationSerializer(many=True, read_only=True)
    projects = ProjectSerializer(many=True, read_only=True)
    offer_letters = OfferLetterSerializer(many=True, read_only=True)

    class Meta(StudentAdminListSerializer.Meta):
        fields = StudentAdminListSerializer.Meta.fields + [
            "date_of_birth", "parent_mobile", "personal_email",
            "parent_email", "linkedin", "aadhar_no", "pan_no", "passport_no",
            "temporary_address", "permanent_address", "home_town", "home_district",
            "home_state", "profession_of_father", "designation_of_father",
            "organization_of_working", "university_reg_no", "roll_no", "division",
            "honours", "live_backlogs", "dead_backlogs", "years_down", "is_verified",
            "created_at", "updated_at", "qualifications", "semester_results",
            "coding_platforms", "achievements", "internships", "certifications",
            "projects", "offer_letters",
        ]


# ---------------------------------------------------------------------------
# Student self-profile update (first-time login)
# ---------------------------------------------------------------------------

class PastQualificationSelfSerializer(serializers.ModelSerializer):
    board = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = PastQualification
        fields = [
            "qualification_type", "board", "passing_year",
            "institution_name", "city", "district", "state", "percentage",
        ]


class SemesterResultSelfSerializer(serializers.ModelSerializer):
    class Meta:
        model = SemesterResult
        fields = ["semester", "sgpa"]


class CodingPlatformSelfSerializer(serializers.ModelSerializer):
    profile_url = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = CodingPlatform
        fields = ["platform_name", "profile_url"]


class AchievementSelfSerializer(serializers.ModelSerializer):
    class Meta:
        model = Achievement
        fields = ["achievement_type", "description"]


class StudentFirstLoginSerializer(serializers.ModelSerializer):
    """
    Student-facing serializer for the first-time profile completion form.
    Accepts nested qualifications, semester results, coding platforms, and
    achievements. On successful save it sets is_verified = True.
    """
    qualifications = PastQualificationSelfSerializer(many=True, required=False)
    semester_results = SemesterResultSelfSerializer(many=True, required=False)
    coding_platforms = CodingPlatformSelfSerializer(many=True, required=False)
    achievements = AchievementSelfSerializer(many=True, required=False)

    # linkedin is a URLField on the model but we accept any string here
    # so students can type with or without https://
    linkedin = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = Student
        fields = [
            # personal
            "first_name", "middle_name", "last_name",
            "gender", "date_of_birth",
            "student_mobile", "parent_mobile",
            "student_email", "personal_email", "parent_email",
            "linkedin", "aadhar_no",
            # address / academic extras
            "home_town", "home_state",
            "university_reg_no", "roll_no", "division", "honours",
            "live_backlogs", "dead_backlogs", "years_down",
            # nested
            "qualifications", "semester_results",
            "coding_platforms", "achievements",
        ]

    # ---- field-level validators ----

    def validate_student_mobile(self, value):
        return normalize_phone_number(value)

    def validate_parent_mobile(self, value):
        if value:
            return normalize_phone_number(value)
        return value

    # ---- create nested objects ----

    @transaction.atomic
    def update(self, instance, validated_data):
        qualifications_data = validated_data.pop("qualifications", None)
        semester_results_data = validated_data.pop("semester_results", None)
        coding_platforms_data = validated_data.pop("coding_platforms", None)
        achievements_data = validated_data.pop("achievements", None)

        # Update the Student scalar fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.is_verified = True
        instance.save()

        # Sync qualifications (upsert by qualification_type)
        if qualifications_data is not None:
            for qual in qualifications_data:
                PastQualification.objects.update_or_create(
                    student=instance,
                    qualification_type=qual["qualification_type"],
                    defaults={k: v for k, v in qual.items() if k != "qualification_type"},
                )

        # Sync semester results (upsert by semester)
        if semester_results_data is not None:
            for result in semester_results_data:
                SemesterResult.objects.update_or_create(
                    student=instance,
                    semester=result["semester"],
                    defaults={"sgpa": result["sgpa"]},
                )

        # Sync coding platforms (upsert by platform_name)
        if coding_platforms_data is not None:
            for cp in coding_platforms_data:
                if cp.get("profile_url"):
                    CodingPlatform.objects.update_or_create(
                        student=instance,
                        platform_name=cp["platform_name"],
                        defaults={"profile_url": cp["profile_url"]},
                    )

        # Upsert achievements by type (replace existing description)
        if achievements_data is not None:
            for ach in achievements_data:
                if ach.get("description", "").strip():
                    Achievement.objects.update_or_create(
                        student=instance,
                        achievement_type=ach["achievement_type"],
                        defaults={"description": ach["description"]},
                    )

        # Also keep User name in sync
        user = instance.user
        user.first_name = instance.first_name
        user.last_name = instance.last_name
        user.save(update_fields=["first_name", "last_name"])

        return instance
