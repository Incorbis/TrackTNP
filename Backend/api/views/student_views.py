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
    GET/PATCH /api/students/complete-profile/

    GET returns the student profile plus organisation fields the frontend
    needs (college/department/year, prn, profile image URL, is_verified).

    PATCH saves profile data (first-time wizard and the Profile Settings
    page both use it) and sets is_verified = True. It also accepts an
    optional multipart 'profile_image' file, persisted onto the linked
    User so avatars survive reloads instead of staying as base64 previews.
    """
    permission_classes = [IsStudent]

    def get(self, request):
        student = get_current_student(request)
        serializer = StudentFirstLoginSerializer(student)
        data = serializer.data
        data["is_verified"] = student.is_verified
        data["college"] = student.college_id
        data["college_name"] = student.college.name
        data["college_code"] = student.college.code
        data["department"] = student.department_id
        data["department_name"] = student.department.name
        data["year"] = student.year
        data["prn_number"] = student.prn_number
        data["profile_image"] = (
            request.build_absolute_uri(student.user.profile_image.url)
            if student.user.profile_image
            else None
        )
        return Response(data)

    def patch(self, request):
        student = get_current_student(request)

        profile_image = request.FILES.get("profile_image")
        if profile_image is not None:
            content_type = getattr(profile_image, "content_type", "") or ""
            if not content_type.startswith("image/"):
                return Response(
                    {"profile_image": "Upload a valid image file."},
                    status=drf_status.HTTP_400_BAD_REQUEST,
                )

        serializer = StudentFirstLoginSerializer(
            student, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save()

            if profile_image is not None:
                user = student.user
                user.profile_image.save(
                    profile_image.name,
                    profile_image,
                    save=True,
                )

            return Response(
                {
                    "detail": "Profile updated successfully.",
                    "is_verified": True,
                    "profile_image": (
                        request.build_absolute_uri(user_profile_url(student))
                        if user_profile_url(student)
                        else None
                    ),
                },
                status=drf_status.HTTP_200_OK,
            )
        return Response(serializer.errors, status=drf_status.HTTP_400_BAD_REQUEST)


def user_profile_url(student):
    image = student.user.profile_image
    return image.url if image else None
