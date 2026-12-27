from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("api", "0017_student_batch_year")]

    operations = [
        migrations.AddField(
            model_name="driveapplication",
            name="resume_file",
            field=models.FileField(blank=True, null=True, upload_to="drive_resumes/"),
        ),
    ]
