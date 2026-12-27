from django.utils import timezone
from django.db import transaction
from rest_framework import serializers
from api.models import (
    Company,
    CompanyFile,
    DriveRound,
    DriveApplication,
    ApplicationRoundResult,
    StudentDriveFeedback,
)


class CompanyFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyFile
        fields = [
            "id",
            "file",
            "uploaded_at",
        ]
        read_only_fields = [
            "id",
            "uploaded_at",
        ]


class CompanySerializer(serializers.ModelSerializer):
    """
    Full serializer used by CompanyManager.jsx.

    Files are uploaded separately through:
        /companies/<id>/upload-file/
    """

    files = CompanyFileSerializer(
        many=True,
        read_only=True
    )
    configured_rounds = serializers.SerializerMethodField(read_only=True)
    round_count = serializers.IntegerField(
        write_only=True,
        required=False,
        min_value=1,
        max_value=20,
    )
    round_names = serializers.ListField(
        child=serializers.CharField(max_length=100),
        write_only=True,
        required=False,
    )

    class Meta:
        model = Company
        fields = "__all__"
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):
        """
        Validation for:
        1. Registration end date.
        2. Negative integer values.
        """

        date = attrs.get(
            "date",
            getattr(self.instance, "date", None)
        )

        reg_end_date = attrs.get(
            "reg_end_date",
            getattr(self.instance, "reg_end_date", None)
        )

        if date and reg_end_date:
            if reg_end_date < date:
                raise serializers.ValidationError(
                    {
                        "reg_end_date":
                        "Registration end date cannot be before the drive date."
                    }
                )

        if reg_end_date:
            if reg_end_date < timezone.localdate():
                attrs["registration_status"] = "closed"
            elif not attrs.get(
                "drive_completed",
                getattr(self.instance, "drive_completed", False),
            ):
                attrs["registration_status"] = "open"

        round_count = attrs.get("round_count")
        round_names = attrs.get("round_names")
        if round_count is not None and round_names is not None:
            if len(round_names) != round_count:
                raise serializers.ValidationError(
                    {"round_names": "Provide exactly one name for each round."}
                )
            if any(not name.strip() for name in round_names):
                raise serializers.ValidationError(
                    {"round_names": "Round names cannot be blank."}
                )
            normalized_names = [name.strip().casefold() for name in round_names]
            if len(set(normalized_names)) != len(normalized_names):
                raise serializers.ValidationError(
                    {"round_names": "Round names must be unique."}
                )

        integer_fields = [
            "job_openings",

            "total_registered",
            "candidates_present",

            "pccoe_present",
            "pccoer_present",
            "nmiet_present",
            "ncer_present",

            "total_selected",
            "total_selected_pccoe",
            "total_selected_pccoer",
            "total_selected_nmiet",
            "total_selected_ncer",

            "total_internship_selected",
            "total_internship_selected_pccoe",
            "total_internship_selected_pccoer",
            "total_internship_selected_nmiet",
            "total_internship_selected_ncer",
        ]

        for field in integer_fields:

            value = attrs.get(
                field,
                getattr(self.instance, field, None)
            )

            if value is None:
                continue

            if value < 0:
                raise serializers.ValidationError(
                    {
                        field:
                        "Value cannot be negative."
                    }
                )

        return attrs

    def get_configured_rounds(self, company):
        return [
            {"id": item.id, "name": item.name, "sequence": item.sequence}
            for item in company.rounds.all()
        ]

    @staticmethod
    def _sync_rounds(company, round_count=None, round_names=None):
        if round_count is None and round_names is None:
            return

        names = [name.strip() for name in (round_names or [])]
        count = round_count if round_count is not None else len(names)
        names = names[:count]
        names.extend(
            f"Round {index}"
            for index in range(len(names) + 1, count + 1)
        )

        existing = list(company.rounds.order_by("sequence", "id"))
        for sequence, name in enumerate(names, start=1):
            if sequence <= len(existing):
                round_item = existing[sequence - 1]
                if round_item.name != name:
                    round_item.name = name
                    round_item.save(update_fields=["name"])
            else:
                DriveRound.objects.create(
                    company=company,
                    name=name,
                    sequence=sequence,
                )

        for round_item in existing[count:]:
            if round_item.application_results.exists():
                raise serializers.ValidationError(
                    {"round_count": "Rounds with recorded results cannot be removed."}
                )
            round_item.delete()

    @transaction.atomic
    def create(self, validated_data):
        round_count = validated_data.pop("round_count", None)
        round_names = validated_data.pop("round_names", None)
        company = super().create(validated_data)
        self._sync_rounds(company, round_count, round_names)
        return company

    @transaction.atomic
    def update(self, instance, validated_data):
        round_count = validated_data.pop("round_count", None)
        round_names = validated_data.pop("round_names", None)
        company = super().update(instance, validated_data)
        self._sync_rounds(company, round_count, round_names)
        return company


class CompanyListSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer used for:
    - Recent Drives
    - Company Cards
    - Dashboard List
    """

    class Meta:
        model = Company
        fields = [
            "id",
            "company_name",
            "job_profile",
            "date",
            "venue",
            "salary_offered",
            "total_registered",
            "total_selected",
            "total_rounds",
            "registration_status",
            "drive_completed",
        ]

    total_rounds = serializers.SerializerMethodField()

    def get_total_rounds(self, company):
        return company.rounds.count()


class StudentCompanyDriveSerializer(serializers.ModelSerializer):
    """
    Serializer used on the student dashboard.

    Returns company drive information including
    eligibility criteria and uploaded company files.
    """

    files = CompanyFileSerializer(
        many=True,
        read_only=True
    )
    has_applied = serializers.BooleanField(read_only=True)
    is_eligible = serializers.BooleanField(read_only=True)
    eligibility_reasons = serializers.ListField(read_only=True)
    feedback_completed = serializers.BooleanField(read_only=True)

    class Meta:
        model = Company
        fields = [
            "id",

            # Company information
            "company_name",
            "company_related_info",
            "company_type",
            "drive_type",
            "job_profile",
            "job_openings",

            # Drive dates
            "date",
            "month",
            "year",
            "reg_end_date",
            "registration_time",

            # Eligibility
            "recruitment_method",
            "placed_below",
            "eligible_batch_years",
            "eligible_branches",
            "eligible_colleges",
            "ssc_criteria",
            "hsc_criteria",
            "cgpa_criteria",
            "backlog_criteria",

            # Compensation
            "salary_offered",
            "internship_stipend",
            "company_bond",
            "venue",

            # Registration / status
            "resume_required",
            "registration_status",
            "drive_completed",
            "has_applied",
            "is_eligible",
            "eligibility_reasons",
            "feedback_completed",

            # Uploaded files
            "files",

            # Timestamps
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]


class DashboardStatsSerializer(serializers.Serializer):
    """
    Used for:
    - Total Companies
    - Open Registrations
    - Completed Drives
    - Total Placements
    """

    total = serializers.IntegerField()
    open_drives = serializers.IntegerField()
    completed = serializers.IntegerField()
    total_placements = serializers.IntegerField()


class DriveRoundSerializer(serializers.ModelSerializer):
    class Meta:
        model = DriveRound
        fields = ["id", "company", "name", "sequence", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Round name is required.")
        return value


class StudentDriveFeedbackSerializer(serializers.ModelSerializer):
    company = serializers.IntegerField(source="application.company_id", read_only=True)

    class Meta:
        model = StudentDriveFeedback
        fields = [
            "id",
            "company",
            "rating",
            "package_value",
            "number_of_rounds",
            "rounds_info",
            "job_profile",
            "preparation",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "company", "created_at", "updated_at"]

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value


class DriveApplicationSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.company_name", read_only=True)
    drive_type = serializers.CharField(source="company.drive_type", read_only=True)
    salary_offered = serializers.CharField(source="company.salary_offered", read_only=True)
    internship_stipend = serializers.CharField(source="company.internship_stipend", read_only=True)
    venue = serializers.CharField(source="company.venue", read_only=True)
    resume_file = serializers.FileField(read_only=True)
    student_name = serializers.SerializerMethodField()
    student_email = serializers.EmailField(source="student.user.email", read_only=True)
    prn_number = serializers.CharField(source="student.prn_number", read_only=True)
    college_id = serializers.IntegerField(source="student.college_id", read_only=True)
    college_name = serializers.CharField(source="student.college.name", read_only=True)
    department_id = serializers.IntegerField(source="student.department_id", read_only=True)
    department_name = serializers.CharField(source="student.department.name", read_only=True)
    year = serializers.CharField(source="student.year", read_only=True)
    rounds = serializers.SerializerMethodField()
    ready_for_decision = serializers.SerializerMethodField()

    class Meta:
        model = DriveApplication
        fields = [
            "id", "company", "company_name", "drive_type", "salary_offered",
            "internship_stipend", "venue", "student", "student_name", "student_email",
            "prn_number", "college_id", "college_name", "department_id",
            "department_name", "year", "attendance_status", "outcome", "rounds", "ready_for_decision",
            "resume_file", "created_at", "updated_at",
        ]
        read_only_fields = fields

    def get_student_name(self, application):
        student = application.student
        return " ".join(part for part in (student.first_name, student.middle_name, student.last_name) if part)

    def _rounds(self, application):
        recorded = {item.round_id: item.result for item in application.round_results.all()}
        return [
            {
                "id": round_item.id,
                "name": round_item.name,
                "sequence": round_item.sequence,
                "result": recorded.get(round_item.id, "pending"),
            }
            for round_item in application.company.rounds.all()
        ]

    def get_rounds(self, application):
        return self._rounds(application)

    def get_ready_for_decision(self, application):
        rounds = self._rounds(application)
        return bool(rounds) and all(item["result"] == "passed" for item in rounds)
