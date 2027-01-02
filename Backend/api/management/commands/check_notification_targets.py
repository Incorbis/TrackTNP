from django.core.management.base import BaseCommand

from api.models import Notification
from api.notifications import get_matching_recipient_user_ids


class Command(BaseCommand):
    help = (
        "Read-only health check: report how many recipients each notification "
        "matches and warn about notifications that match zero users."
    )

    def handle(self, *args, **options):
        scanned = 0
        with_matches = 0

        for notification in Notification.objects.all().iterator(chunk_size=500):
            scanned += 1
            matching_user_ids = get_matching_recipient_user_ids(notification)
            matching_count = len(matching_user_ids)

            if matching_count == 0:
                self.stdout.write(
                    self.style.WARNING(
                        f"[notif {notification.id}] 0 matching students - targets: "
                        f"colleges={notification.target_colleges or []!r}, "
                        f"depts={notification.target_departments or []!r}, "
                        f"years={notification.target_years or []!r}"
                    )
                )
            else:
                with_matches += 1
                self.stdout.write(
                    f"[notif {notification.id}] {matching_count} matching students"
                )

        self.stdout.write(
            f"TOTAL: {scanned} notifications, {with_matches} with matching students"
        )
