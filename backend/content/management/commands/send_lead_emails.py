import time
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from content.models import Lead


class Command(BaseCommand):
    help = 'Send queued lead notifications over SMTP.'

    def add_arguments(self, parser):
        mode = parser.add_mutually_exclusive_group()
        mode.add_argument('--once', action='store_true', help='Process one batch and exit.')
        mode.add_argument('--test', action='store_true', help='Send a test email without lead data.')

    def handle(self, *args, **options):
        configured = settings.LEAD_EMAIL_RECIPIENT and settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD
        if not configured:
            message = 'Lead email is inactive. Set LEAD_EMAIL_RECIPIENT, EMAIL_HOST_USER and EMAIL_HOST_PASSWORD.'
            if options['test']:
                raise CommandError(message)
            self.stderr.write(message)

        if options['test']:
            try:
                self.send('Pan America BG · Тест на имейл известията', 'SMTP връзката работи.')
            except OSError as exc:
                raise CommandError(f'Test email failed ({type(exc).__name__}).') from None
            self.stdout.write(self.style.SUCCESS('Test email accepted by SMTP.'))
            return

        while True:
            if configured:
                self.send_pending()
            if options['once']:
                return
            time.sleep(30)

    def send(self, subject, body):
        if send_mail(subject, body, settings.EMAIL_HOST_USER, [settings.LEAD_EMAIL_RECIPIENT]) != 1:
            raise OSError('SMTP did not accept the message.')

    def send_pending(self):
        due = Lead.objects.filter(email_next_attempt_at__lte=timezone.now()).order_by('email_next_attempt_at', 'pk')
        for lead in list(due[:20]):
            # Claim the lead without holding a SQLite write lock during SMTP.
            # If the worker exits mid-send, the claim expires and the lead can be retried.
            retry_at = timezone.now() + timedelta(minutes=5)
            claimed = Lead.objects.filter(pk=lead.pk, email_next_attempt_at=lead.email_next_attempt_at)
            if not claimed.update(email_next_attempt_at=retry_at):
                continue

            created_at = timezone.localtime(lead.created_at).strftime('%d.%m.%Y %H:%M %Z')
            details = [
                f'Заявка №{lead.pk}',
                f'Телефон: {lead.phone}',
                f'Държава: {lead.country}',
                f'Дата: {created_at}',
                f'Форма: {lead.form_name}',
                f'Източник: {lead.source}',
            ]
            for field in ('utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'):
                value = getattr(lead, field)
                if value:
                    details.append(f'{field}: {value}')
            try:
                self.send(f'Pan America BG · Нова заявка №{lead.pk}', '\n'.join(details))
            except OSError as exc:
                self.stderr.write(f'Lead #{lead.pk} email failed ({type(exc).__name__}). Retry scheduled.')
                return
            Lead.objects.filter(pk=lead.pk, email_next_attempt_at=retry_at).update(email_next_attempt_at=None)
