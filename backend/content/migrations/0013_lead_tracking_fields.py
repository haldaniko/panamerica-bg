from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('content', '0012_populate_car_demo_details')]

    operations = [
        migrations.AddField(model_name='lead', name='event_id', field=models.UUIDField(blank=True, null=True, unique=True)),
        migrations.AddField(model_name='lead', name='form_name', field=models.CharField(default='homepage_request', max_length=80)),
        migrations.AddField(model_name='lead', name='utm_source', field=models.CharField(blank=True, default='', max_length=255)),
        migrations.AddField(model_name='lead', name='utm_medium', field=models.CharField(blank=True, default='', max_length=255)),
        migrations.AddField(model_name='lead', name='utm_campaign', field=models.CharField(blank=True, default='', max_length=255)),
        migrations.AddField(model_name='lead', name='utm_content', field=models.CharField(blank=True, default='', max_length=255)),
        migrations.AddField(model_name='lead', name='utm_term', field=models.CharField(blank=True, default='', max_length=255)),
    ]
