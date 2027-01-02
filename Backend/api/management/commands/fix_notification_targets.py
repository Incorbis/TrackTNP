from django.core.management.base import BaseCommand

from api.models import College, Department, Notification
from api.notifications import get_matching_student_user_ids


class Command(BaseCommand):
    help = (
        "Report notifications whose targets match zero students. With --fix, "
        "rewrite college/department targets to ID strings when an exact, "
        "unambiguous match exists. Default mode is a dry run."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--fix",
            action="store_true",
            help="Apply unambiguous target rewrites instead of reporting only.",
        )

    def handle(self, *args, **options):
        apply_fix = options["fix"]
        scanned = 0
        zero_match = 0
        rewrite_candidates = 0
        rewritten = 0

        for notification in Notification.objects.all().iterator(chunk_size=500):
            scanned += 1
            matching_student_ids = get_matching_student_user_ids(notification)
            matching_count = len(matching_student_ids)
            if matching_count == 0:
                zero_match += 1

            target_colleges = notification.target_colleges or []
            target_departments = notification.target_departments or []
            target_years = notification.target_years or []

            self.stdout.write(
                f"Notification {notification.id}: {matching_count} matching "
                f"students - targets: colleges={target_colleges!r}, "
                f"departments={target_departments!r}, years={target_years!r}"
            )

            new_colleges, changed_colleges, unresolved_colleges = (
                self._resolve_target_list(target_colleges, College)
            )
            new_departments, changed_departments, unresolved_departments = (
                self._resolve_target_list(target_departments, Department)
            )

            if unresolved_colleges:
                self.stdout.write(
                    f"  Unresolved college targets: {unresolved_colleges!r}"
                )
            if unresolved_departments:
                self.stdout.write(
                    f"  Unresolved department targets: {unresolved_departments!r}"
                )

            if changed_colleges or changed_departments:
                rewrite_candidates += 1
                self.stdout.write(
                    "  Target rewrite: "
                    f"colleges {target_colleges!r} -> {new_colleges!r}, "
                    f"departments {target_departments!r} -> {new_departments!r}"
                )
                if apply_fix:
                    notification.target_colleges = new_colleges
                    notification.target_departments = new_departments
                    notification.save(
                        update_fields=["target_colleges", "target_departments"]
                    )
                    rewritten += 1
                    after_count = len(
                        get_matching_student_user_ids(notification)
                    )
                    self.stdout.write(
                        f"  UPDATE applied; matching students now: {after_count}"
                    )
                else:
                    self.stdout.write(
                        "  WOULD UPDATE (dry run; pass --fix to apply)"
                    )

        if apply_fix:
            self.stdout.write(
                self.style.SUCCESS(
                    "Fix complete: "
                    f"notifications scanned={scanned}, "
                    f"zero matching students={zero_match}, "
                    f"rewrite candidates={rewrite_candidates}, "
                    f"notifications rewritten={rewritten}"
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(
                    "Report complete: "
                    f"notifications scanned={scanned}, "
                    f"zero matching students={zero_match}, "
                    f"notifications needing rewrite={rewrite_candidates} "
                    "(dry run; pass --fix to apply)"
                )
            )

    @staticmethod
    def _resolve_target_list(values, model):
        resolved = []
        unresolved = []
        seen = set()
        changed = False

        for value in values or []:
            raw_value = str(value)
            matched_pk = Command._find_unique_match(raw_value, model)
            if matched_pk is None:
                unresolved.append(raw_value)
                candidate = raw_value
            else:
                candidate = str(matched_pk)
                if candidate != raw_value:
                    changed = True

            if candidate in seen:
                changed = True
                continue
            seen.add(candidate)
            resolved.append(candidate)

        return resolved, changed, unresolved

    @staticmethod
    def _find_unique_match(value, model):
        normalized = str(value).strip().lower()
        if not normalized:
            return None

        matches = set()
        for obj in model.objects.all():
            candidates = {
                str(obj.pk).strip().lower(),
                str(getattr(obj, "name", "") or "").strip().lower(),
                str(getattr(obj, "code", "") or "").strip().lower(),
            }
            candidates.discard("")
            if normalized in candidates:
                matches.add(obj.pk)

        if len(matches) == 1:
            return next(iter(matches))
        return None
