from django.db.models import Exists, OuterRef, Sum, F, Q
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from api.models import (
    Company,
    CompanyFile,
    DriveApplication,
    Student,
    StudentDriveFeedback,
    Staff,
)

from api.serializers import (
    CompanySerializer,
    CompanyListSerializer,
    CompanyFileSerializer,
    DashboardStatsSerializer,
    StudentCompanyDriveSerializer,
    StudentDriveFeedbackSerializer,
)
from api.permissions import IsAdminOrStaff, IsStudent


# ============================================================
# ELIGIBILITY CHECK (shared by the student drive list and stats)
# ============================================================

def check_student_company_eligibility(student, company):
    """
    Evaluate a student against a company drive's eligibility rules.

    Returns {"eligible": bool, "reasons": [str, ...]}.
    Kept at module level so other views (e.g. student overview stats)
    can reuse the exact same rules as the drive list/apply flow.
    """
    reasons = []

    # ----------------------------------------------------
    # 1. Batch / Year
    # ----------------------------------------------------

    if company.eligible_batch_years:
        eligible_years = {str(year).strip() for year in company.eligible_batch_years}
        student_year = str(student.year).strip()
        matches_academic_year = student_year in eligible_years

        # Existing drives store graduating calendar years (for example
        # 2026-2028), while Student.year stores the current academic year
        # (1-4). Support both representations during the transition.
        matches_graduating_year = False
        if not matches_academic_year and student_year.isdigit():
            drive_year = getattr(company, "year", None)
            if drive_year and 1 <= int(student_year) <= 4:
                graduating_year = int(drive_year) + 4 - int(student_year)
                matches_graduating_year = str(graduating_year) in eligible_years

        if not matches_academic_year and not matches_graduating_year:

            reasons.append(
                "Student batch is not eligible."
            )

    # ----------------------------------------------------
    # 2. Branch
    # ----------------------------------------------------

    if company.eligible_branches:
        normalize = lambda value: str(value or "").strip().casefold()
        eligible_branches = {
            normalize(branch) for branch in company.eligible_branches
        }
        department = student.department
        student_branches = {
            normalize(department.name),
            normalize(department.code),
            normalize(department),
            normalize(department.id),
        }

        if not eligible_branches.intersection(student_branches):

            reasons.append(
                "Student branch is not eligible."
            )

    # ----------------------------------------------------
    # 3. College
    # ----------------------------------------------------

    if company.eligible_colleges:
        normalize = lambda value: str(value or "").strip().casefold()
        eligible_colleges = {
            normalize(college) for college in company.eligible_colleges
        }
        college = student.college
        student_colleges = {
            normalize(college.name),
            normalize(college.code),
            normalize(college),
            normalize(college.id),
        }

        if not eligible_colleges.intersection(student_colleges):

            reasons.append(
                "Student college is not eligible."
            )

    # ----------------------------------------------------
    # 4. SSC
    # ----------------------------------------------------

    if company.ssc_criteria is not None:

        ssc = student.qualifications.filter(
            qualification_type="ssc"
        ).first()

        if ssc is None:

            reasons.append(
                "SSC qualification is not available."
            )

        elif ssc.percentage < company.ssc_criteria:

            reasons.append(
                "SSC percentage does not meet the criteria."
            )

    # ----------------------------------------------------
    # 5. HSC
    # ----------------------------------------------------

    if company.hsc_criteria is not None:

        hsc = student.qualifications.filter(
            qualification_type="hsc"
        ).first()

        if hsc is None:

            reasons.append(
                "HSC qualification is not available."
            )

        elif hsc.percentage < company.hsc_criteria:

            reasons.append(
                "HSC percentage does not meet the criteria."
            )

    # ----------------------------------------------------
    # 6. CGPA
    # ----------------------------------------------------

    if company.cgpa_criteria is not None:

        semester_results = (
            student.semester_results.all()
        )

        if not semester_results.exists():

            reasons.append(
                "Semester results are not available."
            )

        else:

            total_sgpa = sum(
                float(result.sgpa)
                for result in semester_results
            )

            average_cgpa = (
                total_sgpa /
                semester_results.count()
            )

            cgpa_criteria = float(company.cgpa_criteria)
            # Some older company rows stored CGPA as a percentage-like value
            # (for example 70 for 7.0). Semester SGPA/CGPA is on a 10-point
            # scale, so normalize that legacy representation before compare.
            if cgpa_criteria > 10:
                cgpa_criteria /= 10

            if average_cgpa < cgpa_criteria:

                reasons.append(
                    "CGPA does not meet the criteria."
                )

    # ----------------------------------------------------
    # 7. Backlogs
    # ----------------------------------------------------

    if company.backlog_criteria:

        if student.live_backlogs > 0:

            reasons.append(
                "Student has live backlogs."
            )

    # ----------------------------------------------------
    # FINAL RESULT
    # ----------------------------------------------------

    return {
        "eligible": len(reasons) == 0,
        "reasons": reasons,
    }


def close_expired_registrations():
    """Persist closed status once a registration end date has passed."""
    Company.objects.filter(
        registration_status="open",
        reg_end_date__lt=timezone.localdate(),
    ).update(registration_status="closed")



# ============================================================
# COMPANY VIEWSET
# ============================================================

class CompanyViewSet(viewsets.ModelViewSet):

    queryset = Company.objects.all().order_by("-date")
    serializer_class = CompanySerializer
    permission_classes = [IsAdminOrStaff]

    def get_queryset(self):
        close_expired_registrations()
        queryset = super().get_queryset()
        user = self.request.user
        if user.role in {"college_coordinator", "department_coordinator"}:
            staff = Staff.objects.filter(user=user, status="active").select_related("college").first()
            if staff:
                values = [str(staff.college_id), staff.college.name, staff.college.code]
                college_match = Q(applications__student__college_id=staff.college_id)
                for value in values:
                    college_match |= Q(eligible_colleges__contains=[value])
                if user.role == "department_coordinator" and staff.department_id:
                    department = staff.department
                    department_values = [str(staff.department_id), department.name, department.code]
                    branch_match = Q(applications__student__department_id=staff.department_id)
                    for value in department_values:
                        branch_match |= Q(eligible_branches__contains=[value])
                    department_match = Q(applications__student__department_id=staff.department_id)
                    for value in values:
                        department_match |= Q(eligible_colleges__contains=[value]) & branch_match
                    queryset = queryset.filter(department_match).distinct()
                else:
                    queryset = queryset.filter(college_match).distinct()
        return queryset

    # --------------------------------------------------------
    # Select Serializer
    # --------------------------------------------------------

    def get_serializer_class(self):

        if self.action == "list":
            return CompanyListSerializer

        return CompanySerializer

    # --------------------------------------------------------
    # Dashboard Statistics
    # --------------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="dashboard-stats",
    )
    def dashboard_stats(self, request):

        queryset = self.get_queryset()

        total = queryset.count()

        open_drives = queryset.filter(
            registration_status="open"
        ).count()

        completed = queryset.filter(
            drive_completed=True
        ).count()

        total_placements = (
            queryset.aggregate(
                total=Sum("total_selected")
            )["total"]
            or 0
        )

        data = {
            "total": total,
            "open_drives": open_drives,
            "completed": completed,
            "total_placements": total_placements,
        }

        serializer = DashboardStatsSerializer(data)

        return Response(serializer.data)

    @action(detail=True, methods=["post"], url_path="finish")
    def finish(self, request, pk=None):
        """Close a drive and move it into the completed-drive lifecycle."""
        company = self.get_object()

        if not company.drive_completed or company.registration_status != "closed":
            company.drive_completed = True
            company.registration_status = "closed"
            company.save(
                update_fields=[
                    "drive_completed",
                    "registration_status",
                    "updated_at",
                ]
            )

        return Response(
            CompanySerializer(company, context={"request": request}).data
        )

    # --------------------------------------------------------
    # Upload Multiple Files
    # --------------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="upload-file",
    )
    def upload_file(self, request, pk=None):

        company = self.get_object()

        files = request.FILES.getlist("files")

        if not files:
            return Response(
                {
                    "error": "No files were provided."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        uploaded_files = []

        for file in files:

            obj = CompanyFile.objects.create(
                company=company,
                file=file,
            )

            uploaded_files.append(obj)

        serializer = CompanyFileSerializer(
            uploaded_files,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )

    # --------------------------------------------------------
    # Delete Company File
    # --------------------------------------------------------

    @action(
        detail=True,
        methods=["delete"],
        url_path=r"delete-file/(?P<file_id>[^/.]+)",
    )
    def delete_file(
        self,
        request,
        pk=None,
        file_id=None
    ):

        company = self.get_object()

        try:

            file = company.files.get(
                id=file_id
            )

            file.delete()

            return Response(
                {
                    "message":
                    "File deleted successfully."
                }
            )

        except CompanyFile.DoesNotExist:

            return Response(
                {
                    "error":
                    "File not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )


# ============================================================
# STUDENT COMPANY DRIVES
# ============================================================

class StudentCompanyDriveViewSet(viewsets.ViewSet):
    permission_classes = [IsStudent]

    # ========================================================
    # GET STUDENT
    # ========================================================

    def get_student(self, request):
        try:
            return Student.objects.select_related("college", "department").get(user=request.user)
        except Student.DoesNotExist:
            return None

    # ========================================================
    # CHECK COMPANY ELIGIBILITY
    # ========================================================

    def check_company_eligibility(self, student, company):
        return check_student_company_eligibility(student, company)

    # ========================================================
    # GET STUDENT COMPANY DRIVES    # ========================================================
    # GET STUDENT COMPANY DRIVES
    # ========================================================

    def list(self, request):

        close_expired_registrations()

        student = self.get_student(request)

        if student is None:

            return Response(
                {
                    "detail":
                    "Student not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # ----------------------------------------------------
        # Only open and incomplete drives
        # ----------------------------------------------------

        companies = Company.objects.filter(
            registration_status="open",
            drive_completed=False,
        ).annotate(
            has_applied=Exists(
                DriveApplication.objects.filter(company_id=OuterRef("pk"), student=student)
            )
        ).order_by("-date")

        student_companies = []

        for company in companies:

            result = self.check_company_eligibility(
                student,
                company
            )

            company.is_eligible = result["eligible"]
            company.eligibility_reasons = result["reasons"]
            student_companies.append(company)

        # ----------------------------------------------------
        # Serialize
        # ----------------------------------------------------

        serializer = StudentCompanyDriveSerializer(
            student_companies,
            many=True,
            context={
                "request": request
            },
        )

        return Response(
            serializer.data
        )

    @action(detail=False, methods=["get", "post"], url_path="feedback")
    def feedback(self, request):
        """Completed drives attended by the logged-in student, with feedback."""
        student = self.get_student(request)
        if student is None:
            return Response({"detail": "Student not found."}, status=status.HTTP_404_NOT_FOUND)

        if request.method == "POST":
            company_id = request.data.get("company")
            application = get_object_or_404(
                DriveApplication.objects.select_related("company"),
                company_id=company_id,
                student=student,
            )
            if not application.company.drive_completed or application.attendance_status != "present":
                return Response(
                    {"detail": "Only students marked present can submit drive feedback."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            feedback_serializer = StudentDriveFeedbackSerializer(
                data={
                    "rating": request.data.get("rating"),
                    "package_value": request.data.get("package_value", ""),
                    "number_of_rounds": request.data.get("number_of_rounds") or None,
                    "rounds_info": request.data.get("rounds_info", ""),
                    "job_profile": request.data.get("job_profile", ""),
                    "preparation": request.data.get("preparation", ""),
                }
            )
            feedback_serializer.is_valid(raise_exception=True)
            feedback, _ = StudentDriveFeedback.objects.update_or_create(
                application=application,
                defaults=feedback_serializer.validated_data,
            )
            serializer = StudentDriveFeedbackSerializer(feedback)
            return Response(serializer.data, status=status.HTTP_200_OK)

        companies = Company.objects.filter(
            drive_completed=True,
            applications__student=student,
            applications__attendance_status="present",
        ).annotate(
            has_applied=Exists(
                DriveApplication.objects.filter(company_id=OuterRef("pk"), student=student)
            )
        ).distinct().order_by("-date")
        for company in companies:
            result = self.check_company_eligibility(student, company)
            company.is_eligible = result["eligible"]
            company.eligibility_reasons = result["reasons"]
            company.feedback_completed = StudentDriveFeedback.objects.filter(
                application__company=company,
                application__student=student,
            ).exists()
        serializer = StudentCompanyDriveSerializer(
            companies, many=True, context={"request": request}
        )
        return Response(serializer.data)

    # ========================================================
    # CHECK SINGLE COMPANY ELIGIBILITY
    # ========================================================

    @action(
        detail=True,
        methods=["get"],
        url_path="eligibility",
    )
    def eligibility(
        self,
        request,
        pk=None
    ):

        student = self.get_student(request)

        if student is None:

            return Response(
                {
                    "detail":
                    "Student not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # ----------------------------------------------------
        # Get company
        # ----------------------------------------------------

        try:

            company = Company.objects.get(
                id=pk
            )

        except Company.DoesNotExist:

            return Response(
                {
                    "detail":
                    "Company not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # ----------------------------------------------------
        # Check eligibility
        # ----------------------------------------------------

        result = self.check_company_eligibility(
            student,
            company
        )

        return Response(
            {
                "eligible":
                    result["eligible"],

                "reasons":
                    result["reasons"],

                "company_id":
                    company.id,

                "student_id":
                    student.id,
            }
        )

    # ========================================================
    # APPLY FOR COMPANY DRIVE
    # ========================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="apply",
    )
    def apply(
        self,
        request,
        pk=None
    ):
        close_expired_registrations()
        try:
            student = Student.objects.get(user=request.user)
        except Student.DoesNotExist:
            return Response(
                {
                    "detail":
                    "Student not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # ----------------------------------------------------
        # Get company
        # ----------------------------------------------------

        try:

            company = Company.objects.get(
                id=pk
            )

        except Company.DoesNotExist:

            return Response(
                {
                    "detail":
                    "Company not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # ----------------------------------------------------
        # Check registration status
        # ----------------------------------------------------

        if company.registration_status != "open":

            return Response(
                {
                    "detail":
                    "Registration for this drive is closed."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        resume_file = request.FILES.get("resume")
        if company.resume_required == "required" and not resume_file:
            return Response(
                {
                    "detail": "A resume is required for this drive.",
                    "resume_required": True,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ----------------------------------------------------
        # Check completed status
        # ----------------------------------------------------

        if company.drive_completed:

            return Response(
                {
                    "detail":
                    "This company drive has been completed."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ----------------------------------------------------
        # Check eligibility
        # ----------------------------------------------------

        eligibility = (
            self.check_company_eligibility(
                student,
                company
            )
        )

        if not eligibility["eligible"]:

            return Response(
                {
                    "detail":
                    "Student is not eligible for this drive.",

                    "reasons":
                    eligibility["reasons"],

                    "eligible":
                    False,

                    "applied":
                    False,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            application, created = DriveApplication.objects.get_or_create(
                company=company,
                student=student,
            )
            if resume_file:
                application.resume_file = resume_file
                application.save(update_fields=["resume_file", "updated_at"])
            if created:
                Company.objects.filter(pk=company.pk).update(total_registered=F("total_registered") + 1)

        return Response(
            {
                "success": True,

                "applied": True,
                "application_id": application.id,

                "eligible": True,

                "message":
                "Application submitted successfully.",

                "company_id":
                company.id,

                "company_name":
                company.company_name,

                "student_id":
                student.id,

                "student_prn":
                student.prn_number,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
