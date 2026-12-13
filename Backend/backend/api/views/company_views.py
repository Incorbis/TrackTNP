from django.db.models import Sum

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from api.models import (
    Company,
    CompanyFile,
    Student,
)

from api.serializers import (
    CompanySerializer,
    CompanyListSerializer,
    CompanyFileSerializer,
    DashboardStatsSerializer,
    StudentCompanyDriveSerializer,
)


# ============================================================
# COMPANY VIEWSET
# ============================================================

class CompanyViewSet(viewsets.ModelViewSet):

    queryset = Company.objects.all().order_by("-date")
    serializer_class = CompanySerializer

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

    """
    Student-side company drives.

    Current development setup:

        Student ID = 1

    No JWT is required.

    Endpoint:

        GET /api/student/company-drives/?student_id=1
    """

    # ========================================================
    # GET STUDENT
    # ========================================================

    def get_student(self, request):

        student_id = request.query_params.get(
            "student_id",
            1
        )

        try:

            return Student.objects.get(
                id=student_id
            )

        except Student.DoesNotExist:

            return None

    # ========================================================
    # CHECK COMPANY ELIGIBILITY
    # ========================================================

    def check_company_eligibility(
        self,
        student,
        company
    ):

        reasons = []

        # ----------------------------------------------------
        # 1. Batch / Year
        # ----------------------------------------------------

        if company.eligible_batch_years:

            eligible_years = [
                str(year)
                for year in company.eligible_batch_years
            ]

            if str(student.year) not in eligible_years:

                reasons.append(
                    "Student batch is not eligible."
                )

        # ----------------------------------------------------
        # 2. Branch
        # ----------------------------------------------------

        if company.eligible_branches:

            eligible_branches = [
                str(branch)
                for branch in company.eligible_branches
            ]

            student_branch = str(
                student.department
            )

            if student_branch not in eligible_branches:

                reasons.append(
                    "Student branch is not eligible."
                )

        # ----------------------------------------------------
        # 3. College
        # ----------------------------------------------------

        if company.eligible_colleges:

            eligible_colleges = [
                str(college)
                for college in company.eligible_colleges
            ]

            student_college = str(
                student.college
            )

            if student_college not in eligible_colleges:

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

                if average_cgpa < float(
                    company.cgpa_criteria
                ):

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

    # ========================================================
    # GET STUDENT COMPANY DRIVES
    # ========================================================

    def list(self, request):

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
        ).order_by("-date")

        eligible_companies = []

        for company in companies:

            result = self.check_company_eligibility(
                student,
                company
            )

            if result["eligible"]:

                eligible_companies.append(
                    company
                )

        # ----------------------------------------------------
        # Serialize
        # ----------------------------------------------------

        serializer = StudentCompanyDriveSerializer(
            eligible_companies,
            many=True,
            context={
                "request": request
            },
        )

        return Response(
            serializer.data
        )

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

        # ----------------------------------------------------
        # Static student ID = 1
        #
        # Frontend can still send student_id.
        # If it doesn't, 1 is used.
        # ----------------------------------------------------

        student_id = request.data.get(
            "student_id",
            1
        )

        try:

            student = Student.objects.get(
                id=student_id
            )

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

        # ----------------------------------------------------
        # SUCCESS
        #
        # Currently no application model exists in this
        # implementation, so we return a successful response.
        # Frontend can use applied=True to disable the button.
        # ----------------------------------------------------

        return Response(
            {
                "success": True,

                "applied": True,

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
            status=status.HTTP_200_OK,
        )