from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone
from .models import Task


@receiver(post_save, sender=Task)
def notify_task_deadline(sender, instance, created, **kwargs):
    if instance.deadline and instance.status != Task.Status.DONE:
        time_left = instance.deadline - timezone.now()
        if 0 < time_left.total_seconds() < 86400:
            print(f"[ALERTE] La tâche '{instance.title}' expire dans moins de 24h !")