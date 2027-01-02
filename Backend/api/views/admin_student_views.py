from django.db import IntegrityError, transaction
from django.db.models import Count, Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from api.models import College, Department, Student
from api.permissions import IsAdminOrStaff
from api.serializers.student_serializers import (
    StudentAdminDetailSerializer,
    StudentAdminListSerializer,
    StudentAdminSerializer,
)


class AdminStudentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminOrStaff]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        queryset = Student.objects.select_related("user", "college", "department")
        user = self.request.user
        if user.role == "college_coordinator":
            queryset = queryset.filter(college__staff__user=user, college__staff__role="college_coordinator", college__staff__status="active")
        elif user.role == "department_coordinator":
            queryset = queryset.filter(department__staff__user=user, department__staff__role="department_coordinator", department__staff__status="active")
        elif not user.is_superuser:
            queryset = queryset.filter(college__university_admin=user)

        college = self.request.query_params.get("college")
        department = self.request.query_params.get("department")
        year = self.request.query_params.get("year")
        search = self.request.query_params.get("search", "").strip()
        if college:
            queryset = queryset.filter(college_id=college)
        if department:
            queryset = queryset.filter(department_id=department)
        if year:
            queryset = queryset.filter(year=year)
        if search:
            queryset = queryset.filter(
                Q(prn_number__istartswith=search)
                | Q(first_name__istartswith=search)
                | Q(middle_name__istartswith=search)
                | Q(last_name__istartswith=search)
                | Q(student_email__istartswith=search)
                | Q(student_mobile__istartswith=search)
            )
        return queryset.order_by("prn_number")

    def get_serializer_class(self):
        if self.action in {"create", "update", "partial_update"}:
            return StudentAdminSerializer
        if self.action == "retrieve":
            return StudentAdminDetailSerializer
        return StudentAdminListSerializer

    @transaction.atomic
    def perform_destroy(self, instance):
        user = instance.user
        instance.delete()
        user.delete()

    @action(detail=False, methods=["get"])
    def years(self, request):
        years = (
            self.get_queryset()
            .exclude(year="")
            .values_list("year", flat=True)
            .distinct()
            .order_by("year")
        )
        return Response(list(years))

    @action(detail=False, methods=["get"])
    def stats(self, request):
        queryset = self.get_queryset()
        stats = queryset.aggregate(
            total_students=Count("id"),
            active_students=Count("id", filter=Q(status="active")),
            inactive_students=Count("id", filter=Q(status="inactive")),
            total_colleges=Count("college", distinct=True),
        )
        return Response(stats)

    @action(detail=False, methods=["post"], url_path="import")
    def import_students(self, request):
        records = request.data.get("students")
        if not isinstance(records, list) or not records:
            raise ValidationError({"students": "Provide a non-empty list of student rows."})

        created = 0
        errors = []
        for row_number, row in enumerate(records, start=2):
            if not isinstance(row, dict):
                errors.append({"row": row_number, "errors": {"row": "Expected a row of named columns."}})
                continue
            data, row_error = self._normalize_import_row(row, request)
            if row_error:
                errors.append({"row": row_number, "errors": row_error})
                continue

            serializer = StudentAdminSerializer(data=data, context=self.get_serializer_context())
            if not serializer.is_valid():
                errors.append({"row": row_number, "errors": serializer.errors})
                continue
            try:
                with transaction.atomic():
                    serializer.save()
            except IntegrityError:
                errors.append({
                    "row": row_number,
                    "errors": {"detail": "A student with this PRN or email already exists."},
                })
                continue
            created += 1

        return Response({"created": created, "errors": errors}, status=status.HTTP_200_OK)

    def _normalize_import_row(self, row, request):
        normalized = {
            str(key).strip().lower().replace(" ", "_"): value
            for key, value in row.items()
            if key is not None
        }
        aliases = {
            "prn": "prn_number",
            "prnnumber": "prn_number",
            "student_prn": "prn_number",
            "student_email": "email",
            "phone": "student_mobile",
            "phone_number": "student_mobile",
            "mobile": "student_mobile",
            "college_name": "college",
            "department_name": "department",
            "student_year": "year",
        }
        for old_key, new_key in aliases.items():
            if old_key in normalized and new_key not in normalized:
                normalized[new_key] = normalized.pop(old_key)

        name = str(normalized.pop("name", "")).strip()
        if name and not normalized.get("first_name"):
            name_parts = name.split()
            normalized["first_name"] = name_parts[0]
            normalized["last_name"] = " ".join(name_parts[1:]) or name_parts[0]

        normalized.setdefault("gender", "other")
        normalized.setdefault("status", "active")
        normalized["status"] = str(normalized["status"]).strip().lower()

        college_value = normalized.pop("college_code", None) or normalized.get("college")
        department_value = normalized.pop("department_code", None) or normalized.get("department")
        colleges = College.objects.all()
        if not request.user.is_superuser:
            colleges = colleges.filter(university_admin=request.user)
        college = self._resolve_relation(college_value, colleges)
        if college is None:
            return normalized, {"college": "Choose a valid college code, name, or ID."}
        normalized["college"] = college.pk

        departments = Department.objects.filter(college=college)
        department = self._resolve_relation(department_value, departments)
        if department is None:
            return normalized, {"department": "Choose a valid department code or name for this college."}
        normalized["department"] = department.pk

        return normalized, None

    @staticmethod
    def _resolve_relation(value, queryset):
        if value is None or str(value).strip() == "":
            return None
        value = str(value).strip()
        match = queryset.filter(code__iexact=value).first()
        if match:
            return match
        if value.isdecimal():
            match = queryset.filter(pk=int(value)).first()
            if match:
                return match
        return queryset.filter(name__iexact=value).first()
