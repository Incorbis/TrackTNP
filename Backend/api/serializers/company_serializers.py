from rest_framework import serializers
from api.models import Company, CompanyFile, DriveRound, DriveApplication, ApplicationRoundResult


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
            "total_selected",
            "registration_status",
            "drive_completed",
        ]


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


class DriveApplicationSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source="company.company_name", read_only=True)
    drive_type = serializers.CharField(source="company.drive_type", read_only=True)
    salary_offered = serializers.CharField(source="company.salary_offered", read_only=True)
    internship_stipend = serializers.CharField(source="company.internship_stipend", read_only=True)
    venue = serializers.CharField(source="company.venue", read_only=True)
    student_name = serializers.SerializerMethodField()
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
            "internship_stipend", "venue", "student", "student_name",
            "prn_number", "college_id", "college_name", "department_id",
            "department_name", "year", "outcome", "rounds", "ready_for_decision",
            "created_at", "updated_at",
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