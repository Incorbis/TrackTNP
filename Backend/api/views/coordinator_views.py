from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.models import OfferLetter, Staff
from api.permissions import IsAdminOrStaff


class CoordinatorOfferLetterView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrStaff]

    def get(self, request):
        queryset = OfferLetter.objects.select_related("student", "student__department", "company")
        if request.user.role == "college_coordinator":
            staff = Staff.objects.filter(user=request.user, status="active").first()
            queryset = queryset.filter(student__college_id=staff.college_id) if staff else queryset.none()
        elif request.user.role == "department_coordinator":
            staff = Staff.objects.filter(user=request.user, status="active").first()
            queryset = queryset.filter(student__department_id=staff.department_id) if staff and staff.department_id else queryset.none()
        elif not request.user.is_superuser:
            queryset = queryset.filter(student__college__university_admin=request.user)

        return Response([
            {
                "id": offer.id,
                "student_id": offer.student_id,
                "student_name": f"{offer.student.first_name} {offer.student.last_name}".strip(),
                "student_email": offer.student.student_email,
                "year": offer.student.year,
                "division": offer.student.department.name,
                "company": offer.company_name,
                "package": str(offer.package_value),
                "status": offer.status,
                "offer_letter_file": offer.offer_letter_file.url if offer.offer_letter_file else None,
                "joining_letter_file": offer.joining_letter_file.url if offer.joining_letter_file else None,
                "created_at": offer.created_at,
            }
            for offer in queryset.order_by("student__prn_number", "-created_at")
        ])
