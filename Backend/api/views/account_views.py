from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from api.serializers.account_serializers import (
    AccountPasswordSerializer,
    AccountProfileSerializer,
)


class AccountSettingsView(APIView):
    permission_classes = [IsAuthenticated]
    allowed_roles = {"admin", "volunteer"}

    def _check_role(self, request):
        if request.user.role not in self.allowed_roles:
            return Response(
                {"detail": "Account settings are not available for this role."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return None

    def _profile_data(self, user):
        department = "Training & Placement Cell"
        if user.role == "volunteer":
            volunteer = getattr(user, "volunteer_profile", None)
            department = volunteer.drive_name if volunteer else "Volunteer"
        return {
            "full_name": user.get_full_name() or user.username,
            "email": user.email,
            "phone_number": user.phone_number,
            "role": user.get_role_display(),
            "department": department,
        }

    def get(self, request):
        denied = self._check_role(request)
        if denied:
            return denied
        return Response(self._profile_data(request.user))

    def patch(self, request):
        denied = self._check_role(request)
        if denied:
            return denied
        serializer = AccountProfileSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(self._profile_data(user))


class AccountPasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]
    allowed_roles = {"admin", "volunteer"}

    def post(self, request):
        if request.user.role not in self.allowed_roles:
            return Response(
                {"detail": "Password changes are not available for this role."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = AccountPasswordSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Password changed successfully."})
