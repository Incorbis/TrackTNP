from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("api", "0011_college_university_admin"),
    ]

    operations = [
        migrations.AddIndex(
            model_name="student",
            index=models.Index(fields=["college", "department", "year"], name="student_org_year_idx"),
        ),
        migrations.AddIndex(
            model_name="student",
            index=models.Index(fields=["college", "status"], name="student_college_status_idx"),
        ),
        migrations.AddIndex(
            model_name="student",
            index=models.Index(fields=["first_name", "last_name"], name="student_name_idx"),
        ),
        migrations.AddIndex(
            model_name="student",
            index=models.Index(fields=["student_email"], name="student_email_idx"),
        ),
        migrations.AddIndex(
            model_name="student",
            index=models.Index(fields=["student_mobile"], name="student_mobile_idx"),
        ),
    ]
