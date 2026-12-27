from django.db import migrations, models


def convert_legacy_student_years(apps, schema_editor):
    Student = apps.get_model("api", "Student")
    for student in Student.objects.all().only("id", "year", "created_at"):
        if str(student.year) not in {"1", "2", "3", "4"}:
            continue
        base_year = student.created_at.year if student.created_at else None
        if base_year:
            student.year = str(base_year + 4 - int(student.year))
            student.save(update_fields=["year"])


class Migration(migrations.Migration):
    dependencies = [("api", "0016_volunteer_drives_backfill")]

    operations = [
        migrations.AlterField(
            model_name="student",
            name="year",
            field=models.CharField(choices=[], max_length=4),
        ),
        migrations.RunPython(convert_legacy_student_years, migrations.RunPython.noop),
    ]
