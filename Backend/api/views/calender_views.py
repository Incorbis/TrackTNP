from rest_framework import viewsets
from api.models import CalendarEvent
from api.serializers import CalendarEventSerializer
from api.permissions import IsCalendarReader


class CalendarEventViewSet(viewsets.ModelViewSet):
    queryset = CalendarEvent.objects.all()
    serializer_class = CalendarEventSerializer
    permission_classes = [IsCalendarReader]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)