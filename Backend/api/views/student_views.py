from rest_framework import viewsets, permissions
from api.models import Internship, Student, Certification, OfferLetter,Project
from api.serializers import InternshipSerializer, CertificationSerializer, OfferLetterSerializer,ProjectSerializer
from api.permissions import IsStudent

# ---------------------------------------------------------------------
# TEMP DEV SWITCH — remove this whole block once real auth is wired in.
# Set to the PK of any Student row in your DB so you can test locally.
# ---------------------------------------------------------------------
def get_current_student(request):
    return Student.objects.select_related("college", "department").get(user=request.user)


class InternshipViewSet(viewsets.ModelViewSet):
    serializer_class = InternshipSerializer
    permission_classes = [IsStudent]

    def get_queryset(self):
        student = get_current_student(self.request)
        return Internship.objects.filter(student=student)

    def perform_create(self, serializer):
        student = get_current_student(self.request)
        serializer.save(student=student)



class CertificationViewSet(viewsets.ModelViewSet):
    serializer_class = CertificationSerializer
    permission_classes = [IsStudent]

    def get_queryset(self):
        student = get_current_student(self.request)
        return Certification.objects.filter(student=student)

    def perform_create(self, serializer):
        student = get_current_student(self.request)
        serializer.save(student=student)

class OfferLetterViewSet(viewsets.ModelViewSet):
    serializer_class = OfferLetterSerializer
    permission_classes = [IsStudent]

    def get_queryset(self):
        return OfferLetter.objects.filter(student=get_current_student(self.request))

    def perform_create(self, serializer):
        serializer.save(student=get_current_student(self.request))
        
class ProjectViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectSerializer
    permission_classes = [IsStudent]

    def get_queryset(self):
        return Project.objects.filter(student=get_current_student(self.request))

    def perform_create(self, serializer):
        serializer.save(student=get_current_student(self.request))


# ---------------------------------------------------------------------------
# Student first-time login profile completion
# ---------------------------------------------------------------------------
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status as drf_status
from api.serializers.student_serializers import StudentFirstLoginSerializer


class StudentProfileCompleteView(APIView):
    """
    PATCH /api/students/complete-profile/

    Called by FirstTimeLogin.jsx on final submit.
    Saves all profile data and sets is_verified = True.
    Only accessible to authenticated students whose profile is not yet verified.
    """
    permission_classes = [IsStudent]

    def get(self, request):
        """Return current student profile + is_verified flag."""
        student = get_current_student(request)
        serializer = StudentFirstLoginSerializer(student)
        data = serializer.data
        data["is_verified"] = student.is_verified
        return Response(data)

    def patch(self, request):
        student = get_current_student(request)
        serializer = StudentFirstLoginSerializer(
            student, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()
            return Response(
                {"detail": "Profile completed successfully.", "is_verified": True},
                status=drf_status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=drf_status.HTTP_400_BAD_REQUEST)
