from rest_framework import viewsets

from api.models import College, Department
from api.permissions import IsAdmin
from api.serializers.org_serializers import CollegeSerializer, DepartmentSerializer


class CollegeViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CollegeSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        queryset = College.objects.select_related("university_admin").order_by("name")
        if not self.request.user.is_superuser:
            queryset = queryset.filter(university_admin=self.request.user)
        return queryset


class DepartmentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = DepartmentSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        queryset = Department.objects.select_related("college").order_by("name")
        if not self.request.user.is_superuser:
            queryset = queryset.filter(college__university_admin=self.request.user)
        college_id = self.request.query_params.get("college")
        if college_id:
            queryset = queryset.filter(college_id=college_id)
        return queryset