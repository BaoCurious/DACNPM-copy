
from django.contrib.auth.models import Group, User
from django.db import transaction
from rest_framework import serializers
from .models import Brand, Category, ProductModel, Product


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]

    @transaction.atomic
    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email", ""),
            password=validated_data["password"]
        )

        # Tự động gán tài khoản mới vào nhóm Customer
        customer_group, _ = Group.objects.get_or_create(
            name="Customer"
        )
        user.groups.add(customer_group)

        return user

class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "last_name"]
        read_only_fields = ["id", "username"]


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ["id", "name", "is_active"]


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "is_active"]


class ProductModelSerializer(serializers.ModelSerializer):
    brand_name = serializers.CharField(source="brand.name", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    variants_count = serializers.IntegerField(source="variants.count", read_only=True)

    class Meta:
        model = ProductModel
        fields = [
            "id", "name", "brand", "brand_name", "category", "category_name",
            "description", "image_url", "is_active", "created_at", "updated_at",
            "variants_count",
        ]


class ProductSerializer(serializers.ModelSerializer):
    model_name = serializers.CharField(source="model.name", read_only=True)
    ram_gb = serializers.IntegerField(min_value=1, max_value=2147483647, allow_null=True, required=False)
    storage_gb = serializers.IntegerField(min_value=1, max_value=2147483647, allow_null=True, required=False)
    image_urls = serializers.ListField(child=serializers.URLField(max_length=2000), max_length=12, required=False)

    def validate_image_urls(self, values):
        if any(not url.lower().startswith(("http://", "https://")) for url in values):
            raise serializers.ValidationError("Chỉ chấp nhận URL HTTP(S).")
        return list(dict.fromkeys(values))

    class Meta:
        model = Product
        fields = ["id", "model", "model_name", "sku", "name", "price", "stock", "is_active", "updated_at",
                  "cpu", "ram_gb", "storage_gb", "gpu", "screen", "os", "image_urls"]

