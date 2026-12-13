from django.contrib import admin

from .models import Notification, NotificationRecipient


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