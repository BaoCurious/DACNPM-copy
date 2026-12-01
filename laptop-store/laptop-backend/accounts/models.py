from django.db import models
from uuid import uuid4
from django.contrib.auth.models import User


class Brand(models.Model):
    name = models.CharField(max_length=100, unique=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


def category_slug():
    return uuid4().hex


class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    is_active = models.BooleanField(default=True)
    slug = models.SlugField(max_length=120, unique=True, default=category_slug)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.PROTECT, related_name="children")

    class Meta:
        constraints = [models.CheckConstraint(condition=~models.Q(parent=models.F("id")), name="category_not_own_parent")]

    def __str__(self):
        return self.name


class ProductModel(models.Model):
    name = models.CharField(max_length=200)
    brand = models.ForeignKey(Brand, on_delete=models.PROTECT, related_name="models")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="models")
    description = models.TextField(blank=True)
    image_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("name", "brand")

    def __str__(self):
        return f"{self.brand.name} {self.name}"


class Product(models.Model):
    model = models.ForeignKey(ProductModel, on_delete=models.CASCADE, related_name="variants")
    sku = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=200)
    price = models.DecimalField(max_digits=12, decimal_places=0)
    stock = models.PositiveIntegerField(default=0)
    cpu = models.CharField(max_length=160, blank=True, default="")
    ram_gb = models.PositiveIntegerField(null=True, blank=True)
    storage_gb = models.PositiveIntegerField(null=True, blank=True)
    gpu = models.CharField(max_length=160, blank=True, default="")
    screen = models.CharField(max_length=120, blank=True, default="")
    os = models.CharField(max_length=120, blank=True, default="")
    image_urls = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        permissions = [
            ("rbac_dashboard_read", "Xem dashboard"),
            ("rbac_catalog_read", "Xem danh mục sản phẩm"),
            ("rbac_catalog_write", "Quản lý danh mục sản phẩm"),
            ("rbac_reviews_manage", "Quản lý đánh giá"),
            ("rbac_accounts_read", "Xem khách hàng"),
            ("rbac_accounts_write", "Cập nhật khách hàng"),
            ("rbac_orders_manage", "Xử lý đơn hàng (UC03)"),
        ]

    def __str__(self):
        return self.name


class CartItem(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="cart_items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="cart_items")
    quantity = models.PositiveIntegerField()

    class Meta:
        db_table = "cart_items"
        constraints = [
            models.UniqueConstraint(fields=["user", "product"], name="cart_user_product_unique"),
            models.CheckConstraint(condition=models.Q(quantity__gt=0), name="cart_quantity_positive"),
        ]


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Chờ xác nhận"
        CONFIRMED = "confirmed", "Đã xác nhận"
        SHIPPING = "shipping", "Đang giao"
        COMPLETED = "completed", "Hoàn thành"
        CANCELLED = "cancelled", "Đã hủy"

    class PaymentMethod(models.TextChoices):
        COD = "COD", "Thanh toán khi nhận hàng"
        PAYOS = "PAYOS", "PayOS"

    class PaymentStatus(models.TextChoices):
        UNPAID = "unpaid", "Chưa thanh toán"
        PAID = "paid", "Đã thanh toán"

    user = models.ForeignKey(User, on_delete=models.PROTECT, related_name="orders")
    receiver_name = models.CharField(max_length=200)
    phone = models.CharField(max_length=13)
    address = models.CharField(max_length=500)
    note = models.TextField(blank=True, default="")
    payment_method = models.CharField(max_length=10, choices=PaymentMethod.choices, default=PaymentMethod.COD)
    payment_status = models.CharField(max_length=10, choices=PaymentStatus.choices, default=PaymentStatus.UNPAID)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)
    total_amount = models.DecimalField(max_digits=16, decimal_places=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "orders"
        indexes = [models.Index(fields=["user", "-created_at", "-id"], name="order_user_created_idx")]
        constraints = [
            models.CheckConstraint(condition=models.Q(total_amount__gte=0), name="order_total_nonnegative"),
            models.CheckConstraint(condition=models.Q(status__in=["pending", "confirmed", "shipping", "completed", "cancelled"]), name="order_status_valid"),
            models.CheckConstraint(condition=models.Q(payment_method__in=["COD", "PAYOS"]), name="order_method_valid"),
            models.CheckConstraint(condition=models.Q(payment_status__in=["unpaid", "paid"]), name="order_payment_valid"),
        ]


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="order_items")
    # SKU, tên, đơn giá là snapshot; không đọc lại từ catalog khi xem đơn cũ.
    product_sku = models.CharField(max_length=100)
    product_name = models.CharField(max_length=200)
    unit_price = models.DecimalField(max_digits=12, decimal_places=0)
    quantity = models.PositiveIntegerField()

    class Meta:
        db_table = "order_items"
        constraints = [
            models.UniqueConstraint(fields=["order", "product"], name="order_product_unique"),
            models.CheckConstraint(condition=models.Q(quantity__gt=0), name="order_quantity_positive"),
            models.CheckConstraint(condition=models.Q(unit_price__gte=0), name="order_price_nonnegative"),
        ]


class ProductReview(models.Model):
    class Status(models.TextChoices):
        PENDING = "Pending", "Chờ duyệt"
        APPROVED = "Approved", "Đã duyệt"
        REJECTED = "Rejected", "Từ chối"

    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="product_reviews")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True, default="")
    status = models.CharField(max_length=8, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "product_reviews"
        constraints = [
            models.CheckConstraint(condition=models.Q(status__in=["Pending", "Approved", "Rejected"]), name="review_status_valid"),
            models.UniqueConstraint(fields=["customer", "product"], name="review_customer_product_unique"),
            models.CheckConstraint(condition=models.Q(rating__gte=1, rating__lte=5), name="review_rating_range"),
        ]
        indexes = [models.Index(fields=["product", "status", "-created_at"], name="review_product_status_idx")]


class Attribute(models.Model):
    class Kind(models.TextChoices):
        TEXT = "text", "Nhập tự do"
        OPTION = "option", "Chọn tùy chọn"

    name = models.CharField(max_length=100, unique=True)
    kind = models.CharField(max_length=8, choices=Kind.choices, default=Kind.TEXT)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "attributes"


class AttributeOption(models.Model):
    attribute = models.ForeignKey(Attribute, on_delete=models.PROTECT, related_name="options")
    value = models.CharField(max_length=200)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "attribute_options"
        constraints = [
            models.UniqueConstraint(fields=["attribute", "value"], name="attribute_option_unique"),
            models.UniqueConstraint(fields=["id", "attribute"], name="attribute_option_id_attr_unique"),
        ]


class ProductAttributeValue(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="attribute_values")
    attribute = models.ForeignKey(Attribute, on_delete=models.PROTECT, related_name="product_values")
    option = models.ForeignKey(AttributeOption, null=True, blank=True, on_delete=models.PROTECT, related_name="product_values")
    text_value = models.CharField(max_length=200, blank=True, default="")

    class Meta:
        db_table = "product_attribute_values"
        constraints = [
            models.UniqueConstraint(fields=["product", "attribute"], name="product_attribute_unique"),
            models.CheckConstraint(condition=(models.Q(option__isnull=False, text_value="") | (models.Q(option__isnull=True) & ~models.Q(text_value=""))), name="attribute_value_one_kind"),
        ]
