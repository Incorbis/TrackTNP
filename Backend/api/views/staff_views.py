from rest_framework import viewsets, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from api.models import Volunteer, Staff
from api.serializers import VolunteerSerializer, StaffSerializer
from api.permissions import IsAdmin


class VolunteerViewSet(viewsets.ModelViewSet):
    queryset = Volunteer.objects.select_related("user", "college").all()
    serializer_class = VolunteerSerializer
    permission_classes = [IsAdmin]

    def perform_destroy(self, instance):
        user = instance.user
        if user is not None:
            user.delete()
        else:
            instance.delete()


class StaffViewSet(viewsets.ModelViewSet):
    serializer_class = StaffSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        queryset = Staff.objects.select_related("user", "college", "department")
        if not self.request.user.is_superuser:
            queryset = queryset.filter(college__university_admin=self.request.user)
        return queryset


class StaffSelfView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        staff = Staff.objects.select_related("user", "college", "department").filter(
            user=request.user, status="active"
        ).first()
        if not staff:
            return Response({"detail": "Active staff profile not found."}, status=404)
        department = (
            {
                "id": staff.department_id,
                "name": staff.department.name,
                "code": staff.department.code,
            }
            if staff.department
            else None
        )
        return Response({
            "id": staff.id,
            "full_name": staff.user.get_full_name(),
            "email": staff.user.email,
            "phone_number": staff.user.phone_number,
            "role": staff.role,
            "college": {
                "id": staff.college_id,
                "name": staff.college.name,
                "code": staff.college.code,
            },
            "department": department,
            "college_name": staff.college.name,
            "college_code": staff.college.code,
            "department_name": (
                staff.department.name if staff.department else "All departments"
            ),
        })
