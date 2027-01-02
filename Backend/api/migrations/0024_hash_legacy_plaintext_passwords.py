from django.contrib.auth.hashers import identify_hasher, make_password
from django.db import migrations


def hash_legacy_plaintext_passwords(apps, schema_editor):
    User = apps.get_model("api", "User")
    database = schema_editor.connection.alias
    users = User.objects.using(database).exclude(password="").iterator()
    for user in users:
        password = user.password
        if password.startswith("!"):
            continue
        try:
            identify_hasher(password)
        except ValueError:
            User.objects.using(database).filter(pk=user.pk).update(
                password=make_password(password)
            )


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0023_notification_notify_coordinators"),
    ]

    operations = [
        migrations.RunPython(hash_legacy_plaintext_passwords, migrations.RunPython.noop),
    ]
