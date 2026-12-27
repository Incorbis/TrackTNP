from rest_framework import viewsets
from api.models import CalendarEvent, Staff
from django.db.models import Q
from api.serializers import CalendarEventSerializer
from api.permissions import IsCalendarReader


class CalendarEventViewSet(viewsets.ModelViewSet):
    queryset = CalendarEvent.objects.all()
    serializer_class = CalendarEventSerializer
    permission_classes = [IsCalendarReader]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user.role in {"college_coordinator", "department_coordinator"}:
            staff = Staff.objects.filter(user=user, status="active").select_related("college").first()
            if staff:
                values = [str(staff.college_id), staff.college.name, staff.college.code]
                college_match = Q(created_by=user)
                for value in values:
                    college_match |= Q(target_colleges__contains=[value]) | Q(company__eligible_colleges__contains=[value])
                if user.role == "department_coordinator" and staff.department_id:
                    department_values = [str(staff.department_id), staff.department.name, staff.department.code]
                    department_match = Q(pk__isnull=False)
                    department_match &= Q(target_departments__contains=[department_values[0]]) | Q(company__eligible_branches__contains=[department_values[0]])
                    for value in department_values[1:]:
                        department_match |= Q(target_departments__contains=[value]) | Q(company__eligible_branches__contains=[value])
                    college_match &= department_match
                queryset = queryset.filter(college_match).distinct()
        return queryset

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
