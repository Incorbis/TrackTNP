from django.core.management.base import BaseCommand

from api.models import Notification, NotificationRecipient
from api.notifications import get_matching_recipient_user_ids


class Command(BaseCommand):
    help = (
        "Create missing NotificationRecipient rows for existing notifications "
        "based on their target colleges, departments, and years."
    )

    def handle(self, *args, **options):
        scanned = 0
        created = 0
        skipped = 0

        notifications = Notification.objects.all().iterator(chunk_size=500)

        for notification in notifications:
            scanned += 1

            desired_user_ids = get_matching_recipient_user_ids(notification)
            existing_user_ids = set(
                NotificationRecipient.objects.filter(
                    notification=notification
                ).values_list("user_id", flat=True)
            )

            missing_user_ids = desired_user_ids - existing_user_ids
            notification_skipped = len(desired_user_ids & existing_user_ids)
            skipped += notification_skipped

            if missing_user_ids:
                NotificationRecipient.objects.bulk_create(
                    [
                        NotificationRecipient(
                            notification=notification,
                            user_id=user_id,
                        )
                        for user_id in missing_user_ids
                    ],
                    ignore_conflicts=True,
                )
                created += len(missing_user_ids)

            self.stdout.write(
                f"[{notification.id}] matched {len(desired_user_ids)} users, "
                f"created {len(missing_user_ids)} new rows "
                f"({notification_skipped} already existed)"
            )

        self.stdout.write(
            self.style.SUCCESS(
                "TOTAL: "
                f"{scanned} notifications scanned, "
                f"{created} recipient rows created, "
                f"{skipped} skipped"
            )
        )
