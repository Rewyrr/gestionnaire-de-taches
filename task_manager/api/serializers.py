from rest_framework import serializers
from django.contrib.auth.models import User
from tasks.models import Task, Tag


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ['id', 'name', 'color']


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']
        read_only_fields = ['id']


class TaskSerializer(serializers.ModelSerializer):
    tags = TagSerializer(many=True, read_only=True)
    tag_ids = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Tag.objects.all(), write_only=True, source='tags',
        required=False, default=[]
    )
    owner = UserSerializer(read_only=True)
    is_overdue = serializers.BooleanField(read_only=True)

    class Meta:
        model = Task
        fields = [
            'id', 'title', 'description', 'status', 'priority',
            'owner', 'tags', 'tag_ids', 'deadline',
            'order', 'is_overdue', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'owner', 'created_at', 'updated_at']
        extra_kwargs = {
            'description': {'required': False, 'default': ''},
            'deadline': {'required': False, 'allow_null': True},
            'order': {'required': False, 'default': 0},
        }

    def create(self, validated_data):
        validated_data['owner'] = self.context['request'].user
        return super().create(validated_data)


class TaskReorderSerializer(serializers.Serializer):
    tasks = serializers.ListField(
        child=serializers.DictField(child=serializers.IntegerField())
    )