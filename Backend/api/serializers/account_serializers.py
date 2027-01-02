from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from api.serializers.staff_serializers import normalize_phone_number

User = get_user_model()


class AccountProfileSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=201, trim_whitespace=True)
    email = serializers.EmailField()
    phone_number = serializers.CharField(max_length=30, allow_blank=True)

    def validate_full_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Name cannot be blank.")
        return value.strip()

    def validate_email(self, value):
        email = value.strip().lower()
        users = User.objects.filter(email__iexact=email).exclude(
            pk=self.context["request"].user.pk
        )
        if users.exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return email

    def validate_phone_number(self, value):
        if not value.strip():
            return ""
        return normalize_phone_number(value)

    def update(self, instance, validated_data):
        if "full_name" in validated_data:
            name_parts = validated_data["full_name"].split(maxsplit=1)
            instance.first_name = name_parts[0]
            instance.last_name = name_parts[1] if len(name_parts) > 1 else ""
        instance.email = validated_data.get("email", instance.email)
        instance.phone_number = validated_data.get(
            "phone_number", instance.phone_number
        )
        instance.save(update_fields=["first_name", "last_name", "email", "phone_number"])
        return instance


class AccountPasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_current_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate_new_password(self, value):
        try:
            validate_password(value, self.context["request"].user)
        except DjangoValidationError as error:
            raise serializers.ValidationError(list(error.messages)) from error
        return value
