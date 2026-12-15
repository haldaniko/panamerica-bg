from django.db import migrations, models
from django.utils import timezone


class Migration(migrations.Migration):
    dependencies = [('content', '0013_lead_tracking_fields')]

    operations = [
        # Existing leads start outside the email queue.
        migrations.AddField(
            model_name='lead',
            name='email_next_attempt_at',
            field=models.DateTimeField(null=True, db_index=True, editable=False),
        ),
        migrations.AlterField(
            model_name='lead',
            name='email_next_attempt_at',
            field=models.DateTimeField(null=True, default=timezone.now, db_index=True, editable=False),
        ),
    ]
