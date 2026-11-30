import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Brand, Category, Product, ProductModel


class Command(BaseCommand):
    help = "Nhap danh sach laptop mau tu laptops.json vao SQLite/Django"

    def add_arguments(self, parser):
        parser.add_argument(
            "--file",
            default=str(
                Path(__file__).resolve().parents[4]
                / "sample-laptops"
                / "laptops.json"
            ),
        )
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Xoa catalog hien tai truoc khi nhap",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        source = Path(options["file"])
        if not source.exists():
            raise ValueError(f"Khong tim thay file: {source}")

        with source.open("r", encoding="utf-8") as file:
            items = json.load(file)
        if not isinstance(items, list):
            raise ValueError("laptops.json phai chua mot danh sach.")

        if options["clear"]:
            Product.objects.all().delete()
            ProductModel.objects.all().delete()
            Brand.objects.all().delete()
            Category.objects.all().delete()

        brand_count = category_count = model_count = product_count = 0
        for item in items:
            brand_name = str(item.get("brand") or "Khong ro").strip()
            brand, created = Brand.objects.get_or_create(name=brand_name)
            brand_count += int(created)

            categories = item.get("categories") or ["Khac"]
            category_name = str(categories[0]).strip()
            category, created = Category.objects.get_or_create(name=category_name)
            category_count += int(created)

            model_name = str(item["name"]).strip()
            model, created = ProductModel.objects.update_or_create(
                name=model_name,
                brand=brand,
                defaults={
                    "category": category,
                    "description": item.get("description", ""),
                    "is_active": True,
                },
            )
            model_count += int(created)

            sku = str(item["id"]).strip()[:100]
            _, created = Product.objects.update_or_create(
                sku=sku,
                defaults={
                    "model": model,
                    "name": model_name,
                    "price": int(item["price"]),
                    "stock": int(item.get("available_quantity", 0)),
                    "is_active": True,
                },
            )
            product_count += int(created)

        self.stdout.write(self.style.SUCCESS(
            f"Imported {product_count} products; created {brand_count} brands, "
            f"{category_count} categories, {model_count} models."
        ))
