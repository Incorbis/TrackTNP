import secrets

from django.contrib.auth.hashers import make_password
from django.db import migrations


def generate_password_hashes(apps, schema_editor):
    User = apps.get_model("api", "User")
    database = schema_editor.connection.alias
    unusable_users = User.objects.using(database).filter(
        role="student",
        password__startswith="!",
    )
    for user_id in unusable_users.values_list("pk", flat=True).iterator():
        User.objects.using(database).filter(pk=user_id).update(
            password=make_password(secrets.token_urlsafe(32))
        )


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0012_student_search_indexes"),
    ]

    operations = [
        migrations.RunPython(generate_password_hashes, migrations.RunPython.noop),
    ]
