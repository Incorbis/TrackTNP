from django.db.models import Avg, Count, Max, Q, Sum
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.models import College, Company, OfferLetter, Staff, Student
from api.permissions import IsAdminOrStaff
from api.serializers.overview_serializers import AdminOverviewStatsSerializer


class AdminOverviewStatsView(APIView):
    """
    GET /api/admin/overview-stats/

    Single aggregate response backing every stat card on the admin
    Overview page. Companies/placements are counted globally (matching
    CompanyViewSet behaviour); students, staff and colleges are scoped
    to the requesting admin's colleges unless they are a superuser.
    """

    permission_classes = [IsAuthenticated, IsAdminOrStaff]

    def get(self, request):
        user = request.user
        is_super = user.is_superuser

        # ── organisation-scoped querysets ────────────────────────────
        colleges = College.objects.all()
        students = Student.objects.all()
        staff = Staff.objects.filter(status="active")
        offer_letters = OfferLetter.objects.all()

        if user.role == "college_coordinator":
            staff_profile = Staff.objects.filter(user=user, status="active").select_related("college").first()
            if staff_profile:
                colleges = colleges.filter(pk=staff_profile.college_id)
                students = students.filter(college_id=staff_profile.college_id)
                staff = staff.filter(college_id=staff_profile.college_id)
                offer_letters = offer_letters.filter(student__college_id=staff_profile.college_id)
        elif user.role == "department_coordinator":
            staff_profile = Staff.objects.filter(user=user, status="active").first()
            if staff_profile:
                colleges = colleges.filter(pk=staff_profile.college_id)
                students = students.filter(department_id=staff_profile.department_id)
                staff = staff.filter(department_id=staff_profile.department_id)
                offer_letters = offer_letters.filter(student__department_id=staff_profile.department_id)
        elif not is_super:
            colleges = colleges.filter(university_admin=user)
            students = students.filter(college__university_admin=user)
            staff = staff.filter(college__university_admin=user)
            offer_letters = offer_letters.filter(
                student__college__university_admin=user
            )

        # ── company / drive aggregates (global, mirrors CompanyViewSet) ──
        companies = Company.objects.all()
        if user.role in {"college_coordinator", "department_coordinator"}:
            staff_profile = Staff.objects.filter(user=user, status="active").select_related("college").first()
            if staff_profile:
                values = [str(staff_profile.college_id), staff_profile.college.name, staff_profile.college.code]
                college_match = Q(applications__student__college_id=staff_profile.college_id)
                for value in values:
                    college_match |= Q(eligible_colleges__contains=[value])
                if user.role == "department_coordinator" and staff_profile.department_id:
                    department = staff_profile.department
                    department_values = [str(staff_profile.department_id), department.name, department.code]
                    branch_match = Q(applications__student__department_id=staff_profile.department_id)
                    for value in department_values:
                        branch_match |= Q(eligible_branches__contains=[value])
                    eligible_drive_match = Q(applications__student__department_id=staff_profile.department_id)
                    for college_value in values:
                        eligible_drive_match |= Q(eligible_colleges__contains=[college_value]) & branch_match
                    companies = companies.filter(eligible_drive_match).distinct()
                else:
                    companies = companies.filter(college_match).distinct()
        company_stats = companies.aggregate(
            total_companies=Count("id"),
            open_drives=Count("id", filter=Q(registration_status="open")),
            completed_drives=Count("id", filter=Q(drive_completed=True)),
            total_placements=Sum("total_selected"),
        )

        # ── student aggregates ────────────────────────────────────────
        student_stats = students.aggregate(
            total_students=Count("id"),
            active_students=Count("id", filter=Q(status="active")),
        )

        # ── staff / college aggregates ────────────────────────────────
        total_staff = staff.count()
        total_colleges = colleges.count()

        # ── package aggregates from recorded offer letters ────────────
        package_stats = offer_letters.aggregate(
            highest=Max("package_value"),
            average=Avg("package_value"),
        )

        total_placements = int(company_stats["total_placements"] or 0)
        total_students = int(student_stats["total_students"] or 0)

        placement_rate = (
            round((total_placements / total_students) * 100, 1)
            if total_students
            else 0.0
        )

        data = {
            "total_companies": int(company_stats["total_companies"] or 0),
            "open_drives": int(company_stats["open_drives"] or 0),
            "completed_drives": int(company_stats["completed_drives"] or 0),
            "total_placements": total_placements,
            "total_students": total_students,
            "active_students": int(student_stats["active_students"] or 0),
            "total_staff": total_staff,
            "total_colleges": total_colleges,
            "highest_package_lpa": float(package_stats["highest"] or 0),
            "average_package_lpa": float(package_stats["average"] or 0),
            "placement_rate": placement_rate,
        }

        return Response(
            AdminOverviewStatsSerializer(data).data,
            status=status.HTTP_200_OK,
        )
