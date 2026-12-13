from rest_framework import viewsets, permissions
from api.models import Volunteer, Staff
from api.serializers import VolunteerSerializer, StaffSerializer
from api.permissions import IsAdmin


class VolunteerViewSet(viewsets.ModelViewSet):
    queryset = Volunteer.objects.all()
    serializer_class = VolunteerSerializer
    permission_classes = [IsAdmin]


class StaffViewSet(viewsets.ModelViewSet):
    serializer_class = StaffSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        queryset = Staff.objects.select_related("user", "college", "department")
        if not self.request.user.is_superuser:
            queryset = queryset.filter(college__university_admin=self.request.user)
        return queryset