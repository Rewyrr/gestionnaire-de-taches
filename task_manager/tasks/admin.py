from django.contrib import admin
from .models import Task, Tag


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ['name', 'color']
    search_fields = ['name']


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ['title', 'owner', 'status', 'priority', 'deadline', 'is_overdue', 'created_at']
    list_filter = ['status', 'priority', 'tags']
    search_fields = ['title', 'description']
    filter_horizontal = ['tags']
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['order', '-created_at']