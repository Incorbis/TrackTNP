from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.contrib.auth.forms import AdminUserCreationForm, UserChangeForm

from .models import College, Department, Notification, NotificationRecipient, User


class UserCreationAdminForm(AdminUserCreationForm):
    class Meta:
        model = User
        fields = ("username", "email", "first_name", "last_name", "role")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["role"].choices = [("admin", "University admin")]

    def clean_email(self):
        return self.cleaned_data["email"].strip().lower()


class UserChangeAdminForm(UserChangeForm):
    class Meta:
        model = User
        fields = "__all__"


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    add_form = UserCreationAdminForm
    form = UserChangeAdminForm
    list_display = ("username", "email", "role", "is_active", "is_staff", "is_superuser")
    list_filter = ("role", "is_active", "is_staff", "is_superuser")
    search_fields = ("username", "email", "first_name", "last_name")
    ordering = ("username",)
    fieldsets = DjangoUserAdmin.fieldsets + (
        ("TrackTNP access", {"fields": ("role", "phone_number", "profile_image")}),
    )
    add_fieldsets = DjangoUserAdmin.add_fieldsets + (
        (
            "TrackTNP access",
            {"fields": ("email", "first_name", "last_name", "role", "phone_number")},
        ),
    )


class NotificationRecipientInline(admin.TabularInline):
    model = NotificationRecipient
    extra = 0
    readonly_fields = ("user", "is_read", "read_at", "delivered_at")
    can_delete = False


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("title", "notification_type", "target_colleges", "target_departments", "target_years", "created_by", "created_at")
    list_filter = ("notification_type",)
    search_fields = ("title", "message")
    readonly_fields = ("created_at",)
    inlines = [NotificationRecipientInline]


@admin.register(NotificationRecipient)
class NotificationRecipientAdmin(admin.ModelAdmin):
    list_display = ("notification", "user", "is_read", "delivered_at", "read_at")
    list_filter = ("is_read",)


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "location", "university_admin")
    list_filter = ("university_admin",)
    search_fields = ("name", "code")
    autocomplete_fields = ("university_admin",)

    def get_queryset(self, request):
        return super().get_queryset(request).select_related("university_admin")


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "college")
    list_filter = ("college",)
    search_fields = ("name", "code", "college__name")